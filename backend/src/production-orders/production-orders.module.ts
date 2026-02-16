import { Module } from "@nestjs/common";
import { ProductionOrdersController } from "./production-orders.controller";
import { ProductionOrdersService } from "./production-orders.service";
import { ProductionOrdersRepository } from "./production-orders.repository";
import { MultiTenantPrismaModule } from "../prisma/multi-tenant-prisma.module";
import { AuthModule } from "../auth/auth.module";
import { AuditModule } from "../audit/audit.module";
import { CommonServicesModule } from "../common/services/common-services.module";

import { BOMModule } from "../bom/bom.module";
import { WarehousesModule } from "../warehouses/warehouses.module";

@Module({
  imports: [
    MultiTenantPrismaModule,
    AuthModule,
    AuditModule,
    CommonServicesModule,
    BOMModule,
    WarehousesModule,
  ],
  controllers: [ProductionOrdersController],
  providers: [ProductionOrdersService, ProductionOrdersRepository],
  exports: [ProductionOrdersService],
})
export class ProductionOrdersModule {}
