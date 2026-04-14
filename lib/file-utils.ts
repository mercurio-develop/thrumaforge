import fs from "fs";
import path from "path";
import { Database } from "better-sqlite3";

/**
 * Sanitize filename to avoid invalid characters for the file system.
 */
export function sanitizePath(name: string): string {
  // Replace characters not allowed in filenames on Windows/macOS/Linux
  return name.replace(/[<>:"/\\|?*]/g, "_").trim();
}

/**
 * Synchronize the physical library structure on disk and update the database track paths.
 */
export function moveAlbumFiles(
  db: Database,
  albumId: number,
  targetArtistName: string,
  targetAlbumTitle: string
) {
  // 1. Get album and library details
  const albumInfo = db.prepare(`
    SELECT l.root_path, a.title as current_title, ar.name as current_artist
    FROM albums a
    JOIN libraries l ON a.library_id = l.id
    JOIN artists ar ON a.artist_id = ar.id
    WHERE a.id = ?
  `).get(albumId) as { root_path: string; current_title: string; current_artist: string } | undefined;

  if (!albumInfo) return;

  // 2. Calculate target folder
  const targetFolder = path.join(
    albumInfo.root_path,
    sanitizePath(targetArtistName),
    sanitizePath(targetAlbumTitle)
  );

  // 3. Get all tracks for this album
  const tracks = db.prepare("SELECT id, file_path FROM tracks WHERE album_id = ?").all(albumId) as { id: number; file_path: string }[];
  if (tracks.length === 0) return;

  const firstTrackPath = tracks[0].file_path;
  const oldFolder = path.dirname(firstTrackPath);

  // If the directory is already exactly what we want, skip disk operation
  if (oldFolder === targetFolder) return;

  // 4. Ensure the parent directory (Artist folder) exists
  fs.mkdirSync(path.dirname(targetFolder), { recursive: true });

  // 5. Determine if the oldFolder is shared with other albums
  // We check if any track NOT in this album exists in the same folder or its subfolders
  const sharedTracks = db.prepare("SELECT COUNT(*) as count FROM tracks WHERE file_path LIKE ? AND album_id != ?")
    .get(oldFolder + "/%", albumId) as { count: number };

  const isShared = sharedTracks.count > 0;

  if (!isShared && !fs.existsSync(targetFolder)) {
    // 6a. Single-use folder: Rename entire directory (Atomic and fast)
    try {
      fs.renameSync(oldFolder, targetFolder);
      
      // Update DB for all tracks in this album
      for (const track of tracks) {
        const fileName = path.basename(track.file_path);
        const newFilePath = path.join(targetFolder, fileName);
        db.prepare("UPDATE tracks SET file_path = ? WHERE id = ?").run(newFilePath, track.id);
      }
    } catch (err) {
      console.error(`Failed to rename folder from ${oldFolder} to ${targetFolder}:`, err);
      // Fallback to moving files individually if rename fails (e.g. cross-device)
      isShared && moveTracksIndividually(db, tracks, targetFolder);
    }
  } else {
    // 6b. Shared folder or target folder already exists: Move tracks individually
    moveTracksIndividually(db, tracks, targetFolder);
  }

  // 7. Cleanup: Try to remove the old folder if it's now empty
  try {
    if (!isShared && fs.readdirSync(oldFolder).length === 0) {
      fs.rmdirSync(oldFolder);
    }
    
    // Also try to remove the old artist folder if it's empty
    const oldArtistFolder = path.dirname(oldFolder);
    if (fs.readdirSync(oldArtistFolder).length === 0) {
      fs.rmdirSync(oldArtistFolder);
    }
  } catch (err) {
    // Ignore errors if directory is not empty
  }
}

/**
 * Move tracks from their current location to the target folder individually.
 */
function moveTracksIndividually(db: Database, tracks: { id: number; file_path: string }[], targetFolder: string) {
  fs.mkdirSync(targetFolder, { recursive: true });
  for (const track of tracks) {
    const fileName = path.basename(track.file_path);
    const newFilePath = path.join(targetFolder, fileName);
    
    try {
      if (fs.existsSync(track.file_path)) {
        fs.renameSync(track.file_path, newFilePath);
        db.prepare("UPDATE tracks SET file_path = ? WHERE id = ?").run(newFilePath, track.id);
      }
    } catch (err) {
      console.error(`Failed to move file ${track.file_path} to ${newFilePath}:`, err);
    }
  }
}
