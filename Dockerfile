FROM node:20-bookworm-slim AS base
WORKDIR /app
RUN apt-get update && apt-get install -y python3 python3-pip && rm -rf /var/lib/apt/lists/*

# ── deps ──────────────────────────────────────────────────────────────────────
FROM base AS deps
COPY package*.json ./
# Install ALL deps so native modules (better-sqlite3) compile correctly
RUN npm ci || true
RUN test -d node_modules/.bin || (echo "npm ci failed silently" && exit 1)

# ── builder ───────────────────────────────────────────────────────────────────
FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

# ── runner ────────────────────────────────────────────────────────────────────
FROM base AS runner
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

# Python scanner deps
COPY requirements.txt* ./
RUN pip3 install --break-system-packages mutagen tinytag typer requests 2>/dev/null || true

# Standalone Next.js output
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/public ./public

# Scanner scripts
COPY music_cli.py ./

# Writable dirs (will be overridden by volume mounts in production)
RUN mkdir -p public/images/artists

EXPOSE 3000
CMD ["node", "server.js"]
