import { Injectable, OnModuleInit } from "@nestjs/common";
import { PrismaClient } from "@prisma/client";

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit {
  constructor() {
    // CRITICAL: Ensure binary engine type is set before PrismaClient instantiation
    // Prisma v7 requires this environment variable at runtime, not just during generation
    if (!process.env.PRISMA_CLIENT_ENGINE_TYPE) {
      process.env.PRISMA_CLIENT_ENGINE_TYPE = "binary";
    }
    // Engine type is configured in schema.prisma (engineType = "binary")
    // Prisma v7 automatically reads from DATABASE_URL environment variable
    // Must pass at least an empty object to satisfy PrismaClientOptions
    super({});
  }

  async onModuleInit() {
    await this.$connect();
  }
}
