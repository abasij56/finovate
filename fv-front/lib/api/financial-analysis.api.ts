import { apiRequest } from './client';
import {
  FinancialAnalysisParams,
  FinancialAnalysisResult,
} from './financial-analysis.types';

function toQuery(params: FinancialAnalysisParams): string {
  const q = new URLSearchParams();
  q.set('selectedYears', params.selectedYears.join(','));
  q.set('referenceYear', String(params.referenceYear));
  return `?${q.toString()}`;
}

export const financialAnalysisApi = {
  availableYears() {
    return apiRequest<number[]>('/financial-analysis/available-years');
  },

  calculate(params: FinancialAnalysisParams) {
    return apiRequest<FinancialAnalysisResult>(
      `/financial-analysis${toQuery(params)}`,
    );
  },
};
