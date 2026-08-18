import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { RoleName } from '@prisma/client';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { AuthenticatedUser } from '../common/types';
import { OrganizationMembersService } from './organization-members.service';
import {
  CreateOrgMemberDto,
  UpdateOrgMemberDto,
} from './dto/org-member.dto';

@ApiTags('organization-members')
@ApiCookieAuth('finovate_access_token')
@Controller('organization/members')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RoleName.CORPORATE)
export class OrganizationMembersController {
  constructor(private readonly membersService: OrganizationMembersService) {}

  @Get()
  @ApiOperation({ summary: 'List organization members (OWNER only)' })
  list(@CurrentUser() user: AuthenticatedUser) {
    return this.membersService.list(user.id);
  }

  @Post()
  @ApiOperation({ summary: 'Create organization member (OWNER only)' })
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateOrgMemberDto,
  ) {
    return this.membersService.create(user.id, dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update organization member (OWNER only)' })
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: UpdateOrgMemberDto,
  ) {
    return this.membersService.update(user.id, id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete organization member (OWNER only)' })
  remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ) {
    return this.membersService.remove(user.id, id);
  }
}
