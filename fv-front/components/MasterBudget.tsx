import React, { useState, useMemo } from "react";
import type { EChartsOption } from "echarts";
import { EChart } from "./charts/EChart";

const projectedData = [
  { year: "۱۴۰۳", revenue: 5200, costs: 3800, netIncome: 1400, cashFlow: 1200 },
  { year: "۱۴۰۴", revenue: 6500, costs: 4600, netIncome: 1900, cashFlow: 1500 },
  { year: "۱۴۰۵", revenue: 8125, costs: 5500, netIncome: 2625, cashFlow: 2100 },
  {
    year: "۱۴۰۶",
    revenue: 10150,
    costs: 6600,
    netIncome: 3550,
    cashFlow: 2800,
  },
  {
    year: "۱۴۰۷",
    revenue: 12680,
    costs: 7900,
    netIncome: 4780,
    cashFlow: 3800,
  },
];

const tooltipStyle = {
  borderRadius: 16,
  borderWidth: 0,
  extraCssText: "box-shadow: 0 10px 15px -3px rgb(0 0 0 / 0.1);",
};

const MasterBudget: React.FC = () => {
  const [growthRate, setGrowthRate] = useState(25);
  const [discountRate, setDiscountRate] = useState(28);
  const [terminalGrowth, setTerminalGrowth] = useState(5);

  const calculateValuation = () => {
    // Simple DCF logic for visual representation
    let presentValue = 0;
    projectedData.forEach((data, index) => {
      presentValue +=
        data.cashFlow / Math.pow(1 + discountRate / 100, index + 1);
    });

    // Terminal value = CF(n) * (1 + g) / (r - g)
    const lastCF = projectedData[projectedData.length - 1].cashFlow;
    const terminalValue =
      (lastCF * (1 + terminalGrowth / 100)) /
      ((discountRate - terminalGrowth) / 100);
    const presentTerminalValue =
      terminalValue / Math.pow(1 + discountRate / 100, projectedData.length);

    return presentValue + presentTerminalValue;
  };

  const firmValue = calculateValuation();

  const revenueCostsOption = useMemo<EChartsOption>(
    () => ({
      grid: { left: 40, right: 20, top: 40, bottom: 30 },
      tooltip: { trigger: "axis", ...tooltipStyle },
      legend: { data: ["درآمد کل", "هزینه‌ها", "سود خالص"] },
      xAxis: {
        type: "category",
        data: projectedData.map((d) => d.year),
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { color: "#64748b" },
      },
      yAxis: {
        type: "value",
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { color: "#64748b" },
        splitLine: { lineStyle: { color: "#f1f5f9", type: "dashed" } },
      },
      series: [
        {
          name: "درآمد کل",
          type: "bar",
          data: projectedData.map((d) => d.revenue),
          barWidth: 40,
          itemStyle: { color: "#3b82f6", borderRadius: [4, 4, 0, 0] },
        },
        {
          name: "هزینه‌ها",
          type: "bar",
          data: projectedData.map((d) => d.costs),
          barWidth: 40,
          itemStyle: { color: "#94a3b8", borderRadius: [4, 4, 0, 0] },
        },
        {
          name: "سود خالص",
          type: "line",
          smooth: true,
          data: projectedData.map((d) => d.netIncome),
          lineStyle: { color: "#10b981", width: 3 },
          itemStyle: { color: "#10b981" },
          symbolSize: 8,
        },
      ],
    }),
    [],
  );

  const cashFlowOption = useMemo<EChartsOption>(
    () => ({
      grid: { left: 40, right: 20, top: 30, bottom: 30 },
      tooltip: { trigger: "axis", ...tooltipStyle },
      xAxis: {
        type: "category",
        data: projectedData.map((d) => d.year),
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { color: "#64748b" },
      },
      yAxis: {
        type: "value",
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { color: "#64748b" },
        splitLine: { lineStyle: { color: "#f1f5f9", type: "dashed" } },
      },
      series: [
        {
          name: "جریان نقد آزاد (FCFF)",
          type: "line",
          smooth: true,
          symbol: "none",
          data: projectedData.map((d) => d.cashFlow),
          lineStyle: { color: "#10b981", width: 3 },
          areaStyle: {
            color: {
              type: "linear",
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [
                { offset: 0.05, color: "rgba(16, 185, 129, 0.3)" },
                { offset: 0.95, color: "rgba(16, 185, 129, 0)" },
              ],
            },
          },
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
            تهیه Master Budget استراتژیک
          </h2>
          <p className="text-slate-500">
            برنامه‌ریزی ۵ ساله، پیش‌بینی صورت‌های مالی و ارزش‌گذاری شرکت
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Controls */}
        <div className="lg:col-span-3 space-y-6">
          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-6">
            <h3 className="text-lg font-bold text-slate-800 border-b border-slate-100 pb-4">
              مفروضات ۵ ساله
            </h3>

            <div className="space-y-2">
              <div className="flex justify-between text-sm font-bold text-slate-700">
                <label>نرخ رشد سالانه فروش</label>
                <span className="text-blue-600">{growthRate}٪</span>
              </div>
              <input
                type="range"
                min={5}
                max={50}
                value={growthRate}
                onChange={(e) => setGrowthRate(Number(e.target.value))}
                className="w-full h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-blue-600"
              />
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-sm font-bold text-slate-700">
                <label>نرخ تنزیل (WACC)</label>
                <span className="text-blue-600">{discountRate}٪</span>
              </div>
              <input
                type="range"
                min={10}
                max={50}
                value={discountRate}
                onChange={(e) => setDiscountRate(Number(e.target.value))}
                className="w-full h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-blue-600"
              />
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-sm font-bold text-slate-700">
                <label>رشد دائم (Terminal)</label>
                <span className="text-blue-600">{terminalGrowth}٪</span>
              </div>
              <input
                type="range"
                min={0}
                max={15}
                value={terminalGrowth}
                onChange={(e) => setTerminalGrowth(Number(e.target.value))}
                className="w-full h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-blue-600"
              />
            </div>

            <div className="pt-4 border-t border-slate-100">
              <button className="w-full bg-slate-900 text-white py-3 rounded-xl font-bold text-sm hover:bg-slate-800 transition-colors shadow-lg">
                اجرای مجدد مدل‌سازی
              </button>
            </div>
          </div>

          <div className="bg-gradient-to-br from-indigo-900 to-slate-900 p-6 rounded-3xl text-white shadow-xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/20 rounded-full blur-2xl"></div>
            <p className="text-blue-200 text-xs font-bold uppercase tracking-widest mb-2 relative z-10">
              ارزش برآوردی شرکت (DCF)
            </p>
            <h4 className="text-3xl font-black mb-1 relative z-10">
              {new Intl.NumberFormat("fa-IR").format(Math.round(firmValue))}
            </h4>
            <p className="text-slate-400 text-sm relative z-10 mb-6">
              میلیارد تومان
            </p>

            <div className="bg-white/10 p-3 rounded-xl border border-white/10 relative z-10">
              <p className="text-xs text-blue-100 leading-relaxed">
                ارزش‌گذاری مبتنی بر جریان‌های نقدی آزاد (FCFF) ۵ ساله و ارزش
                پایانی با نرخ تنزیل {discountRate}٪ انجام شده است.
              </p>
            </div>
          </div>
        </div>

        {/* Charts Area */}
        <div className="lg:col-span-9 space-y-6">
          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
            <div className="mb-6">
              <h3 className="text-lg font-bold text-slate-800">
                پیش‌بینی ۵ ساله درآمد و هزینه‌ها
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                تخمین روند سودآوری شرکت (ارقام به میلیارد تومان)
              </p>
            </div>
            <EChart option={revenueCostsOption} height={320} />
          </div>

          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
            <div className="mb-6">
              <h3 className="text-lg font-bold text-slate-800">
                جریان‌های نقدی آزاد (Free Cash Flow)
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                پایه محاسبات ارزش‌گذاری استراتژیک
              </p>
            </div>
            <EChart option={cashFlowOption} height={256} />
          </div>
        </div>
      </div>
    </div>
  );
};

export default MasterBudget;
