import {
  Injectable,
  NotFoundException,
  UnauthorizedException,
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { StreamableFile } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { Prisma, RoleName } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';
import { OrganizationContextService } from '../organizations/organization-context.service';
import { UpdateUserDto } from './dto/update-user.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import {
  CreateAdminUserDto,
  ListAdminUsersQueryDto,
  UpdateAdminUserDto,
} from './dto/admin-user.dto';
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
  constructor(
    private readonly prisma: PrismaService,
    private readonly orgContext: OrganizationContextService,
  ) {}

  async getMe(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: userProfileInclude,
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (user.role.name === RoleName.CORPORATE) {
      await this.orgContext.ensureOwnerOrganization(
        user.id,
        user.fullName,
        user.email,
      );
      const refreshed = await this.prisma.user.findUnique({
        where: { id: userId },
        include: userProfileInclude,
      });
      return mapUserToAuthenticated(refreshed!);
    }

    return mapUserToAuthenticated(user);
  }

  async setActiveIndustry(userId: string, industryId: string) {
    const org = await this.orgContext.requireForUser(userId);
    await this.orgContext.assertOrgIndustryAccess(org, industryId);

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
    const org = await this.orgContext.requireForUser(userId);
    const allowedIds = await this.orgContext.listAccessibleIndustryIds(org);

    const links = await this.prisma.organizationIndustry.findMany({
      where: {
        organizationId: org.organizationId,
        ...(allowedIds ? { industryId: { in: allowedIds } } : {}),
      },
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
            where: {
              organizationId: org.organizationId,
              industryId: link.industryId,
            },
          }),
          this.prisma.balanceSheetEntry.count({
            where: {
              organizationId: org.organizationId,
              industryId: link.industryId,
            },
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
    const org = await this.orgContext.requireForUser(userId);
    if (org.orgRole !== 'OWNER') {
      throw new ForbiddenException(
        'فقط مالک سازمان می‌تواند صنعت را به سازمان وصل کند.',
      );
    }

    const industry = await this.prisma.industry.findUnique({
      where: { id: industryId },
    });
    if (!industry) {
      throw new NotFoundException('صنعت یافت نشد.');
    }

    const existing = await this.prisma.organizationIndustry.findUnique({
      where: {
        organizationId_industryId: {
          organizationId: org.organizationId,
          industryId,
        },
      },
    });
    if (existing) {
      throw new ConflictException('این صنعت قبلاً به سازمان وصل شده است.');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { activeIndustryId: true },
    });

    await this.prisma.$transaction(async (tx) => {
      await tx.organizationIndustry.create({
        data: { organizationId: org.organizationId, industryId },
      });
      await tx.userIndustry.upsert({
        where: { userId_industryId: { userId, industryId } },
        create: { userId, industryId },
        update: {},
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
    const org = await this.orgContext.requireForUser(userId);
    if (org.orgRole !== 'OWNER') {
      throw new ForbiddenException(
        'فقط مالک سازمان می‌تواند صنعت را از سازمان جدا کند.',
      );
    }

    const link = await this.prisma.organizationIndustry.findUnique({
      where: {
        organizationId_industryId: {
          organizationId: org.organizationId,
          industryId,
        },
      },
    });
    if (!link) {
      throw new NotFoundException('این صنعت به سازمان وصل نیست.');
    }

    const [pnlCount, bsCount] = await Promise.all([
      this.prisma.pnlEntry.count({
        where: { organizationId: org.organizationId, industryId },
      }),
      this.prisma.balanceSheetEntry.count({
        where: { organizationId: org.organizationId, industryId },
      }),
    ]);
    if (pnlCount + bsCount > 0) {
      throw new BadRequestException(
        'صنعتی که داده مالی دارد قابل حذف نیست.',
      );
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.memberIndustryAccess.deleteMany({
        where: {
          industryId,
          member: { organizationId: org.organizationId },
        },
      });
      await tx.organizationIndustry.delete({
        where: {
          organizationId_industryId: {
            organizationId: org.organizationId,
            industryId,
          },
        },
      });
      await tx.userIndustry.deleteMany({
        where: { userId, industryId },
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

  async listUsers(query: ListAdminUsersQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const sortBy = query.sortBy ?? 'createdAt';
    const sortOrder = query.sortOrder ?? 'desc';
    const search = query.search?.trim();
    const skip = (page - 1) * limit;

    const where: Prisma.UserWhereInput = {
      ...(query.role
        ? { role: { name: query.role } }
        : {}),
      ...(query.isActive !== undefined ? { isActive: query.isActive } : {}),
      ...(search
        ? {
            OR: [
              { email: { contains: search, mode: 'insensitive' } },
              { fullName: { contains: search, mode: 'insensitive' } },
              { title: { contains: search, mode: 'insensitive' } },
              { department: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const orderBy: Prisma.UserOrderByWithRelationInput =
      sortBy === 'role'
        ? { role: { name: sortOrder } }
        : { [sortBy]: sortOrder };

    const [users, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        include: { role: true },
      }),
      this.prisma.user.count({ where }),
    ]);

    return {
      items: users.map((u) => mapUserToAdminListItem(u)),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    };
  }

  async getAdminUser(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: { role: true },
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return mapUserToAdminListItem(user);
  }

  async createAdminUser(dto: CreateAdminUserDto) {
    const existing = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase() },
    });
    if (existing) {
      throw new ConflictException('Email already exists');
    }

    const role = await this.prisma.role.findUnique({
      where: { name: dto.role },
    });
    if (!role) {
      throw new BadRequestException('Role not found');
    }

    const passwordHash = await bcrypt.hash(dto.password, 12);
    const user = await this.prisma.user.create({
      data: {
        email: dto.email.toLowerCase(),
        passwordHash,
        fullName: dto.fullName.trim(),
        title: dto.title.trim(),
        department: dto.department.trim(),
        roleId: role.id,
        isActive: dto.isActive ?? true,
      },
      include: { role: true },
    });

    if (dto.role === RoleName.CORPORATE) {
      await this.orgContext.ensureOwnerOrganization(
        user.id,
        user.fullName,
        user.email,
      );
    }

    return mapUserToAdminListItem(user);
  }

  async updateAdminUser(
    id: string,
    dto: UpdateAdminUserDto,
    actorUserId: string,
  ) {
    const existing = await this.prisma.user.findUnique({
      where: { id },
      include: { role: true },
    });
    if (!existing) {
      throw new NotFoundException('User not found');
    }

    if (dto.email) {
      const email = dto.email.toLowerCase();
      if (email !== existing.email) {
        const conflict = await this.prisma.user.findUnique({
          where: { email },
        });
        if (conflict) {
          throw new ConflictException('Email already exists');
        }
      }
    }

    const nextRole = dto.role ?? existing.role.name;
    const nextIsActive =
      dto.isActive !== undefined ? dto.isActive : existing.isActive;

    if (
      existing.role.name === RoleName.ADMIN &&
      (nextRole !== RoleName.ADMIN || nextIsActive === false)
    ) {
      await this.assertNotLastActiveAdmin(id);
    }

    if (
      id === actorUserId &&
      (nextRole !== RoleName.ADMIN || nextIsActive === false)
    ) {
      throw new ForbiddenException(
        'You cannot demote or deactivate your own admin account',
      );
    }

    if (dto.password) {
      if (!dto.confirmPassword) {
        throw new BadRequestException('confirmPassword is required when setting password');
      }
    }

    let roleId = existing.roleId;
    if (dto.role && dto.role !== existing.role.name) {
      const role = await this.prisma.role.findUnique({
        where: { name: dto.role },
      });
      if (!role) {
        throw new BadRequestException('Role not found');
      }
      roleId = role.id;
    }

    const passwordHash = dto.password
      ? await bcrypt.hash(dto.password, 12)
      : undefined;

    const user = await this.prisma.user.update({
      where: { id },
      data: {
        ...(dto.email !== undefined
          ? { email: dto.email.toLowerCase() }
          : {}),
        ...(dto.fullName !== undefined
          ? { fullName: dto.fullName.trim() }
          : {}),
        ...(dto.title !== undefined ? { title: dto.title.trim() } : {}),
        ...(dto.department !== undefined
          ? { department: dto.department.trim() }
          : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
        ...(dto.role !== undefined ? { roleId } : {}),
        ...(passwordHash ? { passwordHash } : {}),
      },
      include: { role: true },
    });

    if (user.role.name === RoleName.CORPORATE) {
      await this.orgContext.ensureOwnerOrganization(
        user.id,
        user.fullName,
        user.email,
      );
    }

    return mapUserToAdminListItem(user);
  }

  async deleteAdminUser(id: string, actorUserId: string) {
    if (id === actorUserId) {
      throw new ForbiddenException('You cannot delete your own account');
    }

    const existing = await this.prisma.user.findUnique({
      where: { id },
      include: { role: true },
    });
    if (!existing) {
      throw new NotFoundException('User not found');
    }

    if (existing.role.name === RoleName.ADMIN) {
      await this.assertNotLastActiveAdmin(id);
    }

    await this.prisma.user.delete({ where: { id } });
    return { deleted: true };
  }

  private async assertNotLastActiveAdmin(excludeUserId: string) {
    const activeAdmins = await this.prisma.user.count({
      where: {
        id: { not: excludeUserId },
        isActive: true,
        role: { name: RoleName.ADMIN },
      },
    });
    if (activeAdmins === 0) {
      throw new BadRequestException('Cannot remove the last active admin');
    }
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
