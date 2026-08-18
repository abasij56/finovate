import { Module } from '@nestjs/common';
import { MarketDashboardController } from './market-dashboard.controller';
import { MarketDashboardService } from './market-dashboard.service';
import { OrganizationsModule } from '../organizations/organizations.module';

@Module({
  imports: [OrganizationsModule],
  controllers: [MarketDashboardController],
  providers: [MarketDashboardService],
  exports: [MarketDashboardService],
})
export class MarketDashboardModule {}
