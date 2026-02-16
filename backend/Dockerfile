# Base image
FROM node:18-alpine

# Install required system dependencies for Prisma and native modules
RUN apk add --no-cache openssl libc6-compat

# Set working directory
WORKDIR /app

# Copy package files
COPY package*.json ./
# Copy prisma schema files for client generation during npm install/build
COPY prisma ./prisma/

# Install all dependencies
RUN npm install

# Copy source code
COPY . .

# Build project (This runs prebuild: generate:all then nest build)
RUN npm run build

# Expose the app port
EXPOSE 5000

# Start the app
# Use node to start the built main.js (added experimental crypto for NestJS if needed)
CMD ["node", "--experimental-global-webcrypto", "dist/main.js"]
