#!/bin/bash
# Ensure backups directory exists
mkdir -p backups

TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
BACKUP_FILE="backups/music_backup_${TIMESTAMP}.db"

echo "Backing up SQLite database to ${BACKUP_FILE}..."

if [ -f music.db ]; then
  # Use sqlite3 to perform online backup if possible (safer for active WAL mode)
  if command -v sqlite3 &> /dev/null; then
    sqlite3 music.db ".backup '${BACKUP_FILE}'"
  else
    cp music.db "${BACKUP_FILE}"
  fi
  
  if [ $? -eq 0 ]; then
    echo "✅ Backup complete! File safely saved to: ${BACKUP_FILE}"
  else
    echo "❌ Backup failed!"
    rm -f "$BACKUP_FILE"
    exit 1
  fi
else
  echo "❌ Error: music.db not found in the current directory."
  exit 1
fi
