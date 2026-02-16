import { Module } from "@nestjs/common";
import { WasteManagementController } from "./waste-management.controller";
import { WasteManagementService } from "./waste-management.service";
import { WasteManagementRepository } from "./waste-management.repository";
import { PrismaModule } from "../prisma/prisma.module";
import { StockLedgerModule } from "../stock-ledger/stock-ledger.module";
import { CommonServicesModule } from "../common/services/common-services.module";

@Module({
  imports: [PrismaModule, StockLedgerModule, CommonServicesModule],
  controllers: [WasteManagementController],
  providers: [WasteManagementService, WasteManagementRepository],
  exports: [WasteManagementService],
})
export class WasteManagementModule {}
