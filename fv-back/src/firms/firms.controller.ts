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
import { FirmsService } from './firms.service';
import {
  CreateFirmDto,
  UpdateFirmDto,
  ListFirmsQueryDto,
} from './dto/firm.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';

@ApiTags('firms')
@ApiCookieAuth('finovate_access_token')
@Controller('firms')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RoleName.ADMIN)
export class FirmsController {
  constructor(private readonly firmsService: FirmsService) {}

  @Get()
  @Roles(RoleName.ADMIN, RoleName.CORPORATE)
  @ApiOperation({ summary: 'List firms' })
  list(@Query() query: ListFirmsQueryDto) {
    return this.firmsService.list(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get firm by id (admin only)' })
  getOne(@Param('id') id: string) {
    return this.firmsService.getOne(id);
  }

  @Post()
  @ApiOperation({ summary: 'Create firm (admin only)' })
  create(@Body() dto: CreateFirmDto) {
    return this.firmsService.create(dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update firm (admin only)' })
  update(@Param('id') id: string, @Body() dto: UpdateFirmDto) {
    return this.firmsService.update(id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete firm (admin only)' })
  remove(@Param('id') id: string) {
    return this.firmsService.remove(id);
  }
}
