import React, { useEffect, useMemo, useState } from "react";
import { TrendingUp } from "lucide-react";
import { marketDashboardApi } from "../lib/api/market-dashboard.api";
import {
  SalesProfitabilityKpis,
  SalesProfitabilityTrendPoint,
} from "../lib/api/market-dashboard.types";
import { firmsApi } from "../lib/api/firms.api";
import { Firm } from "../lib/api/firms.types";
import { fiscalYearsApi } from "../lib/api/fiscal-years.api";
import { FiscalYear } from "../lib/api/fiscal-years.types";
import { industriesApi } from "../lib/api/industries.api";
import { Industry } from "../lib/api/industries.types";
import { ApiError } from "../lib/api/types";
import { toPersianDigits } from "../types";
import { MultiSearchableSelect } from "./MultiSearchableSelect";
import { GroupedBarChart } from "./charts/GroupedBarChart";
import { GaugeChart } from "./charts/GaugeChart";

const emptyKpis = (): SalesProfitabilityKpis => ({
  sale: null,
  opProfit: null,
  netIncome: null,
  opMargin: null,
  netMargin: null,
});

const TREND_SERIES = [
  { key: "sale", label: "فروش", color: "#38bdf8" },
  { key: "opProfit", label: "سود عملیاتی", color: "#1e3a8a" },
  { key: "netIncome", label: "سود خالص", color: "#ea580c" },
];

