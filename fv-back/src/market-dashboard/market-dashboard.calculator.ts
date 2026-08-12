/**
 * Industry-glance KPIs — aligned with Power BI DAX measures.
 *
 * Balance-sheet measures use AVGBSvalue =
 *   (SUM(current year(s)) + SUM(prior year(s) via SAMEPERIODLASTYEAR)) / 2
 *
 * MarketCap = EquityValue / 1e6 (Excel rials → same scale as BS/PnL).
 */

export const EQUITY_VALUE_TO_BS_SCALE = 1_000_000;

export interface BsLine {
  layer1: string;
  layer2: string;
  layer3: string;
  accountTitle: string;
  value: number;
}

export interface PnlLine {
  layer1: string;
  layer2: string;
  accountTitle: string;
  value: number;
}

export interface GlanceKpis {
  marketCap: number | null;
  bookEquity: number | null;
  investedCapitalMarket: number | null;
  investedCapitalBook: number | null;
  sale: number | null;
  opProfit: number | null;
  netIncome: number | null;
  loan: number | null;
  debtToEquity: number | null;
  priceToBook: number | null;
  opValueToSale: number | null;
  opValueToOpProfit: number | null;
}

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

/** Power BI AVGBSvalue for a لایه 3 filter. */
function avgLayer3(
  currentLines: BsLine[],
  priorLines: BsLine[],
  layer3: string,
): number {
  return (sumLayer3(currentLines, layer3) + sumLayer3(priorLines, layer3)) / 2;
}

export function computeGlanceKpis(
  currentBs: BsLine[],
  priorBs: BsLine[],
  pnlLines: PnlLine[],
  equityValueRaw: number | null,
): GlanceKpis {
  const hasBs = currentBs.length > 0 || priorBs.length > 0;
  const hasPnl = pnlLines.length > 0;

  const avg = (layer3: string) => avgLayer3(currentBs, priorBs, layer3);

  // Equity uses لایه 3 = حقوق مالکانه (includes سود سهام پیشنهادی under بدهی)
  const bookEquity = avg('حقوق مالکانه');
  const loan = avg('تسهیلات');
  const cash = avg('وجوه نقد');

  const opWorkingCapital =
    avg('دارایی جاری عملیاتی') - avg('بدهی جاری عملیاتی');
  const opFixedAsset =
    avg('دارایی غیر جاری عملیاتی') - avg('بدهی غیر جاری عملیاتی');
  const investedCapitalBook = opFixedAsset + opWorkingCapital;

  const otherAssets =
    avg('دارایی جاری غیر عملیاتی') + avg('دارایی غیر جاری غیر عملیاتی');
  const otherResources =
    avg('تامین مالی') +
    avg('بدهی جاری غیر عملیاتی') +
    avg('بدهی غیر جاری غیر عملیاتی');

  const sale = sum(
    pnlLines.filter((r) => r.accountTitle === 'فروش').map((r) => r.value),
  );
  const opCosts = sum(
    pnlLines
      .filter((r) => r.layer2 === 'هزینه عملیاتی')
      .map((r) => r.value),
  );
  const opProfit = sale + opCosts;
  const netIncome = sum(pnlLines.map((r) => r.value));

  const marketCap =
    equityValueRaw == null ? null : equityValueRaw / EQUITY_VALUE_TO_BS_SCALE;

  const investedCapitalMarket =
    marketCap == null
      ? null
      : loan + otherResources + marketCap - cash - otherAssets;

  return {
    marketCap,
    bookEquity: hasBs ? bookEquity : null,
    investedCapitalMarket,
    investedCapitalBook: hasBs ? investedCapitalBook : null,
    sale: hasPnl ? sale : null,
    opProfit: hasPnl ? opProfit : null,
    netIncome: hasPnl ? netIncome : null,
    loan: hasBs ? loan : null,
    debtToEquity:
      marketCap == null || !hasBs ? null : ratio(loan, marketCap),
    priceToBook:
      marketCap == null || !hasBs ? null : ratio(marketCap, bookEquity),
    opValueToSale:
      investedCapitalMarket == null || !hasPnl
        ? null
        : ratio(investedCapitalMarket, sale),
    opValueToOpProfit:
      investedCapitalMarket == null || !hasPnl
        ? null
        : ratio(investedCapitalMarket, opProfit),
  };
}
