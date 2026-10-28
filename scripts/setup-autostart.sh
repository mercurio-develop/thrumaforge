#!/bin/bash
# One-time setup so Thrumaforge and MirrorMessiah come up with their media on boot.
#
# Docker already restarts both containers at boot (restart: unless-stopped), but the
# DATA drive is only mounted later by the desktop, so the containers start against
# empty folders. This mounts the drive via /etc/fstab and makes Docker wait for it.
#
# Usage: sudo bash scripts/setup-autostart.sh
set -euo pipefail

if [ "$EUID" -ne 0 ]; then
  echo "❌ Run with sudo: sudo bash $0"
  exit 1
fi

cd "$(dirname "$0")/.."

OWNER_UID="${SUDO_UID:-1000}"
OWNER_GID="${SUDO_GID:-1000}"
CONTAINERS=(thrumaforge mirrormessiah-web)
MARKER="# thrumaforge-autostart"

MUSIC_PATH=$(sed -n 's/^MUSIC_PATH=//p' .env | tr -d '"'"'" | sed 's:/*$::')
if [ -z "$MUSIC_PATH" ]; then
  echo "❌ MUSIC_PATH is not set in .env"
  exit 1
fi
MOUNT_POINT=$(dirname "$MUSIC_PATH")
MUSIC_DIR=$(basename "$MUSIC_PATH")

echo "Mount point: $MOUNT_POINT (looking for a partition containing '$MUSIC_DIR/')"

# Find the partition that holds the music folder by peeking at each one read-only.
PROBE=$(mktemp -d)
trap 'umount -l "$PROBE" 2>/dev/null || true; rmdir "$PROBE" 2>/dev/null || true' EXIT

# Desktop services (udisks, indexers) briefly grab new mounts, so a plain umount can hit "target is busy".
unmount_probe() {
  for _ in 1 2 3 4 5; do
    umount "$PROBE" 2>/dev/null && return 0
    sleep 1
  done
  umount -l "$PROBE"
}

MATCHES=()
while read -r dev fstype; do
  case "$fstype" in ntfs|ext4|ext3|exfat|btrfs|xfs) ;; *) continue ;; esac
  existing=$(findmnt -rno TARGET -S "$dev" | head -1 || true)
  if [ -n "$existing" ]; then
    [ -d "$existing/$MUSIC_DIR" ] && MATCHES+=("$dev")
    continue
  fi
  probe_opts="ro"
  if [ "$fstype" = ntfs ]; then
    fstype=ntfs3
    probe_opts="ro,force"
  fi
  if mount -t "$fstype" -o "$probe_opts" "$dev" "$PROBE" 2>/dev/null; then
    [ -d "$PROBE/$MUSIC_DIR" ] && MATCHES+=("$dev")
    unmount_probe
  fi
done < <(lsblk -rpno PATH,FSTYPE,TYPE | awk '$3 == "part" && $2 != "" {print $1, $2}')

if [ "${#MATCHES[@]}" -ne 1 ]; then
  echo "❌ Expected exactly one partition with a '$MUSIC_DIR/' folder, found ${#MATCHES[@]}: ${MATCHES[*]:-none}"
  exit 1
fi

DEV="${MATCHES[0]}"
UUID=$(blkid -s UUID -o value "$DEV")
FSTYPE=$(blkid -s TYPE -o value "$DEV")
OPTS="defaults,nofail,x-systemd.device-timeout=15s"
if [ "$FSTYPE" = ntfs ]; then
  FSTYPE=ntfs3
  OPTS="$OPTS,force,uid=$OWNER_UID,gid=$OWNER_GID,umask=022"
fi
echo "✅ Found music on $DEV ($FSTYPE, UUID=$UUID)"

cp /etc/fstab "/etc/fstab.bak.$(date +%Y%m%d_%H%M%S)"
sed -i "/$MARKER\$/d" /etc/fstab
printf 'UUID=%s\t%s\t%s\t%s\t0 0 %s\n' "$UUID" "$MOUNT_POINT" "$FSTYPE" "$OPTS" "$MARKER" >> /etc/fstab
echo "✅ Added $MOUNT_POINT to /etc/fstab (backup saved next to it)"

MOUNT_UNIT=$(systemd-escape -p --suffix=mount "$MOUNT_POINT")
mkdir -p /etc/systemd/system/docker.service.d
cat > /etc/systemd/system/docker.service.d/wait-for-media.conf <<EOF
[Unit]
Wants=$MOUNT_UNIT
After=$MOUNT_UNIT
EOF
echo "✅ Docker will now wait for $MOUNT_UNIT at boot"

systemctl daemon-reload
systemctl enable docker.service >/dev/null
systemctl start "$MOUNT_UNIT"

for c in "${CONTAINERS[@]}"; do
  docker update --restart unless-stopped "$c" >/dev/null
  docker restart "$c" >/dev/null
  echo "✅ Restarted $c"
done

echo ""
echo "Music folder now contains $(ls "$MUSIC_PATH" | wc -l) entries. Both apps will start on every boot."
