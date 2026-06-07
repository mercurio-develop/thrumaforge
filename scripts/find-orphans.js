const fs = require('fs');
const path = require('path');

const ROOT = process.cwd();
const EXTENSIONS = ['.ts', '.tsx', '.js', '.jsx'];
const IGNORED_PATHS = [
  'node_modules',
  '.next',
  '.git',
  '.venv',
  '__pycache__',
  'backups',
  'scripts',
  'docs',
  'public'
];

// Helper to recursively get all files in a directory
function getFiles(dir, fileList = []) {
  if (!fs.existsSync(dir)) return fileList;
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const filePath = path.join(dir, file);
    const relativePath = path.relative(ROOT, filePath);
    
    if (IGNORED_PATHS.some(ignored => relativePath.startsWith(ignored) || file === ignored)) {
      continue;
    }
    
    const stat = fs.statSync(filePath);
    if (stat.isDirectory()) {
      getFiles(filePath, fileList);
    } else if (EXTENSIONS.includes(path.extname(file))) {
      fileList.push(filePath);
    }
  }
  return fileList;
}

// Helper to resolve an import path to a file path
function resolveImport(importerPath, importStr) {
  let resolvedPath = null;
  
  if (importStr.startsWith('@/')) {
    // Resolve alias to root
    resolvedPath = path.join(ROOT, importStr.substring(2));
  } else if (importStr.startsWith('.') || importStr.startsWith('..')) {
    // Resolve relative import
    resolvedPath = path.resolve(path.dirname(importerPath), importStr);
  } else {
    // Third-party package or node module, ignore
    return null;
  }
  
  // Try resolving with various extensions
  for (const ext of EXTENSIONS) {
    const fileWithExt = resolvedPath + ext;
    if (fs.existsSync(fileWithExt) && fs.statSync(fileWithExt).isFile()) {
      return fileWithExt;
    }
  }
  
  // Try resolving as a directory containing index
  for (const ext of EXTENSIONS) {
    const indexWithExt = path.join(resolvedPath, 'index' + ext);
    if (fs.existsSync(indexWithExt) && fs.statSync(indexWithExt).isFile()) {
      return indexWithExt;
    }
  }
  
  return null;
}

function analyze() {
  const allFiles = getFiles(ROOT);
  const fileSet = new Set(allFiles);
  
  // Maps targetFilePath -> Set of importerFilePaths
  const incoming = new Map();
  for (const file of allFiles) {
    incoming.set(file, new Set());
  }
  
  const importRegex = /(?:import|export)\s+(?:[\w\s{},*]*\s+from\s+)?['"]([^'"]+)['"]/g;
  const dynamicImportRegex = /import\(['"]([^'"]+)['"]\)/g;
  const requireRegex = /require\(['"]([^'"]+)['"]\)/g;
  
  for (const file of allFiles) {
    const content = fs.readFileSync(file, 'utf8');
    let match;
    
    // Scan static imports/exports
    importRegex.lastIndex = 0;
    while ((match = importRegex.exec(content)) !== null) {
      const target = resolveImport(file, match[1]);
      if (target && fileSet.has(target) && target !== file) {
        incoming.get(target).add(file);
      }
    }
    
    // Scan dynamic imports
    dynamicImportRegex.lastIndex = 0;
    while ((match = dynamicImportRegex.exec(content)) !== null) {
      const target = resolveImport(file, match[1]);
      if (target && fileSet.has(target) && target !== file) {
        incoming.get(target).add(file);
      }
    }
    
    // Scan requires
    requireRegex.lastIndex = 0;
    while ((match = requireRegex.exec(content)) !== null) {
      const target = resolveImport(file, match[1]);
      if (target && fileSet.has(target) && target !== file) {
        incoming.get(target).add(file);
      }
    }
  }
  
  console.log(`Scanned ${allFiles.length} files.`);
  
  const orphans = [];
  const systemEntryPoints = [];
  
  for (const file of allFiles) {
    const relPath = path.relative(ROOT, file);
    
    // Check if the file is an entry point or special next.js file
    const isNextJsRoute = 
      relPath.startsWith('app/') && 
      (path.basename(file) === 'page.tsx' || 
       path.basename(file) === 'layout.tsx' || 
       path.basename(file) === 'route.ts' ||
       path.basename(file) === 'loading.tsx' ||
       path.basename(file) === 'error.tsx' ||
       path.basename(file) === 'middleware.ts');
       
    const isRootEntryPoint = 
      path.basename(file) === 'server.js' || 
      path.basename(file) === 'next.config.ts' ||
      path.basename(file) === 'postcss.config.mjs' ||
      path.basename(file) === 'paths.ts' ||
      path.basename(file) === 'middleware.ts';
      
    if (isNextJsRoute || isRootEntryPoint) {
      systemEntryPoints.push(relPath);
      continue;
    }
    
    const importers = incoming.get(file);
    if (importers.size === 0) {
      orphans.push({
        path: relPath,
        absPath: file
      });
    }
  }
  
  console.log('\n--- SYSTEM ENTRY POINTS (Excluded) ---');
  console.log(systemEntryPoints.join('\n'));
  
  console.log('\n--- POTENTIAL ORPHAN FILES ---');
  if (orphans.length === 0) {
    console.log('No orphan files found!');
  } else {
    for (const orphan of orphans) {
      console.log(`- ${orphan.path}`);
    }
  }
}

analyze();
