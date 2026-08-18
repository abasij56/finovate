import { AuthenticatedUser } from '../common/types';
import { ALL_ORG_PERMISSIONS } from '../organizations/org-permissions';

type UserWithRole = {
  id: string;
  email: string;
  fullName: string;
  title: string;
  department: string;
  isActive?: boolean;
  createdAt?: Date;
  avatarMimeType: string | null;
  avatarData: string | null;
  activeIndustryId?: string | null;
  activeIndustry?: { id: string; name: string } | null;
  industries?: { industry: { id: string; name: string } }[];
  organizationMemberships?: {
    role: 'OWNER' | 'MEMBER';
    industryAccess?: { industry: { id: string; name: string } }[];
    permissions?: { permission: AuthenticatedUser['permissions'][number] }[];
    organization: {
      id: string;
      name: string;
      industries: { industry: { id: string; name: string } }[];
    };
  }[];
  role: { name: AuthenticatedUser['role'] };
};

export function mapUserToAuthenticated(user: UserWithRole): AuthenticatedUser {
  const membership = user.organizationMemberships?.[0] ?? null;
  const orgIndustries =
    membership?.organization.industries.map((oi) => ({
      id: oi.industry.id,
      name: oi.industry.name,
    })) ?? [];
  const memberScoped =
    membership?.role === 'MEMBER'
      ? (membership.industryAccess ?? []).map((a) => ({
          id: a.industry.id,
          name: a.industry.name,
        }))
      : null;
  const legacyIndustries =
    user.industries?.map((ui) => ({
      id: ui.industry.id,
      name: ui.industry.name,
    })) ?? [];

  const industries =
    memberScoped ??
    (orgIndustries.length > 0 ? orgIndustries : legacyIndustries);

  const permissions: AuthenticatedUser['permissions'] =
    membership?.role === 'OWNER'
      ? [...ALL_ORG_PERMISSIONS]
      : membership?.role === 'MEMBER'
        ? (membership.permissions ?? []).map((p) => p.permission)
        : [];

  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    title: user.title,
    department: user.department,
    role: user.role.name,
    hasAvatar: Boolean(user.avatarData && user.avatarMimeType),
    activeIndustryId: user.activeIndustryId ?? null,
    activeIndustryName: user.activeIndustry?.name ?? null,
    industries,
    organizationId: membership?.organization.id ?? null,
    organizationName: membership?.organization.name ?? null,
    orgRole: membership?.role ?? null,
    permissions,
  };
}

export function mapUserToAdminListItem(user: UserWithRole) {
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    title: user.title,
    department: user.department,
    role: user.role.name,
    isActive: user.isActive ?? true,
    hasAvatar: Boolean(user.avatarData && user.avatarMimeType),
    createdAt: user.createdAt?.toISOString() ?? null,
  };
}

export const userProfileInclude = {
  role: true,
  activeIndustry: { select: { id: true, name: true } },
  industries: {
    orderBy: { createdAt: 'asc' as const },
    include: { industry: { select: { id: true, name: true } } },
  },
  organizationMemberships: {
    where: { isActive: true },
    take: 1,
    include: {
      industryAccess: {
        orderBy: { createdAt: 'asc' as const },
        include: { industry: { select: { id: true, name: true } } },
      },
      permissions: {
        select: { permission: true },
      },
      organization: {
        include: {
          industries: {
            orderBy: { createdAt: 'asc' as const },
            include: { industry: { select: { id: true, name: true } } },
          },
        },
      },
    },
  },
};
