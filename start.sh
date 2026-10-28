#!/bin/bash
set -e
cd "$(dirname "$0")"

# Load env
source .env.local

# Kill existing
fuser -k 4444/tcp 2>/dev/null || true
pkill -f cloudflared 2>/dev/null || true
sleep 2

# Copy static assets into standalone dir (required by Next.js standalone output)
cp -r .next/static .next/standalone/dev/music-tracker/.next/static
cp -r public .next/standalone/dev/music-tracker/public

# Start app
APP_SECRET="$APP_SECRET" APP_PASSWORD="$APP_PASSWORD" \
PORT=4444 HOSTNAME=0.0.0.0 \
node .next/standalone/dev/music-tracker/server.js > next.log 2>&1 &
echo "Server PID: $!"
sleep 3

# Start tunnel
CLOUDFLARED_BIN="${CLOUDFLARED_PATH:-cloudflared}"
$CLOUDFLARED_BIN tunnel --url http://localhost:4444 > cf.log 2>&1 &
echo "Cloudflared PID: $!"
sleep 8

URL=$(grep -oE 'https://[a-zA-Z0-9\-]+\.trycloudflare\.com' cf.log | head -1)
echo ""
echo "✓ App running at: $URL"
echo ""
python3 -c "
import qrcode
qr = qrcode.QRCode(border=1)
qr.add_data('$URL')
qr.make(fit=True)
qr.print_ascii(invert=True)
"
