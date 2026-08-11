import {
  Injectable,
  NotFoundException,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import { StreamableFile } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../database/prisma.service';
import { UpdateUserDto } from './dto/update-user.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import {
  mapUserToAuthenticated,
  mapUserToAdminListItem,
  userProfileInclude,
} from './user.mapper';
import {
  ALLOWED_AVATAR_MIME_TYPES,
  MAX_AVATAR_SIZE_BYTES,
} from './avatar.constants';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async getMe(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: userProfileInclude,
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return mapUserToAuthenticated(user);
  }

  async setActiveIndustry(userId: string, industryId: string) {
    const industry = await this.prisma.industry.findUnique({
      where: { id: industryId },
    });
    if (!industry) {
      throw new NotFoundException('Industry not found');
    }

    await this.prisma.userIndustry.upsert({
      where: {
        userId_industryId: { userId, industryId },
      },
      create: { userId, industryId },
      update: {},
    });

    const user = await this.prisma.user.update({
      where: { id: userId },
      data: { activeIndustryId: industryId },
      include: userProfileInclude,
    });

    return mapUserToAuthenticated(user);
  }

  async updateMe(userId: string, dto: UpdateUserDto) {
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: {
        ...(dto.fullName !== undefined ? { fullName: dto.fullName } : {}),
        ...(dto.title !== undefined ? { title: dto.title } : {}),
        ...(dto.department !== undefined ? { department: dto.department } : {}),
      },
      include: userProfileInclude,
    });

    return mapUserToAuthenticated(user);
  }

  async changePassword(
    userId: string,
    dto: ChangePasswordDto,
  ): Promise<{ updated: boolean }> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const valid = await bcrypt.compare(dto.currentPassword, user.passwordHash);
    if (!valid) {
      throw new UnauthorizedException('Current password is incorrect');
    }

    const passwordHash = await bcrypt.hash(dto.newPassword, 12);
    await this.prisma.user.update({
      where: { id: userId },
      data: { passwordHash },
    });

    return { updated: true };
  }

  async uploadAvatar(userId: string, file: Express.Multer.File) {
    this.validateAvatarFile(file);

    const avatarData = file.buffer.toString('base64');
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: {
        avatarMimeType: file.mimetype,
        avatarData,
      },
      include: userProfileInclude,
    });

    return mapUserToAuthenticated(user);
  }

  async deleteAvatar(userId: string) {
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: {
        avatarMimeType: null,
        avatarData: null,
      },
      include: userProfileInclude,
    });

    return mapUserToAuthenticated(user);
  }

  async getAvatarFile(userId: string): Promise<StreamableFile> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { avatarMimeType: true, avatarData: true },
    });

    if (!user?.avatarData || !user.avatarMimeType) {
      throw new NotFoundException('Avatar not found');
    }

    const buffer = Buffer.from(user.avatarData, 'base64');
    return new StreamableFile(buffer, {
      type: user.avatarMimeType,
      disposition: 'inline',
    });
  }

  async listUsers(page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const [users, total] = await Promise.all([
      this.prisma.user.findMany({
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: { role: true },
      }),
      this.prisma.user.count(),
    ]);

    return {
      items: users.map((u) => mapUserToAdminListItem(u)),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  private validateAvatarFile(file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('Avatar file is required');
    }

    if (file.size > MAX_AVATAR_SIZE_BYTES) {
      throw new BadRequestException(
        `Avatar must not exceed ${MAX_AVATAR_SIZE_BYTES / 1024} KB`,
      );
    }

    if (
      !ALLOWED_AVATAR_MIME_TYPES.includes(
        file.mimetype as (typeof ALLOWED_AVATAR_MIME_TYPES)[number],
      )
    ) {
      throw new BadRequestException(
        'Avatar must be JPEG, PNG, WebP, or GIF image',
      );
    }
  }
}
