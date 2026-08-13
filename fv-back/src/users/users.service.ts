import {
  Injectable,
  NotFoundException,
  UnauthorizedException,
  BadRequestException,
  ConflictException,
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

  async listMyIndustries(userId: string) {
    const links = await this.prisma.userIndustry.findMany({
      where: { userId },
      orderBy: { createdAt: 'asc' },
      include: { industry: { select: { id: true, name: true, indCode: true } } },
    });

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { activeIndustryId: true },
    });

    const items = await Promise.all(
      links.map(async (link) => {
        const [pnlCount, bsCount] = await Promise.all([
          this.prisma.pnlEntry.count({
            where: { userId, industryId: link.industryId },
          }),
          this.prisma.balanceSheetEntry.count({
            where: { userId, industryId: link.industryId },
          }),
        ]);
        const hasRecords = pnlCount + bsCount > 0;
        return {
          id: link.industry.id,
          name: link.industry.name,
          indCode: link.industry.indCode,
          isActive: link.industryId === user?.activeIndustryId,
          hasRecords,
          pnlCount,
          balanceSheetCount: bsCount,
          linkedAt: link.createdAt,
        };
      }),
    );

    return { items };
  }

  async addMyIndustry(userId: string, industryId: string) {
    const industry = await this.prisma.industry.findUnique({
      where: { id: industryId },
    });
    if (!industry) {
      throw new NotFoundException('Industry not found');
    }

    const existing = await this.prisma.userIndustry.findUnique({
      where: { userId_industryId: { userId, industryId } },
    });
    if (existing) {
      throw new ConflictException('Industry is already linked to this user');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { activeIndustryId: true },
    });

    await this.prisma.$transaction(async (tx) => {
      await tx.userIndustry.create({
        data: { userId, industryId },
      });

      if (!user?.activeIndustryId) {
        await tx.user.update({
          where: { id: userId },
          data: { activeIndustryId: industryId },
        });
      }
    });

    return this.listMyIndustries(userId);
  }

  async removeMyIndustry(userId: string, industryId: string) {
    const link = await this.prisma.userIndustry.findUnique({
      where: { userId_industryId: { userId, industryId } },
    });
    if (!link) {
      throw new NotFoundException('Industry is not linked to this user');
    }

    const [pnlCount, bsCount] = await Promise.all([
      this.prisma.pnlEntry.count({ where: { userId, industryId } }),
      this.prisma.balanceSheetEntry.count({ where: { userId, industryId } }),
    ]);
    if (pnlCount + bsCount > 0) {
      throw new BadRequestException(
        'Cannot remove industry that has financial records',
      );
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.userIndustry.delete({
        where: { userId_industryId: { userId, industryId } },
      });

      const user = await tx.user.findUnique({
        where: { id: userId },
        select: { activeIndustryId: true },
      });
      if (user?.activeIndustryId === industryId) {
        await tx.user.update({
          where: { id: userId },
          data: { activeIndustryId: null },
        });
      }
    });

    return { deleted: true };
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
