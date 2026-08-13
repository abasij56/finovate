import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Calculator,
  Loader2,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { aiApi } from "../lib/api/ai.api";
import { financialAnalysisApi } from "../lib/api/financial-analysis.api";
import { FinancialAnalysisResult } from "../lib/api/financial-analysis.types";
import { ApiError } from "../lib/api/types";
import {
  ScenarioAssumptions,
  ScenarioOutputs,
  computeScenario,
  pickRowValue,
  SCENARIO_FORMULA_VERSION,
} from "../lib/scenario-engine/calculator";
import { toPersianDigits } from "../types";
import ActiveIndustryBanner from "./ActiveIndustryBanner";
import { SearchableSelect } from "./SearchableSelect";

type FieldKey = keyof ScenarioAssumptions;

interface FieldDef {
  key: FieldKey;
  label: string;
  unit: "money" | "percent" | "days" | "ratio";
  starred?: boolean;
  hint?: string;
  min?: number;
  max?: number;
  step?: number;
  advanced?: boolean;
}

const PRIMARY_FIELDS: FieldDef[] = [
  {
    key: "sale",
    label: "فروش (Sale)",
    unit: "money",
    min: 0,
    step: 1000,
  },
  {
    key: "grossMarginPct",
    label: "حاشیه سود ناخالص",
    unit: "percent",
    min: 0,
    max: 100,
    step: 0.1,
  },
  {
    key: "sgaMarginPct",
    label: "حاشیه هزینه عملیاتی (SG&A)",
    unit: "percent",
    starred: true,
    hint: "در وضعیت فعلی از اختلاف حاشیه ناخالص و عملیاتی محاسبه می‌شود و ممکن است معادل دقیق SG&A حسابداری نباشد.",
    min: 0,
    max: 100,
    step: 0.01,
  },
  {
    key: "dio",
    label: "DIO",
    unit: "days",
    min: 0,
    max: 400,
    step: 1,
  },
  {
    key: "dso",
    label: "DSO",
    unit: "days",
    min: 0,
    max: 400,
    step: 1,
  },
  {
    key: "dpo",
    label: "DPO",
    unit: "days",
    min: 0,
    max: 400,
    step: 1,
  },
  {
    key: "loanRatePct",
    label: "نرخ هزینه بدهی (Kd)",
    unit: "percent",
    starred: true,
    hint: "مقدار اولیه از تنظیمات صنعت و سال مالی است. در WACC از همین نرخ استفاده می‌شود (نه نرخ بدون ریسک).",
    min: 0,
    max: 100,
    step: 0.1,
  },
  {
    key: "targetDe",
    label: "نسبت هدف D/E",
    unit: "ratio",
    starred: true,
    hint: "ساختار سرمایه هدف سناریو. مقدار اولیه از ساختار فعلی سازمان محاسبه شده است.",
    min: 0,
    max: 5,
    step: 0.05,
  },
];

const ADVANCED_FIELDS: FieldDef[] = [
  {
    key: "netOperatingFixedAssets",
    label: "خالص دارایی ثابت عملیاتی",
    unit: "money",
    starred: true,
    hint: "تا زمان نهایی‌شدن تعریف حسابداری، مقدار موقت از میانگین سرمایه‌گذاری‌های بلندمدت عملیاتی گرفته می‌شود.",
    min: 0,
    step: 1000,
    advanced: true,
  },
  {
    key: "taxRatePct",
    label: "نرخ مالیات",
    unit: "percent",
    min: 0,
    max: 100,
    step: 0.1,
    advanced: true,
  },
  {
    key: "rfPct",
    label: "نرخ بدون ریسک (Rf)",
    unit: "percent",
    min: 0,
    max: 100,
    step: 0.1,
    advanced: true,
  },
  {
    key: "rmPct",
    label: "بازده مورد انتظار بازار (Rm)",
    unit: "percent",
    starred: true,
    hint: "تا زمان تعریف مستقل، موقتاً برابر نرخ تورم صنعت/سال است.",
    min: 0,
    max: 200,
    step: 0.1,
    advanced: true,
  },
  {
    key: "leveredBeta",
    label: "بتای اهرمی صنعت",
    unit: "ratio",
    min: 0,
    max: 5,
    step: 0.01,
    advanced: true,
  },
  {
    key: "industryDePct",
    label: "D/E صنعت",
    unit: "percent",
    min: 0,
    max: 500,
    step: 0.1,
    advanced: true,
  },
  {
    key: "industryTaxRatePct",
    label: "نرخ مالیات صنعت",
    unit: "percent",
    min: 0,
    max: 100,
    step: 0.1,
    advanced: true,
  },
  {
    key: "capitalGainPct",
    label: "Capital Gain %",
    unit: "percent",
    min: 0,
    max: 100,
    step: 0.1,
    advanced: true,
  },
];

