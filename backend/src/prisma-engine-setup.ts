/**
 * CRITICAL: This file MUST be imported BEFORE any Prisma imports
 * Prisma v7 determines engine type when PrismaClient is first imported,
 * not when it's instantiated. This file ensures binary engine is set early.
 */

// Set binary engine type BEFORE any Prisma imports
if (!process.env.PRISMA_CLIENT_ENGINE_TYPE) {
  process.env.PRISMA_CLIENT_ENGINE_TYPE = 'binary';
}

// Export nothing - this file is just for side effects
export {};

