import React, { useEffect, useMemo, useState } from "react";
import type { EChartsOption } from "echarts";
import { Activity } from "lucide-react";
import { marketDashboardApi } from "../lib/api/market-dashboard.api";
import { OpsProductivityTrendPoint } from "../lib/api/market-dashboard.types";
import { firmsApi } from "../lib/api/firms.api";
import { Firm } from "../lib/api/firms.types";
import { fiscalYearsApi } from "../lib/api/fiscal-years.api";
import { FiscalYear } from "../lib/api/fiscal-years.types";
import { industriesApi } from "../lib/api/industries.api";
import { Industry } from "../lib/api/industries.types";
import { ApiError } from "../lib/api/types";
import { toPersianDigits } from "../types";
import { MultiSearchableSelect } from "./MultiSearchableSelect";
import { EChart } from "./charts/EChart";

const AdminOpsProductivityTrend: React.FC = () => {
  const [years, setYears] = useState<FiscalYear[]>([]);
  const [industries, setIndustries] = useState<Industry[]>([]);
  const [firms, setFirms] = useState<Firm[]>([]);

  const [fiscalYearIds, setFiscalYearIds] = useState<string[]>([]);
  const [industryIds, setIndustryIds] = useState<string[]>([]);
  const [firmIds, setFirmIds] = useState<string[]>([]);

  const [trend, setTrend] = useState<OpsProductivityTrendPoint[]>([]);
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
        // Empty filters = all (no default year/industry/firm)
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
    if (bootLoading) return;
    let cancelled = false;
    void (async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await marketDashboardApi.opsProductivityTrend({
          ...(fiscalYearIds.length ? { fiscalYearIds } : {}),
          ...(industryIds.length ? { industryIds } : {}),
          ...(firmIds.length ? { firmIds } : {}),
        });
        if (!cancelled) {
          setTrend(data.trend);
          setFirmCount(data.firmCount);
        }
      } catch (e) {
        if (!cancelled) {
          setTrend([]);
          setFirmCount(0);
          setError(
            e instanceof ApiError ? e.message : "خطا در محاسبه روند",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [bootLoading, fiscalYearIds, industryIds, firmIds]);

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

  const categories = useMemo(
    () => trend.map((t) => toPersianDigits(String(t.shamsiYear))),
    [trend],
  );

  const roicOption = useMemo<EChartsOption>(() => {
    const data = trend.map((t) =>
      t.roic == null ? null : Number((t.roic * 100).toFixed(2)),
    );
    return {
      grid: { top: 40, right: 24, left: 48, bottom: 36 },
      tooltip: {
        trigger: "axis",
        valueFormatter: (v) =>
          v == null ? "—" : `${toPersianDigits(String(v))}٪`,
      },
      legend: {
        top: 0,
        data: ["ROIC"],
        textStyle: { fontSize: 12, color: "#57534e" },
      },
      xAxis: {
        type: "category",
        name: "year",
        nameLocation: "middle",
        nameGap: 28,
        nameTextStyle: { color: "#a8a29e", fontSize: 11 },
        data: categories,
        boundaryGap: false,
        axisTick: { show: false },
        axisLine: { lineStyle: { color: "#d6d3d1" } },
        axisLabel: { color: "#78716c", fontSize: 12 },
      },
      yAxis: {
        type: "value",
        name: "ROIC",
        nameTextStyle: { color: "#38bdf8", fontSize: 11 },
        axisTick: { show: false },
        axisLine: { show: false },
        splitLine: { lineStyle: { color: "#e7e5e4", type: "dashed" } },
        axisLabel: {
          color: "#78716c",
          fontSize: 11,
          formatter: (v: number) => `${toPersianDigits(String(v))}٪`,
        },
      },
      series: [
        {
          name: "ROIC",
          type: "line",
          data,
          smooth: false,
          symbol: "circle",
          symbolSize: 8,
          itemStyle: { color: "#7dd3fc" },
          lineStyle: { width: 3, color: "#7dd3fc" },
          connectNulls: false,
        },
      ],
    };
  }, [trend, categories]);

  const marginTurnoverOption = useMemo<EChartsOption>(() => {
    const margins = trend.map((t) =>
      t.opMargin == null ? null : Number((t.opMargin * 100).toFixed(2)),
    );
    const turns = trend.map((t) =>
      t.mvInvestedCapitalTurnover == null
        ? null
        : Number(t.mvInvestedCapitalTurnover.toFixed(3)),
    );
    return {
      grid: { top: 40, right: 56, left: 48, bottom: 36 },
      tooltip: { trigger: "axis" },
      legend: {
        top: 0,
        data: ["OPmargin", "MvInvestedCapitalTurnOver"],
        textStyle: { fontSize: 12, color: "#57534e" },
      },
      xAxis: {
        type: "category",
        name: "year",
        nameLocation: "middle",
        nameGap: 28,
        nameTextStyle: { color: "#a8a29e", fontSize: 11 },
        data: categories,
        boundaryGap: false,
        axisTick: { show: false },
        axisLine: { lineStyle: { color: "#d6d3d1" } },
        axisLabel: { color: "#78716c", fontSize: 12 },
      },
      yAxis: [
        {
          type: "value",
          name: "OPmargin",
          nameTextStyle: { color: "#38bdf8", fontSize: 11 },
          axisTick: { show: false },
          axisLine: { show: false },
          splitLine: { lineStyle: { color: "#e7e5e4", type: "dashed" } },
          axisLabel: {
            color: "#78716c",
            fontSize: 11,
            formatter: (v: number) => `${toPersianDigits(String(v))}٪`,
          },
        },
        {
          type: "value",
          name: "MvInvestedCapitalTurnOver",
          nameTextStyle: { color: "#1e3a8a", fontSize: 11 },
          axisTick: { show: false },
          axisLine: { show: false },
          splitLine: { show: false },
          axisLabel: {
            color: "#78716c",
            fontSize: 11,
            formatter: (v: number) => toPersianDigits(String(v)),
          },
        },
      ],
      series: [
        {
          name: "OPmargin",
          type: "line",
          yAxisIndex: 0,
          data: margins,
          symbol: "circle",
          symbolSize: 8,
          itemStyle: { color: "#7dd3fc" },
          lineStyle: { width: 3, color: "#7dd3fc" },
        },
        {
          name: "MvInvestedCapitalTurnOver",
          type: "line",
          yAxisIndex: 1,
          data: turns,
          symbol: "circle",
          symbolSize: 8,
          itemStyle: { color: "#1e3a8a" },
          lineStyle: { width: 3, color: "#1e3a8a" },
        },
      ],
    };
  }, [trend, categories]);

  const scopeHint = useMemo(() => {
    const parts: string[] = [];
    parts.push(
      fiscalYearIds.length
        ? `${toPersianDigits(String(fiscalYearIds.length))} سال`
        : "همه سال‌ها",
    );
    if (industryIds.length) {
      parts.push(`${toPersianDigits(String(industryIds.length))} صنعت`);
    } else {
      parts.push("همه صنایع");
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
          <div className="mt-0.5 w-10 h-10 rounded-xl bg-gradient-to-br from-sky-400 to-indigo-700 text-white flex items-center justify-center shadow-lg shadow-sky-500/20">
            <Activity size={18} />
          </div>
          <div>
            <h2 className="text-base font-black text-stone-800">
              روند بازده و بهره‌وری
            </h2>
            <p className="text-xs text-stone-500 mt-1 leading-relaxed">
              روند سالانه ROIC، حاشیه سود عملیاتی و گردش سرمایه به‌کاررفته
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
            placeholder="همه سال‌ها"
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

      {error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 text-rose-700 text-sm px-4 py-3">
          {error}
        </div>
      ) : null}

      <div
        className={`space-y-6 transition-opacity ${loading ? "opacity-50" : "opacity-100"}`}
      >
        <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
          <h3 className="text-sm font-bold text-stone-700 mb-1">
            روند بازده خلق‌شده از محل عملیات
          </h3>
          <p className="text-[11px] text-stone-400 mb-3">
            بدون انتخاب فیلتر، همه سال‌ها / صنایع / شرکت‌ها در نظر گرفته می‌شود.
          </p>
          {trend.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-sm text-stone-400">
              داده‌ای برای نمودار نیست
            </div>
          ) : (
            <EChart option={roicOption} height={280} />
          )}
        </section>

        <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
          <h3 className="text-sm font-bold text-stone-700 mb-1">
            روند حاشیه سود عملیاتی و گردش سرمایه به‌کاررفته
          </h3>
          <p className="text-[11px] text-stone-400 mb-3">
            محور چپ OPmargin و محور راست گردش سرمایه بازار
          </p>
          {trend.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-sm text-stone-400">
              داده‌ای برای نمودار نیست
            </div>
          ) : (
            <EChart option={marginTurnoverOption} height={280} />
          )}
        </section>
      </div>
    </div>
  );
};

export default AdminOpsProductivityTrend;
