export interface FinancialMetric {
  year: number;
  value: number;
}

export interface IndustryComparison {
  metric: string;
  firm: number;
  industry: number;
  unit: string;
}

export interface ScenarioInputs {
  productionVolume: number;
  salePrice: number;
  rawMaterialCost: number;
  laborCount: number;
  debtRatio: number; // D/E
  interestRate: number; // rd
  taxRate: number; // t
}

export enum Page {
  Auth = "AUTH",
  MacroEconomic = "MACRO_ECONOMIC",
  IndustryEconomic = "INDUSTRY_ECONOMIC",
  DataEntry = "DATA_ENTRY",
  IndustryComparison = "INDUSTRY_COMPARISON",
  Modeling = "MODELING",
  MasterBudget = "MASTER_BUDGET",
  AiStrategic = "AI_STRATEGIC",
  FinancialAnalysis = "FINANCIAL_ANALYSIS",
  UserAccount = "USER_ACCOUNT",
  UserProfile = "USER_PROFILE",
}

export enum UserType {
  None = "NONE",
  Corporate = "CORPORATE",
  Individual = "INDIVIDUAL",
  Admin = "ADMIN",
}

export const toPersianDigits = (n: number | string): string => {
  const persianDigits = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];
  return n.toString().replace(/\d/g, (x) => persianDigits[parseInt(x)]);
};
