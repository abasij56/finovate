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
import { IndustriesService } from './industries.service';
import {
  CreateIndustryDto,
  UpdateIndustryDto,
  ListIndustriesQueryDto,
} from './dto/industry.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';

@ApiTags('industries')
@ApiCookieAuth('finovate_access_token')
@Controller('industries')
@UseGuards(JwtAuthGuard, RolesGuard)
export class IndustriesController {
  constructor(private readonly industriesService: IndustriesService) {}

  @Get()
  @Roles(RoleName.ADMIN, RoleName.CORPORATE)
  @ApiOperation({ summary: 'List industries' })
  list(@Query() query: ListIndustriesQueryDto) {
    return this.industriesService.list(query);
  }

  @Get(':id')
  @Roles(RoleName.ADMIN)
  @ApiOperation({ summary: 'Get industry by id (admin only)' })
  getOne(@Param('id') id: string) {
    return this.industriesService.getOne(id);
  }

  @Post()
  @Roles(RoleName.ADMIN)
  @ApiOperation({ summary: 'Create industry (admin only)' })
  create(@Body() dto: CreateIndustryDto) {
    return this.industriesService.create(dto);
  }

  @Patch(':id')
  @Roles(RoleName.ADMIN)
  @ApiOperation({ summary: 'Update industry (admin only)' })
  update(@Param('id') id: string, @Body() dto: UpdateIndustryDto) {
    return this.industriesService.update(id, dto);
  }

  @Delete(':id')
  @Roles(RoleName.ADMIN)
  @ApiOperation({ summary: 'Delete industry (admin only)' })
  remove(@Param('id') id: string) {
    return this.industriesService.remove(id);
  }
}
