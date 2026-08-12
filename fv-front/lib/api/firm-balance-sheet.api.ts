import { apiRequest } from './client';
import {
  FirmBalanceSheetEntry,
  FirmBalanceSheetPayload,
  FirmBalanceSheetListParams,
  FirmBalanceSheetListResponse,
  FirmBalanceSheetFilterOptions,
} from './firm-balance-sheet.types';

function toQuery(params: FirmBalanceSheetListParams): string {
  const q = new URLSearchParams();
  if (params.search) q.set('search', params.search);
  if (params.firmId) q.set('firmId', params.firmId);
  if (params.fiscalYearId) q.set('fiscalYearId', params.fiscalYearId);
  if (params.layer1) q.set('layer1', params.layer1);
  if (params.layer2) q.set('layer2', params.layer2);
  if (params.layer3) q.set('layer3', params.layer3);
  if (params.sortBy) q.set('sortBy', params.sortBy);
  if (params.sortOrder) q.set('sortOrder', params.sortOrder);
  if (params.page) q.set('page', String(params.page));
  if (params.limit) q.set('limit', String(params.limit));
  const s = q.toString();
  return s ? `?${s}` : '';
}

export const firmBalanceSheetApi = {
  list(params: FirmBalanceSheetListParams = {}) {
    return apiRequest<FirmBalanceSheetListResponse>(
      `/firm-balance-sheet${toQuery(params)}`,
    );
  },

  filterOptions() {
    return apiRequest<FirmBalanceSheetFilterOptions>(
      '/firm-balance-sheet/filter-options',
    );
  },

  getOne(id: string) {
    return apiRequest<FirmBalanceSheetEntry>(`/firm-balance-sheet/${id}`);
  },

  create(payload: FirmBalanceSheetPayload) {
    return apiRequest<FirmBalanceSheetEntry>('/firm-balance-sheet', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  update(id: string, payload: Partial<FirmBalanceSheetPayload>) {
    return apiRequest<FirmBalanceSheetEntry>(`/firm-balance-sheet/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  remove(id: string) {
    return apiRequest<{ deleted: boolean }>(`/firm-balance-sheet/${id}`, {
      method: 'DELETE',
    });
  },
};
