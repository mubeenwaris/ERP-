import { Module } from '@nestjs/common';
import { PosService } from './pos.service';
import { PosController } from './pos.controller';
import { StockTransactionsModule } from '../stock-transactions/stock-transactions.module';
import { AuditModule } from '../audit/audit.module';
import { CustomersModule } from '../customers/customers.module';
import { CashInHandModule } from '../cash-in-hand/cash-in-hand.module';
import { UsersModule } from '../users/users.module';
import { MasterPrismaModule } from '../master-prisma/master-prisma.module';

@Module({
  imports: [StockTransactionsModule, AuditModule, CustomersModule, CashInHandModule, UsersModule, MasterPrismaModule],
  controllers: [PosController],
  providers: [PosService],
  exports: [PosService],
})
export class PosModule {}
