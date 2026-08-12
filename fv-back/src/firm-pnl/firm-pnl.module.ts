import { Module } from '@nestjs/common';
import { FirmPnlController } from './firm-pnl.controller';
import { FirmPnlService } from './firm-pnl.service';

@Module({
  controllers: [FirmPnlController],
  providers: [FirmPnlService],
  exports: [FirmPnlService],
})
export class FirmPnlModule {}
