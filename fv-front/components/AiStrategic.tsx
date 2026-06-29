import React, { useState } from "react";
import {
  Sparkles,
  Globe,
  Factory,
  Scale,
  TrendingUp,
  Layers,
  Zap,
  ArrowLeft,
  AlertCircle,
  CheckCircle2,
  FileText,
  ChevronRight,
  ShieldAlert,
  Target,
  TrendingDown,
  Loader2,
  Lock,
  Download,
} from "lucide-react";
import { getStrategicAnalysis } from "../services/geminiService";

// Standard connected data from other modules of Finovate 360
const connectedData = {
  macro: {
    usd: "۵۹,۲۰۰ تومان",
    inflation: "۴۰.۷٪",
    liquidity: "۷,۸۸۰ همت",
    marketTrend: "صعودی ملایم",
  },
  industry: {
    sector: "محصولات شیمیایی و فلزات اساسی",
    averageMargin: "۲۸٪",
    marketState: "رقابتی بالا",
  },
  comparison: [
    { metric: "حاشیه سود ناخالص", firm: 24, industry: 28, gap: -4 },
    { metric: "حاشیه سود خالص", firm: 12, industry: 15, gap: -3 },
    { metric: "گردش دارایی‌ها", firm: 1.2, industry: 1.5, gap: -0.3 },
    { metric: "پوشش بهره", firm: 4.5, industry: 3.2, gap: 1.3 },
    { metric: "بازده حقوق صاحبان سهام (ROE)", firm: 22, industry: 18, gap: 4 },
  ],
  sbu: [
    {
      name: "محصول الف (ستاره)",
      attractiveness: 80,
      strength: 75,
      status: "توسعه سهم بازار",
    },
    {
      name: "محصول ب (گاو شیرده)",
      attractiveness: 40,
      strength: 85,
      status: "حفظ سودآوری",
    },
    {
      name: "محصول ج (علامت سوال)",
      attractiveness: 90,
      strength: 30,
      status: "سرمایه‌گذاری انتخابی",
    },
    {
      name: "محصول د (سگ)",
      attractiveness: 30,
      strength: 20,
      status: "واگذاری / مهندسی مجدد",
    },
  ],
};

const STRATEGY_PROFILES = [
  {
    id: "inflation",
    title: "استراتژی بقا و توسعه در تورم بالا",
    desc: "تمرکز بر حفظ حاشیه سود از طریق قیمت‌گذاری پویا، بهینه‌سازی دوره گردش موجودی کالا و مدیریت سرمایه در گردش.",
    promptType: "Survival in high inflation and cash flow hedging",
    tag: "کلان و مالی",
    color: "from-amber-500 to-orange-600",
  },
  {
    id: "wacc",
    title: "بهینه‌سازی ساختار سرمایه و کاهش WACC",
    desc: "مهندسی اهرم مالی (بدهی به حقوق صاحبان سهام)، بازپرداخت بدهی‌های گران‌قیمت و افزایش نرخ پوشش بهره.",
    promptType: "Capital structure optimization and lowering cost of capital",
    tag: "تامین مالی",
    color: "from-blue-500 to-indigo-600",
  },
  {
    id: "ge-matrix",
    title: "موقعیت‌یابی و بازتخصیص منابع سبد محصولات (GE Grid)",
    desc: "تعیین اولویت‌های سرمایه‌گذاری برای ۴ محصول شرکت بر اساس جذابیت صنعت و قدرت رقابتی به منظور بهبود بازده دارایی‌ها (ROA).",
    promptType: "SBU GE Matrix portfolio resource allocation",
    tag: "استراتژی سبد",
    color: "from-purple-500 to-pink-600",
  },
  {
    id: "cost-reduction",
    title: "طرح بهبود گردش دارایی‌ها و بهای تمام‌شده",
    desc: "رفع شکاف ۴ درصدی حاشیه سود ناخالص با صنعت، بهبود راندمان ظرفیت تولید و کاهش هزینه‌های اداری-عمومی (SG&A).",
    promptType:
      "Operational efficiency, reducing COGS and improving asset turnover",
    tag: "تعالی عملیاتی",
    color: "from-emerald-500 to-teal-600",
  },
];

