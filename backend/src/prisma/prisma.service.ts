import { Injectable, OnModuleInit } from "@nestjs/common";
import { PrismaClient } from "@prisma/client";

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit {
  constructor() {
    // #region agent log
    fetch('http://127.0.0.1:7242/ingest/56a9e1c9-01c1-40be-a4cd-798dd9e71b5f',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'prisma.service.ts:9',message:'PrismaService constructor - checking env vars',data:{PRISMA_CLIENT_ENGINE_TYPE:process.env.PRISMA_CLIENT_ENGINE_TYPE,NODE_ENV:process.env.NODE_ENV,DATABASE_URL:process.env.DATABASE_URL?'set':'not set'},timestamp:Date.now(),runId:'run1',hypothesisId:'A'})}).catch(()=>{});
    // #endregion
    // Prisma v7 automatically reads from DATABASE_URL environment variable
    // Must pass at least an empty object to satisfy PrismaClientOptions
    // #region agent log
    fetch('http://127.0.0.1:7242/ingest/56a9e1c9-01c1-40be-a4cd-798dd9e71b5f',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'prisma.service.ts:15',message:'PrismaService constructor - calling super with empty object',data:{constructorOptions:{}},timestamp:Date.now(),runId:'run1',hypothesisId:'E'})}).catch(()=>{});
    // #endregion
    super({});
  }

  async onModuleInit() {
    await this.$connect();
  }
}
