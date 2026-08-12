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
import { FirmPnlService } from './firm-pnl.service';
import {
  CreateFirmPnlDto,
  UpdateFirmPnlDto,
  ListFirmPnlQueryDto,
} from './dto/firm-pnl.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';

@ApiTags('firm-pnl')
@ApiCookieAuth('finovate_access_token')
@Controller('firm-pnl')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RoleName.ADMIN)
export class FirmPnlController {
  constructor(private readonly firmPnlService: FirmPnlService) {}

  @Get()
  @ApiOperation({ summary: 'List firm P&L lines (admin only)' })
  list(@Query() query: ListFirmPnlQueryDto) {
    return this.firmPnlService.list(query);
  }

  @Get('filter-options')
  @ApiOperation({ summary: 'Distinct layer values for filters (admin only)' })
  filterOptions() {
    return this.firmPnlService.filterOptions();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get firm P&L line (admin only)' })
  getOne(@Param('id') id: string) {
    return this.firmPnlService.getOne(id);
  }

  @Post()
  @ApiOperation({ summary: 'Create firm P&L line (admin only)' })
  create(@Body() dto: CreateFirmPnlDto) {
    return this.firmPnlService.create(dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update firm P&L line (admin only)' })
  update(@Param('id') id: string, @Body() dto: UpdateFirmPnlDto) {
    return this.firmPnlService.update(id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete firm P&L line (admin only)' })
  remove(@Param('id') id: string) {
    return this.firmPnlService.remove(id);
  }
}
