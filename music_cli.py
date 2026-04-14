#!/usr/bin/env python3
import os, re, sqlite3, logging, shutil, sys
from pathlib import Path
from typing import Optional, List
import typer
from datetime import datetime

app = typer.Typer(help="Music Tracker CLI - Unified tool for library management")

AUDIO_EXTENSIONS = {".flac", ".mp3", ".aac", ".m4a", ".ogg", ".opus", ".wav", ".alac", ".wv", ".ape"}
DB_PATH = "music.db"
PUBLIC_COVERS = Path("public/covers")

logging.basicConfig(level=logging.INFO, format="[%(levelname)s] %(message)s", handlers=[logging.StreamHandler(sys.stdout)])

def get_db():
    conn = sqlite3.connect(DB_PATH); conn.execute("PRAGMA foreign_keys = ON"); conn.execute("PRAGMA journal_mode = WAL"); conn.row_factory = sqlite3.Row; return conn

def clean_name(name: str, artist_name: Optional[str] = None) -> str:
    if not name: return ""
    orig_name = name
    name = re.sub(r"\s*[\[\(](torrents?|rutracker|nnm[\-\s]?club|piratebay|tpb|nyaa|kinozal|bitme|redacted|what\.cd)[\]\)]\s*", " ", name, flags=re.IGNORECASE)
    tech_pattern = r"(flac|mp3|aac|ogg|opus|alac|wav|ape|wv|\d+\s*kbps|\d+[\-\s]?bit|hi[\-\s]?res|lossless|cd\s*\d*|dvd|vinyl|web[\-\s]?dl?|promo|remaster(ed)?|deluxe(\s+edition)?|bonus(\s+tracks?)?|reissue|digipak|limited(\s+edition)?|anniversary|explicit|clean|censored|ep|single|tr\d+[\-\s]?\d+|of|high\s?res)"
    name = re.sub(rf"\s*[\[\(]{tech_pattern}[\]\)]\s*", " ", name, flags=re.IGNORECASE)
    if artist_name:
        name = re.sub(rf'^(CD|Disc)\d+\s+{re.escape(artist_name)}\s*[-–]\s*', '', name, flags=re.IGNORECASE)
        name = re.sub(rf'^{re.escape(artist_name)}\s*[-–]\s*', '', name, flags=re.IGNORECASE)
        name = re.sub(rf'^\d+\s+{re.escape(artist_name)}\s+', '', name, flags=re.IGNORECASE)
    name = re.sub(r"^\s*(19|20)\d{2}([\s\-–.]+)?", "", name)
    name = re.sub(r"([\s\-–.]+)?(19|20)\d{2}\s*$", "", name)
    name = re.sub(r"\s*[\[\(](19|20)\d{2}[\]\)]\s*", " ", name)
    name = re.sub(r'^(CD|Disc|Disk)\d+[\s\-–.]+', '', name, flags=re.IGNORECASE)
    name = re.sub(r"\[[A-Z0-9\-\.\s\/]+\]", " ", name, flags=re.IGNORECASE)
    name = re.sub(r"\([A-Z0-9\-\.\s\/]+\)", " ", name, flags=re.IGNORECASE)
    name = name.replace("_", " "); name = re.sub(r"\s+", " ", name); name = re.sub(r"\s*[-–.]\s*$", "", name)
    res = name.strip().strip('-').strip()
    return res if res else orig_name

def safe_disk_name(name: str) -> str: return "".join(c for c in name if c not in '<>:"/\|?*').strip()

def extract_metadata(file_path: Path) -> dict:
    meta = {"title": None, "artist": None, "album": None, "albumartist": None, "track_no": None, "disc_no": None, "duration_sec": None, "year": None, "genre": None, "composer": None, "sample_rate": None, "bit_depth": None, "channels": None}
    try:
        from mutagen import File as MutagenFile
        audio = MutagenFile(str(file_path), easy=True)
        if audio:
            for k in ["title", "artist", "albumartist", "album", "genre", "composer"]: meta[k] = (audio.get(k) or [None])[0]
            tn = (audio.get("tracknumber") or [None])[0]; meta["track_no"] = int(str(tn).split("/")[0]) if tn else None
            dn = (audio.get("discnumber") or [None])[0]; meta["disc_no"] = int(str(dn).split("/")[0]) if dn else None
            date = (audio.get("date") or [None])[0]
            if date:
                match = re.search(r"\b(19|20)\d{2}\b", str(date))
                if match: meta["year"] = int(match.group())
            if audio.info:
                meta["duration_sec"] = round(getattr(audio.info, "length", 0), 2); meta["sample_rate"] = getattr(audio.info, "sample_rate", None); meta["bit_depth"] = getattr(audio.info, "bits_per_sample", None); meta["channels"] = getattr(audio.info, "channels", None)
    except Exception: pass
    return meta

