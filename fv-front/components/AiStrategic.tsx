import React, { useEffect, useMemo, useState } from "react";
import {
  Sparkles,
  Globe,
  Factory,
  Scale,
  TrendingUp,
  Layers,
  AlertCircle,
  CheckCircle2,
  FileText,
  ShieldAlert,
  Loader2,
  Download,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { industryComparisonApi } from "../lib/api/industry-comparison.api";
import {
  IndustryComparisonGeResult,
  IndustryComparisonRadarResult,
} from "../lib/api/industry-comparison.types";
import { financialAnalysisApi } from "../lib/api/financial-analysis.api";
import { FinancialAnalysisResult } from "../lib/api/financial-analysis.types";
import { fiscalYearsApi } from "../lib/api/fiscal-years.api";
import { FiscalYear } from "../lib/api/fiscal-years.types";
import { ApiError } from "../lib/api/types";
import {
  getFullStrategicBoardAnalysis,
  type FullStrategicAnalysisResult,
} from "../services/geminiService";
import { toPersianDigits } from "../types";
import ActiveIndustryBanner from "./ActiveIndustryBanner";

const STRATEGY_PROFILES = [
  {
    id: "inflation",
    title: "استراتژی بقا و توسعه در تورم بالا",
    desc: "تمرکز بر حفظ حاشیه سود از طریق قیمت‌گذاری پویا، بهینه‌سازی دوره گردش موجودی کالا و مدیریت سرمایه در گردش.",
    tag: "کلان و مالی",
  },
  {
    id: "wacc",
    title: "بهینه‌سازی ساختار سرمایه و کاهش WACC",
    desc: "مهندسی اهرم مالی، بازپرداخت بدهی‌های گران‌قیمت و بهبود بازده سرمایه با اتکا به داده تحلیل مالی.",
    tag: "تامین مالی",
  },
  {
    id: "ge-matrix",
    title: "موقعیت‌یابی شرکت در ماتریس GE",
    desc: "تفسیر جذابیت صنعت و توان رقابتی شرکت (فاز ۱: یک نقطه برای کل کسب‌وکار در صنعت فعال) برای تخصیص سرمایه.",
    tag: "استراتژی سبد",
  },
  {
    id: "cost-reduction",
    title: "طرح بهبود حاشیه و گردش سرمایه",
    desc: "بستن شکاف‌های رادار/بنچ‌مارک در حاشیه، ROIC، گردش سرمایه و CCC نسبت به صنعت.",
    tag: "تعالی عملیاتی",
  },
];

type ConnStatus = "ok" | "partial" | "missing" | "loading";

function formatPctFraction(v: number | null | undefined): string {
  if (v == null || Number.isNaN(v)) return "ناموجود";
  // FiscalYear stores decimal fraction (e.g. 0.4) or already percent — normalize
  const pct = Math.abs(v) <= 1 ? v * 100 : v;
  return `${toPersianDigits(pct.toFixed(1))}٪`;
}

function pickAnalysisValue(
  rows: FinancialAnalysisResult["roic"] | undefined,
  keys: string[],
  year: number,
): number | null {
  if (!rows?.length) return null;
  for (const key of keys) {
    const row = rows.find((r) => r.key === key || r.label.includes(key));
    if (!row) continue;
    if (row.yearly && row.yearly[year] != null) return row.yearly[year];
    if (row.result != null) return row.result;
    if (row.value != null) return row.value;
  }
  return null;
}

const AiStrategic: React.FC = () => {
  const { user } = useAuth();
  const activeIndustryId = user?.activeIndustryId ?? null;
  const activeIndustryName = user?.activeIndustryName ?? "";

  const [selectedProfile, setSelectedProfile] = useState(STRATEGY_PROFILES[0]);
  const [customContext, setCustomContext] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState(0);
  const [analysisResult, setAnalysisResult] =
    useState<FullStrategicAnalysisResult | null>(null);
  const [workspaceTab, setWorkspaceTab] = useState<"setup" | "results">(
    "setup",
  );
  const [reportTab, setReportTab] = useState("summary");
  const [aiError, setAiError] = useState<string | null>(null);

  const [timeHorizon, setTimeHorizon] = useState("medium");
  const [riskAppetite, setRiskAppetite] = useState("moderate");
  const [fundingSource, setFundingSource] = useState("internal");
  const [competitiveFocus, setCompetitiveFocus] = useState("cost");

  const [year, setYear] = useState<number | null>(null);
  const [availableYears, setAvailableYears] = useState<number[]>([]);
  const [radar, setRadar] = useState<IndustryComparisonRadarResult | null>(
    null,
  );
  const [ge, setGe] = useState<IndustryComparisonGeResult | null>(null);
  const [financial, setFinancial] = useState<FinancialAnalysisResult | null>(
    null,
  );
  const [fiscalYear, setFiscalYear] = useState<FiscalYear | null>(null);
  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  useEffect(() => {
    if (!activeIndustryId) {
      setAvailableYears([]);
      setYear(null);
      setRadar(null);
      setGe(null);
      setFinancial(null);
      setFiscalYear(null);
      return;
    }

    let cancelled = false;
    setDataLoading(true);
    setDataError(null);

    Promise.all([
      industryComparisonApi.availableYears(),
      financialAnalysisApi.availableYears().catch(() => [] as number[]),
    ])
      .then(([radarYears, faYears]) => {
        if (cancelled) return;
        const years = Array.from(
          new Set([...(radarYears ?? []), ...(faYears ?? [])]),
        ).sort((a, b) => a - b);
        setAvailableYears(years);
        setYear((prev) => {
          if (prev != null && years.includes(prev)) return prev;
          return years.length ? years[years.length - 1] : null;
        });
      })
      .catch((err) => {
        if (cancelled) return;
        setDataError(
          err instanceof ApiError
            ? err.message
            : "خطا در دریافت سال‌های دارای داده",
        );
      })
      .finally(() => {
        if (!cancelled) setDataLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeIndustryId]);

  useEffect(() => {
    if (!activeIndustryId || year == null) {
      setRadar(null);
      setGe(null);
      setFinancial(null);
      setFiscalYear(null);
      return;
    }

    let cancelled = false;
    setDataLoading(true);
    setDataError(null);
    setAnalysisResult(null);
    setAiError(null);

    const load = async () => {
      const [radarRes, geRes, faRes, fyRes] = await Promise.allSettled([
        industryComparisonApi.radar({ year, aggregation: "median" }),
        industryComparisonApi.geMatrix({ year, aggregation: "median" }),
        financialAnalysisApi.calculate({
          selectedYears: [year],
          referenceYear: year,
        }),
        fiscalYearsApi.list({
          sortBy: "shamsiYear",
          sortOrder: "desc",
          limit: 50,
        }),
      ]);

      if (cancelled) return;

      setRadar(radarRes.status === "fulfilled" ? radarRes.value : null);
      setGe(geRes.status === "fulfilled" ? geRes.value : null);
      setFinancial(faRes.status === "fulfilled" ? faRes.value : null);

      if (fyRes.status === "fulfilled") {
        const match =
          fyRes.value.items.find((i) => i.shamsiYear === year) ?? null;
        setFiscalYear(match);
      } else {
        setFiscalYear(null);
      }

      const failures = [radarRes, geRes].filter((r) => r.status === "rejected");
      if (failures.length === 2) {
        const first = failures[0] as PromiseRejectedResult;
        setDataError(
          first.reason instanceof ApiError
            ? first.reason.message
            : "داده مقایسه‌ای صنعت برای این سال در دسترس نیست",
        );
      }
    };

    load()
      .catch((err) => {
        if (cancelled) return;
        setDataError(
          err instanceof ApiError ? err.message : "خطا در بارگذاری داده زنده",
        );
      })
      .finally(() => {
        if (!cancelled) setDataLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeIndustryId, year]);

  const connections = useMemo(() => {
    const macroOk =
      fiscalYear?.inflationRate != null || fiscalYear?.riskFreeRate != null;
    const gapOk = Boolean(radar?.axes?.length);
    const geOk = Boolean(ge?.point);
    const planOk = true; // assumptions always available on this page

    return {
      macro: {
        status: (dataLoading
          ? "loading"
          : macroOk
            ? "ok"
            : "partial") as ConnStatus,
        detail: macroOk
          ? `تورم: ${formatPctFraction(fiscalYear?.inflationRate)} | نرخ بدون‌ریسک: ${formatPctFraction(fiscalYear?.riskFreeRate)}`
          : "نرخ تورم/بدون‌ریسک سال مالی ناقص است",
      },
      gap: {
        status: (dataLoading
          ? "loading"
          : gapOk
            ? "ok"
            : "missing") as ConnStatus,
        detail: gapOk
          ? `${radar!.axes.length} شاخص رادار · ${radar!.aggregationLabel}`
          : "رادار رقابتی برای این سال موجود نیست",
      },
      ge: {
        status: (dataLoading
          ? "loading"
          : geOk
            ? "ok"
            : "missing") as ConnStatus,
        detail: geOk
          ? `توان ${toPersianDigits(ge!.strength.score)} · جذابیت ${toPersianDigits(ge!.attractiveness.score)} · ${ge!.cell.zoneLabel}`
          : "ماتریس GE برای این سال موجود نیست",
      },
      plan: {
        status: "ok" as ConnStatus,
        detail: "مفروضات افق، ریسک، تأمین مالی و تمرکز رقابتی همین صفحه",
      },
      financial: {
        status: (dataLoading
          ? "loading"
          : financial
            ? "ok"
            : "partial") as ConnStatus,
        detail: financial
          ? `تحلیل مالی سال ${toPersianDigits(year ?? "")} متصل`
          : "تحلیل مالی در دسترس نیست",
      },
    };
  }, [dataLoading, fiscalYear, radar, ge, financial, year]);

  const canGenerate =
    Boolean(activeIndustryId) &&
    year != null &&
    (Boolean(radar?.axes?.length) || Boolean(ge) || Boolean(financial));

  const runLoadingSteps = async () => {
    for (let i = 0; i <= 4; i++) {
      setLoadingStep(i);
      await new Promise((r) => setTimeout(r, 350));
    }
  };

  const generateAiAnalysis = async () => {
    if (!canGenerate || isLoading) return;
    setWorkspaceTab("results");
    setReportTab("summary");
    setIsLoading(true);
    setAiError(null);
    setAnalysisResult(null);
    await runLoadingSteps();

    const horizonText =
      timeHorizon === "short"
        ? "کوتاه‌مدت (یک‌ساله)"
        : timeHorizon === "medium"
          ? "میان‌مدت (سه‌ساله)"
          : "بلندمدت (پنج‌ساله)";
    const riskText =
      riskAppetite === "conservative"
        ? "تدافعی و حفظ بقا"
        : riskAppetite === "moderate"
          ? "متعادل و بهینه‌سازی"
          : "تهاجمی و توسعه بازار";
    const fundingText =
      fundingSource === "bank"
        ? "تسهیلات بانکی و اوراق بدهی"
        : fundingSource === "equity"
          ? "افزایش سرمایه و آورده سهامداران"
          : "سود انباشته و منابع داخلی";
    const focusText =
      competitiveFocus === "cost"
        ? "رهبری هزینه و کاهش بهای تمام‌شده"
        : competitiveFocus === "diff"
          ? "تمایز محصول و کیفیت"
          : "تمرکز بر موقعیت رقابتی قوی در صنعت فعال";

    const liveData = {
      industry: {
        id: activeIndustryId,
        name: activeIndustryName || radar?.industryName || ge?.industryName,
        year,
        status: activeIndustryId ? "ok" : "missing",
      },
      macro: {
        status: connections.macro.status,
        shamsiYear: year,
        inflationRate: fiscalYear?.inflationRate ?? null,
        riskFreeRate: fiscalYear?.riskFreeRate ?? null,
        note: "دلار و نقدینگی کل در این نسخه از FiscalYear موجود نیست",
      },
      radar: radar
        ? {
            status: "ok",
            aggregation: radar.aggregationLabel,
            axes: radar.axes.map((a) => ({
              metric: a.label,
              firm: a.firm,
              industry: a.industry,
              better: a.better,
              unit: a.unit,
            })),
            meta: radar.meta,
          }
        : { status: "missing" },
      geMatrix: ge
        ? {
            status: "ok",
            note: "فاز ۱: یک نقطه برای کل شرکت در صنعت فعال (نه سبد چندمحصولی)",
            competitiveStrength: ge.point.competitiveStrength,
            marketAttractiveness: ge.point.marketAttractiveness,
            cell: ge.cell,
            strengthFactors: ge.strength.factors.map((f) => ({
              metric: f.label,
              firm: f.firm,
              industry: f.industry,
              score: f.score,
            })),
            attractivenessFactors: ge.attractiveness.factors.map((f) => ({
              factor: f.label,
              raw: f.raw,
              score: f.score,
            })),
          }
        : { status: "missing" },
      financialAnalysis: financial
        ? {
            status: "ok",
            loanRate: financial.params.loanRate,
            sample: {
              roic: pickAnalysisValue(financial.roic, ["roic", "ROIC"], year!),
              wacc: pickAnalysisValue(financial.wacc, ["wacc", "WACC"], year!),
            },
          }
        : { status: "missing" },
      planning: {
        status: "ok",
        note: "DCF کامل هنوز منبع واحد ندارد؛ از مفروضات صفحه استفاده شده است",
        timeHorizon: horizonText,
        riskAppetite: riskText,
        fundingSource: fundingText,
        competitiveFocus: focusText,
      },
    };

    try {
      const result = await getFullStrategicBoardAnalysis({
        profile: {
          id: selectedProfile.id,
          title: selectedProfile.title,
          desc: selectedProfile.desc,
        },
        assumptions: {
          timeHorizon: horizonText,
          riskAppetite: riskText,
          fundingSource: fundingText,
          competitiveFocus: focusText,
          customContext: customContext || "بدون مفروضات تکمیلی",
        },
        liveData,
      });
      setAnalysisResult(result);
    } catch (err) {
      setAnalysisResult(null);
      setAiError(
        err instanceof ApiError
          ? err.message
          : "خطا در دریافت تحلیل از هوش مصنوعی. تنظیمات AI ادمین و اتصال را بررسی کنید.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  const StatusIcon = ({ status }: { status: ConnStatus }) => {
    if (status === "loading") {
      return <Loader2 size={16} className="text-slate-400 animate-spin" />;
    }
    if (status === "ok") {
      return <CheckCircle2 size={16} className="text-emerald-500" />;
    }
    if (status === "partial") {
      return <AlertCircle size={16} className="text-amber-500" />;
    }
    return <AlertCircle size={16} className="text-rose-500" />;
  };

  if (!activeIndustryId) {
    return (
      <div className="rounded-2xl border border-amber-100 bg-amber-50 p-6 text-amber-900">
        ابتدا صنعت فعال را در پروفایل انتخاب کنید تا تحلیل استراتژیک روی داده
        واقعی صنعت اجرا شود.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-start gap-4 flex-wrap">
        <div>
          <h2 className="text-2xl font-black text-slate-800 mb-2 flex items-center gap-2">
            <Sparkles className="text-amber-500 animate-pulse" size={26} />
            تحلیل استراتژیک هوشمند AI
          </h2>
          <p className="text-slate-500">
            تلفیق هوش مصنوعی بک‌اند با داده زنده رادار، GE و تحلیل مالی صنعت فعال
          </p>
        </div>
        <div className="bg-slate-800/5 text-slate-600 px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-2 border border-slate-200">
          <div
            className={`w-2 h-2 rounded-full ${canGenerate ? "bg-emerald-500" : "bg-amber-400"}`}
          />
          {canGenerate ? "داده زنده آماده" : "داده ناقص"}
        </div>
      </div>

      <div className="w-full">
        <ActiveIndustryBanner
          industryName={activeIndustryName}
          mode="list"
          endSlot={
            <select
              className="text-xs font-bold bg-white border border-blue-200 rounded-lg px-2.5 py-1.5 text-slate-700 min-w-[120px]"
              value={year ?? ""}
              onChange={(e) =>
                setYear(e.target.value ? Number(e.target.value) : null)
              }
              disabled={!availableYears.length}
              aria-label="سال مبنا"
            >
              {availableYears.length === 0 ? (
                <option value="">سال موجود نیست</option>
              ) : (
                availableYears.map((y) => (
                  <option key={y} value={y}>
                    سال {toPersianDigits(y)}
                  </option>
                ))
              )}
            </select>
          }
        />
      </div>

      {dataError && (
        <div className="rounded-2xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {dataError}
        </div>
      )}

      <div className="flex gap-2 border-b border-slate-200 pb-px">
        <button
          type="button"
          onClick={() => setWorkspaceTab("setup")}
          className={`px-5 py-3 text-sm font-bold transition-all relative whitespace-nowrap ${
            workspaceTab === "setup"
              ? "text-blue-600"
              : "text-slate-500 hover:text-slate-700"
          }`}
        >
          ۱. انتخاب‌ها و مفروضات
          {workspaceTab === "setup" && (
            <div className="absolute bottom-0 left-0 w-full h-0.5 bg-blue-600 rounded-t-md" />
          )}
        </button>
        <button
          type="button"
          onClick={() => setWorkspaceTab("results")}
          className={`px-5 py-3 text-sm font-bold transition-all relative whitespace-nowrap ${
            workspaceTab === "results"
              ? "text-blue-600"
              : "text-slate-500 hover:text-slate-700"
          }`}
        >
          ۲. نتیجه تحلیل هوش مصنوعی
          {isLoading && (
            <Loader2
              size={12}
              className="inline-block mr-1.5 animate-spin text-blue-500"
            />
          )}
          {workspaceTab === "results" && (
            <div className="absolute bottom-0 left-0 w-full h-0.5 bg-blue-600 rounded-t-md" />
          )}
        </button>
      </div>

      {workspaceTab === "setup" && (
        <div className="space-y-4 animate-fade-in">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
            {/* Column 1: connections */}
            <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm space-y-4 h-full">
              <h3 className="text-sm font-bold text-slate-800 border-b border-slate-50 pb-3 flex items-center gap-2">
                <Layers size={16} className="text-blue-500" />
                اتصالات داده زنده
              </h3>
              <div className="space-y-2.5">
                {(
                  [
                    ["macro", "داده‌های کلان (سال مالی)", Globe, "blue"],
                    ["gap", "شکاف رقابتی (رادار)", Scale, "indigo"],
                    ["ge", "موقعیت شرکت در ماتریس GE", Factory, "purple"],
                    ["plan", "مفروضات برنامه‌ریزی", TrendingUp, "amber"],
                    ["financial", "تحلیل مالی سازمانی", FileText, "emerald"],
                  ] as const
                ).map(([key, title, Icon, tone]) => (
                  <div
                    key={key}
                    className="p-3 bg-slate-50/50 rounded-2xl border border-slate-100 flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                          tone === "blue"
                            ? "bg-blue-50 text-blue-600"
                            : tone === "indigo"
                              ? "bg-indigo-50 text-indigo-600"
                              : tone === "purple"
                                ? "bg-purple-50 text-purple-600"
                                : tone === "amber"
                                  ? "bg-amber-50 text-amber-600"
                                  : "bg-emerald-50 text-emerald-600"
                        }`}
                      >
                        <Icon size={16} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-700">
                          {title}
                        </p>
                        <p className="text-[10px] text-slate-400 leading-relaxed">
                          {connections[key].detail}
                        </p>
                      </div>
                    </div>
                    <StatusIcon status={connections[key].status} />
                  </div>
                ))}
              </div>
            </div>

            {/* Column 2: scenarios */}
            <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm space-y-4 h-full">
              <h3 className="text-sm font-bold text-slate-800 border-b border-slate-50 pb-3">
                انتخاب سناریوی تحلیل
              </h3>
              <div className="space-y-2.5">
                {STRATEGY_PROFILES.map((profile) => (
                  <button
                    key={profile.id}
                    type="button"
                    onClick={() => {
                      setSelectedProfile(profile);
                      setAnalysisResult(null);
                    }}
                    className={`w-full text-right p-3.5 rounded-2xl border transition-all space-y-1.5 ${
                      selectedProfile.id === profile.id
                        ? "border-blue-500 bg-blue-50/40 shadow-sm"
                        : "border-slate-100 hover:border-slate-200 bg-white"
                    }`}
                  >
                    <div className="flex justify-between items-center w-full">
                      <span className="text-[10px] font-bold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">
                        {profile.tag}
                      </span>
                      {selectedProfile.id === profile.id && (
                        <div className="w-2 h-2 rounded-full bg-blue-600" />
                      )}
                    </div>
                    <h4 className="text-xs font-bold text-slate-800">
                      {profile.title}
                    </h4>
                    <p className="text-[10px] text-slate-500 leading-relaxed font-light">
                      {profile.desc}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            {/* Column 3: assumptions */}
            <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm space-y-4 h-full">
              <h3 className="text-sm font-bold text-slate-800 border-b border-slate-50 pb-3">
                تنظیمات و مفروضات
              </h3>

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-500">
                  افق زمانی
                </label>
                <div className="grid grid-cols-3 gap-1 bg-slate-50 p-1 rounded-xl border border-slate-100">
                  {(
                    [
                      ["short", "۱ ساله"],
                      ["medium", "۳ ساله"],
                      ["long", "۵ ساله"],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setTimeHorizon(id)}
                      className={`py-1.5 text-[10px] font-bold rounded-lg transition-all ${
                        timeHorizon === id
                          ? "bg-slate-900 text-white shadow-sm"
                          : "text-slate-500 hover:text-slate-700"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-500">
                  ریسک‌پذیری
                </label>
                <div className="grid grid-cols-3 gap-1 bg-slate-50 p-1 rounded-xl border border-slate-100">
                  {(
                    [
                      ["conservative", "تدافعی"],
                      ["moderate", "متعادل"],
                      ["aggressive", "تهاجمی"],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setRiskAppetite(id)}
                      className={`py-1.5 text-[10px] font-bold rounded-lg transition-all ${
                        riskAppetite === id
                          ? "bg-slate-900 text-white shadow-sm"
                          : "text-slate-500 hover:text-slate-700"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-500">
                  تأمین مالی
                </label>
                <div className="grid grid-cols-3 gap-1 bg-slate-50 p-1 rounded-xl border border-slate-100">
                  {(
                    [
                      ["bank", "بانکی"],
                      ["equity", "سرمایه"],
                      ["internal", "داخلی"],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setFundingSource(id)}
                      className={`py-1.5 text-[10px] font-bold rounded-lg transition-all ${
                        fundingSource === id
                          ? "bg-slate-900 text-white shadow-sm"
                          : "text-slate-500 hover:text-slate-700"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-500">
                  تمرکز رقابتی
                </label>
                <div className="grid grid-cols-3 gap-1 bg-slate-50 p-1 rounded-xl border border-slate-100">
                  {(
                    [
                      ["cost", "هزینه"],
                      ["diff", "تمایز"],
                      ["niche", "موقعیت قوی"],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setCompetitiveFocus(id)}
                      className={`py-1.5 text-[10px] font-bold rounded-lg transition-all ${
                        competitiveFocus === id
                          ? "bg-slate-900 text-white shadow-sm"
                          : "text-slate-500 hover:text-slate-700"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-500">
                  مفروضات تکمیلی
                </label>
                <textarea
                  value={customContext}
                  onChange={(e) => setCustomContext(e.target.value)}
                  rows={3}
                  className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                  placeholder="محدودیت تسهیلات، فشار قیمت‌گذاری، …"
                />
              </div>

              <button
                type="button"
                onClick={() => void generateAiAnalysis()}
                disabled={!canGenerate || isLoading || dataLoading}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-sm font-bold px-4 py-3 transition-colors"
              >
                {isLoading ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <Sparkles size={16} />
                )}
                {isLoading
                  ? "در حال تولید تحلیل…"
                  : "تولید تحلیل و رفتن به نتایج"}
              </button>

              {!canGenerate && (
                <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-100 rounded-xl px-3 py-2 leading-relaxed">
                  برای تولید تحلیل، حداقل یکی از رادار، GE یا تحلیل مالی باید برای
                  سال انتخابی موجود باشد.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {workspaceTab === "results" && (
        <div className="animate-fade-in">
          {isLoading ? (
            <div className="bg-slate-950 text-white rounded-3xl p-8 min-h-[420px] flex flex-col justify-center">
              <div className="space-y-4 max-w-md mx-auto w-full">
                <p className="text-sm font-bold text-amber-300 mb-4">
                  در حال آماده‌سازی گزارش از داده زنده و مدل AI…
                </p>
                {[
                  "خواندن رادار و شکاف‌های صنعت",
                  "موقعیت‌یابی ماتریس GE",
                  "ادغام تحلیل مالی و مفروضات",
                  "ارسال به موتور STRATEGIC_ANALYSIS",
                  "تولید SWOT و نقشه راه",
                ].map((label, idx) => (
                  <div key={label} className="flex items-center gap-3">
                    <div
                      className={`w-5 h-5 rounded-full flex items-center justify-center text-xs ${
                        loadingStep >= idx
                          ? "bg-blue-500 text-white"
                          : "bg-slate-800 text-slate-500"
                      }`}
                    >
                      {loadingStep > idx ? "✓" : idx + 1}
                    </div>
                    <span
                      className={`text-xs ${
                        loadingStep >= idx
                          ? "text-slate-100 font-bold"
                          : "text-slate-500"
                      }`}
                    >
                      {label}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : analysisResult ? (
            <div className="space-y-6">
              {aiError && (
                <div className="rounded-2xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                  {aiError}
                </div>
              )}

              <div className="bg-gradient-to-r from-slate-900 to-indigo-950 p-6 rounded-3xl text-white shadow-lg">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <span className="text-xs bg-blue-500/20 text-blue-300 border border-blue-500/30 px-3 py-1 rounded-full font-semibold">
                      گزارش نهایی هوش مصنوعی (داده زنده)
                    </span>
                    <h3 className="text-xl font-bold mt-2.5 mb-1.5">
                      {selectedProfile.title}
                    </h3>
                    <p className="text-xs text-slate-400">
                      سال {toPersianDigits(year ?? "")} · صنعت{" "}
                      {activeIndustryName || "—"}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      className="bg-white/10 hover:bg-white/20 text-white px-4 py-2.5 rounded-xl text-xs font-bold transition-all"
                      onClick={() => setWorkspaceTab("setup")}
                    >
                      بازگشت به انتخاب‌ها
                    </button>
                    <button
                      type="button"
                      className="bg-white/10 hover:bg-white/20 text-white px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2"
                      onClick={() => void generateAiAnalysis()}
                    >
                      <Download size={14} />
                      تولید مجدد
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mt-6 pt-5 border-t border-white/10 text-right">
                  <div>
                    <p className="text-[10px] text-slate-400">سطح ریسک</p>
                    <p className="text-xs font-bold text-amber-400 mt-1">
                      {analysisResult.riskLevel}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-400">تمرکز استراتژی</p>
                    <p className="text-xs font-bold text-blue-400 mt-1">
                      {analysisResult.focus}
                    </p>
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <p className="text-[10px] text-slate-400">اثر مورد انتظار</p>
                    <p className="text-xs font-bold text-emerald-400 mt-1">
                      {analysisResult.roiEffect}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex bg-white p-1.5 rounded-2xl border border-slate-100 shadow-sm gap-1 overflow-x-auto">
                {(
                  [
                    ["summary", "۱. خلاصه مدیریتی"],
                    ["swot", "۲. تحلیل SWOT"],
                    ["strategies", "۳. راهبردهای عملیاتی"],
                    ["roadmap", "۴. نقشه راه"],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setReportTab(id)}
                    className={`px-5 py-3 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                      reportTab === id
                        ? "bg-slate-900 text-white"
                        : "text-slate-500 hover:text-slate-800 hover:bg-slate-50"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm min-h-[300px]">
                {reportTab === "summary" && (
                  <div className="space-y-6">
                    <div>
                      <h4 className="text-base font-black text-slate-800 mb-3 flex items-center gap-2">
                        <FileText size={18} className="text-blue-500" />
                        گزاره استراتژیک و دورنمای تحلیلی
                      </h4>
                      <p className="text-slate-600 text-xs leading-relaxed font-light text-justify bg-slate-50 p-4 rounded-2xl border border-slate-100 whitespace-pre-wrap">
                        {analysisResult.summary}
                      </p>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-slate-50">
                      <div className="p-4 bg-emerald-50/40 rounded-2xl border border-emerald-100/50">
                        <p className="text-[10px] text-emerald-800 font-bold mb-1">
                          هدف هزینه سرمایه / تأمین مالی
                        </p>
                        <p className="text-xs text-slate-700 leading-relaxed font-light">
                          {analysisResult.metrics.waccTarget}
                        </p>
                      </div>
                      <div className="p-4 bg-blue-50/40 rounded-2xl border border-blue-100/50">
                        <p className="text-[10px] text-blue-800 font-bold mb-1">
                          هدف حاشیه سود
                        </p>
                        <p className="text-xs text-slate-700 leading-relaxed font-light">
                          {analysisResult.metrics.marginTarget}
                        </p>
                      </div>
                      <div className="p-4 bg-amber-50/40 rounded-2xl border border-amber-100/50">
                        <p className="text-[10px] text-amber-800 font-bold mb-1">
                          هدف گردش / CCC
                        </p>
                        <p className="text-xs text-slate-700 leading-relaxed font-light">
                          {analysisResult.metrics.assetTurnoverTarget}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {reportTab === "swot" && (
                  <div className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {(
                        [
                          ["strengths", "نقاط قوت", "emerald", CheckCircle2],
                          ["weaknesses", "نقاط ضعف", "red", ShieldAlert],
                          ["opportunities", "فرصت‌ها", "blue", TrendingUp],
                          ["threats", "تهدیدها", "amber", AlertCircle],
                        ] as const
                      ).map(([key, title, tone, Icon]) => (
                        <div
                          key={key}
                          className={`p-5 rounded-2xl border space-y-2.5 ${
                            tone === "emerald"
                              ? "bg-emerald-50/30 border-emerald-100/30"
                              : tone === "red"
                                ? "bg-red-50/30 border-red-100/30"
                                : tone === "blue"
                                  ? "bg-blue-50/30 border-blue-100/30"
                                  : "bg-amber-50/30 border-amber-100/30"
                          }`}
                        >
                          <h5
                            className={`text-xs font-bold flex items-center gap-1.5 ${
                              tone === "emerald"
                                ? "text-emerald-700"
                                : tone === "red"
                                  ? "text-red-700"
                                  : tone === "blue"
                                    ? "text-blue-700"
                                    : "text-amber-700"
                            }`}
                          >
                            <Icon size={16} />
                            {title}
                          </h5>
                          <ul className="space-y-2">
                            {(analysisResult.swot[key] || []).map(
                              (item, idx) => (
                                <li
                                  key={idx}
                                  className="text-[11px] text-slate-600 leading-relaxed list-disc list-inside pr-1 font-light"
                                >
                                  {item}
                                </li>
                              ),
                            )}
                            {(analysisResult.swot[key] || []).length === 0 && (
                              <li className="text-[11px] text-slate-400">
                                موردی استخراج نشد
                              </li>
                            )}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {reportTab === "strategies" && (
                  <div className="space-y-4">
                    {analysisResult.strategies.map((strat, index) => (
                      <div
                        key={index}
                        className="p-4 bg-slate-50 rounded-2xl border border-slate-100 flex flex-col gap-2"
                      >
                        <div className="flex items-center gap-2">
                          <span className="w-5 h-5 rounded-lg bg-blue-600/10 text-blue-600 text-xs font-bold flex items-center justify-center">
                            {index + 1}
                          </span>
                          <h5 className="text-xs font-bold text-slate-800">
                            {strat.title}
                          </h5>
                        </div>
                        <p className="text-[11px] text-slate-600 leading-relaxed font-light pr-7 whitespace-pre-wrap">
                          {strat.desc}
                        </p>
                      </div>
                    ))}
                    {analysisResult.strategies.length === 0 && (
                      <p className="text-sm text-slate-400">
                        راهبرد ساختاریافته‌ای برنگشت.
                      </p>
                    )}
                  </div>
                )}

                {reportTab === "roadmap" && (
                  <div className="relative border-r border-slate-100 mr-3 pr-6 space-y-6">
                    {analysisResult.roadmap.map((step, idx) => (
                      <div key={idx} className="relative">
                        <div className="absolute -right-[29px] top-1.5 w-4 h-4 rounded-full bg-blue-600 border-4 border-white shadow-sm" />
                        <div>
                          <span className="text-[10px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">
                            {step.phase}
                          </span>
                          <h5 className="text-xs font-bold text-slate-800 mt-2 mb-1">
                            {step.title}
                          </h5>
                          <p className="text-[11px] text-slate-500 leading-relaxed font-light whitespace-pre-wrap">
                            {step.desc}
                          </p>
                        </div>
                      </div>
                    ))}
                    {analysisResult.roadmap.length === 0 && (
                      <p className="text-sm text-slate-400">
                        نقشه راه ساختاریافته‌ای برنگشت.
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-10 text-center space-y-4 min-h-[360px] flex flex-col items-center justify-center">
              <Sparkles className="text-amber-500" size={36} />
              <h3 className="text-xl font-black text-slate-800">
                هنوز تحلیلی تولید نشده
              </h3>
              <p className="text-sm text-slate-500 max-w-md leading-relaxed">
                از زبانه «انتخاب‌ها و مفروضات» سناریو را تنظیم کنید و دکمه تولید
                را بزنید؛ لودینگ همین‌جا نمایش داده می‌شود.
              </p>
              {aiError && (
                <div className="rounded-xl border border-rose-100 bg-rose-50 px-3 py-2 text-xs text-rose-700 max-w-md">
                  {aiError}
                </div>
              )}
              <button
                type="button"
                onClick={() => setWorkspaceTab("setup")}
                className="rounded-xl bg-slate-900 text-white text-xs font-bold px-4 py-2.5"
              >
                رفتن به انتخاب‌ها
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default AiStrategic;
