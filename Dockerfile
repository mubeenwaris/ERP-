# ─── Stage 1: Builder ──────────────────────────────────────────
FROM node:22.13-alpine AS builder

# Install build dependencies with error handling
RUN apk update && \
    apk add --no-cache \
        openssl \
        libc6-compat \
        python3 \
        make \
        g++ \
    && rm -rf /var/cache/apk/*

WORKDIR /app

# CRITICAL: Set Prisma engine type to binary for all operations
ENV PRISMA_CLIENT_ENGINE_TYPE=binary

# Copy root manifest
COPY package*.json ./

# Copy backend manifest
COPY backend/package*.json ./backend/

# Copy Prisma schemas BEFORE npm install (needed for postinstall script)
COPY backend/prisma ./backend/prisma/

# Install deps (postinstall will generate Prisma clients)
RUN npm install --legacy-peer-deps
RUN cd backend && npm install --legacy-peer-deps

# Copy rest of backend source
COPY backend ./backend

# Build
WORKDIR /app/backend
# CRITICAL: Clear generated Prisma client files (not the package) and regenerate with binary engine type
# This ensures we don't use cached clients with wrong engine type
# Note: We only remove .prisma folder and generated folder, NOT @prisma/client package
ENV PRISMA_CLIENT_ENGINE_TYPE=binary
RUN echo "🔧 Building with PRISMA_CLIENT_ENGINE_TYPE=$PRISMA_CLIENT_ENGINE_TYPE" && \
    rm -rf node_modules/.prisma prisma/generated 2>/dev/null || true && \
    PRISMA_CLIENT_ENGINE_TYPE=binary npx prisma generate --schema=prisma/master/schema.prisma && \
    PRISMA_CLIENT_ENGINE_TYPE=binary npx prisma generate --schema=prisma/schema.prisma && \
    echo "✅ Prisma clients generated with binary engine type" && \
    npm run build

# ─── Stage 2: Runner ───────────────────────────────────────────
FROM node:22.13-alpine AS runner

# Install runtime dependencies
RUN apk update && \
    apk add --no-cache \
        openssl \
        libc6-compat \
    && rm -rf /var/cache/apk/*

WORKDIR /app

ENV NODE_ENV=production
ENV PRISMA_CLIENT_ENGINE_TYPE=binary

# Copy built assets to /app (flattens the /app/backend/dist structure)
COPY --from=builder /app/backend/dist ./dist
COPY --from=builder /app/backend/prisma ./prisma
COPY --from=builder /app/backend/package*.json ./
# Copy node_modules with generated Prisma clients (already generated with binary engine type in builder)
COPY --from=builder /app/backend/node_modules ./node_modules
# Copy generated Prisma clients (master client)
COPY --from=builder /app/backend/prisma/generated ./prisma/generated

# Ensure PORT is handled correctly
ENV PORT=5000
EXPOSE 5000

# Start app from /app
# CRITICAL: Export env var before starting to ensure it's available
CMD ["sh", "-c", "export PRISMA_CLIENT_ENGINE_TYPE=binary && node dist/main.js"]
