import { Module } from '@nestjs/common';
import { FirmBalanceSheetController } from './firm-balance-sheet.controller';
import { FirmBalanceSheetService } from './firm-balance-sheet.service';

@Module({
  controllers: [FirmBalanceSheetController],
  providers: [FirmBalanceSheetService],
  exports: [FirmBalanceSheetService],
})
export class FirmBalanceSheetModule {}
