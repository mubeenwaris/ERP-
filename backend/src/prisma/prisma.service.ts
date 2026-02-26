import { Injectable, OnModuleInit, OnModuleDestroy } from "@nestjs/common";
import { PrismaClient } from "@prisma/client";

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  constructor() {
    // ✅ CRITICAL: Ensure PRISMA_CLIENT_ENGINE_TYPE is set before constructing PrismaClient
    // Prisma v7 reads engine type from environment variable, not constructor options
    // Setting it here ensures it's available even if not set in Railway env vars
    if (!process.env.PRISMA_CLIENT_ENGINE_TYPE) {
      process.env.PRISMA_CLIENT_ENGINE_TYPE = "binary";
    }
    
    // ✅ IMPORTANT: Prisma v7.4.1 requires a non-empty options object
    // Prisma will read DATABASE_URL from environment variable automatically
    // Ensure DATABASE_URL is set before constructing PrismaClient
    if (!process.env.DATABASE_URL) {
      throw new Error(
        "DATABASE_URL environment variable is required but not set. " +
        "Please ensure DATABASE_URL is configured in your Railway environment variables."
      );
    }
    
    // ✅ IMPORTANT: engineType is NOT a valid PrismaClient constructor option
    // Engine type is controlled by PRISMA_CLIENT_ENGINE_TYPE environment variable
    // Just pass log options to satisfy the non-empty options requirement
    super({
      log: process.env.NODE_ENV === "development" 
        ? ["query", "error", "warn"] 
        : ["error"],
    });
  }

  async onModuleInit() {
    await this.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
