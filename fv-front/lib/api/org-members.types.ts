export type OrgMemberRole = 'OWNER' | 'MEMBER';

export type OrgPermission =
  | 'DATA_ENTRY'
  | 'DASHBOARD_VIEW'
  | 'ANALYSIS_VIEW'
  | 'AI_USE'
  | 'MEMBERS_MANAGE';

export const ASSIGNABLE_ORG_PERMISSIONS: OrgPermission[] = [
  'DATA_ENTRY',
  'DASHBOARD_VIEW',
  'ANALYSIS_VIEW',
  'AI_USE',
];

export const ORG_PERMISSION_LABELS: Record<OrgPermission, string> = {
  DATA_ENTRY: 'ورود اطلاعات',
  DASHBOARD_VIEW: 'مشاهده داشبوردها',
  ANALYSIS_VIEW: 'تحلیل و گزارش',
  AI_USE: 'تحلیل استراتژیک AI',
  MEMBERS_MANAGE: 'مدیریت اعضا',
};

export interface OrgMemberIndustry {
  id: string;
  name: string;
  indCode: string | null;
}

export interface OrgMember {
  id: string;
  role: OrgMemberRole;
  isActive: boolean;
  createdAt: string;
  user: {
    id: string;
    email: string;
    fullName: string;
    title: string;
    department: string;
  };
  industries: OrgMemberIndustry[];
  permissions: OrgPermission[];
}

export interface OrgMembersListResponse {
  organizationId: string;
  organizationName: string;
  assignablePermissions: OrgPermission[];
  items: OrgMember[];
}

export interface CreateOrgMemberPayload {
  email: string;
  password: string;
  confirmPassword: string;
  fullName: string;
  title: string;
  department: string;
  industryIds: string[];
  permissions: OrgPermission[];
  isActive?: boolean;
}

export interface UpdateOrgMemberPayload {
  fullName?: string;
  title?: string;
  department?: string;
  industryIds?: string[];
  permissions?: OrgPermission[];
  isActive?: boolean;
  password?: string;
  confirmPassword?: string;
}
