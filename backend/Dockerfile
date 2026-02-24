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
# CRITICAL: PRISMA_CLIENT_ENGINE_TYPE must be set during generation in Prisma v7
ENV PRISMA_CLIENT_ENGINE_TYPE=binary
RUN PRISMA_CLIENT_ENGINE_TYPE=binary npm run generate:all && npx nest build -p tsconfig.build.json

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
# CRITICAL: PRISMA_CLIENT_ENGINE_TYPE must be set during generation in Prisma v7
# Force regeneration by removing old clients first
ENV PRISMA_CLIENT_ENGINE_TYPE=binary
RUN rm -rf node_modules/.prisma node_modules/@prisma/client prisma/generated 2>/dev/null || true \
    && PRISMA_CLIENT_ENGINE_TYPE=binary npx prisma generate --schema=prisma/master/schema.prisma \
    && PRISMA_CLIENT_ENGINE_TYPE=binary npx prisma generate --schema=prisma/schema.prisma \
    && echo "✅ Prisma clients regenerated with binary engine type"

EXPOSE 5000

# Copy scripts for potential runtime use
COPY --from=builder /app/scripts ./scripts

# Set environment variable for runtime
ENV PRISMA_CLIENT_ENGINE_TYPE=binary

# Regenerate Prisma clients at startup with binary engine type
# CRITICAL: PRISMA_CLIENT_ENGINE_TYPE must be set during generation in Prisma v7
# Export env var first to ensure it's available to all commands
CMD ["sh", "-c", "export PRISMA_CLIENT_ENGINE_TYPE=binary && echo '🔄 Regenerating Prisma clients with binary engine type...' && rm -rf node_modules/.prisma node_modules/@prisma/client prisma/generated 2>/dev/null || true && npx prisma generate --schema=prisma/master/schema.prisma && npx prisma generate --schema=prisma/schema.prisma && echo '✅ Prisma clients regenerated with binary engine!' && node --experimental-global-webcrypto dist/main.js"]
