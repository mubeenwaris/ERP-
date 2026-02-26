import { Injectable, OnModuleInit, OnModuleDestroy } from "@nestjs/common";
import { PrismaClient } from "@prisma/client";

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  constructor() {
    // ✅ CRITICAL: Prisma 7+ changed default engine to "client" which requires adapter/accelerateUrl
    // We must explicitly force "binary" engine to avoid this requirement
    if (!process.env.DATABASE_URL) {
      throw new Error(
        "DATABASE_URL is not defined! Set it in Railway environment variables."
      );
    }

    // ✅ PERMANENT FIX: Force binary engine for Prisma 7+
    // This prevents Prisma from using the new "client" engine that requires adapter/accelerateUrl
    // Binary engine works exactly like Prisma 3-6 style deployments
    super({
      datasources: {
        db: { url: process.env.DATABASE_URL },
      },
      engine: "binary", // ✅ Forces Prisma to use the classic binary engine
    } as any);
  }

  async onModuleInit() {
    await this.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
