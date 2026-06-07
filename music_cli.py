#!/usr/bin/env python3
import os
import re
import datetime
import logging
import sqlite3
import time
import sys
import shutil
from pathlib import Path
from typing import Optional

def backup_db():
    db_path = Path("music.db")
    if db_path.exists():
        backup_dir = Path("backups")
        backup_dir.mkdir(exist_ok=True)
        backup_path = backup_dir / f"music_db_{datetime.datetime.now().strftime('%Y%m%d_%H%M%S')}.db"
        shutil.copy2(db_path, backup_path)
        logging.info(f"Database backed up to {backup_path}")
    else:
        logging.warning("No database file found to backup.")
import requests
import typer

app = typer.Typer(help="Thrumaforge music library CLI")

AUDIO_EXTENSIONS = {".flac", ".mp3", ".aac", ".m4a", ".ogg", ".opus", ".wav", ".alac", ".wv", ".ape"}
IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".gif", ".bmp"}
DB_PATH = Path(__file__).parent / "music.db"
PUBLIC_COVERS = Path(__file__).parent / "public" / "covers"

logging.basicConfig(
    level=logging.INFO,
    format="[%(levelname)s] %(message)s",
    handlers=[logging.StreamHandler(sys.stdout)],
)


# ---------------------------------------------------------------------------
# DB
# ---------------------------------------------------------------------------

def get_db() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.execute("PRAGMA foreign_keys = ON")
    conn.execute("PRAGMA journal_mode = WAL")
    conn.row_factory = sqlite3.Row
    return conn


def _lib_root(conn: sqlite3.Connection) -> Optional[Path]:
    row = conn.execute("SELECT root_path FROM libraries LIMIT 1").fetchone()
    return Path(row["root_path"]) if row else None


# ---------------------------------------------------------------------------
# Name helpers
# ---------------------------------------------------------------------------

def clean_name(name: str, artist_name: Optional[str] = None) -> str:
    if not name:
        return ""
    orig = name
    
    # Strip leading "The ", "A ", "An " or trailing ", The" etc.
    name = re.sub(r"^(The|A|An)\s+", "", name, flags=re.IGNORECASE)
    name = re.sub(r",\s*(The|A|An)$", "", name, flags=re.IGNORECASE)
    
    # If this is being cleaned as an artist (artist_name is None) 
    # and it looks like "Artist - Album", take just the Artist
    if artist_name is None:
        parts = re.split(r'\s+[-–]\s+', name, maxsplit=1)
        if len(parts) == 2:
            name = parts[0].strip()
            
    # Normalise casing if it's all upper or all lower
    if name.isupper() or name.islower():
        name = name.title()

    # Strip tracker/site tags in brackets
    name = re.sub(
        r"\s*[\[\(](torrents?|rutracker|nnm[\-\s]?club|piratebay|tpb|nyaa|kinozal|bitme|redacted|what\.cd)[\]\)]\s*",
        " ", name, flags=re.IGNORECASE,
    )
    # Strip years in parentheses (e.g. (1988))
    name = re.sub(r"\s*\(\d{4}\)\s*", " ", name)

    # Strip tech/format tags in brackets
    tech = (
        r"(flac|mp3|aac|ogg|opus|alac|wav|ape|wv|\d+\s*kbps|\d+[\-\s]?bit|hi[\-\s]?res|lossless"
        r"|cd\s*\d*|dvd|vinyl|web[\-\s]?dl?|promo|remaster(ed)?|(deluxe|delexu)(\s+(edition|version))?"
        r"|bonus(\s+tracks?)?|reissue|digipak|limited(\s+edition)?|anniversary"
        r"|explicit|clean|censored|ep|(digital\s+)?single(\s+(album|track))?|tr\d+[\-\s]?\d+|of|high\s?res)"
    )
    name = re.sub(rf"\s*[\[\(]{tech}[\]\)]\s*", " ", name, flags=re.IGNORECASE)
    # Strip common suffixes even without brackets (remastered, deluxe version, digital single, etc)
    suffixes = (
        r"(remaster(ed)?|(deluxe|delexu)(\s+(edition|version))?|(digital\s+)?single(\s+(album|track))?|ep|lp)"
    )
    name = re.sub(rf"[\s\-–\(\[]+{suffixes}\s*$", "", name, flags=re.IGNORECASE)
    # Strip leading artist prefix from album names
    if artist_name:
        name = re.sub(rf'^(CD|Disc)\d+\s+{re.escape(artist_name)}\s*[-–]\s*', '', name, flags=re.IGNORECASE)
        name = re.sub(rf'^{re.escape(artist_name)}\s*[-–]\s*', '', name, flags=re.IGNORECASE)
        name = re.sub(rf'^\d+\s+{re.escape(artist_name)}\s+', '', name, flags=re.IGNORECASE)
    # Strip bare format/quality words at end (not requiring brackets)
    bare_tech = (
        r"(flac\d*|mp3|aac|ogg|opus|alac|wav|ape|wv"
        r"|\d+kbps|\d+[\-\s]?bit|\d+[-x]\d+khz?|\d+[-x]\d+"
        r"|hi[\-\s]?res|web[\-\s]?dl?|web|(digital\s+)?single|ep|lp|de)"
    )
    name = re.sub(rf"(\s+{bare_tech})+$", "", name, flags=re.IGNORECASE)
    # Strip years
    name = re.sub(r"^\s*(19|20)\d{2}([\s\-–.]+)?", "", name)
    name = re.sub(r"([\s\-–.]+)?(19|20)\d{2}\s*$", "", name)
    name = re.sub(r"\s*[\[\(](19|20)\d{2}[\]\)]\s*", " ", name)
    # Strip bare format words again (may be exposed after year strip e.g. "Title - 2014 Flac")
    name = re.sub(rf"(\s+{bare_tech})+$", "", name, flags=re.IGNORECASE)
    # Strip CD/Disc prefix
    name = re.sub(r'^(CD|Disc|Disk)\d+[\s\-–.]+', '', name, flags=re.IGNORECASE)
    # Strip remaining bracket noise
    name = re.sub(r"\[[A-Z0-9\-\.\s\/]+\]", " ", name, flags=re.IGNORECASE)
    name = re.sub(r"\([A-Z0-9\-\.\s\/]+\)", " ", name, flags=re.IGNORECASE)
    # Strip dangling closing brackets (must run after potential partial strips)
    name = re.sub(r"[\[\(\]\)]+\s*$", "", name)
    # Normalise whitespace and trailing punctuation
    name = name.replace("_", " ")
    name = re.sub(r"\s+", " ", name)
    name = re.sub(r"\s*[-–.]\s*$", "", name)
    result = name.strip().strip('-').strip()
    return result if result else orig


