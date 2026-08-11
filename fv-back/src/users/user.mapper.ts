import { AuthenticatedUser } from '../common/types';

type UserWithRole = {
  id: string;
  email: string;
  fullName: string;
  title: string;
  department: string;
  avatarMimeType: string | null;
  avatarData: string | null;
  activeIndustryId?: string | null;
  activeIndustry?: { id: string; name: string } | null;
  industries?: { industry: { id: string; name: string } }[];
  role: { name: AuthenticatedUser['role'] };
};

export function mapUserToAuthenticated(user: UserWithRole): AuthenticatedUser {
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
    industries:
      user.industries?.map((ui) => ({
        id: ui.industry.id,
        name: ui.industry.name,
      })) ?? [],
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
    hasAvatar: Boolean(user.avatarData && user.avatarMimeType),
  };
}

export const userProfileInclude = {
  role: true,
  activeIndustry: { select: { id: true, name: true } },
  industries: {
    orderBy: { createdAt: 'asc' as const },
    include: { industry: { select: { id: true, name: true } } },
  },
};
