import { Module } from '@nestjs/common';
import { FirmEquityValueController } from './firm-equity-value.controller';
import { FirmEquityValueService } from './firm-equity-value.service';

@Module({
  controllers: [FirmEquityValueController],
  providers: [FirmEquityValueService],
  exports: [FirmEquityValueService],
})
export class FirmEquityValueModule {}
