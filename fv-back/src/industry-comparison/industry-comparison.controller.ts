import {
  BadRequestException,
  Controller,
  Get,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { RoleName } from '@prisma/client';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { AuthenticatedUser } from '../common/types';
import { IndustryComparisonRadarQueryDto } from './dto/industry-comparison-radar.dto';
import { IndustryComparisonService } from './industry-comparison.service';

@ApiTags('industry-comparison')
@ApiCookieAuth('finovate_access_token')
@Controller('industry-comparison')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RoleName.CORPORATE)
export class IndustryComparisonController {
  constructor(private readonly service: IndustryComparisonService) {}

  @Get('available-years')
  @ApiOperation({
    summary: 'Years with both corporate P&L and balance sheet for radar',
  })
  availableYears(@CurrentUser() user: AuthenticatedUser) {
    if (!user.activeIndustryId) {
      return [];
    }
    return this.service.getAvailableYears(user.id, user.activeIndustryId);
  }

  @Get('radar')
  @ApiOperation({
    summary:
      'Competitive radar: corporate vs industry (median / mean / weightedMean)',
  })
  radar(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: IndustryComparisonRadarQueryDto,
  ) {
    if (!user.activeIndustryId) {
      throw new BadRequestException('صنعت فعال انتخاب نشده است.');
    }
    return this.service.getRadar(
      user.id,
      user.activeIndustryId,
      query.year,
      query.aggregation ?? 'median',
    );
  }

  @Get('ge-matrix')
  @ApiOperation({
    summary:
      'GE/McKinsey phase-1: single firm point (attractiveness × competitive strength)',
  })
  geMatrix(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: IndustryComparisonRadarQueryDto,
  ) {
    if (!user.activeIndustryId) {
      throw new BadRequestException('صنعت فعال انتخاب نشده است.');
    }
    return this.service.getGeMatrix(
      user.id,
      user.activeIndustryId,
      query.year,
      query.aggregation ?? 'median',
    );
  }
}
