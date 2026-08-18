import { UserRole } from './types';

export interface AdminUser {
  id: string;
  email: string;
  fullName: string;
  title: string;
  department: string;
  role: UserRole;
  isActive: boolean;
  hasAvatar: boolean;
  createdAt: string | null;
}

export interface AdminUserListParams {
  search?: string;
  role?: UserRole;
  isActive?: boolean;
  sortBy?: 'fullName' | 'email' | 'createdAt' | 'role';
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

export interface AdminUserListResponse {
  items: AdminUser[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface CreateAdminUserPayload {
  email: string;
  password: string;
  confirmPassword: string;
  fullName: string;
  title: string;
  department: string;
  role: UserRole;
  isActive?: boolean;
}

export interface UpdateAdminUserPayload {
  email?: string;
  fullName?: string;
  title?: string;
  department?: string;
  role?: UserRole;
  isActive?: boolean;
  password?: string;
  confirmPassword?: string;
}
