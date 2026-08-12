import { Module } from '@nestjs/common';
import { MarketDashboardController } from './market-dashboard.controller';
import { MarketDashboardService } from './market-dashboard.service';

@Module({
  controllers: [MarketDashboardController],
  providers: [MarketDashboardService],
  exports: [MarketDashboardService],
})
export class MarketDashboardModule {}
