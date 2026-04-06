import { Module, MiddlewareConsumer, NestModule } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { join } from "path";
import { APP_GUARD } from "@nestjs/core";
import { ThrottlerModule, ThrottlerGuard } from "@nestjs/throttler";
import { ScheduleModule } from "@nestjs/schedule";
import { PrismaModule } from "./prisma/prisma.module";
import { AuthModule } from "./auth/auth.module";
import { UsersModule } from "./users/users.module";
import { ProductsModule } from "./products/products.module";
import { LocationsModule } from "./locations/locations.module";
import { StockBalancesModule } from "./stock-balances/stock-balances.module";
import { StockTransactionsModule } from "./stock-transactions/stock-transactions.module";
import { StocktakeModule } from "./stocktake/stocktake.module";
import { StockLedgerModule } from "./stock-ledger/stock-ledger.module";
import { AuditModule } from "./audit/audit.module";
import { CsvModule } from "./csv/csv.module";
import { ReorderModule } from "./reorder/reorder.module";
import { SuppliersModule } from "./suppliers/suppliers.module";
import { ProductVariantsModule } from "./product-variants/product-variants.module";
import { UOMsModule } from "./uoms/uoms.module";
import { CategoriesModule } from "./categories/categories.module";
import { CustomersModule } from "./customers/customers.module";
import { CustomerLedgerModule } from "./customers/ledger.module";
import { PosModule } from "./pos/pos.module";
import { ReceiptsModule } from "./receipts/receipts.module";
import { PurchaseModule } from "./purchases/purchase.module";
import { CompaniesModule } from "./companies/companies.module";
import { CashInHandModule } from "./cash-in-hand/cash-in-hand.module";
import { ExpensesModule } from "./expenses/expenses.module";
import { InvoiceSettingsModule } from "./invoice-settings/invoice-settings.module";
import { SuperAdminModule } from "./super-admin/super-admin.module";
import { MasterPrismaModule } from "./master-prisma/master-prisma.module";
import { MultiTenantPrismaModule } from "./prisma/multi-tenant-prisma.module";
import { WarehousesModule } from "./warehouses/warehouses.module";
import { ProductionOrdersModule } from "./production-orders/production-orders.module";
import { MaterialRequestsModule } from "./material-requests/material-requests.module";
import { MaterialTransfersModule } from "./material-transfers/material-transfers.module";
import { FactoryReceivingModule } from "./factory-receiving/factory-receiving.module";
import { ProductionLinesModule } from "./production-lines/production-lines.module";
import { PlantsModule } from "./plants/plants.module";
import { MachinesModule } from "./machines/machines.module";
import { BatchesModule } from "./batches/batches.module";
import { DashboardModule } from "./dashboard/dashboard.module";

import { SalesReportsModule } from "./sales-reports/sales-reports.module";
import { FactoryReportsModule } from "./factory-reports/factory-reports.module";
import { WorkOrdersModule } from "./work-orders/work-orders.module";
import { BOMModule } from "./bom/bom.module";
import { QualityControlModule } from "./quality-control/quality-control.module";
import { WasteManagementModule } from "./waste-management/waste-management.module";
import { SettingsModule } from "./settings/settings.module";
import { InventoryReportsModule } from "./inventory-reports/inventory-reports.module";
import { StockMovementReportsModule } from "./stock-movement-reports/stock-movement-reports.module";
import { CostingModule } from "./costing/costing.module";
import { BrokersModule } from "./brokers/brokers.module";
import { InvoicesModule } from "./invoices/invoices.module";
import { HrConfigModule } from "./hr-config/hr-config.module";
import { HrCoreModule } from "./hr-core/hr-core.module";
import { AttendanceModule } from "./attendance/attendance.module";
import { LeaveModule } from "./leave/leave.module";
import { PayrollModule } from "./payroll/payroll.module";
import { RecruitmentModule } from "./recruitment/recruitment.module";
import { FinancialModule } from "./financial/financial.module";
import { LoggerMiddleware } from "./common/middleware/logger.middleware";
import { SecurityHeadersMiddleware } from "./common/middleware/security-headers.middleware";
import { TenantContextModule } from "./common/middleware/tenant-context.module";
import { TenantContextMiddleware } from "./common/middleware/tenant-context.middleware";
import { TenantValidationGuard } from "./common/guards/tenant-validation.guard";

import { AppController } from "./app.controller";
import { AppService } from "./app.service";

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: join(__dirname, "..", ".env"),
    }),
    ScheduleModule.forRoot(),
    ThrottlerModule.forRoot([
      {
        ttl: 60000,
        limit: 100,
      },
    ]),
    PrismaModule,
    AuthModule,
    UsersModule,
    ProductsModule,
    LocationsModule,
    StockBalancesModule,
    StockTransactionsModule,
    StocktakeModule,
    StockLedgerModule,
    AuditModule,
    CsvModule,
    ReorderModule,
    SuppliersModule,
    ProductVariantsModule,
    UOMsModule,
    CategoriesModule,
    CustomersModule,
    CustomerLedgerModule,
    PosModule,
    ReceiptsModule,
    PurchaseModule,
    CompaniesModule,
    CashInHandModule,
    ExpensesModule,
    InvoiceSettingsModule,
    MasterPrismaModule,
    MultiTenantPrismaModule,
    TenantContextModule,
    SuperAdminModule,
    WarehousesModule,
    ProductionOrdersModule,
    MaterialRequestsModule,
    MaterialTransfersModule,
    FactoryReceivingModule,
    ProductionLinesModule,
    PlantsModule,
    MachinesModule,
    BatchesModule,
    DashboardModule,
    SalesReportsModule,
    FactoryReportsModule,
    WorkOrdersModule,
    BOMModule,
    QualityControlModule,
    WasteManagementModule,
    SettingsModule,
    InventoryReportsModule,
    StockMovementReportsModule,
    CostingModule,
    BrokersModule,
    InvoicesModule,
    HrConfigModule,
    HrCoreModule,
    AttendanceModule,
    LeaveModule,
    PayrollModule,
    RecruitmentModule,
    FinancialModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
    {
      provide: APP_GUARD,
      useClass: TenantValidationGuard,
    },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    // Apply logger middleware first
    consumer.apply(LoggerMiddleware).forRoutes("*");

    // Apply security headers middleware
    consumer.apply(SecurityHeadersMiddleware).forRoutes("*");

    // Apply tenant context middleware after logger
    // This will identify tenant and attach tenant client to request
    // It runs before route handlers but after authentication guards
    consumer.apply(TenantContextMiddleware).forRoutes("*");
  }
}
