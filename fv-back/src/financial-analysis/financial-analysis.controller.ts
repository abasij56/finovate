import { Controller, Get, Query, UseGuards, BadRequestException } from '@nestjs/common';
import { ApiTags, ApiCookieAuth, ApiOperation } from '@nestjs/swagger';
import { RoleName } from '@prisma/client';
import { FinancialAnalysisService } from './financial-analysis.service';
import { FinancialAnalysisQueryDto } from './dto/financial-analysis-query.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { AuthenticatedUser } from '../common/types';

@ApiTags('financial-analysis')
@ApiCookieAuth('finovate_access_token')
@Controller('financial-analysis')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RoleName.CORPORATE)
export class FinancialAnalysisController {
  constructor(private readonly service: FinancialAnalysisService) {}

  @Get('available-years')
  @ApiOperation({ summary: 'Years with both P&L and balance sheet data' })
  availableYears(@CurrentUser() user: AuthenticatedUser) {
    if (!user.activeIndustryId) {
      return [];
    }
    return this.service.getAvailableYears(user.id, user.activeIndustryId);
  }

  @Get()
  @ApiOperation({ summary: 'Compute financial analysis tables' })
  calculate(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: FinancialAnalysisQueryDto,
  ) {
    if (!user.activeIndustryId) {
      throw new BadRequestException('Active industry is not set');
    }
    return this.service.calculate(user.id, user.activeIndustryId, query);
  }
}
