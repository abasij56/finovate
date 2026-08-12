import React, { useEffect, useMemo, useState } from "react";
import { Gauge } from "lucide-react";
import { marketDashboardApi } from "../lib/api/market-dashboard.api";
import { OpsProductivityKpis } from "../lib/api/market-dashboard.types";
import { firmsApi } from "../lib/api/firms.api";
import { Firm } from "../lib/api/firms.types";
import { fiscalYearsApi } from "../lib/api/fiscal-years.api";
import { FiscalYear } from "../lib/api/fiscal-years.types";
import { industriesApi } from "../lib/api/industries.api";
import { Industry } from "../lib/api/industries.types";
import { ApiError } from "../lib/api/types";
import { toPersianDigits } from "../types";
import { MultiSearchableSelect } from "./MultiSearchableSelect";
import { GaugeChart } from "./charts/GaugeChart";

const emptyKpis = (): OpsProductivityKpis => ({
  dio: null,
  dso: null,
  dpo: null,
  ccc: null,
  investedCapitalMarket: null,
  sale: null,
  opProfit: null,
  opMargin: null,
  mvInvestedCapitalTurnover: null,
  expectedEquityReturn: null,
  roic: null,
});

function formatNumber(n: number | null, digits = 2): string {
  if (n == null || Number.isNaN(n)) return "—";
  return toPersianDigits(
    new Intl.NumberFormat("en-US", {
      maximumFractionDigits: digits,
      minimumFractionDigits: 0,
    }).format(n),
  );
}

function formatPct(n: number | null): string {
  if (n == null || Number.isNaN(n)) return "—";
  return `${toPersianDigits((n * 100).toFixed(2))}٪`;
}

function formatRatio(n: number | null): string {
  if (n == null || Number.isNaN(n)) return "—";
  return toPersianDigits(n.toFixed(2));
}

const SectionTitle: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => (
  <h3 className="text-xs font-bold text-stone-500 mb-3 px-1">{children}</h3>
);

const KpiCard: React.FC<{
  label: string;
  value: string;
  sub?: string;
  tone?: "default" | "accent";
}> = ({ label, value, sub, tone = "default" }) => (
  <div
    className={`rounded-xl border overflow-hidden shadow-sm ${
      tone === "accent"
        ? "border-sky-200 bg-gradient-to-b from-sky-50 to-white"
        : "border-stone-200 bg-white"
    }`}
  >
    <div className="px-3 py-2 bg-stone-100/90 border-b border-stone-200/80">
      <p className="text-[11px] font-medium text-stone-600 text-center leading-snug">
        {label}
      </p>
    </div>
    <div className="px-3 py-5 text-center">
      <p className="text-xl sm:text-2xl font-black text-stone-800 tracking-tight tabular-nums">
        {value}
      </p>
      {sub ? (
        <p className="text-[10px] text-stone-400 mt-1.5">{sub}</p>
      ) : null}
    </div>
  </div>
);

const AdminOpsProductivity: React.FC = () => {
  const [years, setYears] = useState<FiscalYear[]>([]);
  const [industries, setIndustries] = useState<Industry[]>([]);
  const [firms, setFirms] = useState<Firm[]>([]);

  const [fiscalYearIds, setFiscalYearIds] = useState<string[]>([]);
  const [industryIds, setIndustryIds] = useState<string[]>([]);
  const [firmIds, setFirmIds] = useState<string[]>([]);

  const [kpis, setKpis] = useState<OpsProductivityKpis>(emptyKpis);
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
      setFirmCount(0);
      return;
    }
    let cancelled = false;
    void (async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await marketDashboardApi.opsProductivity({
          fiscalYearIds,
          ...(industryIds.length ? { industryIds } : {}),
          ...(firmIds.length ? { firmIds } : {}),
        });
        if (!cancelled) {
          setKpis(data.kpis);
          setFirmCount(data.firmCount);
        }
      } catch (e) {
        if (!cancelled) {
          setKpis(emptyKpis());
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
          <div className="mt-0.5 w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-700 text-white flex items-center justify-center shadow-lg shadow-cyan-500/20">
            <Gauge size={18} />
          </div>
          <div>
            <h2 className="text-base font-black text-stone-800">
              بازده و بهره‌وری عملیات
            </h2>
            <p className="text-xs text-stone-500 mt-1 leading-relaxed">
              چرخه نقد، سرمایه به‌کاررفته، حاشیه عملیاتی و بازده خلق‌شده از عملیات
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
        <section>
          <SectionTitle>دوره‌های عملیاتی و چرخه وجه نقد</SectionTitle>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <KpiCard label="DIO" value={formatNumber(kpis.dio)} sub="روز" />
            <KpiCard label="DSO" value={formatNumber(kpis.dso)} sub="روز" />
            <KpiCard label="DPO" value={formatNumber(kpis.dpo)} sub="روز" />
            <KpiCard
              label="CCC"
              value={formatNumber(kpis.ccc)}
              sub="روز"
              tone="accent"
            />
          </div>
        </section>

        <section>
          <SectionTitle>
            سرمایه به‌کاررفته در عملیات، فروش و سود عملیاتی
          </SectionTitle>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <KpiCard
              label="InvestedCapitalMarketValue"
              value={formatNumber(kpis.investedCapitalMarket, 0)}
            />
            <KpiCard label="Sale" value={formatNumber(kpis.sale, 0)} />
            <KpiCard label="OPprofit" value={formatNumber(kpis.opProfit, 0)} />
          </div>
        </section>

        <section>
          <SectionTitle>
            حاشیه سود عملیاتی و گردش سرمایه به‌کاررفته
          </SectionTitle>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <KpiCard label="OPmargin" value={formatPct(kpis.opMargin)} />
            <KpiCard
              label="MvInvestedCapitalTurnOver"
              value={formatRatio(kpis.mvInvestedCapitalTurnover)}
            />
          </div>
        </section>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
            <h3 className="text-sm font-bold text-stone-700 text-center mb-2">
              حداقل بازده مورد انتظار سهامداران
            </h3>
            <GaugeChart value={kpis.expectedEquityReturn} color="#38bdf8" />
          </section>
          <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
            <h3 className="text-sm font-bold text-stone-700 text-center mb-2">
              بازده خلق‌شده از محل عملیات
            </h3>
            <GaugeChart value={kpis.roic} color="#38bdf8" />
          </section>
        </div>
      </div>
    </div>
  );
};

export default AdminOpsProductivity;
