import { Module } from "@nestjs/common";
import { SuppliersService } from "./suppliers.service";
import { SuppliersController } from "./suppliers.controller";
import { SupplierLedgerController } from "./ledger.controller";
import { SupplierLedgerService } from "./ledger.service";
import { SupplierTransactionsController } from "./supplier-transactions.controller";
import { SupplierTransactionsService } from "./supplier-transactions.service";
import { UsersModule } from "../users/users.module";

@Module({
  imports: [UsersModule],
  controllers: [
    SuppliersController,
    SupplierLedgerController,
    SupplierTransactionsController,
  ],
  providers: [
    SuppliersService,
    SupplierLedgerService,
    SupplierTransactionsService,
  ],
  exports: [
    SuppliersService,
    SupplierLedgerService,
    SupplierTransactionsService,
  ],
})
export class SuppliersModule {}
