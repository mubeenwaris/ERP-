import { Injectable, OnModuleInit, Logger } from "@nestjs/common";
import { PrismaClient } from "../../prisma/generated/master-client";

@Injectable()
export class MasterPrismaService extends PrismaClient implements OnModuleInit {
  private readonly logger = new Logger(MasterPrismaService.name);

  constructor() {
    // #region agent log
    fetch('http://127.0.0.1:7242/ingest/56a9e1c9-01c1-40be-a4cd-798dd9e71b5f',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'master-prisma.service.ts:8',message:'MasterPrismaService constructor - checking env vars',data:{PRISMA_CLIENT_ENGINE_TYPE:process.env.PRISMA_CLIENT_ENGINE_TYPE,NODE_ENV:process.env.NODE_ENV,MASTER_DATABASE_URL:process.env.MASTER_DATABASE_URL?'set':'not set',DATABASE_URL:process.env.DATABASE_URL?'set':'not set'},timestamp:Date.now(),runId:'run1',hypothesisId:'A'})}).catch(()=>{});
    // #endregion
    // Prisma v7 automatically reads from DATABASE_URL environment variable
    // For master client, we need to temporarily set DATABASE_URL to MASTER_DATABASE_URL
    const originalDatabaseUrl = process.env.DATABASE_URL;
    if (process.env.MASTER_DATABASE_URL) {
      process.env.DATABASE_URL = process.env.MASTER_DATABASE_URL;
    }
    // Must pass at least an empty object to satisfy PrismaClientOptions
    // #region agent log
    fetch('http://127.0.0.1:7242/ingest/56a9e1c9-01c1-40be-a4cd-798dd9e71b5f',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'master-prisma.service.ts:16',message:'MasterPrismaService constructor - calling super with empty object',data:{constructorOptions:{}},timestamp:Date.now(),runId:'run1',hypothesisId:'E'})}).catch(()=>{});
    // #endregion
    super({});
    // Restore original DATABASE_URL immediately after client creation
    if (originalDatabaseUrl !== undefined) {
      process.env.DATABASE_URL = originalDatabaseUrl;
    } else {
      delete process.env.DATABASE_URL;
    }
  }

  async onModuleInit() {
    try {
      await this.$connect();
      this.logger.log("✅ Successfully connected to master database");
    } catch (error) {
      const dbUrl = process.env.MASTER_DATABASE_URL;
      let dbHost = "unknown";

      try {
        if (dbUrl) {
          const url = new URL(dbUrl);
          dbHost = url.hostname;
        }
      } catch {
        // If URL parsing fails, just use the raw value (masked)
        dbHost = dbUrl ? `${dbUrl.substring(0, 20)}...` : "not set";
      }

      this.logger.error(`❌ Failed to connect to master database at ${dbHost}`);
      this.logger.error(`Error: ${error.message}`);
      this.logger.error(
        "\n📋 To fix this issue:\n" +
        "1. Check if your database server is running\n" +
        "2. Verify MASTER_DATABASE_URL in your .env file\n" +
        "3. For local development, use: postgresql://postgres:password@localhost:5432/inventory_master?schema=public\n" +
        "4. Ensure the database exists and migrations have been run (npm run master:migrate)\n" +
        "5. Check network connectivity if using a remote database (Railway, etc.)\n" +
        "6. If using Railway, ensure the database service is not paused\n",
      );

      // Re-throw to prevent app from starting with broken database connection
      throw error;
    }
  }
}
