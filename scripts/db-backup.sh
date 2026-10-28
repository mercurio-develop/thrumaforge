#!/bin/bash
# Ensure backups directory exists
mkdir -p backups

DB_FILE="${DB_PATH:-data/music.db}"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
BACKUP_FILE="backups/music_backup_${TIMESTAMP}.db"

echo "Backing up SQLite database to ${BACKUP_FILE}..."

if [ -f "$DB_FILE" ]; then
  # Use sqlite3 to perform online backup if possible (safer for active WAL mode)
  if command -v sqlite3 &> /dev/null; then
    sqlite3 "$DB_FILE" ".backup '${BACKUP_FILE}'"
  else
    cp "$DB_FILE" "${BACKUP_FILE}"
  fi
  
  if [ $? -eq 0 ]; then
    echo "✅ Backup complete! File safely saved to: ${BACKUP_FILE}"
  else
    echo "❌ Backup failed!"
    rm -f "$BACKUP_FILE"
    exit 1
  fi
else
  echo "❌ Error: $DB_FILE not found."
  exit 1
fi
