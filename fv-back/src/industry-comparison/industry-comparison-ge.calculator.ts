/**
 * GE / McKinsey matrix (phase 1): single firm point
 *   X = competitive strength vs industry (from radar KPIs)
 *   Y = industry attractiveness (industry KPIs + year constants + sales growth)
 */

import {
  BetterDirection,
  RADAR_AXIS_DEFS,
  RadarAxisKey,
  RadarKpis,
  RadarUnit,
} from './industry-comparison.calculator';

export type GeBand = 'low' | 'mid' | 'high';
export type GeZone =
  | 'invest'
  | 'selective_growth'
  | 'selective'
  | 'harvest'
  | 'exit';

export interface GeScoreFactor {
  key: string;
  label: string;
  weight: number;
  raw: number | null;
  score: number | null;
  note?: string;
}

export interface GeStrengthFactor {
  key: RadarAxisKey;
  label: string;
  unit: RadarUnit;
  better: BetterDirection;
  firm: number | null;
  industry: number | null;
  score: number | null;
}

export interface IndustryYearConstantSnapshot {
  evSale: number | null;
  evOpProfit: number | null;
  inflationRate: number | null;
  leveredBeta: number | null;
  industryDe: number | null;
  loanRate: number | null;
  capitalGainPct: number | null;
}

