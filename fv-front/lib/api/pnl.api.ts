import { apiRequest } from './client';
import {
  PnlEntry,
  PnlEntryPayload,
  PnlListParams,
  PnlListResponse,
} from './pnl.types';

function toQuery(params: PnlListParams): string {
  const q = new URLSearchParams();
  if (params.industryId) q.set('industryId', params.industryId);
  if (params.year !== undefined) q.set('year', String(params.year));
  if (params.sortBy) q.set('sortBy', params.sortBy);
  if (params.sortOrder) q.set('sortOrder', params.sortOrder);
  if (params.page) q.set('page', String(params.page));
  if (params.limit) q.set('limit', String(params.limit));
  const s = q.toString();
  return s ? `?${s}` : '';
}

export const pnlApi = {
  list(params: PnlListParams = {}) {
    return apiRequest<PnlListResponse>(`/pnl${toQuery(params)}`);
  },

  getOne(id: string) {
    return apiRequest<PnlEntry>(`/pnl/${id}`);
  },

  create(payload: PnlEntryPayload) {
    return apiRequest<PnlEntry>('/pnl', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  update(id: string, payload: Partial<PnlEntryPayload>) {
    return apiRequest<PnlEntry>(`/pnl/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  remove(id: string) {
    return apiRequest<{ deleted: boolean }>(`/pnl/${id}`, {
      method: 'DELETE',
    });
  },
};
