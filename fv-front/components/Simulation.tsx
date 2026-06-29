import React, { useState, useEffect } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import { toPersianDigits } from "../types";
import { aiApi } from "../lib/api/ai.api";

interface Scenario {
  id: string;
  name: string;
  roic: number;
  debtRatio: number;
  interestRate: number;
  taxRate: number;
  roe: number;
  color: string;
}

const Simulation: React.FC = () => {
  const [roic, setRoic] = useState(15);
  const [debtRatio, setDebtRatio] = useState(0.5);
  const [interestRate, setInterestRate] = useState(18);
  const [taxRate, setTaxRate] = useState(25);
  const [roe, setRoe] = useState(0);

  const [scenarios, setScenarios] = useState<Scenario[]>([
    {
      id: "base",
      name: "سناریوی پایه",
      roic: 15,
      debtRatio: 0.5,
      interestRate: 18,
      taxRate: 25,
      roe: 18.2,
      color: "#6366f1",
    },
    {
      id: "opt",
      name: "سناریوی خوش‌بینانه",
      roic: 22,
      debtRatio: 0.8,
      interestRate: 15,
      taxRate: 20,
      roe: 30.0,
      color: "#10b981",
    },
    {
      id: "pess",
      name: "سناریوی بدبینانه",
      roic: 8,
      debtRatio: 1.2,
      interestRate: 22,
      taxRate: 25,
      roe: -2.2,
      color: "#f43f5e",
    },
  ]);

  const [aiInsight, setAiInsight] = useState<string | null>(null);
  const [loadingAi, setLoadingAi] = useState(false);

  // ROE = ROIC + (D/E) * (ROIC - rd * (1 - t))
  useEffect(() => {
    const rd_after_tax = (interestRate / 100) * (1 - taxRate / 100);
    const calculatedRoe = roic + debtRatio * (roic - rd_after_tax * 100);
    setRoe(calculatedRoe);
  }, [roic, debtRatio, interestRate, taxRate]);

  const addCurrentAsScenario = () => {
    const name = prompt("نام سناریو را وارد کنید:", "سناریوی جدید");
    if (!name) return;
    const newScenario: Scenario = {
      id: Date.now().toString(),
      name,
      roic,
      debtRatio,
      interestRate,
      taxRate,
      roe,
      color: "#3b82f6",
    };
    setScenarios([...scenarios, newScenario]);
  };

  const removeScenario = (id: string) => {
    if (scenarios.length <= 1) return;
    setScenarios(scenarios.filter((s) => s.id !== id));
  };

  const analyzeScenariosWithAI = async () => {
    setLoadingAi(true);
    try {
      const result = await aiApi.chat({
        prompt: `به عنوان CFO، این ۳ سناریوی شبیه‌سازی شده مالی را تحلیل کن:
        ${JSON.stringify(scenarios.map((s) => ({ نام: s.name, بازده_سرمایه: s.roic, بازده_حقوق_صاحبان: s.roe })))}
        تحلیلی بسیار کوتاه و لوکس ارائه بده که بگوید در کدام سناریو اهرم مالی خطرناک می‌شود و چه توصیه‌ای برای مدیریت ساختار سرمایه داری. پاسخ فارسی باشد.`,
      });
      setAiInsight(result.content);
    } catch {
      setAiInsight("امکان تحلیل هوشمند در این لحظه میسر نیست.");
    } finally {
      setLoadingAi(false);
    }
  };

  return (
    <div className="space-y-10 animate-in slide-in-from-right duration-500">
      <header className="flex justify-between items-end">
        <div>
          <h2 className="text-3xl font-black text-slate-800 tracking-tight">
            شبیه‌سازی و مهندسی مالی (Scenario Engine)
          </h2>
          <p className="text-slate-500 mt-1 font-medium">
            مدل‌سازی پویای بازده بر مبنای متغیرهای استراتژیک و محیطی
          </p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={analyzeScenariosWithAI}
            disabled={loadingAi}
            className="px-6 py-2.5 bg-slate-900 text-white rounded-2xl font-bold text-sm hover:bg-black transition-all shadow-xl flex items-center gap-2"
          >
            {loadingAi ? "در حال تحلیل..." : "✨ تحلیل هوشمند سناریوها"}
          </button>
          <button
            onClick={addCurrentAsScenario}
            className="px-6 py-2.5 bg-blue-600 text-white rounded-2xl font-bold text-sm shadow-xl shadow-blue-100 hover:bg-blue-700 transition-all"
          >
            ذخیره سناریوی فعلی
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Input Controls */}
        <div className="lg:col-span-4 bg-white p-8 rounded-[2.5rem] shadow-sm border border-slate-100 space-y-8">
          <SectionTitle title="پارامترهای عملیاتی" />
          <SliderControl
            label="نرخ بازده سرمایه (ROIC)"
            value={roic}
            onChange={setRoic}
            min={0}
            max={40}
            unit="٪"
          />

          <div className="h-px bg-slate-50 my-2"></div>

          <SectionTitle title="ساختار سرمایه و هزینه" />
          <SliderControl
            label="نسبت بدهی (D/E)"
            value={debtRatio}
            onChange={setDebtRatio}
            min={0}
            max={3}
            step={0.05}
            unit=""
          />
          <SliderControl
            label="نرخ بهره بانکی (rd)"
            value={interestRate}
            onChange={setInterestRate}
            min={5}
            max={35}
            unit="٪"
          />
          <SliderControl
            label="نرخ مالیات (t)"
            value={taxRate}
            onChange={setTaxRate}
            min={0}
            max={40}
            unit="٪"
          />

          <div className="p-5 bg-blue-50/50 rounded-2xl border border-blue-100 text-[11px] text-blue-700 leading-relaxed font-medium">
            <strong>تحلیل اهرم:</strong> در حال حاضر نرخ سود بانکی پس از مالیات
            برابر با{" "}
            <span className="font-black">
              {(interestRate * (1 - taxRate / 100)).toFixed(1)}٪
            </span>{" "}
            است. اگر ROIC از این مقدار بیشتر باشد، اهرم مالی باعث تقویت ROE
            می‌شود.
          </div>
        </div>

        {/* Central Visualization: Current Result & AI */}
        <div className="lg:col-span-8 space-y-8 flex flex-col">
          <div className="bg-slate-900 text-white p-12 rounded-[2.5rem] shadow-2xl relative overflow-hidden flex flex-col justify-center items-center min-h-[350px]">
            <div className="absolute top-0 right-0 p-10 opacity-5 select-none pointer-events-none">
              <div className="text-[12rem] font-black leading-none">ROE</div>
            </div>

            <p className="text-slate-400 font-bold uppercase tracking-widest mb-4">
              پیش‌بینی بازده حقوق صاحبان سهام
            </p>
            <h4 className="text-9xl font-black text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-indigo-400 to-emerald-400 mb-8 tracking-tighter">
              {toPersianDigits(roe.toFixed(1))}٪
            </h4>

            <div className="flex gap-4 relative z-10">
              <div
                className={`px-6 py-2 rounded-full text-xs font-black border transition-colors ${roe > roic ? "bg-emerald-500/10 border-emerald-500/50 text-emerald-400" : "bg-rose-500/10 border-rose-500/50 text-rose-400"}`}
              >
                {roe > roic
                  ? "اهرم مالی مثبت (ارزش‌افزا)"
                  : "اهرم مالی منفی (ارزش‌کاه)"}
              </div>
            </div>

            {aiInsight && (
              <div className="mt-8 p-6 bg-white/5 backdrop-blur-md rounded-2xl border border-white/10 w-full animate-in fade-in slide-in-from-bottom-4">
                <p className="text-xs font-black text-blue-400 mb-2 uppercase tracking-widest flex items-center gap-2">
                  <span>🤖</span> تحلیل استراتژیک سناریوها
                </p>
                <div className="text-sm text-slate-300 leading-relaxed whitespace-pre-wrap font-medium">
                  {aiInsight}
                </div>
              </div>
            )}
          </div>

          {/* Comparison Chart Area */}
          <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-slate-100 flex-1">
            <div className="flex justify-between items-center mb-8">
              <h3 className="text-xl font-black text-slate-800">
                مقایسه سناریوها (ROE Comparison)
              </h3>
              <div className="flex gap-2">
                {scenarios.map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center gap-1.5 px-3 py-1 bg-slate-50 rounded-lg border border-slate-100"
                  >
                    <div
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: s.color }}
                    ></div>
                    <span className="text-[10px] font-bold text-slate-500">
                      {s.name}
                    </span>
                    <button
                      onClick={() => removeScenario(s.id)}
                      className="text-slate-300 hover:text-rose-500 ml-1 text-[10px]"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={scenarios}
                  margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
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
                    tick={{ fill: "#94a3b8", fontSize: 12, fontWeight: 700 }}
                    dy={10}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "#94a3b8", fontSize: 12, fontWeight: 700 }}
                  />
                  <Tooltip
                    cursor={{ fill: "#f8fafc" }}
                    contentStyle={{
                      borderRadius: "16px",
                      border: "none",
                      boxShadow: "0 10px 25px -5px rgb(0 0 0 / 0.1)",
                      padding: "12px",
                    }}
                  />
                  <Bar dataKey="roe" radius={[8, 8, 0, 0]} barSize={40}>
                    {scenarios.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const SectionTitle = ({ title }: { title: string }) => (
  <h3 className="text-xs font-black text-slate-400 uppercase tracking-[0.2em] mb-4">
    {title}
  </h3>
);

const SliderControl = ({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  unit,
}: any) => (
  <div className="group">
    <div className="flex justify-between mb-3">
      <label className="text-sm font-bold text-slate-700 group-hover:text-blue-600 transition-colors">
        {label}
      </label>
      <span className="text-blue-600 font-black font-mono">
        {toPersianDigits(value)}
        {unit}
      </span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="w-full h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-blue-600 hover:accent-blue-700 transition-all"
    />
  </div>
);

export default Simulation;
