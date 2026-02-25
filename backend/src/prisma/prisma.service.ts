import { Injectable, OnModuleInit, OnModuleDestroy } from "@nestjs/common";
import { PrismaClient } from "@prisma/client";

@Injectable()
export class PrismaService extends PrismaClient
  implements OnModuleInit, OnModuleDestroy {
  constructor() {
    // Fail fast with a clear error if DATABASE_URL is missing
    if (!process.env.DATABASE_URL) {
      throw new Error(
        "DATABASE_URL is not defined! Set it in Railway environment variables.",
      );
    }

    // Prisma v7.4.1 requires a non-empty options object
    // Engine type is controlled via schema.prisma (engineType = "binary") and env vars
    super({
      datasources: {
        db: {
          url: process.env.DATABASE_URL,
        },
      },
    });
  }

  async onModuleInit() {
    await this.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
