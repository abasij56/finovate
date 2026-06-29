import { apiRequest } from './client';
import {
  AuthUser,
  UpdateUserPayload,
  ChangePasswordPayload,
} from './types';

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
};
