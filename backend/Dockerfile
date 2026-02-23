# ─── Stage 1: Build ───────────────────────────────────────────
FROM node:20-alpine AS builder

# Install system deps required by Prisma and native bindings
RUN apk add --no-cache openssl libc6-compat

WORKDIR /app

# Copy dependency manifests and Prisma schemas (needed for generate)
COPY package*.json ./
COPY prisma ./prisma/

# Install ALL dependencies (incl. devDeps: @nestjs/cli, prisma CLI, ts-node…)
RUN npm install --legacy-peer-deps

# Copy full source
COPY . .

# Generate Prisma clients then compile TypeScript
# Force binary engine type during generation
ENV PRISMA_CLIENT_ENGINE_TYPE=binary
RUN npm run generate:all && npx nest build -p tsconfig.build.json

# ─── Stage 2: Runtime ──────────────────────────────────────────
FROM node:20-alpine AS runner

RUN apk add --no-cache openssl libc6-compat

WORKDIR /app

ENV NODE_ENV=production
ENV PRISMA_CLIENT_ENGINE_TYPE=binary

# Copy compiled output and runtime-required files
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/package*.json ./

# Install ONLY production deps (prisma is now in dependencies, so it's included)
RUN npm install --legacy-peer-deps --omit=dev

# Re-generate Prisma clients in production image (clean generation)
# Ensure binary engine type is set during generation
# Force regeneration by removing old clients first
ENV PRISMA_CLIENT_ENGINE_TYPE=binary
RUN rm -rf node_modules/.prisma node_modules/@prisma/client node_modules/../generated/master-client 2>/dev/null || true \
    && PRISMA_CLIENT_ENGINE_TYPE=binary npx prisma generate --schema=prisma/master/schema.prisma \
    && PRISMA_CLIENT_ENGINE_TYPE=binary npx prisma generate --schema=prisma/schema.prisma

EXPOSE 5000

CMD ["node", "--experimental-global-webcrypto", "dist/main.js"]
