import { Injectable, OnModuleInit } from "@nestjs/common";

// CRITICAL: Set engine type BEFORE importing PrismaClient
// Prisma v7 determines engine type when PrismaClient module is first imported
if (!process.env.PRISMA_CLIENT_ENGINE_TYPE) {
  process.env.PRISMA_CLIENT_ENGINE_TYPE = 'binary';
}

import { PrismaClient } from "@prisma/client";

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit {
  constructor() {
    // PRISMA_CLIENT_ENGINE_TYPE is set above before PrismaClient import
    // Prisma v7 automatically reads from DATABASE_URL environment variable
    // Must pass at least an empty object to satisfy PrismaClientOptions
    super({});
  }

  async onModuleInit() {
    await this.$connect();
  }
}
