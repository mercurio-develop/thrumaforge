# 🎵 Thrumaforge

Thrumaforge is a high-performance, self-hosted local music streaming dashboard, scanner, and synchronization engine built on Next.js 16 and SQLite. It scans local audio libraries (supporting FLAC, MP3, etc.), cleans directory structures, generates metadata, serves media streaming endpoints, and provides a premium web interface to manage playback, playlists, and user requests.

---

## 🚀 Key Features

*   **Media Streaming Engine**: Direct audio streaming with HTTP range/chunk support for browser playback.
*   **Library Scanner & Sync**: A Python-based CLI (`music_cli.py`) to scan, index tags (year, genres, disc numbers, composers, audio quality), download cover art, and sanitize folders.
*   **Playlists & Requests**: Full playlist builder, and a collaborative request board with user voting for requesting tracks or artists.
*   **Developer Scaffolding**: Integrated scripts to bootstrap new modules following conventions and securely manage SQLite databases.
*   **Tunnel Exposing**: Built-in support to run a secure Cloudflare Tunnel with custom path mappings and QR code generation for mobile access.
*   **Responsive Modern UI**: Vibrant dark-mode layout with smooth transitions, collapsible track player, and screen wake lock support for mobile devices.

---

## 📁 Architecture & Code Style

The project conforms strictly to a **Feature-Sliced Architecture** adapted for root-level folders:

*   **`/app`**: Handles exclusive Next.js routing, page layouts, and React `Suspense` boundaries. Pages are kept thin and domain-agnostic.
*   **`/features`**: The domain engine of the app. Every feature folder (e.g. `album`, `artist`, `playlist`, `player`) is self-contained with:
    *   `actions/`: Standardized Next.js Server Actions (mutations and auth).
    *   `queries/`: Pure server-side SQLite reads.
    *   `components/`: Component layer (Client/Server separation).
*   **`/components`**: Purely generic UI primitives (e.g. Buttons, Input, Dialog, etc.) containing no business logic.
*   **`/lib`**: Global configuration, database setup (`db.ts`), custom hooks, and helpers.

---

## 🛠️ Getting Started

### 1. Installation
Clone the repository and install the dependencies:
```bash
npm install
```

### 2. Configure Environment Variables
Create a `.env` file in the root folder based on the template:
```bash
cp .env.example .env
```
Open `.env` and fill in the required fields:
*   `APP_SECRET`: Random 64-character hex string to sign sessions.
*   `APP_PASSWORD`: Gate password to access the app.
*   `MUSIC_PATH`: Absolute path to your local music library (e.g. `/media/user/music`).

### 3. Scan & Populate Library
Run the Python scanner command to build the local SQLite database (`data/music.db`, override with `DB_PATH`):
```bash
# Set up database and scan
npm run scan
```
*(Alternatively, run `python3 music_cli.py scan /path/to/music`)*

### 4. Run Development Server
```bash
npm run dev
```
Open [http://localhost:4444](http://localhost:4444) to explore the library.

---

## 📜 CLI Commands Reference

### npm Scripts
*   **`npm run dev`**: Runs Next.js development server on port 4444.
*   **`npm run build`**: Compiles production standalone build.
*   **`npm run scan`**: Indexes the path defined in `MUSIC_PATH` env var.
*   **`npm run refresh`**: Runs a full refresh (scan new files, sync tags, update cover art).
*   **`npm run scaffold:feature <feature-name>`**: Scaffolds a new FSA-structured feature folder.
*   **`npm run db:backup`**: Backs up the SQLite database to the `/backups` folder.
*   **`npm run db:restore <backup-path>`**: Restores a database backup safely.

### Python CLI (`music_cli.py`)
Run `python3 music_cli.py --help` to check all CLI utility options:
*   `python3 music_cli.py scan <path>`: Ingest folders.
*   `python3 music_cli.py clean-all`: Clear database records.
*   `python3 music_cli.py download-covers`: Download album art via MusicBrainz/CoverArtArchive.

---

## 🔒 Security Practices

*   **Secrets & Backups**: `.env`, `.env.local`, SQLite databases (`data/`, `music.db*`), logs (`*.log`), and database backups (`/backups`) are strictly Git-ignored to prevent leaks.
*   **Server Actions**: All mutation operations use Next.js Server Actions backed by authorization hooks (`requireGate()` / `requireAdmin()`).
*   **IDE Settings**: IDE configuration directories (`.idea/`, `.vscode/`) are ignored to keep the commit tree clean.