def safe_disk_name(name: str) -> str:
    return "".join(c for c in name if c not in r'<>:"/\|?*').strip()


def parse_flat_folder(folder_name: str) -> tuple:
    """Parse 'Artist - Album Title - 2010' flat dir into (artist, album, year|None)."""
    year = None
    m = re.search(r'\b(19|20)\d{2}\b', folder_name)
    if m:
        year = int(m.group())
    # Remove year (with optional surrounding brackets and trailing dash)
    name = re.sub(r'\s*[\[\(]?(19|20)\d{2}[\]\)]?\s*[-–]?\s*', ' ', folder_name).strip()
    name = re.sub(r'\s*[-–.]\s*$', '', name).strip()
    # Split on first ' - ' to separate artist from album
    parts = re.split(r'\s+[-–]\s+', name, maxsplit=1)
    if len(parts) == 2:
        art = clean_name(parts[0].strip())
        alb = clean_name(parts[1].strip(), art)
    else:
        # No separator — treat the whole folder as the album, artist unknown
        art = clean_name(name)
        alb = art
    return art, alb, year


# ---------------------------------------------------------------------------
# File helpers
# ---------------------------------------------------------------------------

def _disc_no_from_dir(d: Path) -> Optional[int]:
    """Infer disc number from subdir names like CD1, Disc 2, Disk 3."""
    m = re.search(r'(?:cd|disc|disk)\s*(\d+)', d.name, re.IGNORECASE)
    return int(m.group(1)) if m else None


def iter_audio_files(d: Path):
    """Yield (file, disc_no) from d and one level of CD/Disc subdirs."""
    for f in sorted(d.iterdir()):
        if f.is_file() and f.suffix.lower() in AUDIO_EXTENSIONS:
            yield f, None
        elif f.is_dir() and not f.name.startswith('.'):
            disc = _disc_no_from_dir(f)
            for sf in sorted(f.iterdir()):
                if sf.is_file() and sf.suffix.lower() in AUDIO_EXTENSIONS:
                    yield sf, disc


def extract_metadata(file_path: Path) -> dict:
    meta = {
        "title": None, "artist": None, "album": None, "albumartist": None,
        "track_no": None, "disc_no": None, "duration_sec": None, "year": None,
        "genre": None, "composer": None, "sample_rate": None, "bit_depth": None,
        "channels": None,
    }
    try:
        from mutagen import File as MutagenFile
        audio = MutagenFile(str(file_path), easy=True)
        if audio:
            for k in ["title", "artist", "albumartist", "album", "genre", "composer"]:
                meta[k] = (audio.get(k) or [None])[0]
            tn = (audio.get("tracknumber") or [None])[0]
            meta["track_no"] = int(str(tn).split("/")[0]) if tn else None
            dn = (audio.get("discnumber") or [None])[0]
            meta["disc_no"] = int(str(dn).split("/")[0]) if dn else None
            date = (audio.get("date") or [None])[0]
            if date:
                ym = re.search(r"\b(19|20)\d{2}\b", str(date))
                if ym:
                    meta["year"] = int(ym.group())
            if audio.info:
                meta["duration_sec"] = round(getattr(audio.info, "length", 0), 2)
                meta["sample_rate"] = getattr(audio.info, "sample_rate", None)
                meta["bit_depth"] = getattr(audio.info, "bits_per_sample", None)
                meta["channels"] = getattr(audio.info, "channels", None)
    except Exception as e:
        logging.debug(f"Metadata error {file_path.name}: {e}")
    return meta


# ---------------------------------------------------------------------------
# Clean helpers (used by clean_all)
# ---------------------------------------------------------------------------

