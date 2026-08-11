export interface FiscalYear {
  id: string;
  title: string;
  shamsiYear: number;
  gregorianYear: number;
  createdAt: string;
  updatedAt: string;
}

export interface FiscalYearPayload {
  title: string;
  shamsiYear: number;
  gregorianYear: number;
}

export interface FiscalYearListParams {
  search?: string;
  sortBy?: 'title' | 'shamsiYear' | 'gregorianYear' | 'createdAt';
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
