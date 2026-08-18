import { apiRequest } from './client';
import {
  AdminUser,
  AdminUserListParams,
  AdminUserListResponse,
  CreateAdminUserPayload,
  UpdateAdminUserPayload,
} from './admin-users.types';

function toQuery(params: AdminUserListParams): string {
  const q = new URLSearchParams();
  if (params.search) q.set('search', params.search);
  if (params.role) q.set('role', params.role);
  if (params.isActive !== undefined) q.set('isActive', String(params.isActive));
  if (params.sortBy) q.set('sortBy', params.sortBy);
  if (params.sortOrder) q.set('sortOrder', params.sortOrder);
  if (params.page) q.set('page', String(params.page));
  if (params.limit) q.set('limit', String(params.limit));
  const s = q.toString();
  return s ? `?${s}` : '';
}

export const adminUsersApi = {
  list(params: AdminUserListParams = {}) {
    return apiRequest<AdminUserListResponse>(`/users${toQuery(params)}`);
  },

  getOne(id: string) {
    return apiRequest<AdminUser>(`/users/${id}`);
  },

  create(payload: CreateAdminUserPayload) {
    return apiRequest<AdminUser>('/users', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  update(id: string, payload: UpdateAdminUserPayload) {
    return apiRequest<AdminUser>(`/users/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  remove(id: string) {
    return apiRequest<{ deleted: boolean }>(`/users/${id}`, {
      method: 'DELETE',
    });
  },
};
