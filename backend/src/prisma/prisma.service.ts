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
    // Engine type and datasource URL are controlled via schema.prisma and env vars
    // We rely on DATABASE_URL (already validated above) instead of passing datasources here
    super({});
  }

  async onModuleInit() {
    await this.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
