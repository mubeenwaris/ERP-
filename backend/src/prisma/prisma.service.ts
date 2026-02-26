import { Injectable, OnModuleInit, OnModuleDestroy } from "@nestjs/common";
import { PrismaClient } from "@prisma/client";

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  constructor() {
    // ✅ CRITICAL: Ensure PRISMA_CLIENT_ENGINE_TYPE is set before constructing PrismaClient
    // Prisma v7 reads engine type at module load time, but we set it here as a safety measure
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
    
    // ✅ CRITICAL: Explicitly set engineType to "binary" to prevent Prisma from using "client" engine
    // The "client" engine requires adapter/accelerateUrl which we don't have
    // Pass engineType and log options to make the options object valid
    super({
      engineType: "binary",
      log: process.env.NODE_ENV === "development" 
        ? ["query", "error", "warn"] 
        : ["error"],
    } as any);
  }

  async onModuleInit() {
    await this.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
