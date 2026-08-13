import { IndustryComparison } from "../types";
import { aiApi } from "../lib/api/ai.api";
import type {
  IndustryComparisonGeResult,
  IndustryComparisonRadarResult,
} from "../lib/api/industry-comparison.types";

export type RadarCompetitiveAnalysis = {
  strengths: string;
  weaknesses: string;
  recommendations: string;
  raw: string;
};

export type GeMatrixAiAnalysis = {
  position: string;
  implications: string;
  actions: string;
  raw: string;
};

export type BenchmarkGapAiAnalysis = {
  priorityGaps: string;
  keepAdvantages: string;
  actionPlan: string;
  raw: string;
};

export const getStrategicAnalysis = async (
  metrics: IndustryComparison[],
  context: string,
) => {
  const prompt = `
    به عنوان یک تحلیلگر خبره مالی، داده‌های زیر را که مقایسه عملکرد شرکت با صنعت است تحلیل کنید:
    ${JSON.stringify(metrics)}
    
    محتوای اضافی: ${context}
    
    لطفاً موارد زیر را ارائه دهید:
    1. نقاط قوت و ضعف کلیدی (SWOT).
    2. تحلیل شکاف (Gap Analysis) نسبت به بهترین‌های صنعت.
    3. استراتژی‌های پیشنهادی برای بهبود ROIC و کاهش WACC.
    4. تحلیل ماتریس GE (اگر داده کافی است).
    
    پاسخ را به زبان فارسی حرفه‌ای و با فرمت Markdown برگردانید.
  `;

  try {
    const result = await aiApi.chat({
      prompt,
      context: "You are an expert financial analyst for FINOVATE 360.",
      task: "STRATEGIC_ANALYSIS",
    });
    return result.content;
  } catch (error) {
    console.error("AI Analysis Error:", error);
    return "خطا در دریافت تحلیل هوشمند. لطفا دوباره تلاش کنید.";
  }
};

function formatAxisValue(
  value: number | null,
  unit: "percent" | "ratio" | "days",
): string {
  if (value == null || Number.isNaN(value)) return "ناموجود";
  if (unit === "percent") return `${value.toFixed(1)}٪`;
  if (unit === "days") return `${value.toFixed(0)} روز`;
  return value.toFixed(2);
}

function bandFa(band: string): string {
  if (band === "high") return "بالا";
  if (band === "mid") return "متوسط";
  if (band === "low") return "پایین";
  return band;
}

function buildRadarPayload(radar: IndustryComparisonRadarResult) {
  return {
    year: radar.year,
    industryName: radar.industryName,
    aggregation: radar.aggregationLabel,
    capitalBasis: radar.basis.capitalLabel,
    capitalNote: radar.basis.capitalNote,
    firmDataComplete: radar.meta.firmDataComplete,
    industrySample: `${radar.meta.industryFirmsWithKpis} از ${radar.meta.industryFirmCount} شرکت`,
    axes: radar.axes.map((axis) => {
      const gap =
        axis.firm != null && axis.industry != null
          ? axis.firm - axis.industry
          : null;
      const ahead =
        gap == null
          ? null
          : axis.better === "higher"
            ? gap > 0
            : gap < 0;

      return {
        metric: axis.label,
        unit: axis.unit,
        betterWhen: axis.better === "higher" ? "بالاتر بهتر" : "پایین‌تر بهتر",
        firm: formatAxisValue(axis.firm, axis.unit),
        industry: formatAxisValue(axis.industry, axis.unit),
        firmAheadOfIndustry: ahead,
      };
    }),
  };
}