def _clean_artists(conn: sqlite3.Connection, execute: bool, lib_root: Path) -> None:
    for ar in conn.execute("SELECT id, name FROM artists").fetchall():
        new = clean_name(ar["name"])
        if new == ar["name"]:
            continue
        logging.info(f"Artist: '{ar['name']}' -> '{new}'")
        if execute and lib_root:
            old_f = lib_root / safe_disk_name(ar["name"])
            new_f = lib_root / safe_disk_name(new)
            
            if old_f.exists():
                if not new_f.exists():
                    old_f.rename(new_f)
                else:
                    # Both dirs exist — move album subdirs from old into new
                    for alb_sub in sorted(old_f.iterdir()):
                        if not alb_sub.is_dir():
                            continue
                        dest = new_f / alb_sub.name
                        if not dest.exists():
                            alb_sub.rename(dest)
                        else:
                            # Deep merge if album folder also exists
                            for tf in alb_sub.iterdir():
                                if not (dest / tf.name).exists():
                                    tf.rename(dest / tf.name)
                                else:
                                    tf.unlink()
                            try: alb_sub.rmdir()
                            except: pass
                    try: old_f.rmdir()
                    except: pass
                
                # Update DB paths for ALL tracks of this artist
                old_p = str(old_f) + os.sep
                new_p = str(new_f) + os.sep
                conn.execute(
                    "UPDATE tracks SET file_path = ? || SUBSTR(file_path, ?) "
                    "WHERE id IN (SELECT t.id FROM tracks t JOIN albums a ON t.album_id = a.id WHERE a.artist_id = ?) "
                    "AND file_path LIKE ? || '%'",
                    (new_p, len(old_p) + 1, ar["id"], old_p),
                )

        if execute:
            target = conn.execute("SELECT id FROM artists WHERE name = ?", (new,)).fetchone()
            if target:
                logging.info(f"  Merging '{ar['name']}' albums into existing '{new}'")
                conn.execute("UPDATE albums SET artist_id = ? WHERE artist_id = ?", (target["id"], ar["id"]))
                conn.execute("DELETE FROM artists WHERE id = ?", (ar["id"],))
            else:
                conn.execute("UPDATE artists SET name = ? WHERE id = ?", (new, ar["id"]))


def _clean_albums(conn: sqlite3.Connection, execute: bool, lib_root: Path) -> None:
    albums = conn.execute(
        "SELECT a.id, a.title, ar.id as artist_id, ar.name as artist_name "
        "FROM albums a JOIN artists ar ON a.artist_id = ar.id"
    ).fetchall()
    for al in albums:
        # Check if the album still exists (might have been merged in previous iteration)
        exists = conn.execute("SELECT 1 FROM albums WHERE id = ?", (al["id"],)).fetchone()
        if not exists: continue

        new = clean_name(al["title"], al["artist_name"])
        title_changed = new != al["title"]

        # Step 1: If title changed, check for merge target in DB
        if execute and title_changed:
            target = conn.execute(
                "SELECT id FROM albums WHERE artist_id = ? AND title = ? AND id != ?",
                (al["artist_id"], new, al["id"]),
            ).fetchone()
            if target:
                logging.info(f"  Merging duplicate album '{al['title']}' -> '{new}'")
                # Move tracks to target album
                conn.execute("UPDATE tracks SET album_id = ? WHERE album_id = ?", (target["id"], al["id"]))
                # If target has no cover but current does, copy it
                conn.execute(
                    "UPDATE albums SET cover_path = COALESCE(cover_path, (SELECT cover_path FROM albums WHERE id = ?)) WHERE id = ?",
                    (al["id"], target["id"])
                )
                conn.execute("DELETE FROM albums WHERE id = ?", (al["id"],))
                # Continue with the target album ID for potential folder rename
                al_id = target["id"]
                current_title = new
            else:
                conn.execute("UPDATE albums SET title = ? WHERE id = ?", (new, al["id"]))
                al_id = al["id"]
                current_title = new
        else:
            al_id = al["id"]
            current_title = al["title"]

        # Step 2: Handle folder rename/merge on disk
        if lib_root:
            track = conn.execute(
                "SELECT file_path FROM tracks WHERE album_id = ? AND file_path IS NOT NULL LIMIT 1", (al_id,)
            ).fetchone()
            if track and track["file_path"]:
                p = Path(track["file_path"])
                if p.exists():
                    old_f = p.parent
                    new_f = old_f.parent / safe_disk_name(current_title)
                    
                    if old_f != new_f:
                        logging.info(f"Album folder: '{old_f.name}' -> '{new_f.name}'")
                        if execute:
                            if not new_f.exists():
                                old_f.rename(new_f)
                            else:
                                # Merge tracks
                                for tf in old_f.iterdir():
                                    if tf.is_file() and tf.suffix.lower() in AUDIO_EXTENSIONS | IMAGE_EXTENSIONS:
                                        dest = new_f / tf.name
                                        if not dest.exists():
                                            tf.rename(dest)
                                        else:
                                            tf.unlink()
                                try: old_f.rmdir()
                                except: pass
                            
                            # Update DB paths
                            old_p = str(old_f) + os.sep
                            new_p = str(new_f) + os.sep
                            # Use a temporary replacement to avoid dups if some tracks were already at new path
                            conn.execute(
                                "UPDATE tracks SET file_path = ? || SUBSTR(file_path, ?) "
                                "WHERE album_id = ? AND file_path LIKE ? || '%'",
                                (new_p, len(old_p) + 1, al_id, old_p),
                            )


