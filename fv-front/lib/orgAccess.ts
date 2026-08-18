import { Page } from "../types";
import { OrgPermission } from "./api/types";

export type PageAccessRule = OrgPermission | "ALWAYS" | "OWNER";

export const PAGE_PERMISSION: Partial<Record<Page, PageAccessRule>> = {
  [Page.DataEntryPnl]: "DATA_ENTRY",
  [Page.DataEntryBs]: "DATA_ENTRY",
  [Page.DataEntryAssumptions]: "DATA_ENTRY",
  [Page.DataEntryIndustry]: "DATA_ENTRY",
  [Page.MyIndustries]: "ALWAYS",
  [Page.OrgMembers]: "OWNER",
  [Page.IndustryGlance]: "DASHBOARD_VIEW",
  [Page.SalesProfitability]: "DASHBOARD_VIEW",
  [Page.OpsProductivity]: "DASHBOARD_VIEW",
  [Page.OpsProductivityTrend]: "DASHBOARD_VIEW",
  [Page.CashCycleTrend]: "DASHBOARD_VIEW",
  [Page.MacroEconomic]: "DASHBOARD_VIEW",
  [Page.IndustryEconomic]: "DASHBOARD_VIEW",
  [Page.IndustryComparison]: "ANALYSIS_VIEW",
  [Page.FinancialAnalysis]: "ANALYSIS_VIEW",
  [Page.FinancialScenarioAnalysis]: "ANALYSIS_VIEW",
  [Page.AiStrategic]: "AI_USE",
  [Page.Modeling]: "ANALYSIS_VIEW",
  [Page.MasterBudget]: "ANALYSIS_VIEW",
  [Page.UserProfile]: "ALWAYS",
  [Page.UserAccount]: "ALWAYS",
};

const FALLBACK_PAGES: Page[] = [
  Page.MyIndustries,
  Page.UserAccount,
  Page.UserProfile,
];

export function canAccessPage(
  page: Page,
  opts: {
    orgRole?: string | null;
    permissions?: OrgPermission[] | null;
  },
): boolean {
  if (opts.orgRole === "OWNER") return true;
  const rule = PAGE_PERMISSION[page] ?? "ALWAYS";
  if (rule === "ALWAYS") return true;
  if (rule === "OWNER") return false;
  return (opts.permissions ?? []).includes(rule);
}

export function resolveAllowedPage(
  page: Page,
  opts: {
    orgRole?: string | null;
    permissions?: OrgPermission[] | null;
  },
): Page {
  if (canAccessPage(page, opts)) return page;
  for (const fallback of FALLBACK_PAGES) {
    if (canAccessPage(fallback, opts)) return fallback;
  }
  return Page.UserAccount;
}

export function pageAccessDeniedMessage(page: Page): string {
  const rule = PAGE_PERMISSION[page] ?? "ALWAYS";
  if (rule === "OWNER") {
    return "این صفحه فقط برای مالک سازمان در دسترس است.";
  }
  if (rule === "ALWAYS") {
    return "دسترسی به این صفحه مجاز نیست.";
  }
  const labels: Record<OrgPermission, string> = {
    DATA_ENTRY: "ورود اطلاعات",
    DASHBOARD_VIEW: "مشاهده داشبوردها",
    ANALYSIS_VIEW: "تحلیل و گزارش",
    AI_USE: "تحلیل استراتژیک AI",
    MEMBERS_MANAGE: "مدیریت اعضا",
  };
  return `دسترسی «${labels[rule]}» برای حساب شما فعال نیست.`;
}
