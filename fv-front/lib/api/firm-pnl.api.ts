import { apiRequest } from './client';
import {
  FirmPnlEntry,
  FirmPnlPayload,
  FirmPnlListParams,
  FirmPnlListResponse,
  FirmPnlFilterOptions,
} from './firm-pnl.types';

function toQuery(params: FirmPnlListParams): string {
  const q = new URLSearchParams();
  if (params.search) q.set('search', params.search);
  if (params.firmId) q.set('firmId', params.firmId);
  if (params.fiscalYearId) q.set('fiscalYearId', params.fiscalYearId);
  if (params.layer1) q.set('layer1', params.layer1);
  if (params.layer2) q.set('layer2', params.layer2);
  if (params.sortBy) q.set('sortBy', params.sortBy);
  if (params.sortOrder) q.set('sortOrder', params.sortOrder);
  if (params.page) q.set('page', String(params.page));
  if (params.limit) q.set('limit', String(params.limit));
  const s = q.toString();
  return s ? `?${s}` : '';
}

export const firmPnlApi = {
  list(params: FirmPnlListParams = {}) {
    return apiRequest<FirmPnlListResponse>(`/firm-pnl${toQuery(params)}`);
  },

  filterOptions() {
    return apiRequest<FirmPnlFilterOptions>('/firm-pnl/filter-options');
  },

  getOne(id: string) {
    return apiRequest<FirmPnlEntry>(`/firm-pnl/${id}`);
  },

  create(payload: FirmPnlPayload) {
    return apiRequest<FirmPnlEntry>('/firm-pnl', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  update(id: string, payload: Partial<FirmPnlPayload>) {
    return apiRequest<FirmPnlEntry>(`/firm-pnl/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  remove(id: string) {
    return apiRequest<{ deleted: boolean }>(`/firm-pnl/${id}`, {
      method: 'DELETE',
    });
  },
};
