import { Module } from '@nestjs/common';
import { CustomerLedgerService } from './ledger.service';
import { CustomerLedgerController } from './ledger.controller';

@Module({
  imports: [],
  controllers: [CustomerLedgerController],
  providers: [CustomerLedgerService],
  exports: [CustomerLedgerService],
})
export class CustomerLedgerModule {}
