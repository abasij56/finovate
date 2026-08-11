import { RoleName } from '@prisma/client';

export { RoleName };

export const ACCESS_TOKEN_COOKIE = 'finovate_access_token';
export const REFRESH_TOKEN_COOKIE = 'finovate_refresh_token';

export interface JwtPayload {
  sub: string;
  email: string;
  role: RoleName;
}

export interface AuthenticatedUser {
  id: string;
  email: string;
  fullName: string;
  title: string;
  department: string;
  role: RoleName;
  hasAvatar: boolean;
  activeIndustryId: string | null;
  activeIndustryName: string | null;
  industries: { id: string; name: string }[];
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message: string | null;
}
