# ─── Stage 1: Builder ──────────────────────────────────────────
FROM node:22.13-alpine AS builder

RUN apk add --no-cache openssl libc6-compat python3 make g++

WORKDIR /app

# Copy root manifest
COPY package*.json ./

# Copy backend manifest
COPY backend/package*.json ./backend/

# Install deps
RUN npm install --legacy-peer-deps
RUN cd backend && npm install --legacy-peer-deps

# Copy backend source
COPY backend ./backend

# Build
WORKDIR /app/backend
RUN npx prisma generate --schema=prisma/master/schema.prisma && \
    npx prisma generate --schema=prisma/schema.prisma && \
    npm run build

# ─── Stage 2: Runner ───────────────────────────────────────────
FROM node:22.13-alpine AS runner

RUN apk add --no-cache openssl libc6-compat

WORKDIR /app

ENV NODE_ENV=production

# Copy built assets to /app (flattens the /app/backend/dist structure)
COPY --from=builder /app/backend/dist ./dist
COPY --from=builder /app/backend/prisma ./prisma
COPY --from=builder /app/backend/package*.json ./
COPY --from=builder /app/backend/node_modules ./node_modules

# Ensure PORT is handled correctly
ENV PORT=5000
EXPOSE 5000

# Start app from /app
CMD ["node", "dist/main.js"]