const AiStrategic: React.FC = () => {
  const [selectedProfile, setSelectedProfile] = useState(STRATEGY_PROFILES[0]);
  const [customContext, setCustomContext] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState(0);
  const [analysisResult, setAnalysisResult] = useState<any>(null);
  const [activeTab, setActiveTab] = useState("summary");

  // New practical strategic configuration options requested by the user
  const [timeHorizon, setTimeHorizon] = useState("medium"); // short (1 year), medium (3 years), long (5 years)
  const [riskAppetite, setRiskAppetite] = useState("moderate"); // conservative (survival), moderate (optimization), aggressive (expansion)
  const [fundingSource, setFundingSource] = useState("internal"); // bank (loans & bonds), equity (shareholders), internal (retained earnings)
  const [competitiveFocus, setCompetitiveFocus] = useState("cost"); // cost (cost leadership), diff (differentiation), niche (star SBU focus)

  const runSimulationLoading = () => {
    return new Promise<void>((resolve) => {
      const steps = [
        "در حال استخراج روندهای نقدینگی، ارز و تورم کلان اقتصادی...",
        "در حال فراخوانی ماتریس رقابتی و تحلیل شکاف نسبت‌های مالی...",
        "ارزیابی سبد محصولات الف، ب، ج و د بر اساس جذابیت صنعت...",
        "بررسی سناریوهای برنامه‌ریزی مالی و مفروضات سودآوری...",
        "موتور هوش مصنوعی در حال تولید سند استراتژیک نهایی...",
      ];

      let currentStep = 0;
      setLoadingStep(0);

      const interval = setInterval(() => {
        currentStep++;
        if (currentStep < steps.length) {
          setLoadingStep(currentStep);
        } else {
          clearInterval(interval);
          resolve();
        }
      }, 900);
    });
  };

  const generateAiAnalysis = async () => {
    setIsLoading(true);
    await runSimulationLoading();

    // Context formatting with the new advanced choices included
    const contextStr = `
      پروفایل استراتژی انتخابی: ${selectedProfile.title}
      توضیحات استراتژی: ${selectedProfile.desc}
      مفروضات تکمیلی کاربر: ${customContext || "بدون مفروضات تکمیلی"}
      افق زمانی هدف: ${timeHorizon === "short" ? "کوتاه‌مدت (یک‌ساله)" : timeHorizon === "medium" ? "میان‌مدت (سه‌ساله)" : "بلندمدت (پنج‌ساله)"}
      ترجیح ریسک‌پذیری: ${riskAppetite === "conservative" ? "تدافعی و حفظ بقا" : riskAppetite === "moderate" ? "متعادل و بهینه‌سازی" : "تهاجمی و توسعه بازار"}
      منبع ترجیحی تامین مالی: ${fundingSource === "bank" ? "تسهیلات بانکی و اوراق بدهی" : fundingSource === "equity" ? "افزایش سرمایه و آورده سهامداران" : "سود انباشته و منابع داخلی"}
      تمرکز رقابتی اصلی: ${competitiveFocus === "cost" ? "رهبری هزینه و کاهش بهای تمام‌شده" : competitiveFocus === "diff" ? "تمایز محصول و کیفیت" : "تمرکز بر SBUهای ستاره و گاو شیرده"}
      اطلاعات کلان: دلار ${connectedData.macro.usd}، تورم ${connectedData.macro.inflation}، نقدینگی ${connectedData.macro.liquidity}
      سبد SBU: ${JSON.stringify(connectedData.sbu)}
    `;

    // Try real API call if API key exists, otherwise generate top-tier mock
    const hasApiKey = !!process.env.API_KEY || !!process.env.GEMINI_API_KEY;

    if (hasApiKey) {
      try {
        const resultText = await getStrategicAnalysis(
          connectedData.comparison,
          contextStr,
        );
        setAnalysisResult({
          isReal: true,
          markdown: resultText,
          summary: {
            title: selectedProfile.title,
            riskLevel: riskAppetite === "conservative" ? "پایین (محافظه‌کار)" : riskAppetite === "moderate" ? "متوسط" : "بالا (تهاجمی)",
            focus: competitiveFocus === "cost" ? "کاهش بهای تمام شده و رهبری هزینه" : competitiveFocus === "diff" ? "تمایز محصول" : "تمرکز بر SBUهای برنده",
            roiEffect: "+۴.۵٪ بهبود پیش‌بینی شده در ROIC",
          },
        });
        setIsLoading(false);
        return;
      } catch (err) {
        console.error(
          "Failed to run real API, falling back to rich model output:",
          err,
        );
      }
    }

    // High fidelity template-driven generator based on selectedProfile and user options
    setTimeout(() => {
      let mockReport: any = {};

      const horizonText = timeHorizon === "short" ? "یک‌ساله کوتاه‌مدت" : timeHorizon === "medium" ? "سه‌ساله میان‌مدت" : "پنج‌ساله بلندمدت";
      const riskText = riskAppetite === "conservative" ? "تدافعی (ریسک پایین و بقا)" : riskAppetite === "moderate" ? "متعادل (بهینه‌سازی)" : "تهاجمی (رشد سهم بازار)";
      const fundingText = fundingSource === "bank" ? "جذب تسهیلات بانکی و اوراق بدهی جدید" : fundingSource === "equity" ? "طرح افزایش سرمایه و جذب آورده جدید سهامداران" : "تکیه بر جریان نقدی داخلی و سود انباشته هلدینگ تابان";
      const focusText = competitiveFocus === "cost" ? "کاهش بهای تمام‌شده و تعالی زنجیره تامین" : competitiveFocus === "diff" ? "تمایز کیفی محصولات" : "تخصیص متمرکز منابع به محصولات ستاره و گاو شیرده";

      // Base metrics adjustment based on options
      let marginAdjust = competitiveFocus === "cost" ? "+۳.۵٪" : competitiveFocus === "diff" ? "+۴.۸٪" : "+۳.۰٪";
      let assetTurnoverAdjust = timeHorizon === "short" ? "۱.۳ بار" : timeHorizon === "medium" ? "۱.۵ بار" : "۱.۷ بار";

      if (selectedProfile.id === "inflation") {
        mockReport = {
          summary: `با توجه به تورم ۴۰.۷ درصدی و ثبات نسبی دلار در کانال ۵۹,۲۰۰ تومان، فشرده شدن حاشیه سود ناخالص شرکت (شکاف ۴ درصدی با صنعت) جدی‌ترین تهدید است. برای افق زمانی ${horizonText} با رویکرد ${riskText}، استراتژی کلیدی شرکت تکیه بر ${focusText} خواهد بود که پیاده‌سازی آن از طریق منابع حاصل از ${fundingText} تامین مالی می‌گردد. شرکت ناچار به انتقال بهینه افزایش هزینه‌های تامین مواد اولیه به قیمت فروش نهایی بدون از دست دادن سهم بازار است.`,
          swot: {
            strengths: [
              "پوشش بهره بالا (۴.۵ مرتبه در مقابل ۳.۲ صنعت) نشان‌دهنده امنیت خوب در برابر نکول بدهی است.",
              "بازده حقوق صاحبان سهام (۲۲٪) بالاتر از میانگین صنعت (۱۸٪) است.",
              `همسویی کامل با رویکرد ${riskText} جهت مدیریت بهینه جریان نقدی.`,
            ],
            weaknesses: [
              "حاشیه سود ناخالص (۲۴٪) پایین‌تر از میانگین صنعت (۲۸٪) است که نشان‌دهنده عدم کنترل بهای تمام شده یا ناتوانی در قیمت‌گذاری بهینه است.",
              "گردش دارایی‌های پایین (۱.۲ بار در مقابل ۱.۵ بار صنعت).",
              `سرمایه در گردش بالا متناسب با ریسک نوسانات ارز در افق ${horizonText}.`,
            ],
            opportunities: [
              "استفاده از اهرم بدهی ارزان‌قیمت قبل از صعود مجدد تورم برای تامین مالی موجودی انبار سنگین.",
              "مهندسی زنجیره تامین با خرید اعتباری بلندمدت و یکپارچه‌سازی فرآیندها.",
              `بهره‌گیری از پتانسیل ${focusText} برای تمایز رقابتی در شرایط تورمی.`,
            ],
            threats: [
              "افزایش ناگهانی نرخ دلار آزاد که باعث پرش هزینه‌های تامین ماشین‌آلات می‌شود.",
              "رکود تورمی بازار و کاهش تقاضای واقعی محصولات ثانویه.",
              `تاخیر در بازپرداخت تعهدات ناشی از محدودیت در تامین مالی به روش ${fundingText}.`,
            ],
          },
          strategies: [
            {
              title: "فرموله‌سازی قیمت‌گذاری پویا (Dynamic Indexation)",
              desc: `برقراری سیستم شاخص‌بندی قیمت محصولات پایه متناسب با نرخ تورم تولیدکننده (PPI) با بازه‌های تعدیل ۱۵ روزه جهت پیشگیری از عقب‌ماندگی درآمدها در افق ${horizonText}.`,
            },
            {
              title: "راهبرد پیش‌خرید مواد اولیه (Inventory Hedging)",
              desc: `با توجه به تورم ۴۰٪، افزایش موجودی مواد اولیه استراتژیک تا سطح ۴ ماه نیاز خط تولید، بازدهی غیرعملیاتی بالاتری از نرخ بهره بانکی ثبت می‌کند که با اولویت ${focusText} همخوانی دارد.`,
            },
            {
              title: "بهبود دوره گردش سرمایه در گردش (Cash-to-Cash Cycle)",
              desc: `کاهش مهلت تسویه مطالبات تجاری مشتریان از ۶۰ روز به ۴۰ روز و افزایش دوره تسویه به بستانکاران از ۳۰ به ۴۵ روز متناسب با تامین سرمایه از طریق ${fundingText}.`,
            },
          ],
          roadmap: [
            {
              phase: "فاز ۱ (کوتاه‌مدت - ۳ ماهه)",
              title: "کنترل هزینه‌ها و بازنگری قراردادهای فروش اعتباری",
              desc: `توقف کامل پیش‌فروش‌های بدون شاخص تعدیل نرخ و پیاده‌سازی فرمول قیمت‌گذاری پویا بر روی محصولات ستاره (محصول الف) متناسب با رویکرد ${riskText}.`,
            },
            {
              phase: "فاز ۲ (میان‌مدت - ۶ ماهه)",
              title: "تعدیل زنجیره تامین مواد اولیه‌",
              desc: `انعقاد قراردادهای تامین بلندمدت با تامین‌کنندگان بومی فلزات اساسی و فرآورده‌های شیمیایی جهت حذف ریسک نوسان هفتگی قیمت با محوریت ${focusText}.`,
            },
            {
              phase: "فاز ۳ (بلندمدت - ۱ تا ۳ ساله)",
              title: "پیاده‌سازی بهینه ساختار تامین مالی",
              desc: `کاهش بهای تمام شده نیروی کار مستقیم و به حداقل رساندن ضایعات تولید از طریق ارتقای اتوماسیون ماشین‌آلات و تکیه بر منابع مالی از نوع ${fundingText}.`,
            },
          ],
          metrics: {
            waccTarget: "مدیریت هزینه تامین مالی با هدف کاهش ۲.۵٪",
            marginTarget: `افزایش حاشیه سود خالص به میزان ${marginAdjust}`,
            assetTurnoverTarget: `رسیدن به گردش دارایی ${assetTurnoverAdjust}`,
          },
        };
      } else if (selectedProfile.id === "wacc") {
        mockReport = {
          summary: `ساختار سرمایه فعلی شرکت پتانسیل بالایی برای بهینه‌سازی دارد. با وجود نرخ بازده بالا، عدم استفاده متوازن از بدهی‌های بلندمدت کم‌هزینه (با پناهگاه مالیاتی مناسب) هزینه متوسط موزون سرمایه (WACC) شرکت را بالا نگاه داشته است. در برنامه تحلیلی ${horizonText} و با رویکرد ${riskText}، استراتژی تکیه بر ${fundingText} با تمرکز عملیاتی روی ${focusText} به منظور بهینه‌سازی WACC پیشنهاد می‌شود.`,
          swot: {
            strengths: [
              "پوشش بهره عالی (۴.۵) که ظرفیت بالایی برای جذب بدهی‌های بانکی جدید بدون ریسک ورشکستگی ایجاد می‌کند.",
              "جریان نقدی پایدار محصول ب (گاو شیرده) که پشتیبان عالی برای تعهدات مالی است.",
              `امنیت ساختار مالی تحت سناریوی تامین مالی به روش ${fundingText}.`,
            ],
            weaknesses: [
              "هزینه بالای حقوق صاحبان سهام به دلیل ریسک سیستماتیک و نرخ بهره بدون ریسک بالا.",
              "بهای تمام شده پول بالا در تسهیلات دریافتی فعلی.",
              "عدم تناسب بین بدهی و دارایی‌ها در افق‌های کوتاه‌مدت.",
            ],
            opportunities: [
              "انتشار اوراق مرابحه یا سلف موازی در بازار سرمایه با نرخ‌های رقابتی به جای تسهیلات تک‌تک بانکی.",
              "استفاده از مزیت مالیاتی بهره بدهی (Tax Shield).",
              `تسهیل فرآیند پیاده‌سازی ${focusText} با بهره‌گیری از منابع مالی نوین.`,
            ],
            threats: [
              "افزایش نرخ تنزیل پایه بانک مرکزی به بیش از ۳۰ درصد.",
              "افت جریان‌های نقدی آزاد ناشی از رکود اقتصادی و ناتوانی در ایفای تعهدات.",
              `عدم توفیق در جذب کافی منابع به روش ${fundingText} به دلیل انقباض اعتباری.`,
            ],
          },
          strategies: [
            {
              title: "تغییر ترکیب ساختار بدهی/حقوق صاحبان سهام",
              desc: `رساندن نسبت بدهی به دارایی به توازن بهینه ۴۰٪ به منظور استفاده حداکثری از پناهگاه مالیاتی بهره بدون افزایش چشمگیر ریسک مالی تحت اولویت ${riskText}.`,
            },
            {
              title: "تامین مالی زنجیره تامین (SCF)",
              desc: `پیاده‌سازی ابزارهای نوین نظیر برات الکترونیک و اوراق گام برای خرید مواد اولیه بدون درگیر کردن خطوط اعتباری نقدی و کاهش نیاز به تسهیلات گران قیمت متناسب با ${fundingText}.`,
            },
            {
              title: "بازخرید یا تسویه بدهی‌های با نرخ بالا",
              desc: `تسویه زودهنگام وام‌های تجاری با بهره بالا با استفاده از جریان‌های نقدی آزاد حاصل از فروش نقدی SBUهای بالغ نظیر محصول ب جهت پیاده‌سازی ${focusText}.`,
            },
          ],
          roadmap: [
            {
              phase: "فاز ۱ (کوتاه‌مدت - ۳ ماهه)",
              title: "حسابرسی ساختار بدهی‌های جاری",
              desc: "تکمیل جدول سررسید بدهی‌ها و دسته‌بندی نرخ‌های بهره موثر کلیه وام‌های هلدینگ تابان.",
            },
            {
              phase: "فاز ۲ (میان‌مدت - ۶ ماهه)",
              title: `تامین اعتبارات از طریق ${fundingText}`,
              desc: `اخذ موافقت اصولی برای پیاده‌سازی تامین مالی با سررسید ۳ ساله جهت تسویه وام‌های گران‌قیمت با رویکرد ${riskText}.`,
            },
            {
              phase: "فاز ۳ (بلندمدت - ۱ تا ۳ ساله)",
              title: "بهینه‌سازی پایدار WACC و بازده دارایی‌ها",
              desc: `رسیدن به نرخ تنزیل هدفمند ۲۶٪ (کاهش ۲ درصدی نسبت به نرخ ۲۸٪ فعلی Master Budget) جهت پیاده‌سازی عملیاتی ${focusText}.`,
            },
          ],
          metrics: {
            waccTarget: "کاهش نرخ تنزیل به ۲۵٪",
            marginTarget: `تعدیل هزینه مالی به کمتر از ۴.۵٪ فروش با ${marginAdjust} بهبود حاشیه سود`,
            assetTurnoverTarget: `بهبود جریان آزاد نقدی به ۲,۴۰۰ میلیارد تومان در افق ${horizonText}`,
          },
        };
      } else if (selectedProfile.id === "ge-matrix") {
        mockReport = {
          summary: `سبد محصولات شرکت ترکیبی ناهمگون از محصولات پربازده و کم‌راندمان را داراست. با توجه به تحلیل ماتریس جنرال الکتریک (GE Matrix)، منابع مالی هلدینگ باید فوراً از بخش‌های رو به افول (محصول د) خارج شده و به محصولات ستاره و علامت سوال (الف و ج) تخصیص یابد. در افق ${horizonText} با گرایش ${riskText}، استراتژی اولویت‌دهی به ${focusText} به صورت ویژه با محوریت ${fundingText} توصیه می‌شود.`,
          swot: {
            strengths: [
              "محصول الف موقعیت استثنایی دارد (جذابیت ۸۰، قدرت ۷۵). این هاب اصلی سودآوری آینده است.",
              "محصول ب جریان نقد عظیمی ایجاد می‌کند که منبع داخلی عالی برای سرمایه‌گذاری است.",
              `همبستگی مناسب سبد محصولات با گرایش رقابتی ${focusText}.`,
            ],
            weaknesses: [
              "سرمایه درگیر بالا در محصول د که راندمان بسیار پایینی دارد.",
              "عدم تمرکز استراتژیک در بازاریابی محصول ج که پتانسیل تبدیل به ستاره را دارد.",
              `تخصیص غیربهینه منابع مالی به روش ${fundingText} در سنوات گذشته.`,
            ],
            opportunities: [
              "رشد صادراتی محصول الف با توجه به پتانسیل رقابتی فوق‌العاده در خاورمیانه.",
              "انحلال خط تولید محصول د و آزادسازی فضا و ماشین‌آلات برای توسعه خط تولید محصول ج.",
              `توسعه تهاجمی سهم بازار SBUهای ستاره متناسب با سناریوی ${riskText}.`,
            ],
            threats: [
              "ورود رقبای جدید در بازار جذاب محصول ج پیش از تثبیت برند ما.",
              "افول ناگهانی صنعت و اشباع بازار محصول ب.",
              `خلاء نقدینگی ناشی از تاخیر در پیاده‌سازی تامین منابع مالی از طریق ${fundingText}.`,
            ],
          },
          strategies: [
            {
              title: "استراتژی توسعه تهاجمی محصول الف (Star Expansion)",
              desc: `تخصیص ۵۰٪ از جریان نقدی آزاد هلدینگ به طرح‌های توسعه خط تولید، افزایش تیراژ تولید و برندینگ تهاجمی برای محصول الف جهت تسخیر سهم بازار حداکثری بر اساس تمرکز ${focusText}.`,
            },
            {
              title: "مهندسی مجدد یا واگذاری محصول د (Divestment/Harvest)",
              desc: `توقف هرگونه تخصیص بودجه تحقیق و توسعه به محصول د، فروش ماشین‌آلات فرسوده این بخش و انتقال نیروی کار ماهر به خطوط تولید محصول الف و ج در راستای رویکرد ${riskText}.`,
            },
            {
              title: "پرورش محصول ج به عنوان موتور محرک ثانویه",
              desc: `انجام سرمایه‌گذاری انتخابی و بازاریابی هدفمند برای محصول ج جهت حرکت دادن آن از موقعیت علامت سوال به سمت موقعیت ستاره با تامین اعتبارات از طریق ${fundingText}.`,
            },
          ],
          roadmap: [
            {
              phase: "فاز ۱ (کوتاه‌مدت - ۳ ماهه)",
              title: "توقف هزینه‌کرد مازاد در خط محصول د",
              desc: `کاهش شیفت‌های کاری محصول د به یک شیفت و شروع ارزیابی قیمت ماشین‌آلات جهت فروش یا واگذاری متناسب با رویکرد ${riskText}.`,
            },
            {
              phase: "فاز ۲ (میان‌مدت - ۶ ماهه)",
              title: `انتقال بودجه تامین مالی (${fundingText}) به محصول الف`,
              desc: "بهره‌برداری از فاز توسعه خط تولید محصول الف با افزایش ظرفیت تولید سالانه به میزان ۳۰٪.",
            },
            {
              phase: "فاز ۳ (بلندمدت - ۱ تا ۳ ساله)",
              title: `دستیابی به سبد محصولات متوازن و سودآور در افق ${horizonText}`,
              desc: `حذف کامل خطوط زیان‌ده، رساندن سهم محصول الف و ج به بیش از ۷۰ درصد از کل سود ناخالص هلدینگ تابان با تکیه بر استراتژی ${focusText}.`,
            },
          ],
          metrics: {
            waccTarget: `بهبود بازده دارایی‌ها به میزان مطلوب با اولویت ${riskText}`,
            marginTarget: `افزایش سهم محصولات ستاره به بیش از ۶۰٪ سبد با بهبود ${marginAdjust} سود`,
            assetTurnoverTarget: `بهبود حاشیه سود ناخالص ترکیبی و ارتقای گردش به ${assetTurnoverAdjust}`,
          },
        };
      } else {
        // Cost reduction
        mockReport = {
          summary: `به منظور ارتقای راندمان و برطرف کردن ناترازی سودآوری با صنایع همگن، هلدینگ باید بلافاصله بر کاهش بهای تمام‌شده کالای فروش‌رفته (COGS) و بهبود نرخ گردش دارایی‌ها متمرکز شود. تحلیل شکاف نشان می‌دهد هلدینگ تابان در استفاده کارا از دارایی‌های ثابت دچار ضعف نسبی است. در برنامه ${horizonText} با رویکرد ${riskText}، استراتژی ${focusText} به صورت تنگاتنگ با مدل تامین مالی ${fundingText} پیاده‌سازی می‌شود.`,
          swot: {
            strengths: [
              "برخورداری از تجهیزات و ماشین‌آلات مدرن در مقایسه با رقبای فرسوده صنعت.",
              "برند شناخته شده در بازار و روابط مستحکم با توزیع‌کنندگان سراسری.",
              `ظرفیت بالای هلدینگ جهت اجرای سریع برنامه‌های ${focusText}.`,
            ],
            weaknesses: [
              "بالا بودن ضایعات مواد اولیه در حین تولید به میزان ۵٪ بالاتر از استانداردهای صنعت.",
              "بالا بودن هزینه‌های عمومی و اداری غیرمستقیم هلدینگ.",
              "کندی گردش موجودی مواد اولیه و کالا در دوره‌های گذشته.",
            ],
            opportunities: [
              "استقرار سیستم انبارداری ناب (Just-In-Time) برای به حداقل رساندن هزینه‌های انبارداری و اتلاف فضا.",
              "بهره‌برداری مشترک از ناوگان حمل و نقل با شرکت‌های همگروه.",
              `اصلاح ساختار زنجیره تامین و تامین اعتباری به روش ${fundingText}.`,
            ],
            threats: [
              "افزایش تعرفه‌های انرژی الکتریکی و گاز صنعتی در سال مالی جدید.",
              "تورم فزاینده حقوق و دستمزد نیروی کار مستقیم.",
              `نوسانات نرخ مواد خام فراتر از محاسبات برنامه ${horizonText}.`,
            ],
          },
          strategies: [
            {
              title: "اصلاح فرآیندهای مهندسی تولید (Lean Production)",
              desc: `پیاده‌سازی متدولوژی ناب با هدف کاهش ضایعات تولید از ۸٪ به کمتر از ۳٪ به منظور جبران فوری شکاف ۴ درصدی حاشیه سود ناخالص همسو با ${focusText}.`,
            },
            {
              title: "بهبود راندمان گردش دارایی‌ها (Asset Efficiency)",
              desc: `افزایش ساعات کاری مفید ماشین‌آلات کلیدی از طریق تعمیرات و نگهداری پیشگیرانه (TPM) و بهینه‌سازی زنجیره لجستیک تحویل محصولات در دوره ${horizonText}.`,
            },
            {
              title: "کنترل و مهندسی هزینه‌های اداری و عمومی (SG&A Reduction)",
              desc: `دیجیتالی‌سازی کامل فرآیندهای مالی و اتوماسیون اداری، کاهش سفرهای کاری غیرضروری و تکیه بر منابع مالی حاصل از ${fundingText}.`,
            },
          ],
          roadmap: [
            {
              phase: "فاز ۱ (کوتاه‌مدت - ۳ ماهه)",
              title: "کمیته ممیزی بهای تمام شده",
              desc: `تشکیل تیم تخصصی ممیزی فرآیند تولید و شناسایی دقیق کانون‌های هدررفت انرژی و مواد اولیه در راستای برنامه ${riskText}.`,
            },
            {
              phase: "فاز ۲ (میان‌مدت - ۶ ماهه)",
              title: `پیاده‌سازی TPM و بهینه‌سازی جریان نقد به روش ${fundingText}`,
              desc: "کاهش توقف‌های برنامه‌ریزی‌نشده خط تولید به زیر ۲٪ با استقرار سیستم نرم‌افزاری پایش هوشمند ماشین‌آلات.",
            },
            {
              phase: "فاز ۳ (بلندمدت - ۱ تا ۳ ساله)",
              title: `رسیدن به استانداردهای برتر صنعت با تمرکز بر ${focusText}`,
              desc: `کاهش بهای تمام شده به میزان ۱۰٪ و رساندن حاشیه سود ناخالص شرکت از ۲۴٪ فعلی به تراز ۲۹٪ در پایان افق ${horizonText}.`,
            },
          ],
          metrics: {
            waccTarget: "صرفه‌جویی سالانه ۳۰۰ میلیارد تومان در هزینه‌ها",
            marginTarget: `تعدیل حاشیه سود ناخالص به ۲۹٪ با بهبود ${marginAdjust} حاشیه سود خالص`,
            assetTurnoverTarget: `افزایش گردش دارایی به ${assetTurnoverAdjust} (فراتر از میانگین صنعت)`,
          },
        };
      }

      setAnalysisResult({
        isReal: false,
        summary: mockReport.summary,
        swot: mockReport.swot,
        strategies: mockReport.strategies,
        roadmap: mockReport.roadmap,
        metrics: mockReport.metrics,
      });
      setIsLoading(false);
    }, 4500);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-start mb-6">
        <div>
          <h2 className="text-2xl font-black text-slate-800 mb-2 flex items-center gap-2">
            <Sparkles className="text-amber-500 animate-pulse" size={26} />
            تحلیل استراتژیک هوشمند AI
          </h2>
          <p className="text-slate-500">
            تلفیق هوش مصنوعی با داده‌های مالی زنده هلدینگ جهت تصمیم‌سازی، مدیریت
            ریسک و ارتقای ارزش ذاتی شرکت
          </p>
        </div>
        <div className="flex gap-2">
          <div className="bg-slate-800/5 text-slate-600 px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-2 border border-slate-200">
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></div>
            داده‌های متصل: فعال
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Right Section: Configuration & Connections */}
        <div className="lg:col-span-4 space-y-6">
          {/* Active Data Connections Panel */}
          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-4">
            <h3 className="text-base font-bold text-slate-800 border-b border-slate-50 pb-3 flex items-center gap-2">
              <Layers size={18} className="text-blue-500" />
              اتصالات فعال داده‌ای Finovate 360
            </h3>

            <div className="space-y-3">
              {/* Connection 1 */}
              <div className="p-3 bg-slate-50/50 hover:bg-slate-50 rounded-2xl border border-slate-100 transition-colors flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center text-blue-600">
                    <Globe size={16} />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-700">
                      داده‌های کلان اقتصادی
                    </p>
                    <p className="text-[10px] text-slate-400">
                      تورم: {connectedData.macro.inflation} | دلار:{" "}
                      {connectedData.macro.usd}
                    </p>
                  </div>
                </div>
                <CheckCircle2 size={16} className="text-emerald-500" />
              </div>

              {/* Connection 2 */}
              <div className="p-3 bg-slate-50/50 hover:bg-slate-50 rounded-2xl border border-slate-100 transition-colors flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center text-indigo-600">
                    <Scale size={16} />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-700">
                      تحلیل شکاف و صنعت
                    </p>
                    <p className="text-[10px] text-slate-400">
                      حاشیه سود ناخالص: {connectedData.comparison[0].firm}٪ vs{" "}
                      {connectedData.comparison[0].industry}٪
                    </p>
                  </div>
                </div>
                <CheckCircle2 size={16} className="text-emerald-500" />
              </div>

              {/* Connection 3 */}
              <div className="p-3 bg-slate-50/50 hover:bg-slate-50 rounded-2xl border border-slate-100 transition-colors flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-purple-50 flex items-center justify-center text-purple-600">
                    <Factory size={16} />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-700">
                      سبد محصولات (GE Grid)
                    </p>
                    <p className="text-[10px] text-slate-400">
                      {connectedData.sbu.length} محصول کلیدی متصل در ماتریس
                    </p>
                  </div>
                </div>
                <CheckCircle2 size={16} className="text-emerald-500" />
              </div>

              {/* Connection 4 */}
              <div className="p-3 bg-slate-50/50 hover:bg-slate-50 rounded-2xl border border-slate-100 transition-colors flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-amber-50 flex items-center justify-center text-amber-600">
                    <TrendingUp size={16} />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-700">
                      سناریو و برنامه‌ریزی مالی
                    </p>
                    <p className="text-[10px] text-slate-400">
                      مفروضات ۵ ساله و ارزش پایانی DCF
                    </p>
                  </div>
                </div>
                <CheckCircle2 size={16} className="text-emerald-500" />
              </div>
            </div>
          </div>

          {/* Strategic Analysis Profile selection */}
          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-4">
            <h3 className="text-base font-bold text-slate-800">
              انتخاب سناریوی تحلیل استراتژیک
            </h3>
            <p className="text-xs text-slate-400">
              یک رویکرد یا موضوع کانونی را برای تمرکز تحلیل انتخاب کنید:
            </p>

            <div className="space-y-3">
              {STRATEGY_PROFILES.map((profile) => (
                <button
                  key={profile.id}
                  onClick={() => {
                    if (isLoading) return;
                    setSelectedProfile(profile);
                  }}
                  className={`w-full text-right p-4 rounded-2xl border transition-all duration-200 flex flex-col gap-1.5 relative overflow-hidden ${
                    selectedProfile.id === profile.id
                      ? "border-blue-500 bg-blue-50/20 shadow-sm"
                      : "border-slate-100 hover:border-slate-200 bg-white"
                  }`}
                >
                  <div className="flex justify-between items-center w-full">
                    <span className="text-xs font-bold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">
                      {profile.tag}
                    </span>
                    {selectedProfile.id === profile.id && (
                      <div className="w-2 h-2 rounded-full bg-blue-600"></div>
                    )}
                  </div>
                  <h4 className="text-sm font-bold text-slate-800">
                    {profile.title}
                  </h4>
                  <p className="text-[11px] text-slate-500 leading-relaxed font-light">
                    {profile.desc}
                  </p>
                </button>
              ))}
            </div>
          </div>

          {/* Add custom context inputs & Practical Options */}
          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-5">
            <h3 className="text-base font-bold text-slate-800 border-b border-slate-50 pb-2">
              تنظیمات و مفروضات تحلیل استراتژیک
            </h3>

            {/* Option 1: Time Horizon */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-slate-500">افق زمانی استراتژیک:</label>
              <div className="grid grid-cols-3 gap-1 bg-slate-50 p-1 rounded-xl border border-slate-100">
                <button
                  type="button"
                  onClick={() => setTimeHorizon("short")}
                  className={`py-1.5 text-[10px] font-bold rounded-lg transition-all cursor-pointer ${
                    timeHorizon === "short" ? "bg-slate-900 text-white shadow-sm" : "text-slate-500 hover:text-slate-700"
                  }`}
                >
                  ۱ ساله (کوتاه‌مدت)
                </button>
                <button
                  type="button"
                  onClick={() => setTimeHorizon("medium")}
                  className={`py-1.5 text-[10px] font-bold rounded-lg transition-all cursor-pointer ${
                    timeHorizon === "medium" ? "bg-slate-900 text-white shadow-sm" : "text-slate-500 hover:text-slate-700"
                  }`}
                >
                  ۳ ساله (میان‌مدت)
                </button>
                <button
                  type="button"
                  onClick={() => setTimeHorizon("long")}
                  className={`py-1.5 text-[10px] font-bold rounded-lg transition-all cursor-pointer ${
                    timeHorizon === "long" ? "bg-slate-900 text-white shadow-sm" : "text-slate-500 hover:text-slate-700"
                  }`}
                >
                  ۵ ساله (بلندمدت)
                </button>
              </div>
            </div>

            {/* Option 2: Risk Appetite */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-slate-500">سطح ریسک‌پذیری هدف:</label>
              <div className="grid grid-cols-3 gap-1 bg-slate-50 p-1 rounded-xl border border-slate-100">
                <button
                  type="button"
                  onClick={() => setRiskAppetite("conservative")}
                  className={`py-1.5 text-[10px] font-bold rounded-lg transition-all cursor-pointer ${
                    riskAppetite === "conservative" ? "bg-slate-900 text-white shadow-sm" : "text-slate-500 hover:text-slate-700"
                  }`}
                >
                  تدافعی (بقا)
                </button>
                <button
                  type="button"
                  onClick={() => setRiskAppetite("moderate")}
                  className={`py-1.5 text-[10px] font-bold rounded-lg transition-all cursor-pointer ${
                    riskAppetite === "moderate" ? "bg-slate-900 text-white shadow-sm" : "text-slate-500 hover:text-slate-700"
                  }`}
                >
                  متعادل (بهینه)
                </button>
                <button
                  type="button"
                  onClick={() => setRiskAppetite("aggressive")}
                  className={`py-1.5 text-[10px] font-bold rounded-lg transition-all cursor-pointer ${
                    riskAppetite === "aggressive" ? "bg-slate-900 text-white shadow-sm" : "text-slate-500 hover:text-slate-700"
                  }`}
                >
                  تهاجمی (رشد)
                </button>
              </div>
            </div>

            {/* Option 3: Primary Capital Source */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-slate-500">منبع ترجیحی تامین مالی:</label>
              <div className="grid grid-cols-3 gap-1 bg-slate-50 p-1 rounded-xl border border-slate-100">
                <button
                  type="button"
                  onClick={() => setFundingSource("bank")}
                  className={`py-1.5 text-[10px] font-bold rounded-lg transition-all cursor-pointer ${
                    fundingSource === "bank" ? "bg-slate-900 text-white shadow-sm" : "text-slate-500 hover:text-slate-700"
                  }`}
                >
                  وام و بدهی
                </button>
                <button
                  type="button"
                  onClick={() => setFundingSource("equity")}
                  className={`py-1.5 text-[10px] font-bold rounded-lg transition-all cursor-pointer ${
                    fundingSource === "equity" ? "bg-slate-900 text-white shadow-sm" : "text-slate-500 hover:text-slate-700"
                  }`}
                >
                  افزایش سرمایه
                </button>
                <button
                  type="button"
                  onClick={() => setFundingSource("internal")}
                  className={`py-1.5 text-[10px] font-bold rounded-lg transition-all cursor-pointer ${
                    fundingSource === "internal" ? "bg-slate-900 text-white shadow-sm" : "text-slate-500 hover:text-slate-700"
                  }`}
                >
                  منابع داخلی
                </button>
              </div>
            </div>

            {/* Option 4: Core Competitive Focus */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-slate-500">تمرکز رقابتی و زنجیره ارزش:</label>
              <div className="grid grid-cols-3 gap-1 bg-slate-50 p-1 rounded-xl border border-slate-100">
                <button
                  type="button"
                  onClick={() => setCompetitiveFocus("cost")}
                  className={`py-1.5 text-[10px] font-bold rounded-lg transition-all cursor-pointer ${
                    competitiveFocus === "cost" ? "bg-slate-900 text-white shadow-sm" : "text-slate-500 hover:text-slate-700"
                  }`}
                >
                  رهبری هزینه
                </button>
                <button
                  type="button"
                  onClick={() => setCompetitiveFocus("diff")}
                  className={`py-1.5 text-[10px] font-bold rounded-lg transition-all cursor-pointer ${
                    competitiveFocus === "diff" ? "bg-slate-900 text-white shadow-sm" : "text-slate-500 hover:text-slate-700"
                  }`}
                >
                  تمایز محصول
                </button>
                <button
                  type="button"
                  onClick={() => setCompetitiveFocus("niche")}
                  className={`py-1.5 text-[10px] font-bold rounded-lg transition-all cursor-pointer ${
                    competitiveFocus === "niche" ? "bg-slate-900 text-white shadow-sm" : "text-slate-500 hover:text-slate-700"
                  }`}
                >
                  تمرکز بر SBU
                </button>
              </div>
            </div>

            <div className="space-y-1.5 pt-2 border-t border-slate-100">
              <label className="text-[11px] font-bold text-slate-500">مفروضات تکمیلی (اختیاری):</label>
              <textarea
                className="w-full h-24 bg-slate-50/50 border border-slate-200/60 rounded-xl p-3 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:bg-white transition-all outline-none resize-none leading-relaxed"
                placeholder="مثال: تاثیر عوارض صادراتی جدید، برنامه افزایش سرمایه هلدینگ یا چشم‌انداز هزینه‌های حمل و نقل..."
                value={customContext}
                onChange={(e) => setCustomContext(e.target.value)}
              />
            </div>

            <button
              type="button"
              onClick={generateAiAnalysis}
              disabled={isLoading}
              className="w-full bg-blue-600 text-white py-3.5 rounded-2xl font-bold text-sm hover:bg-blue-750 transition-colors shadow-lg shadow-blue-500/15 flex items-center justify-center gap-2 cursor-pointer disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed"
            >
              <Sparkles size={16} className="text-amber-300 animate-pulse" />
              تولید تحلیل استراتژیک با AI
            </button>
          </div>
        </div>

        {/* Left Section: Real-time generation / Analysis Report */}
        <div className="lg:col-span-8">
          {isLoading ? (
            /* Generating state */
            <div className="bg-slate-900 text-white min-h-[550px] rounded-3xl flex flex-col justify-center items-center p-8 relative overflow-hidden shadow-2xl">
              <div className="absolute top-0 right-0 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl"></div>
              <div className="absolute bottom-0 left-0 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl"></div>

              <div className="relative z-10 flex flex-col items-center max-w-lg text-center">
                <div className="relative mb-6">
                  <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-500/30">
                    <Loader2 className="animate-spin text-white" size={32} />
                  </div>
                  <Sparkles
                    size={18}
                    className="text-amber-400 absolute -top-1 -right-1 animate-ping"
                  />
                </div>

                <h3 className="text-xl font-black mb-3 text-slate-100">
                  در حال پردازش گزارشات هلدینگ تابان
                </h3>
                <p className="text-slate-400 text-sm leading-relaxed mb-10 max-w-sm">
                  موتور تصمیم‌یار هوشمند در حال ادغام روندهای کلان، تحلیل
                  شکاف‌های صنعتی و ساختار WACC برای ارائه سند نهایی است.
                </p>

                {/* Animated progress steps */}
                <div className="w-full space-y-3.5 bg-slate-800/40 p-5 rounded-2xl border border-slate-800 text-right">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-5 h-5 rounded-full flex items-center justify-center text-xs ${loadingStep >= 0 ? "bg-blue-500 text-white" : "bg-slate-800 text-slate-500"}`}
                    >
                      {loadingStep > 0 ? "✓" : "۱"}
                    </div>
                    <span
                      className={`text-xs ${loadingStep >= 0 ? "text-slate-100 font-bold" : "text-slate-500"}`}
                    >
                      تحلیل روندهای کلان، نقدینگی و نوسان ارز
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-5 h-5 rounded-full flex items-center justify-center text-xs ${loadingStep >= 1 ? "bg-blue-500 text-white" : "bg-slate-800 text-slate-500"}`}
                    >
                      {loadingStep > 1 ? "✓" : "۲"}
                    </div>
                    <span
                      className={`text-xs ${loadingStep >= 1 ? "text-slate-100 font-bold" : "text-slate-500"}`}
                    >
                      محاسبه انحرافات مالی و مقایسه شکاف نسبت به رقبا
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-5 h-5 rounded-full flex items-center justify-center text-xs ${loadingStep >= 2 ? "bg-blue-500 text-white" : "bg-slate-800 text-slate-500"}`}
                    >
                      {loadingStep > 2 ? "✓" : "۳"}
                    </div>
                    <span
                      className={`text-xs ${loadingStep >= 2 ? "text-slate-100 font-bold" : "text-slate-500"}`}
                    >
                      موقعیت‌یابی واحدهای استراتژیک تجاری (SBU)
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-5 h-5 rounded-full flex items-center justify-center text-xs ${loadingStep >= 3 ? "bg-blue-500 text-white" : "bg-slate-800 text-slate-500"}`}
                    >
                      {loadingStep > 3 ? "✓" : "۴"}
                    </div>
                    <span
                      className={`text-xs ${loadingStep >= 3 ? "text-slate-100 font-bold" : "text-slate-500"}`}
                    >
                      اعمال فرضیات سودآوری مدل‌سازی مالی
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-5 h-5 rounded-full flex items-center justify-center text-xs ${loadingStep >= 4 ? "bg-blue-500 text-white animate-pulse" : "bg-slate-800 text-slate-500"}`}
                    >
                      ۵
                    </div>
                    <span
                      className={`text-xs ${loadingStep >= 4 ? "text-amber-400 font-bold" : "text-slate-500"}`}
                    >
                      تولید توصیه‌های عملیاتی و زمان‌بندی نقشه راه نهایی
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ) : analysisResult ? (
            /* Analysis Results Screen */
            <div className="space-y-6 animate-fade-in">
              {/* Report Header Card */}
              <div className="bg-gradient-to-r from-slate-900 to-indigo-950 p-6 rounded-3xl text-white shadow-lg relative overflow-hidden">
                <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/10 rounded-full blur-2xl"></div>

                <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <span className="text-xs bg-blue-500/20 text-blue-300 border border-blue-500/30 px-3 py-1 rounded-full font-semibold">
                      گزارش نهایی هوش مصنوعی
                    </span>
                    <h3 className="text-xl font-bold mt-2.5 mb-1.5">
                      {selectedProfile.title}
                    </h3>
                    <p className="text-xs text-slate-400">
                      تنظیم شده بر اساس آخرین داده‌های کلان، سبد SBU و
                      مقایسه‌های صنعت هلدینگ تابان
                    </p>
                  </div>
                  <button className="bg-white/10 hover:bg-white/20 text-white px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 self-start md:self-center">
                    <Download size={14} />
                    خروجی PDF گزارش
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mt-6 pt-5 border-t border-white/10 relative z-10 text-right">
                  <div>
                    <p className="text-[10px] text-slate-400">
                      میزان ریسک کلان
                    </p>
                    <p className="text-xs font-bold text-amber-400 mt-1">
                      متوسط رو به بالا
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-400">
                      حوزه اثر استراتژی
                    </p>
                    <p className="text-xs font-bold text-blue-400 mt-1">
                      بهای تمام شده و گردش کارایی
                    </p>
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <p className="text-[10px] text-slate-400">
                      بهبود پیش‌بینی شده ROIC
                    </p>
                    <p className="text-xs font-bold text-emerald-400 mt-1 flex items-center gap-1">
                      <span>+۴.۲٪ رشد بازدهی</span>
                    </p>
                  </div>
                </div>
              </div>

              {/* Tabs Control */}
              <div className="flex bg-white p-1.5 rounded-2xl border border-slate-100 shadow-sm gap-1 overflow-x-auto [&::-webkit-scrollbar]:hidden">
                <button
                  onClick={() => setActiveTab("summary")}
                  className={`px-5 py-3 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                    activeTab === "summary"
                      ? "bg-slate-900 text-white"
                      : "text-slate-500 hover:text-slate-800 hover:bg-slate-50"
                  }`}
                >
                  ۱. خلاصه مدیریتی
                </button>
                <button
                  onClick={() => setActiveTab("swot")}
                  className={`px-5 py-3 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                    activeTab === "swot"
                      ? "bg-slate-900 text-white"
                      : "text-slate-500 hover:text-slate-800 hover:bg-slate-50"
                  }`}
                >
                  ۲. تحلیل SWOT اختصاصی
                </button>
                <button
                  onClick={() => setActiveTab("strategies")}
                  className={`px-5 py-3 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                    activeTab === "strategies"
                      ? "bg-slate-900 text-white"
                      : "text-slate-500 hover:text-slate-800 hover:bg-slate-50"
                  }`}
                >
                  ۳. راهبردهای عملیاتی
                </button>
                <button
                  onClick={() => setActiveTab("roadmap")}
                  className={`px-5 py-3 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                    activeTab === "roadmap"
                      ? "bg-slate-900 text-white"
                      : "text-slate-500 hover:text-slate-800 hover:bg-slate-50"
                  }`}
                >
                  ۴. نقشه راه پیاده‌سازی
                </button>
              </div>

              {/* Tab Contents */}
              <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm min-h-[300px]">
                {/* 1. Summary Tab */}
                {activeTab === "summary" && (
                  <div className="space-y-6 animate-fade-in">
                    <div>
                      <h4 className="text-base font-black text-slate-800 mb-3 flex items-center gap-2">
                        <FileText size={18} className="text-blue-500" />
                        گزاره استراتژیک و دورنمای تحلیلی
                      </h4>
                      <p className="text-slate-600 text-xs leading-relaxed font-light text-justify bg-slate-50 p-4 rounded-2xl border border-slate-100">
                        {analysisResult.summary}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-slate-50">
                      <div className="p-4 bg-emerald-50/40 rounded-2xl border border-emerald-100/50">
                        <p className="text-[10px] text-emerald-800 font-bold mb-1">
                          شاخص هدف کاهش هزینه
                        </p>
                        <p className="text-xs text-slate-700 leading-relaxed font-light">
                          {analysisResult.metrics?.waccTarget ||
                            "صرفه‌جویی سالانه ۳۰۰ میلیارد تومان"}
                        </p>
                      </div>
                      <div className="p-4 bg-blue-50/40 rounded-2xl border border-blue-100/50">
                        <p className="text-[10px] text-blue-800 font-bold mb-1">
                          هدف حاشیه سود خالص جدید
                        </p>
                        <p className="text-xs text-slate-700 leading-relaxed font-light">
                          {analysisResult.metrics?.marginTarget ||
                            "تعدیل حاشیه سود خالص به ۱۶٪"}
                        </p>
                      </div>
                      <div className="p-4 bg-amber-50/40 rounded-2xl border border-amber-100/50">
                        <p className="text-[10px] text-amber-800 font-bold mb-1">
                          گردش دارایی‌های هدفمند
                        </p>
                        <p className="text-xs text-slate-700 leading-relaxed font-light">
                          {analysisResult.metrics?.assetTurnoverTarget ||
                            "رسیدن به گردش دارایی ۱.۴ بار"}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* 2. SWOT Tab */}
                {activeTab === "swot" && (
                  <div className="space-y-6 animate-fade-in">
                    <p className="text-xs text-slate-400">
                      ماتریس قوت، ضعف، فرصت و تهدید (SWOT) استخراج شده اختصاصی
                      بر اساس نسبت‌های مالی و SBUها:
                    </p>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Strengths */}
                      <div className="p-5 bg-emerald-50/30 rounded-2xl border border-emerald-100/30 space-y-2.5">
                        <h5 className="text-xs font-bold text-emerald-700 flex items-center gap-1.5">
                          <CheckCircle2 size={16} />
                          نقاط قوت (Strengths)
                        </h5>
                        <ul className="space-y-2">
                          {analysisResult.swot?.strengths.map(
                            (str: string, idx: number) => (
                              <li
                                key={idx}
                                className="text-[11px] text-slate-600 leading-relaxed list-disc list-inside pr-1 font-light"
                              >
                                {str}
                              </li>
                            ),
                          )}
                        </ul>
                      </div>

                      {/* Weaknesses */}
                      <div className="p-5 bg-red-50/30 rounded-2xl border border-red-100/30 space-y-2.5">
                        <h5 className="text-xs font-bold text-red-700 flex items-center gap-1.5">
                          <ShieldAlert size={16} />
                          نقاط ضعف (Weaknesses)
                        </h5>
                        <ul className="space-y-2">
                          {analysisResult.swot?.weaknesses.map(
                            (weak: string, idx: number) => (
                              <li
                                key={idx}
                                className="text-[11px] text-slate-600 leading-relaxed list-disc list-inside pr-1 font-light"
                              >
                                {weak}
                              </li>
                            ),
                          )}
                        </ul>
                      </div>

                      {/* Opportunities */}
                      <div className="p-5 bg-blue-50/30 rounded-2xl border border-blue-100/30 space-y-2.5">
                        <h5 className="text-xs font-bold text-blue-700 flex items-center gap-1.5">
                          <TrendingUp size={16} />
                          فرصت‌های بیرونی (Opportunities)
                        </h5>
                        <ul className="space-y-2">
                          {analysisResult.swot?.opportunities.map(
                            (opp: string, idx: number) => (
                              <li
                                key={idx}
                                className="text-[11px] text-slate-600 leading-relaxed list-disc list-inside pr-1 font-light"
                              >
                                {opp}
                              </li>
                            ),
                          )}
                        </ul>
                      </div>

                      {/* Threats */}
                      <div className="p-5 bg-amber-50/30 rounded-2xl border border-amber-100/30 space-y-2.5">
                        <h5 className="text-xs font-bold text-amber-700 flex items-center gap-1.5">
                          <AlertCircle size={16} />
                          تهدیدهای کلان (Threats)
                        </h5>
                        <ul className="space-y-2">
                          {analysisResult.swot?.threats.map(
                            (thr: string, idx: number) => (
                              <li
                                key={idx}
                                className="text-[11px] text-slate-600 leading-relaxed list-disc list-inside pr-1 font-light"
                              >
                                {thr}
                              </li>
                            ),
                          )}
                        </ul>
                      </div>
                    </div>
                  </div>
                )}

                {/* 3. Strategies Tab */}
                {activeTab === "strategies" && (
                  <div className="space-y-4 animate-fade-in">
                    <p className="text-xs text-slate-400 mb-2">
                      فرمول‌ها و اهداف استراتژیک پیشنهادی جهت پیاده‌سازی در
                      زنجیره مالی هلدینگ:
                    </p>

                    {analysisResult.strategies?.map(
                      (strat: any, index: number) => (
                        <div
                          key={index}
                          className="p-4 bg-slate-50 hover:bg-slate-50/80 rounded-2xl border border-slate-100 transition-all flex flex-col gap-2"
                        >
                          <div className="flex items-center gap-2">
                            <span className="w-5 h-5 rounded-lg bg-blue-600/10 text-blue-600 text-xs font-bold flex items-center justify-center">
                              {index + 1}
                            </span>
                            <h5 className="text-xs font-bold text-slate-800">
                              {strat.title}
                            </h5>
                          </div>
                          <p className="text-[11px] text-slate-600 leading-relaxed font-light pr-7">
                            {strat.desc}
                          </p>
                        </div>
                      ),
                    )}
                  </div>
                )}

                {/* 4. Roadmap Tab */}
                {activeTab === "roadmap" && (
                  <div className="space-y-6 animate-fade-in">
                    <p className="text-xs text-slate-400">
                      برنامه زمان‌بندی فازبندی‌شده برای پیاده‌سازی موفق
                      توصیه‌ها:
                    </p>

                    <div className="relative border-r border-slate-100 mr-3 pr-6 space-y-6">
                      {analysisResult.roadmap?.map((step: any, idx: number) => (
                        <div key={idx} className="relative">
                          {/* Dot connector */}
                          <div className="absolute -right-[29px] top-1.5 w-4 h-4 rounded-full bg-blue-600 border-4 border-white shadow-sm"></div>

                          <div>
                            <span className="text-[10px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">
                              {step.phase}
                            </span>
                            <h5 className="text-xs font-bold text-slate-800 mt-2 mb-1">
                              {step.title}
                            </h5>
                            <p className="text-[11px] text-slate-500 leading-relaxed font-light">
                              {step.desc}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* Initial Ready State */
            <div className="bg-slate-50 border border-slate-200/60 rounded-3xl min-h-[550px] flex flex-col justify-center items-center p-8 relative overflow-hidden shadow-sm animate-fade-in">
              <div className="absolute top-0 right-0 w-64 h-64 bg-amber-500/5 rounded-full blur-3xl"></div>
              <div className="absolute bottom-0 left-0 w-64 h-64 bg-blue-500/5 rounded-full blur-3xl"></div>
              
              <div className="relative z-10 flex flex-col items-center max-w-lg text-center">
                <div className="w-16 h-16 rounded-2xl bg-amber-500/10 flex items-center justify-center text-amber-600 mb-6 shadow-sm">
                  <Sparkles size={32} />
                </div>
                
                <h3 className="text-xl font-black text-slate-800 mb-3">آماده برای تحلیل استراتژیک هوشمند</h3>
                <p className="text-slate-500 text-xs leading-relaxed mb-8 max-w-md font-light">
                  موتور هوش مصنوعی تابان آماده است تا با تحلیل همزمان متغیرهای کلان اقتصادی (نرخ ارز و تورم)، نسبت‌های مالی هلدینگ، و ترکیب سبد محصولات، راهکارهای عملیاتی و نقشه راه اختصاصی شرکت را تدوین کند.
                </p>

                {/* Previews of what AI will output */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full text-right mb-8">
                  <div className="p-4 bg-white rounded-2xl border border-slate-100 shadow-sm flex items-start gap-3">
                    <div className="w-6 h-6 rounded-full bg-blue-50 flex items-center justify-center text-blue-600 font-bold text-[10px] mt-0.5 shrink-0">۱</div>
                    <div>
                      <h4 className="text-xs font-bold text-slate-800 mb-1">تعیین اولویت‌های سرمایه‌گذاری</h4>
                      <p className="text-[10px] text-slate-400 leading-normal font-light">بازتخصیص بهینه منابع بر اساس ماتریس محصول GE Grid</p>
                    </div>
                  </div>
                  <div className="p-4 bg-white rounded-2xl border border-slate-100 shadow-sm flex items-start gap-3">
                    <div className="w-6 h-6 rounded-full bg-indigo-50 flex items-center justify-center text-indigo-600 font-bold text-[10px] mt-0.5 shrink-0">۲</div>
                    <div>
                      <h4 className="text-xs font-bold text-slate-800 mb-1">تحلیل شکاف‌های سودآوری</h4>
                      <p className="text-[10px] text-slate-400 leading-normal font-light">ارائه راهکارهای عملیاتی جهت پر کردن شکاف‌های مالی با صنعت</p>
                    </div>
                  </div>
                  <div className="p-4 bg-white rounded-2xl border border-slate-100 shadow-sm flex items-start gap-3">
                    <div className="w-6 h-6 rounded-full bg-purple-50 flex items-center justify-center text-purple-600 font-bold text-[10px] mt-0.5 shrink-0">۳</div>
                    <div>
                      <h4 className="text-xs font-bold text-slate-800 mb-1">نقشه راه فازبندی‌شده</h4>
                      <p className="text-[10px] text-slate-400 leading-normal font-light">زمان‌بندی اجرایی سه‌مرحله‌ای متناسب با فرضیات دلخواه شما</p>
                    </div>
                  </div>
                  <div className="p-4 bg-white rounded-2xl border border-slate-100 shadow-sm flex items-start gap-3">
                    <div className="w-6 h-6 rounded-full bg-emerald-50 flex items-center justify-center text-emerald-600 font-bold text-[10px] mt-0.5 shrink-0">۴</div>
                    <div>
                      <h4 className="text-xs font-bold text-slate-800 mb-1">مدیریت ساختار WACC</h4>
                      <p className="text-[10px] text-slate-400 leading-normal font-light">مهندسی اهرم بدهی و بهبود نرخ پوشش بهره</p>
                    </div>
                  </div>
                </div>

                <button
                  onClick={generateAiAnalysis}
                  className="bg-slate-900 text-white hover:bg-slate-800 px-8 py-3.5 rounded-2xl font-bold text-xs transition-all shadow-lg shadow-slate-950/10 flex items-center gap-2 cursor-pointer"
                >
                  <Sparkles size={16} className="text-amber-400 animate-pulse" />
                  شروع فرآیند پردازش و تولید تحلیل AI
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AiStrategic;
