export interface Industry {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
}

export interface IndustryPayload {
  name: string;
}

export interface IndustryListParams {
  search?: string;
  sortBy?: 'name' | 'createdAt';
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
