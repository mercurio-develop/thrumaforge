import Database from "better-sqlite3";
import path from "path";
import { Artist, Album, Track, Playlist, PlaylistTrack } from "./types";

let db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (!db) {
    const dbPath = path.join(process.cwd(), "music.db");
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

      CREATE TABLE IF NOT EXISTS users (
        id              INTEGER PRIMARY KEY,
        username        TEXT NOT NULL UNIQUE,
        email           TEXT UNIQUE,
        password_hash   TEXT,
        character_class TEXT,
        race            TEXT,
        is_anonymous    INTEGER NOT NULL DEFAULT 0,
        xp              INTEGER NOT NULL DEFAULT 0,
        level           INTEGER NOT NULL DEFAULT 1,
        is_patron       INTEGER NOT NULL DEFAULT 0,
        patron_since    TEXT,
        patron_tier     TEXT,
        created_at      TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS requests (
        id          INTEGER PRIMARY KEY,
        user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        type        TEXT NOT NULL CHECK (type IN ('album', 'artist')),
        title       TEXT NOT NULL,
        artist_name TEXT,
        status      TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'manifested', 'rejected')),
        created_at  TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS request_votes (
        request_id INTEGER NOT NULL REFERENCES requests(id) ON DELETE CASCADE,
        user_id    INTEGER NOT NULL REFERENCES users(id)    ON DELETE CASCADE,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        PRIMARY KEY (request_id, user_id)
      );

      CREATE TABLE IF NOT EXISTS activity_log (
        id          INTEGER PRIMARY KEY,
        user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        action      TEXT NOT NULL,
        target_type TEXT,
        target_id   INTEGER,
        message     TEXT NOT NULL,
        created_at  TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS comments (
        id          INTEGER PRIMARY KEY,
        user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        target_type TEXT NOT NULL,
        target_id   INTEGER NOT NULL,
        content     TEXT NOT NULL,
        created_at  TEXT NOT NULL DEFAULT (datetime('now'))
      );
    `);

    db.exec(`
      CREATE TABLE IF NOT EXISTS password_reset_tokens (
        id         INTEGER PRIMARY KEY,
        token      TEXT NOT NULL UNIQUE,
        user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        expires_at TEXT NOT NULL,
        used       INTEGER NOT NULL DEFAULT 0,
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
      "ALTER TABLE playlist_tracks ADD COLUMN added_by_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL",
      "ALTER TABLE users ADD COLUMN email TEXT",
      "ALTER TABLE users ADD COLUMN password_hash TEXT",
      "ALTER TABLE users ADD COLUMN race TEXT",
      "ALTER TABLE users ADD COLUMN xp INTEGER DEFAULT 0",
      "ALTER TABLE users ADD COLUMN level INTEGER DEFAULT 1",
      "ALTER TABLE users ADD COLUMN is_patron INTEGER DEFAULT 0",
      "ALTER TABLE users ADD COLUMN patron_since TEXT",
      "ALTER TABLE users ADD COLUMN patron_tier TEXT",
      "ALTER TABLE users ADD COLUMN stripe_customer_id TEXT",
      "ALTER TABLE users ADD COLUMN stripe_subscription_id TEXT",
    ]) {
      try { db.exec(sql); } catch {}
    }

    db.exec(`
      CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email ON users(email);

      CREATE TABLE IF NOT EXISTS playlist_tracks (
        id                INTEGER PRIMARY KEY,
        playlist_id       INTEGER NOT NULL REFERENCES playlists(id) ON DELETE CASCADE,
        track_id          INTEGER NOT NULL REFERENCES tracks(id)   ON DELETE CASCADE,
        position          INTEGER NOT NULL,
        added_by_user_id  INTEGER REFERENCES users(id) ON DELETE SET NULL,
        added_at          TEXT NOT NULL DEFAULT (datetime('now')),
        UNIQUE(playlist_id, track_id)
      );

      CREATE TABLE IF NOT EXISTS album_badges (
        album_id          INTEGER NOT NULL REFERENCES albums(id) ON DELETE CASCADE,
        badge_name        TEXT NOT NULL,
        tagged_by_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
        tagged_at         TEXT NOT NULL DEFAULT (datetime('now')),
        PRIMARY KEY (album_id, badge_name)
      );

      CREATE INDEX IF NOT EXISTS idx_albums_artist    ON albums(artist_id);
      CREATE INDEX IF NOT EXISTS idx_tracks_album     ON tracks(album_id);
      CREATE INDEX IF NOT EXISTS idx_albums_is_flac   ON albums(is_flac);
      CREATE INDEX IF NOT EXISTS idx_album_badges     ON album_badges(badge_name);
    `);
  }
  return db;
}

export type { Artist, Album, Track, Playlist, PlaylistTrack };
