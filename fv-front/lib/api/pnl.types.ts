export interface PnlEntry {
  id: string;
  userId: string;
  industryId: string;
  year: number;
  revenue: number;
  cogs: number;
  opProfit: number;
  taxRate: number;
  createdAt: string;
  updatedAt: string;
}

export interface PnlEntryPayload {
  industryId: string;
  year: number;
  revenue: number;
  cogs: number;
  opProfit: number;
  taxRate: number;
}

export interface PnlListParams {
  industryId?: string;
  year?: number;
  sortBy?: 'year' | 'revenue' | 'opProfit' | 'createdAt';
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

export interface PnlListResponse {
  items: PnlEntry[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
