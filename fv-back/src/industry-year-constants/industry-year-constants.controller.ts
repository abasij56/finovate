import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiCookieAuth, ApiOperation } from '@nestjs/swagger';
import { RoleName } from '@prisma/client';
import { IndustryYearConstantsService } from './industry-year-constants.service';
import {
  CreateIndustryYearConstantDto,
  UpdateIndustryYearConstantDto,
  ListIndustryYearConstantsQueryDto,
} from './dto/industry-year-constant.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';

@ApiTags('industry-year-constants')
@ApiCookieAuth('finovate_access_token')
@Controller('industry-year-constants')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RoleName.ADMIN)
export class IndustryYearConstantsController {
  constructor(
    private readonly industryYearConstantsService: IndustryYearConstantsService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List industry-year constants (admin only)' })
  list(@Query() query: ListIndustryYearConstantsQueryDto) {
    return this.industryYearConstantsService.list(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get industry-year constant by id (admin only)' })
  getOne(@Param('id') id: string) {
    return this.industryYearConstantsService.getOne(id);
  }

  @Post()
  @ApiOperation({ summary: 'Create industry-year constant (admin only)' })
  create(@Body() dto: CreateIndustryYearConstantDto) {
    return this.industryYearConstantsService.create(dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update industry-year constant (admin only)' })
  update(
    @Param('id') id: string,
    @Body() dto: UpdateIndustryYearConstantDto,
  ) {
    return this.industryYearConstantsService.update(id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete industry-year constant (admin only)' })
  remove(@Param('id') id: string) {
    return this.industryYearConstantsService.remove(id);
  }
}
