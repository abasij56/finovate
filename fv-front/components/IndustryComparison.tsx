import React, { useEffect, useMemo, useState } from "react";
import type { EChartsOption } from "echarts";
import { Loader2, Sparkles } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { industryComparisonApi } from "../lib/api/industry-comparison.api";
import {
  AggregationMethod,
  GeBand,
  IndustryComparisonGeResult,
  IndustryComparisonRadarResult,
  RadarAxis,
  RadarAxisKey,
} from "../lib/api/industry-comparison.types";
import { ApiError } from "../lib/api/types";
import {
  getBenchmarkGapAiAnalysis,
  getGeMatrixAiAnalysis,
  getRadarCompetitiveAnalysis,
  type BenchmarkGapAiAnalysis,
  type GeMatrixAiAnalysis,
  type RadarCompetitiveAnalysis,
} from "../services/geminiService";
import { toPersianDigits } from "../types";
import ActiveIndustryBanner from "./ActiveIndustryBanner";
import { SearchableSelect } from "./SearchableSelect";
import { EChart } from "./charts/EChart";

const AGGREGATION_OPTIONS: { value: AggregationMethod; label: string }[] = [
  { value: "median", label: "میانه شرکت‌های صنعت" },
  { value: "mean", label: "میانگین شرکت‌های صنعت" },
  { value: "weightedMean", label: "میانگین وزنی شرکت‌های صنعت" },
];

const GE_BAND_FA: Record<GeBand, string> = {
  low: "پایین",
  mid: "متوسط",
  high: "بالا",
};

const BENCHMARK_IMPROVE_HINTS: Record<RadarAxisKey, string> = {
  grossMargin:
    "بازبینی بهای تمام‌شده (COGS)، ترکیب محصول و قدرت قیمت‌گذاری برای نزدیک‌شدن به نرم صنعت.",
  opMargin:
    "کنترل هزینه‌های عملیاتی و بهره‌وری فروش نسبت به هزینه؛ تمرکز روی اقلام هزینه‌ای قابل‌مدیریت.",
  roic:
    "بهبود هم‌زمان حاشیه عملیاتی و گردش سرمایه دفتری؛ پروژه‌های کم‌بازده را متوقف یا بازطراحی کنید.",
  icTurnover:
    "افزایش فروش نسبت به سرمایه به‌کاررفته یا آزادسازی سرمایه راکد (موجودی، مطالبات، سرمایه‌گذاری غیرمولد).",
  roe:
    "تقویت NOPAT و بهره‌وری حقوق صاحبان سهام؛ بررسی ترکیب اهرم فقط در صورت توجیه ریسک.",
  ccc:
    "کاهش دوره وصول و موجودی و بهینه‌سازی پرداخت‌ها برای کوتاه‌کردن چرخه تبدیل نقد.",
};

const BENCHMARK_KEEP_HINTS: Record<RadarAxisKey, string> = {
  grossMargin:
    "این مزیت حاشیه ناخالص را در قیمت‌گذاری و مذاکره تأمین حفظ و برای رشد سهم بازار اهرم کنید.",
  opMargin:
    "انضباط هزینه‌ای فعلی را حفظ کنید و مزیت حاشیه عملیاتی را به جریان نقد پایدار تبدیل کنید.",
  roic:
    "بازده سرمایه بالاتر از صنعت را با تخصیص رشدی گزینشی و جلوگیری از رقیق‌شدن IC حفظ کنید.",
  icTurnover:
    "کارایی استفاده از سرمایه را نگه دارید و از انباشت دارایی کم‌بازده جلوگیری کنید.",
  roe:
    "مزیت بازده حقوق صاحبان سهام را در سیاست تقسیم سود و رشد کنترل‌شده حفظ کنید.",
  ccc:
    "چرخه نقد کوتاه‌تر از صنعت را حفظ کنید؛ این مزیت نقدینگی را در مذاکره و سرمایه‌گذاری کوتاه‌مدت به‌کار بگیرید.",
};

type BenchmarkStatus = "ahead" | "behind" | "missing";

type BenchmarkRow = {
  key: RadarAxisKey;
  label: string;
  unitLabel: string;
  firmDisplay: string;
  industryDisplay: string;
  gapDisplay: string;
  status: BenchmarkStatus;
  adviceTitle: string;
  adviceText: string;
};

function formatBenchmarkValue(
  value: number | null,
  unit: RadarAxis["unit"],
): string {
  if (value == null || Number.isNaN(value)) return "—";
  if (unit === "percent") return `${toPersianDigits(value.toFixed(1))}٪`;
  if (unit === "days") return `${toPersianDigits(value.toFixed(0))} روز`;
  return toPersianDigits(value.toFixed(2));
}

