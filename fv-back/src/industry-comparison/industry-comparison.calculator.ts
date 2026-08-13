/**
 * Competitive radar KPIs — aligned definitions for corporate vs listed firms.
 *
 * Design (apples-to-apples inside the radar):
 * - opMargin / CCC building blocks reuse market-dashboard calculators
 * - ROIC & invested-capital turnover use **book** IC on BOTH sides
 *   (same formula shape as ops-productivity, but IC_book instead of IC_market
 *   so corporate users without MarketCap stay comparable)
 * - ROE uses NOPAT / book equity on BOTH sides
 * - Industry point = per-firm KPIs then median/mean/weightedMean
 */

import {
  BsLine,
  PnlLine,
  computeGlanceKpis,
} from '../market-dashboard/market-dashboard.calculator';
import { computeOpsProductivityKpis } from '../market-dashboard/ops-productivity.calculator';
import { computeSalesProfitabilityKpis } from '../market-dashboard/sales-profitability.calculator';

export type AggregationMethod = 'median' | 'mean' | 'weightedMean';

export type RadarAxisKey =
  | 'grossMargin'
  | 'opMargin'
  | 'roic'
  | 'icTurnover'
  | 'roe'
  | 'ccc';

export type RadarUnit = 'percent' | 'ratio' | 'days';
export type BetterDirection = 'higher' | 'lower';

export interface RadarAxisDef {
  key: RadarAxisKey;
  label: string;
  unit: RadarUnit;
  better: BetterDirection;
  defaultFullMark: number;
}

export const RADAR_AXIS_DEFS: RadarAxisDef[] = [
  {
    key: 'grossMargin',
    label: 'حاشیه سود ناخالص',
    unit: 'percent',
    better: 'higher',
    defaultFullMark: 50,
  },
  {
    key: 'opMargin',
    label: 'حاشیه سود عملیاتی',
    unit: 'percent',
    better: 'higher',
    defaultFullMark: 40,
  },
  {
    key: 'roic',
    label: 'ROIC دفتری',
    unit: 'percent',
    better: 'higher',
    defaultFullMark: 40,
  },
  {
    key: 'icTurnover',
    label: 'گردش سرمایه دفتری',
    unit: 'ratio',
    better: 'higher',
    defaultFullMark: 3,
  },
  {
    key: 'roe',
    label: 'ROE عملیاتی (NOPAT / حقوق صاحبان سهام)',
    unit: 'percent',
    better: 'higher',
    defaultFullMark: 40,
  },
  {
    key: 'ccc',
    label: 'چرخه تبدیل نقد (CCC)',
    unit: 'days',
    better: 'lower',
    defaultFullMark: 200,
  },
];

/** Shared contract for UI / API transparency */
export const RADAR_BASIS = {
  capital: 'book' as const,
  capitalLabel: 'سرمایه دفتری',
  capitalNote:
    'ROIC و گردش سرمایه روی Invested Capital دفتری محاسبه می‌شوند تا شرکت سازمانی و شرکت‌های بورسی صنعت قابل مقایسه باشند (نه ROIC بازاری داشبورد).',
  opMarginSource: 'sales-profitability',
  cccSource: 'ops-productivity',
  roicFormula:
    'opMargin × (Sale / IC_book) × afterTaxFactor — همان شکل ops-productivity با IC دفتری',
  roeFormula: 'NOPAT / BookEquity روی هر دو سمت',
};

export interface RadarKpis {
  grossMargin: number | null;
  opMargin: number | null;
  roic: number | null;
  icTurnover: number | null;
  roe: number | null;
  ccc: number | null;
  sale: number | null;
}

export interface CorporatePnlInput {
  revenue: number;
  cogs: number;
  opProfit: number;
  /** Percent points, e.g. 22.5 */
  taxRate: number;
}

export interface CorporateBsInput {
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
  equity: number;
}

const COGS_TITLE = 'بهای تمام شده کالای فروش رفته';

function sum(nums: number[]): number {
  return nums.reduce((a, b) => a + b, 0);
}

function ratio(num: number, den: number): number | null {
  if (den === 0) return null;
  const r = num / den;
  return Number.isFinite(r) ? r : null;
}

