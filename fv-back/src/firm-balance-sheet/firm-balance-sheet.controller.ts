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
import { FirmBalanceSheetService } from './firm-balance-sheet.service';
import {
  CreateFirmBalanceSheetDto,
  UpdateFirmBalanceSheetDto,
  ListFirmBalanceSheetQueryDto,
} from './dto/firm-balance-sheet.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';

@ApiTags('firm-balance-sheet')
@ApiCookieAuth('finovate_access_token')
@Controller('firm-balance-sheet')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RoleName.ADMIN)
export class FirmBalanceSheetController {
  constructor(
    private readonly firmBalanceSheetService: FirmBalanceSheetService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List firm balance sheet lines (admin only)' })
  list(@Query() query: ListFirmBalanceSheetQueryDto) {
    return this.firmBalanceSheetService.list(query);
  }

  @Get('filter-options')
  @ApiOperation({
    summary: 'Distinct layer values for admin filters (admin only)',
  })
  filterOptions() {
    return this.firmBalanceSheetService.filterOptions();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get firm balance sheet line (admin only)' })
  getOne(@Param('id') id: string) {
    return this.firmBalanceSheetService.getOne(id);
  }

  @Post()
  @ApiOperation({ summary: 'Create firm balance sheet line (admin only)' })
  create(@Body() dto: CreateFirmBalanceSheetDto) {
    return this.firmBalanceSheetService.create(dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update firm balance sheet line (admin only)' })
  update(@Param('id') id: string, @Body() dto: UpdateFirmBalanceSheetDto) {
    return this.firmBalanceSheetService.update(id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete firm balance sheet line (admin only)' })
  remove(@Param('id') id: string) {
    return this.firmBalanceSheetService.remove(id);
  }
}
