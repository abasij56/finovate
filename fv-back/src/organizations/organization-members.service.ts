import {
  Injectable,
  ForbiddenException,
  BadRequestException,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { OrgMemberRole, OrgPermission, RoleName } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';
import { OrganizationContextService } from './organization-context.service';
import {
  CreateOrgMemberDto,
  UpdateOrgMemberDto,
} from './dto/org-member.dto';
import {
  ALL_ORG_PERMISSIONS,
  ASSIGNABLE_ORG_PERMISSIONS,
} from './org-permissions';

const memberInclude = {
  user: {
    select: {
      id: true,
      email: true,
      fullName: true,
      title: true,
      department: true,
      isActive: true,
    },
  },
  industryAccess: {
    include: {
      industry: { select: { id: true, name: true, indCode: true } },
    },
    orderBy: { createdAt: 'asc' as const },
  },
  permissions: {
    select: { permission: true },
  },
};

@Injectable()
export class OrganizationMembersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly orgContext: OrganizationContextService,
  ) {}

  async list(actorUserId: string) {
    const org = await this.requireOwner(actorUserId);
    const members = await this.prisma.organizationMember.findMany({
      where: { organizationId: org.organizationId },
      orderBy: [{ role: 'asc' }, { createdAt: 'asc' }],
      include: memberInclude,
    });

    return {
      organizationId: org.organizationId,
      organizationName: org.organizationName,
      assignablePermissions: ASSIGNABLE_ORG_PERMISSIONS,
      items: members.map((m) => this.toDto(m)),
    };
  }

  async create(actorUserId: string, dto: CreateOrgMemberDto) {
    const org = await this.requireOwner(actorUserId);
    await this.assertIndustriesBelongToOrg(org.organizationId, dto.industryIds);
    const permissions = this.sanitizeAssignablePermissions(dto.permissions);

    const email = dto.email.toLowerCase();
    const existingUser = await this.prisma.user.findUnique({
      where: { email },
    });
    if (existingUser) {
      throw new ConflictException('این ایمیل قبلاً ثبت شده است.');
    }

    const corporateRole = await this.prisma.role.findUnique({
      where: { name: RoleName.CORPORATE },
    });
    if (!corporateRole) {
      throw new BadRequestException('نقش سازمانی در سامانه تعریف نشده است.');
    }

    const passwordHash = await bcrypt.hash(dto.password, 12);
    const primaryIndustryId = dto.industryIds[0];

    const member = await this.prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email,
          passwordHash,
          fullName: dto.fullName.trim(),
          title: dto.title.trim(),
          department: dto.department.trim(),
          roleId: corporateRole.id,
          isActive: dto.isActive ?? true,
          activeIndustryId: primaryIndustryId,
        },
      });

      const created = await tx.organizationMember.create({
        data: {
          organizationId: org.organizationId,
          userId: user.id,
          role: OrgMemberRole.MEMBER,
          isActive: dto.isActive ?? true,
        },
      });

      await tx.memberIndustryAccess.createMany({
        data: dto.industryIds.map((industryId) => ({
          memberId: created.id,
          industryId,
        })),
      });

      await tx.memberPermission.createMany({
        data: permissions.map((permission) => ({
          memberId: created.id,
          permission,
        })),
      });

      await tx.userIndustry.createMany({
        data: dto.industryIds.map((industryId) => ({
          userId: user.id,
          industryId,
        })),
        skipDuplicates: true,
      });

      return tx.organizationMember.findUniqueOrThrow({
        where: { id: created.id },
        include: memberInclude,
      });
    });

    return this.toDto(member);
  }

  async update(actorUserId: string, memberId: string, dto: UpdateOrgMemberDto) {
    const org = await this.requireOwner(actorUserId);
    const member = await this.prisma.organizationMember.findFirst({
      where: { id: memberId, organizationId: org.organizationId },
      include: { user: true },
    });
    if (!member) {
      throw new NotFoundException('عضو مورد نظر یافت نشد.');
    }
    if (member.role === OrgMemberRole.OWNER) {
      throw new BadRequestException(
        'مالک سازمان از این بخش قابل ویرایش نیست.',
      );
    }

    if (dto.industryIds) {
      await this.assertIndustriesBelongToOrg(
        org.organizationId,
        dto.industryIds,
      );
    }
    const permissions = dto.permissions
      ? this.sanitizeAssignablePermissions(dto.permissions)
      : null;

    if (dto.password && !dto.confirmPassword) {
      throw new BadRequestException(
        'برای تغییر رمز عبور، تکرار رمز نیز الزامی است.',
      );
    }

    const passwordHash = dto.password
      ? await bcrypt.hash(dto.password, 12)
      : undefined;

    const updated = await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: member.userId },
        data: {
          ...(dto.fullName !== undefined
            ? { fullName: dto.fullName.trim() }
            : {}),
          ...(dto.title !== undefined ? { title: dto.title.trim() } : {}),
          ...(dto.department !== undefined
            ? { department: dto.department.trim() }
            : {}),
          ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
          ...(passwordHash ? { passwordHash } : {}),
        },
      });

      await tx.organizationMember.update({
        where: { id: member.id },
        data: {
          ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
        },
      });

      if (dto.industryIds) {
        await tx.memberIndustryAccess.deleteMany({
          where: { memberId: member.id },
        });
        await tx.memberIndustryAccess.createMany({
          data: dto.industryIds.map((industryId) => ({
            memberId: member.id,
            industryId,
          })),
        });

        await tx.userIndustry.deleteMany({ where: { userId: member.userId } });
        await tx.userIndustry.createMany({
          data: dto.industryIds.map((industryId) => ({
            userId: member.userId,
            industryId,
          })),
        });

        const user = await tx.user.findUnique({
          where: { id: member.userId },
          select: { activeIndustryId: true },
        });
        if (
          !user?.activeIndustryId ||
          !dto.industryIds.includes(user.activeIndustryId)
        ) {
          await tx.user.update({
            where: { id: member.userId },
            data: { activeIndustryId: dto.industryIds[0] },
          });
        }
      }

      if (permissions) {
        await tx.memberPermission.deleteMany({
          where: { memberId: member.id },
        });
        await tx.memberPermission.createMany({
          data: permissions.map((permission) => ({
            memberId: member.id,
            permission,
          })),
        });
      }

      return tx.organizationMember.findUniqueOrThrow({
        where: { id: member.id },
        include: memberInclude,
      });
    });

    return this.toDto(updated);
  }

  async remove(actorUserId: string, memberId: string) {
    const org = await this.requireOwner(actorUserId);
    const member = await this.prisma.organizationMember.findFirst({
      where: { id: memberId, organizationId: org.organizationId },
    });
    if (!member) {
      throw new NotFoundException('عضو مورد نظر یافت نشد.');
    }
    if (member.role === OrgMemberRole.OWNER) {
      throw new BadRequestException('مالک سازمان قابل حذف نیست.');
    }
    if (member.userId === actorUserId) {
      throw new ForbiddenException('نمی‌توانید عضویت خود را حذف کنید.');
    }

    await this.prisma.user.delete({ where: { id: member.userId } });
    return { deleted: true };
  }

  private sanitizeAssignablePermissions(
    permissions: OrgPermission[],
  ): OrgPermission[] {
    const allowed = new Set(ASSIGNABLE_ORG_PERMISSIONS);
    const unique = [...new Set(permissions)].filter((p) => allowed.has(p));
    if (unique.length === 0) {
      throw new BadRequestException('حداقل یک دسترسی معتبر باید انتخاب شود.');
    }
    return unique;
  }

  private async requireOwner(actorUserId: string) {
    const org = await this.orgContext.requireForUser(actorUserId);
    if (org.orgRole !== OrgMemberRole.OWNER) {
      throw new ForbiddenException(
        'فقط مالک سازمان می‌تواند اعضا را مدیریت کند.',
      );
    }
    return org;
  }

  private async assertIndustriesBelongToOrg(
    organizationId: string,
    industryIds: string[],
  ) {
    const uniqueIds = [...new Set(industryIds)];
    const count = await this.prisma.organizationIndustry.count({
      where: {
        organizationId,
        industryId: { in: uniqueIds },
      },
    });
    if (count !== uniqueIds.length) {
      throw new BadRequestException(
        'یک یا چند صنعت انتخاب‌شده به سازمان وصل نیست.',
      );
    }
  }

  private toDto(member: {
    id: string;
    role: OrgMemberRole;
    isActive: boolean;
    createdAt: Date;
    user: {
      id: string;
      email: string;
      fullName: string;
      title: string;
      department: string;
      isActive: boolean;
    };
    industryAccess: {
      industry: { id: string; name: string; indCode: string | null };
    }[];
    permissions: { permission: OrgPermission }[];
  }) {
    return {
      id: member.id,
      role: member.role,
      isActive: member.isActive && member.user.isActive,
      createdAt: member.createdAt.toISOString(),
      user: {
        id: member.user.id,
        email: member.user.email,
        fullName: member.user.fullName,
        title: member.user.title,
        department: member.user.department,
      },
      industries: member.industryAccess.map((a) => ({
        id: a.industry.id,
        name: a.industry.name,
        indCode: a.industry.indCode,
      })),
      permissions:
        member.role === OrgMemberRole.OWNER
          ? [...ALL_ORG_PERMISSIONS]
          : member.permissions.map((p) => p.permission),
    };
  }
}
