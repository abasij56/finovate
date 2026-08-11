import { apiRequest } from './client';
import {
  Industry,
  IndustryPayload,
  IndustryListParams,
  IndustryListResponse,
} from './industries.types';

function toQuery(params: IndustryListParams): string {
  const q = new URLSearchParams();
  if (params.search) q.set('search', params.search);
  if (params.sortBy) q.set('sortBy', params.sortBy);
  if (params.sortOrder) q.set('sortOrder', params.sortOrder);
  if (params.page) q.set('page', String(params.page));
  if (params.limit) q.set('limit', String(params.limit));
  const s = q.toString();
  return s ? `?${s}` : '';
}

export const industriesApi = {
  list(params: IndustryListParams = {}) {
    return apiRequest<IndustryListResponse>(`/industries${toQuery(params)}`);
  },

  getOne(id: string) {
    return apiRequest<Industry>(`/industries/${id}`);
  },

  create(payload: IndustryPayload) {
    return apiRequest<Industry>('/industries', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  update(id: string, payload: Partial<IndustryPayload>) {
    return apiRequest<Industry>(`/industries/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  remove(id: string) {
    return apiRequest<{ deleted: boolean }>(`/industries/${id}`, {
      method: 'DELETE',
    });
  },
};
