const RF_RATE = 0.38;
const FIRM_TAX_SHIELD = 0.225;

export interface PnlYearData {
  revenue: number;
  cogs: number;
  opProfit: number;
  taxRate: number;
}

export interface BsYearData {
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
}

export interface IndustryConstants {
  evSale: number;
  evOpProfit: number;
  inflationRate: number;
  leveredBeta: number;
  industryDe: number;
  industryTaxRate: number;
  capitalGainPct: number;
}

export interface AnalysisRowDto {
  key: string;
  label: string;
  unit: 'millionRial' | 'percent' | 'ratio' | 'days';
  yearly?: Record<number, number>;
  result?: number;
  value?: number;
  highlight?: boolean;
}

export interface FinancialAnalysisResult {
  pnlRows: AnalysisRowDto[];
  financialStructure: AnalysisRowDto[];
  enterpriseValue: AnalysisRowDto[];
  roic: AnalysisRowDto[];
  wacc: AnalysisRowDto[];
  economicProfit: AnalysisRowDto[];
  ccc: AnalysisRowDto[];
}

function avg(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

function roundMoney(n: number): number {
  return Math.round(n * 100) / 100;
}

function roundRatio(n: number): number {
  return Math.round(n * 10000) / 10000;
}

function roundPercent(n: number): number {
  return Math.round(n * 100) / 100;
}

function roundDays(n: number): number {
  return Math.round(n * 100) / 100;
}

export function computeFinancialAnalysis(input: {
  selectedYears: number[];
  referenceYear: number;
  pnlByYear: Map<number, PnlYearData>;
  bsByYear: Map<number, BsYearData>;
  constants: IndustryConstants;
  loanRatePct: number;
}): FinancialAnalysisResult {
  const { selectedYears, referenceYear, pnlByYear, bsByYear, constants, loanRatePct } =
    input;

  const refPnl = pnlByYear.get(referenceYear)!;

  const pnlRows: AnalysisRowDto[] = [
    {
      key: 'sale',
      label: 'Sale',
      unit: 'millionRial',
      yearly: Object.fromEntries(
        selectedYears.map((y) => [y, roundMoney(pnlByYear.get(y)!.revenue)]),
      ),
    },
    {
      key: 'cogs',
      label: 'COGS',
      unit: 'millionRial',
      yearly: Object.fromEntries(
        selectedYears.map((y) => [y, roundMoney(pnlByYear.get(y)!.cogs)]),
      ),
    },
    {
      key: 'opProfit',
      label: 'OP Profit',
      unit: 'millionRial',
      yearly: Object.fromEntries(
        selectedYears.map((y) => [y, roundMoney(pnlByYear.get(y)!.opProfit)]),
      ),
    },
    {
      key: 'taxRate',
      label: 'Tax Rate',
      unit: 'percent',
      yearly: Object.fromEntries(
        selectedYears.map((y) => [y, roundPercent(pnlByYear.get(y)!.taxRate)]),
      ),
    },
  ];

  const cashYearly: Record<number, number> = {};
  const opwcYearly: Record<number, number> = {};
  const opInvYearly: Record<number, number> = {};
  const nonopInvYearly: Record<number, number> = {};
  const otherdebtYearly: Record<number, number> = {};
  const loanYearly: Record<number, number> = {};

  for (const y of selectedYears) {
    const bs = bsByYear.get(y)!;
    cashYearly[y] = roundMoney(bs.cashAndEquivalent);
    opwcYearly[y] = roundMoney(
      bs.operationalReceivables +
        bs.inventory +
        bs.prePayment -
        bs.operationalPayables -
        bs.preReceived,
    );
    opInvYearly[y] = roundMoney(bs.longTermInvestments);
    nonopInvYearly[y] = roundMoney(
      bs.investments + bs.nonOperationalReceivables,
    );
    otherdebtYearly[y] = roundMoney(
      bs.nonOperationalPayables + bs.otherDebt,
    );
    loanYearly[y] = roundMoney(bs.loan);
  }

  const avgCash = avg(selectedYears.map((y) => cashYearly[y]));
  const avgOpwc = avg(selectedYears.map((y) => opwcYearly[y]));
  const avgNonopInv = avg(selectedYears.map((y) => nonopInvYearly[y]));
  const avgOtherdebt = avg(selectedYears.map((y) => otherdebtYearly[y]));
  const avgLoan = avg(selectedYears.map((y) => loanYearly[y]));

  const evSale = constants.evSale * refPnl.revenue;
  const evOpProfit = constants.evOpProfit * refPnl.opProfit;
  const expectedEv = (evSale + evOpProfit) / 2;
  const opInvestmentsResult = expectedEv - avgOpwc;
  const equityResult =
    avgCash + avgOpwc + opInvestmentsResult + avgNonopInv - avgLoan - avgOtherdebt;

  const financialStructure: AnalysisRowDto[] = [
    {
      key: 'cash',
      label: 'Cash',
      unit: 'millionRial',
      yearly: cashYearly,
      result: roundMoney(avgCash),
    },
    {
      key: 'opWorkingCapital',
      label: 'OPworkingCapital',
      unit: 'millionRial',
      yearly: opwcYearly,
      result: roundMoney(avgOpwc),
    },
    {
      key: 'opInvestments',
      label: 'OpInvestments',
      unit: 'millionRial',
      yearly: opInvYearly,
      result: roundMoney(opInvestmentsResult),
    },
    {
      key: 'nonopInvestments',
      label: 'NonopInvestments',
      unit: 'millionRial',
      yearly: nonopInvYearly,
      result: roundMoney(avgNonopInv),
    },
    {
      key: 'otherdebt',
      label: 'otherdebt',
      unit: 'millionRial',
      yearly: otherdebtYearly,
      result: roundMoney(avgOtherdebt),
    },
    {
      key: 'equity',
      label: 'Equity',
      unit: 'millionRial',
      result: roundMoney(equityResult),
    },
    {
      key: 'loan',
      label: 'Loan',
      unit: 'millionRial',
      yearly: loanYearly,
      result: roundMoney(avgLoan),
    },
  ];

  const enterpriseValue: AnalysisRowDto[] = [
    {
      key: 'evSaleMultiple',
      label: 'EV/SALE',
      unit: 'ratio',
      value: roundRatio(constants.evSale),
    },
    {
      key: 'evSale',
      label: 'EV',
      unit: 'millionRial',
      value: roundMoney(evSale),
    },
    {
      key: 'evOpProfitMultiple',
      label: 'EV/OpProfit',
      unit: 'ratio',
      value: roundRatio(constants.evOpProfit),
    },
    {
      key: 'evOpProfit',
      label: 'EV',
      unit: 'millionRial',
      value: roundMoney(evOpProfit),
    },
    {
      key: 'expectedEv',
      label: 'Expected EV',
      unit: 'millionRial',
      value: roundMoney(expectedEv),
      highlight: true,
    },
  ];

  const taxDec = refPnl.taxRate / 100;
  const nopat = refPnl.opProfit * (1 - taxDec);
  const roicPct = (nopat / expectedEv) * 100;
  const cgDec = constants.capitalGainPct / 100;
  const capitalGainAddedValue =
    (cgDec * 2 * opInvestmentsResult) / (2 + cgDec);
  const adjRoicPct = ((nopat + capitalGainAddedValue) / expectedEv) * 100;

  const roic: AnalysisRowDto[] = [
    {
      key: 'roicPct',
      label: 'ROIC %',
      unit: 'percent',
      value: roundPercent(roicPct),
    },
    {
      key: 'capitalGainPct',
      label: 'Capital Gain %',
      unit: 'percent',
      value: roundPercent(constants.capitalGainPct),
    },
    {
      key: 'capitalGainAddedValue',
      label: 'Capital Gain Added Value',
      unit: 'millionRial',
      value: roundMoney(capitalGainAddedValue),
    },
    {
      key: 'adjRoicPct',
      label: 'adj ROIC',
      unit: 'percent',
      value: roundPercent(adjRoicPct),
      highlight: true,
    },
  ];

  const industryDeDec = constants.industryDe / 100;
  const industryTaxDec = constants.industryTaxRate / 100;
  const unleveredBeta =
    constants.leveredBeta / (1 + industryDeDec * (1 - industryTaxDec));
  const firmDeRatio = avgLoan / equityResult;
  const firmBeta =
    unleveredBeta * (1 + firmDeRatio * (1 - FIRM_TAX_SHIELD));
  const rmDec = constants.inflationRate / 100;
  const loanShare = avgLoan / (avgLoan + equityResult);
  const equityExpectedReturn = RF_RATE + firmBeta * (rmDec - RF_RATE);
  const waccDec =
    loanShare * RF_RATE * (1 - taxDec) +
    (1 - loanShare) * equityExpectedReturn;

  const wacc: AnalysisRowDto[] = [
    {
      key: 'leveredBeta',
      label: 'Levered Beta',
      unit: 'ratio',
      value: roundRatio(constants.leveredBeta),
    },
    {
      key: 'industryDe',
      label: 'Industry D/E',
      unit: 'percent',
      value: roundPercent(constants.industryDe),
    },
    {
      key: 'industryTaxRate',
      label: 'industry Tax Rate',
      unit: 'percent',
      value: roundPercent(constants.industryTaxRate),
    },
    {
      key: 'unleveredBeta',
      label: 'unleveredBeta',
      unit: 'ratio',
      value: roundRatio(unleveredBeta),
    },
    {
      key: 'firmDe',
      label: 'Firm D/E',
      unit: 'percent',
      value: roundPercent(firmDeRatio * 100),
    },
    {
      key: 'firmBeta',
      label: 'Firm Beta',
      unit: 'ratio',
      value: roundRatio(firmBeta),
    },
    {
      key: 'rf',
      label: 'rf',
      unit: 'percent',
      value: roundPercent(RF_RATE * 100),
    },
    {
      key: 'rm',
      label: 'Rm',
      unit: 'percent',
      value: roundPercent(constants.inflationRate),
    },
    {
      key: 'loanShare',
      label: 'LoanShare',
      unit: 'percent',
      value: roundPercent(loanShare * 100),
    },
    {
      key: 'equityExpectedReturn',
      label: 'Equity ExpectedReturn',
      unit: 'percent',
      value: roundPercent(equityExpectedReturn * 100),
      highlight: true,
    },
    {
      key: 'wacc',
      label: 'Wacc',
      unit: 'percent',
      value: roundPercent(waccDec * 100),
      highlight: true,
    },
  ];

  const adjRoicDec = adjRoicPct / 100;
  const economicProfit = expectedEv * (adjRoicDec - waccDec);
  const loanRateDec = loanRatePct / 100;
  const roeDec =
    adjRoicDec + firmDeRatio * (adjRoicDec - loanRateDec * (1 - taxDec));

  const economicProfitRows: AnalysisRowDto[] = [
    {
      key: 'economicProfit',
      label: 'Economic Profit',
      unit: 'millionRial',
      value: roundMoney(economicProfit),
      highlight: true,
    },
    {
      key: 'roe',
      label: 'ROE',
      unit: 'percent',
      value: roundPercent(roeDec * 100),
      highlight: true,
    },
  ];

  const avgInventory = avg(selectedYears.map((y) => bsByYear.get(y)!.inventory));
  const avgNetReceivables = avg(
    selectedYears.map(
      (y) =>
        bsByYear.get(y)!.operationalReceivables -
        bsByYear.get(y)!.preReceived,
    ),
  );
  const avgNetPayables = avg(
    selectedYears.map(
      (y) =>
        bsByYear.get(y)!.operationalPayables -
        bsByYear.get(y)!.prePayment,
    ),
  );

  const dio = 365 / (refPnl.cogs / avgInventory);
  const dso = 365 / (refPnl.revenue / avgNetReceivables);
  const dpo = 365 / (refPnl.cogs / avgNetPayables);
  const ccc = dso + dio - dpo;

  const cccRows: AnalysisRowDto[] = [
    { key: 'dio', label: 'DIO', unit: 'days', value: roundDays(dio) },
    { key: 'dso', label: 'DSO', unit: 'days', value: roundDays(dso) },
    { key: 'dpo', label: 'DPO', unit: 'days', value: roundDays(dpo) },
    {
      key: 'ccc',
      label: 'CCC',
      unit: 'days',
      value: roundDays(ccc),
      highlight: true,
    },
  ];

  return {
    pnlRows,
    financialStructure,
    enterpriseValue,
    roic,
    wacc,
    economicProfit: economicProfitRows,
    ccc: cccRows,
  };
}