function buildGePayload(ge: IndustryComparisonGeResult) {
  return {
    year: ge.year,
    industryName: ge.industryName,
    aggregation: ge.aggregationLabel,
    point: {
      name: ge.point.name,
      competitiveStrength: ge.point.competitiveStrength,
      marketAttractiveness: ge.point.marketAttractiveness,
    },
    cell: {
      strengthBand: bandFa(ge.cell.strengthBand),
      attractivenessBand: bandFa(ge.cell.attractivenessBand),
      zone: ge.cell.zone,
      zoneLabel: ge.cell.zoneLabel,
      strategyTitle: ge.cell.strategyTitle,
      strategyText: ge.cell.strategyText,
    },
    strengthFactors: ge.strength.factors.map((f) => ({
      metric: f.label,
      firm: formatAxisValue(f.firm, f.unit),
      industry: formatAxisValue(f.industry, f.unit),
      betterWhen: f.better === "higher" ? "بالاتر بهتر" : "پایین‌تر بهتر",
      factorScore: f.score,
    })),
    attractivenessFactors: ge.attractiveness.factors.map((f) => ({
      factor: f.label,
      weight: f.weight,
      raw: f.raw,
      factorScore: f.score,
      note: f.note ?? null,
    })),
    meta: {
      industrySample: `${ge.meta.industryFirmsWithKpis} از ${ge.meta.industryFirmCount} شرکت`,
      industrySalesGrowthPct: ge.meta.industrySalesGrowthPct,
      hasIndustryYearConstant: ge.meta.hasIndustryYearConstant,
      hasPriorYearIndustrySales: ge.meta.hasPriorYearIndustrySales,
      firmRevenue: ge.meta.firmRevenue,
    },
    methodology: ge.basis,
  };
}

function extractJsonObject(text: string): Record<string, unknown> | null {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = (fenced?.[1] ?? text).trim();
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try {
    return JSON.parse(candidate.slice(start, end + 1)) as Record<
      string,
      unknown
    >;
  } catch {
    // Trailing commas / soft failures — try a light cleanup
    try {
      const cleaned = candidate
        .slice(start, end + 1)
        .replace(/,\s*([}\]])/g, "$1");
      return JSON.parse(cleaned) as Record<string, unknown>;
    } catch {
      return null;
    }
  }
}

/** Normalize AI JSON fields that may arrive as string, array, or objects. */
function normalizeAiText(value: unknown): string {
  if (value == null) return "";

  if (typeof value === "string") {
    return value.trim();
  }

  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }

  if (Array.isArray(value)) {
    const lines = value
      .map((item, index) => {
        if (typeof item === "string") {
          const t = item.trim();
          if (!t) return "";
          return /^\d+[\).\-:،]/.test(t) ? t : `${index + 1}. ${t}`;
        }
        if (item && typeof item === "object") {
          const obj = item as Record<string, unknown>;
          const title =
            normalizeAiText(
              obj.title ??
                obj.action ??
                obj.name ??
                obj.text ??
                obj.description ??
                obj.summary,
            ) || "";
          const owner = normalizeAiText(obj.owner ?? obj.مسئول ?? obj.ownerRole);
          const horizon = normalizeAiText(
            obj.horizon ?? obj.timeframe ?? obj.افق ?? obj.timeline,
          );
          const success = normalizeAiText(
            obj.successMetric ??
              obj.metric ??
              obj.kpi ??
              obj.معیار ??
              obj.criterion,
          );
          const detail = normalizeAiText(
            obj.detail ?? obj.details ?? obj.why ?? obj.rationale,
          );

          const parts = [
            title,
            owner ? `مالک: ${owner}` : "",
            horizon ? `افق: ${horizon}` : "",
            success ? `معیار موفقیت: ${success}` : "",
            detail,
          ].filter(Boolean);

          if (parts.length === 0) return "";
          const body = parts.join(" — ");
          return `${index + 1}. ${body}`;
        }
        return "";
      })
      .filter(Boolean);
    return lines.join("\n");
  }

  if (typeof value === "object") {
    const obj = value as Record<string, unknown>;
    // Prefer known narrative keys, else join values
    const preferred =
      obj.text ??
      obj.content ??
      obj.summary ??
      obj.description ??
      obj.actions ??
      obj.items;
    if (preferred != null && preferred !== value) {
      return normalizeAiText(preferred);
    }
    return Object.values(obj)
      .map((v) => normalizeAiText(v))
      .filter(Boolean)
      .join("\n");
  }

  return "";
}

