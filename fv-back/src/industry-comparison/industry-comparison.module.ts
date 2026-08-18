import { Module } from '@nestjs/common';
import { IndustryComparisonController } from './industry-comparison.controller';
import { IndustryComparisonService } from './industry-comparison.service';
import { OrganizationsModule } from '../organizations/organizations.module';

@Module({
  imports: [OrganizationsModule],
  controllers: [IndustryComparisonController],
  providers: [IndustryComparisonService],
})
export class IndustryComparisonModule {}
