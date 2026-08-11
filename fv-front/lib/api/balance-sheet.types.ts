export interface BalanceSheetEntry {
  id: string;
  userId: string;
  industryId: string;
  year: number;
  cashAndEquivalent: number;
  operationalReceivables: number;
  inventory: number;
  prePayment: number;
  nonOperationalReceivables: number;
  investments: number;
  longTermInvestments: number;
  operationalPayables: number;
  preReceived: number;
  nonOperationalPayables: number;
  otherDebt: number;
  loan: number;
  shareholdersPayables: number;
  equity: number;
  createdAt: string;
  updatedAt: string;
}

export type BalanceSheetPayload = Omit<
  BalanceSheetEntry,
  'id' | 'userId' | 'createdAt' | 'updatedAt'
>;

export interface BalanceSheetListParams {
  industryId?: string;
  year?: number;
  sortBy?: 'year' | 'cashAndEquivalent' | 'equity' | 'loan' | 'createdAt';
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

export interface BalanceSheetListResponse {
  items: BalanceSheetEntry[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export type BalanceSheetFieldKey = keyof Omit<BalanceSheetPayload, 'year'>;

export interface BalanceSheetFieldDef {
  key: BalanceSheetFieldKey;
  label: string;
  labelEn: string;
  section: 'assets' | 'liabilities';
}

export const BALANCE_SHEET_FIELDS: BalanceSheetFieldDef[] = [
  {
    key: 'cashAndEquivalent',
    label: 'نقد و معادل نقد',
    labelEn: 'Cash and Equivalent',
    section: 'assets',
  },
  {
    key: 'operationalReceivables',
    label: 'مطالبات عملیاتی',
    labelEn: 'Operational Receivables',
    section: 'assets',
  },
  {
    key: 'inventory',
    label: 'موجودی کالا',
    labelEn: 'Inventory',
    section: 'assets',
  },
  {
    key: 'prePayment',
    label: 'پیش‌پرداخت‌ها',
    labelEn: 'Prepayment',
    section: 'assets',
  },
  {
    key: 'nonOperationalReceivables',
    label: 'مطالبات غیرعملیاتی',
    labelEn: 'Non-Operational Receivables',
    section: 'assets',
  },
  {
    key: 'investments',
    label: 'سرمایه‌گذاری‌ها',
    labelEn: 'Investments',
    section: 'assets',
  },
  {
    key: 'longTermInvestments',
    label: 'سرمایه‌گذاری‌های بلندمدت',
    labelEn: 'Long-Term Investments',
    section: 'assets',
  },
  {
    key: 'operationalPayables',
    label: 'بدهی‌های عملیاتی',
    labelEn: 'Operational Payables',
    section: 'liabilities',
  },
  {
    key: 'preReceived',
    label: 'پیش‌دریافت‌ها',
    labelEn: 'Pre-received',
    section: 'liabilities',
  },
  {
    key: 'nonOperationalPayables',
    label: 'بدهی‌های غیرعملیاتی',
    labelEn: 'Non-Operational Payables',
    section: 'liabilities',
  },
  {
    key: 'otherDebt',
    label: 'سایر بدهی‌ها',
    labelEn: 'Other Debt',
    section: 'liabilities',
  },
  {
    key: 'loan',
    label: 'تسهیلات دریافتی',
    labelEn: 'Loan',
    section: 'liabilities',
  },
  {
    key: 'shareholdersPayables',
    label: 'بدهی به سهامداران',
    labelEn: 'Shareholders Payables',
    section: 'liabilities',
  },
  {
    key: 'equity',
    label: 'حقوق صاحبان سهام',
    labelEn: 'Equity',
    section: 'liabilities',
  },
];