function pickField(
  parsed: Record<string, unknown> | null,
  keys: string[],
): string {
  if (!parsed) return "";
  for (const key of keys) {
    if (key in parsed) {
      const text = normalizeAiText(parsed[key]);
      if (text) return text;
    }
  }
  return "";
}

export const getRadarCompetitiveAnalysis = async (
  radar: IndustryComparisonRadarResult,
): Promise<RadarCompetitiveAnalysis> => {
  const payload = buildRadarPayload(radar);

  const prompt = `
شما یک مشاور ارشد استراتژی و تحلیل مالی در سطح CFO هستید و برای پلتفرم FINOVATE 360 کار می‌کنید.

ماموریت: بر اساس داده‌های واقعی «مقایسه شرکت با صنعت» (نمودار رادار رقابتی)، یک تحلیل حرفه‌ای، مختصر و قابل اقدام بنویسید.

قواعد:
- فقط بر اساس دادهٔ ورودی قضاوت کنید؛ عدد جعلی نسازید.
- اگر مقدار «ناموجود» است، صریحاً بگویید داده ناقص است و از نتیجه‌گیری قطعی پرهیز کنید.
- جهت بهتر بودن هر شاخص (بالاتر/پایین‌تر بهتر) را رعایت کنید.
- لحن فارسی رسمی، دقیق و مدیریتی باشد.
- از کلی‌گویی بدون ارجاع به شاخص‌های مشخص خودداری کنید.

داده ورودی:
${JSON.stringify(payload, null, 2)}

خروجی را فقط و فقط به صورت JSON معتبر برگردانید (بدون متن اضافه).
مقدار هر فیلد می‌تواند رشته یا آرایه رشته باشد:
{
  "strengths": "...",
  "weaknesses": "...",
  "recommendations": ["اقدام ۱ با مالک و افق", "اقدام ۲", "اقدام ۳"]
}
`.trim();

  const result = await aiApi.chat({
    prompt,
    context:
      "You are a senior financial strategy advisor for FINOVATE 360. Reply in Persian. Prefer structured JSON when asked.",
    task: "STRATEGIC_ANALYSIS",
    temperature: 0.3,
  });

  const parsed = extractJsonObject(result.content);
  const strengths = pickField(parsed, ["strengths", "strength", "نقاط_قوت"]);
  const weaknesses = pickField(parsed, [
    "weaknesses",
    "weakness",
    "نقاط_ضعف",
  ]);
  const recommendations = pickField(parsed, [
    "recommendations",
    "actions",
    "recommendation",
    "پیشنهادها",
  ]);

  if (strengths || weaknesses || recommendations) {
    return {
      strengths:
        strengths || "نقطه قوت مشخصی از دادهٔ فعلی قابل استخراج نبود.",
      weaknesses:
        weaknesses || "شکاف عملکردی مشخصی از دادهٔ فعلی قابل استخراج نبود.",
      recommendations:
        recommendations ||
        "پیشنهاد عملیاتی مشخصی از دادهٔ فعلی استخراج نشد.",
      raw: result.content,
    };
  }

  return {
    strengths: result.content,
    weaknesses: "",
    recommendations: "",
    raw: result.content,
  };
};

