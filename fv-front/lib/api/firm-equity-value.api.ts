import { apiRequest } from './client';
import {
  FirmEquityValue,
  FirmEquityValuePayload,
  FirmEquityValueListParams,
  FirmEquityValueListResponse,
} from './firm-equity-value.types';

function toQuery(params: FirmEquityValueListParams): string {
  const q = new URLSearchParams();
  if (params.search) q.set('search', params.search);
  if (params.firmId) q.set('firmId', params.firmId);
  if (params.fiscalYearId) q.set('fiscalYearId', params.fiscalYearId);
  if (params.sortBy) q.set('sortBy', params.sortBy);
  if (params.sortOrder) q.set('sortOrder', params.sortOrder);
  if (params.page) q.set('page', String(params.page));
  if (params.limit) q.set('limit', String(params.limit));
  const s = q.toString();
  return s ? `?${s}` : '';
}

export const firmEquityValueApi = {
  list(params: FirmEquityValueListParams = {}) {
    return apiRequest<FirmEquityValueListResponse>(
      `/firm-equity-value${toQuery(params)}`,
    );
  },

  getOne(id: string) {
    return apiRequest<FirmEquityValue>(`/firm-equity-value/${id}`);
  },

  create(payload: FirmEquityValuePayload) {
    return apiRequest<FirmEquityValue>('/firm-equity-value', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  update(id: string, payload: Partial<FirmEquityValuePayload>) {
    return apiRequest<FirmEquityValue>(`/firm-equity-value/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  remove(id: string) {
    return apiRequest<{ deleted: boolean }>(`/firm-equity-value/${id}`, {
      method: 'DELETE',
    });
  },
};
