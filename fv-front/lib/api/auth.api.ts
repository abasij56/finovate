import { apiRequest } from './client';
import { AuthUser, LoginPayload } from './types';

export const authApi = {
  login(payload: LoginPayload) {
    return apiRequest<{ user: AuthUser }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  logout() {
    return apiRequest<{ loggedOut: boolean }>('/auth/logout', {
      method: 'POST',
    });
  },

  me() {
    return apiRequest<AuthUser>('/auth/me');
  },

  refresh() {
    return apiRequest<{ user: AuthUser }>('/auth/refresh', {
      method: 'POST',
    });
  },
};