export const getGeMatrixAiAnalysis = async (
  ge: IndustryComparisonGeResult,
): Promise<GeMatrixAiAnalysis> => {
  const payload = buildGePayload(ge);

  const prompt = `
شما مشاور ارشد استراتژی پرتفوی و تخصیص سرمایه در سطح هیئت‌مدیره هستید و برای FINOVATE 360 کار می‌کنید.

ماموریت: موقعیت شرکت را در ماتریس GE/McKinsey (فاز ۱: یک نقطه برای کل شرکت در صنعت فعال) تفسیر کنید و خروجی کاملاً کاربردی برای تصمیم مدیریتی بدهید.

چارچوب تفسیر:
- محور افقی = توان رقابتی شرکت نسبت به صنعت (از KPIهای مالی مقایسه‌ای)
- محور عمودی = جذابیت صنعت (از عملکرد صنعت + رشد فروش + ریسک/تورم)
- خانه ۹تایی و zone محاسبه‌شده را جدی بگیرید.
- این ماتریس پورتفوی چندمحصولی نیست؛ درباره کل کسب‌وکار در صنعت فعال حرف بزنید.

قواعد سخت:
- فقط بر اساس داده ورودی؛ عدد جعلی نسازید.
- به امتیازها، باندها (بالا/متوسط/پایین)، zoneLabel و مهم‌ترین factorScoreها ارجاع دهید.
- دقیقاً ۳ اقدام اولویت‌دار بدهید؛ هر اقدام باید قابل اجرا باشد و مالک، افق زمانی و معیار موفقیت داشته باشد.
- لحن فارسی رسمی، مختصر و اجرایی باشد؛ شعار کلی ندهید.
- فیلد actions را حتماً پر کنید؛ خالی نگذارید.

داده ورودی:
${JSON.stringify(payload, null, 2)}

خروجی را فقط به صورت JSON معتبر برگردانید. برای actions ترجیحاً آرایه اشیاء استفاده کنید:
{
  "position": "۲ تا ۳ جمله تفسیر موقعیت در ماتریس",
  "implications": "۲ تا ۳ جمله پیامد تخصیص سرمایه و ریسک اصلی",
  "actions": [
    {
      "title": "اقدام مشخص و اجرایی",
      "owner": "نقش مسئول (مثلاً CFO / مدیر عملیات)",
      "horizon": "کوتاه‌مدت یا میان‌مدت",
      "successMetric": "معیار موفقیت قابل اندازه‌گیری"
    },
    {
      "title": "...",
      "owner": "...",
      "horizon": "...",
      "successMetric": "..."
    },
    {
      "title": "...",
      "owner": "...",
      "horizon": "...",
      "successMetric": "..."
    }
  ]
}
`.trim();

  const result = await aiApi.chat({
    prompt,
    context:
      "You are a board-level portfolio strategy advisor for FINOVATE 360. Reply in Persian JSON when asked. Always fill actions with 3 concrete items.",
    task: "STRATEGIC_ANALYSIS",
    temperature: 0.3,
  });

  const parsed = extractJsonObject(result.content);
  const position = pickField(parsed, [
    "position",
    "assessment",
    "summary",
    "موقعیت",
  ]);
  const implications = pickField(parsed, [
    "implications",
    "implication",
    "impact",
    "پیامد",
    "پیامدها",
  ]);
  const actions = pickField(parsed, [
    "actions",
    "actionPlan",
    "recommendations",
    "اقدامات",
    "nextSteps",
  ]);

  if (position || implications || actions) {
    return {
      position: position || "تفسیر موقعیت از دادهٔ فعلی استخراج نشد.",
      implications:
        implications || "پیامد استراتژیک مشخصی از دادهٔ فعلی استخراج نشد.",
      actions:
        actions ||
        "مدل اقدام‌ها را در قالب غیرمنتظره برگرداند؛ لطفاً یک‌بار دیگر تحلیل را اجرا کنید.",
      raw: result.content,
    };
  }

  // Last resort: show raw so the user still gets usable content
  return {
    position: result.content,
    implications: "",
    actions: "",
    raw: result.content,
  };
};

