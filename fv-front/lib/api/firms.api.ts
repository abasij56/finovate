import { apiRequest } from './client';
import {
  Firm,
  FirmPayload,
  FirmListParams,
  FirmListResponse,
} from './firms.types';

function toQuery(params: FirmListParams): string {
  const q = new URLSearchParams();
  if (params.search) q.set('search', params.search);
  if (params.industryId) q.set('industryId', params.industryId);
  if (params.sortBy) q.set('sortBy', params.sortBy);
  if (params.sortOrder) q.set('sortOrder', params.sortOrder);
  if (params.page) q.set('page', String(params.page));
  if (params.limit) q.set('limit', String(params.limit));
  const s = q.toString();
  return s ? `?${s}` : '';
}

export const firmsApi = {
  list(params: FirmListParams = {}) {
    return apiRequest<FirmListResponse>(`/firms${toQuery(params)}`);
  },

  getOne(id: string) {
    return apiRequest<Firm>(`/firms/${id}`);
  },

  create(payload: FirmPayload) {
    return apiRequest<Firm>('/firms', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  update(id: string, payload: Partial<FirmPayload>) {
    return apiRequest<Firm>(`/firms/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  remove(id: string) {
    return apiRequest<{ deleted: boolean }>(`/firms/${id}`, {
      method: 'DELETE',
    });
  },
};