function buildBenchmarkRows(axes: RadarAxis[]): BenchmarkRow[] {
  return axes.map((axis) => {
    const unitLabel =
      axis.unit === "percent" ? "٪" : axis.unit === "days" ? "روز" : "نسبت";

    if (axis.firm == null || axis.industry == null) {
      return {
        key: axis.key,
        label: axis.label,
        unitLabel,
        firmDisplay: formatBenchmarkValue(axis.firm, axis.unit),
        industryDisplay: formatBenchmarkValue(axis.industry, axis.unit),
        gapDisplay: "—",
        status: "missing",
        adviceTitle: "داده ناکافی",
        adviceText:
          "برای این شاخص مقدار شرکت یا صنعت موجود نیست؛ پس از تکمیل سود و زیان / ترازنامه یا داده بازار، شکاف قابل محاسبه است.",
      };
    }

    const rawGap = axis.firm - axis.industry;
    const ahead =
      axis.better === "higher" ? rawGap > 0 : rawGap < 0;
    const parity = Math.abs(rawGap) < 1e-9;
    const status: BenchmarkStatus = parity || ahead ? "ahead" : "behind";

    // Signed gap in "better" direction: positive = firm better than industry
    const signedBetter =
      axis.better === "higher" ? rawGap : -rawGap;
    const gapAbs = Math.abs(rawGap);
    const gapFormatted =
      axis.unit === "percent"
        ? `${signedBetter >= 0 ? "+" : "−"}${toPersianDigits(gapAbs.toFixed(1))}٪`
        : axis.unit === "days"
          ? `${signedBetter >= 0 ? "+" : "−"}${toPersianDigits(gapAbs.toFixed(0))} روز`
          : `${signedBetter >= 0 ? "+" : "−"}${toPersianDigits(gapAbs.toFixed(2))}`;

    return {
      key: axis.key,
      label: axis.label,
      unitLabel,
      firmDisplay: formatBenchmarkValue(axis.firm, axis.unit),
      industryDisplay: formatBenchmarkValue(axis.industry, axis.unit),
      gapDisplay: gapFormatted,
      status,
      adviceTitle:
        status === "ahead" ? "استراتژی حفظ فاصله" : "نقطه بهبود استراتژیک",
      adviceText:
        status === "ahead"
          ? BENCHMARK_KEEP_HINTS[axis.key]
          : BENCHMARK_IMPROVE_HINTS[axis.key],
    };
  });
}