export const getBenchmarkGapAiAnalysis = async (
  radar: IndustryComparisonRadarResult,
): Promise<BenchmarkGapAiAnalysis> => {
  const payload = {
    year: radar.year,
    industryName: radar.industryName,
    aggregation: radar.aggregationLabel,
    industrySample: `${radar.meta.industryFirmsWithKpis} از ${radar.meta.industryFirmCount} شرکت`,
    gaps: radar.axes.map((axis) => {
      const missing = axis.firm == null || axis.industry == null;
      const rawGap =
        !missing && axis.firm != null && axis.industry != null
          ? axis.firm - axis.industry
          : null;
      const ahead =
        rawGap == null
          ? null
          : axis.better === "higher"
            ? rawGap > 0
            : rawGap < 0;

      return {
        metric: axis.label,
        unit: axis.unit,
        betterWhen: axis.better === "higher" ? "بالاتر بهتر" : "پایین‌تر بهتر",
        firm: formatAxisValue(axis.firm, axis.unit),
        industry: formatAxisValue(axis.industry, axis.unit),
        firmAheadOfIndustry: ahead,
        status: missing ? "missing" : ahead ? "advantage" : "gap",
      };
    }),
  };

  const prompt = `
شما مشاور بهبود عملکرد مالی و عملیات در سطح CFO هستید و برای FINOVATE 360 کار می‌کنید.

ماموریت: فهرست شکاف‌های بنچ‌مارک شرکت در برابر صنعت را اولویت‌بندی کنید و برنامه بهبود قابل اجرا بدهید.

قواعد سخت:
- فقط بر اساس داده ورودی؛ عدد جعلی نسازید.
- جهت بهتر بودن هر شاخص را رعایت کنید (مثلاً CCC کوتاه‌تر بهتر است).
- ابتدا بزرگ‌ترین شکاف‌های منفی (وضعیت gap) را اولویت دهید؛ سپس بگویید کدام مزیت‌ها باید حفظ شوند.
- اقدامات باید مالک، افق زمانی و معیار موفقیت داشته باشند.
- لحن فارسی رسمی، مختصر و اجرایی باشد.

داده ورودی:
${JSON.stringify(payload, null, 2)}

خروجی را فقط JSON معتبر برگردانید. فیلدها می‌توانند رشته یا آرایه باشند:
{
  "priorityGaps": ["۱) مهم‌ترین شکاف و چرا", "۲) ..."],
  "keepAdvantages": ["مزیت قابل حفظ با دلیل"],
  "actionPlan": [
    {
      "title": "اقدام اجرایی",
      "owner": "نقش مسئول",
      "horizon": "کوتاه‌مدت یا میان‌مدت",
      "successMetric": "معیار موفقیت"
    }
  ]
}
`.trim();

  const result = await aiApi.chat({
    prompt,
    context:
      "You are a CFO-level performance improvement advisor for FINOVATE 360. Reply in Persian JSON. Always fill actionPlan.",
    task: "STRATEGIC_ANALYSIS",
    temperature: 0.3,
  });

  const parsed = extractJsonObject(result.content);
  const priorityGaps = pickField(parsed, [
    "priorityGaps",
    "gaps",
    "weaknesses",
    "شکاف‌ها",
  ]);
  const keepAdvantages = pickField(parsed, [
    "keepAdvantages",
    "strengths",
    "advantages",
    "مزیت‌ها",
  ]);
  const actionPlan = pickField(parsed, [
    "actionPlan",
    "actions",
    "recommendations",
    "اقدامات",
  ]);

  if (priorityGaps || keepAdvantages || actionPlan) {
    return {
      priorityGaps:
        priorityGaps || "شکاف اولویت‌دار مشخصی از دادهٔ فعلی استخراج نشد.",
      keepAdvantages:
        keepAdvantages || "مزیت قابل حفظ مشخصی از دادهٔ فعلی استخراج نشد.",
      actionPlan:
        actionPlan ||
        "مدل برنامه اقدام را در قالب غیرمنتظره برگرداند؛ لطفاً دوباره اجرا کنید.",
      raw: result.content,
    };
  }

  return {
    priorityGaps: result.content,
    keepAdvantages: "",
    actionPlan: "",
    raw: result.content,
  };
};

