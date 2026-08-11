import { apiRequest } from './client';
import {
  IndustryYearConstant,
  IndustryYearConstantPayload,
  IndustryYearConstantListParams,
  IndustryYearConstantListResponse,
} from './industry-year-constants.types';

function toQuery(params: IndustryYearConstantListParams): string {
  const q = new URLSearchParams();
  if (params.search) q.set('search', params.search);
  if (params.industryId) q.set('industryId', params.industryId);
  if (params.fiscalYearId) q.set('fiscalYearId', params.fiscalYearId);
  if (params.sortBy) q.set('sortBy', params.sortBy);
  if (params.sortOrder) q.set('sortOrder', params.sortOrder);
  if (params.page) q.set('page', String(params.page));
  if (params.limit) q.set('limit', String(params.limit));
  const s = q.toString();
  return s ? `?${s}` : '';
}

export const industryYearConstantsApi = {
  list(params: IndustryYearConstantListParams = {}) {
    return apiRequest<IndustryYearConstantListResponse>(
      `/industry-year-constants${toQuery(params)}`,
    );
  },

  getOne(id: string) {
    return apiRequest<IndustryYearConstant>(`/industry-year-constants/${id}`);
  },

  create(payload: IndustryYearConstantPayload) {
    return apiRequest<IndustryYearConstant>('/industry-year-constants', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  update(id: string, payload: Partial<IndustryYearConstantPayload>) {
    return apiRequest<IndustryYearConstant>(`/industry-year-constants/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  remove(id: string) {
    return apiRequest<{ deleted: boolean }>(`/industry-year-constants/${id}`, {
      method: 'DELETE',
    });
  },
};
