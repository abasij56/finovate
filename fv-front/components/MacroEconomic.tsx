import React, { useMemo } from "react";
import type { EChartsOption } from "echarts";
import { EChart } from "./charts/EChart";

const macroData = [
  { year: "1398", inflation: 41.2, liquidity: 2472, usd: 12900, gold: 460 },
  { year: "1399", inflation: 36.4, liquidity: 3471, usd: 22800, gold: 1050 },
  { year: "1400", inflation: 40.2, liquidity: 4832, usd: 26200, gold: 1220 },
  { year: "1401", inflation: 45.8, liquidity: 6337, usd: 49000, gold: 2500 },
  { year: "1402", inflation: 40.7, liquidity: 7880, usd: 59000, gold: 3100 },
];

const demographicData = [
  { ageGroup: "0-14", percentage: 23, label: "کودک و نوجوان" },
  { ageGroup: "15-64", percentage: 70, label: "نیروی کار (فعال)" },
  { ageGroup: "65+", percentage: 7, label: "سالمند" },
];

const boursData = [
  { month: "فروردین", index: 2100000 },
  { month: "اردیبهشت", index: 2300000 },
  { month: "خرداد", index: 2150000 },
  { month: "تیر", index: 2000000 },
  { month: "مرداد", index: 1950000 },
  { month: "شهریور", index: 2120000 },
];

const tooltipStyle = {
  borderRadius: 16,
  borderWidth: 0,
  extraCssText: "box-shadow: 0 10px 15px -3px rgb(0 0 0 / 0.1);",
};