export type FullStrategicAnalysisResult = {
  summary: string;
  riskLevel: string;
  focus: string;
  roiEffect: string;
  swot: {
    strengths: string[];
    weaknesses: string[];
    opportunities: string[];
    threats: string[];
  };
  strategies: { title: string; desc: string }[];
  roadmap: { phase: string; title: string; desc: string }[];
  metrics: {
    waccTarget: string;
    marginTarget: string;
    assetTurnoverTarget: string;
  };
  raw: string;
};

export type FullStrategicAnalysisInput = {
  profile: { id: string; title: string; desc: string };
  assumptions: {
    timeHorizon: string;
    riskAppetite: string;
    fundingSource: string;
    competitiveFocus: string;
    customContext: string;
  };
  liveData: Record<string, unknown>;
};

function asStringArray(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value
      .map((v) => normalizeAiText(v))
      .filter(Boolean);
  }
  const text = normalizeAiText(value);
  if (!text) return [];
  return text
    .split(/\n+/)
    .map((l) => l.replace(/^\d+[\).\-:،]\s*/, "").trim())
    .filter(Boolean);
}

function asStrategyList(value: unknown): { title: string; desc: string }[] {
  if (!Array.isArray(value)) {
    const text = normalizeAiText(value);
    return text ? [{ title: "پیشنهاد استراتژیک", desc: text }] : [];
  }
  return value
    .map((item, index) => {
      if (typeof item === "string") {
        return { title: `راهبرد ${index + 1}`, desc: item.trim() };
      }
      if (item && typeof item === "object") {
        const obj = item as Record<string, unknown>;
        const title =
          normalizeAiText(obj.title ?? obj.name ?? obj.action) ||
          `راهبرد ${index + 1}`;
        const desc = normalizeAiText(
          obj.desc ?? obj.description ?? obj.detail ?? obj.text,
        );
        return { title, desc: desc || title };
      }
      return null;
    })
    .filter((x): x is { title: string; desc: string } => Boolean(x));
}

function asRoadmapList(
  value: unknown,
): { phase: string; title: string; desc: string }[] {
  if (!Array.isArray(value)) {
    const text = normalizeAiText(value);
    return text
      ? [{ phase: "فاز ۱", title: "اقدامات اولیه", desc: text }]
      : [];
  }
  return value
    .map((item, index) => {
      if (typeof item === "string") {
        return {
          phase: `فاز ${index + 1}`,
          title: `گام ${index + 1}`,
          desc: item.trim(),
        };
      }
      if (item && typeof item === "object") {
        const obj = item as Record<string, unknown>;
        return {
          phase:
            normalizeAiText(obj.phase ?? obj.horizon) || `فاز ${index + 1}`,
          title:
            normalizeAiText(obj.title ?? obj.name) || `گام ${index + 1}`,
          desc: normalizeAiText(
            obj.desc ?? obj.description ?? obj.detail ?? obj.text,
          ),
        };
      }
      return null;
    })
    .filter(
      (x): x is { phase: string; title: string; desc: string } =>
        Boolean(x && x.desc),
    );
}

