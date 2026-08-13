import { Module } from '@nestjs/common';
import { IndustryComparisonController } from './industry-comparison.controller';
import { IndustryComparisonService } from './industry-comparison.service';

@Module({
  controllers: [IndustryComparisonController],
  providers: [IndustryComparisonService],
})
export class IndustryComparisonModule {}
