import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Calculator, LineChart, Loader2 } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { financialAnalysisApi } from "../lib/api/financial-analysis.api";
import {
  AnalysisRow,
  AnalysisUnit,
  FinancialAnalysisResult,
} from "../lib/api/financial-analysis.types";
import { ApiError } from "../lib/api/types";
import { toPersianDigits } from "../types";
import ActiveIndustryBanner from "./ActiveIndustryBanner";
import { SearchableSelect } from "./SearchableSelect";

const formatValue = (value: number, unit: AnalysisUnit): string => {
  if (unit === "percent") {
    return `${toPersianDigits(
      new Intl.NumberFormat("en-US", {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
      }).format(value),
    )}٪`;
  }
  if (unit === "days") {
    return toPersianDigits(
      new Intl.NumberFormat("en-US", {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
      }).format(value),
    );
  }
  if (unit === "ratio") {
    return toPersianDigits(
      new Intl.NumberFormat("en-US", {
        minimumFractionDigits: 0,
        maximumFractionDigits: 4,
      }).format(value),
    );
  }
  return toPersianDigits(
    new Intl.NumberFormat("en-US", {
      maximumFractionDigits: 0,
    }).format(Math.round(value)),
  );
};

const YearlyTable = ({
  title,
  rows,
  years,
  showResult = false,
}: {
  title: string;
  rows: AnalysisRow[];
  years: number[];
  showResult?: boolean;
}) => (
  <section className="bg-white rounded-2xl border border-stone-100 shadow-sm overflow-hidden">
    <div className="px-5 py-4 border-b border-stone-100 bg-stone-50/80">
      <h3 className="font-black text-stone-800">{title}</h3>
    </div>
    <div className="overflow-x-auto">
      <table className="w-full text-right min-w-[640px]">
        <thead>
          <tr className="bg-stone-50 text-stone-500 text-xs font-black border-b border-stone-100">
            <th className="py-3 px-4">ردیف</th>
            {years.map((y) => (
              <th key={y} className="py-3 px-4 font-mono">
                {toPersianDigits(y)}
              </th>
            ))}
            {showResult && (
              <th className="py-3 px-4 bg-amber-50 text-amber-800">نتیجه</th>
            )}
          </tr>
        </thead>
        <tbody className="divide-y divide-stone-50">
          {rows.map((row) => (
            <tr
              key={row.key}
              className={row.highlight ? "bg-emerald-50/60" : "hover:bg-stone-50/50"}
            >
              <td className="py-3 px-4 font-bold text-stone-800 whitespace-nowrap">
                {row.label}
              </td>
              {years.map((y) => (
                <td
                  key={y}
                  className="py-3 px-4 font-mono text-sm text-stone-700"
                  dir="ltr"
                >
                  {row.yearly?.[y] !== undefined
                    ? formatValue(row.yearly[y], row.unit)
                    : "—"}
                </td>
              ))}
              {showResult && (
                <td
                  className="py-3 px-4 font-mono text-sm font-bold text-amber-900 bg-amber-50/50"
                  dir="ltr"
                >
                  {row.result !== undefined
                    ? formatValue(row.result, row.unit)
                    : "—"}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </section>
);

const SingleColumnTable = ({
  title,
  rows,
}: {
  title: string;
  rows: AnalysisRow[];
}) => (
  <section className="bg-white rounded-2xl border border-stone-100 shadow-sm overflow-hidden">
    <div className="px-5 py-4 border-b border-stone-100 bg-stone-50/80">
      <h3 className="font-black text-stone-800">{title}</h3>
    </div>
    <table className="w-full text-right">
      <thead>
        <tr className="bg-stone-50 text-stone-500 text-xs font-black border-b border-stone-100">
          <th className="py-3 px-4">ردیف</th>
          <th className="py-3 px-4">مقدار</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-stone-50">
        {rows.map((row) => (
          <tr
            key={row.key}
            className={row.highlight ? "bg-emerald-50/60" : "hover:bg-stone-50/50"}
          >
            <td className="py-3 px-4 font-bold text-stone-800">{row.label}</td>
            <td
              className="py-3 px-4 font-mono text-sm font-bold text-stone-800"
              dir="ltr"
            >
              {row.value !== undefined ? formatValue(row.value, row.unit) : "—"}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  </section>
);

const FinancialAnalysis: React.FC = () => {
  const { user } = useAuth();
  const activeIndustryId = user?.activeIndustryId ?? null;
  const activeIndustryName = user?.activeIndustryName ?? "";

  const [availableYears, setAvailableYears] = useState<number[]>([]);
  const [selectedYears, setSelectedYears] = useState<number[]>([]);
  const [referenceYear, setReferenceYear] = useState("");
  const [loadingYears, setLoadingYears] = useState(true);
  const [calculating, setCalculating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<FinancialAnalysisResult | null>(null);

  const loadYears = useCallback(async () => {
    if (!activeIndustryId) {
      setAvailableYears([]);
      setLoadingYears(false);
      return;
    }
    setLoadingYears(true);
    setError(null);
    try {
      const years = await financialAnalysisApi.availableYears();
      setAvailableYears(years);
      if (years.length > 0) {
        const latest = years[years.length - 1];
        setSelectedYears(years.slice(-2));
        setReferenceYear(String(latest));
      }
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "خطا در بارگذاری سال‌های موجود",
      );
    } finally {
      setLoadingYears(false);
    }
  }, [activeIndustryId]);

  useEffect(() => {
    void loadYears();
  }, [loadYears]);

  const referenceYearOptions = useMemo(
    () =>
      availableYears.map((y) => ({
        value: String(y),
        label: toPersianDigits(y),
      })),
    [availableYears],
  );

  const toggleYear = (year: number) => {
    setSelectedYears((prev) => {
      if (prev.includes(year)) {
        if (prev.length === 1) return prev;
        return prev.filter((y) => y !== year);
      }
      return [...prev, year].sort((a, b) => a - b);
    });
  };

  const handleCalculate = async () => {
    if (selectedYears.length === 0) {
      setError("حداقل یک سال برای میانگین انتخاب کنید.");
      return;
    }
    const refYear = Number(referenceYear);
    if (!referenceYear || Number.isNaN(refYear)) {
      setError("سال مرجع را انتخاب کنید.");
      return;
    }
    if (!availableYears.includes(refYear)) {
      setError("سال مرجع انتخاب‌شده معتبر نیست.");
      return;
    }

    setCalculating(true);
    setError(null);
    try {
      const data = await financialAnalysisApi.calculate({
        selectedYears,
        referenceYear: refYear,
      });
      setResult(data);
    } catch (err) {
      setResult(null);
      setError(err instanceof ApiError ? err.message : "خطا در محاسبه");
    } finally {
      setCalculating(false);
    }
  };

  if (!activeIndustryId) {
    return (
      <div className="py-20 text-center bg-stone-50 rounded-3xl border-2 border-dashed border-stone-100">
        <p className="text-stone-500 font-bold mb-2">صنعت فعال تنظیم نشده است.</p>
        <p className="text-stone-400 text-sm">
          از بخش پروفایل کاربر، صنعت فعال را انتخاب کنید.
        </p>
      </div>
    );
  }

  const displayYears = result?.params.selectedYears ?? selectedYears;

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-left-4 max-w-6xl">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-4">
        <div>
          <h2 className="text-2xl font-black text-stone-800 tracking-tight flex items-center gap-2">
            <LineChart size={26} className="text-blue-600" />
            مشاهده اطلاعات تحلیل مالی
          </h2>
          <p className="text-stone-400 text-sm mt-1">
            محاسبه جداول Financial Analysis بر اساس داده‌های ورودی و ثابت‌های صنعت
          </p>
        </div>
      </div>

      <ActiveIndustryBanner industryName={activeIndustryName} mode="list" />

      <div className="bg-white rounded-2xl border border-stone-100 p-6 shadow-sm space-y-6">
        <h3 className="font-bold text-stone-800">پارامترهای محاسبه</h3>

        {loadingYears ? (
          <p className="text-stone-500 text-sm">در حال بارگذاری سال‌ها...</p>
        ) : availableYears.length === 0 ? (
          <p className="text-amber-700 text-sm bg-amber-50 border border-amber-100 rounded-xl px-4 py-3">
            برای صنعت فعال، سالی با داده همزمان P&L و ترازنامه یافت نشد. ابتدا در
            بخش ورودی داده‌های مالی اطلاعات را ثبت کنید.
          </p>
        ) : (
          <>
            <div>
              <p className="text-xs font-black text-stone-500 mb-3 uppercase tracking-wider">
                سال‌های مشارکت در میانگین
              </p>
              <p className="text-sm text-stone-500 mb-3">
                سال‌هایی را که می‌خواهید در محاسبه میانگین لحاظ شوند انتخاب کنید.
              </p>
              <div className="flex flex-wrap gap-3">
                {availableYears.map((y) => {
                  const checked = selectedYears.includes(y);
                  return (
                    <label
                      key={y}
                      className={`flex items-center gap-2.5 px-4 py-3 rounded-xl border-2 cursor-pointer transition-all select-none ${
                        checked
                          ? "bg-blue-50 border-blue-400 text-blue-900"
                          : "bg-stone-50 border-stone-200 text-stone-600 hover:border-stone-300"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleYear(y)}
                        className="w-4 h-4 rounded border-stone-300 text-blue-600 focus:ring-blue-500"
                      />
                      <span className="text-sm font-bold font-mono">
                        {toPersianDigits(y)}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="max-w-xs space-y-2">
              <label className="text-xs font-black text-stone-500 uppercase tracking-wider">
                سال مرجع
              </label>
              <SearchableSelect
                value={referenceYear}
                onChange={setReferenceYear}
                options={referenceYearOptions}
                placeholder="انتخاب سال مرجع"
                allowEmpty={false}
                variant="form"
              />
              <p className="text-[11px] text-stone-400">
                سال مبنا برای EV، ROIC، WACC و CCC
              </p>
            </div>
          </>
        )}

        {error && (
          <p className="text-sm text-rose-600 bg-rose-50 border border-rose-100 rounded-xl px-4 py-3">
            {error}
          </p>
        )}

        <div className="flex justify-end pt-2">
          <button
            type="button"
            onClick={() => void handleCalculate()}
            disabled={
              calculating ||
              availableYears.length === 0 ||
              selectedYears.length === 0 ||
              !referenceYear
            }
            className="px-8 py-3 bg-blue-600 text-white rounded-xl font-bold text-sm shadow-lg shadow-blue-200 hover:bg-blue-700 transition-all disabled:opacity-50 flex items-center gap-2"
          >
            {calculating ? (
              <Loader2 size={18} className="animate-spin" />
            ) : (
              <Calculator size={18} />
            )}
            {calculating ? "در حال محاسبه..." : "محاسبه و نمایش نتیجه"}
          </button>
        </div>
      </div>

      {result && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <p className="text-sm text-stone-500">
              سال مرجع:{" "}
              <span className="font-bold text-stone-800">
                {toPersianDigits(result.params.referenceYear)}
              </span>
              {" — "}
              سال‌های میانگین:{" "}
              <span className="font-bold text-stone-800">
                {result.params.selectedYears.map((y) => toPersianDigits(y)).join("، ")}
              </span>
            </p>
          </div>

          <YearlyTable
            title="صورت سود و زیان (ورودی)"
            rows={result.pnlRows}
            years={displayYears}
          />

          <YearlyTable
            title="Financial Structure"
            rows={result.financialStructure}
            years={displayYears}
            showResult
          />

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <SingleColumnTable
              title="Enterprise Value Calculation By multiples"
              rows={result.enterpriseValue}
            />
            <SingleColumnTable
              title="ROIC and adjROIC calculation"
              rows={result.roic}
            />
          </div>

          <SingleColumnTable
            title="Equity Expected Return and WACC calculation"
            rows={result.wacc}
          />

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <SingleColumnTable
              title="Economic Profit and ROE Calculation"
              rows={result.economicProfit}
            />
            <SingleColumnTable
              title="Cash Conversion Cycle Calculation"
              rows={result.ccc}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default FinancialAnalysis;
