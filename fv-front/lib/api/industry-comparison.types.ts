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

export interface RadarAxis {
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

export interface RadarBasis {
  capital: 'book';
  capitalLabel: string;
  capitalNote: string;
  opMarginSource: string;
  cccSource: string;
  roicFormula: string;
  roeFormula: string;
}

export interface IndustryComparisonRadarResult {
  year: number;
  industryId: string;
  industryName: string;
  aggregation: AggregationMethod;
  aggregationLabel: string;
  axes: RadarAxis[];
  basis: RadarBasis;
  meta: {
    firmDataComplete: boolean;
    industryFirmCount: number;
    industryFirmsWithKpis: number;
    hasPriorYearBs: boolean;
  };
}

export interface IndustryComparisonRadarParams {
  year: number;
  aggregation?: AggregationMethod;
}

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

export interface IndustryComparisonGeResult {
  year: number;
  industryId: string;
  industryName: string;
  aggregation: AggregationMethod | string;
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