const MacroEconomic: React.FC = () => {
  const liquidityInflationOption = useMemo<EChartsOption>(
    () => ({
      grid: { left: 40, right: 40, top: 40, bottom: 30 },
      tooltip: { trigger: "axis", ...tooltipStyle },
      legend: { data: ["نقدینگی (همت)", "تورم (%)"] },
      xAxis: {
        type: "category",
        data: macroData.map((d) => d.year),
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { color: "#64748b", fontSize: 12 },
      },
      yAxis: [
        {
          type: "value",
          axisLine: { show: false },
          axisTick: { show: false },
          axisLabel: { color: "#64748b", fontSize: 12 },
          splitLine: { lineStyle: { color: "#f1f5f9", type: "dashed" } },
        },
        {
          type: "value",
          axisLine: { show: false },
          axisTick: { show: false },
          axisLabel: { color: "#64748b", fontSize: 12 },
          splitLine: { show: false },
        },
      ],
      series: [
        {
          name: "نقدینگی (همت)",
          type: "line",
          yAxisIndex: 0,
          smooth: true,
          symbol: "none",
          data: macroData.map((d) => d.liquidity),
          lineStyle: { color: "#3b82f6", width: 3 },
          areaStyle: {
            color: {
              type: "linear",
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [
                { offset: 0.05, color: "rgba(59, 130, 246, 0.3)" },
                { offset: 0.95, color: "rgba(59, 130, 246, 0)" },
              ],
            },
          },
        },
        {
          name: "تورم (%)",
          type: "line",
          yAxisIndex: 1,
          smooth: true,
          data: macroData.map((d) => d.inflation),
          lineStyle: { color: "#ef4444", width: 3 },
          itemStyle: { color: "#ef4444" },
          symbolSize: 8,
        },
      ],
    }),
    [],
  );

  const usdGoldOption = useMemo<EChartsOption>(
    () => ({
      grid: { left: 40, right: 40, top: 40, bottom: 30 },
      tooltip: { trigger: "axis", ...tooltipStyle },
      legend: { data: ["دلار (تومان)", "طلا (هزار تومان)"] },
      xAxis: {
        type: "category",
        data: macroData.map((d) => d.year),
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { color: "#64748b", fontSize: 12 },
      },
      yAxis: [
        {
          type: "value",
          axisLine: { show: false },
          axisTick: { show: false },
          axisLabel: { color: "#64748b", fontSize: 12 },
          splitLine: { lineStyle: { color: "#f1f5f9", type: "dashed" } },
        },
        {
          type: "value",
          axisLine: { show: false },
          axisTick: { show: false },
          axisLabel: { color: "#64748b", fontSize: 12 },
          splitLine: { show: false },
        },
      ],
      series: [
        {
          name: "دلار (تومان)",
          type: "line",
          yAxisIndex: 0,
          smooth: true,
          symbol: "none",
          showSymbol: false,
          data: macroData.map((d) => d.usd),
          lineStyle: { color: "#10b981", width: 3 },
          itemStyle: { color: "#10b981" },
        },
        {
          name: "طلا (هزار تومان)",
          type: "line",
          yAxisIndex: 1,
          smooth: true,
          symbol: "none",
          showSymbol: false,
          data: macroData.map((d) => d.gold),
          lineStyle: { color: "#f59e0b", width: 3 },
          itemStyle: { color: "#f59e0b" },
        },
      ],
    }),
    [],
  );

  const bourseOption = useMemo<EChartsOption>(() => {
    const values = boursData.map((d) => d.index);
    const min = Math.min(...values) - 100000;
    const max = Math.max(...values) + 100000;
    return {
      grid: { left: 50, right: 20, top: 30, bottom: 30 },
      tooltip: { trigger: "axis", ...tooltipStyle },
      xAxis: {
        type: "category",
        data: boursData.map((d) => d.month),
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { color: "#64748b", fontSize: 12 },
      },
      yAxis: {
        type: "value",
        min,
        max,
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: {
          color: "#64748b",
          fontSize: 12,
          formatter: (val: number) => (val / 1000000).toFixed(1) + "M",
        },
        splitLine: { lineStyle: { color: "#f1f5f9", type: "dashed" } },
      },
      series: [
        {
          name: "شاخص کل",
          type: "line",
          smooth: true,
          symbol: "none",
          data: values,
          lineStyle: { color: "#8b5cf6", width: 3 },
          areaStyle: {
            color: {
              type: "linear",
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [
                { offset: 0.05, color: "rgba(139, 92, 246, 0.3)" },
                { offset: 0.95, color: "rgba(139, 92, 246, 0)" },
              ],
            },
          },
        },
      ],
    };
  }, []);

  const demographicOption = useMemo<EChartsOption>(
    () => ({
      grid: { left: 100, right: 40, top: 20, bottom: 30 },
      tooltip: {
        trigger: "axis",
        axisPointer: { type: "shadow" },
        ...tooltipStyle,
      },
      xAxis: {
        type: "value",
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { color: "#64748b", fontSize: 12 },
        splitLine: { lineStyle: { color: "#f1f5f9", type: "dashed" } },
      },
      yAxis: {
        type: "category",
        data: demographicData.map((d) => d.label),
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { color: "#334155", fontSize: 12, fontWeight: 500 },
      },
      series: [
        {
          name: "درصد از کل",
          type: "bar",
          data: demographicData.map((d) => d.percentage),
          barWidth: 32,
          itemStyle: { color: "#3b82f6", borderRadius: [0, 8, 8, 0] },
        },
      ],
    }),
    [],
  );

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-end mb-8">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 mb-2">
            گزارشات کلان اقتصادی
          </h2>
          <p className="text-slate-500">
            تحلیل روندهای کلان، نقدینگی، تورم و بازارهای موازی
          </p>
        </div>
        <div className="flex gap-3">
          <button className="bg-white border border-slate-200 text-slate-600 px-4 py-2 rounded-xl text-sm font-medium hover:bg-slate-50 transition-colors shadow-sm">
            دانلود گزارش PDF
          </button>
          <button className="bg-blue-600 text-white px-4 py-2 rounded-xl text-sm font-medium hover:bg-blue-700 transition-colors shadow-sm shadow-blue-500/30">
            بروزرسانی داده‌ها
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm relative overflow-hidden">
          <div className="absolute top-0 left-0 w-1 h-full bg-blue-500"></div>
          <div className="flex justify-between items-start mb-4">
            <h3 className="text-slate-500 font-medium text-sm">
              حجم نقدینگی (همت)
            </h3>
            <span className="p-2 bg-blue-50 text-blue-600 rounded-lg text-lg">
              💰
            </span>
          </div>
          <p className="text-3xl font-bold text-slate-800 mb-2">۷,۸۸۰</p>
          <p className="text-xs text-red-500 font-medium flex items-center gap-1">
            <span className="text-lg">↗</span> ۲۴.۳٪ رشد سالانه
          </p>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm relative overflow-hidden">
          <div className="absolute top-0 left-0 w-1 h-full bg-emerald-500"></div>
          <div className="flex justify-between items-start mb-4">
            <h3 className="text-slate-500 font-medium text-sm">
              نرخ دلار (بازار آزاد)
            </h3>
            <span className="p-2 bg-emerald-50 text-emerald-600 rounded-lg text-lg">
              💵
            </span>
          </div>
          <p className="text-3xl font-bold text-slate-800 mb-2">
            ۵۹,۲۰۰{" "}
            <span className="text-sm text-slate-400 font-normal">تومان</span>
          </p>
          <p className="text-xs text-emerald-500 font-medium flex items-center gap-1">
            <span className="text-lg">↘</span> ۱.۲٪ کاهش هفتگی
          </p>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm relative overflow-hidden">
          <div className="absolute top-0 left-0 w-1 h-full bg-amber-500"></div>
          <div className="flex justify-between items-start mb-4">
            <h3 className="text-slate-500 font-medium text-sm">
              طلا (گرم ۱۸ عیار)
            </h3>
            <span className="p-2 bg-amber-50 text-amber-600 rounded-lg text-lg">
              🪙
            </span>
          </div>
          <p className="text-3xl font-bold text-slate-800 mb-2">
            ۳,۱۵۰{" "}
            <span className="text-sm text-slate-400 font-normal">ه.ت</span>
          </p>
          <p className="text-xs text-red-500 font-medium flex items-center gap-1">
            <span className="text-lg">↗</span> ۴.۵٪ رشد ماهانه
          </p>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm relative overflow-hidden">
          <div className="absolute top-0 left-0 w-1 h-full bg-purple-500"></div>
          <div className="flex justify-between items-start mb-4">
            <h3 className="text-slate-500 font-medium text-sm">شاخص کل بورس</h3>
            <span className="p-2 bg-purple-50 text-purple-600 rounded-lg text-lg">
              📈
            </span>
          </div>
          <p className="text-3xl font-bold text-slate-800 mb-2">
            ۲.۱۲{" "}
            <span className="text-sm text-slate-400 font-normal">م.واحد</span>
          </p>
          <p className="text-xs text-emerald-500 font-medium flex items-center gap-1">
            <span className="text-lg">↗</span> ۸.۷٪ رشد ماهانه
          </p>
        </div>
      </div>

      {/* Main Charts Area */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Liquidity vs Inflation */}
        <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
          <div className="mb-6">
            <h3 className="text-lg font-bold text-slate-800">
              روند نقدینگی و تورم
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              مقایسه حجم نقدینگی (هزار میلیارد تومان) و نرخ تورم (درصد)
            </p>
          </div>
          <EChart option={liquidityInflationOption} height={288} />
        </div>

        {/* Currency & Gold */}
        <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
          <div className="mb-6">
            <h3 className="text-lg font-bold text-slate-800">
              ترند قیمت دلار و طلا
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              تغییرات قیمت در ۵ سال اخیر
            </p>
          </div>
          <EChart option={usdGoldOption} height={288} />
        </div>

        {/* Bourse Index */}
        <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
          <div className="mb-6">
            <h3 className="text-lg font-bold text-slate-800">
              وضعیت بازار سرمایه (۶ ماهه)
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              روند شاخص کل بورس اوراق بهادار تهران
            </p>
          </div>
          <EChart option={bourseOption} height={288} />
        </div>

        {/* Demographics / Capital Assets (Using Bar for Demographics as example) */}
        <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
          <div className="mb-6">
            <h3 className="text-lg font-bold text-slate-800">
              ساختار جمعیت‌شناختی نیروی کار
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              تاثیر بر عرضه نیروی کار و تقاضای مصرفی (درصد)
            </p>
          </div>
          <EChart option={demographicOption} height={288} />
        </div>
      </div>
    </div>
  );
};

export default MacroEconomic;