def _fix_paths(conn: sqlite3.Connection, execute: bool) -> None:
    """Fix duplicated dir segments: Artist/Album/Album/track → Artist/Album/track."""
    for t in conn.execute("SELECT id, file_path FROM tracks WHERE file_path IS NOT NULL").fetchall():
        p = Path(t["file_path"])
        parts = p.parts
        if len(parts) > 2 and parts[-2] == parts[-3]:
            new_p = Path(*(parts[:-3] + (parts[-2], parts[-1])))
            if new_p.exists():
                logging.info(f"Path fix: {t['file_path']} -> {new_p}")
                if execute:
                    conn.execute("UPDATE tracks SET file_path = ? WHERE id = ?", (str(new_p), t["id"]))


def _prune_missing_tracks(conn: sqlite3.Connection, execute: bool) -> None:
    """Remove tracks from DB if the file no longer exists on disk."""
    to_delete = []
    for t in conn.execute("SELECT id, file_path FROM tracks").fetchall():
        if not t["file_path"] or not Path(t["file_path"]).exists():
            to_delete.append(t["id"])
    
    if to_delete:
        logging.info(f"Pruning {len(to_delete)} missing tracks from DB...")
        if execute:
            ph = ",".join("?" * len(to_delete))
            conn.execute(f"DELETE FROM tracks WHERE id IN ({ph})", to_delete)
            # Cleanup empty albums/artists
            conn.execute("DELETE FROM albums WHERE id NOT IN (SELECT DISTINCT album_id FROM tracks)")
            conn.execute("DELETE FROM artists WHERE id NOT IN (SELECT DISTINCT artist_id FROM albums)")


# ---------------------------------------------------------------------------
# Scan helpers
# ---------------------------------------------------------------------------

def _should_skip(conn: sqlite3.Connection, files: list) -> bool:
    """Return True only if every file path is already registered in the DB."""
    if not files:
        return True
    ph = ",".join("?" * len(files))
    count = conn.execute(
        f"SELECT COUNT(*) FROM tracks WHERE file_path IN ({ph})", [str(f) for f in files]
    ).fetchone()[0]
    return count >= len(files)


# ---------------------------------------------------------------------------
# Commands
# ---------------------------------------------------------------------------

@app.command()
def scan(
    root: Optional[Path] = typer.Argument(None, help="Root music directory (defaults to MUSIC_PATH env var)"),
    library_name: Optional[str] = typer.Option(None, help="Override library name"),
    new_only: bool = typer.Option(False, "--new-only", help="Skip albums already in DB"),
    verbose: bool = typer.Option(False, "--verbose", help="Show skip reasons (DEBUG)"),
) -> None:
    """Scan a directory tree and import tracks into the DB."""
    if verbose:
        logging.getLogger().setLevel(logging.DEBUG)

    if root is None:
        env_val = os.getenv("MUSIC_PATH")
        if env_val:
            root = Path(env_val)
        else:
            logging.error("Error: Please provide root path or set MUSIC_PATH env variable.")
            raise typer.Exit(1)

    if not root.exists():
        logging.error(f"Path not found: {root}")
        raise typer.Exit(1)

    lib_n = library_name or root.name
    conn = get_db()
    conn.execute("INSERT OR IGNORE INTO libraries (name, root_path) VALUES (?, ?)", (lib_n, str(root)))
    lib_id = conn.execute("SELECT id FROM libraries WHERE name = ?", (lib_n,)).fetchone()["id"]
    PUBLIC_COVERS.mkdir(parents=True, exist_ok=True)
    logging.info(f"Scanning {root}...")
    found = 0

    VIDEO_EXTENSIONS = {".mp4", ".mkv", ".avi", ".mov", ".wmv", ".flv", ".webm"}

    def _insert_album(art_n: str, alb_n: str, alb_d: Path, folder_year: Optional[int] = None) -> None:
        nonlocal found
        audio = list(iter_audio_files(alb_d))
        if new_only and _should_skip(conn, [f for f, _ in audio]):
            logging.debug(f"Skip: {art_n} / {alb_n}")
            return
        logging.info(f"Processing: {art_n} / {alb_n}")
        conn.execute("INSERT OR IGNORE INTO artists (name) VALUES (?)", (art_n,))
        art_id = conn.execute("SELECT id FROM artists WHERE name = ?", (art_n,)).fetchone()["id"]
        conn.execute(
            "INSERT OR IGNORE INTO albums (library_id, artist_id, title) VALUES (?, ?, ?)",
            (lib_id, art_id, alb_n),
        )
        alb_id = conn.execute(
            "SELECT id FROM albums WHERE artist_id = ? AND title = ?", (art_id, alb_n)
        ).fetchone()["id"]
        for f, dir_disc in audio:
            m = extract_metadata(f)
            disc = m["disc_no"] or dir_disc
            year_val = m["year"] or folder_year
            conn.execute(
                "INSERT OR IGNORE INTO tracks "
                "(album_id, title, track_no, disc_no, duration_sec, format, file_path, "
                "size_bytes, composer, sample_rate, bit_depth, channels) "
                "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                (
                    alb_id, m["title"] or f.stem, m["track_no"], disc,
                    m["duration_sec"], f.suffix.lstrip('.'), str(f), f.stat().st_size,
                    m["composer"], m["sample_rate"], m["bit_depth"], m["channels"],
                ),
            )
            found += 1
            if year_val or m["genre"]:
                conn.execute(
                    "UPDATE albums SET year = COALESCE(year, ?), genre = COALESCE(genre, ?) WHERE id = ?",
                    (year_val, m["genre"], alb_id),
                )
        
        # Check for local cover after tracks inserted
        local_cover = None
        for name in ["album", "cover", "folder"]:
            for ext in [".jpg", ".jpeg", ".png", ".webp"]:
                p = alb_d / f"{name}{ext}"
                if p.exists():
                    local_cover = str(p.absolute())
                    break
            if local_cover: break
        
        if local_cover:
            conn.execute("UPDATE albums SET cover_path = ? WHERE id = ?", (local_cover, alb_id))

        # Check for local artist image (one level up from album dir)
        artist_dir = alb_d.parent
        local_artist = None
        for name in ["artists", "artist", "avatar"]:
            for ext in [".jpeg", ".jpg", ".png", ".webp"]:
                p = artist_dir / f"{name}{ext}"
                if p.exists():
                    local_artist = str(p.absolute())
                    break
            if local_artist: break
        
        if local_artist:
            conn.execute("UPDATE artists SET thumbnail_path = ? WHERE id = ?", (local_artist, art_id))

    # Recursive scan
    for dirpath, dirnames, filenames in os.walk(root):
        d = Path(dirpath)
        if any(p.startswith('.') for p in d.parts):
            continue
            
        # Filter out video files
        audio_files = [f for f in filenames if Path(f).suffix.lower() in AUDIO_EXTENSIONS]
        if not audio_files:
            continue

        # Determine artist/album from path
        rel = d.relative_to(root)
        parts = rel.parts
        
        if not parts:
            continue
            
        if len(parts) == 1:
            # Flat layout: "Artist - Album/" or just "Album"
            art_n, alb_n, year = parse_flat_folder(parts[0])
            _insert_album(art_n, alb_n, d, year)
        else:
            # Standard layout: Artist/Album/ or Artist/Year - Album/ or deeper
            art_n = clean_name(parts[0])
            # If it's a deep path like Artist/Sub/Album, keep parts[0] as Artist and parts[-1] as Album
            alb_n = clean_name(parts[-1], art_n)
            _insert_album(art_n, alb_n, d)

    conn.commit()
    conn.close()
    logging.info(f"Done. {found} tracks processed.")


