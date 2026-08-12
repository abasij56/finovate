import React, { useState, useMemo } from "react";
import type { EChartsOption } from "echarts";
import { EChart } from "./charts/EChart";

const mockComparisons = [
  { metric: "حاشیه سود ناخالص", firm: 24, industry: 28, fullMark: 50 },
  { metric: "حاشیه سود خالص", firm: 12, industry: 15, fullMark: 30 },
  { metric: "گردش دارایی‌ها", firm: 1.2, industry: 1.5, fullMark: 3 },
  { metric: "پوشش بهره", firm: 4.5, industry: 3.2, fullMark: 10 },
  { metric: "نسبت جاری", firm: 1.8, industry: 2.1, fullMark: 4 },
  { metric: "بازده حقوق صاحبان سهام", firm: 22, industry: 18, fullMark: 40 },
];

const geMatrixData = [
  {
    name: "محصول الف",
    marketAttractiveness: 80,
    competitiveStrength: 75,
    z: 400,
    fill: "#10b981",
  },
  {
    name: "محصول ب",
    marketAttractiveness: 40,
    competitiveStrength: 85,
    z: 200,
    fill: "#3b82f6",
  },
  {
    name: "محصول ج",
    marketAttractiveness: 90,
    competitiveStrength: 30,
    z: 300,
    fill: "#f59e0b",
  },
  {
    name: "محصول د",
    marketAttractiveness: 30,
    competitiveStrength: 20,
    z: 150,
    fill: "#ef4444",
  },
];