function roundPct(n: number): number {
  return Math.round(n * 100) / 100;
}

function roundRatio(n: number): number {
  return Math.round(n * 10000) / 10000;
}

function roundDays(n: number): number {
  return Math.round(n * 100) / 100;
}

function avg2(a: number, b: number | null | undefined): number {
  if (b == null) return a;
  return (a + b) / 2;
}

function daysOutstanding(flow: number, stock: number): number | null {
  if (flow === 0) return null;
  const turn = flow / stock;
  if (turn === 0 || !Number.isFinite(turn)) return null;
  const days = 365 / turn;
  return Number.isFinite(days) ? days : null;
}

function subDays(a: number | null, b: number | null): number | null {
  if (a == null && b == null) return null;
  return (a ?? 0) - (b ?? 0);
}

/**
 * Shared ROIC (book): same shape as ops-productivity
 *   opMargin × (Sale/IC) × afterTaxFactor
 * but IC is book on both sides.
 */
function bookRoicFromParts(
  opMarginRatio: number | null,
  sale: number | null,
  investedCapitalBook: number | null,
  afterTaxFactor: number | null,
): { icTurnover: number | null; roic: number | null } {
  if (
    sale == null ||
    investedCapitalBook == null ||
    opMarginRatio == null ||
    afterTaxFactor == null
  ) {
    return { icTurnover: null, roic: null };
  }
  const icTurnoverRaw = ratio(sale, investedCapitalBook);
  if (icTurnoverRaw == null) {
    return { icTurnover: null, roic: null };
  }
  return {
    icTurnover: roundRatio(icTurnoverRaw),
    roic: roundPct(opMarginRatio * icTurnoverRaw * afterTaxFactor * 100),
  };
}

function opWorkingCapital(bs: CorporateBsInput): number {
  return (
    bs.operationalReceivables +
    bs.inventory +
    bs.prePayment -
    bs.operationalPayables -
    bs.preReceived
  );
}

/** Corporate book IC ≈ OP WC + OP long-term investments (closest to glance IC_book). */
function corporateInvestedCapitalBook(
  current: CorporateBsInput,
  prior: CorporateBsInput | null,
): number {
  const opwc = avg2(
    opWorkingCapital(current),
    prior ? opWorkingCapital(prior) : null,
  );
  const opFixed = avg2(
    current.longTermInvestments,
    prior?.longTermInvestments,
  );
  return opwc + opFixed;
}

/**
 * CCC aligned with ops-productivity:
 *   DIO = days(COGS, Inventory)
 *   DSO = days(Sale, Receivables) − days(Sale, PreReceived)
 *   DPO = days(COGS, Payables) − days(COGS, PrePaid)
 */
function corporateCccAligned(
  pnl: CorporatePnlInput,
  current: CorporateBsInput,
  prior: CorporateBsInput | null,
): number | null {
  const inventory = avg2(current.inventory, prior?.inventory);
  const receivables = avg2(
    current.operationalReceivables,
    prior?.operationalReceivables,
  );
  const preReceived = avg2(current.preReceived, prior?.preReceived);
  const payables = avg2(
    current.operationalPayables,
    prior?.operationalPayables,
  );
  const prePaid = avg2(current.prePayment, prior?.prePayment);

  const dio = daysOutstanding(pnl.cogs, inventory);
  const dso = subDays(
    daysOutstanding(pnl.revenue, receivables),
    daysOutstanding(pnl.revenue, preReceived),
  );
  const dpo = subDays(
    daysOutstanding(pnl.cogs, payables),
    daysOutstanding(pnl.cogs, prePaid),
  );
  if (dio == null && dso == null && dpo == null) return null;
  return roundDays((dio ?? 0) + (dso ?? 0) - (dpo ?? 0));
}