@app.command()
def refresh(
    root: Optional[Path] = typer.Argument(None, help="Root music directory (defaults to MUSIC_PATH env var)"),
    execute: bool = typer.Option(False, "--execute", help="Apply changes (default: dry run)"),
    cover_limit: int = typer.Option(50, "--covers", help="Number of covers to download"),
) -> None:
    """Full library update: scan new files, clean names, sync folders, and fetch covers."""
    if root is None:
        env_val = os.getenv("MUSIC_PATH")
        if env_val:
            root = Path(env_val)
        else:
            logging.error("Error: Please provide root path or set MUSIC_PATH env variable.")
            raise typer.Exit(1)

    logging.info(f"🚀 Starting library refresh for: {root}")
    
    # 1. Ingest (Scan for new tracks)
    logging.info("--- Step 1: Scanning for new tracks ---")
    scan(root=root, library_name=None, new_only=True, verbose=False)
    
    # 2. Sync (Clean names + Folder structure cleanup + Prune)
    logging.info("--- Step 2: Cleaning names and synchronizing folder structure ---")
    sync(execute=execute, dest=None)
    
    # 3. Fetch Covers
    if execute:
        logging.info("--- Step 3: Fetching missing covers ---")
        try:
            download_covers(limit=cover_limit)
        except Exception as e:
            logging.error(f"Error downloading covers: {e}")
    
    logging.info("✅ Refresh complete!")


@app.command()
def ingest(
    root: Path = typer.Argument(..., help="Root music directory"),
    library_name: Optional[str] = typer.Option(None),
    execute: bool = typer.Option(False, "--execute", help="Apply changes (default: dry run)"),
    verbose: bool = typer.Option(False, "--verbose"),
) -> None:
    """Scan for new albums then clean names and prune empty dirs."""
    backup_db()
    scan(root=root, library_name=library_name, new_only=True, verbose=verbose)
    clean_all(execute=execute)


@app.command()
def clean_all(
    execute: bool = typer.Option(False, "--execute", help="Apply changes (default: dry run)"),
) -> None:
    """Clean artist/album names and fix stale paths. Prunes empty dirs when --execute."""
    backup_db()
    if not execute:
        logging.info("=== DRY RUN ===")
    conn = get_db()
    lib_r = _lib_root(conn)
    if not lib_r:
        logging.error("No library found. Run scan first.")
        conn.close()
        raise typer.Exit(1)
    _clean_artists(conn, execute, lib_r)
    _clean_albums(conn, execute, lib_r)
    _fix_paths(conn, execute)
    _prune_missing_tracks(conn, execute)
    if execute:
        conn.commit()
        logging.info("Finished. Pruning empty dirs...")
        prune(root=lib_r, execute=True)
    else:
        logging.info("Finished (dry run).")
    conn.close()


