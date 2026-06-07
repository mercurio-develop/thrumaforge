import fs from 'fs';
import path from 'path';

function createDir(dirPath: string) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
    console.log(`✅ Created directory: ${dirPath}`);
  }
}

function createFile(filePath: string, content: string) {
  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, content.trim() + '\n', 'utf8');
    console.log(`✅ Created file: ${filePath}`);
  } else {
    console.log(`⚠️ File already exists: ${filePath}`);
  }
}

const featureName = process.argv[2];

if (!featureName) {
  console.error('❌ Error: Please provide a feature name. Example: npm run scaffold:feature my-feature');
  process.exit(1);
}

// Convert kebab-case to camelCase for exports
const camelCaseName = featureName.replace(/-([a-z])/g, (g) => g[1].toUpperCase());
const pascalCaseName = camelCaseName.charAt(0).toUpperCase() + camelCaseName.slice(1);

const baseDir = path.join(process.cwd(), 'features', featureName);

console.log(`\n🚀 Scaffolding new feature: ${featureName}...\n`);

// Create directories
createDir(baseDir);
createDir(path.join(baseDir, 'actions'));
createDir(path.join(baseDir, 'components'));
createDir(path.join(baseDir, 'queries'));
createDir(path.join(baseDir, 'permissions'));

// Create boilerplate files
createFile(
  path.join(baseDir, 'search-params.ts'),
  `import { createSerializer, parseAsString } from 'nuqs/server';

export const ${camelCaseName}SearchParams = {
  q: parseAsString.withDefault(''),
};

export const serialize${pascalCaseName}Params = createSerializer(${camelCaseName}SearchParams);
`
);

createFile(
  path.join(baseDir, 'index.ts'),
  `// Export public API for ${featureName} feature
// e.g., export * from './components/some-component';
`
);

console.log(`\n🎉 Feature '${featureName}' scaffolded successfully!\n`);