def _clean_artists(conn, execute: bool, lib_root: Optional[Path]):
    artists = conn.execute("SELECT id, name FROM artists").fetchall()
    for ar in artists:
        new = clean_name(ar["name"])
        if new != ar["name"]:
            logging.info(f"Artist: '{ar['name']}' -> '{new}'")
            if execute and lib_root:
                old_f = lib_root / safe_disk_name(ar["name"]); new_f = lib_root / safe_disk_name(new)
                if old_f.exists() and not new_f.exists():
                    old_f.rename(new_f); old_p = str(old_f) + os.sep; new_p = str(new_f) + os.sep
                    conn.execute("UPDATE tracks SET file_path = ? || SUBSTR(file_path, ?) WHERE file_path LIKE ? || '%'", (new_p, len(old_p) + 1, old_p))
                try: conn.execute("UPDATE artists SET name = ? WHERE id = ?", (new, ar["id"]))
                except sqlite3.IntegrityError: logging.warning(f"  Collision: '{new}' exists.")

def _clean_albums(conn, execute: bool, lib_root: Optional[Path]):
    albums = conn.execute("SELECT a.id, a.title, ar.name as artist_name, ar.id as artist_id FROM albums a JOIN artists ar ON a.artist_id = ar.id").fetchall()
    for al in albums:
        new = clean_name(al["title"], al["artist_name"])
        if new != al["title"]:
            logging.info(f"Album:  '{al['title']}' -> '{new}' ({al['artist_name']})")
            if execute and lib_root:
                track = conn.execute("SELECT file_path FROM tracks WHERE album_id = ? LIMIT 1", (al["id"],)).fetchone()
                if track:
                    old_f = Path(track["file_path"]).parent; new_f = old_f.parent / safe_disk_name(new)
                    if old_f.exists() and not new_f.exists():
                        old_f.rename(new_f); old_p = str(old_f) + os.sep; new_p = str(new_f) + os.sep
                        conn.execute("UPDATE tracks SET file_path = ? || SUBSTR(file_path, ?) WHERE album_id = ? AND file_path LIKE ? || '%'", (new_p, len(old_p) + 1, al["id"], old_p))
                try: conn.execute("UPDATE albums SET title = ? WHERE id = ?", (new, al["id"]))
                except sqlite3.IntegrityError: logging.warning(f"  Collision: '{new}' exists.")

def _fix_paths(conn, execute: bool):
    tracks = conn.execute("SELECT id, file_path FROM tracks").fetchall()
    for t in tracks:
        p = Path(t["file_path"]); parts = p.parts
        if len(parts) > 2 and parts[-2] == parts[-3]:
            new_p = Path(*(parts[:-3] + (parts[-2], parts[-1])))
            if new_p.exists():
                logging.info(f"Path Fix: {t['file_path']} -> {new_p}")
                if execute: conn.execute("UPDATE tracks SET file_path = ? WHERE id = ?", (str(new_p), t["id"]))

@app.command()
def merge_albums(execute: bool = typer.Option(False, "--execute")):
    """Merge albums that clean to the same title for an artist."""
    conn = get_db(); albums = conn.execute("SELECT a.id, a.title, ar.id as artist_id, ar.name as artist_name FROM albums a JOIN artists ar ON a.artist_id = ar.id").fetchall()
    seen = {}; merges = 0
    for al in albums:
        clean = clean_name(al["title"], al["artist_name"]); key = (al["artist_id"], clean)
        existing = conn.execute("SELECT id FROM albums WHERE artist_id = ? AND title = ?", (al["artist_id"], clean)).fetchone()
        target_id = existing["id"] if existing else seen.get(key)
        if target_id and target_id != al["id"]:
            logging.info(f"Merge Album: '{al['title']}' -> '{clean}' ({al['artist_name']})")
            if execute:
                conn.execute("UPDATE tracks SET album_id = ? WHERE album_id = ?", (target_id, al["id"]))
                conn.execute("DELETE FROM albums WHERE id = ?", (al["id"],)); merges += 1
        else: seen[key] = al["id"]
    if execute: conn.commit(); logging.info(f"Merged {merges} albums.")
    conn.close()