export function computeCorporateRadarKpis(
  pnl: CorporatePnlInput,
  currentBs: CorporateBsInput,
  priorBs: CorporateBsInput | null,
): RadarKpis {
  const sale = pnl.revenue;
  const opMarginRatio = sale === 0 ? null : pnl.opProfit / sale;
  const grossMargin =
    sale === 0 ? null : roundPct(((sale - pnl.cogs) / sale) * 100);
  const opMargin =
    opMarginRatio == null ? null : roundPct(opMarginRatio * 100);

  const icBook = corporateInvestedCapitalBook(currentBs, priorBs);
  // Corporate taxRate is positive percent → after-tax factor = 1 − t
  const afterTaxFactor = 1 - pnl.taxRate / 100;
  const nopat = pnl.opProfit * afterTaxFactor;

  const { icTurnover, roic } = bookRoicFromParts(
    opMarginRatio,
    sale,
    icBook,
    afterTaxFactor,
  );

  const equity = avg2(currentBs.equity, priorBs?.equity);
  const roeRaw = ratio(nopat, equity);
  const roe = roeRaw == null ? null : roundPct(roeRaw * 100);

  return {
    grossMargin,
    opMargin,
    roic,
    icTurnover,
    roe,
    ccc: corporateCccAligned(pnl, currentBs, priorBs),
    sale,
  };
}

export function computeMarketFirmRadarKpis(
  currentBs: BsLine[],
  priorBs: BsLine[],
  pnlLines: PnlLine[],
): RadarKpis {
  if (pnlLines.length === 0) {
    return {
      grossMargin: null,
      opMargin: null,
      roic: null,
      icTurnover: null,
      roe: null,
      ccc: null,
      sale: null,
    };
  }

  // Reuse dashboard engines (no duplicated P&L / CCC / glance book IC logic)
  const sales = computeSalesProfitabilityKpis(pnlLines);
  const glance = computeGlanceKpis(currentBs, priorBs, pnlLines, null);
  const ops = computeOpsProductivityKpis({
    currentBs,
    priorBs,
    pnlLines,
    equityValueRaw: null,
    indaBeta: null,
    riskFreeRate: null,
    inflationRate: null,
  });

  const sale = sales.sale;
  const opProfit = sales.opProfit;
  const opMarginRatio = sales.opMargin;

  // Gross margin — same COGS sign convention as ops-productivity
  const cogsRaw = sum(
    pnlLines.filter((r) => r.accountTitle === COGS_TITLE).map((r) => r.value),
  );
  const cogs = -cogsRaw;
  const grossMargin =
    sale == null || sale === 0
      ? null
      : roundPct(((sale - cogs) / sale) * 100);

  const opMargin =
    opMarginRatio == null ? null : roundPct(opMarginRatio * 100);

  // afterTaxFactor identical to ops-productivity: (1 + tax/PBT)
  const income = sum(
    pnlLines.filter((r) => r.layer1 === 'درآمد').map((r) => r.value),
  );
  const cost = sum(
    pnlLines.filter((r) => r.layer1 === 'هزینه').map((r) => r.value),
  );
  const netIncome = income + cost;
  const tax = sum(
    pnlLines
      .filter((r) => r.accountTitle === 'مالیات')
      .map((r) => r.value),
  );
  const pbt = netIncome - tax;
  const taxRateSigned = pbt === 0 ? null : ratio(tax, pbt);
  const afterTaxFactor =
    taxRateSigned == null ? null : 1 + taxRateSigned;

  const icBook = glance.investedCapitalBook;
  const { icTurnover, roic } = bookRoicFromParts(
    opMarginRatio,
    sale,
    icBook,
    afterTaxFactor,
  );

  // ROE aligned with corporate: NOPAT / book equity (not netIncome/equity)
  const nopat =
    opProfit == null || afterTaxFactor == null
      ? null
      : opProfit * afterTaxFactor;
  const roeRaw =
    nopat == null || glance.bookEquity == null
      ? null
      : ratio(nopat, glance.bookEquity);
  const roe = roeRaw == null ? null : roundPct(roeRaw * 100);

  const ccc = ops.ccc == null ? null : roundDays(ops.ccc);

  return {
    grossMargin,
    opMargin,
    roic,
    icTurnover,
    roe,
    ccc,
    sale,
  };
}

export function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) return sorted[mid];
  return (sorted[mid - 1] + sorted[mid]) / 2;
}

