export type UserRole = 'CORPORATE' | 'INDIVIDUAL' | 'ADMIN';

export type OrgPermission =
  | 'DATA_ENTRY'
  | 'DASHBOARD_VIEW'
  | 'ANALYSIS_VIEW'
  | 'AI_USE'
  | 'MEMBERS_MANAGE';

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message: string | null;
}

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  title: string;
  department: string;
  role: UserRole;
  hasAvatar: boolean;
  activeIndustryId: string | null;
  activeIndustryName: string | null;
  industries: { id: string; name: string }[];
  organizationId: string | null;
  organizationName: string | null;
  orgRole: 'OWNER' | 'MEMBER' | null;
  permissions: OrgPermission[];
}

export interface LoginPayload {
  email: string;
  password: string;
  accountType?: 'CORPORATE' | 'INDIVIDUAL';
}

export interface UpdateUserPayload {
  fullName?: string;
  title?: string;
  department?: string;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export interface MyIndustryItem {
  id: string;
  name: string;
  indCode: string | null;
  isActive: boolean;
  hasRecords: boolean;
  pnlCount: number;
  balanceSheetCount: number;
  linkedAt: string;
}

export interface MyIndustriesResponse {
  items: MyIndustryItem[];
}

export interface AiChatResponse {
  content: string;
  model: string;
  provider: string;
  decision?: {
    provider: string;
    reason: string;
  };
}

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}
