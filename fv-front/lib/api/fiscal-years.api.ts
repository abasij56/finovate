import { apiRequest } from './client';
import {
  FiscalYear,
  FiscalYearPayload,
  FiscalYearListParams,
  FiscalYearListResponse,
} from './fiscal-years.types';

function toQuery(params: FiscalYearListParams): string {
  const q = new URLSearchParams();
  if (params.search) q.set('search', params.search);
  if (params.sortBy) q.set('sortBy', params.sortBy);
  if (params.sortOrder) q.set('sortOrder', params.sortOrder);
  if (params.page) q.set('page', String(params.page));
  if (params.limit) q.set('limit', String(params.limit));
  const s = q.toString();
  return s ? `?${s}` : '';
}

export const fiscalYearsApi = {
  list(params: FiscalYearListParams = {}) {
    return apiRequest<FiscalYearListResponse>(`/fiscal-years${toQuery(params)}`);
  },

  getOne(id: string) {
    return apiRequest<FiscalYear>(`/fiscal-years/${id}`);
  },

  create(payload: FiscalYearPayload) {
    return apiRequest<FiscalYear>('/fiscal-years', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  update(id: string, payload: Partial<FiscalYearPayload>) {
    return apiRequest<FiscalYear>(`/fiscal-years/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  remove(id: string) {
    return apiRequest<{ deleted: boolean }>(`/fiscal-years/${id}`, {
      method: 'DELETE',
    });
  },
};
