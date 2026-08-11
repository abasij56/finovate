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
import { PnlService } from './pnl.service';
import {
  CreatePnlEntryDto,
  UpdatePnlEntryDto,
  ListPnlQueryDto,
} from './dto/pnl-entry.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { AuthenticatedUser } from '../common/types';

@ApiTags('pnl')
@ApiCookieAuth('finovate_access_token')
@Controller('pnl')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RoleName.CORPORATE, RoleName.ADMIN)
export class PnlController {
  constructor(private readonly pnlService: PnlService) {}

  @Get()
  @ApiOperation({ summary: 'List P&L entries for current user' })
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ListPnlQueryDto,
  ) {
    return this.pnlService.list(user.id, query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a P&L entry by id' })
  getOne(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.pnlService.getOne(user.id, id);
  }

  @Post()
  @ApiOperation({ summary: 'Create a P&L entry for a year' })
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreatePnlEntryDto,
  ) {
    return this.pnlService.create(user.id, dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a P&L entry' })
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: UpdatePnlEntryDto,
  ) {
    return this.pnlService.update(user.id, id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a P&L entry' })
  remove(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.pnlService.remove(user.id, id);
  }
}
