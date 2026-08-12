export interface Industry {
  id: string;
  indCode: string | null;
  name: string;
  createdAt: string;
  updatedAt: string;
}

export interface IndustryPayload {
  indCode: string;
  name: string;
}

export interface IndustryListParams {
  search?: string;
  sortBy?: 'name' | 'indCode' | 'createdAt';
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

export interface IndustryListResponse {
  items: Industry[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
