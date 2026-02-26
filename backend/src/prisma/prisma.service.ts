import { Injectable, OnModuleInit, OnModuleDestroy } from "@nestjs/common";
import { PrismaClient } from "@prisma/client";

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  constructor() {
    // ✅ Prisma 6.4.0 uses binary engine by default - no engine option needed
    // Validate DATABASE_URL is set
    if (!process.env.DATABASE_URL) {
      throw new Error(
        "DATABASE_URL is not defined! Set it in Railway environment variables."
      );
    }

    // ✅ Prisma 6.x works with classic binary engine - simple configuration
    super({
      datasources: {
        db: { url: process.env.DATABASE_URL },
      },
    } as any);
  }

  async onModuleInit() {
    await this.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
