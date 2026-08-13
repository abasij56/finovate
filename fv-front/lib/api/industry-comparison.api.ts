import { apiRequest } from './client';
import {
  IndustryComparisonGeResult,
  IndustryComparisonRadarParams,
  IndustryComparisonRadarResult,
} from './industry-comparison.types';

function toQuery(params: IndustryComparisonRadarParams): string {
  const q = new URLSearchParams();
  q.set('year', String(params.year));
  if (params.aggregation) {
    q.set('aggregation', params.aggregation);
  }
  return `?${q.toString()}`;
}

export const industryComparisonApi = {
  availableYears() {
    return apiRequest<number[]>('/industry-comparison/available-years');
  },

  radar(params: IndustryComparisonRadarParams) {
    return apiRequest<IndustryComparisonRadarResult>(
      `/industry-comparison/radar${toQuery(params)}`,
    );
  },

  geMatrix(params: IndustryComparisonRadarParams) {
    return apiRequest<IndustryComparisonGeResult>(
      `/industry-comparison/ge-matrix${toQuery(params)}`,
    );
  },
};
