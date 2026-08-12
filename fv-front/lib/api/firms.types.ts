export interface Firm {
  id: string;
  firmCode: string;
  symbol: string;
  name: string;
  industryId: string;
  industryName: string;
  industryIndCode: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface FirmPayload {
  firmCode: string;
  symbol: string;
  name: string;
  industryId: string;
}

export interface FirmListParams {
  search?: string;
  industryId?: string;
  sortBy?: 'name' | 'symbol' | 'firmCode' | 'createdAt';
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

export interface FirmListResponse {
  items: Firm[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
