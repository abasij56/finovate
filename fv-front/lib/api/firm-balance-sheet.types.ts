export interface FirmBalanceSheetEntry {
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
  layer3: string;
  value: number;
  createdAt: string;
  updatedAt: string;
}

export interface FirmBalanceSheetPayload {
  firmId: string;
  fiscalYearId: string;
  accountTitle: string;
  layer1: string;
  layer2: string;
  layer3: string;
  value: number;
}

export interface FirmBalanceSheetListParams {
  search?: string;
  firmId?: string;
  fiscalYearId?: string;
  layer1?: string;
  layer2?: string;
  layer3?: string;
  sortBy?:
    | 'accountTitle'
    | 'layer1'
    | 'layer2'
    | 'layer3'
    | 'value'
    | 'createdAt';
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

export interface FirmBalanceSheetFilterOptions {
  layer1: string[];
  layer2: string[];
  layer3: string[];
}

export interface FirmBalanceSheetListResponse {
  items: FirmBalanceSheetEntry[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
