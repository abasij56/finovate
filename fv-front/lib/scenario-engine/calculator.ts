/**
 * Scenario Engine calculator — formulaVersion: scenario-engine-v1
 *
 * Units (API / UI convention):
 * - Percents as 30 => 30%
 * - D/E as ratio: 1.2 => 120%
 * - Money: million Rial
 * - Days: calendar days
 *
 * Intentional differences from Excel model-1.xlsx H–I:
 * - WACC uses Loan Rate (Kd), not Rf
 * - ROIC uses average invested capital when opening is available
 * - Standard and Capital-Gain-adjusted outputs are shown separately
 */

export const SCENARIO_FORMULA_VERSION = "scenario-engine-v1";

export interface ScenarioAssumptions {
  sale: number;
  grossMarginPct: number;
  sgaMarginPct: number;
  dio: number;
  dso: number;
  dpo: number;
  loanRatePct: number;
  targetDe: number;
  taxRatePct: number;
  netOperatingFixedAssets: number;
  /** Opening invested capital for average; null => use ending only */
  openingInvestedCapital: number | null;
  capitalGainPct: number;
  leveredBeta: number;
  industryDePct: number;
  industryTaxRatePct: number;
  rfPct: number;
  rmPct: number;
  /** Baseline OPWC for cash-flow delta (from organization) */
  baselineOpWorkingCapital: number;
}

export interface ScenarioOutputs {
  opMarginPct: number;
  cogs: number;
  operatingProfit: number;
  nopat: number;
  inventory: number;
  receivables: number;
  payables: number;
  opWorkingCapital: number;
  changeInOpwc: number;
  operatingCashFlowAfterWc: number;
  endingInvestedCapital: number;
  averageInvestedCapital: number;
  usedAverageCapital: boolean;
  roicPct: number;
  capitalGainAddedValue: number;
  adjRoicPct: number;
  unleveredBeta: number;
  firmBeta: number;
  costOfEquityPct: number;
  debtWeight: number;
  equityWeight: number;
  waccPct: number;
  economicProfit: number;
  adjustedEconomicProfit: number;
  roePct: number;
  adjustedRoePct: number;
  ccc: number;
  afterTaxCostOfDebtPct: number;
  warnings: string[];
}

function safeDiv(num: number, den: number): number {
  if (!Number.isFinite(num) || !Number.isFinite(den) || den === 0) return 0;
  return num / den;
}

function round(n: number, digits = 4): number {
  if (!Number.isFinite(n)) return 0;
  const f = 10 ** digits;
  return Math.round(n * f) / f;
}

