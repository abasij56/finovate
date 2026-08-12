export interface FiscalYear {
  id: string;
  title: string;
  shamsiYear: number;
  gregorianYear: number;
  /** YYYY-MM-DD — Excel DateCode; null until filled */
  gregorianDate: string | null;
  /** Excel Rates.RiskFreeRate (decimal fraction); null until filled */
  riskFreeRate: number | null;
  /** Excel Rates.Inflation (decimal fraction); null until filled */
  inflationRate: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface FiscalYearPayload {
  title: string;
  shamsiYear: number;
  gregorianYear: number;
  gregorianDate: string;
  riskFreeRate?: number | null;
  inflationRate?: number | null;
}

export interface FiscalYearListParams {
  search?: string;
  sortBy?:
    | 'title'
    | 'shamsiYear'
    | 'gregorianYear'
    | 'gregorianDate'
    | 'riskFreeRate'
    | 'inflationRate'
    | 'createdAt';
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

export interface FiscalYearListResponse {
  items: FiscalYear[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