@app.command()
def scan(root: Path = typer.Argument(...), library_name: Optional[str] = None, new_only: bool = False):
    if not root.exists(): return
    lib_n = library_name or root.name; conn = get_db(); conn.execute("INSERT OR IGNORE INTO libraries (name, root_path) VALUES (?, ?)", (lib_n, str(root)))
    lib_id = conn.execute("SELECT id FROM libraries WHERE name = ?", (lib_n,)).fetchone()["id"]; PUBLIC_COVERS.mkdir(parents=True, exist_ok=True); logging.info(f"Scanning {root}...")
    found = 0
    for art_d in sorted(root.iterdir()):
        if not art_d.is_dir() or art_d.name.startswith("."): continue
        art_n = clean_name(art_d.name)
        for alb_d in sorted(art_d.iterdir()):
            if not alb_d.is_dir() or alb_d.name.startswith("."): continue
            if new_only:
                if conn.execute("SELECT 1 FROM albums a JOIN artists ar ON a.artist_id = ar.id WHERE ar.name = ? AND a.title LIKE ?", (art_n, f"%{alb_d.name}%")).fetchone(): continue
            alb_n = clean_name(alb_d.name, art_n); logging.info(f"Processing: {art_n} / {alb_n}")
            conn.execute("INSERT OR IGNORE INTO artists (name) VALUES (?)", (art_n,))
            art_id = conn.execute("SELECT id FROM artists WHERE name = ?", (art_n,)).fetchone()["id"]
            conn.execute("INSERT OR IGNORE INTO albums (library_id, artist_id, title) VALUES (?, ?, ?)", (lib_id, art_id, alb_n))
            alb_id = conn.execute("SELECT id FROM albums WHERE artist_id = ? AND title = ?", (art_id, alb_n)).fetchone()["id"]
            for f in sorted(alb_d.iterdir()):
                if f.suffix.lower() not in AUDIO_EXTENSIONS: continue
                m = extract_metadata(f); conn.execute("INSERT OR IGNORE INTO tracks (album_id, title, track_no, disc_no, duration_sec, format, file_path, size_bytes, composer, sample_rate, bit_depth, channels) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", (alb_id, m["title"] or f.stem, m["track_no"], m["disc_no"], m["duration_sec"], f.suffix.lstrip('.'), str(f), f.stat().st_size, m["composer"], m["sample_rate"], m["bit_depth"], m["channels"]))
                found += 1
                if m["year"] or m["genre"]: conn.execute("UPDATE albums SET year = COALESCE(year, ?), genre = COALESCE(genre, ?) WHERE id = ?", (m["year"], m["genre"], alb_id))
    conn.commit(); conn.close(); logging.info(f"Done. Added/Verified {found} tracks.")

@app.command()
def clean_all(execute: bool = typer.Option(False, "--execute")):
    if not execute: logging.info("=== DRY RUN ===")
    conn = get_db(); lib_r = Path(conn.execute("SELECT root_path FROM libraries LIMIT 1").fetchone()["root_path"])
    _clean_artists(conn, execute, lib_r); _clean_albums(conn, execute, lib_r); _fix_paths(conn, execute)
    if execute:
        conn.commit(); logging.info("Finished. Pruning..."); prune(root=lib_r, execute=True)
    else: logging.info("Finished (Dry Run).")
    conn.close()

@app.command()
def sync(execute: bool = False, dest: Optional[Path] = None):
    conn = get_db(); tracks = conn.execute("SELECT t.id, t.file_path, a.title as alb_t, ar.name as art_n, a.year FROM tracks t JOIN albums a ON t.album_id = a.id JOIN artists ar ON a.artist_id = ar.id").fetchall(); lib_r = Path(conn.execute("SELECT root_path FROM libraries LIMIT 1").fetchone()["root_path"]); base = dest or lib_r; moved = 0
    for t in tracks:
        old = Path(t["file_path"])
        if not old.exists(): continue
        art_f = safe_disk_name(t["art_n"]); alb_f = safe_disk_name(t["alb_t"])
        if t["year"]: alb_f = f"{t['year']} - {alb_f}"
        new = base / art_f / alb_f / old.name
        if old.resolve() != new.resolve():
            logging.info(f"Sync: {old.name} -> {art_f}/{alb_f}/")
            if execute:
                new.parent.mkdir(parents=True, exist_ok=True); shutil.move(str(old), str(new)); conn.execute("UPDATE tracks SET file_path = ? WHERE id = ?", (str(new), t["id"])); moved += 1
    if execute: conn.commit()
    conn.close(); logging.info(f"Sync finished. {moved} moved.")

