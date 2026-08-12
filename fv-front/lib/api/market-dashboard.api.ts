import { apiRequest } from './client';
import {
  CashCycleTrendParams,
  CashCycleTrendResponse,
  IndustryGlanceParams,
  IndustryGlanceResponse,
  OpsProductivityParams,
  OpsProductivityResponse,
  OpsProductivityTrendParams,
  OpsProductivityTrendResponse,
  SalesProfitabilityParams,
  SalesProfitabilityResponse,
} from './market-dashboard.types';

function appendIds(
  q: URLSearchParams,
  key: string,
  ids: string[] | undefined,
) {
  if (!ids?.length) return;
  for (const id of ids) q.append(key, id);
}

function toQuery(params: {
  fiscalYearIds?: string[];
  industryIds?: string[];
  firmIds?: string[];
}): string {
  const q = new URLSearchParams();
  appendIds(q, 'fiscalYearIds', params.fiscalYearIds);
  appendIds(q, 'industryIds', params.industryIds);
  appendIds(q, 'firmIds', params.firmIds);
  const s = q.toString();
  return s ? `?${s}` : '';
}

export const marketDashboardApi = {
  industryGlance(params: IndustryGlanceParams) {
    return apiRequest<IndustryGlanceResponse>(
      `/market-dashboard/industry-glance${toQuery(params)}`,
    );
  },

  salesProfitability(params: SalesProfitabilityParams) {
    return apiRequest<SalesProfitabilityResponse>(
      `/market-dashboard/sales-profitability${toQuery(params)}`,
    );
  },

  opsProductivity(params: OpsProductivityParams) {
    return apiRequest<OpsProductivityResponse>(
      `/market-dashboard/ops-productivity${toQuery(params)}`,
    );
  },

  opsProductivityTrend(params: OpsProductivityTrendParams) {
    return apiRequest<OpsProductivityTrendResponse>(
      `/market-dashboard/ops-productivity-trend${toQuery(params)}`,
    );
  },

  cashCycleTrend(params: CashCycleTrendParams) {
    return apiRequest<CashCycleTrendResponse>(
      `/market-dashboard/cash-cycle-trend${toQuery(params)}`,
    );
  },
};
