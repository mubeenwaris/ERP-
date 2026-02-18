/**
 * prisma.config.ts
 *
 * Prisma 7 compatible runtime configuration.
 *
 * NOTE: The `url = env("...")` lines in schema.prisma are STILL REQUIRED
 * for `prisma generate` and `prisma migrate` CLI commands.
 * This file provides a runtime override so the app can dynamically
 * set the connection URL from environment variables at startup.
 *
 * Usage: Import this instead of `new PrismaClient()` directly.
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient({
    datasources: {
        db: {
            url: process.env.DATABASE_URL,
        },
    },
});

export default prisma;
