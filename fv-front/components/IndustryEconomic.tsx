import React, { useState } from "react";
import SearchableSelect from "./SearchableSelect";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  Legend,
  ComposedChart,
} from "recharts";

const industrySalesData = [
  { quarter: "Q1", sales: 4000, production: 4200, profit: 800 },
  { quarter: "Q2", sales: 4500, production: 4600, profit: 950 },
  { quarter: "Q3", sales: 5200, production: 5000, profit: 1200 },
  { quarter: "Q4", sales: 6100, production: 5800, profit: 1500 },
];

const returnData = [
  { name: "دارویی", roe: 35, roa: 15 },
  { name: "پتروشیمی", roe: 42, roa: 22 },
  { name: "فولاد", roe: 38, roa: 18 },
  { name: "سیمان", roe: 25, roa: 10 },
  { name: "خودرو", roe: -5, roa: -2 },
];

const industryOptions = [
  { value: "petrochemical", label: "صنعت پتروشیمی" },
  { value: "metals", label: "صنعت فلزات اساسی" },
  { value: "pharma", label: "صنعت دارویی" },
  { value: "cement", label: "صنعت سیمان" },
];

const IndustryEconomic: React.FC = () => {
  const [activeTab, setActiveTab] = useState("performance");
  const [selectedIndustry, setSelectedIndustry] = useState(
    industryOptions[0].value,
  );

  const tabs = [
    { id: "performance", label: "کارنامه صنعت و فروش" },
    { id: "profitability", label: "سودآوری و ترازنامه" },
    { id: "value", label: "بازده و خلق ارزش" },
    { id: "banking", label: "سیستم بانکی" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-end mb-8">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 mb-2">
            گزارشات اقتصادی صنایع
          </h2>
          <p className="text-slate-500">
            تحلیل عملکرد، فروش، تولید و بازدهی در صنایع مختلف
          </p>
        </div>

        {/* Industry Selector */}
        <SearchableSelect
          value={selectedIndustry}
          onChange={setSelectedIndustry}
          options={industryOptions}
          variant="inline"
          allowEmpty={false}
          placeholder="انتخاب صنعت"
        />
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-slate-200 pb-px mb-6 overflow-x-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-5 py-3 text-sm font-medium transition-all relative whitespace-nowrap ${
              activeTab === tab.id
                ? "text-blue-600"
                : "text-slate-500 hover:text-slate-700 hover:bg-slate-50 rounded-t-xl"
            }`}
          >
            {tab.label}
            {activeTab === tab.id && (
              <div className="absolute bottom-0 left-0 w-full h-0.5 bg-blue-600 rounded-t-md"></div>
            )}
          </button>
        ))}
      </div>

      {/* Content for Performance Tab */}
      {activeTab === "performance" && (
        <div className="space-y-6 animate-fade-in">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
              <div className="flex justify-between items-center mb-2">
                <span className="text-slate-500 text-sm">
                  کل فروش صنعت (TMT)
                </span>
                <span className="text-blue-500 bg-blue-50 px-2 py-1 rounded text-xs">
                  ۱۴۰۲
                </span>
              </div>
              <p className="text-2xl font-bold text-slate-800">
                ۸۵۰ هزار میلیارد
              </p>
              <p className="text-emerald-500 text-xs mt-2 font-medium">
                ↗ ۳۲٪ رشد نسبت به سال قبل
              </p>
            </div>
            <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
              <div className="flex justify-between items-center mb-2">
                <span className="text-slate-500 text-sm">
                  حجم تولید (میلیون تن)
                </span>
                <span className="text-indigo-500 bg-indigo-50 px-2 py-1 rounded text-xs">
                  سالانه
                </span>
              </div>
              <p className="text-2xl font-bold text-slate-800">۴۲.۵</p>
              <p className="text-emerald-500 text-xs mt-2 font-medium">
                ↗ ۵.۲٪ رشد
              </p>
            </div>
            <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
              <div className="flex justify-between items-center mb-2">
                <span className="text-slate-500 text-sm">
                  ضریب بهره‌وری ظرفیت
                </span>
                <span className="text-amber-500 bg-amber-50 px-2 py-1 rounded text-xs">
                  فعلی
                </span>
              </div>
              <p className="text-2xl font-bold text-slate-800">۸۴٪</p>
              <p className="text-amber-500 text-xs mt-2 font-medium">
                بدون تغییر
              </p>
            </div>
          </div>

          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
            <h3 className="text-lg font-bold text-slate-800 mb-6">
              روند فروش و تولید فصلی
            </h3>
            <div className="h-80 w-full" dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart
                  data={industrySalesData}
                  margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#f1f5f9"
                  />
                  <XAxis
                    dataKey="quarter"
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
                    dataKey="production"
                    name="تولید (واحد)"
                    fill="#94a3b8"
                    radius={[4, 4, 0, 0]}
                    barSize={40}
                  />
                  <Line
                    type="monotone"
                    dataKey="sales"
                    name="فروش (میلیارد)"
                    stroke="#3b82f6"
                    strokeWidth={3}
                    dot={{ r: 4 }}
                    activeDot={{ r: 6 }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Content for Profitability Tab */}
      {activeTab === "profitability" && (
        <div className="space-y-6 animate-fade-in">
          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
            <h3 className="text-lg font-bold text-slate-800 mb-6">
              گزارشات سودآوری فصلی
            </h3>
            <div className="h-80 w-full" dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={industrySalesData}
                  margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#f1f5f9"
                  />
                  <XAxis
                    dataKey="quarter"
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
                    dataKey="profit"
                    name="سود خالص (میلیارد)"
                    fill="#10b981"
                    radius={[4, 4, 0, 0]}
                    barSize={60}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Content for Value Tab */}
      {activeTab === "value" && (
        <div className="space-y-6 animate-fade-in">
          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
            <div className="mb-6">
              <h3 className="text-lg font-bold text-slate-800">
                بازده مبتنی بر ارزش روز (ROE & ROA)
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                مقایسه نرخ بازده حقوق صاحبان سهام و دارایی‌ها در صنایع مختلف
              </p>
            </div>
            <div className="h-80 w-full" dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={returnData}
                  margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#f1f5f9"
                  />
                  <XAxis
                    dataKey="name"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "#64748b", fontSize: 12 }}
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
                    dataKey="roe"
                    name="بازده حقوق صاحبان سهام (ROE %)"
                    fill="#3b82f6"
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    dataKey="roa"
                    name="بازده دارایی‌ها (ROA %)"
                    fill="#6366f1"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Content for Banking Tab */}
      {activeTab === "banking" && (
        <div className="space-y-6 animate-fade-in">
          <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm text-center">
            <div className="text-6xl mb-4">🏦</div>
            <h3 className="text-xl font-bold text-slate-800 mb-2">
              گزارشات سیستم بانکی و تسهیلات
            </h3>
            <p className="text-slate-500 max-w-md mx-auto">
              اطلاعات مربوط به حجم تسهیلات دریافتی صنعت، نرخ موثر بهره و
              نسبت‌های پوشش بهره در این بخش قرار می‌گیرد.
            </p>
            <button className="mt-6 bg-blue-50 text-blue-600 px-6 py-2 rounded-xl text-sm font-bold hover:bg-blue-100 transition-colors">
              دریافت گزارش تفصیلی از بانک مرکزی
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default IndustryEconomic;
