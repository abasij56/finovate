/**
 * Ops return & productivity KPIs — aligned with Power BI page
 * «بازده و بهره‌وری عملیات».
 *
 * BS averages use AVGBSvalue = (current + SAMEPERIODLASTYEAR) / 2.
 * CCC working-capital accounts filter by سرفصل (accountTitle).
 *
 *   DIO = 365 / (COGS / Inventory)
 *   DSO = 365/(Sale/Receivables) - 365/(Sale/PreReceived)
 *   DPO = 365/(COGS/Payables) - 365/(COGS/PrePaid)
 *   CCC = DIO + DSO - DPO
 *   InvestedCapitalMarketValue = loan + OtherResources + MarketCap - cash - OtherAssets
 *   OPmargin = OPprofit / Sale
 *   MvInvestedCapitalTurnOver = Sale / InvestedCapitalMarketValue
 *   Re = RF + Indabeta * (RM - RF)
 *   taxrate = tax / PBT ; PBT = netIncome - tax
 *   ROIC = OPmargin * MvInvestedCapitalTurnOver * (1 + taxrate)
 */

import {
  BsLine,
  EQUITY_VALUE_TO_BS_SCALE,
  PnlLine,
} from './market-dashboard.calculator';

export interface OpsProductivityKpis {
  dio: number | null;
  dso: number | null;
  dpo: number | null;
  ccc: number | null;
  investedCapitalMarket: number | null;
  sale: number | null;
  opProfit: number | null;
  opMargin: number | null;
  mvInvestedCapitalTurnover: number | null;
  /** CAPM equity expected return (Re) — ratio 0–1+ */
  expectedEquityReturn: number | null;
  /** ROIC from operations — ratio */
  roic: number | null;
}

export interface OpsProductivityTrendPoint {
  shamsiYear: number;
  roic: number | null;
  opMargin: number | null;
  mvInvestedCapitalTurnover: number | null;
}

/** Exact Excel/PBI سرفصل strings (ZWNJ \u200c where present in source data). */
const ACCOUNT = {
  inventory: 'موجودی مواد و کالا',
  receivables: 'دریافتنی\u200cهای تجاری و سایر دریافتنی\u200cها',
  prePaid: 'پیش پرداخت\u200cها',
  preReceived: 'پیش دریافت\u200cها',
  payables: 'پرداختنی\u200cهای تجاری و سایر پرداختنی\u200cها',
  cogs: 'بهای تمام شده کالای فروش رفته',
  tax: 'مالیات',
  sale: 'فروش',
} as const;

function sum(nums: number[]): number {
  return nums.reduce((a, b) => a + b, 0);
}

function ratio(num: number, den: number): number | null {
  if (den === 0) return null;
  return num / den;
}

function sumLayer3(lines: BsLine[], layer3: string): number {
  return sum(lines.filter((r) => r.layer3 === layer3).map((r) => r.value));
}

function avgLayer3(
  currentLines: BsLine[],
  priorLines: BsLine[],
  layer3: string,
): number {
  return (sumLayer3(currentLines, layer3) + sumLayer3(priorLines, layer3)) / 2;
}

function sumAccount(lines: BsLine[], accountTitle: string): number {
  return sum(
    lines.filter((r) => r.accountTitle === accountTitle).map((r) => r.value),
  );
}

function avgAccount(
  currentLines: BsLine[],
  priorLines: BsLine[],
  accountTitle: string,
): number {
  return (
    (sumAccount(currentLines, accountTitle) +
      sumAccount(priorLines, accountTitle)) /
    2
  );
}

/** 365 / (flow / stock); returns null if either side invalid for turnover. */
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

