import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiCookieAuth, ApiOperation } from '@nestjs/swagger';
import { OrgPermission, RoleName } from '@prisma/client';
import { MarketDashboardService } from './market-dashboard.service';
import {
  IndustryGlanceQueryDto,
  MarketDashboardFilterQueryDto,
} from './dto/industry-glance.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { AuthenticatedUser } from '../common/types';
import { OrganizationContextService } from '../organizations/organization-context.service';

@ApiTags('market-dashboard')
@ApiCookieAuth('finovate_access_token')
@Controller('market-dashboard')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RoleName.ADMIN, RoleName.CORPORATE)
export class MarketDashboardController {
  constructor(
    private readonly marketDashboardService: MarketDashboardService,
    private readonly orgContext: OrganizationContextService,
  ) {}

  @Get('industry-glance')
  @ApiOperation({ summary: 'Industry-at-a-glance KPIs' })
  async industryGlance(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: IndustryGlanceQueryDto,
  ) {
    await this.assertDashboardAccess(user);
    return this.marketDashboardService.industryGlance(query);
  }

  @Get('sales-profitability')
  @ApiOperation({ summary: 'Sales & profitability dashboard' })
  async salesProfitability(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: IndustryGlanceQueryDto,
  ) {
    await this.assertDashboardAccess(user);
    return this.marketDashboardService.salesProfitability(query);
  }

  @Get('ops-productivity')
  @ApiOperation({
    summary: 'Return & operational productivity dashboard',
  })
  async opsProductivity(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: IndustryGlanceQueryDto,
  ) {
    await this.assertDashboardAccess(user);
    return this.marketDashboardService.opsProductivity(query);
  }

  @Get('ops-productivity-trend')
  @ApiOperation({
    summary:
      'Return & productivity trend (ROIC / OPmargin / turnover). Empty filters = all.',
  })
  async opsProductivityTrend(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: MarketDashboardFilterQueryDto,
  ) {
    await this.assertDashboardAccess(user);
    return this.marketDashboardService.opsProductivityTrend(query);
  }

  @Get('cash-cycle-trend')
  @ApiOperation({
    summary:
      'Operating & cash-cycle trend (CCC / DIO / DSO / DPO). Empty year = all years.',
  })
  async cashCycleTrend(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: MarketDashboardFilterQueryDto,
  ) {
    await this.assertDashboardAccess(user);
    return this.marketDashboardService.cashCycleTrend(query);
  }

  private async assertDashboardAccess(user: AuthenticatedUser) {
    if (user.role === RoleName.ADMIN) return;
    const org = await this.orgContext.requireForUser(user.id);
    await this.orgContext.assertPermission(
      org,
      OrgPermission.DASHBOARD_VIEW,
    );
  }
}