@app.command()
def sync(
    execute: bool = typer.Option(False, "--execute", help="Apply changes (default: dry run)"),
    dest: Optional[Path] = typer.Option(None, help="Override destination root"),
) -> None:
    """Clean names, reorganise files to Artist/Year - Album/ structure, prune empty dirs."""
    backup_db()
    from collections import defaultdict
    conn = get_db()
    lib_r = _lib_root(conn)
    if not lib_r:
        logging.error("No library found. Run scan first.")
        conn.close()
        raise typer.Exit(1)

    # Step 1: clean artist/album names and fix stale paths in DB
    if not execute:
        logging.info("=== DRY RUN ===")
    _clean_artists(conn, execute, lib_r)
    _clean_albums(conn, execute, lib_r)
    _fix_paths(conn, execute)
    _prune_missing_tracks(conn, execute)
    if execute:
        conn.commit()

    base = dest or lib_r
    tracks = conn.execute(
        "SELECT t.id, t.file_path, a.title AS alb_t, ar.name AS art_n, a.year "
        "FROM tracks t JOIN albums a ON t.album_id = a.id JOIN artists ar ON a.artist_id = ar.id "
        "WHERE t.file_path IS NOT NULL"
    ).fetchall()

    # Build per-source-dir move plan: {src_dir: [(old, new, track_id), ...]}
    plan: dict = defaultdict(list)
    for t in tracks:
        old = Path(t["file_path"])
        if not old.exists():
            continue
        alb_f = safe_disk_name(t["alb_t"])
        new = base / safe_disk_name(t["art_n"]) / alb_f / old.name
        if old.resolve() != new.resolve():
            plan[old.parent].append((old, new, t["id"]))

    moved = 0
    for src_dir, moves in sorted(plan.items()):
        dest_dir = moves[0][1].parent
        logging.info(f"Dir: {src_dir.name} -> {dest_dir.relative_to(base)}")
        if execute:
            dest_dir.mkdir(parents=True, exist_ok=True)
        for old, new, track_id in moves:
            logging.info(f"  {old.name}")
            if execute:
                try:
                    if new.exists():
                        # Dest already registered in DB — old row is the stale dup, delete it
                        dup = conn.execute("SELECT id FROM tracks WHERE file_path = ?", (str(new),)).fetchone()
                        if dup:
                            conn.execute("DELETE FROM tracks WHERE id = ?", (track_id,))
                            logging.info(f"  Dedup: removed stale row for {old.name}")
                        else:
                            logging.warning(f"  Skip (exists, unregistered): {new.name}")
                        continue
                    shutil.move(str(old), str(new))
                    conn.execute("UPDATE tracks SET file_path = ? WHERE id = ?", (str(new), track_id))
                    moved += 1
                except OSError as e:
                    logging.warning(f"  Move failed ({old.name}): {e}")

        if execute:
            # Move cover/image files from source dir to destination
            for img in src_dir.iterdir():
                if img.is_file() and img.suffix.lower() in IMAGE_EXTENSIONS:
                    dest_img = dest_dir / img.name
                    if not dest_img.exists():
                        shutil.move(str(img), str(dest_img))
                        logging.info(f"  Image: {img.name}")
            # Remove source dir if now empty
            try:
                src_dir.rmdir()
                logging.info(f"  Removed empty dir: {src_dir.name}")
            except OSError:
                pass  # not empty (other files remain)

    if execute:
        conn.commit()
    conn.close()
    logging.info(f"Sync {'applied' if execute else 'dry run'}: {moved} audio files moved.")

    # Step 3: prune any remaining empty dirs
    if execute:
        prune(root=lib_r, execute=True)


@app.command()
def prune(
    root: Optional[Path] = typer.Argument(None, help="Directory to prune (default: library root)"),
    execute: bool = typer.Option(False, "--execute"),
) -> None:
    """Remove empty directories under the library root."""
    if not root:
        conn = get_db()
        root = _lib_root(conn)
        conn.close()
        if not root:
            logging.error("No library found.")
            raise typer.Exit(1)
    if not execute:
        logging.info(f"=== DRY RUN: Pruning {root} ===")
    count = 0
    for dp, _, _ in os.walk(root, topdown=False):
        p = Path(dp)
        if p == root:
            continue
        try:
            if p.is_dir() and not any(p.iterdir()):
                logging.info(f"Prune: {p}")
                if execute:
                    p.rmdir()
                count += 1
        except OSError:
            pass
    logging.info(f"Done. {count} empty dirs {'removed' if execute else 'found'}.")


@app.command()
def merge_albums(
    execute: bool = typer.Option(False, "--execute"),
) -> None:
    """Merge albums whose names clean to the same title under the same artist."""
    conn = get_db()
    albums = conn.execute(
        "SELECT a.id, a.title, ar.id AS artist_id, ar.name AS artist_name "
        "FROM albums a JOIN artists ar ON a.artist_id = ar.id"
    ).fetchall()
    seen: dict = {}
    merges = 0
    for al in albums:
        cleaned = clean_name(al["title"], al["artist_name"])
        key = (al["artist_id"], cleaned)
        existing = conn.execute(
            "SELECT id FROM albums WHERE artist_id = ? AND title = ?", (al["artist_id"], cleaned)
        ).fetchone()
        target_id = existing["id"] if existing else seen.get(key)
        if target_id and target_id != al["id"]:
            logging.info(f"Merge album: '{al['title']}' -> '{cleaned}' ({al['artist_name']})")
            if execute:
                conn.execute("UPDATE tracks SET album_id = ? WHERE album_id = ?", (target_id, al["id"]))
                conn.execute("DELETE FROM albums WHERE id = ?", (al["id"],))
                merges += 1
        else:
            seen[key] = al["id"]
    if execute:
        conn.commit()
    conn.close()
    logging.info(f"Merge albums {'applied' if execute else 'dry run'}: {merges} merged.")