@app.command()
def prune(root: Optional[Path] = None, execute: bool = False):
    if not root:
        conn = get_db(); row = conn.execute("SELECT root_path FROM libraries LIMIT 1").fetchone(); conn.close()
        if not row: return
        root = Path(row["root_path"])
    if not execute: logging.info(f"=== DRY RUN: Pruning {root} ===")
    count = 0
    for dp, dns, fns in os.walk(root, topdown=False):
        p = Path(dp)
        if p == root: continue
        try:
            if p.exists() and p.is_dir() and not any(p.iterdir()):
                logging.info(f"Prune: Removing {p}")
                if execute: p.rmdir()
                count += 1
        except: pass
    logging.info(f"Done. Found {count} empty.")

@app.command()
def merge_artists(execute: bool = False):
    conn = get_db(); artists = conn.execute("SELECT id, name FROM artists").fetchall(); seen = {}; merges = []
    for ar in artists:
        norm = re.sub(r'[^a-z0-9]', '', ar["name"].lower())
        if norm in seen: merges.append((ar["id"], ar["name"], seen[norm]))
        else: seen[norm] = ar["id"]
    for src_id, src_n, tar_id in merges:
        tar_n = conn.execute("SELECT name FROM artists WHERE id = ?", (tar_id,)).fetchone()["name"]
        logging.info(f"Merge: '{src_n}' -> '{tar_n}'")
        if execute: conn.execute("UPDATE albums SET artist_id = ? WHERE artist_id = ?", (tar_id, src_id)); conn.execute("DELETE FROM artists WHERE id = ?", (src_id,))
    if execute: conn.commit()
    conn.close(); logging.info("Merge finished.")

@app.command("fetch-covers")
def fetch_covers(limit: int = 20):
    import requests, time; MB_DELAY = 1.2; HEADERS = {"User-Agent": "ThrumaForgeCoverFetcher/2.0"}
    def _clean(s: str) -> str:
        if not s: return ""
        s = s.replace("_", " "); s = re.sub(r"[\(\[\{].*?[\)\]\}]", "", s)
        keywords = ["flac","mp3","24-bit","24bit","96khz","44.1khz","vinyl","rip","remastered","remaster","edition","deluxe","limited","320kbps","torrents.ru","image","full album","mono","stereo"]
        s = re.sub(r"\b(" + "|".join(keywords) + r")\b", "", s, flags=re.IGNORECASE)
        s = re.sub(r"^\b(19|20)\d{2}\b[\s\-_]*", "", s); s = re.sub(r"[\s\-_]*\b(19|20)\d{2}\b$", "", s); s = re.sub(r"^\d+[\s\.\-_]+", "", s)
        return re.sub(r"\s+", " ", s).strip()
    def _get_mbid(art, alb):
        try:
            r = requests.get("https://musicbrainz.org/ws/2/release/", params={"query": f'artist:"{art}" AND release:"{alb}"', "fmt": "json", "limit": 3}, headers=HEADERS)
            if r.status_code == 403: time.sleep(5); return None
            rs = r.json().get("releases", []); return rs[0]["id"] if rs else None
        except: return None
    def _dl(mbid, alb_id):
        try:
            r = requests.get(f"https://coverartarchive.org/release/{mbid}")
            if r.status_code == 404: return None
            for im in r.json().get("images", []):
                if im.get("front"):
                    img_u = im["image"]; ir = requests.get(img_u, stream=True); ir.raise_for_status()
                    PUBLIC_COVERS.mkdir(parents=True, exist_ok=True); target = PUBLIC_COVERS / f"album_{alb_id}{Path(img_u).suffix.lower() or '.jpg'}"
                    with open(target, "wb") as f:
                        for c in ir.iter_content(8192): f.write(c)
                    return target.name
        except: return None
    conn = get_db(); albums = conn.execute("SELECT a.id, a.title, ar.name FROM albums a JOIN artists ar ON a.artist_id = ar.id WHERE a.cover_path IS NULL OR a.cover_path = ''").fetchall()
    logging.info(f"{len(albums)} missing"); count = 0
    for row in albums:
        if count >= limit: break
        alb_id, title, art = row["id"], row["title"], row["name"]; c_art, c_title = _clean(art), _clean(title)
        if c_art.lower() in c_title.lower(): c_title = re.sub(re.escape(c_art) + r"[\s\-_]*", "", c_title, flags=re.IGNORECASE).strip()
        logging.info(f"[{count+1}/{limit}] '{c_art}' - '{c_title}'"); mbid = _get_mbid(c_art, c_title)
        if mbid:
            fn = _dl(mbid, alb_id)
            if fn: conn.execute("UPDATE albums SET cover_path = ? WHERE id = ?", (fn, alb_id)); conn.commit(); count += 1; logging.info(f"  → {fn}")
        time.sleep(MB_DELAY)
    conn.close()

if __name__ == "__main__":
    app()