export function computeOpsProductivityKpis(input: {
  currentBs: BsLine[];
  priorBs: BsLine[];
  pnlLines: PnlLine[];
  equityValueRaw: number | null;
  /** SUM(Beta[Beta]) for selected industry×year scope */
  indaBeta: number | null;
  /** SUM(Rates[RiskFreeRate]) */
  riskFreeRate: number | null;
  /** SUM(Rates[Inflation]) */
  inflationRate: number | null;
}): OpsProductivityKpis {
  const {
    currentBs,
    priorBs,
    pnlLines,
    equityValueRaw,
    indaBeta,
    riskFreeRate,
    inflationRate,
  } = input;

  const hasBs = currentBs.length > 0 || priorBs.length > 0;
  const hasPnl = pnlLines.length > 0;
  const avg = (layer3: string) => avgLayer3(currentBs, priorBs, layer3);
  const avgAcc = (title: string) => avgAccount(currentBs, priorBs, title);

  const loan = avg('تسهیلات');
  const cash = avg('وجوه نقد');
  const otherAssets =
    avg('دارایی جاری غیر عملیاتی') + avg('دارایی غیر جاری غیر عملیاتی');
  const otherResources =
    avg('تامین مالی') +
    avg('بدهی جاری غیر عملیاتی') +
    avg('بدهی غیر جاری غیر عملیاتی');

  const marketCap =
    equityValueRaw == null ? null : equityValueRaw / EQUITY_VALUE_TO_BS_SCALE;

  const investedCapitalMarket =
    marketCap == null
      ? null
      : loan + otherResources + marketCap - cash - otherAssets;

  const sale = sum(
    pnlLines
      .filter((r) => r.accountTitle === ACCOUNT.sale)
      .map((r) => r.value),
  );
  const opIncome = sum(
    pnlLines
      .filter((r) => r.layer2 === 'درآمد عملیاتی')
      .map((r) => r.value),
  );
  const opCost = sum(
    pnlLines
      .filter((r) => r.layer2 === 'هزینه عملیاتی')
      .map((r) => r.value),
  );
  const opProfit = opIncome + opCost;
  const income = sum(
    pnlLines.filter((r) => r.layer1 === 'درآمد').map((r) => r.value),
  );
  const cost = sum(
    pnlLines.filter((r) => r.layer1 === 'هزینه').map((r) => r.value),
  );
  const netIncome = income + cost;
  // PBI: COGS = -CALCULATE(PLValue, سرفصل="بهای تمام شده...")
  const cogs = -sum(
    pnlLines
      .filter((r) => r.accountTitle === ACCOUNT.cogs)
      .map((r) => r.value),
  );
  const tax = sum(
    pnlLines
      .filter((r) => r.accountTitle === ACCOUNT.tax)
      .map((r) => r.value),
  );

  const inventory = avgAcc(ACCOUNT.inventory);
  const receivables = avgAcc(ACCOUNT.receivables);
  const preReceived = avgAcc(ACCOUNT.preReceived);
  const payables = avgAcc(ACCOUNT.payables);
  const prePaid = avgAcc(ACCOUNT.prePaid);

  const dio =
    hasBs && hasPnl ? daysOutstanding(cogs, inventory) : null;
  const dso =
    hasBs && hasPnl
      ? subDays(
          daysOutstanding(sale, receivables),
          daysOutstanding(sale, preReceived),
        )
      : null;
  const dpo =
    hasBs && hasPnl
      ? subDays(
          daysOutstanding(cogs, payables),
          daysOutstanding(cogs, prePaid),
        )
      : null;
  const ccc =
    dio == null && dso == null && dpo == null
      ? null
      : (dio ?? 0) + (dso ?? 0) - (dpo ?? 0);

  const opMargin = hasPnl ? ratio(opProfit, sale) : null;
  const mvInvestedCapitalTurnover =
    investedCapitalMarket == null || !hasPnl
      ? null
      : ratio(sale, investedCapitalMarket);

  const pbt = hasPnl ? netIncome - tax : null;
  const taxRate =
    pbt == null || pbt === 0 || !hasPnl ? null : ratio(tax, pbt);

  const roic =
    opMargin == null ||
    mvInvestedCapitalTurnover == null ||
    taxRate == null
      ? null
      : opMargin * mvInvestedCapitalTurnover * (1 + taxRate);

  const expectedEquityReturn =
    riskFreeRate == null || inflationRate == null || indaBeta == null
      ? null
      : riskFreeRate + indaBeta * (inflationRate - riskFreeRate);

  return {
    dio,
    dso,
    dpo,
    ccc,
    investedCapitalMarket: hasBs ? investedCapitalMarket : null,
    sale: hasPnl ? sale : null,
    opProfit: hasPnl ? opProfit : null,
    opMargin,
    mvInvestedCapitalTurnover,
    expectedEquityReturn,
    roic,
  };
}
