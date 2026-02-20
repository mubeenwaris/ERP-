# Multi-service build for Backend and Frontend
FROM node:22.13-alpine AS builder

RUN apk add --no-cache openssl libc6-compat

WORKDIR /app

# Copy dependency manifests
COPY package*.json ./
COPY backend/package*.json ./backend/
COPY frontend/package*.json ./frontend/

# Install dependencies
# We use --legacy-peer-deps to avoid common NestJS dependency conflicts
RUN npm install --legacy-peer-deps
RUN cd backend && npm install --legacy-peer-deps
RUN cd frontend && npm install --legacy-peer-deps

# Copy source code
COPY . .

# Build Backend
RUN cd backend && \
    npx prisma generate --schema=prisma/master/schema.prisma && \
    npx prisma generate --schema=prisma/schema.prisma && \
    npx nest build -p tsconfig.build.json

# Build Frontend
RUN cd frontend && \
    npm run build

# Runtime Stage
FROM node:22-alpine AS runner

RUN apk add --no-cache openssl libc6-compat

WORKDIR /app

ENV NODE_ENV=production

# Copy built assets
COPY --from=builder /app/backend/dist ./backend/dist
COPY --from=builder /app/backend/prisma ./backend/prisma
COPY --from=builder /app/backend/package*.json ./backend/
COPY --from=builder /app/backend/node_modules ./backend/node_modules

COPY --from=builder /app/frontend/.next ./frontend/.next
COPY --from=builder /app/frontend/public ./frontend/public
COPY --from=builder /app/frontend/package*.json ./frontend/
COPY --from=builder /app/frontend/next.config.js ./frontend/

EXPOSE 5000

# Start backend (assuming this service is primarily the backend)
CMD ["node", "backend/dist/main.js"]
