import {
  Injectable,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { OrgMemberRole, OrgPermission, RoleName } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';
import { ALL_ORG_PERMISSIONS, missingAnyPermissionMessage, missingPermissionMessage } from './org-permissions';

export type OrganizationContext = {
  organizationId: string;
  organizationName: string;
  membershipId: string;
  orgRole: OrgMemberRole;
  userId: string;
};

@Injectable()
export class OrganizationContextService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Resolves the user's organization. CORPORATE users without a membership
   * get an OWNER org provisioned (phase-1 safety net).
   */
  async requireForUser(userId: string): Promise<OrganizationContext> {
    const existing = await this.prisma.organizationMember.findUnique({
      where: { userId },
      include: { organization: true },
    });

    if (existing) {
      if (!existing.isActive) {
        throw new ForbiddenException('عضویت شما در سازمان غیرفعال است.');
      }
      return {
        organizationId: existing.organizationId,
        organizationName: existing.organization.name,
        membershipId: existing.id,
        orgRole: existing.role,
        userId,
      };
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { role: true },
    });
    if (!user || user.role.name !== RoleName.CORPORATE) {
      throw new ForbiddenException('برای این عملیات به عضویت سازمانی نیاز است.');
    }

    return this.ensureOwnerOrganization(userId, user.fullName, user.email);
  }

  async ensureOwnerOrganization(
    userId: string,
    fullName: string,
    email: string,
  ): Promise<OrganizationContext> {
    const existing = await this.prisma.organizationMember.findUnique({
      where: { userId },
      include: { organization: true },
    });
    if (existing) {
      return {
        organizationId: existing.organizationId,
        organizationName: existing.organization.name,
        membershipId: existing.id,
        orgRole: existing.role,
        userId,
      };
    }

    const name = `${fullName?.trim() || email || 'سازمان'} — سازمان`;

    const membership = await this.prisma.$transaction(async (tx) => {
      const org = await tx.organization.create({
        data: { name },
      });
      const created = await tx.organizationMember.create({
        data: {
          organizationId: org.id,
          userId,
          role: OrgMemberRole.OWNER,
          isActive: true,
        },
        include: { organization: true },
      });

      const userIndustries = await tx.userIndustry.findMany({
        where: { userId },
        select: { industryId: true },
      });
      if (userIndustries.length > 0) {
        await tx.organizationIndustry.createMany({
          data: userIndustries.map((ui) => ({
            organizationId: org.id,
            industryId: ui.industryId,
          })),
          skipDuplicates: true,
        });
      }

      await tx.pnlEntry.updateMany({
        where: { userId },
        data: { organizationId: org.id },
      });
      await tx.balanceSheetEntry.updateMany({
        where: { userId },
        data: { organizationId: org.id },
      });

      return created;
    });

    return {
      organizationId: membership.organizationId,
      organizationName: membership.organization.name,
      membershipId: membership.id,
      orgRole: membership.role,
      userId,
    };
  }

  /** Org-level link check (industry belongs to organization). */
  async assertOrgIndustryLinked(
    organizationId: string,
    industryId: string,
  ): Promise<void> {
    const link = await this.prisma.organizationIndustry.findUnique({
      where: {
        organizationId_industryId: { organizationId, industryId },
      },
    });
    if (!link) {
      throw new ForbiddenException('این صنعت به سازمان شما متصل نیست.');
    }
  }

  /**
   * Phase 2: OWNER can use any org industry; MEMBER only granted industries.
   */
  async assertOrgIndustryAccess(
    ctx: OrganizationContext,
    industryId: string,
  ): Promise<void> {
    await this.assertOrgIndustryLinked(ctx.organizationId, industryId);

    if (ctx.orgRole === OrgMemberRole.OWNER) {
      return;
    }

    const allowed = await this.prisma.memberIndustryAccess.findUnique({
      where: {
        memberId_industryId: {
          memberId: ctx.membershipId,
          industryId,
        },
      },
    });
    if (!allowed) {
      throw new ForbiddenException(
        'دسترسی شما به این صنعت مجاز نیست.',
      );
    }
  }

  async listAccessibleIndustryIds(
    ctx: OrganizationContext,
  ): Promise<string[] | null> {
    if (ctx.orgRole === OrgMemberRole.OWNER) {
      return null; // null = all org industries
    }
    const rows = await this.prisma.memberIndustryAccess.findMany({
      where: { memberId: ctx.membershipId },
      select: { industryId: true },
    });
    return rows.map((r) => r.industryId);
  }

  async assertActiveIndustryMatches(
    userId: string,
    industryId: string,
  ): Promise<void> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { activeIndustryId: true },
    });
    if (!user?.activeIndustryId) {
      throw new BadRequestException('صنعت فعال انتخاب نشده است.');
    }
    if (user.activeIndustryId !== industryId) {
      throw new BadRequestException('صنعت باید با صنعت فعال یکسان باشد.');
    }
  }

  async listPermissions(ctx: OrganizationContext): Promise<OrgPermission[]> {
    if (ctx.orgRole === OrgMemberRole.OWNER) {
      return [...ALL_ORG_PERMISSIONS];
    }
    const rows = await this.prisma.memberPermission.findMany({
      where: { memberId: ctx.membershipId },
      select: { permission: true },
    });
    return rows.map((r) => r.permission);
  }

  async assertPermission(
    ctx: OrganizationContext,
    permission: OrgPermission,
  ): Promise<void> {
    if (ctx.orgRole === OrgMemberRole.OWNER) {
      return;
    }
    const row = await this.prisma.memberPermission.findUnique({
      where: {
        memberId_permission: {
          memberId: ctx.membershipId,
          permission,
        },
      },
    });
    if (!row) {
      throw new ForbiddenException(missingPermissionMessage(permission));
    }
  }

  async assertAnyPermission(
    ctx: OrganizationContext,
    permissions: OrgPermission[],
  ): Promise<void> {
    if (ctx.orgRole === OrgMemberRole.OWNER) {
      return;
    }
    const count = await this.prisma.memberPermission.count({
      where: {
        memberId: ctx.membershipId,
        permission: { in: permissions },
      },
    });
    if (count === 0) {
      throw new ForbiddenException(missingAnyPermissionMessage(permissions));
    }
  }
}
