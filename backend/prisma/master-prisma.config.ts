/**
 * master-prisma.config.ts
 *
 * Prisma 7 compatible runtime configuration for the MASTER database client.
 *
 * NOTE: The `url = env("MASTER_DATABASE_URL")` in master/schema.prisma is
 * STILL REQUIRED for `prisma generate` and `prisma migrate` CLI commands.
 * This file provides a runtime override for the master database connection.
 *
 * Usage: Import this instead of creating a new MasterPrismaClient() directly.
 */

import { PrismaClient } from '../prisma/generated/master-client';

const masterPrisma = new PrismaClient({
    datasources: {
        db: {
            url: process.env.MASTER_DATABASE_URL,
        },
    },
});

export default masterPrisma;