@app.command()
def merge_artists(
    execute: bool = typer.Option(False, "--execute"),
) -> None:
    """Merge artists whose names normalise to the same string (e.g. AC/DC vs ACDC)."""
    conn = get_db()
    artists = conn.execute("SELECT id, name FROM artists").fetchall()
    seen: dict = {}
    merges: list = []
    for ar in artists:
        norm = re.sub(r'[^a-z0-9]', '', ar["name"].lower())
        if norm in seen:
            merges.append((ar["id"], ar["name"], seen[norm]))
        else:
            seen[norm] = ar["id"]
    for src_id, src_n, tar_id in merges:
        tar_n = conn.execute("SELECT name FROM artists WHERE id = ?", (tar_id,)).fetchone()["name"]
        logging.info(f"Merge artist: '{src_n}' -> '{tar_n}'")
        if execute:
            conn.execute("UPDATE albums SET artist_id = ? WHERE artist_id = ?", (tar_id, src_id))
            conn.execute("DELETE FROM artists WHERE id = ?", (src_id,))
    if execute:
        conn.commit()
    conn.close()
    logging.info(f"Merge artists {'applied' if execute else 'dry run'}: {len(merges)} merged.")


@app.command("reconcile-paths")
def reconcile_paths(
    root: Path = typer.Argument(..., help="Root music directory"),
    execute: bool = typer.Option(False, "--execute", help="Apply changes"),
) -> None:
    """Scan disk and update DB paths for tracks that have moved."""
    conn = get_db()
    tracks = conn.execute("SELECT id, title, file_path FROM tracks").fetchall()
    
    # Map (filename) -> List of DB Records
    # We assume filename is unique enough for finding
    db_map = {}
    for t in tracks:
        if not t["file_path"]: continue
        name = Path(t["file_path"]).name
        if name not in db_map: db_map[name] = []
        db_map[name].append(t)
        
    logging.info(f"Scanning disk for {len(tracks)} tracks...")
    found = 0
    for path in root.rglob("*"):
        if path.is_file() and path.suffix.lower() in AUDIO_EXTENSIONS:
            if path.name in db_map:
                candidates = db_map[path.name]
                for cand in candidates:
                    if str(path) != cand["file_path"]:
                        logging.info(f"Match found: '{cand['title']}' moved to '{path}'")
                        if execute:
                            # 1. Clear the path that conflicts if it's not the one we're moving
                            conn.execute("UPDATE tracks SET file_path = ? WHERE file_path = ?", (None, str(path)))
                            # 2. Update to new path
                            conn.execute("UPDATE tracks SET file_path = ? WHERE id = ?", (str(path), cand["id"]))
                            found += 1
    
    if execute:
        conn.commit()
    conn.close()
    logging.info(f"Reconciled {found} paths.")

def _clean(s: str) -> str:
    if not s:
        return ""
    s = s.replace("_", " ")
    s = re.sub(r"[\(\[\{].*?[\)\]\}]", "", s)
    keywords = [
        "flac", "mp3", "24-bit", "24bit", "96khz", "44.1khz", "vinyl", "rip",
        "remastered", "remaster", "edition", "deluxe", "limited", "320kbps",
        "torrents.ru", "image", "full album", "mono", "stereo",
    ]
    s = re.sub(r"\b(" + "|".join(keywords) + r")\b", "", s, flags=re.IGNORECASE)
    s = re.sub(r"^\b(19|20)\d{2}\b[\s\-_]*", "", s)
    s = re.sub(r"[\s\-_]*\b(19|20)\d{2}\b$", "", s)
    s = re.sub(r"^\d+[\s\.\-_]+", "", s)
    return re.sub(r"\s+", " ", s).strip()