const AdminSalesProfitability: React.FC = () => {
  const [years, setYears] = useState<FiscalYear[]>([]);
  const [industries, setIndustries] = useState<Industry[]>([]);
  const [firms, setFirms] = useState<Firm[]>([]);

  const [fiscalYearIds, setFiscalYearIds] = useState<string[]>([]);
  const [industryIds, setIndustryIds] = useState<string[]>([]);
  const [firmIds, setFirmIds] = useState<string[]>([]);

  const [kpis, setKpis] = useState<SalesProfitabilityKpis>(emptyKpis);
  const [trend, setTrend] = useState<SalesProfitabilityTrendPoint[]>([]);
  const [firmCount, setFirmCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [bootLoading, setBootLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const [yearRes, indRes] = await Promise.all([
          fiscalYearsApi.list({
            limit: 100,
            sortBy: "shamsiYear",
            sortOrder: "asc",
          }),
          industriesApi.list({ limit: 100, sortBy: "name", sortOrder: "asc" }),
        ]);
        setYears(yearRes.items);
        setIndustries(indRes.items);
        // Default latest year for gauges (chart still shows full history)
        if (yearRes.items.length) {
          const latest = [...yearRes.items].sort(
            (a, b) => b.shamsiYear - a.shamsiYear,
          )[0];
          setFiscalYearIds([latest.id]);
        }
      } catch (e) {
        setError(
          e instanceof ApiError ? e.message : "خطا در بارگذاری فیلترها",
        );
      } finally {
        setBootLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    void (async () => {
      try {
        if (industryIds.length === 0) {
          const res = await firmsApi.list({
            limit: 200,
            sortBy: "name",
            sortOrder: "asc",
          });
          setFirms(res.items);
          setFirmIds((prev) =>
            prev.filter((id) => res.items.some((f) => f.id === id)),
          );
          return;
        }
        const lists = await Promise.all(
          industryIds.map((industryId) =>
            firmsApi.list({
              limit: 200,
              sortBy: "name",
              sortOrder: "asc",
              industryId,
            }),
          ),
        );
        const map = new Map<string, Firm>();
        for (const res of lists) {
          for (const f of res.items) map.set(f.id, f);
        }
        const merged = [...map.values()].sort((a, b) =>
          a.name.localeCompare(b.name, "fa"),
        );
        setFirms(merged);
        setFirmIds((prev) => prev.filter((id) => map.has(id)));
      } catch {
        setFirms([]);
      }
    })();
  }, [industryIds]);

  useEffect(() => {
    if (fiscalYearIds.length === 0) {
      setKpis(emptyKpis());
      setTrend([]);
      setFirmCount(0);
      return;
    }
    let cancelled = false;
    void (async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await marketDashboardApi.salesProfitability({
          fiscalYearIds,
          ...(industryIds.length ? { industryIds } : {}),
          ...(firmIds.length ? { firmIds } : {}),
        });
        if (!cancelled) {
          setKpis(data.kpis);
          setTrend(data.trend);
          setFirmCount(data.firmCount);
        }
      } catch (e) {
        if (!cancelled) {
          setKpis(emptyKpis());
          setTrend([]);
          setFirmCount(0);
          setError(
            e instanceof ApiError ? e.message : "خطا در محاسبه شاخص‌ها",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [fiscalYearIds, industryIds, firmIds]);

  const yearOptions = useMemo(
    () =>
      years.map((y) => ({
        value: y.id,
        label: toPersianDigits(String(y.shamsiYear)),
      })),
    [years],
  );

  const industryOptions = useMemo(
    () => industries.map((i) => ({ value: i.id, label: i.name })),
    [industries],
  );

  const firmOptions = useMemo(
    () =>
      firms.map((f) => ({
        value: f.id,
        label: `${f.symbol} — ${f.name}`,
      })),
    [firms],
  );

  const chartData = useMemo(
    () =>
      trend.map((t) => ({
        year: t.shamsiYear,
        sale: t.sale,
        opProfit: t.opProfit,
        netIncome: t.netIncome,
      })),
    [trend],
  );

  const scopeHint = useMemo(() => {
    const parts: string[] = [];
    parts.push(
      fiscalYearIds.length
        ? `${toPersianDigits(String(fiscalYearIds.length))} سال`
        : "بدون سال",
    );
    if (industryIds.length) {
      parts.push(`${toPersianDigits(String(industryIds.length))} صنعت`);
    }
    if (firmIds.length) {
      parts.push(`${toPersianDigits(String(firmIds.length))} شرکت`);
    } else {
      parts.push(`تجمیع ${toPersianDigits(String(firmCount))} شرکت`);
    }
    return parts.join(" · ");
  }, [fiscalYearIds.length, industryIds.length, firmIds.length, firmCount]);

  if (bootLoading) {
    return (
      <div className="flex items-center justify-center py-24 text-stone-400 text-sm">
        در حال بارگذاری…
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 w-10 h-10 rounded-xl bg-gradient-to-br from-sky-500 to-blue-700 text-white flex items-center justify-center shadow-lg shadow-sky-500/20">
            <TrendingUp size={18} />
          </div>
          <div>
            <h2 className="text-base font-black text-stone-800">
              سودآوری و فروش
            </h2>
            <p className="text-xs text-stone-500 mt-1 leading-relaxed">
              روند سالانه فروش و سود، به‌همراه حاشیه سود عملیاتی و خالص
            </p>
          </div>
        </div>
        <p className="text-[11px] text-stone-400 bg-stone-100/80 px-3 py-1.5 rounded-full">
          {scopeHint}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 rounded-2xl border border-stone-200 bg-white/90 shadow-sm items-start">
        <div>
          <label className="block text-[11px] font-medium text-stone-500 mb-1.5">
            سال
          </label>
          <MultiSearchableSelect
            values={fiscalYearIds}
            onChange={setFiscalYearIds}
            options={yearOptions}
            placeholder="انتخاب سال"
          />
        </div>
        <div>
          <label className="block text-[11px] font-medium text-stone-500 mb-1.5">
            صنعت
          </label>
          <MultiSearchableSelect
            values={industryIds}
            onChange={setIndustryIds}
            options={industryOptions}
            placeholder="همه صنایع"
          />
        </div>
        <div>
          <label className="block text-[11px] font-medium text-stone-500 mb-1.5">
            شرکت
          </label>
          <MultiSearchableSelect
            values={firmIds}
            onChange={setFirmIds}
            options={firmOptions}
            placeholder="همه شرکت‌ها"
          />
        </div>
      </div>

      {fiscalYearIds.length === 0 ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 text-amber-800 text-sm px-4 py-3">
          حداقل یک سال را انتخاب کنید.
        </div>
      ) : null}

      {error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 text-rose-700 text-sm px-4 py-3">
          {error}
        </div>
      ) : null}

      <div
        className={`space-y-6 transition-opacity ${loading ? "opacity-50" : "opacity-100"}`}
      >
        <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between mb-1">
            <h3 className="text-sm font-bold text-stone-700">
              روند سالانه فروش
            </h3>
          </div>
          <p className="text-[11px] text-stone-400 mb-4">
            نمودار همه سال‌ها را برای صنعت/شرکت انتخاب‌شده نشان می‌دهد؛ فیلتر سال فقط روی گیج‌ها اثر دارد.
          </p>
          {chartData.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-sm text-stone-400">
              داده‌ای برای نمودار نیست
            </div>
          ) : (
            <GroupedBarChart
              data={chartData}
              categoryKey="year"
              series={TREND_SERIES}
              height={300}
              valueFormatter={(n) =>
                new Intl.NumberFormat("en-US", {
                  notation: "compact",
                  maximumFractionDigits: 2,
                }).format(n)
              }
            />
          )}
        </section>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
            <h3 className="text-sm font-bold text-stone-700 text-center mb-2">
              حاشیه سود عملیاتی
            </h3>
            <GaugeChart value={kpis.opMargin} color="#38bdf8" />
          </section>
          <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
            <h3 className="text-sm font-bold text-stone-700 text-center mb-2">
              حاشیه سود خالص
            </h3>
            <GaugeChart value={kpis.netMargin} color="#38bdf8" />
          </section>
        </div>
      </div>
    </div>
  );
};

export default AdminSalesProfitability;
