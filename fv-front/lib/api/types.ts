export type UserRole = 'CORPORATE' | 'INDIVIDUAL' | 'ADMIN';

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

export interface AiChatResponse {
  content: string;
  model: string;
  provider: string;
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
