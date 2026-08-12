export interface FirmPnlEntry {
  id: string;
  firmId: string;
  firmCode: string;
  firmSymbol: string;
  firmName: string;
  fiscalYearId: string;
  fiscalYearTitle: string;
  shamsiYear: number;
  gregorianDate: string | null;
  accountTitle: string;
  layer1: string;
  layer2: string;
  value: number;
  createdAt: string;
  updatedAt: string;
}

export interface FirmPnlPayload {
  firmId: string;
  fiscalYearId: string;
  accountTitle: string;
  layer1: string;
  layer2: string;
  value: number;
}

export interface FirmPnlListParams {
  search?: string;
  firmId?: string;
  fiscalYearId?: string;
  layer1?: string;
  layer2?: string;
  sortBy?: 'accountTitle' | 'layer1' | 'layer2' | 'value' | 'createdAt';
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

export interface FirmPnlFilterOptions {
  layer1: string[];
  layer2: string[];
}

export interface FirmPnlListResponse {
  items: FirmPnlEntry[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
