import Database from "better-sqlite3";
import fs from "fs";
import path from "path";
import { Artist, Album, Track, Playlist, PlaylistTrack } from "./types";

let db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (!db) {
    const dbPath = process.env.DB_PATH || path.join(process.cwd(), "data", "music.db");
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    db = new Database(dbPath, { readonly: false });
    db.pragma("foreign_keys = ON");
    db.pragma("journal_mode = WAL");

    // Initialize all tables if they don't exist
    db.exec(`
      CREATE TABLE IF NOT EXISTS libraries (
        id         INTEGER PRIMARY KEY,
        name       TEXT NOT NULL UNIQUE,
        root_path  TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS artists (
        id   INTEGER PRIMARY KEY,
        name TEXT NOT NULL UNIQUE
      );

      CREATE TABLE IF NOT EXISTS albums (
        id          INTEGER PRIMARY KEY,
        library_id  INTEGER NOT NULL REFERENCES libraries(id) ON DELETE CASCADE,
        artist_id   INTEGER NOT NULL REFERENCES artists(id)   ON DELETE CASCADE,
        title       TEXT NOT NULL,
        year        INTEGER,
        cover_path  TEXT,
        is_flac     INTEGER NOT NULL DEFAULT 0,
        UNIQUE(artist_id, title)
      );

      CREATE TABLE IF NOT EXISTS tracks (
        id           INTEGER PRIMARY KEY,
        album_id     INTEGER NOT NULL REFERENCES albums(id) ON DELETE CASCADE,
        title        TEXT NOT NULL,
        track_no     INTEGER,
        duration_sec REAL,
        format       TEXT NOT NULL,
        file_path    TEXT NOT NULL UNIQUE,
        size_bytes   INTEGER
      );

      CREATE TABLE IF NOT EXISTS playlists (
        id         INTEGER PRIMARY KEY,
        name       TEXT NOT NULL UNIQUE,
        cover_path TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
    `);

    // Migration for existing databases
    for (const sql of [
      "ALTER TABLE artists ADD COLUMN thumbnail_path TEXT",
      "ALTER TABLE playlists ADD COLUMN cover_path TEXT",
      "ALTER TABLE albums ADD COLUMN genre TEXT",
      "ALTER TABLE tracks ADD COLUMN disc_no INTEGER",
      "ALTER TABLE tracks ADD COLUMN composer TEXT",
      "ALTER TABLE tracks ADD COLUMN sample_rate INTEGER",
      "ALTER TABLE tracks ADD COLUMN bit_depth INTEGER",
      "ALTER TABLE tracks ADD COLUMN channels INTEGER",
      "ALTER TABLE artists ADD COLUMN play_count INTEGER NOT NULL DEFAULT 0",
    ]) {
      try { db.exec(sql); } catch {}
    }

    db.exec(`
      CREATE TABLE IF NOT EXISTS playlist_tracks (
        id           INTEGER PRIMARY KEY,
        playlist_id  INTEGER NOT NULL REFERENCES playlists(id) ON DELETE CASCADE,
        track_id     INTEGER NOT NULL REFERENCES tracks(id)   ON DELETE CASCADE,
        position     INTEGER NOT NULL,
        added_at     TEXT NOT NULL DEFAULT (datetime('now')),
        UNIQUE(playlist_id, track_id)
      );

      CREATE INDEX IF NOT EXISTS idx_albums_artist    ON albums(artist_id);
      CREATE INDEX IF NOT EXISTS idx_tracks_album     ON tracks(album_id);
      CREATE INDEX IF NOT EXISTS idx_albums_is_flac   ON albums(is_flac);

      CREATE TABLE IF NOT EXISTS users (
        id               TEXT PRIMARY KEY,
        username         TEXT NOT NULL UNIQUE,
        email            TEXT UNIQUE,
        password_hash    TEXT,
        created_at       TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS activity_log (
        id          INTEGER PRIMARY KEY,
        user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        action      TEXT NOT NULL,
        target_type TEXT,
        target_id   INTEGER,
        message     TEXT NOT NULL,
        created_at  TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS active_sessions (
        id         TEXT PRIMARY KEY,
        last_seen  TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS requests (
        id          INTEGER PRIMARY KEY,
        user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        type        TEXT NOT NULL CHECK(type IN ('album', 'artist')),
        title       TEXT NOT NULL,
        artist_name TEXT,
        status      TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'manifested', 'rejected')),
        created_at  TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS request_votes (
        request_id  INTEGER NOT NULL REFERENCES requests(id) ON DELETE CASCADE,
        user_id     TEXT NOT NULL REFERENCES users(id)    ON DELETE CASCADE,
        created_at  TEXT NOT NULL DEFAULT (datetime('now')),
        PRIMARY KEY(request_id, user_id)
      );
    `);
  }
  return db;
}

export type { Artist, Album, Track, Playlist, PlaylistTrack };
