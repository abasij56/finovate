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
import { FirmEquityValueService } from './firm-equity-value.service';
import {
  CreateFirmEquityValueDto,
  UpdateFirmEquityValueDto,
  ListFirmEquityValueQueryDto,
} from './dto/firm-equity-value.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';

@ApiTags('firm-equity-value')
@ApiCookieAuth('finovate_access_token')
@Controller('firm-equity-value')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RoleName.ADMIN)
export class FirmEquityValueController {
  constructor(
    private readonly firmEquityValueService: FirmEquityValueService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List firm equity values (admin only)' })
  list(@Query() query: ListFirmEquityValueQueryDto) {
    return this.firmEquityValueService.list(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get firm equity value (admin only)' })
  getOne(@Param('id') id: string) {
    return this.firmEquityValueService.getOne(id);
  }

  @Post()
  @ApiOperation({ summary: 'Create firm equity value (admin only)' })
  create(@Body() dto: CreateFirmEquityValueDto) {
    return this.firmEquityValueService.create(dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update firm equity value (admin only)' })
  update(@Param('id') id: string, @Body() dto: UpdateFirmEquityValueDto) {
    return this.firmEquityValueService.update(id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete firm equity value (admin only)' })
  remove(@Param('id') id: string) {
    return this.firmEquityValueService.remove(id);
  }
}
