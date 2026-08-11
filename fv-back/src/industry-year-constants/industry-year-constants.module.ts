import { Module } from '@nestjs/common';
import { IndustryYearConstantsController } from './industry-year-constants.controller';
import { IndustryYearConstantsService } from './industry-year-constants.service';

@Module({
  controllers: [IndustryYearConstantsController],
  providers: [IndustryYearConstantsService],
  exports: [IndustryYearConstantsService],
})
export class IndustryYearConstantsModule {}