export function computeScenario(a: ScenarioAssumptions): ScenarioOutputs {
  const warnings: string[] = [];

  const gm = a.grossMarginPct / 100;
  const sga = a.sgaMarginPct / 100;
  const tax = a.taxRatePct / 100;
  const kd = a.loanRatePct / 100;
  const cg = a.capitalGainPct / 100;
  const rf = a.rfPct / 100;
  const rm = a.rmPct / 100;
  const industryDe = a.industryDePct / 100;
  const industryTax = a.industryTaxRatePct / 100;
  const de = a.targetDe;

  if (a.sale <= 0) warnings.push("فروش باید بزرگ‌تر از صفر باشد.");
  if (gm < sga) warnings.push("حاشیه SG&A از حاشیه ناخالص بزرگ‌تر است؛ سود عملیاتی منفی می‌شود.");
  if (de < 0) warnings.push("نسبت هدف D/E منفی است.");

  const opMargin = gm - sga;
  const cogs = a.sale * (1 - gm);
  const operatingProfit = a.sale * opMargin;
  const nopat = operatingProfit * (1 - tax);

  const inventory = safeDiv(a.dio, 365) * cogs;
  const receivables = safeDiv(a.dso, 365) * a.sale;
  const payables = safeDiv(a.dpo, 365) * cogs;
  const opWorkingCapital = inventory + receivables - payables;
  const changeInOpwc = opWorkingCapital - a.baselineOpWorkingCapital;
  const operatingCashFlowAfterWc = nopat - changeInOpwc;

  const endingInvestedCapital = a.netOperatingFixedAssets + opWorkingCapital;
  let usedAverageCapital = true;
  let averageInvestedCapital = endingInvestedCapital;
  if (
    a.openingInvestedCapital != null &&
    Number.isFinite(a.openingInvestedCapital) &&
    a.openingInvestedCapital > 0
  ) {
    averageInvestedCapital =
      (a.openingInvestedCapital + endingInvestedCapital) / 2;
  } else {
    usedAverageCapital = false;
    warnings.push(
      "سرمایه به‌کارگرفته‌شده اول دوره موجود نیست؛ ROIC روی مانده پایان دوره محاسبه شد.",
    );
  }

  const roic = safeDiv(nopat, averageInvestedCapital);
  const capitalGainAddedValue = safeDiv(
    cg * 2 * a.netOperatingFixedAssets,
    2 + cg,
  );
  const adjRoic = safeDiv(nopat + capitalGainAddedValue, averageInvestedCapital);

  const unleveredBeta = safeDiv(
    a.leveredBeta,
    1 + industryDe * (1 - industryTax),
  );
  const firmBeta = unleveredBeta * (1 + de * (1 - tax));
  const costOfEquity = rf + firmBeta * (rm - rf);

  const debtWeight = safeDiv(de, 1 + de);
  const equityWeight = safeDiv(1, 1 + de);
  const wacc = debtWeight * kd * (1 - tax) + equityWeight * costOfEquity;

  const economicProfit = nopat - wacc * averageInvestedCapital;
  const adjustedEconomicProfit =
    nopat + capitalGainAddedValue - wacc * averageInvestedCapital;

  const afterTaxKd = kd * (1 - tax);
  const roe = roic + de * (roic - afterTaxKd);
  const adjustedRoe = adjRoic + de * (adjRoic - afterTaxKd);

  const ccc = a.dso + a.dio - a.dpo;

  if (roic < wacc) {
    warnings.push("ROIC کمتر از WACC است؛ سناریو ارزش اقتصادی تخریب می‌کند.");
  } else if (roic > wacc) {
    warnings.push("ROIC بالاتر از WACC است؛ سناریو ارزش‌آفرین است.");
  }
  if (roic < afterTaxKd) {
    warnings.push("اهرم مالی منفی است (ROIC کمتر از هزینه بدهی پس از مالیات).");
  }
  if (industryDe > 0 && de > industryDe * 1.25) {
    warnings.push("نسبت هدف D/E به‌طور معناداری بالاتر از میانگین صنعت است.");
  }

  return {
    opMarginPct: round(opMargin * 100, 2),
    cogs: round(cogs, 2),
    operatingProfit: round(operatingProfit, 2),
    nopat: round(nopat, 2),
    inventory: round(inventory, 2),
    receivables: round(receivables, 2),
    payables: round(payables, 2),
    opWorkingCapital: round(opWorkingCapital, 2),
    changeInOpwc: round(changeInOpwc, 2),
    operatingCashFlowAfterWc: round(operatingCashFlowAfterWc, 2),
    endingInvestedCapital: round(endingInvestedCapital, 2),
    averageInvestedCapital: round(averageInvestedCapital, 2),
    usedAverageCapital,
    roicPct: round(roic * 100, 2),
    capitalGainAddedValue: round(capitalGainAddedValue, 2),
    adjRoicPct: round(adjRoic * 100, 2),
    unleveredBeta: round(unleveredBeta, 4),
    firmBeta: round(firmBeta, 4),
    costOfEquityPct: round(costOfEquity * 100, 2),
    debtWeight: round(debtWeight, 4),
    equityWeight: round(equityWeight, 4),
    waccPct: round(wacc * 100, 2),
    economicProfit: round(economicProfit, 2),
    adjustedEconomicProfit: round(adjustedEconomicProfit, 2),
    roePct: round(roe * 100, 2),
    adjustedRoePct: round(adjustedRoe * 100, 2),
    ccc: round(ccc, 2),
    afterTaxCostOfDebtPct: round(afterTaxKd * 100, 2),
    warnings,
  };
}

export function pickRowValue(
  rows: { key: string; yearly?: Record<number, number>; value?: number; result?: number }[],
  key: string,
  year?: number,
): number | undefined {
  const row = rows.find((r) => r.key === key);
  if (!row) return undefined;
  if (year != null && row.yearly && row.yearly[year] != null) {
    return row.yearly[year];
  }
  if (row.value != null) return row.value;
  if (row.result != null) return row.result;
  return undefined;
}
