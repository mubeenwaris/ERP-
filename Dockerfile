# ─── Stage 1: Builder ──────────────────────────────────────────
FROM node:22.13-alpine AS builder

# Install build dependencies for native modules (like bcrypt)
RUN apk add --no-cache openssl libc6-compat python3 make g++

WORKDIR /app

# Copy manifests
COPY package*.json ./
COPY backend/package*.json ./backend/
COPY frontend/package*.json ./frontend/

# Install root dependencies
RUN npm install --legacy-peer-deps

# Install Backend dependencies
RUN cd backend && npm install --legacy-peer-deps

# Install Frontend dependencies
RUN cd frontend && npm install --legacy-peer-deps

# Copy Source Code (respecting .dockerignore)
COPY . .

# Build Backend
RUN cd backend && \
    npx prisma generate --schema=prisma/master/schema.prisma && \
    npx prisma generate --schema=prisma/schema.prisma && \
    npx nest build -p tsconfig.build.json

# Build Frontend
RUN cd frontend && \
    npm run build

# ─── Stage 2: Runner ───────────────────────────────────────────
FROM node:22.13-alpine AS runner

RUN apk add --no-cache openssl libc6-compat

WORKDIR /app

ENV NODE_ENV=production

# Copy Backend runtime assets
COPY --from=builder /app/backend/dist ./backend/dist
COPY --from=builder /app/backend/prisma ./backend/prisma
COPY --from=builder /app/backend/package*.json ./backend/
# We need production node_modules for native bindings to work
# Copying from builder ensures they were built for Linux Alpine
COPY --from=builder /app/backend/node_modules ./backend/node_modules

# Copy Frontend runtime assets
COPY --from=builder /app/frontend/.next ./frontend/.next
COPY --from=builder /app/frontend/public ./frontend/public
COPY --from=builder /app/frontend/package*.json ./frontend/
COPY --from=builder /app/frontend/next.config.js ./frontend/

EXPOSE 5000

# Start backend
CMD ["node", "backend/dist/main.js"]
