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
import { BalanceSheetService } from './balance-sheet.service';
import {
  CreateBalanceSheetEntryDto,
  UpdateBalanceSheetEntryDto,
  ListBalanceSheetQueryDto,
} from './dto/balance-sheet-entry.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { AuthenticatedUser } from '../common/types';

@ApiTags('balance-sheet')
@ApiCookieAuth('finovate_access_token')
@Controller('balance-sheet')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RoleName.CORPORATE, RoleName.ADMIN)
export class BalanceSheetController {
  constructor(private readonly balanceSheetService: BalanceSheetService) {}

  @Get()
  @ApiOperation({ summary: 'List balance sheet entries for current user' })
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ListBalanceSheetQueryDto,
  ) {
    return this.balanceSheetService.list(user.id, query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a balance sheet entry by id' })
  getOne(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.balanceSheetService.getOne(user.id, id);
  }

  @Post()
  @ApiOperation({ summary: 'Create a balance sheet entry for a year' })
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateBalanceSheetEntryDto,
  ) {
    return this.balanceSheetService.create(user.id, dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a balance sheet entry' })
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: UpdateBalanceSheetEntryDto,
  ) {
    return this.balanceSheetService.update(user.id, id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a balance sheet entry' })
  remove(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.balanceSheetService.remove(user.id, id);
  }
}
