import { Module } from '@nestjs/common';
import { FinancialAnalysisController } from './financial-analysis.controller';
import { FinancialAnalysisService } from './financial-analysis.service';
import { OrganizationsModule } from '../organizations/organizations.module';

@Module({
  imports: [OrganizationsModule],
  controllers: [FinancialAnalysisController],
  providers: [FinancialAnalysisService],
})
export class FinancialAnalysisModule {}
