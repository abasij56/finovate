/**
 * P&L KPIs aligned with Power BI measures on «سود آوری و فروش»:
 *   Sale = CALCULATE(PLValue, سرفصل="فروش")
 *   OPincome = CALCULATE(PLValue, لایه 2="درآمد عملیاتی")
 *   OPcost = CALCULATE(PLValue, لایه 2="هزینه عملیاتی")
 *   OPprofit = OPincome + OPcost
 *   Income = CALCULATE(PLValue, لایه 1="درآمد")
 *   cost = CALCULATE(PLValue, لایه 1="هزینه")
 *   netIncome = Income + cost
 *   OPmargin = OPprofit / Sale
 *   netmargin = netIncome / Sale
 */

export interface PnlLine {
  layer1: string;
  layer2: string;
  accountTitle: string;
  value: number;
}

export interface SalesProfitabilityKpis {
  sale: number | null;
  opProfit: number | null;
  netIncome: number | null;
  opMargin: number | null;
  netMargin: number | null;
}

export interface SalesProfitabilityTrendPoint {
  shamsiYear: number;
  sale: number;
  opProfit: number;
  netIncome: number;
}

function sum(nums: number[]): number {
  return nums.reduce((a, b) => a + b, 0);
}

function ratio(num: number, den: number): number | null {
  if (den === 0) return null;
  return num / den;
}

export function computeSalesProfitabilityKpis(
  lines: PnlLine[],
): SalesProfitabilityKpis {
  if (lines.length === 0) {
    return {
      sale: null,
      opProfit: null,
      netIncome: null,
      opMargin: null,
      netMargin: null,
    };
  }

  const sale = sum(
    lines.filter((r) => r.accountTitle === 'فروش').map((r) => r.value),
  );
  const opIncome = sum(
    lines
      .filter((r) => r.layer2 === 'درآمد عملیاتی')
      .map((r) => r.value),
  );
  const opCost = sum(
    lines
      .filter((r) => r.layer2 === 'هزینه عملیاتی')
      .map((r) => r.value),
  );
  const income = sum(
    lines.filter((r) => r.layer1 === 'درآمد').map((r) => r.value),
  );
  const cost = sum(
    lines.filter((r) => r.layer1 === 'هزینه').map((r) => r.value),
  );

  const opProfit = opIncome + opCost;
  const netIncome = income + cost;

  return {
    sale,
    opProfit,
    netIncome,
    opMargin: ratio(opProfit, sale),
    netMargin: ratio(netIncome, sale),
  };
}