@app.command()
def download_covers(limit: int = typer.Option(50, "--limit", help="Number of covers to download")):
    """Attempt to download missing album covers from iTunes/Bandcamp/MusicBrainz."""
    import requests
    
    HEADERS = {"User-Agent": "Thrumaforge/1.0 ( music@thrumaforge.local )"}
    MB_DELAY = 1.0  # seconds between MB requests

    def _get_mbid(art: str, alb: str) -> Optional[str]:
        try:
            r = requests.get(
                "https://musicbrainz.org/ws/2/release/",
                params={"query": f'artist:"{art}" AND release:"{alb}"', "fmt": "json", "limit": 3},
                headers=HEADERS,
                timeout=10,
            )
            if r.status_code == 403:
                time.sleep(5)
                return None
            releases = r.json().get("releases", [])
            return releases[0]["id"] if releases else None
        except Exception as e:
            logging.debug(f"MusicBrainz error: {e}")
            return None

    def _get_itunes_cover(art: str, alb: str) -> Optional[str]:
        try:
            query = f"{art} {alb}"
            r = requests.get(
                "https://itunes.apple.com/search",
                params={"term": query, "entity": "album", "limit": 1},
                headers=HEADERS,
                timeout=10,
            )
            results = r.json().get("results", [])
            if results:
                # Replace 100x100 with 1000x1000 for high-res
                url = results[0].get("artworkUrl100")
                if url: return url.replace("100x100bb", "1000x1000bb")
            return None
        except Exception as e:
            logging.debug(f"iTunes error: {e}")
            return None

    def _get_bandcamp_cover(art: str, alb: str) -> Optional[str]:
        try:
            query = f"{art} {alb}"
            search_url = f"https://bandcamp.com/search?q={requests.utils.quote(query)}&item_type=a"
            r = requests.get(search_url, headers=HEADERS, timeout=10)
            # Find first result link: <div class="heading"><a href="...">
            match = re.search(r'class="heading">\s*<a href="([^"]+)"', r.text)
            if not match: return None
            
            # Fetch the album page
            album_url = match.group(1)
            if not album_url.startswith("http"): album_url = "https:" + album_url
            ar = requests.get(album_url, headers=HEADERS, timeout=10)
            
            # Find og:image
            img_match = re.search(r'<meta property="og:image" content="([^"]+)"', ar.text)
            return img_match.group(1) if img_match else None
        except Exception as e:
            logging.debug(f"Bandcamp error: {e}")
            return None

    def _download_from_url(url: str, target_dir: Path) -> Optional[str]:
        try:
            ir = requests.get(url, stream=True, timeout=30)
            ir.raise_for_status()
            target = target_dir / "album.jpg"
            with open(target, "wb") as fh:
                for chunk in ir.iter_content(8192):
                    fh.write(chunk)
            return str(target.absolute())
        except Exception as e:
            logging.debug(f"Download error: {e}")
            return None

    def _download_cover(mbid: str, target_dir: Path) -> Optional[str]:
        try:
            r = requests.get(f"https://coverartarchive.org/release/{mbid}", timeout=10)
            if r.status_code == 404:
                return None
            for img in r.json().get("images", []):
                if img.get("front"):
                    return _download_from_url(img["image"], target_dir)
        except Exception as e:
            logging.debug(f"Cover Art Archive error: {e}")
        return None

    conn = get_db()
    albums = conn.execute(
        "SELECT a.id, a.title, ar.name, (SELECT file_path FROM tracks WHERE album_id = a.id LIMIT 1) as sample_path "
        "FROM albums a JOIN artists ar ON a.artist_id = ar.id "
        "WHERE a.cover_path IS NULL OR a.cover_path = ''"
    ).fetchall()
    logging.info(f"{len(albums)} albums missing covers")
    count = 0
    for row in albums:
        if count >= limit:
            break
        alb_id, title, art, sample_path = row["id"], row["title"], row["name"], row["sample_path"]
        
        if not sample_path:
            continue
            
        album_dir = Path(sample_path).parent
        
        # Check for local cover first
        local_cover = None
        for name in ["cover", "album", "folder"]:
            for ext in [".jpg", ".jpeg", ".png", ".webp"]:
                p = album_dir / f"{name}{ext}"
                if p.exists():
                    local_cover = str(p.absolute())
                    break
            if local_cover: break
            
        if local_cover:
            logging.info(f"  Found local cover for '{art}' - '{title}': {local_cover}")
            conn.execute("UPDATE albums SET cover_path = ? WHERE id = ?", (local_cover, alb_id))
            conn.commit()
            count += 1
            continue

        c_art, c_title = _clean(art), _clean(title)
        if not c_title or not c_art:
            logging.debug(f"Skipping empty title/artist after clean: '{art}' - '{title}'")
            continue

        # If title contains artist name, try to strip it, BUT if they are identical (self-titled)
        # or it results in empty string, keep the original cleaned title.
        if c_art.lower() in c_title.lower() and c_art.lower() != c_title.lower():
            stripped = re.sub(re.escape(c_art) + r"[\s\-_]*", "", c_title, flags=re.IGNORECASE).strip()
            if stripped:
                c_title = stripped
        
        logging.info(f"[{count + 1}/{limit}] '{c_art}' - '{c_title}'")
        
        # 1. Try iTunes (Best quality 1000x1000)
        img_url = _get_itunes_cover(c_art, c_title)
        if img_url:
            logging.debug(f"  iTunes match: {img_url}")
            fn = _download_from_url(img_url, album_dir)
            if fn:
                conn.execute("UPDATE albums SET cover_path = ? WHERE id = ?", (fn, alb_id))
                conn.commit()
                count += 1
                logging.info(f"  -> {fn} (iTunes)")
                continue
        else:
            logging.debug("  iTunes: no match")

        # 2. Try Bandcamp (Great for indie/metal)
        img_url = _get_bandcamp_cover(c_art, c_title)
        if img_url:
            logging.debug(f"  Bandcamp match: {img_url}")
            fn = _download_from_url(img_url, album_dir)
            if fn:
                conn.execute("UPDATE albums SET cover_path = ? WHERE id = ?", (fn, alb_id))
                conn.commit()
                count += 1
                logging.info(f"  -> {fn} (Bandcamp)")
                continue
        else:
            logging.debug("  Bandcamp: no match")

        # 3. Fallback to MusicBrainz
        mbid = _get_mbid(c_art, c_title)
        if mbid:
            logging.debug(f"  MusicBrainz ID: {mbid}")
            fn = _download_cover(mbid, album_dir)
            if fn:
                conn.execute("UPDATE albums SET cover_path = ? WHERE id = ?", (fn, alb_id))
                conn.commit()
                count += 1
                logging.info(f"  -> {fn} (MusicBrainz)")
        else:
            logging.debug("  MusicBrainz: no match")
        
        time.sleep(MB_DELAY)
    conn.close()


if __name__ == "__main__":
    app()