export function mean(values: number[]): number | null {
  if (values.length === 0) return null;
  return sum(values) / values.length;
}

export function weightedMean(
  items: { value: number; weight: number }[],
): number | null {
  const valid = items.filter((i) => Number.isFinite(i.value) && i.weight > 0);
  if (valid.length === 0) return null;
  const totalW = sum(valid.map((i) => i.weight));
  if (totalW === 0) return null;
  return sum(valid.map((i) => i.value * i.weight)) / totalW;
}

export function aggregateRadarKpis(
  firmKpis: RadarKpis[],
  method: AggregationMethod,
): RadarKpis {
  const keys: (keyof Omit<RadarKpis, 'sale'>)[] = [
    'grossMargin',
    'opMargin',
    'roic',
    'icTurnover',
    'roe',
    'ccc',
  ];

  const out: RadarKpis = {
    grossMargin: null,
    opMargin: null,
    roic: null,
    icTurnover: null,
    roe: null,
    ccc: null,
    sale: null,
  };

  for (const key of keys) {
    if (method === 'weightedMean') {
      const items = firmKpis
        .filter((k) => k[key] != null && k.sale != null && k.sale > 0)
        .map((k) => ({ value: k[key] as number, weight: k.sale as number }));
      const agg = weightedMean(items);
      out[key] =
        agg == null
          ? null
          : key === 'icTurnover'
            ? roundRatio(agg)
            : key === 'ccc'
              ? roundDays(agg)
              : roundPct(agg);
    } else {
      const values = firmKpis
        .map((k) => k[key])
        .filter((v): v is number => v != null);
      const agg = method === 'median' ? median(values) : mean(values);
      out[key] =
        agg == null
          ? null
          : key === 'icTurnover'
            ? roundRatio(agg)
            : key === 'ccc'
              ? roundDays(agg)
              : roundPct(agg);
    }
  }

  const sales = firmKpis
    .map((k) => k.sale)
    .filter((v): v is number => v != null && v > 0);
  out.sale = sales.length ? sum(sales) : null;
  return out;
}

export interface RadarAxisDto {
  key: RadarAxisKey;
  label: string;
  unit: RadarUnit;
  better: BetterDirection;
  firm: number | null;
  industry: number | null;
  radarFirm: number | null;
  radarIndustry: number | null;
  fullMark: number;
}

function pickFullMark(
  def: RadarAxisDef,
  firm: number | null,
  industry: number | null,
): number {
  const candidates = [def.defaultFullMark];
  if (firm != null && Number.isFinite(firm)) {
    candidates.push(Math.abs(firm) * 1.25);
  }
  if (industry != null && Number.isFinite(industry)) {
    candidates.push(Math.abs(industry) * 1.25);
  }
  return Math.max(...candidates);
}

function toRadarPlotValue(
  raw: number | null,
  fullMark: number,
  better: BetterDirection,
): number | null {
  if (raw == null || !Number.isFinite(raw)) return null;
  if (better === 'higher') {
    return Math.max(0, Math.min(fullMark, raw));
  }
  const clamped = Math.max(0, Math.min(fullMark, raw));
  return fullMark - clamped;
}

export function buildRadarAxes(
  firm: RadarKpis,
  industry: RadarKpis,
): RadarAxisDto[] {
  return RADAR_AXIS_DEFS.map((def) => {
    const firmVal = firm[def.key];
    const industryVal = industry[def.key];
    const fullMark = pickFullMark(def, firmVal, industryVal);
    return {
      key: def.key,
      label: def.label,
      unit: def.unit,
      better: def.better,
      firm: firmVal,
      industry: industryVal,
      radarFirm: toRadarPlotValue(firmVal, fullMark, def.better),
      radarIndustry: toRadarPlotValue(industryVal, fullMark, def.better),
      fullMark: roundRatio(fullMark),
    };
  });
}

export function aggregationLabel(method: AggregationMethod): string {
  switch (method) {
    case 'median':
      return 'میانه شرکت‌های صنعت';
    case 'mean':
      return 'میانگین شرکت‌های صنعت';
    case 'weightedMean':
      return 'میانگین وزنی شرکت‌های صنعت';
  }
}
