import { apiRequest } from './client';
import {
  BalanceSheetEntry,
  BalanceSheetListParams,
  BalanceSheetListResponse,
  BalanceSheetPayload,
} from './balance-sheet.types';

function toQuery(params: BalanceSheetListParams): string {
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

export const balanceSheetApi = {
  list(params: BalanceSheetListParams = {}) {
    return apiRequest<BalanceSheetListResponse>(
      `/balance-sheet${toQuery(params)}`,
    );
  },

  getOne(id: string) {
    return apiRequest<BalanceSheetEntry>(`/balance-sheet/${id}`);
  },

  create(payload: BalanceSheetPayload) {
    return apiRequest<BalanceSheetEntry>('/balance-sheet', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  update(id: string, payload: Partial<BalanceSheetPayload>) {
    return apiRequest<BalanceSheetEntry>(`/balance-sheet/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  remove(id: string) {
    return apiRequest<{ deleted: boolean }>(`/balance-sheet/${id}`, {
      method: 'DELETE',
    });
  },
};
