export type AnalysisUnit = 'millionRial' | 'percent' | 'ratio' | 'days';

export interface AnalysisRow {
  key: string;
  label: string;
  unit: AnalysisUnit;
  yearly?: Record<number, number>;
  result?: number;
  value?: number;
  highlight?: boolean;
}

export interface FinancialAnalysisResult {
  params: {
    industryId: string;
    industryName: string;
    selectedYears: number[];
    referenceYear: number;
    loanRate: number;
  };
  availableYears: number[];
  pnlRows: AnalysisRow[];
  financialStructure: AnalysisRow[];
  enterpriseValue: AnalysisRow[];
  roic: AnalysisRow[];
  wacc: AnalysisRow[];
  economicProfit: AnalysisRow[];
  ccc: AnalysisRow[];
}

export interface FinancialAnalysisParams {
  selectedYears: number[];
  referenceYear: number;
}
