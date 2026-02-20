# ─── Stage 1: Builder ──────────────────────────────────────────
FROM node:22.13-alpine AS builder

# Install build dependencies for native modules (like bcrypt)
RUN apk add --no-cache openssl libc6-compat python3 make g++

WORKDIR /app

# Copy dependency manifests
COPY package*.json ./
COPY backend/package*.json ./backend/

# Install dependencies (using root package.json to catch shared packages)
RUN npm install --legacy-peer-deps
RUN cd backend && npm install --legacy-peer-deps

# Copy Backend Source Code and Prisma schemas
COPY backend ./backend

# Build Backend
WORKDIR /app/backend
RUN npx prisma generate --schema=prisma/master/schema.prisma && \
    npx prisma generate --schema=prisma/schema.prisma && \
    npm run build

# ─── Stage 2: Runner ───────────────────────────────────────────
FROM node:22.13-alpine AS runner

RUN apk add --no-cache openssl libc6-compat

WORKDIR /app/backend

ENV NODE_ENV=production

# Copy built assets and necessary files
COPY --from=builder /app/backend/dist ./dist
COPY --from=builder /app/backend/prisma ./prisma
COPY --from=builder /app/backend/package*.json ./
COPY --from=builder /app/backend/node_modules ./node_modules

# Ensure PORT is handled correctly
ENV PORT=5000
EXPOSE 5000

# Start backend from the backend directory
CMD ["node", "dist/main.js"]
