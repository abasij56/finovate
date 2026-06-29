import React, { useState } from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  Legend,
} from "recharts";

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
            <div className="h-80 w-full" dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart
                  data={projectedData}
                  margin={{ top: 20, right: 10, left: -20, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#f1f5f9"
                  />
                  <XAxis
                    dataKey="year"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "#64748b" }}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "#64748b" }}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: "16px",
                      border: "none",
                      boxShadow: "0 10px 15px -3px rgb(0 0 0 / 0.1)",
                    }}
                  />
                  <Legend />
                  <Bar
                    dataKey="revenue"
                    name="درآمد کل"
                    fill="#3b82f6"
                    radius={[4, 4, 0, 0]}
                    barSize={40}
                  />
                  <Bar
                    dataKey="costs"
                    name="هزینه‌ها"
                    fill="#94a3b8"
                    radius={[4, 4, 0, 0]}
                    barSize={40}
                  />
                  <Line
                    type="monotone"
                    dataKey="netIncome"
                    name="سود خالص"
                    stroke="#10b981"
                    strokeWidth={3}
                    dot={{ r: 4 }}
                    activeDot={{ r: 6 }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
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
            <div className="h-64 w-full" dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={projectedData}
                  margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                >
                  <defs>
                    <linearGradient
                      id="colorCashFlow"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#f1f5f9"
                  />
                  <XAxis
                    dataKey="year"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "#64748b" }}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "#64748b" }}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: "16px",
                      border: "none",
                      boxShadow: "0 10px 15px -3px rgb(0 0 0 / 0.1)",
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="cashFlow"
                    name="جریان نقد آزاد (FCFF)"
                    stroke="#10b981"
                    strokeWidth={3}
                    fillOpacity={1}
                    fill="url(#colorCashFlow)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MasterBudget;