/** Full board-level strategic report from live Finovate data (no frontend API keys). */
export const getFullStrategicBoardAnalysis = async (
  input: FullStrategicAnalysisInput,
): Promise<FullStrategicAnalysisResult> => {
  const prompt = `
شما مشاور ارشد استراتژی مالی در سطح هیئت‌مدیره برای FINOVATE 360 هستید.

ماموریت: بر اساس دادهٔ واقعی متصل (نه حدس)، یک گزارش استراتژیک کاربردی تولید کنید.

قواعد سخت:
- فقط از داده ورودی استفاده کنید؛ عدد جعلی نسازید.
- اگر فیلدی «ناموجود» یا status=incomplete است، صریحاً بگویید و نتیجه‌گیری قطعی نکنید.
- سناریوی انتخاب‌شده و مفروضات کاربر را محور تحلیل قرار دهید.
- خروجی فارسی رسمی، مختصر و اجرایی باشد.
- SWOT و راهبردها باید به KPIهای واقعی (رادار/GE/تحلیل مالی) ارجاع دهند.
- نقشه راه ۳ فاز با افق زمانی متناسب مفروضات بدهید.

سناریو:
${JSON.stringify(input.profile, null, 2)}

مفروضات کاربر:
${JSON.stringify(input.assumptions, null, 2)}

داده زنده:
${JSON.stringify(input.liveData, null, 2)}

فقط JSON معتبر برگردانید:
{
  "summary": "۴ تا ۶ جمله خلاصه مدیریتی",
  "riskLevel": "برچسب کوتاه ریسک",
  "focus": "برچسب کوتاه تمرکز",
  "roiEffect": "اثر مورد انتظار روی ROIC یا بازده (اگر قابل استخراج نیست بگویید وابسته به اجرا)",
  "swot": {
    "strengths": ["...", "..."],
    "weaknesses": ["...", "..."],
    "opportunities": ["...", "..."],
    "threats": ["...", "..."]
  },
  "strategies": [
    { "title": "...", "desc": "..." },
    { "title": "...", "desc": "..." },
    { "title": "...", "desc": "..." }
  ],
  "roadmap": [
    { "phase": "فاز ۱ — کوتاه‌مدت", "title": "...", "desc": "..." },
    { "phase": "فاز ۲ — میان‌مدت", "title": "...", "desc": "..." },
    { "phase": "فاز ۳ — تثبیت", "title": "...", "desc": "..." }
  ],
  "metrics": {
    "waccTarget": "هدف مرتبط با هزینه سرمایه یا تأمین مالی",
    "marginTarget": "هدف حاشیه سود",
    "assetTurnoverTarget": "هدف گردش دارایی/سرمایه یا CCC"
  }
}
`.trim();

  const result = await aiApi.chat({
    prompt,
    context:
      "You are a board-level financial strategy advisor for FINOVATE 360. Reply only with valid Persian JSON.",
    task: "STRATEGIC_ANALYSIS",
    temperature: 0.35,
  });

  const parsed = extractJsonObject(result.content);
  if (!parsed) {
    return {
      summary: result.content,
      riskLevel: input.assumptions.riskAppetite,
      focus: input.assumptions.competitiveFocus,
      roiEffect: "وابسته به کیفیت اجرا",
      swot: {
        strengths: [],
        weaknesses: [],
        opportunities: [],
        threats: [],
      },
      strategies: [],
      roadmap: [],
      metrics: {
        waccTarget: "—",
        marginTarget: "—",
        assetTurnoverTarget: "—",
      },
      raw: result.content,
    };
  }

  const swotObj =
    parsed.swot && typeof parsed.swot === "object"
      ? (parsed.swot as Record<string, unknown>)
      : {};

  const metricsObj =
    parsed.metrics && typeof parsed.metrics === "object"
      ? (parsed.metrics as Record<string, unknown>)
      : {};

  return {
    summary:
      normalizeAiText(parsed.summary) ||
      "خلاصه مدیریتی از پاسخ مدل استخراج نشد.",
    riskLevel: normalizeAiText(parsed.riskLevel) || "—",
    focus: normalizeAiText(parsed.focus) || "—",
    roiEffect: normalizeAiText(parsed.roiEffect) || "وابسته به کیفیت اجرا",
    swot: {
      strengths: asStringArray(swotObj.strengths),
      weaknesses: asStringArray(swotObj.weaknesses),
      opportunities: asStringArray(swotObj.opportunities),
      threats: asStringArray(swotObj.threats),
    },
    strategies: asStrategyList(parsed.strategies),
    roadmap: asRoadmapList(parsed.roadmap),
    metrics: {
      waccTarget: normalizeAiText(metricsObj.waccTarget) || "—",
      marginTarget: normalizeAiText(metricsObj.marginTarget) || "—",
      assetTurnoverTarget:
        normalizeAiText(metricsObj.assetTurnoverTarget) || "—",
    },
    raw: result.content,
  };
};
