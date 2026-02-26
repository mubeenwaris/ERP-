import { Injectable, OnModuleInit, OnModuleDestroy } from "@nestjs/common";
import { PrismaClient } from "@prisma/client";

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  constructor() {
    // ✅ IMPORTANT: Prisma v7.4.1 requires a non-empty options object
    // Prisma will read DATABASE_URL from environment variable automatically
    // Ensure DATABASE_URL is set before constructing PrismaClient
    if (!process.env.DATABASE_URL) {
      throw new Error(
        "DATABASE_URL environment variable is required but not set. " +
        "Please ensure DATABASE_URL is configured in your Railway environment variables."
      );
    }
    // Pass minimal log options to make the options object non-empty
    // Prisma will automatically use DATABASE_URL from process.env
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