const IndustryComparison: React.FC = () => {
  const { user } = useAuth();
  const activeIndustryId = user?.activeIndustryId ?? null;
  const activeIndustryName = user?.activeIndustryName ?? "";

  const [activeTab, setActiveTab] = useState<"radar" | "ge" | "benchmarks">(
    "radar",
  );
  const [availableYears, setAvailableYears] = useState<number[]>([]);
  const [year, setYear] = useState<number | null>(null);
  const [aggregation, setAggregation] =
    useState<AggregationMethod>("median");
  const [radar, setRadar] = useState<IndustryComparisonRadarResult | null>(
    null,
  );
  const [loadingYears, setLoadingYears] = useState(false);
  const [loadingRadar, setLoadingRadar] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [aiAnalysis, setAiAnalysis] =
    useState<RadarCompetitiveAnalysis | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [ge, setGe] = useState<IndustryComparisonGeResult | null>(null);
  const [loadingGe, setLoadingGe] = useState(false);
  const [geError, setGeError] = useState<string | null>(null);
  const [geAiAnalysis, setGeAiAnalysis] =
    useState<GeMatrixAiAnalysis | null>(null);
  const [geAiLoading, setGeAiLoading] = useState(false);
  const [geAiError, setGeAiError] = useState<string | null>(null);
  const [bmAiAnalysis, setBmAiAnalysis] =
    useState<BenchmarkGapAiAnalysis | null>(null);
  const [bmAiLoading, setBmAiLoading] = useState(false);
  const [bmAiError, setBmAiError] = useState<string | null>(null);

  useEffect(() => {
    if (!activeIndustryId) {
      setAvailableYears([]);
      setYear(null);
      setRadar(null);
      setAiAnalysis(null);
      setAiError(null);
      setGe(null);
      setGeError(null);
      setGeAiAnalysis(null);
      setGeAiError(null);
      setBmAiAnalysis(null);
      setBmAiError(null);
      return;
    }

    let cancelled = false;
    setLoadingYears(true);
    setError(null);

    industryComparisonApi
      .availableYears()
      .then((years) => {
        if (cancelled) return;
        setAvailableYears(years);
        setYear((prev) => {
          if (prev != null && years.includes(prev)) return prev;
          return years.length ? years[years.length - 1] : null;
        });
      })
      .catch((err) => {
        if (cancelled) return;
        setAvailableYears([]);
        setYear(null);
        setError(
          err instanceof ApiError ? err.message : "خطا در دریافت سال‌های موجود",
        );
      })
      .finally(() => {
        if (!cancelled) setLoadingYears(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeIndustryId]);

  useEffect(() => {
    if (!activeIndustryId || year == null) {
      setRadar(null);
      setAiAnalysis(null);
      setAiError(null);
      setGe(null);
      setGeError(null);
      setGeAiAnalysis(null);
      setGeAiError(null);
      setBmAiAnalysis(null);
      setBmAiError(null);
      return;
    }

    let cancelled = false;
    setLoadingRadar(true);
    setLoadingGe(true);
    setError(null);
    setGeError(null);
    setAiAnalysis(null);
    setAiError(null);
    setGeAiAnalysis(null);
    setGeAiError(null);
    setBmAiAnalysis(null);
    setBmAiError(null);

    industryComparisonApi
      .radar({ year, aggregation })
      .then((result) => {
        if (cancelled) return;
        setRadar(result);
      })
      .catch((err) => {
        if (cancelled) return;
        setRadar(null);
        setError(
          err instanceof ApiError
            ? err.message
            : "خطا در محاسبه نمودار رادار",
        );
      })
      .finally(() => {
        if (!cancelled) setLoadingRadar(false);
      });

    industryComparisonApi
      .geMatrix({ year, aggregation })
      .then((result) => {
        if (cancelled) return;
        setGe(result);
      })
      .catch((err) => {
        if (cancelled) return;
        setGe(null);
        setGeError(
          err instanceof ApiError
            ? err.message
            : "خطا در محاسبه ماتریس GE",
        );
      })
      .finally(() => {
        if (!cancelled) setLoadingGe(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeIndustryId, year, aggregation]);

  const industrySeriesName = radar?.aggregationLabel ?? "میانه صنعت";

  const handleAiAnalysis = async () => {
    if (!radar?.axes.length || aiLoading) return;
    setAiLoading(true);
    setAiError(null);
    try {
      const result = await getRadarCompetitiveAnalysis(radar);
      setAiAnalysis(result);
    } catch (err) {
      setAiAnalysis(null);
      setAiError(
        err instanceof ApiError
          ? err.message
          : "خطا در دریافت تحلیل هوش مصنوعی. لطفاً دوباره تلاش کنید.",
      );
    } finally {
      setAiLoading(false);
    }
  };

  const handleGeAiAnalysis = async () => {
    if (!ge || geAiLoading) return;
    setGeAiLoading(true);
    setGeAiError(null);
    try {
      const result = await getGeMatrixAiAnalysis(ge);
      setGeAiAnalysis(result);
    } catch (err) {
      setGeAiAnalysis(null);
      setGeAiError(
        err instanceof ApiError
          ? err.message
          : "خطا در دریافت تحلیل هوش مصنوعی. لطفاً دوباره تلاش کنید.",
      );
    } finally {
      setGeAiLoading(false);
    }
  };

  const handleBmAiAnalysis = async () => {
    if (!radar?.axes.length || bmAiLoading) return;
    setBmAiLoading(true);
    setBmAiError(null);
    try {
      const result = await getBenchmarkGapAiAnalysis(radar);
      setBmAiAnalysis(result);
    } catch (err) {
      setBmAiAnalysis(null);
      setBmAiError(
        err instanceof ApiError
          ? err.message
          : "خطا در دریافت تحلیل هوش مصنوعی. لطفاً دوباره تلاش کنید.",
      );
    } finally {
      setBmAiLoading(false);
    }
  };

  const radarOption = useMemo<EChartsOption | null>(() => {
    if (!radar?.axes.length) return null;

    const axes = radar.axes;
    return {
      tooltip: {
        borderRadius: 16,
        borderWidth: 0,
        extraCssText: "box-shadow: 0 10px 15px -3px rgb(0 0 0 / 0.1);",
        formatter: (params: unknown) => {
          const list = Array.isArray(params) ? params : [params];
          const first = list[0] as {
            name?: string;
            value?: number[];
            data?: { name?: string; value?: number[] };
          };
          const name = first?.data?.name ?? first?.name ?? "";
          const values = first?.data?.value ?? first?.value ?? [];
          const lines = axes.map((axis, i) => {
            const raw =
              name === "شرکت ما" ? axis.firm : axis.industry;
            const unit =
              axis.unit === "percent"
                ? "٪"
                : axis.unit === "days"
                  ? " روز"
                  : "";
            const display =
              raw == null
                ? "—"
                : `${raw}${unit}`;
            return `${axis.label}: ${display}`;
          });
          void values;
          return `<strong>${name}</strong><br/>${lines.join("<br/>")}`;
        },
      },
      legend: {
        data: ["شرکت ما", industrySeriesName],
        bottom: 0,
      },
      radar: {
        indicator: axes.map((m) => ({
          name: m.label,
          max: m.fullMark,
        })),
        radius: "70%",
        axisName: {
          color: "#475569",
          fontSize: 11,
          fontWeight: 600,
        },
        splitLine: { lineStyle: { color: "#e2e8f0" } },
        splitArea: { show: false },
        axisLine: { lineStyle: { color: "#e2e8f0" } },
      },
      series: [
        {
          type: "radar",
          data: [
            {
              name: "شرکت ما",
              value: axes.map((m) => m.radarFirm ?? 0),
              lineStyle: { color: "#3b82f6", width: 2 },
              itemStyle: { color: "#3b82f6" },
              areaStyle: { color: "rgba(59, 130, 246, 0.5)" },
            },
            {
              name: industrySeriesName,
              value: axes.map((m) => m.radarIndustry ?? 0),
              lineStyle: { color: "#94a3b8", type: "dashed" },
              itemStyle: { color: "#94a3b8" },
              areaStyle: { color: "rgba(148, 163, 184, 0.3)" },
            },
          ],
        },
      ],
    };
  }, [radar, industrySeriesName]);

  const geOption = useMemo<EChartsOption | null>(() => {
    if (!ge) return null;
    const p = ge.point;
    const size = Math.max(28, Math.min(64, p.bubbleSize / 6));

    return {
      grid: { left: 60, right: 40, top: 40, bottom: 50 },
      tooltip: {
        trigger: "item",
        borderRadius: 16,
        borderWidth: 0,
        extraCssText: "box-shadow: 0 10px 15px -3px rgb(0 0 0 / 0.1);",
        formatter: (params: unknown) => {
          const d = (params as { data?: { name?: string; value?: number[] } })
            ?.data;
          if (!d?.value) return "";
          return `${d.name ?? "شرکت ما"}<br/>توان رقابتی: ${toPersianDigits(d.value[0])}<br/>جذابیت صنعت: ${toPersianDigits(d.value[1])}`;
        },
      },
      xAxis: {
        type: "value",
        name: "توانمندی رقابتی (بالا ← پایین)",
        nameLocation: "middle",
        nameGap: 30,
        nameTextStyle: { color: "#64748b" },
        min: 0,
        max: 100,
        inverse: true,
        axisLabel: { color: "#64748b" },
        splitLine: {
          lineStyle: { color: "#e2e8f0", type: "dashed", opacity: 0.3 },
        },
      },
      yAxis: {
        type: "value",
        name: "جذابیت صنعت (پایین ← بالا)",
        nameLocation: "middle",
        nameGap: 40,
        nameTextStyle: { color: "#64748b" },
        min: 0,
        max: 100,
        axisLabel: { color: "#64748b" },
        splitLine: {
          lineStyle: { color: "#e2e8f0", type: "dashed", opacity: 0.3 },
        },
      },
      series: [
        {
          name: "شرکت",
          type: "scatter",
          data: [
            {
              name: p.name,
              value: [
                p.competitiveStrength,
                p.marketAttractiveness,
                p.bubbleSize,
              ],
              symbolSize: size,
              itemStyle: {
                color: p.fill,
                shadowBlur: 12,
                shadowColor: "rgba(15, 23, 42, 0.2)",
              },
            },
          ],
        },
      ],
    };
  }, [ge]);

  const benchmarkRows = useMemo(
    () => (radar?.axes?.length ? buildBenchmarkRows(radar.axes) : []),
    [radar],
  );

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
      <div className="rounded-2xl border border-amber-100 bg-amber-50 p-6 text-amber-900">
        ابتدا صنعت فعال را در پروفایل انتخاب کنید تا مقایسه با صنعت نمایش داده
        شود.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-end mb-2 gap-4 flex-wrap">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 mb-2">
            مقایسه با صنعت و تحلیل استراتژیک
          </h2>
          <p className="text-slate-500">
            جایگاه‌یابی رقابتی، ماتریس GE و نقاط بهبود استراتژیک
          </p>
        </div>
      </div>

      <ActiveIndustryBanner industryName={activeIndustryName} mode="list" />

      <div className="flex gap-2 border-b border-slate-200 pb-px mb-6 overflow-x-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
        <button
          onClick={() => setActiveTab("radar")}
          className={`px-5 py-3 text-sm font-medium transition-all relative whitespace-nowrap ${
            activeTab === "radar"
              ? "text-blue-600"
              : "text-slate-500 hover:text-slate-700 hover:bg-slate-50 rounded-t-xl"
          }`}
        >
          نمودار رادار رقابتی
          {activeTab === "radar" && (
            <div className="absolute bottom-0 left-0 w-full h-0.5 bg-blue-600 rounded-t-md"></div>
          )}
        </button>
        <button
          onClick={() => setActiveTab("ge")}
          className={`px-5 py-3 text-sm font-medium transition-all relative whitespace-nowrap ${
            activeTab === "ge"
              ? "text-blue-600"
              : "text-slate-500 hover:text-slate-700 hover:bg-slate-50 rounded-t-xl"
          }`}
        >
          ماتریس GE (پورتفوی)
          {activeTab === "ge" && (
            <div className="absolute bottom-0 left-0 w-full h-0.5 bg-blue-600 rounded-t-md"></div>
          )}
        </button>
        <button
          onClick={() => setActiveTab("benchmarks")}
          className={`px-5 py-3 text-sm font-medium transition-all relative whitespace-nowrap ${
            activeTab === "benchmarks"
              ? "text-blue-600"
              : "text-slate-500 hover:text-slate-700 hover:bg-slate-50 rounded-t-xl"
          }`}
        >
          بنچ‌مارک و نقاط بهبود
          {activeTab === "benchmarks" && (
            <div className="absolute bottom-0 left-0 w-full h-0.5 bg-blue-600 rounded-t-md"></div>
          )}
        </button>
      </div>

      {activeTab === "radar" && (
        <div className="space-y-4 animate-fade-in">
          <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex flex-wrap gap-4 items-end">
            <div className="min-w-[140px]">
              <label className="block text-xs font-bold text-slate-500 mb-1.5">
                سال مبنا
              </label>
              <SearchableSelect
                variant="filter"
                value={year != null ? String(year) : ""}
                onChange={(v) => setYear(v ? Number(v) : null)}
                options={yearOptions}
                allowEmpty={false}
                placeholder={
                  loadingYears ? "در حال بارگذاری…" : "انتخاب سال"
                }
                disabled={loadingYears || yearOptions.length === 0}
              />
            </div>
            <div className="min-w-[200px]">
              <label className="block text-xs font-bold text-slate-500 mb-1.5">
                تجمیع صنعت
              </label>
              <SearchableSelect
                variant="filter"
                value={aggregation}
                onChange={(v) =>
                  setAggregation((v as AggregationMethod) || "median")
                }
                options={AGGREGATION_OPTIONS}
                allowEmpty={false}
                placeholder="روش تجمیع"
              />
            </div>
            {radar && (
              <p className="text-xs text-slate-500 pb-2 max-w-xl leading-relaxed">
                {toPersianDigits(radar.meta.industryFirmsWithKpis)} از{" "}
                {toPersianDigits(radar.meta.industryFirmCount)} شرکت بورسی
                صنعت · مقایسه روی{" "}
                <span className="font-bold text-slate-700">
                  {radar.basis.capitalLabel}
                </span>{" "}
                (سازمان و صنعت با تعریف یکسان)
              </p>
            )}
          </div>

          {radar?.basis && (
            <div className="rounded-2xl border border-blue-100 bg-blue-50/70 px-4 py-3 text-xs text-blue-900 leading-relaxed">
              <strong className="font-bold">پایهٔ مقایسه:</strong>{" "}
              {radar.basis.capitalNote}
            </div>
          )}

          {error && (
            <div className="rounded-2xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm text-rose-800">
              {error}
            </div>
          )}

          {!loadingYears && availableYears.length === 0 && !error && (
            <div className="rounded-2xl border border-amber-100 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              برای این صنعت هنوز سالی با هر دو دادهٔ سود و زیان و ترازنامه ثبت
              نشده است.
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
              <h3 className="text-lg font-bold text-slate-800 mb-6">
                نمودار مقایسه‌ای شاخص‌های کلیدی
              </h3>
              {loadingRadar ? (
                <div className="h-96 flex items-center justify-center text-slate-500 gap-2">
                  <Loader2 size={18} className="animate-spin" />
                  در حال محاسبه…
                </div>
              ) : radarOption ? (
                <EChart option={radarOption} height={384} />
              ) : (
                <div className="h-96 flex items-center justify-center text-slate-400 text-sm">
                  داده‌ای برای نمایش رادار نیست
                </div>
              )}
            </div>

            {/* Left analysis panel — AI-generated competitive analysis */}
            <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm flex flex-col">
              <div className="flex items-start justify-between gap-3 mb-4">
                <h3 className="text-lg font-bold text-slate-800">
                  تحلیل وضعیت رقابتی
                </h3>
                <button
                  type="button"
                  onClick={() => void handleAiAnalysis()}
                  disabled={!radar?.axes.length || loadingRadar || aiLoading}
                  className="inline-flex items-center gap-2 shrink-0 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold px-3 py-2 transition-colors"
                >
                  {aiLoading ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <Sparkles size={14} />
                  )}
                  {aiLoading ? "در حال تحلیل…" : "تحلیل هوش مصنوعی"}
                </button>
              </div>

              {aiError && (
                <div className="mb-4 rounded-2xl border border-rose-100 bg-rose-50 px-3 py-2 text-xs text-rose-700 leading-relaxed">
                  {aiError}
                </div>
              )}

              {aiLoading && !aiAnalysis && (
                <div className="flex-1 flex flex-col items-center justify-center gap-3 py-10 text-slate-400 text-sm">
                  <Loader2 size={22} className="animate-spin text-slate-500" />
                  در حال ارسال داده رادار به هوش مصنوعی…
                </div>
              )}

              {!aiLoading && !aiAnalysis && !aiError && (
                <div className="flex-1 flex flex-col justify-center gap-3 py-6 text-sm text-slate-500 leading-relaxed">
                  <p>
                    پس از آماده‌شدن نمودار رادار، با دکمه بالا دادهٔ مقایسه‌ای
                    شرکت و صنعت را برای تحلیل رقابتی به هوش مصنوعی بفرستید.
                  </p>
                  <p className="text-xs text-slate-400">
                    خروجی شامل نقاط قوت، شکاف عملکردی و پیشنهادهای عملیاتی
                    خواهد بود.
                  </p>
                </div>
              )}

              {aiAnalysis && (
                <div className="space-y-4">
                  <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-100">
                    <h4 className="font-bold text-emerald-800 flex items-center gap-2 mb-2">
                      <span>🏆</span> نقاط قوت (مزیت رقابتی)
                    </h4>
                    <p className="text-sm text-emerald-700 leading-relaxed whitespace-pre-wrap">
                      {aiAnalysis.strengths}
                    </p>
                  </div>

                  {aiAnalysis.weaknesses ? (
                    <div className="p-4 bg-rose-50 rounded-2xl border border-rose-100">
                      <h4 className="font-bold text-rose-800 flex items-center gap-2 mb-2">
                        <span>⚠️</span> نقاط ضعف (شکاف عملکردی)
                      </h4>
                      <p className="text-sm text-rose-700 leading-relaxed whitespace-pre-wrap">
                        {aiAnalysis.weaknesses}
                      </p>
                    </div>
                  ) : null}

                  {aiAnalysis.recommendations ? (
                    <div className="p-4 bg-sky-50 rounded-2xl border border-sky-100">
                      <h4 className="font-bold text-sky-800 flex items-center gap-2 mb-2">
                        <span>🎯</span> پیشنهادهای عملیاتی
                      </h4>
                      <p className="text-sm text-sky-700 leading-relaxed whitespace-pre-wrap">
                        {aiAnalysis.recommendations}
                      </p>
                    </div>
                  ) : null}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === "ge" && (
        <div className="space-y-4 animate-fade-in">
          <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex flex-wrap gap-4 items-end">
            <div className="min-w-[140px]">
              <label className="block text-xs font-bold text-slate-500 mb-1.5">
                سال مبنا
              </label>
              <SearchableSelect
                variant="filter"
                value={year != null ? String(year) : ""}
                onChange={(v) => setYear(v ? Number(v) : null)}
                options={yearOptions}
                allowEmpty={false}
                placeholder={
                  loadingYears ? "در حال بارگذاری…" : "انتخاب سال"
                }
                disabled={loadingYears || yearOptions.length === 0}
              />
            </div>
            <div className="min-w-[200px]">
              <label className="block text-xs font-bold text-slate-500 mb-1.5">
                تجمیع صنعت
              </label>
              <SearchableSelect
                variant="filter"
                value={aggregation}
                onChange={(v) =>
                  setAggregation((v as AggregationMethod) || "median")
                }
                options={AGGREGATION_OPTIONS.map((o) => ({
                  value: o.value,
                  label: o.label,
                }))}
                allowEmpty={false}
              />
            </div>
            {ge && (
              <div className="text-xs text-slate-500 pb-2">
                {toPersianDigits(ge.meta.industryFirmsWithKpis)} از{" "}
                {toPersianDigits(ge.meta.industryFirmCount)} شرکت بورسی · فاز ۱:
                یک نقطه برای کل شرکت
              </div>
            )}
          </div>

          {geError && (
            <div className="rounded-2xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {geError}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-4">
              <div>
                <h3 className="text-lg font-bold text-slate-800">
                  ماتریس جنرال الکتریک (GE/McKinsey)
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  جذابیت صنعت در برابر توان رقابتی شرکت — بدون تفکیک محصول
                </p>
              </div>

              {ge && (
                <div className="flex flex-wrap gap-2 text-xs">
                  <span className="rounded-lg bg-slate-100 text-slate-700 px-2.5 py-1 font-bold">
                    توان رقابتی: {toPersianDigits(ge.strength.score)} (
                    {GE_BAND_FA[ge.strength.band]})
                  </span>
                  <span className="rounded-lg bg-slate-100 text-slate-700 px-2.5 py-1 font-bold">
                    جذابیت صنعت: {toPersianDigits(ge.attractiveness.score)} (
                    {GE_BAND_FA[ge.attractiveness.band]})
                  </span>
                  <span
                    className="rounded-lg px-2.5 py-1 font-bold text-white"
                    style={{ backgroundColor: ge.point.fill }}
                  >
                    {ge.cell.zoneLabel}
                  </span>
                </div>
              )}

              <div className="h-96 w-full relative">
                <div className="absolute inset-0 grid grid-cols-3 grid-rows-3 gap-1 p-[10%] opacity-20 pointer-events-none">
                  <div className="bg-emerald-500 rounded-tl-xl"></div>
                  <div className="bg-emerald-500"></div>
                  <div className="bg-amber-500 rounded-tr-xl"></div>
                  <div className="bg-emerald-500"></div>
                  <div className="bg-amber-500"></div>
                  <div className="bg-rose-500"></div>
                  <div className="bg-amber-500 rounded-bl-xl"></div>
                  <div className="bg-rose-500"></div>
                  <div className="bg-rose-500 rounded-br-xl"></div>
                </div>
                {loadingGe ? (
                  <div className="h-96 flex items-center justify-center gap-2 text-slate-400 text-sm relative z-10">
                    <Loader2 size={18} className="animate-spin" />
                    در حال محاسبه ماتریس…
                  </div>
                ) : geOption ? (
                  <EChart
                    option={geOption}
                    height={384}
                    className="relative z-10"
                  />
                ) : (
                  <div className="h-96 flex items-center justify-center text-slate-400 text-sm relative z-10">
                    داده‌ای برای نمایش ماتریس نیست
                  </div>
                )}
              </div>

              {ge && (
                <div
                  className="p-4 rounded-2xl border"
                  style={{
                    borderColor: `${ge.point.fill}55`,
                    backgroundColor: `${ge.point.fill}14`,
                  }}
                >
                  <h4 className="font-bold text-slate-800 text-sm mb-1">
                    {ge.cell.strategyTitle}
                  </h4>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {ge.cell.strategyText}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-2 leading-relaxed">
                    {ge.basis.strengthNote}
                  </p>
                </div>
              )}
            </div>

            <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm flex flex-col">
              <div className="flex items-start justify-between gap-3 mb-4">
                <h3 className="text-lg font-bold text-slate-800">
                  تحلیل استراتژیک GE
                </h3>
                <button
                  type="button"
                  onClick={() => void handleGeAiAnalysis()}
                  disabled={!ge || loadingGe || geAiLoading}
                  className="inline-flex items-center gap-2 shrink-0 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold px-3 py-2 transition-colors"
                >
                  {geAiLoading ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <Sparkles size={14} />
                  )}
                  {geAiLoading ? "در حال تحلیل…" : "تحلیل هوش مصنوعی"}
                </button>
              </div>

              {geAiError && (
                <div className="mb-4 rounded-2xl border border-rose-100 bg-rose-50 px-3 py-2 text-xs text-rose-700 leading-relaxed">
                  {geAiError}
                </div>
              )}

              {geAiLoading && !geAiAnalysis && (
                <div className="flex-1 flex flex-col items-center justify-center gap-3 py-10 text-slate-400 text-sm">
                  <Loader2 size={22} className="animate-spin text-slate-500" />
                  در حال ارسال موقعیت GE به هوش مصنوعی…
                </div>
              )}

              {!geAiLoading && !geAiAnalysis && !geAiError && (
                <div className="flex-1 flex flex-col justify-center gap-3 py-6 text-sm text-slate-500 leading-relaxed">
                  <p>
                    پس از محاسبه ماتریس، با دکمه بالا امتیاز توان رقابتی، جذابیت
                    صنعت، خانه ۹تایی و عوامل مؤثر را برای تفسیر استراتژیک به
                    هوش مصنوعی بفرستید.
                  </p>
                  <p className="text-xs text-slate-400">
                    خروجی شامل تفسیر موقعیت، پیامد تخصیص سرمایه و اقدامات
                    اولویت‌دار خواهد بود.
                  </p>
                </div>
              )}

              {geAiAnalysis && (
                <div className="space-y-4">
                  <div className="p-4 bg-indigo-50 rounded-2xl border border-indigo-100">
                    <h4 className="font-bold text-indigo-900 flex items-center gap-2 mb-2">
                      <span>📍</span> تفسیر موقعیت
                    </h4>
                    <p className="text-sm text-indigo-800 leading-relaxed whitespace-pre-wrap">
                      {geAiAnalysis.position}
                    </p>
                  </div>

                  {geAiAnalysis.implications ? (
                    <div className="p-4 bg-amber-50 rounded-2xl border border-amber-100">
                      <h4 className="font-bold text-amber-900 flex items-center gap-2 mb-2">
                        <span>⚖️</span> پیامد استراتژیک
                      </h4>
                      <p className="text-sm text-amber-800 leading-relaxed whitespace-pre-wrap">
                        {geAiAnalysis.implications}
                      </p>
                    </div>
                  ) : null}

                  {geAiAnalysis.actions ? (
                    <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-100">
                      <h4 className="font-bold text-emerald-900 flex items-center gap-2 mb-2">
                        <span>🎯</span> اقدامات اولویت‌دار
                      </h4>
                      <p className="text-sm text-emerald-800 leading-relaxed whitespace-pre-wrap">
                        {geAiAnalysis.actions}
                      </p>
                    </div>
                  ) : null}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === "benchmarks" && (
        <div className="space-y-4 animate-fade-in">
          <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex flex-wrap gap-4 items-end">
            <div className="min-w-[140px]">
              <label className="block text-xs font-bold text-slate-500 mb-1.5">
                سال مبنا
              </label>
              <SearchableSelect
                variant="filter"
                value={year != null ? String(year) : ""}
                onChange={(v) => setYear(v ? Number(v) : null)}
                options={yearOptions}
                allowEmpty={false}
                placeholder={
                  loadingYears ? "در حال بارگذاری…" : "انتخاب سال"
                }
                disabled={loadingYears || yearOptions.length === 0}
              />
            </div>
            <div className="min-w-[200px]">
              <label className="block text-xs font-bold text-slate-500 mb-1.5">
                تجمیع صنعت
              </label>
              <SearchableSelect
                variant="filter"
                value={aggregation}
                onChange={(v) =>
                  setAggregation((v as AggregationMethod) || "median")
                }
                options={AGGREGATION_OPTIONS}
                allowEmpty={false}
                placeholder="روش تجمیع"
              />
            </div>
            {radar && (
              <p className="text-xs text-slate-500 pb-2 max-w-xl leading-relaxed">
                همان محورهای رادار ·{" "}
                {radar.aggregationLabel} ·{" "}
                {toPersianDigits(radar.meta.industryFirmsWithKpis)} از{" "}
                {toPersianDigits(radar.meta.industryFirmCount)} شرکت
              </p>
            )}
          </div>

          {error && (
            <div className="rounded-2xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          )}

          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
            <div className="mb-6 flex items-start justify-between gap-3 flex-wrap">
              <div>
                <h3 className="text-lg font-bold text-slate-800">
                  تحلیل شکاف و نقاط بهبود استراتژیک
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  مقایسه سطری شرکت با صنعت روی KPIهای واقعی رادار (با رعایت جهت
                  بهتر بودن هر شاخص)
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleBmAiAnalysis()}
                disabled={
                  !radar?.axes.length || loadingRadar || bmAiLoading
                }
                className="inline-flex items-center gap-2 shrink-0 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold px-3 py-2 transition-colors"
              >
                {bmAiLoading ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <Sparkles size={14} />
                )}
                {bmAiLoading ? "در حال تحلیل…" : "تحلیل هوش مصنوعی"}
              </button>
            </div>

            {bmAiError && (
              <div className="mb-4 rounded-2xl border border-rose-100 bg-rose-50 px-3 py-2 text-xs text-rose-700 leading-relaxed">
                {bmAiError}
              </div>
            )}

            {bmAiLoading && !bmAiAnalysis && (
              <div className="mb-4 flex items-center gap-2 text-sm text-slate-400">
                <Loader2 size={16} className="animate-spin" />
                در حال اولویت‌بندی شکاف‌ها با هوش مصنوعی…
              </div>
            )}

            {bmAiAnalysis && (
              <div className="mb-6 grid grid-cols-1 lg:grid-cols-3 gap-3">
                <div className="p-4 bg-rose-50 rounded-2xl border border-rose-100">
                  <h4 className="font-bold text-rose-900 text-sm mb-2">
                    شکاف‌های اولویت‌دار
                  </h4>
                  <p className="text-sm text-rose-800 leading-relaxed whitespace-pre-wrap">
                    {bmAiAnalysis.priorityGaps}
                  </p>
                </div>
                <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-100">
                  <h4 className="font-bold text-emerald-900 text-sm mb-2">
                    مزیت‌های قابل حفظ
                  </h4>
                  <p className="text-sm text-emerald-800 leading-relaxed whitespace-pre-wrap">
                    {bmAiAnalysis.keepAdvantages}
                  </p>
                </div>
                <div className="p-4 bg-sky-50 rounded-2xl border border-sky-100">
                  <h4 className="font-bold text-sky-900 text-sm mb-2">
                    برنامه اقدام
                  </h4>
                  <p className="text-sm text-sky-800 leading-relaxed whitespace-pre-wrap">
                    {bmAiAnalysis.actionPlan}
                  </p>
                </div>
              </div>
            )}

            {loadingRadar ? (
              <div className="flex items-center justify-center gap-2 py-16 text-slate-400 text-sm">
                <Loader2 size={18} className="animate-spin" />
                در حال محاسبه شکاف‌ها…
              </div>
            ) : benchmarkRows.length === 0 ? (
              <div className="py-16 text-center text-slate-400 text-sm">
                داده‌ای برای بنچ‌مارک نیست. ابتدا سود و زیان و ترازنامه سال را
                تکمیل کنید.
              </div>
            ) : (
              <div className="space-y-4">
                {benchmarkRows.map((row) => {
                  const tone =
                    row.status === "ahead"
                      ? "emerald"
                      : row.status === "behind"
                        ? "rose"
                        : "slate";

                  return (
                    <div
                      key={row.key}
                      className="flex flex-col md:flex-row md:items-center gap-6 p-4 rounded-2xl border border-slate-100 bg-slate-50 hover:bg-white hover:shadow-md transition-all"
                    >
                      <div className="md:w-1/4">
                        <h4 className="font-bold text-slate-700">
                          {row.label}
                        </h4>
                        <div className="flex flex-wrap gap-3 mt-2 items-baseline">
                          <span className="text-sm font-mono font-black text-slate-800">
                            {row.firmDisplay}
                          </span>
                          <span className="text-sm text-slate-400">vs</span>
                          <span className="text-sm font-mono font-bold text-slate-500">
                            {row.industryDisplay} (صنعت)
                          </span>
                        </div>
                      </div>

                      <div className="md:w-1/4 flex items-center gap-3">
                        <div
                          className={`px-3 py-1 text-xs font-bold rounded-lg font-mono ${
                            tone === "emerald"
                              ? "bg-emerald-100 text-emerald-700"
                              : tone === "rose"
                                ? "bg-rose-100 text-rose-700"
                                : "bg-slate-200 text-slate-600"
                          }`}
                        >
                          {row.gapDisplay}
                        </div>
                        <span className="text-xs text-slate-500 font-medium">
                          {row.status === "ahead"
                            ? "مزیت نسبت به صنعت"
                            : row.status === "behind"
                              ? "شکاف عملکردی"
                              : "قابل محاسبه نیست"}
                        </span>
                      </div>

                      <div className="md:w-2/4">
                        <p
                          className={`text-sm p-3 rounded-xl border leading-relaxed ${
                            tone === "emerald"
                              ? "text-emerald-700 bg-emerald-50 border-emerald-100/50"
                              : tone === "rose"
                                ? "text-rose-700 bg-rose-50 border-rose-100/50"
                                : "text-slate-600 bg-slate-100 border-slate-200/60"
                          }`}
                        >
                          <strong>{row.adviceTitle}:</strong> {row.adviceText}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default IndustryComparison;
