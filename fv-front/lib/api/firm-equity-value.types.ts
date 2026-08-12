export interface FirmEquityValue {
  id: string;
  firmId: string;
  firmCode: string;
  firmSymbol: string;
  firmName: string;
  fiscalYearId: string;
  fiscalYearTitle: string;
  shamsiYear: number;
  gregorianDate: string | null;
  equityValue: number;
  createdAt: string;
  updatedAt: string;
}

export interface FirmEquityValuePayload {
  firmId: string;
  fiscalYearId: string;
  equityValue: number;
}

export interface FirmEquityValueListParams {
  search?: string;
  firmId?: string;
  fiscalYearId?: string;
  sortBy?: 'equityValue' | 'createdAt';
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

export interface FirmEquityValueListResponse {
  items: FirmEquityValue[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
