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
import { FiscalYearsService } from './fiscal-years.service';
import {
  CreateFiscalYearDto,
  UpdateFiscalYearDto,
  ListFiscalYearsQueryDto,
} from './dto/fiscal-year.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';

@ApiTags('fiscal-years')
@ApiCookieAuth('finovate_access_token')
@Controller('fiscal-years')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RoleName.ADMIN)
export class FiscalYearsController {
  constructor(private readonly fiscalYearsService: FiscalYearsService) {}

  @Get()
  @Roles(RoleName.ADMIN, RoleName.CORPORATE)
  @ApiOperation({ summary: 'List fiscal years' })
  list(@Query() query: ListFiscalYearsQueryDto) {
    return this.fiscalYearsService.list(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get fiscal year by id (admin only)' })
  getOne(@Param('id') id: string) {
    return this.fiscalYearsService.getOne(id);
  }

  @Post()
  @ApiOperation({ summary: 'Create fiscal year (admin only)' })
  create(@Body() dto: CreateFiscalYearDto) {
    return this.fiscalYearsService.create(dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update fiscal year (admin only)' })
  update(@Param('id') id: string, @Body() dto: UpdateFiscalYearDto) {
    return this.fiscalYearsService.update(id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete fiscal year (admin only)' })
  remove(@Param('id') id: string) {
    return this.fiscalYearsService.remove(id);
  }
}
