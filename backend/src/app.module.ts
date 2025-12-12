import { Module, MiddlewareConsumer, NestModule } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { ScheduleModule } from '@nestjs/schedule';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { ProductsModule } from './products/products.module';
import { LocationsModule } from './locations/locations.module';
import { StockBalancesModule } from './stock-balances/stock-balances.module';
import { StockTransactionsModule } from './stock-transactions/stock-transactions.module';
import { StocktakeModule } from './stocktake/stocktake.module';
import { AuditModule } from './audit/audit.module';
import { CsvModule } from './csv/csv.module';
import { ReorderModule } from './reorder/reorder.module';
import { SuppliersModule } from './suppliers/suppliers.module';
import { ProductVariantsModule } from './product-variants/product-variants.module';
import { UOMsModule } from './uoms/uoms.module';
import { CategoriesModule } from './categories/categories.module';
import { CustomersModule } from './customers/customers.module';
import { CustomerLedgerModule } from './customers/ledger.module';
import { PosModule } from './pos/pos.module';
import { ReceiptsModule } from './receipts/receipts.module';
import { PurchaseModule } from './purchases/purchase.module';
import { CompaniesModule } from './companies/companies.module';
import { CashInHandModule } from './cash-in-hand/cash-in-hand.module';
import { ExpensesModule } from './expenses/expenses.module';
import { InvoiceSettingsModule } from './invoice-settings/invoice-settings.module';
import { SuperAdminModule } from './super-admin/super-admin.module';
import { MasterPrismaModule } from './master-prisma/master-prisma.module';
import { MultiTenantPrismaModule } from './prisma/multi-tenant-prisma.module';
import { WarehousesModule } from './warehouses/warehouses.module';
import { LoggerMiddleware } from './common/middleware/logger.middleware';
import { TenantContextModule } from './common/middleware/tenant-context.module';
import { TenantContextMiddleware } from './common/middleware/tenant-context.middleware';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    ScheduleModule.forRoot(),
    ThrottlerModule.forRoot([{
      ttl: 60000, // 60 seconds
      limit: 100, // 100 requests per ttl
    }]),
    PrismaModule,
    AuthModule,
    UsersModule,
    ProductsModule,
    LocationsModule,
    StockBalancesModule,
    StockTransactionsModule,
    StocktakeModule,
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
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    // Apply logger middleware first
    consumer.apply(LoggerMiddleware).forRoutes('*');
    
    // Apply tenant context middleware after logger
    // This will identify tenant and attach tenant client to request
    // It runs before route handlers but after authentication guards
    consumer.apply(TenantContextMiddleware).forRoutes('*');
  }
}
