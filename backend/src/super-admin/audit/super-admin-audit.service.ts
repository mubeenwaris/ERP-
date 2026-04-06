import { Injectable, Logger, OnModuleInit } from "@nestjs/common";
import { MasterPrismaService } from "../../master-prisma/master-prisma.service";

@Injectable()
export class SuperAdminAuditService implements OnModuleInit {
  private readonly logger = new Logger(SuperAdminAuditService.name);

  constructor(private readonly masterPrisma: MasterPrismaService) {}

  async onModuleInit() {
    try {
      await this.masterPrisma.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS super_admin_action_logs (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          action VARCHAR(120) NOT NULL,
          actor_email VARCHAR(255),
          target_type VARCHAR(80),
          target_id VARCHAR(120),
          metadata JSONB,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
      `);
    } catch (error: any) {
      this.logger.warn(`Audit table bootstrap skipped: ${error.message}`);
    }
  }

  async logAction(params: {
    action: string;
    actorEmail?: string | null;
    targetType?: string | null;
    targetId?: string | null;
    metadata?: Record<string, unknown>;
  }) {
    try {
      await this.masterPrisma.$executeRawUnsafe(
        `
        INSERT INTO super_admin_action_logs (action, actor_email, target_type, target_id, metadata)
        VALUES ($1, $2, $3, $4, $5::jsonb)
        `,
        params.action,
        params.actorEmail ?? null,
        params.targetType ?? null,
        params.targetId ?? null,
        JSON.stringify(params.metadata ?? {}),
      );
    } catch (error: any) {
      this.logger.error(`Failed to write super-admin audit log: ${error.message}`);
    }
  }
}
