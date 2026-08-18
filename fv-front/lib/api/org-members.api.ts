import { apiRequest } from './client';
import {
  CreateOrgMemberPayload,
  OrgMember,
  OrgMembersListResponse,
  UpdateOrgMemberPayload,
} from './org-members.types';

export const orgMembersApi = {
  list() {
    return apiRequest<OrgMembersListResponse>('/organization/members');
  },

  create(payload: CreateOrgMemberPayload) {
    return apiRequest<OrgMember>('/organization/members', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  update(id: string, payload: UpdateOrgMemberPayload) {
    return apiRequest<OrgMember>(`/organization/members/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  remove(id: string) {
    return apiRequest<{ deleted: boolean }>(`/organization/members/${id}`, {
      method: 'DELETE',
    });
  },
};
