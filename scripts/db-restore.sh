#!/bin/bash

# Source .env file if it exists
if [ -f .env ]; then
  export $(grep -v '^#' .env | xargs)
fi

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

# Back up current db just in case
if [ -f music.db ]; then
  mv music.db music.db.bak
fi

# Copy the backup file to music.db
cp "$BACKUP_FILE" music.db

if [ $? -eq 0 ]; then
  echo "✅ Restore complete! (Previous DB saved as music.db.bak)"
  # Clean WAL files if they exist
  rm -f music.db-shm music.db-wal
else
  echo "❌ Restore failed! Reverting backup..."
  if [ -f music.db.bak ]; then
    mv music.db.bak music.db
  fi
  exit 1
fi
