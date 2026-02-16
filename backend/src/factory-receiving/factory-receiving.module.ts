import { Module } from "@nestjs/common";
import { FactoryReceivingController } from "./factory-receiving.controller";
import { FactoryReceivingService } from "./factory-receiving.service";
import { FactoryReceivingRepository } from "./factory-receiving.repository";
import { MultiTenantPrismaModule } from "../prisma/multi-tenant-prisma.module";
import { AuthModule } from "../auth/auth.module";
import { AuditModule } from "../audit/audit.module";
import { MaterialTransfersModule } from "../material-transfers/material-transfers.module";
import { CommonServicesModule } from "../common/services/common-services.module";

@Module({
  imports: [
    MultiTenantPrismaModule,
    AuthModule,
    AuditModule,
    MaterialTransfersModule,
    CommonServicesModule,
  ],
  controllers: [FactoryReceivingController],
  providers: [FactoryReceivingService, FactoryReceivingRepository],
  exports: [FactoryReceivingService],
})
export class FactoryReceivingModule {}
