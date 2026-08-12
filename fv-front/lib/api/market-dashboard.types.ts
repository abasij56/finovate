export interface IndustryGlanceKpis {
  marketCap: number | null;
  bookEquity: number | null;
  investedCapitalMarket: number | null;
  investedCapitalBook: number | null;
  sale: number | null;
  opProfit: number | null;
  netIncome: number | null;
  loan: number | null;
  debtToEquity: number | null;
  priceToBook: number | null;
  opValueToSale: number | null;
  opValueToOpProfit: number | null;
}

export interface IndustryGlanceResponse {
  fiscalYearIds: string[];
  industryIds: string[];
  firmIds: string[];
  firmCount: number;
  yearCount: number;
  kpis: IndustryGlanceKpis;
}

export interface IndustryGlanceParams {
  fiscalYearIds: string[];
  industryIds?: string[];
  firmIds?: string[];
}

export interface SalesProfitabilityKpis {
  sale: number | null;
  opProfit: number | null;
  netIncome: number | null;
  opMargin: number | null;
  netMargin: number | null;
}

export interface SalesProfitabilityTrendPoint {
  shamsiYear: number;
  sale: number;
  opProfit: number;
  netIncome: number;
}

export interface SalesProfitabilityResponse {
  fiscalYearIds: string[];
  industryIds: string[];
  firmIds: string[];
  firmCount: number;
  yearCount: number;
  kpis: SalesProfitabilityKpis;
  trend: SalesProfitabilityTrendPoint[];
}

export type SalesProfitabilityParams = IndustryGlanceParams;

export interface OpsProductivityKpis {
  dio: number | null;
  dso: number | null;
  dpo: number | null;
  ccc: number | null;
  investedCapitalMarket: number | null;
  sale: number | null;
  opProfit: number | null;
  opMargin: number | null;
  mvInvestedCapitalTurnover: number | null;
  expectedEquityReturn: number | null;
  roic: number | null;
}

export interface OpsProductivityResponse {
  fiscalYearIds: string[];
  industryIds: string[];
  firmIds: string[];
  firmCount: number;
  yearCount: number;
  kpis: OpsProductivityKpis;
}

export type OpsProductivityParams = IndustryGlanceParams;

export interface OpsProductivityTrendPoint {
  shamsiYear: number;
  roic: number | null;
  opMargin: number | null;
  mvInvestedCapitalTurnover: number | null;
}

export interface OpsProductivityTrendResponse {
  fiscalYearIds: string[];
  industryIds: string[];
  firmIds: string[];
  firmCount: number;
  trend: OpsProductivityTrendPoint[];
}

export type OpsProductivityTrendParams = {
  fiscalYearIds?: string[];
  industryIds?: string[];
  firmIds?: string[];
};

export interface CashCycleTrendPoint {
  shamsiYear: number;
  dio: number | null;
  dso: number | null;
  dpo: number | null;
  ccc: number | null;
}

export interface CashCycleTrendResponse {
  fiscalYearIds: string[];
  industryIds: string[];
  firmIds: string[];
  firmCount: number;
  trend: CashCycleTrendPoint[];
}

export type CashCycleTrendParams = OpsProductivityTrendParams;
