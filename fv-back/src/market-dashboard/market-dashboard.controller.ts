import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiCookieAuth, ApiOperation } from '@nestjs/swagger';
import { RoleName } from '@prisma/client';
import { MarketDashboardService } from './market-dashboard.service';
import {
  IndustryGlanceQueryDto,
  MarketDashboardFilterQueryDto,
} from './dto/industry-glance.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';

@ApiTags('market-dashboard')
@ApiCookieAuth('finovate_access_token')
@Controller('market-dashboard')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RoleName.ADMIN)
export class MarketDashboardController {
  constructor(private readonly marketDashboardService: MarketDashboardService) {}

  @Get('industry-glance')
  @ApiOperation({ summary: 'Industry-at-a-glance KPIs (admin only)' })
  industryGlance(@Query() query: IndustryGlanceQueryDto) {
    return this.marketDashboardService.industryGlance(query);
  }

  @Get('sales-profitability')
  @ApiOperation({ summary: 'Sales & profitability dashboard (admin only)' })
  salesProfitability(@Query() query: IndustryGlanceQueryDto) {
    return this.marketDashboardService.salesProfitability(query);
  }

  @Get('ops-productivity')
  @ApiOperation({
    summary: 'Return & operational productivity dashboard (admin only)',
  })
  opsProductivity(@Query() query: IndustryGlanceQueryDto) {
    return this.marketDashboardService.opsProductivity(query);
  }

  @Get('ops-productivity-trend')
  @ApiOperation({
    summary:
      'Return & productivity trend (ROIC / OPmargin / turnover) — admin only. Empty filters = all.',
  })
  opsProductivityTrend(@Query() query: MarketDashboardFilterQueryDto) {
    return this.marketDashboardService.opsProductivityTrend(query);
  }

  @Get('cash-cycle-trend')
  @ApiOperation({
    summary:
      'Operating & cash-cycle trend (CCC / DIO / DSO / DPO) — admin only. Empty year = all years.',
  })
  cashCycleTrend(@Query() query: MarketDashboardFilterQueryDto) {
    return this.marketDashboardService.cashCycleTrend(query);
  }
}
