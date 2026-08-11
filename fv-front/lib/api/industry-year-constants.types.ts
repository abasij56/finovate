export interface IndustryYearConstant {
  id: string;
  industryId: string;
  industryName: string;
  fiscalYearId: string;
  fiscalYearTitle: string;
  shamsiYear: number;
  evSale: number;
  evOpProfit: number;
  inflationRate: number;
  leveredBeta: number;
  industryDe: number;
  industryTaxRate: number;
  capitalGainPct: number;
  loanRate: number;
  createdAt: string;
  updatedAt: string;
}

export interface IndustryYearConstantPayload {
  industryId: string;
  fiscalYearId: string;
  evSale: number;
  evOpProfit: number;
  inflationRate: number;
  leveredBeta: number;
  industryDe: number;
  industryTaxRate: number;
  capitalGainPct: number;
  loanRate: number;
}

export interface IndustryYearConstantListParams {
  search?: string;
  industryId?: string;
  fiscalYearId?: string;
  sortBy?:
    | 'industryName'
    | 'shamsiYear'
    | 'evSale'
    | 'evOpProfit'
    | 'inflationRate'
    | 'leveredBeta'
    | 'industryDe'
    | 'industryTaxRate'
    | 'capitalGainPct'
    | 'loanRate'
    | 'createdAt';
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

export interface IndustryYearConstantListResponse {
  items: IndustryYearConstant[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export const DEFAULT_INDUSTRY_TAX_RATE = 22.5;
export const DEFAULT_LOAN_RATE = 30;
