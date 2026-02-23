import { Injectable, OnModuleInit } from "@nestjs/common";
import { PrismaClient } from "@prisma/client";

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit {
  constructor() {
    // Prisma v7 automatically reads from DATABASE_URL environment variable
    // No need to pass datasources in constructor
    super();
  }

  async onModuleInit() {
    await this.$connect();
  }
}
