import React, { useCallback, useState } from "react";
import { DataEntryTab, toPersianDigits } from "../types";
import PnlEntries from "./PnlEntries";
import BsEntries from "./BsEntries";
import { useAuth } from "../context/AuthContext";
import { Plus } from "lucide-react";

interface FinancialData {
  revenue: number;
  cogs: number;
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

const TAB_LABELS: Record<DataEntryTab, string> = {
  pnl: "سود و زیان (P&L)",
  bs: "ترازنامه (Balance Sheet)",
  assumptions: "مفروضات و رشد",
  industry: "بنچ‌مارک صنعت",
};

interface DataEntryProps {
  activeTab: DataEntryTab;
}

const DataEntry: React.FC<DataEntryProps> = ({ activeTab }) => {
  const { user } = useAuth();
  const [addHandler, setAddHandler] = useState<(() => void) | null>(null);
  const [data, setData] = useState<FinancialData>({
    revenue: 4520000,
    cogs: 2850000,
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

  const registerAddHandler = useCallback((handler: (() => void) | null) => {
    setAddHandler(() => handler);
  }, []);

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

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      <header className="flex justify-between items-center gap-4">
        <div>
          <h2 className="text-3xl font-black text-slate-800 tracking-tight">
            ورود اطلاعات — {TAB_LABELS[activeTab]}
          </h2>
          <p className="text-slate-500 mt-1 font-medium">
            {user?.activeIndustryName
              ? `اطلاعات مربوط به صنعت ${user.activeIndustryName} است`
              : "صنعت فعال انتخاب نشده است"}
          </p>
        </div>
        {(activeTab === "pnl" || activeTab === "bs") && addHandler ? (
          <button
            type="button"
            onClick={addHandler}
            className="bg-blue-600 text-white px-5 py-2.5 rounded-xl font-bold text-sm shadow-lg shadow-blue-100 flex items-center gap-2 hover:bg-blue-700 transition-all shrink-0"
          >
            <Plus size={16} />
            افزودن
          </button>
        ) : activeTab === "industry" && !showAddForm ? (
          <button
            type="button"
            onClick={() => setShowAddForm(true)}
            className="bg-blue-600 text-white px-5 py-2.5 rounded-xl font-bold text-sm shadow-lg shadow-blue-100 flex items-center gap-2 hover:bg-blue-700 transition-all shrink-0"
          >
            <Plus size={16} />
            افزودن
          </button>
        ) : null}
      </header>

      <div className="bg-white rounded-[2.5rem] shadow-sm border border-slate-100 p-10 min-h-[600px]">
          {activeTab === "pnl" && (
            <PnlEntries onRegisterAdd={registerAddHandler} />
          )}

          {activeTab === "bs" && (
            <BsEntries onRegisterAdd={registerAddHandler} />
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
            <div className="space-y-6 animate-in fade-in slide-in-from-left-4">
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
                      type="button"
                      onClick={() => setShowAddForm(false)}
                      className="px-5 py-2 text-sm font-bold text-slate-500"
                    >
                      انصراف
                    </button>
                    <button
                      type="button"
                      onClick={handleAddBenchmark}
                      className="bg-blue-600 text-white px-8 py-2 rounded-xl text-sm font-bold"
                    >
                      ثبت شاخص
                    </button>
                  </div>
                </div>
              )}

              {benchmarks.length === 0 && !showAddForm ? (
                <div className="py-20 text-center bg-slate-50 rounded-3xl border-2 border-dashed border-slate-100">
                  <p className="text-slate-400 font-bold mb-4">
                    هیچ داده‌ای برای مقایسه با صنعت ثبت نشده است.
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowAddForm(true)}
                    className="text-blue-600 font-bold text-sm hover:underline"
                  >
                    اولین شاخص را اضافه کنید
                  </button>
                </div>
              ) : benchmarks.length > 0 ? (
                <div className="overflow-x-auto rounded-2xl border border-slate-100">
                  <table className="w-full text-right min-w-[640px]">
                    <thead>
                      <tr className="bg-slate-50 text-slate-500 text-xs font-black uppercase tracking-wider border-b border-slate-100">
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
                                type="button"
                                onClick={() => setEditingId(item.id)}
                                className="w-8 h-8 flex items-center justify-center rounded-lg bg-slate-100 text-slate-500 hover:bg-blue-600 hover:text-white transition-all"
                              >
                                ✏️
                              </button>
                              <button
                                type="button"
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
              ) : null}
            </div>
          )}
      </div>
    </div>
  );
};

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