function snapshotForAi(
  label: string,
  a: ScenarioAssumptions,
  o: ScenarioOutputs,
) {
  return {
    برچسب: label,
    ورودی: {
      فروش: a.sale,
      حاشیه_ناخالص_درصد: a.grossMarginPct,
      حاشیه_SGA_درصد: a.sgaMarginPct,
      DIO: a.dio,
      DSO: a.dso,
      DPO: a.dpo,
      نرخ_هزینه_بدهی_درصد: a.loanRatePct,
      نسبت_هدف_DE: a.targetDe,
      نرخ_مالیات_درصد: a.taxRatePct,
      دارایی_ثابت_عملیاتی: a.netOperatingFixedAssets,
      Capital_Gain_درصد: a.capitalGainPct,
      Rf_درصد: a.rfPct,
      Rm_درصد: a.rmPct,
    },
    خروجی: {
      حاشیه_عملیاتی_درصد: o.opMarginPct,
      NOPAT: o.nopat,
      سرمایه_در_گردش: o.opWorkingCapital,
      تغییر_سرمایه_در_گردش: o.changeInOpwc,
      جریان_نقد_پس_از_WC: o.operatingCashFlowAfterWc,
      سرمایه_به_کارگرفته_شده: o.averageInvestedCapital,
      ROIC_درصد: o.roicPct,
      adj_ROIC_درصد: o.adjRoicPct,
      WACC_درصد: o.waccPct,
      هزینه_سهام_درصد: o.costOfEquityPct,
      Economic_Profit: o.economicProfit,
      adj_Economic_Profit: o.adjustedEconomicProfit,
      ROE_درصد: o.roePct,
      adj_ROE_درصد: o.adjustedRoePct,
      CCC: o.ccc,
      Firm_Beta: o.firmBeta,
    },
    هشدارهای_محاسباتی: o.warnings,
  };
}

const emptyAssumptions = (): ScenarioAssumptions => ({
  sale: 0,
  grossMarginPct: 0,
  sgaMarginPct: 0,
  dio: 0,
  dso: 0,
  dpo: 0,
  loanRatePct: 30,
  targetDe: 0,
  taxRatePct: 20,
  netOperatingFixedAssets: 0,
  openingInvestedCapital: null,
  capitalGainPct: 0,
  leveredBeta: 1,
  industryDePct: 0,
  industryTaxRatePct: 22.5,
  rfPct: 38,
  rmPct: 0,
  baselineOpWorkingCapital: 0,
});

function formatMoney(n: number): string {
  return toPersianDigits(
    new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(
      Math.round(n),
    ),
  );
}

function formatPct(n: number, digits = 2): string {
  return `${toPersianDigits(
    new Intl.NumberFormat("en-US", {
      minimumFractionDigits: 0,
      maximumFractionDigits: digits,
    }).format(n),
  )}٪`;
}

function formatNum(n: number, digits = 2): string {
  return toPersianDigits(
    new Intl.NumberFormat("en-US", {
      minimumFractionDigits: 0,
      maximumFractionDigits: digits,
    }).format(n),
  );
}

function pctChange(base: number, scenario: number): number | null {
  if (!Number.isFinite(base) || base === 0) return null;
  return ((scenario - base) / Math.abs(base)) * 100;
}

function roundDelta(n: number): number {
  return Math.round(n * 100) / 100;
}