export interface GeMatrixResult {
  year: number;
  industryId: string;
  industryName: string;
  aggregation: string;
  aggregationLabel: string;
  point: {
    name: string;
    competitiveStrength: number;
    marketAttractiveness: number;
    bubbleSize: number;
    fill: string;
  };
  strength: {
    score: number;
    band: GeBand;
    factors: GeStrengthFactor[];
  };
  attractiveness: {
    score: number;
    band: GeBand;
    factors: GeScoreFactor[];
  };
  cell: {
    strengthBand: GeBand;
    attractivenessBand: GeBand;
    zone: GeZone;
    zoneLabel: string;
    strategyTitle: string;
    strategyText: string;
  };
  meta: {
    firmRevenue: number | null;
    industryRevenue: number | null;
    industrySalesGrowthPct: number | null;
    industryFirmCount: number;
    industryFirmsWithKpis: number;
    hasIndustryYearConstant: boolean;
    hasPriorYearIndustrySales: boolean;
  };
  basis: {
    note: string;
    strengthNote: string;
    attractivenessNote: string;
  };
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function bandOf(score: number): GeBand {
  if (score < 100 / 3) return 'low';
  if (score < (200) / 3) return 'mid';
  return 'high';
}

function scaleForAxis(unit: RadarUnit, industry: number): number {
  const abs = Math.abs(industry);
  if (unit === 'days') return Math.max(abs * 0.25, 20);
  if (unit === 'ratio') return Math.max(abs * 0.25, 0.2);
  return Math.max(abs * 0.25, 4);
}

/** Map firm vs industry gap into 0–100 (50 ≈ parity). */
export function scoreStrengthFactor(
  firm: number | null,
  industry: number | null,
  better: BetterDirection,
  unit: RadarUnit,
): number | null {
  if (firm == null || industry == null) return null;
  if (!Number.isFinite(firm) || !Number.isFinite(industry)) return null;
  const gap = better === 'higher' ? firm - industry : industry - firm;
  const scale = scaleForAxis(unit, industry);
  return round1(clamp(50 + 50 * Math.tanh(gap / scale), 0, 100));
}

/** Map a raw metric to 0–100 around a midpoint (sigmoid-like via tanh). */
function scoreAroundMid(
  raw: number | null,
  mid: number,
  scale: number,
  higherBetter: boolean,
): number | null {
  if (raw == null || !Number.isFinite(raw)) return null;
  const gap = higherBetter ? raw - mid : mid - raw;
  return round1(clamp(50 + 50 * Math.tanh(gap / scale), 0, 100));
}

function weightedAverage(
  items: { weight: number; score: number }[],
): number | null {
  const valid = items.filter(
    (i) => i.weight > 0 && Number.isFinite(i.score),
  );
  if (valid.length === 0) return null;
  const w = valid.reduce((a, b) => a + b.weight, 0);
  if (w <= 0) return null;
  return round1(valid.reduce((a, b) => a + b.score * b.weight, 0) / w);
}

export function computeCompetitiveStrength(
  firm: RadarKpis,
  industry: RadarKpis,
): { score: number; factors: GeStrengthFactor[] } {
  const factors: GeStrengthFactor[] = RADAR_AXIS_DEFS.map((def) => {
    const f = firm[def.key];
    const ind = industry[def.key];
    return {
      key: def.key,
      label: def.label,
      unit: def.unit,
      better: def.better,
      firm: f,
      industry: ind,
      score: scoreStrengthFactor(f, ind, def.better, def.unit),
    };
  });

  const scores = factors
    .map((f) => f.score)
    .filter((s): s is number => s != null);
  const score =
    scores.length === 0
      ? 50
      : round1(scores.reduce((a, b) => a + b, 0) / scores.length);

  return { score, factors };
}

export function computeIndustrySalesGrowthPct(
  currentSales: number | null,
  priorSales: number | null,
): number | null {
  if (
    currentSales == null ||
    priorSales == null ||
    priorSales === 0 ||
    !Number.isFinite(currentSales) ||
    !Number.isFinite(priorSales)
  ) {
    return null;
  }
  return round1(((currentSales - priorSales) / Math.abs(priorSales)) * 100);
}

export function computeMarketAttractiveness(input: {
  industryKpis: RadarKpis;
  salesGrowthPct: number | null;
  constants: IndustryYearConstantSnapshot | null;
}): { score: number; factors: GeScoreFactor[] } {
  const { industryKpis, salesGrowthPct, constants } = input;

  const factors: GeScoreFactor[] = [
    {
      key: 'industryOpMargin',
      label: 'حاشیه عملیاتی صنعت',
      weight: 0.25,
      raw: industryKpis.opMargin,
      score: scoreAroundMid(industryKpis.opMargin, 12, 8, true),
      note: 'میانه/میانگین صنعت؛ مرجع حدود ۱۲٪',
    },
    {
      key: 'industryRoic',
      label: 'ROIC دفتری صنعت',
      weight: 0.2,
      raw: industryKpis.roic,
      score: scoreAroundMid(industryKpis.roic, 15, 10, true),
      note: 'مرجع حدود ۱۵٪',
    },
    {
      key: 'industryGrossMargin',
      label: 'حاشیه ناخالص صنعت',
      weight: 0.15,
      raw: industryKpis.grossMargin,
      score: scoreAroundMid(industryKpis.grossMargin, 25, 12, true),
    },
    {
      key: 'industrySalesGrowth',
      label: 'رشد فروش صنعت (YoY)',
      weight: 0.2,
      raw: salesGrowthPct,
      score: scoreAroundMid(salesGrowthPct, 8, 12, true),
      note: 'رشد مجموع فروش شرکت‌های نمونه نسبت به سال قبل',
    },
    {
      key: 'leveredBeta',
      label: 'ریسک سیستماتیک صنعت (Beta)',
      weight: 0.1,
      raw: constants?.leveredBeta ?? null,
      score: scoreAroundMid(constants?.leveredBeta ?? null, 1.1, 0.45, false),
      note: 'بتای پایین‌تر = جذابیت بالاتر',
    },
    {
      key: 'inflationRate',
      label: 'تورم صنعت/محیط',
      weight: 0.1,
      raw: constants?.inflationRate ?? null,
      score: scoreAroundMid(
        constants?.inflationRate ?? null,
        30,
        15,
        false,
      ),
      note: 'تورم بالاتر = جذابیت پایین‌تر',
    },
  ];

  const score =
    weightedAverage(
      factors
        .filter((f) => f.score != null)
        .map((f) => ({ weight: f.weight, score: f.score as number })),
    ) ?? 50;

  return { score, factors };
}

function zoneFor(attractiveness: GeBand, strength: GeBand): {
  zone: GeZone;
  zoneLabel: string;
  strategyTitle: string;
  strategyText: string;
  fill: string;
} {
  // Rows = attractiveness high/mid/low; cols = strength high/mid/low
  const key = `${attractiveness}_${strength}` as const;

  const map: Record<
    string,
    {
      zone: GeZone;
      zoneLabel: string;
      strategyTitle: string;
      strategyText: string;
      fill: string;
    }
  > = {
    high_high: {
      zone: 'invest',
      zoneLabel: 'سرمایه‌گذاری و رشد',
      strategyTitle: 'موقعیت ستاره — رشد و سرمایه‌گذاری',
      strategyText:
        'صنعت جذاب و توان رقابتی شرکت بالاست. اولویت با تخصیص سرمایه رشدی، حفظ مزیت و توسعه سهم بازار است.',
      fill: '#10b981',
    },
    high_mid: {
      zone: 'selective_growth',
      zoneLabel: 'رشد گزینشی',
      strategyTitle: 'رشد گزینشی — تقویت توان رقابتی',
      strategyText:
        'جذابیت صنعت بالاست اما توان شرکت متوسط است. سرمایه‌گذاری هدفمند روی شکاف‌های عملکردی (حاشیه، ROIC، CCC) توصیه می‌شود.',
      fill: '#34d399',
    },
    high_low: {
      zone: 'selective',
      zoneLabel: 'ساخت یا خروج گزینشی',
      strategyTitle: 'علامت سؤال — ساخت توان یا تمرکز محدود',
      strategyText:
        'بازار جذاب است ولی موقعیت رقابتی ضعیف است. یا باید برنامه ارتقای سریع توان اجرا شود، یا دامنه فعالیت محدود/بازبینی شود.',
      fill: '#f59e0b',
    },
    mid_high: {
      zone: 'selective',
      zoneLabel: 'حفظ و بهینه‌سازی',
      strategyTitle: 'حفظ موقعیت قوی در صنعت متوسط',
      strategyText:
        'توان رقابتی بالاست ولی جذابیت صنعت متوسط است. تمرکز روی بهره‌وری، جریان نقد و دفاع از حاشیه سود منطقی است.',
      fill: '#34d399',
    },
    mid_mid: {
      zone: 'selective',
      zoneLabel: 'مدیریت گزینشی',
      strategyTitle: 'موقعیت میانی — مدیریت گزینشی',
      strategyText:
        'نه صنعت بسیار جذاب است و نه توان شرکت ممتاز. پروژه‌های با بازده مشخص را جلو ببرید و از گسترش بدون مزیت پرهیز کنید.',
      fill: '#f59e0b',
    },
    mid_low: {
      zone: 'harvest',
      zoneLabel: 'برداشت / بازسازی',
      strategyTitle: 'بازسازی یا برداشت گزینشی',
      strategyText:
        'توان رقابتی پایین در صنعت با جذابیت متوسط است. اولویت با اصلاح هزینه، سرمایه در گردش و توقف طرح‌های کم‌بازده است.',
      fill: '#fb7185',
    },
    low_high: {
      zone: 'harvest',
      zoneLabel: 'دوشیدن / برداشت',
      strategyTitle: 'گاو شیرده — برداشت نقدینگی',
      strategyText:
        'توان شرکت بالاست اما صنعت کم‌جاذبه است. استراتژی غالب: حداکثرسازی جریان نقد، کنترل سرمایه‌گذاری جدید و انتقال منابع به فرصت‌های بهتر.',
      fill: '#f59e0b',
    },
    low_mid: {
      zone: 'harvest',
      zoneLabel: 'برداشت تدریجی',
      strategyTitle: 'برداشت تدریجی و کاهش تعهد سرمایه',
      strategyText:
        'جذابیت صنعت پایین و توان متوسط است. سرمایه‌گذاری جدید را محدود و روی حفظ نقدینگی تمرکز کنید.',
      fill: '#fb7185',
    },
    low_low: {
      zone: 'exit',
      zoneLabel: 'خروج / مهندسی مجدد',
      strategyTitle: 'موقعیت ضعیف — خروج یا مهندسی مجدد',
      strategyText:
        'هم صنعت کم‌جاذبه است و هم توان رقابتی پایین. گزینه اصلی: کاهش شدید تعهد سرمایه، واگذاری، یا بازطراحی اساسی مدل کسب‌وکار.',
      fill: '#ef4444',
    },
  };

  return map[key] ?? map.mid_mid;
}

export function buildGeMatrixResult(input: {
  year: number;
  industryId: string;
  industryName: string;
  aggregation: string;
  aggregationLabel: string;
  firmKpis: RadarKpis;
  industryKpis: RadarKpis;
  priorIndustrySales: number | null;
  constants: IndustryYearConstantSnapshot | null;
  industryFirmCount: number;
  industryFirmsWithKpis: number;
}): GeMatrixResult {
  const strength = computeCompetitiveStrength(
    input.firmKpis,
    input.industryKpis,
  );
  const salesGrowthPct = computeIndustrySalesGrowthPct(
    input.industryKpis.sale,
    input.priorIndustrySales,
  );
  const attractiveness = computeMarketAttractiveness({
    industryKpis: input.industryKpis,
    salesGrowthPct,
    constants: input.constants,
  });

  const strengthBand = bandOf(strength.score);
  const attractivenessBand = bandOf(attractiveness.score);
  const cellMeta = zoneFor(attractivenessBand, strengthBand);

  const firmRevenue = input.firmKpis.sale;
  const industryRevenue = input.industryKpis.sale;
  const bubbleSize = Math.max(
    80,
    Math.min(
      420,
      firmRevenue != null && firmRevenue > 0
        ? Math.sqrt(firmRevenue) / 50
        : 180,
    ),
  );

  return {
    year: input.year,
    industryId: input.industryId,
    industryName: input.industryName,
    aggregation: input.aggregation,
    aggregationLabel: input.aggregationLabel,
    point: {
      name: 'شرکت ما',
      competitiveStrength: strength.score,
      marketAttractiveness: attractiveness.score,
      bubbleSize: round1(bubbleSize),
      fill: cellMeta.fill,
    },
    strength: {
      score: strength.score,
      band: strengthBand,
      factors: strength.factors,
    },
    attractiveness: {
      score: attractiveness.score,
      band: attractivenessBand,
      factors: attractiveness.factors,
    },
    cell: {
      strengthBand,
      attractivenessBand,
      zone: cellMeta.zone,
      zoneLabel: cellMeta.zoneLabel,
      strategyTitle: cellMeta.strategyTitle,
      strategyText: cellMeta.strategyText,
    },
    meta: {
      firmRevenue,
      industryRevenue,
      industrySalesGrowthPct: salesGrowthPct,
      industryFirmCount: input.industryFirmCount,
      industryFirmsWithKpis: input.industryFirmsWithKpis,
      hasIndustryYearConstant: Boolean(input.constants),
      hasPriorYearIndustrySales: input.priorIndustrySales != null,
    },
    basis: {
      note: 'فاز ۱: یک نقطه برای کل شرکت در صنعت فعال (بدون تفکیک محصول/SBU).',
      strengthNote:
        'توان رقابتی = میانگین امتیاز فاصله شرکت نسبت به تجمیع صنعت روی محورهای رادار (حاشیه، ROIC، گردش سرمایه، ROE، CCC).',
      attractivenessNote:
        'جذابیت صنعت = ترکیب وزنی حاشیه/بازده صنعت، رشد فروش YoY، بتای اهرمی و تورم از ثابت‌های سالانه صنعت.',
    },
  };
}
