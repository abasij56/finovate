import React, { useEffect, useMemo, useState } from "react";
import { LayoutDashboard } from "lucide-react";
import { marketDashboardApi } from "../lib/api/market-dashboard.api";
import { IndustryGlanceKpis } from "../lib/api/market-dashboard.types";
import { firmsApi } from "../lib/api/firms.api";
import { Firm } from "../lib/api/firms.types";
import { fiscalYearsApi } from "../lib/api/fiscal-years.api";
import { FiscalYear } from "../lib/api/fiscal-years.types";
import { industriesApi } from "../lib/api/industries.api";
import { Industry } from "../lib/api/industries.types";
import { ApiError } from "../lib/api/types";
import { toPersianDigits } from "../types";
import { MultiSearchableSelect } from "./MultiSearchableSelect";

const emptyKpis = (): IndustryGlanceKpis => ({
  marketCap: null,
  bookEquity: null,
  investedCapitalMarket: null,
  investedCapitalBook: null,
  sale: null,
  opProfit: null,
  netIncome: null,
  loan: null,
  debtToEquity: null,
  priceToBook: null,
  opValueToSale: null,
  opValueToOpProfit: null,
});

const formatNumber = (n: number | null, digits = 0): string => {
  if (n == null || Number.isNaN(n)) return "—";
  return toPersianDigits(
    new Intl.NumberFormat("en-US", {
      maximumFractionDigits: digits,
      minimumFractionDigits: digits,
    }).format(n),
  );
};

const formatRatio = (n: number | null, digits = 2): string => {
  if (n == null || Number.isNaN(n)) return "—";
  return toPersianDigits(
    new Intl.NumberFormat("en-US", {
      maximumFractionDigits: digits,
      minimumFractionDigits: digits,
    }).format(n),
  );
};

const formatPct = (n: number | null): string => {
  if (n == null || Number.isNaN(n)) return "—";
  return `${formatRatio(n * 100, 2)}٪`;
};

interface KpiProps {
  label: string;
  value: string;
  hint?: string;
  tone?: "default" | "accent" | "muted";
}

const KpiCard: React.FC<KpiProps> = ({
  label,
  value,
  hint,
  tone = "default",
}) => {
  const valueClass =
    tone === "accent"
      ? "text-amber-700"
      : tone === "muted"
        ? "text-stone-500"
        : "text-stone-900";

  return (
    <div className="rounded-2xl border border-stone-200/80 bg-white px-5 py-4 shadow-sm shadow-stone-900/5">
      <p className="text-[11px] font-medium text-stone-500 leading-relaxed">
        {label}
      </p>
      <p
        className={`mt-2 text-2xl font-black tracking-tight tabular-nums ${valueClass}`}
      >
        {value}
      </p>
      {hint ? (
        <p className="mt-1.5 text-[10px] text-stone-400">{hint}</p>
      ) : null}
    </div>
  );
};

const SectionTitle: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => (
  <h3 className="text-xs font-bold text-stone-500 uppercase tracking-widest mb-3">
    {children}
  </h3>
);

const AdminIndustryGlance: React.FC = () => {
  const [years, setYears] = useState<FiscalYear[]>([]);
  const [industries, setIndustries] = useState<Industry[]>([]);
  const [firms, setFirms] = useState<Firm[]>([]);

  const [fiscalYearIds, setFiscalYearIds] = useState<string[]>([]);
  const [industryIds, setIndustryIds] = useState<string[]>([]);
  const [firmIds, setFirmIds] = useState<string[]>([]);

  const [kpis, setKpis] = useState<IndustryGlanceKpis>(emptyKpis);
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
            sortOrder: "desc",
          }),
          industriesApi.list({ limit: 100, sortBy: "name", sortOrder: "asc" }),
        ]);
        setYears(yearRes.items);
        setIndustries(indRes.items);
        if (yearRes.items[0]) setFiscalYearIds([yearRes.items[0].id]);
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
        const data = await marketDashboardApi.industryGlance({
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
          <div className="mt-0.5 w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white flex items-center justify-center shadow-lg shadow-amber-500/20">
            <LayoutDashboard size={18} />
          </div>
          <div>
            <h2 className="text-base font-black text-stone-800">
              صنعت در یک نگاه
            </h2>
            <p className="text-xs text-stone-500 mt-1 leading-relaxed">
              خلاصه ارزش، سرمایه به‌کاررفته، سودآوری و نسبت‌های کلیدی بازار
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
            onChange={(next) => {
              setIndustryIds(next);
            }}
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
          <SectionTitle>حقوق مالکانه</SectionTitle>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <KpiCard
              label="ارزش بازار حقوق مالکانه"
              value={formatNumber(kpis.marketCap)}
              tone="accent"
            />
            <KpiCard
              label="ارزش دفتری حقوق مالکانه"
              value={formatNumber(kpis.bookEquity)}
            />
          </div>
        </section>

        <section>
          <SectionTitle>سرمایه به‌کاررفته در عملیات</SectionTitle>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <KpiCard
              label="ارزش بازار سرمایه عملیاتی"
              value={formatNumber(kpis.investedCapitalMarket)}
              tone="accent"
            />
            <KpiCard
              label="ارزش دفتری سرمایه عملیاتی"
              value={formatNumber(kpis.investedCapitalBook)}
            />
          </div>
        </section>

        <section>
          <SectionTitle>سودآوری و فروش</SectionTitle>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <KpiCard label="فروش" value={formatNumber(kpis.sale)} />
            <KpiCard
              label="سود عملیاتی"
              value={formatNumber(kpis.opProfit)}
            />
            <KpiCard
              label="سود خالص"
              value={formatNumber(kpis.netIncome)}
            />
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section>
            <SectionTitle>ساختار مالی</SectionTitle>
            <div className="grid grid-cols-2 gap-3">
              <KpiCard label="وام / تسهیلات" value={formatNumber(kpis.loan)} />
              <KpiCard
                label="بدهی به ارزش بازار"
                value={formatPct(kpis.debtToEquity)}
              />
            </div>
          </section>
          <section>
            <SectionTitle>نسبت‌های ارزش‌گذاری</SectionTitle>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <KpiCard
                label="قیمت به ارزش دفتری"
                value={formatRatio(kpis.priceToBook)}
              />
              <KpiCard
                label="ارزش عملیاتی به فروش"
                value={formatRatio(kpis.opValueToSale)}
              />
              <KpiCard
                label="ارزش عملیاتی به سود عملیاتی"
                value={formatRatio(kpis.opValueToOpProfit)}
              />
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};

export default AdminIndustryGlance;