function buildBaselineFromAnalysis(
  data: FinancialAnalysisResult,
): ScenarioAssumptions {
  const y = data.params.referenceYear;
  const sale = pickRowValue(data.pnlRows, "sale", y) ?? 0;
  const cogs = pickRowValue(data.pnlRows, "cogs", y) ?? 0;
  const opProfit = pickRowValue(data.pnlRows, "opProfit", y) ?? 0;
  const taxRatePct = pickRowValue(data.pnlRows, "taxRate", y) ?? 20;

  const grossMarginPct = sale > 0 ? ((sale - cogs) / sale) * 100 : 0;
  const opMarginPct = sale > 0 ? (opProfit / sale) * 100 : 0;
  const sgaMarginPct = grossMarginPct - opMarginPct;

  const dio = pickRowValue(data.ccc, "dio") ?? 0;
  const dso = pickRowValue(data.ccc, "dso") ?? 0;
  const dpo = pickRowValue(data.ccc, "dpo") ?? 0;

  const firmDePct = pickRowValue(data.wacc, "firmDe") ?? 0;
  const targetDe = firmDePct / 100;

  const opwc = pickRowValue(data.financialStructure, "opWorkingCapital") ?? 0;
  // Provisional fixed assets: average of yearly long-term investments
  const opInvRow = data.financialStructure.find((r) => r.key === "opInvestments");
  let fixedAssets = 0;
  if (opInvRow?.yearly) {
    const vals = Object.values(opInvRow.yearly);
    if (vals.length) {
      fixedAssets = vals.reduce((s, v) => s + v, 0) / vals.length;
    }
  }

  const capitalGainPct = pickRowValue(data.roic, "capitalGainPct") ?? 0;
  const leveredBeta = pickRowValue(data.wacc, "leveredBeta") ?? 1;
  const industryDePct = pickRowValue(data.wacc, "industryDe") ?? 0;
  const industryTaxRatePct =
    pickRowValue(data.wacc, "industryTaxRate") ?? 22.5;
  const rfPct = pickRowValue(data.wacc, "rf") ?? 38;
  const rmPct = pickRowValue(data.wacc, "rm") ?? 0;

  return {
    sale,
    grossMarginPct,
    sgaMarginPct,
    dio,
    dso,
    dpo,
    loanRatePct: data.params.loanRate,
    targetDe,
    taxRatePct,
    netOperatingFixedAssets: fixedAssets,
    openingInvestedCapital: null,
    capitalGainPct,
    leveredBeta,
    industryDePct,
    industryTaxRatePct,
    rfPct,
    rmPct,
    baselineOpWorkingCapital: opwc,
  };
}

const MetricCard = ({
  label,
  value,
  baseValue,
  tone = "neutral",
  starred,
  hint,
}: {
  label: string;
  value: string;
  baseValue?: string;
  tone?: "neutral" | "good" | "bad" | "accent";
  starred?: boolean;
  hint?: string;
}) => {
  const toneClass =
    tone === "good"
      ? "border-emerald-100 bg-emerald-50/50"
      : tone === "bad"
        ? "border-rose-100 bg-rose-50/50"
        : tone === "accent"
          ? "border-blue-100 bg-blue-50/40"
          : "border-stone-100 bg-white";
  return (
    <div className={`rounded-2xl border p-4 ${toneClass}`}>
      <p className="text-[11px] font-black text-stone-500 uppercase tracking-wider mb-1">
        {label}
        {starred ? <span className="text-rose-500 mr-1">*</span> : null}
      </p>
      <p className="text-xl font-black text-stone-800 font-mono" dir="ltr">
        {value}
      </p>
      {baseValue != null && (
        <p className="text-[11px] text-stone-400 mt-1">
          پایه: <span className="font-mono" dir="ltr">{baseValue}</span>
        </p>
      )}
      {hint && <p className="text-[10px] text-stone-400 mt-2 leading-relaxed">{hint}</p>}
    </div>
  );
};

function formatEditableNumber(value: number, unit: FieldDef["unit"]): string {
  if (!Number.isFinite(value)) return "0";
  if (unit === "money") {
    return new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(
      Math.round(value),
    );
  }
  if (unit === "ratio") {
    return new Intl.NumberFormat("en-US", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 4,
    }).format(value);
  }
  if (unit === "percent") {
    return new Intl.NumberFormat("en-US", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 4,
    }).format(value);
  }
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(value);
}

function parseEditableNumber(raw: string): number {
  const cleaned = raw.replace(/,/g, "").replace(/[^\d.-]/g, "").trim();
  if (cleaned === "" || cleaned === "-" || cleaned === ".") return 0;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : 0;
}

