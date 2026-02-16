import { Module } from "@nestjs/common";
import { PurchaseService } from "./purchase.service";
import { PurchaseController } from "./purchase.controller";
import { PurchaseSummaryController } from "./summary.controller";
import { PurchaseSummaryService } from "./summary.service";
import { PurchaseReportsController } from "./reports.controller";
import { PurchaseReportsService } from "./reports.service";
import { StockTransactionsModule } from "../stock-transactions/stock-transactions.module";
import { AuditModule } from "../audit/audit.module";
import { UsersModule } from "../users/users.module";
import { CashInHandModule } from "../cash-in-hand/cash-in-hand.module";
import { MasterPrismaModule } from "../master-prisma/master-prisma.module";
import { InvoiceSettingsModule } from "../invoice-settings/invoice-settings.module";
import { CommonServicesModule } from "../common/services/common-services.module";

@Module({
  imports: [
    StockTransactionsModule,
    AuditModule,
    UsersModule,
    CashInHandModule,
    MasterPrismaModule,
    InvoiceSettingsModule,
    CommonServicesModule,
  ],
  // Register specific route controllers BEFORE parameterized route controllers
  // This ensures routes like /purchases/reports are matched before /purchases/:id
  controllers: [
    PurchaseReportsController,
    PurchaseSummaryController,
    PurchaseController,
  ],
  providers: [PurchaseService, PurchaseSummaryService, PurchaseReportsService],
  exports: [PurchaseService, PurchaseSummaryService, PurchaseReportsService],
})
export class PurchaseModule {}
