# ─── Stage 1: Build ───────────────────────────────────────────
FROM node:20-alpine AS builder

WORKDIR /app

# Copy dependency manifests first (layer-cache friendly)
COPY package*.json ./

# Install all deps (incl. devDeps needed for Next.js build)
RUN npm install --legacy-peer-deps

# Copy source
COPY . .

# Build Next.js app (standalone output for smaller image)
ENV NEXT_TELEMETRY_DISABLED=1
ENV NEXT_PUBLIC_API_URL=http://localhost:5000/api
ENV NEXTAUTH_SECRET=changeme-in-production
ENV NEXTAUTH_URL=http://localhost:3000
RUN npm run build

# ─── Stage 2: Runtime ──────────────────────────────────────────
FROM node:20-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

# Copy built output
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public
COPY --from=builder /app/package*.json ./
COPY --from=builder /app/next.config.js ./

# Install ONLY production deps
RUN npm install --legacy-peer-deps --omit=dev

EXPOSE 3000

CMD ["npm", "start"]
