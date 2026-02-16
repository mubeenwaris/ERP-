import { Module, Global } from "@nestjs/common";
import { CacheModule } from "@nestjs/cache-manager";
import { CacheService } from "./cache.service";
import { StockLedgerService } from "./stock-ledger.service";
import { FinancialEventService } from "./financial-event.service";
import { WarehouseValidationService } from "./warehouse-validation.service";
import { SalesStockEnforcementService } from "./sales-stock-enforcement.service";
import { CapacityService } from "./capacity.service";

@Global()
@Module({
  imports: [
    CacheModule.register({
      // Use in-memory cache by default
      // Redis can be configured by installing @nestjs/cache-manager and cache-manager-redis-store
      // and setting REDIS_HOST environment variable
      ttl: 300, // 5 minutes default
      max: 100, // Maximum number of items in cache
    }),
  ],
  providers: [
    CacheService,
    StockLedgerService,
    FinancialEventService,
    WarehouseValidationService,
    SalesStockEnforcementService,
    CapacityService,
  ],
  exports: [
    CacheService,
    CacheModule,
    StockLedgerService,
    FinancialEventService,
    WarehouseValidationService,
    SalesStockEnforcementService,
    CapacityService,
  ],
})
export class CommonServicesModule {}