const FieldControl = ({
  def,
  base,
  value,
  onChange,
}: {
  def: FieldDef;
  base: number;
  value: number;
  onChange: (v: number) => void;
}) => {
  const change = pctChange(base, value);
  const unitLabel =
    def.unit === "percent"
      ? "٪"
      : def.unit === "days"
        ? "روز"
        : def.unit === "money"
          ? "میلیون ریال"
          : "نسبت";

  return (
    <div className="rounded-2xl border border-stone-100 bg-white p-4 space-y-3">
      <div>
        <label className="text-sm font-bold text-stone-800">
          {def.label}
          {def.starred ? <span className="text-rose-500 mr-1">*</span> : null}
        </label>
        {def.hint && (
          <p className="text-[11px] text-stone-400 mt-1 leading-relaxed">
            {def.hint}
          </p>
        )}
      </div>

      <div className="flex items-center gap-2" dir="ltr">
        <span className="shrink-0 text-[11px] font-black text-stone-500 whitespace-nowrap min-w-[4.5rem] text-left">
          {unitLabel}
        </span>
        <input
          type="text"
          inputMode="decimal"
          value={formatEditableNumber(value, def.unit)}
          onChange={(e) => onChange(parseEditableNumber(e.target.value))}
          className={`h-11 bg-stone-50 border-2 border-stone-100 rounded-2xl px-5 text-sm font-bold text-stone-900 transition-all focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-500/10 focus-visible:border-amber-500 ${
            def.unit === "money" ? "flex-1 min-w-[16rem]" : "flex-1 min-w-[12rem]"
          }`}
        />
      </div>

      {def.unit !== "money" && def.max != null && (
        <input
          type="range"
          min={def.min ?? 0}
          max={def.max}
          step={def.step ?? 1}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          className="w-full h-1.5 bg-stone-100 rounded-lg appearance-none cursor-pointer accent-blue-600"
        />
      )}

      <div className="flex items-center justify-between text-[11px] text-stone-500">
        <span>
          پایه:{" "}
          <span className="font-bold text-stone-700" dir="ltr">
            {def.unit === "money"
              ? formatMoney(base)
              : def.unit === "percent"
                ? formatPct(base)
                : def.unit === "ratio"
                  ? formatNum(base, 3)
                  : formatNum(base, 1)}
          </span>
        </span>
        {change != null && (
          <span
            className={`font-bold ${
              change > 0.05
                ? "text-emerald-600"
                : change < -0.05
                  ? "text-rose-600"
                  : "text-stone-400"
            }`}
            dir="ltr"
          >
            {change > 0 ? "+" : ""}
            {formatPct(change, 1)}
          </span>
        )}
      </div>
    </div>
  );
};

