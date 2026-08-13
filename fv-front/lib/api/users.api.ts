import { apiRequest, apiUploadForm } from './client';
import {
  AuthUser,
  UpdateUserPayload,
  ChangePasswordPayload,
  MyIndustriesResponse,
} from './types';

export const MAX_AVATAR_SIZE_BYTES = 50 * 1024;

export const usersApi = {
  getMe() {
    return apiRequest<AuthUser>('/users/me');
  },

  updateMe(payload: UpdateUserPayload) {
    return apiRequest<AuthUser>('/users/me', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  changePassword(payload: ChangePasswordPayload) {
    return apiRequest<{ updated: boolean }>('/users/me/password', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  uploadAvatar(file: File) {
    const formData = new FormData();
    formData.append('avatar', file);
    return apiUploadForm<AuthUser>('/users/me/avatar', formData);
  },

  deleteAvatar() {
    return apiRequest<AuthUser>('/users/me/avatar', { method: 'DELETE' });
  },

  setActiveIndustry(industryId: string) {
    return apiRequest<AuthUser>('/users/me/active-industry', {
      method: 'PATCH',
      body: JSON.stringify({ industryId }),
    });
  },

  listMyIndustries() {
    return apiRequest<MyIndustriesResponse>('/users/me/industries');
  },

  addMyIndustry(industryId: string) {
    return apiRequest<MyIndustriesResponse>('/users/me/industries', {
      method: 'POST',
      body: JSON.stringify({ industryId }),
    });
  },

  removeMyIndustry(industryId: string) {
    return apiRequest<{ deleted: boolean }>(
      `/users/me/industries/${industryId}`,
      { method: 'DELETE' },
    );
  },
};
