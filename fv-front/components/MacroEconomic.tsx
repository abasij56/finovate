import React from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  Legend,
} from "recharts";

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

const MacroEconomic: React.FC = () => {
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
          <div className="h-72 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={macroData}
                margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
              >
                <defs>
                  <linearGradient
                    id="colorLiquidity"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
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
                  tick={{ fontSize: 12, fill: "#64748b" }}
                />
                <YAxis
                  yAxisId="left"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: "#64748b" }}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: "#64748b" }}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: "16px",
                    border: "none",
                    boxShadow: "0 10px 15px -3px rgb(0 0 0 / 0.1)",
                  }}
                  labelStyle={{
                    fontWeight: "bold",
                    color: "#1e293b",
                    marginBottom: "8px",
                  }}
                />
                <Legend />
                <Area
                  yAxisId="left"
                  type="monotone"
                  dataKey="liquidity"
                  name="نقدینگی (همت)"
                  stroke="#3b82f6"
                  strokeWidth={3}
                  fillOpacity={1}
                  fill="url(#colorLiquidity)"
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="inflation"
                  name="تورم (%)"
                  stroke="#ef4444"
                  strokeWidth={3}
                  dot={{ r: 4, strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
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
          <div className="h-72 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={macroData}
                margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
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
                  tick={{ fontSize: 12, fill: "#64748b" }}
                />
                <YAxis
                  yAxisId="left"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: "#64748b" }}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: "#64748b" }}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: "16px",
                    border: "none",
                    boxShadow: "0 10px 15px -3px rgb(0 0 0 / 0.1)",
                  }}
                />
                <Legend />
                <Line
                  yAxisId="left"
                  type="monotone"
                  dataKey="usd"
                  name="دلار (تومان)"
                  stroke="#10b981"
                  strokeWidth={3}
                  dot={false}
                  activeDot={{ r: 6 }}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="gold"
                  name="طلا (هزار تومان)"
                  stroke="#f59e0b"
                  strokeWidth={3}
                  dot={false}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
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
          <div className="h-72 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={boursData}
                margin={{ top: 10, right: 10, left: 10, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="colorBourse" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#f1f5f9"
                />
                <XAxis
                  dataKey="month"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: "#64748b" }}
                />
                <YAxis
                  domain={["dataMin - 100000", "dataMax + 100000"]}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: "#64748b" }}
                  tickFormatter={(val) => (val / 1000000).toFixed(1) + "M"}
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
                  dataKey="index"
                  name="شاخص کل"
                  stroke="#8b5cf6"
                  strokeWidth={3}
                  fillOpacity={1}
                  fill="url(#colorBourse)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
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
          <div className="h-72 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={demographicData}
                layout="vertical"
                margin={{ top: 10, right: 30, left: 40, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  horizontal={false}
                  stroke="#f1f5f9"
                />
                <XAxis
                  type="number"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: "#64748b" }}
                />
                <YAxis
                  dataKey="label"
                  type="category"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: "#334155", fontWeight: 500 }}
                />
                <Tooltip
                  cursor={{ fill: "#f8fafc" }}
                  contentStyle={{
                    borderRadius: "16px",
                    border: "none",
                    boxShadow: "0 10px 15px -3px rgb(0 0 0 / 0.1)",
                  }}
                />
                <Bar
                  dataKey="percentage"
                  name="درصد از کل"
                  fill="#3b82f6"
                  radius={[0, 8, 8, 0]}
                  barSize={32}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MacroEconomic;
