import { Module } from '@nestjs/common';
import { PurchaseService } from './purchase.service';
import { PurchaseController } from './purchase.controller';
import { PurchaseSummaryController } from './summary.controller';
import { PurchaseSummaryService } from './summary.service';
import { PurchaseReportsController } from './reports.controller';
import { PurchaseReportsService } from './reports.service';
import { PrismaModule } from '../prisma/prisma.module';
import { StockTransactionsModule } from '../stock-transactions/stock-transactions.module';
import { AuditModule } from '../audit/audit.module';

@Module({
  imports: [PrismaModule, StockTransactionsModule, AuditModule],
  // Register specific route controllers BEFORE parameterized route controllers
  // This ensures routes like /purchases/reports are matched before /purchases/:id
  controllers: [PurchaseReportsController, PurchaseSummaryController, PurchaseController],
  providers: [PurchaseService, PurchaseSummaryService, PurchaseReportsService],
  exports: [PurchaseService, PurchaseSummaryService, PurchaseReportsService],
})
export class PurchaseModule {}
