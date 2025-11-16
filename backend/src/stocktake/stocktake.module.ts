import { Module } from '@nestjs/common';
import { StocktakeService } from './stocktake.service';
import { StocktakeController } from './stocktake.controller';
import { StockTransactionsModule } from '../stock-transactions/stock-transactions.module';
import { UsersModule } from '../users/users.module';

@Module({
  imports: [StockTransactionsModule, UsersModule],
  providers: [StocktakeService],
  controllers: [StocktakeController],
  exports: [StocktakeService],
})
export class StocktakeModule {}
