import React, { useState, useEffect } from "react";
import { toPersianDigits } from "../types";

interface FinancialData {
  revenue: number;
  cogs: number;
  sga: number;
  depreciation: number;
  taxRate: number;
  receivables: number;
  inventory: number;
  fixedAssets: number;
  shortTermDebt: number;
  longTermDebt: number;
  equity: number;
  costOfDebt: number;
  expectedGrowth: number;
}

interface BenchmarkItem {
  id: string;
  metric: string;
  firm: number;
  industry: number;
  unit: string;
}

const DataEntry: React.FC = () => {
  const [activeTab, setActiveTab] = useState<
    "pnl" | "bs" | "assumptions" | "industry"
  >("pnl");
  const [data, setData] = useState<FinancialData>({
    revenue: 4520000,
    cogs: 2850000,
    sga: 420000,
    depreciation: 150000,
    taxRate: 25,
    receivables: 1250000,
    inventory: 850000,
    fixedAssets: 5800000,
    shortTermDebt: 650000,
    longTermDebt: 1000000,
    equity: 4400000,
    costOfDebt: 22,
    expectedGrowth: 15,
  });

  // بنچ‌مارک‌های صنعت
  const [benchmarks, setBenchmarks] = useState<BenchmarkItem[]>([
    { id: "1", metric: "حاشیه سود ناخالص", firm: 24, industry: 28, unit: "%" },
    {
      id: "2",
      metric: "گردش موجودی کالا",
      firm: 4.2,
      industry: 5.1,
      unit: "مرتبه",
    },
    {
      id: "3",
      metric: "دوره وصول مطالبات",
      firm: 85,
      industry: 60,
      unit: "روز",
    },
  ]);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newBenchmark, setNewBenchmark] = useState<Omit<BenchmarkItem, "id">>({
    metric: "",
    firm: 0,
    industry: 0,
    unit: "%",
  });

  const handleInputChange = (field: keyof FinancialData, value: string) => {
    const numValue = parseFloat(value.replace(/,/g, "")) || 0;
    setData((prev) => ({ ...prev, [field]: numValue }));
  };

  const handleAddBenchmark = () => {
    if (newBenchmark.metric.trim() === "") return;
    const newItem = { ...newBenchmark, id: Date.now().toString() };
    setBenchmarks([...benchmarks, newItem]);
    setNewBenchmark({ metric: "", firm: 0, industry: 0, unit: "%" });
    setShowAddForm(false);
  };

  const handleDeleteBenchmark = (id: string) => {
    setBenchmarks(benchmarks.filter((b) => b.id !== id));
  };

  const handleUpdateBenchmark = (id: string, updated: BenchmarkItem) => {
    setBenchmarks(benchmarks.map((b) => (b.id === id ? updated : b)));
    setEditingId(null);
  };

  const formatNum = (num: number) => new Intl.NumberFormat("fa-IR").format(num);

  const ebit = data.revenue - data.cogs - data.sga;
  const nopat = ebit * (1 - data.taxRate / 100);
  const investedCapital =
    data.fixedAssets + (data.receivables + data.inventory - data.revenue * 0.1);

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      <header className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-black text-slate-800 tracking-tight">
            مرکز داده‌های مالی (Data Hub)
          </h2>
          <p className="text-slate-500 mt-1 font-medium">
            ورود اطلاعات ساختاریافته برای تحلیل‌های ۳۶۰ درجه
          </p>
        </div>
        <div className="flex gap-3">
          <button className="px-6 py-2.5 bg-white border border-slate-200 text-slate-600 rounded-2xl font-bold text-sm hover:bg-slate-50 transition-all flex items-center gap-2">
            <span>📥</span> فراخوانی از سیستم حسابداری
          </button>
          <button className="px-6 py-2.5 bg-blue-600 text-white rounded-2xl font-bold text-sm shadow-xl shadow-blue-200 hover:bg-blue-700 transition-all">
            بروزرسانی داشبوردها
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-3 space-y-4">
          <div className="bg-white p-3 rounded-3xl shadow-sm border border-slate-100 flex flex-col gap-1">
            <TabButton
              active={activeTab === "pnl"}
              onClick={() => setActiveTab("pnl")}
              icon="📊"
              label="سود و زیان (P&L)"
            />
            <TabButton
              active={activeTab === "bs"}
              onClick={() => setActiveTab("bs")}
              icon="⚖️"
              label="ترازنامه (Balance Sheet)"
            />
            <TabButton
              active={activeTab === "assumptions"}
              onClick={() => setActiveTab("assumptions")}
              icon="🔮"
              label="مفروضات و رشد"
            />
            <TabButton
              active={activeTab === "industry"}
              onClick={() => setActiveTab("industry")}
              icon="🏆"
              label="بنچ‌مارک صنعت"
            />
          </div>

          <div className="bg-slate-900 rounded-3xl p-6 text-white shadow-2xl relative overflow-hidden">
            <p className="text-slate-400 text-[10px] font-bold uppercase mb-4 tracking-widest">
              خلاصه وضعیت محاسباتی
            </p>
            <div className="space-y-4 relative z-10">
              <div className="flex justify-between items-end">
                <span className="text-xs text-slate-400">
                  سود عملیاتی (EBIT)
                </span>
                <span className="font-black text-emerald-400">
                  {formatNum(ebit)}
                </span>
              </div>
              <div className="flex justify-between items-end">
                <span className="text-xs text-slate-400">سرمایه بکار رفته</span>
                <span className="font-black">{formatNum(investedCapital)}</span>
              </div>
              <div className="h-[1px] bg-slate-800 my-2"></div>
              <div className="flex justify-between items-center">
                <span className="text-sm font-bold">ROIC برآوردی</span>
                <span className="text-2xl font-black text-blue-400">
                  {toPersianDigits(
                    ((nopat / investedCapital) * 100).toFixed(1),
                  )}
                  ٪
                </span>
              </div>
            </div>
            <div className="absolute -bottom-10 -right-10 w-32 h-32 bg-blue-600/10 rounded-full blur-3xl"></div>
          </div>
        </div>

        <div className="lg:col-span-9 bg-white rounded-[2.5rem] shadow-sm border border-slate-100 p-10 min-h-[600px]">
          {activeTab === "pnl" && (
            <div className="space-y-8 animate-in fade-in slide-in-from-left-4">
              <SectionHeader
                title="اقلام صورت سود و زیان"
                subtitle="ورود داده‌های عملکردی دوره ۱۲ ماهه اخیر"
              />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-6">
                <InputField
                  label="درآمد عملیاتی (فروش خالص)"
                  value={data.revenue}
                  onChange={(v) => handleInputChange("revenue", v)}
                  unit="میلیون ریال"
                />
                <InputField
                  label="بهای تمام شده کالای فروش رفته"
                  value={data.cogs}
                  onChange={(v) => handleInputChange("cogs", v)}
                  unit="میلیون ریال"
                  color="text-rose-600"
                />
                <InputField
                  label="هزینه‌های عمومی، اداری و فروش"
                  value={data.sga}
                  onChange={(v) => handleInputChange("sga", v)}
                  unit="میلیون ریال"
                />
                <InputField
                  label="هزینه استهلاک دوره"
                  value={data.depreciation}
                  onChange={(v) => handleInputChange("depreciation", v)}
                  unit="میلیون ریال"
                />
                <InputField
                  label="نرخ موثر مالیات"
                  value={data.taxRate}
                  onChange={(v) => handleInputChange("taxRate", v)}
                  unit="٪"
                />
              </div>
            </div>
          )}

          {activeTab === "bs" && (
            <div className="space-y-8 animate-in fade-in slide-in-from-left-4">
              <SectionHeader
                title="اقلام ترازنامه‌ای"
                subtitle="وضعیت دارایی‌ها و بدهی‌ها در مقطع گزارشگری"
              />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-6">
                <InputField
                  label="حساب‌ها و اسناد دریافتنی"
                  value={data.receivables}
                  onChange={(v) => handleInputChange("receivables", v)}
                  unit="میلیون ریال"
                />
                <InputField
                  label="موجودی کالا و مواد"
                  value={data.inventory}
                  onChange={(v) => handleInputChange("inventory", v)}
                  unit="میلیون ریال"
                />
                <InputField
                  label="خالص دارایی‌های ثابت"
                  value={data.fixedAssets}
                  onChange={(v) => handleInputChange("fixedAssets", v)}
                  unit="میلیون ریال"
                />
                <div className="md:col-span-2 h-4"></div>
                <InputField
                  label="تسهیلات میان‌مدت و بلندمدت"
                  value={data.longTermDebt}
                  onChange={(v) => handleInputChange("longTermDebt", v)}
                  unit="میلیون ریال"
                />
                <InputField
                  label="حقوق صاحبان سهام"
                  value={data.equity}
                  onChange={(v) => handleInputChange("equity", v)}
                  unit="میلیون ریال"
                />
                <InputField
                  label="میانگین نرخ سود تسهیلات"
                  value={data.costOfDebt}
                  onChange={(v) => handleInputChange("costOfDebt", v)}
                  unit="٪"
                />
              </div>
            </div>
          )}

          {activeTab === "assumptions" && (
            <div className="space-y-8 animate-in fade-in slide-in-from-left-4">
              <SectionHeader
                title="مفروضات استراتژیک و آتی"
                subtitle="تنظیم پارامترهای پیش‌بینی برای مدل‌سازی AI"
              />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-6">
                <InputField
                  label="نرخ رشد سالانه مورد انتظار"
                  value={data.expectedGrowth}
                  onChange={(v) => handleInputChange("expectedGrowth", v)}
                  unit="٪"
                />
                <div className="p-6 bg-blue-50 rounded-3xl border border-blue-100 md:col-span-2">
                  <h4 className="font-bold text-blue-900 mb-2 flex items-center gap-2">
                    <span>🤖</span> راهنمای هوش مصنوعی
                  </h4>
                  <p className="text-sm text-blue-700 leading-relaxed">
                    این مقدار در بخش «شبیه‌سازی» برای تخمین ارزش آتی شرکت
                    (Terminal Value) و در بخش «تحلیل استراتژیک» برای مقایسه با
                    نرخ تورم و رشد صنعت استفاده می‌شود.
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeTab === "industry" && (
            <div className="space-y-8 animate-in fade-in slide-in-from-left-4">
              <div className="flex justify-between items-center pb-6 border-b border-slate-50">
                <SectionHeader
                  title="بنچ‌مارک صنعت"
                  subtitle="داده‌های مقایسه‌ای برای تحلیل شکاف عملکرد"
                />
                {!showAddForm && (
                  <button
                    onClick={() => setShowAddForm(true)}
                    className="bg-blue-600 text-white px-5 py-2.5 rounded-xl font-bold text-sm shadow-lg shadow-blue-100 flex items-center gap-2 hover:bg-blue-700 transition-all"
                  >
                    <span>➕</span> افزودن شاخص جدید
                  </button>
                )}
              </div>

              {showAddForm && (
                <div className="p-8 bg-slate-50 border border-slate-200 rounded-3xl space-y-6 animate-in zoom-in-95">
                  <h4 className="font-black text-slate-800">تعریف شاخص جدید</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <InputFieldSimple
                      label="عنوان شاخص"
                      value={newBenchmark.metric}
                      onChange={(v) =>
                        setNewBenchmark({ ...newBenchmark, metric: v })
                      }
                      placeholder="مثلاً حاشیه سود"
                    />
                    <InputFieldSimple
                      label="مقدار شرکت"
                      type="number"
                      value={newBenchmark.firm}
                      onChange={(v) =>
                        setNewBenchmark({ ...newBenchmark, firm: Number(v) })
                      }
                    />
                    <InputFieldSimple
                      label="مقدار صنعت"
                      type="number"
                      value={newBenchmark.industry}
                      onChange={(v) =>
                        setNewBenchmark({
                          ...newBenchmark,
                          industry: Number(v),
                        })
                      }
                    />
                    <InputFieldSimple
                      label="واحد اندازه‌گیری"
                      value={newBenchmark.unit}
                      onChange={(v) =>
                        setNewBenchmark({ ...newBenchmark, unit: v })
                      }
                      placeholder="٪ یا روز"
                    />
                  </div>
                  <div className="flex justify-end gap-3">
                    <button
                      onClick={() => setShowAddForm(false)}
                      className="px-5 py-2 text-sm font-bold text-slate-500"
                    >
                      انصراف
                    </button>
                    <button
                      onClick={handleAddBenchmark}
                      className="bg-blue-600 text-white px-8 py-2 rounded-xl text-sm font-bold"
                    >
                      ثبت شاخص
                    </button>
                  </div>
                </div>
              )}

              <div className="overflow-x-auto">
                <table className="w-full text-right">
                  <thead>
                    <tr className="text-slate-400 text-xs font-black uppercase tracking-widest border-b border-slate-100">
                      <th className="py-4 pr-4">عنوان شاخص مقایسه‌ای</th>
                      <th className="py-4 px-4">عملکرد شرکت</th>
                      <th className="py-4 px-4">میانگین صنعت</th>
                      <th className="py-4 px-4">واحد</th>
                      <th className="py-4 pl-4 text-center">عملیات</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {benchmarks.map((item) => (
                      <tr
                        key={item.id}
                        className="group hover:bg-slate-50/50 transition-colors"
                      >
                        <td className="py-5 pr-4">
                          {editingId === item.id ? (
                            <input
                              className="bg-white border border-blue-200 rounded-lg px-3 py-1 text-sm font-bold outline-none focus:ring-2 focus:ring-blue-500 w-full"
                              defaultValue={item.metric}
                              onBlur={(e) =>
                                handleUpdateBenchmark(item.id, {
                                  ...item,
                                  metric: e.target.value,
                                })
                              }
                            />
                          ) : (
                            <span className="text-sm font-bold text-slate-700">
                              {item.metric}
                            </span>
                          )}
                        </td>
                        <td className="py-5 px-4">
                          {editingId === item.id ? (
                            <input
                              type="number"
                              className="bg-white border border-blue-200 rounded-lg px-3 py-1 text-sm font-mono outline-none focus:ring-2 focus:ring-blue-500 w-24"
                              defaultValue={item.firm}
                              onBlur={(e) =>
                                handleUpdateBenchmark(item.id, {
                                  ...item,
                                  firm: Number(e.target.value),
                                })
                              }
                            />
                          ) : (
                            <span className="text-sm font-black text-blue-600 font-mono">
                              {toPersianDigits(item.firm)}
                            </span>
                          )}
                        </td>
                        <td className="py-5 px-4">
                          {editingId === item.id ? (
                            <input
                              type="number"
                              className="bg-white border border-blue-200 rounded-lg px-3 py-1 text-sm font-mono outline-none focus:ring-2 focus:ring-blue-500 w-24"
                              defaultValue={item.industry}
                              onBlur={(e) =>
                                handleUpdateBenchmark(item.id, {
                                  ...item,
                                  industry: Number(e.target.value),
                                })
                              }
                            />
                          ) : (
                            <span className="text-sm font-black text-slate-400 font-mono">
                              {toPersianDigits(item.industry)}
                            </span>
                          )}
                        </td>
                        <td className="py-5 px-4 text-xs font-bold text-slate-400">
                          {item.unit}
                        </td>
                        <td className="py-5 pl-4">
                          <div className="flex justify-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button
                              onClick={() => setEditingId(item.id)}
                              className="w-8 h-8 flex items-center justify-center rounded-lg bg-slate-100 text-slate-500 hover:bg-blue-600 hover:text-white transition-all"
                            >
                              ✏️
                            </button>
                            <button
                              onClick={() => handleDeleteBenchmark(item.id)}
                              className="w-8 h-8 flex items-center justify-center rounded-lg bg-rose-50 text-rose-500 hover:bg-rose-600 hover:text-white transition-all"
                            >
                              🗑️
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {benchmarks.length === 0 && (
                <div className="py-20 text-center bg-slate-50 rounded-3xl border-2 border-dashed border-slate-100">
                  <p className="text-slate-400 font-bold">
                    هیچ داده‌ای برای مقایسه با صنعت ثبت نشده است.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const TabButton = ({ active, onClick, icon, label }: any) => (
  <button
    onClick={onClick}
    className={`flex items-center gap-3 px-5 py-4 rounded-2xl transition-all font-bold text-sm ${
      active
        ? "bg-blue-600 text-white shadow-lg shadow-blue-100"
        : "text-slate-500 hover:bg-slate-50"
    }`}
  >
    <span className="text-lg">{icon}</span>
    {label}
  </button>
);

const SectionHeader = ({ title, subtitle }: any) => (
  <div className="pb-2">
    <h3 className="text-2xl font-black text-slate-800 tracking-tight">
      {title}
    </h3>
    <p className="text-slate-400 text-sm mt-1">{subtitle}</p>
  </div>
);

const InputField = ({
  label,
  value,
  onChange,
  unit,
  color = "text-slate-900",
}: any) => (
  <div className="space-y-2 group">
    <label className="text-xs font-black text-slate-500 mr-1 uppercase tracking-wider group-focus-within:text-blue-600 transition-colors">
      {label}
    </label>
    <div className="relative">
      <input
        type="text"
        value={new Intl.NumberFormat("en-US").format(value)}
        onChange={(e) => onChange(e.target.value)}
        className={`w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-5 py-4 outline-none focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all font-mono font-bold ${color}`}
      />
      <span className="absolute left-5 top-1/2 -translate-y-1/2 text-[10px] font-black text-slate-400 bg-white px-2 py-1 rounded-lg border border-slate-100">
        {unit}
      </span>
    </div>
  </div>
);

const InputFieldSimple = ({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
}: any) => (
  <div className="space-y-1.5">
    <label className="text-[10px] font-black text-slate-400 uppercase pr-1">
      {label}
    </label>
    <input
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-bold outline-none focus:ring-2 focus:ring-blue-500"
    />
  </div>
);

export default DataEntry;
