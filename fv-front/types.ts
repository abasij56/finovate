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

export type DataEntryTab = "pnl" | "bs" | "assumptions" | "industry";

export enum Page {
  Auth = "AUTH",
  MacroEconomic = "MACRO_ECONOMIC",
  IndustryEconomic = "INDUSTRY_ECONOMIC",
  DataEntryPnl = "DATA_ENTRY_PNL",
  DataEntryBs = "DATA_ENTRY_BS",
  DataEntryAssumptions = "DATA_ENTRY_ASSUMPTIONS",
  DataEntryIndustry = "DATA_ENTRY_INDUSTRY",
  MyIndustries = "MY_INDUSTRIES",
  OrgMembers = "ORG_MEMBERS",
  IndustryGlance = "INDUSTRY_GLANCE",
  SalesProfitability = "SALES_PROFITABILITY",
  OpsProductivity = "OPS_PRODUCTIVITY",
  OpsProductivityTrend = "OPS_PRODUCTIVITY_TREND",
  CashCycleTrend = "CASH_CYCLE_TREND",
  IndustryComparison = "INDUSTRY_COMPARISON",
  Modeling = "MODELING",
  MasterBudget = "MASTER_BUDGET",
  AiStrategic = "AI_STRATEGIC",
  FinancialAnalysis = "FINANCIAL_ANALYSIS",
  FinancialScenarioAnalysis = "FINANCIAL_SCENARIO_ANALYSIS",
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