const FinancialScenarioAnalysis: React.FC = () => {
  const { user } = useAuth();
  const activeIndustryId = user?.activeIndustryId ?? null;
  const activeIndustryName = user?.activeIndustryName ?? "";

  const [availableYears, setAvailableYears] = useState<number[]>([]);
  const [referenceYear, setReferenceYear] = useState("");
  const [loadingYears, setLoadingYears] = useState(true);
  const [loadingBaseline, setLoadingBaseline] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [loadingAi, setLoadingAi] = useState(false);
  const [aiInsight, setAiInsight] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  const [baseline, setBaseline] = useState<ScenarioAssumptions>(emptyAssumptions);
  const [scenario, setScenario] = useState<ScenarioAssumptions>(emptyAssumptions);
  const [currentDeLabel, setCurrentDeLabel] = useState("—");
  const [baselineLoaded, setBaselineLoaded] = useState(false);

  const loadYears = useCallback(async () => {
    if (!activeIndustryId) {
      setAvailableYears([]);
      setLoadingYears(false);
      setBaselineLoaded(false);
      return;
    }
    setLoadingYears(true);
    setError(null);
    try {
      const years = await financialAnalysisApi.availableYears();
      setAvailableYears(years);
      if (years.length > 0) {
        setReferenceYear(String(years[years.length - 1]));
      } else {
        setReferenceYear("");
        setBaselineLoaded(false);
      }
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "خطا در بارگذاری سال‌های موجود",
      );
    } finally {
      setLoadingYears(false);
    }
  }, [activeIndustryId]);

  useEffect(() => {
    void loadYears();
  }, [loadYears]);

  const loadBaseline = useCallback(async () => {
    const refYear = Number(referenceYear);
    if (!referenceYear || Number.isNaN(refYear) || availableYears.length === 0) {
      return;
    }
    setLoadingBaseline(true);
    setError(null);
    try {
      const selectedYears =
        availableYears.length >= 2
          ? availableYears.slice(-2)
          : [refYear];
      const data = await financialAnalysisApi.calculate({
        selectedYears,
        referenceYear: refYear,
      });
      const next = buildBaselineFromAnalysis(data);
      setBaseline(next);
      setScenario(next);
      setCurrentDeLabel(formatNum(next.targetDe, 3));
      setBaselineLoaded(true);
      setAiInsight(null);
      setAiError(null);
    } catch (err) {
      setBaselineLoaded(false);
      setError(
        err instanceof ApiError
          ? err.message
          : "خطا در بارگذاری مقادیر پایه سازمان",
      );
    } finally {
      setLoadingBaseline(false);
    }
  }, [referenceYear, availableYears]);

  useEffect(() => {
    if (referenceYear && availableYears.length > 0) {
      void loadBaseline();
    }
  }, [referenceYear, availableYears, loadBaseline]);

  const baselineOut = useMemo(
    () => (baselineLoaded ? computeScenario(baseline) : null),
    [baseline, baselineLoaded],
  );
  const scenarioOut = useMemo(
    () => (baselineLoaded ? computeScenario(scenario) : null),
    [scenario, baselineLoaded],
  );

  const updateField = (key: FieldKey, value: number) => {
    setScenario((prev) => ({ ...prev, [key]: value }));
  };

  const resetToBaseline = () => {
    setScenario(baseline);
    setAiInsight(null);
    setAiError(null);
  };

  const analyzeWithAi = async () => {
    if (!baselineOut || !scenarioOut) return;
    setLoadingAi(true);
    setAiError(null);
    try {
      const payload = {
        صنعت: activeIndustryName,
        سال_مرجع: Number(referenceYear),
        نسخه_فرمول: SCENARIO_FORMULA_VERSION,
        پایه: snapshotForAi("پایه سازمان", baseline, baselineOut),
        سناریو: snapshotForAi("سناریوی کاربر", scenario, scenarioOut),
        اختلاف_کلیدی: {
          تغییر_ROIC_واحد_درصد: roundDelta(
            scenarioOut.roicPct - baselineOut.roicPct,
          ),
          تغییر_WACC_واحد_درصد: roundDelta(
            scenarioOut.waccPct - baselineOut.waccPct,
          ),
          تغییر_ROE_واحد_درصد: roundDelta(
            scenarioOut.roePct - baselineOut.roePct,
          ),
          تغییر_Economic_Profit: roundDelta(
            scenarioOut.economicProfit - baselineOut.economicProfit,
          ),
          تغییر_CCC_روز: roundDelta(scenarioOut.ccc - baselineOut.ccc),
          اسپرد_ROIC_منهای_WACC_سناریو: roundDelta(
            scenarioOut.roicPct - scenarioOut.waccPct,
          ),
        },
      };

      const result = await aiApi.chat({
        task: "SIMULATION",
        temperature: 0.3,
        context: JSON.stringify(payload),
        prompt: `تو CFO و مشاور ساختار سرمایه هستی.
فقط بر اساس اعداد قطعی که در context آمده تحلیل کن؛ هیچ عددی را خودت محاسبه یا حدس نزن.
پاسخ را فارسی، مختصر و اجرایی بنویس و دقیقاً این بخش‌ها را پوشش بده:
1) جمع‌بندی یک‌خطی ارزش‌آفرینی یا تخریب ارزش (با استناد به ROIC در برابر WACC)
2) اثر تغییر ورودی‌های اصلی (فروش، حاشیه، DIO/DSO/DPO، Kd، D/E) روی نتایج
3) ریسک اهرم مالی و نقدینگی (CCC و سرمایه در گردش)
4) سه توصیه عملیاتی مشخص برای مدیریت
اگر هشدار محاسباتی وجود دارد، آن‌ها را تفسیر کن ولی دوباره عدد نساز.`,
      });
      setAiInsight(result.content?.trim() || "پاسخ خالی از مدل دریافت شد.");
    } catch (err) {
      setAiInsight(null);
      setAiError(
        err instanceof ApiError
          ? err.message
          : "امکان تحلیل هوشمند در این لحظه میسر نیست.",
      );
    } finally {
      setLoadingAi(false);
    }
  };

  const yearOptions = useMemo(
    () =>
      availableYears.map((y) => ({
        value: String(y),
        label: toPersianDigits(y),
      })),
    [availableYears],
  );

  if (!activeIndustryId) {
    return (
      <div className="py-20 text-center bg-stone-50 rounded-3xl border-2 border-dashed border-stone-100">
        <p className="text-stone-500 font-medium">
          ابتدا صنعت فعال را در پروفایل انتخاب کنید تا تحلیل مالی روی داده واقعی
          سازمان اجرا شود.
        </p>
      </div>
    );
  }

  const resultTone = (
    out: ScenarioOutputs,
  ): "good" | "bad" | "neutral" => {
    if (out.roicPct > out.waccPct) return "good";
    if (out.roicPct < out.waccPct) return "bad";
    return "neutral";
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-left-4 max-w-6xl">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-4">
        <div>
          <h2 className="text-2xl font-black text-stone-800 tracking-tight flex items-center gap-2">
            <Sparkles size={26} className="text-blue-600" />
            تحلیل مالی
          </h2>
          <p className="text-stone-400 text-sm mt-1">
            سناریوی What-if بر اساس مدل اکسل (ستون H–I) با اصلاحات حرفه‌ای —
            نسخه {SCENARIO_FORMULA_VERSION}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void analyzeWithAi()}
            disabled={!baselineLoaded || loadingBaseline || loadingAi || !scenarioOut}
            className="px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-bold hover:bg-black disabled:opacity-50 flex items-center gap-2 shadow-lg shadow-slate-200"
          >
            {loadingAi ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <Sparkles size={16} />
            )}
            {loadingAi ? "در حال تحلیل AI..." : "تحلیل هوش مصنوعی"}
          </button>
          <button
            type="button"
            onClick={resetToBaseline}
            disabled={!baselineLoaded || loadingBaseline}
            className="px-4 py-2.5 rounded-xl border border-stone-200 bg-white text-sm font-bold text-stone-700 hover:bg-stone-50 disabled:opacity-50 flex items-center gap-2"
          >
            <RotateCcw size={16} />
            بازگشت به مقادیر پایه
          </button>
        </div>
      </div>

      <ActiveIndustryBanner
        industryName={activeIndustryName}
        mode="list"
        endSlot={
          <div className="w-40">
            <SearchableSelect
              value={referenceYear}
              onChange={setReferenceYear}
              options={yearOptions}
              placeholder="سال مرجع"
              allowEmpty={false}
              variant="form"
            />
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-2xl border border-stone-100 bg-white p-4">
          <p className="text-[11px] font-black text-stone-400 mb-1">سال مرجع</p>
          <p className="font-mono font-black text-stone-800">
            {referenceYear ? toPersianDigits(referenceYear) : "—"}
          </p>
        </div>
        <div className="rounded-2xl border border-stone-100 bg-white p-4">
          <p className="text-[11px] font-black text-stone-400 mb-1">
            Current D/E (سازمان)
          </p>
          <p className="font-mono font-black text-stone-800" dir="ltr">
            {currentDeLabel}
          </p>
        </div>
        <div className="rounded-2xl border border-stone-100 bg-white p-4">
          <p className="text-[11px] font-black text-stone-400 mb-1">وضعیت داده</p>
          <p className="font-bold text-stone-800 text-sm">
            {loadingYears || loadingBaseline
              ? "در حال بارگذاری..."
              : baselineLoaded
                ? "پایه از داده سازمان بارگذاری شد"
                : "داده کامل یافت نشد"}
          </p>
        </div>
      </div>

      {error && (
        <p className="text-sm text-rose-600 bg-rose-50 border border-rose-100 rounded-xl px-4 py-3">
          {error}
        </p>
      )}

      {(loadingYears || loadingBaseline) && (
        <div className="flex items-center gap-2 text-stone-500 text-sm">
          <Loader2 size={16} className="animate-spin" />
          در حال آماده‌سازی مقادیر پایه...
        </div>
      )}

      {!loadingYears && availableYears.length === 0 && (
        <p className="text-amber-700 text-sm bg-amber-50 border border-amber-100 rounded-xl px-4 py-3">
          برای صنعت فعال، سالی با داده همزمان P&L و ترازنامه یافت نشد. ابتدا در
          بخش ورودی داده‌های مالی اطلاعات را ثبت کنید.
        </p>
      )}

      {baselineLoaded && scenarioOut && baselineOut && (
        <>
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-black text-stone-800">ورودی‌های سناریو</h3>
              <span className="text-[11px] text-stone-400">
                اسلایدر + ورودی عددی — مقایسه با پایه سازمان
              </span>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {PRIMARY_FIELDS.map((def) => (
                <FieldControl
                  key={def.key}
                  def={def}
                  base={Number(baseline[def.key] ?? 0)}
                  value={Number(scenario[def.key] ?? 0)}
                  onChange={(v) => updateField(def.key, v)}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={() => setShowAdvanced((v) => !v)}
              className="text-sm font-bold text-blue-600 hover:text-blue-700"
            >
              {showAdvanced ? "پنهان کردن مفروضات پیشرفته" : "نمایش مفروضات پیشرفته"}
            </button>

            {showAdvanced && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {ADVANCED_FIELDS.map((def) => (
                  <FieldControl
                    key={def.key}
                    def={def}
                    base={Number(baseline[def.key] ?? 0)}
                    value={Number(scenario[def.key] ?? 0)}
                    onChange={(v) => updateField(def.key, v)}
                  />
                ))}
              </div>
            )}
          </section>

          <section className="space-y-4">
            <h3 className="font-black text-stone-800 flex items-center gap-2">
              <Calculator size={18} className="text-blue-600" />
              نتایج سناریو
            </h3>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <MetricCard
                label="Operating Margin"
                value={formatPct(scenarioOut.opMarginPct)}
                baseValue={formatPct(baselineOut.opMarginPct)}
              />
              <MetricCard
                label="NOPAT"
                value={formatMoney(scenarioOut.nopat)}
                baseValue={formatMoney(baselineOut.nopat)}
                tone="accent"
              />
              <MetricCard
                label="ROIC"
                value={formatPct(scenarioOut.roicPct)}
                baseValue={formatPct(baselineOut.roicPct)}
                tone={resultTone(scenarioOut)}
              />
              <MetricCard
                label="Adjusted ROIC"
                value={formatPct(scenarioOut.adjRoicPct)}
                baseValue={formatPct(baselineOut.adjRoicPct)}
                starred
                hint="شامل Capital Gain Added Value"
              />
              <MetricCard
                label="WACC"
                value={formatPct(scenarioOut.waccPct)}
                baseValue={formatPct(baselineOut.waccPct)}
              />
              <MetricCard
                label="Cost of Equity"
                value={formatPct(scenarioOut.costOfEquityPct)}
                baseValue={formatPct(baselineOut.costOfEquityPct)}
              />
              <MetricCard
                label="Economic Profit"
                value={formatMoney(scenarioOut.economicProfit)}
                baseValue={formatMoney(baselineOut.economicProfit)}
                tone={scenarioOut.economicProfit >= 0 ? "good" : "bad"}
              />
              <MetricCard
                label="Adjusted Economic Profit"
                value={formatMoney(scenarioOut.adjustedEconomicProfit)}
                baseValue={formatMoney(baselineOut.adjustedEconomicProfit)}
                starred
                tone={
                  scenarioOut.adjustedEconomicProfit >= 0 ? "good" : "bad"
                }
                hint="رشد ارزش دارایی نیز لحاظ شده است"
              />
              <MetricCard
                label="ROE"
                value={formatPct(scenarioOut.roePct)}
                baseValue={formatPct(baselineOut.roePct)}
                tone="accent"
              />
              <MetricCard
                label="Adjusted ROE"
                value={formatPct(scenarioOut.adjustedRoePct)}
                baseValue={formatPct(baselineOut.adjustedRoePct)}
                starred
              />
              <MetricCard
                label="OP Working Capital"
                value={formatMoney(scenarioOut.opWorkingCapital)}
                baseValue={formatMoney(baselineOut.opWorkingCapital)}
              />
              <MetricCard
                label="جریان نقد پس از تغییر WC"
                value={formatMoney(scenarioOut.operatingCashFlowAfterWc)}
                baseValue={formatMoney(baselineOut.operatingCashFlowAfterWc)}
                hint="NOPAT منهای تغییر سرمایه در گردش"
              />
              <MetricCard
                label="Invested Capital"
                value={formatMoney(scenarioOut.averageInvestedCapital)}
                baseValue={formatMoney(baselineOut.averageInvestedCapital)}
              />
              <MetricCard
                label="CCC"
                value={`${formatNum(scenarioOut.ccc, 1)} روز`}
                baseValue={`${formatNum(baselineOut.ccc, 1)} روز`}
              />
              <MetricCard
                label="هزینه بدهی پس از مالیات"
                value={formatPct(scenarioOut.afterTaxCostOfDebtPct)}
                baseValue={formatPct(baselineOut.afterTaxCostOfDebtPct)}
              />
              <MetricCard
                label="Firm Beta"
                value={formatNum(scenarioOut.firmBeta, 3)}
                baseValue={formatNum(baselineOut.firmBeta, 3)}
              />
            </div>
          </section>

          {scenarioOut.warnings.length > 0 && (
            <section className="rounded-2xl border border-amber-100 bg-amber-50/60 p-5 space-y-2">
              <h3 className="font-black text-amber-900 text-sm flex items-center gap-2">
                <AlertTriangle size={16} />
                هشدارهای محاسباتی (بدون AI)
              </h3>
              <p className="text-[11px] text-amber-800/80">
                این پیام‌ها از قوانین ثابت موتور محاسبه آمده‌اند؛ تفسیر عمیق‌تر با دکمه
                «تحلیل هوش مصنوعی» انجام می‌شود.
              </p>
              <ul className="space-y-1.5">
                {scenarioOut.warnings.map((w) => (
                  <li key={w} className="text-sm text-amber-900/90">
                    {w}
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="rounded-2xl border border-slate-800 bg-slate-900 text-white p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h3 className="font-black text-sm tracking-wide flex items-center gap-2">
                  <Sparkles size={16} className="text-amber-300" />
                  تفسیر هوش مصنوعی
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  AI فقط اعداد قطعی موتور را تفسیر می‌کند و محاسبه جدیدی انجام نمی‌دهد.
                </p>
              </div>
              <button
                type="button"
                onClick={() => void analyzeWithAi()}
                disabled={loadingAi}
                className="px-4 py-2 rounded-xl bg-white/10 border border-white/15 text-sm font-bold hover:bg-white/15 disabled:opacity-50 flex items-center gap-2"
              >
                {loadingAi ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <Sparkles size={14} />
                )}
                {loadingAi ? "در حال تولید..." : aiInsight ? "تحلیل مجدد" : "شروع تحلیل"}
              </button>
            </div>

            {loadingAi && (
              <p className="text-sm text-slate-300 flex items-center gap-2">
                <Loader2 size={16} className="animate-spin" />
                در حال ارسال نتایج قطعی سناریو به مدل...
              </p>
            )}

            {aiError && (
              <p className="text-sm text-rose-300 bg-rose-500/10 border border-rose-400/20 rounded-xl px-4 py-3">
                {aiError}
              </p>
            )}

            {aiInsight && !loadingAi && (
              <div className="text-sm text-slate-200 leading-7 whitespace-pre-wrap bg-white/5 border border-white/10 rounded-2xl px-4 py-4">
                {aiInsight}
              </div>
            )}

            {!aiInsight && !loadingAi && !aiError && (
              <p className="text-sm text-slate-400">
                پس از تنظیم سناریو، روی «تحلیل هوش مصنوعی» بزنید تا تفسیر CFO-محور
                از اختلاف پایه و سناریو دریافت کنید.
              </p>
            )}
          </section>

          <section className="rounded-2xl border border-stone-100 bg-white overflow-hidden">
            <div className="px-5 py-4 border-b border-stone-100 bg-stone-50/80">
              <h3 className="font-black text-stone-800">مقایسه پایه و سناریو</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-right text-sm min-w-[640px]">
                <thead>
                  <tr className="text-xs font-black text-stone-500 border-b border-stone-100">
                    <th className="py-3 px-4">شاخص</th>
                    <th className="py-3 px-4">پایه</th>
                    <th className="py-3 px-4">سناریو</th>
                    <th className="py-3 px-4">تغییر</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-50">
                  {(
                    [
                      ["ROIC", baselineOut.roicPct, scenarioOut.roicPct, "pct"],
                      [
                        "Adjusted ROIC",
                        baselineOut.adjRoicPct,
                        scenarioOut.adjRoicPct,
                        "pct",
                      ],
                      ["WACC", baselineOut.waccPct, scenarioOut.waccPct, "pct"],
                      [
                        "Cost of Equity",
                        baselineOut.costOfEquityPct,
                        scenarioOut.costOfEquityPct,
                        "pct",
                      ],
                      ["ROE", baselineOut.roePct, scenarioOut.roePct, "pct"],
                      [
                        "Adjusted ROE",
                        baselineOut.adjustedRoePct,
                        scenarioOut.adjustedRoePct,
                        "pct",
                      ],
                      [
                        "Economic Profit",
                        baselineOut.economicProfit,
                        scenarioOut.economicProfit,
                        "money",
                      ],
                      [
                        "Adjusted Economic Profit",
                        baselineOut.adjustedEconomicProfit,
                        scenarioOut.adjustedEconomicProfit,
                        "money",
                      ],
                      [
                        "NOPAT",
                        baselineOut.nopat,
                        scenarioOut.nopat,
                        "money",
                      ],
                      [
                        "OP Working Capital",
                        baselineOut.opWorkingCapital,
                        scenarioOut.opWorkingCapital,
                        "money",
                      ],
                      [
                        "جریان نقد پس از WC",
                        baselineOut.operatingCashFlowAfterWc,
                        scenarioOut.operatingCashFlowAfterWc,
                        "money",
                      ],
                      ["CCC", baselineOut.ccc, scenarioOut.ccc, "days"],
                    ] as const
                  ).map(([label, b, s, kind]) => {
                    const ch = pctChange(b, s);
                    const fmt =
                      kind === "pct"
                        ? formatPct
                        : kind === "days"
                          ? (n: number) => `${formatNum(n, 1)} روز`
                          : formatMoney;
                    return (
                      <tr key={label} className="hover:bg-stone-50/50">
                        <td className="py-3 px-4 font-bold text-stone-800">
                          {label}
                        </td>
                        <td className="py-3 px-4 font-mono" dir="ltr">
                          {fmt(b)}
                        </td>
                        <td className="py-3 px-4 font-mono font-bold" dir="ltr">
                          {fmt(s)}
                        </td>
                        <td
                          className={`py-3 px-4 font-mono font-bold ${
                            ch == null
                              ? "text-stone-400"
                              : ch > 0.05
                                ? "text-emerald-600"
                                : ch < -0.05
                                  ? "text-rose-600"
                                  : "text-stone-400"
                          }`}
                          dir="ltr"
                        >
                          {ch == null
                            ? "—"
                            : `${ch > 0 ? "+" : ""}${formatPct(ch, 1)}`}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
};

export default FinancialScenarioAnalysis;