const IndustryComparison: React.FC = () => {
  const [activeTab, setActiveTab] = useState<"radar" | "ge" | "benchmarks">(
    "radar",
  );

  const radarOption = useMemo<EChartsOption>(
    () => ({
      tooltip: {
        borderRadius: 16,
        borderWidth: 0,
        extraCssText: "box-shadow: 0 10px 15px -3px rgb(0 0 0 / 0.1);",
      },
      legend: {
        data: ["شرکت ما", "میانگین صنعت"],
        bottom: 0,
      },
      radar: {
        indicator: mockComparisons.map((m) => ({
          name: m.metric,
          max: m.fullMark,
        })),
        radius: "70%",
        axisName: {
          color: "#475569",
          fontSize: 12,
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
              value: mockComparisons.map((m) => m.firm),
              lineStyle: { color: "#3b82f6", width: 2 },
              itemStyle: { color: "#3b82f6" },
              areaStyle: { color: "rgba(59, 130, 246, 0.5)" },
            },
            {
              name: "میانگین صنعت",
              value: mockComparisons.map((m) => m.industry),
              lineStyle: { color: "#94a3b8", type: "dashed" },
              itemStyle: { color: "#94a3b8" },
              areaStyle: { color: "rgba(148, 163, 184, 0.3)" },
            },
          ],
        },
      ],
    }),
    [],
  );

  const geOption = useMemo<EChartsOption>(() => {
    const zs = geMatrixData.map((d) => d.z);
    const minZ = Math.min(...zs);
    const maxZ = Math.max(...zs);
    const symbolSizeFromZ = (z: number) => {
      if (maxZ === minZ) return 40;
      const t = (z - minZ) / (maxZ - minZ);
      return 20 + t * 36;
    };

    return {
      grid: { left: 60, right: 40, top: 40, bottom: 50 },
      tooltip: {
        trigger: "item",
        borderRadius: 16,
        borderWidth: 0,
        extraCssText: "box-shadow: 0 10px 15px -3px rgb(0 0 0 / 0.1);",
        formatter: (params: any) => {
          const d = params.data;
          return `${d.name}<br/>توان رقابتی: ${d.value[0]}<br/>جذابیت بازار: ${d.value[1]}`;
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
        splitLine: { lineStyle: { color: "#e2e8f0", type: "dashed", opacity: 0.3 } },
      },
      yAxis: {
        type: "value",
        name: "جذابیت بازار (پایین ← بالا)",
        nameLocation: "middle",
        nameGap: 40,
        nameTextStyle: { color: "#64748b" },
        min: 0,
        max: 100,
        axisLabel: { color: "#64748b" },
        splitLine: { lineStyle: { color: "#e2e8f0", type: "dashed", opacity: 0.3 } },
      },
      series: [
        {
          name: "SBU",
          type: "scatter",
          data: geMatrixData.map((d) => ({
            name: d.name,
            value: [d.competitiveStrength, d.marketAttractiveness, d.z],
            symbolSize: symbolSizeFromZ(d.z),
            itemStyle: { color: d.fill },
          })),
        },
      ],
    };
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-end mb-8">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 mb-2">
            مقایسه با صنعت و تحلیل استراتژیک
          </h2>
          <p className="text-slate-500">
            جایگاه‌یابی رقابتی، ماتریس GE و نقاط بهبود استراتژیک
          </p>
        </div>
      </div>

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
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-fade-in">
          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
            <h3 className="text-lg font-bold text-slate-800 mb-6">
              نمودار مقایسه‌ای شاخص‌های کلیدی
            </h3>
            <EChart option={radarOption} height={384} />
          </div>

          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm flex flex-col justify-center">
            <h3 className="text-lg font-bold text-slate-800 mb-6">
              تحلیل وضعیت رقابتی
            </h3>
            <div className="space-y-4">
              <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-100">
                <h4 className="font-bold text-emerald-800 flex items-center gap-2 mb-2">
                  <span>🏆</span> نقاط قوت (مزیت رقابتی)
                </h4>
                <p className="text-sm text-emerald-700 leading-relaxed">
                  شرکت در <strong>پوشش بهره</strong> و{" "}
                  <strong>بازده حقوق صاحبان سهام (ROE)</strong> عملکردی بالاتر
                  از میانگین صنعت دارد که نشان‌دهنده ساختار سرمایه بهینه و اهرم
                  مالی مناسب است.
                </p>
              </div>
              <div className="p-4 bg-rose-50 rounded-2xl border border-rose-100">
                <h4 className="font-bold text-rose-800 flex items-center gap-2 mb-2">
                  <span>⚠️</span> نقاط ضعف (شکاف عملکردی)
                </h4>
                <p className="text-sm text-rose-700 leading-relaxed">
                  در بخش <strong>حاشیه سود ناخالص</strong> و{" "}
                  <strong>نسبت جاری</strong>، شرکت از صنعت عقب‌تر است. کنترل
                  هزینه‌های تولید و مدیریت سرمایه در گردش نیازمند بازنگری جدی
                  است.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === "ge" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-fade-in">
          <div className="lg:col-span-8 bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
            <div className="mb-6">
              <h3 className="text-lg font-bold text-slate-800">
                ماتریس جنرال الکتریک (GE/McKinsey)
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                تحلیل جذابیت بازار در برابر توانمندی رقابتی کسب‌وکار
              </p>
            </div>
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
              <EChart option={geOption} height={384} className="relative z-10" />
            </div>
          </div>

          <div className="lg:col-span-4 bg-white p-6 rounded-3xl border border-slate-100 shadow-sm flex flex-col justify-center space-y-4">
            <h3 className="text-lg font-bold text-slate-800">
              استراتژی‌های پیشنهادی (GE)
            </h3>
            <div className="p-3 border-r-4 border-emerald-500 bg-slate-50 rounded-l-xl">
              <h4 className="font-bold text-slate-800 text-sm">
                رشد و سرمایه‌گذاری (محصول الف)
              </h4>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                تمرکز منابع روی این بخش به دلیل جذابیت بالای بازار و توانمندی
                رقابتی قوی.
              </p>
            </div>
            <div className="p-3 border-r-4 border-amber-500 bg-slate-50 rounded-l-xl">
              <h4 className="font-bold text-slate-800 text-sm">
                حفظ وضعیت / گزینشی (محصول ب، ج)
              </h4>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                سرمایه‌گذاری محتاطانه و تلاش برای ارتقای جایگاه رقابتی یا تمرکز
                بر نیچ مارکت.
              </p>
            </div>
            <div className="p-3 border-r-4 border-rose-500 bg-slate-50 rounded-l-xl">
              <h4 className="font-bold text-slate-800 text-sm">
                برداشت یا خروج (محصول د)
              </h4>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                کاهش سرمایه‌گذاری، استخراج حداکثر جریان نقدینگی و در نهایت خروج
                از بازار.
              </p>
            </div>
          </div>
        </div>
      )}

      {activeTab === "benchmarks" && (
        <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm animate-fade-in">
          <div className="mb-8">
            <h3 className="text-lg font-bold text-slate-800">
              تحلیل شکاف و نقاط بهبود استراتژیک
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              مقایسه تفصیلی با رهبران صنعت و ارائه راهکار
            </p>
          </div>

          <div className="space-y-6">
            {mockComparisons.map((item, idx) => {
              const gap = item.firm - item.industry;
              const isPositive = gap >= 0;

              return (
                <div
                  key={idx}
                  className="flex flex-col md:flex-row md:items-center gap-6 p-4 rounded-2xl border border-slate-100 bg-slate-50 hover:bg-white hover:shadow-md transition-all"
                >
                  <div className="md:w-1/4">
                    <h4 className="font-bold text-slate-700">{item.metric}</h4>
                    <div className="flex gap-4 mt-2">
                      <span className="text-sm font-mono font-black text-slate-800">
                        {item.firm}
                      </span>
                      <span className="text-sm text-slate-400">vs</span>
                      <span className="text-sm font-mono font-bold text-slate-500">
                        {item.industry} (صنعت)
                      </span>
                    </div>
                  </div>

                  <div className="md:w-1/4 flex items-center gap-3">
                    <div
                      className={`px-3 py-1 text-xs font-bold rounded-lg font-mono ${isPositive ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"}`}
                    >
                      {isPositive ? "+" : ""}
                      {gap.toFixed(1)}
                    </div>
                    <span className="text-xs text-slate-500 font-medium">
                      شکاف عملکردی
                    </span>
                  </div>

                  <div className="md:w-2/4">
                    {isPositive ? (
                      <p className="text-sm text-emerald-700 bg-emerald-50 p-3 rounded-xl border border-emerald-100/50">
                        <strong>استراتژی حفظ فاصله:</strong> اهرم‌سازی این مزیت
                        برای توسعه سهم بازار.
                      </p>
                    ) : (
                      <p className="text-sm text-rose-700 bg-rose-50 p-3 rounded-xl border border-rose-100/50">
                        <strong>نقطه بهبود استراتژیک:</strong> نیاز به بازنگری
                        در فرایندها برای رسیدن به نرم صنعت.{" "}
                        {item.metric === "حاشیه سود ناخالص"
                          ? "کاهش بهای تمام شده یا افزایش نرخ فروش الزامی است."
                          : ""}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default IndustryComparison;
