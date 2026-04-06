import { Module } from "@nestjs/common";
import { SuperAdminAuditService } from "./super-admin-audit.service";
import { MasterPrismaModule } from "../../master-prisma/master-prisma.module";

@Module({
  imports: [MasterPrismaModule],
  providers: [SuperAdminAuditService],
  exports: [SuperAdminAuditService],
})
export class SuperAdminAuditModule {}
