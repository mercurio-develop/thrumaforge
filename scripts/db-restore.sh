#!/bin/bash

# Source .env file if it exists
if [ -f .env ]; then
  export $(grep -v '^#' .env | xargs)
fi

DB_FILE="${DB_PATH:-data/music.db}"
BACKUP_FILE=$1

if [ -z "$BACKUP_FILE" ]; then
  echo "Error: Please provide the backup file path to restore."
  echo "Usage: ./scripts/db-restore.sh backups/music_backup_YYYYMMDD_HHMMSS.db"
  exit 1
fi

if [ ! -f "$BACKUP_FILE" ]; then
  echo "Error: Backup file not found: ${BACKUP_FILE}"
  exit 1
fi

echo "Restoring database from ${BACKUP_FILE}..."
mkdir -p "$(dirname "$DB_FILE")"

# Back up current db just in case
if [ -f "$DB_FILE" ]; then
  mv "$DB_FILE" "$DB_FILE.bak"
fi

# Copy the backup file to the database path
cp "$BACKUP_FILE" "$DB_FILE"

if [ $? -eq 0 ]; then
  echo "✅ Restore complete! (Previous DB saved as $DB_FILE.bak)"
  # Clean WAL files if they exist
  rm -f "$DB_FILE-shm" "$DB_FILE-wal"
else
  echo "❌ Restore failed! Reverting backup..."
  if [ -f "$DB_FILE.bak" ]; then
    mv "$DB_FILE.bak" "$DB_FILE"
  fi
  exit 1
fi
