import {
  Controller,
  Get,
  Patch,
  Post,
  Delete,
  Body,
  Query,
  Param,
  UseGuards,
  UseInterceptors,
  UploadedFile,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import {
  ApiTags,
  ApiCookieAuth,
  ApiOperation,
  ApiConsumes,
  ApiBody,
} from '@nestjs/swagger';
import { RoleName } from '@prisma/client';
import { UsersService } from './users.service';
import { UpdateUserDto } from './dto/update-user.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { SetActiveIndustryDto } from './dto/set-active-industry.dto';
import {
  CreateAdminUserDto,
  ListAdminUsersQueryDto,
  UpdateAdminUserDto,
} from './dto/admin-user.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { AuthenticatedUser } from '../common/types';
import { MAX_AVATAR_SIZE_BYTES } from './avatar.constants';

@ApiTags('users')
@ApiCookieAuth('finovate_access_token')
@Controller('users')
@UseGuards(JwtAuthGuard, RolesGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  @ApiOperation({ summary: 'Get current user info' })
  getMe(@CurrentUser() user: AuthenticatedUser) {
    return this.usersService.getMe(user.id);
  }

  @Get('me/avatar')
  @ApiOperation({ summary: 'Get current user avatar image' })
  getMyAvatar(@CurrentUser() user: AuthenticatedUser) {
    return this.usersService.getAvatarFile(user.id);
  }

  @Post('me/avatar')
  @ApiOperation({ summary: 'Upload avatar (max 50 KB)' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        avatar: { type: 'string', format: 'binary' },
      },
    },
  })
  @UseInterceptors(
    FileInterceptor('avatar', {
      storage: memoryStorage(),
      limits: { fileSize: MAX_AVATAR_SIZE_BYTES },
    }),
  )
  uploadAvatar(
    @CurrentUser() user: AuthenticatedUser,
    @UploadedFile() file: Express.Multer.File,
  ) {
    return this.usersService.uploadAvatar(user.id, file);
  }

  @Delete('me/avatar')
  @ApiOperation({ summary: 'Remove avatar' })
  deleteAvatar(@CurrentUser() user: AuthenticatedUser) {
    return this.usersService.deleteAvatar(user.id);
  }

  @Patch('me')
  @ApiOperation({ summary: 'Update current user info' })
  updateMe(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateUserDto,
  ) {
    return this.usersService.updateMe(user.id, dto);
  }

  @Patch('me/active-industry')
  @Roles(RoleName.CORPORATE)
  @ApiOperation({ summary: 'Set active industry (corporate users)' })
  setActiveIndustry(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: SetActiveIndustryDto,
  ) {
    return this.usersService.setActiveIndustry(user.id, dto.industryId);
  }

  @Get('me/industries')
  @Roles(RoleName.CORPORATE)
  @ApiOperation({
    summary: 'List linked industries with record status (corporate users)',
  })
  listMyIndustries(@CurrentUser() user: AuthenticatedUser) {
    return this.usersService.listMyIndustries(user.id);
  }

  @Post('me/industries')
  @Roles(RoleName.CORPORATE)
  @ApiOperation({ summary: 'Link an industry to current corporate user' })
  addMyIndustry(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: SetActiveIndustryDto,
  ) {
    return this.usersService.addMyIndustry(user.id, dto.industryId);
  }

  @Delete('me/industries/:industryId')
  @Roles(RoleName.CORPORATE)
  @ApiOperation({
    summary:
      'Unlink industry if it has no PnL/BS records (corporate users)',
  })
  removeMyIndustry(
    @CurrentUser() user: AuthenticatedUser,
    @Param('industryId') industryId: string,
  ) {
    return this.usersService.removeMyIndustry(user.id, industryId);
  }

  @Patch('me/password')
  @ApiOperation({ summary: 'Change current user password' })
  changePassword(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: ChangePasswordDto,
  ) {
    return this.usersService.changePassword(user.id, dto);
  }

  @Get()
  @Roles(RoleName.ADMIN)
  @ApiOperation({ summary: 'List all users (admin only)' })
  listUsers(@Query() query: ListAdminUsersQueryDto) {
    return this.usersService.listUsers(query);
  }

  @Post()
  @Roles(RoleName.ADMIN)
  @ApiOperation({ summary: 'Create user (admin only)' })
  createUser(@Body() dto: CreateAdminUserDto) {
    return this.usersService.createAdminUser(dto);
  }

  @Get(':id')
  @Roles(RoleName.ADMIN)
  @ApiOperation({ summary: 'Get user by id (admin only)' })
  getUser(@Param('id') id: string) {
    return this.usersService.getAdminUser(id);
  }

  @Patch(':id')
  @Roles(RoleName.ADMIN)
  @ApiOperation({ summary: 'Update user (admin only)' })
  updateUser(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: UpdateAdminUserDto,
  ) {
    return this.usersService.updateAdminUser(id, dto, actor.id);
  }

  @Delete(':id')
  @Roles(RoleName.ADMIN)
  @ApiOperation({ summary: 'Delete user (admin only)' })
  deleteUser(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id') id: string,
  ) {
    return this.usersService.deleteAdminUser(id, actor.id);
  }
}
