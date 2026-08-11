import React, { useCallback, useEffect, useState } from "react";
import {
  ArrowUpDown,
  Layers,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { industryYearConstantsApi } from "../lib/api/industry-year-constants.api";
import {
  IndustryYearConstant,
  DEFAULT_INDUSTRY_TAX_RATE,
  DEFAULT_LOAN_RATE,
} from "../lib/api/industry-year-constants.types";
import { industriesApi } from "../lib/api/industries.api";
import { Industry } from "../lib/api/industries.types";
import { fiscalYearsApi } from "../lib/api/fiscal-years.api";
import { FiscalYear } from "../lib/api/fiscal-years.types";
import { ApiError } from "../lib/api/types";
import { toPersianDigits } from "../types";
import {
  SearchableSelect,
  SearchableSelectField,
} from "./SearchableSelect";

type SortField =
  | "industryName"
  | "shamsiYear"
  | "evSale"
  | "evOpProfit"
  | "inflationRate"
  | "leveredBeta"
  | "industryDe"
  | "industryTaxRate"
  | "capitalGainPct"
  | "loanRate"
  | "createdAt";
type SortOrder = "asc" | "desc";
type ViewMode = "list" | "form";

interface FormState {
  industryId: string;
  fiscalYearId: string;
  evSale: string;
  evOpProfit: string;
  inflationRate: string;
  leveredBeta: string;
  industryDe: string;
  industryTaxRate: string;
  capitalGainPct: string;
  loanRate: string;
}

const emptyForm = (): FormState => ({
  industryId: "",
  fiscalYearId: "",
  evSale: "",
  evOpProfit: "",
  inflationRate: "",
  leveredBeta: "",
  industryDe: "",
  industryTaxRate: String(DEFAULT_INDUSTRY_TAX_RATE),
  capitalGainPct: "",
  loanRate: String(DEFAULT_LOAN_RATE),
});

const conflictMessages: Record<string, string> = {
  "Constants for this industry and year already exist":
    "برای این صنعت و سال قبلاً مقدار ثبت شده است.",
  "Industry not found": "صنعت انتخاب‌شده یافت نشد.",
  "Fiscal year not found": "سال انتخاب‌شده یافت نشد.",
};

const formatRatio = (n: number) =>
  new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 4,
  }).format(n);

const formatPercent = (n: number) =>
  `${toPersianDigits(
    new Intl.NumberFormat("en-US", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(n),
  )}٪`;

const AdminIndustryYearConstants: React.FC = () => {
  const [items, setItems] = useState<IndustryYearConstant[]>([]);
  const [industries, setIndustries] = useState<Industry[]>([]);
  const [fiscalYears, setFiscalYears] = useState<FiscalYear[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>("list");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm());
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [filterIndustryId, setFilterIndustryId] = useState("");
  const [filterFiscalYearId, setFilterFiscalYearId] = useState("");
  const [sortBy, setSortBy] = useState<SortField>("shamsiYear");
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc");

  const loadLookups = useCallback(async () => {
    const [industriesRes, yearsRes] = await Promise.all([
      industriesApi.list({ limit: 100, sortBy: "name", sortOrder: "asc" }),
      fiscalYearsApi.list({ limit: 100, sortBy: "shamsiYear", sortOrder: "desc" }),
    ]);
    setIndustries(industriesRes.items);
    setFiscalYears(yearsRes.items);
  }, []);

  const loadItems = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await industryYearConstantsApi.list({
        search: search.trim() || undefined,
        industryId: filterIndustryId || undefined,
        fiscalYearId: filterFiscalYearId || undefined,
        sortBy,
        sortOrder,
        limit: 100,
      });
      setItems(result.items);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "خطا در بارگذاری مقادیر ثابت",
      );
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [search, filterIndustryId, filterFiscalYearId, sortBy, sortOrder]);

  useEffect(() => {
    void loadLookups();
  }, [loadLookups]);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  const industryOptions = industries.map((i) => ({
    value: i.id,
    label: i.name,
  }));
  const fiscalYearOptions = fiscalYears.map((y) => ({
    value: y.id,
    label: `${y.title} (${toPersianDigits(y.shamsiYear)})`,
  }));
  const fiscalYearFilterOptions = fiscalYears.map((y) => ({
    value: y.id,
    label: toPersianDigits(y.shamsiYear),
  }));

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm());
    setFormError(null);
    setViewMode("form");
  };

  const openEdit = (item: IndustryYearConstant) => {
    setEditingId(item.id);
    setForm({
      industryId: item.industryId,
      fiscalYearId: item.fiscalYearId,
      evSale: String(item.evSale),
      evOpProfit: String(item.evOpProfit),
      inflationRate: String(item.inflationRate),
      leveredBeta: String(item.leveredBeta),
      industryDe: String(item.industryDe),
      industryTaxRate: String(item.industryTaxRate),
      capitalGainPct: String(item.capitalGainPct),
      loanRate: String(item.loanRate),
    });
    setFormError(null);
    setViewMode("form");
  };

  const cancelForm = () => {
    setViewMode("list");
    setEditingId(null);
    setFormError(null);
  };

  const handleSave = async () => {
    if (!form.industryId) {
      setFormError("صنعت را انتخاب کنید.");
      return;
    }
    if (!form.fiscalYearId) {
      setFormError("سال را انتخاب کنید.");
      return;
    }

    const evSale = parseFloat(form.evSale.replace(/,/g, ""));
    const evOpProfit = parseFloat(form.evOpProfit.replace(/,/g, ""));
    const inflationRate = parseFloat(form.inflationRate.replace(/,/g, ""));
    const leveredBeta = parseFloat(form.leveredBeta.replace(/,/g, ""));
    const industryDe = parseFloat(form.industryDe.replace(/,/g, ""));
    const industryTaxRate = parseFloat(form.industryTaxRate.replace(/,/g, ""));
    const capitalGainPct = parseFloat(form.capitalGainPct.replace(/,/g, ""));
    const loanRate = parseFloat(form.loanRate.replace(/,/g, ""));

    if (Number.isNaN(evSale) || evSale < 0) {
      setFormError("مقدار EV/SALE معتبر نیست.");
      return;
    }
    if (Number.isNaN(evOpProfit) || evOpProfit < 0) {
      setFormError("مقدار EV/OpProfit معتبر نیست.");
      return;
    }
    if (Number.isNaN(inflationRate) || inflationRate < 0 || inflationRate > 100) {
      setFormError("تورم باید بین ۰ تا ۱۰۰ درصد باشد.");
      return;
    }
    if (Number.isNaN(leveredBeta) || leveredBeta < 0) {
      setFormError("مقدار Levered Beta معتبر نیست.");
      return;
    }
    if (Number.isNaN(industryDe) || industryDe < 0) {
      setFormError("مقدار Industry D/E (درصد) معتبر نیست.");
      return;
    }
    if (
      Number.isNaN(industryTaxRate) ||
      industryTaxRate < 0 ||
      industryTaxRate > 100
    ) {
      setFormError("نرخ مالیات صنعت باید بین ۰ تا ۱۰۰ درصد باشد.");
      return;
    }
    if (
      Number.isNaN(capitalGainPct) ||
      capitalGainPct < 0 ||
      capitalGainPct > 100
    ) {
      setFormError("Capital Gain % باید بین ۰ تا ۱۰۰ درصد باشد.");
      return;
    }
    if (Number.isNaN(loanRate) || loanRate < 0 || loanRate > 100) {
      setFormError("Loan Rate باید بین ۰ تا ۱۰۰ درصد باشد.");
      return;
    }

    setSaving(true);
    setFormError(null);
    try {
      const payload = {
        industryId: form.industryId,
        fiscalYearId: form.fiscalYearId,
        evSale,
        evOpProfit,
        inflationRate,
        leveredBeta,
        industryDe,
        industryTaxRate,
        capitalGainPct,
        loanRate,
      };
      if (editingId) {
        await industryYearConstantsApi.update(editingId, payload);
      } else {
        await industryYearConstantsApi.create(payload);
      }
      setViewMode("list");
      setEditingId(null);
      await loadItems();
    } catch (err) {
      setFormError(
        err instanceof ApiError
          ? conflictMessages[err.message] ?? err.message
          : "خطا در ذخیره",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item: IndustryYearConstant) => {
    if (
      !confirm(
        `مقادیر «${item.industryName}» — ${toPersianDigits(item.shamsiYear)} حذف شود؟`,
      )
    ) {
      return;
    }
    try {
      await industryYearConstantsApi.remove(item.id);
      await loadItems();
    } catch (err) {
      alert(err instanceof ApiError ? err.message : "خطا در حذف");
    }
  };

  const toggleSort = (field: SortField) => {
    if (sortBy === field) {
      setSortOrder((o) => (o === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(field);
      setSortOrder(field === "industryName" ? "asc" : "desc");
    }
  };

  const defaultFiltersActive =
    !search && !filterIndustryId && !filterFiscalYearId;
  const defaultSortActive =
    sortBy === "shamsiYear" && sortOrder === "desc";

  if (viewMode === "form") {
    return (
      <div className="space-y-8 animate-in fade-in slide-in-from-left-4">
        <div className="flex justify-between items-center pb-4 border-b border-stone-100">
          <div>
            <h3 className="text-2xl font-black text-stone-800 tracking-tight">
              {editingId ? "ویرایش مقادیر ثابت" : "ایجاد مقادیر ثابت"}
            </h3>
            <p className="text-stone-400 text-sm mt-1">
              ترکیب صنعت و سال باید یکتا باشد
            </p>
          </div>
          <button
            type="button"
            onClick={cancelForm}
            className="p-2 text-stone-400 hover:text-stone-600 rounded-xl hover:bg-stone-100"
          >
            <X size={20} />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-6 max-w-3xl">
          <SearchableSelectField
            label="صنعت"
            value={form.industryId}
            onChange={(v) => setForm((p) => ({ ...p, industryId: v }))}
            options={industryOptions}
            placeholder="انتخاب صنعت"
          />
          <SearchableSelectField
            label="سال"
            value={form.fiscalYearId}
            onChange={(v) => setForm((p) => ({ ...p, fiscalYearId: v }))}
            options={fiscalYearOptions}
            placeholder="انتخاب سال"
          />
          <FormField
            label="EV/SALE"
            value={form.evSale}
            onChange={(v) => setForm((p) => ({ ...p, evSale: v }))}
            placeholder="0.8"
          />
          <FormField
            label="EV/OpProfit"
            value={form.evOpProfit}
            onChange={(v) => setForm((p) => ({ ...p, evOpProfit: v }))}
            placeholder="9.1"
          />
          <FormField
            label="تورم (٪)"
            value={form.inflationRate}
            onChange={(v) => setForm((p) => ({ ...p, inflationRate: v }))}
            placeholder="45"
          />
          <FormField
            label="Levered Beta"
            value={form.leveredBeta}
            onChange={(v) => setForm((p) => ({ ...p, leveredBeta: v }))}
            placeholder="1.2"
          />
          <FormField
            label="Industry D/E (٪)"
            value={form.industryDe}
            onChange={(v) => setForm((p) => ({ ...p, industryDe: v }))}
            placeholder="85"
          />
          <FormField
            label="Industry Tax Rate (٪)"
            value={form.industryTaxRate}
            onChange={(v) => setForm((p) => ({ ...p, industryTaxRate: v }))}
            placeholder="22.5"
          />
          <FormField
            label="Capital Gain % (٪)"
            value={form.capitalGainPct}
            onChange={(v) => setForm((p) => ({ ...p, capitalGainPct: v }))}
            placeholder="43.9"
          />
          <FormField
            label="Loan Rate (٪)"
            value={form.loanRate}
            onChange={(v) => setForm((p) => ({ ...p, loanRate: v }))}
            placeholder="30"
          />
        </div>

        {formError && (
          <p className="text-sm text-rose-600 bg-rose-50 border border-rose-100 rounded-xl px-4 py-3">
            {formError}
          </p>
        )}

        <div className="flex justify-end gap-3 pt-4 border-t border-stone-100">
          <button
            type="button"
            onClick={cancelForm}
            disabled={saving}
            className="px-6 py-3 rounded-xl font-bold text-sm text-stone-600 hover:bg-stone-100 transition-colors"
          >
            انصراف
          </button>
          <button
            type="button"
            onClick={() => void handleSave()}
            disabled={saving}
            className="px-8 py-3 bg-amber-600 text-white rounded-xl font-bold text-sm shadow-lg shadow-amber-200 hover:bg-amber-700 transition-all disabled:opacity-60"
          >
            {saving ? "در حال ذخیره..." : "ذخیره"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-left-4">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 pb-4 border-b border-stone-100">
        <div>
          <h3 className="text-2xl font-black text-stone-800 tracking-tight flex items-center gap-2">
            <Layers size={24} className="text-amber-600" />
            مقادیر ثابت سال و صنعت
          </h3>
          <p className="text-stone-400 text-sm mt-1">
            پارامترهای مالی ثابت به تفکیک صنعت و سال
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="bg-amber-600 text-white px-5 py-2.5 rounded-xl font-bold text-sm shadow-lg shadow-amber-100 flex items-center gap-2 hover:bg-amber-700 transition-all shrink-0"
        >
          <Plus size={16} />
          ایجاد رکورد
        </button>
      </div>

      <div className="flex flex-wrap items-end gap-4">
        <FilterField
          id="constants-search"
          label="جستجو"
          className="w-48"
        >
          <input
            id="constants-search"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="نام صنعت یا سال..."
            className="w-full h-9 bg-stone-50 border border-stone-200 rounded-lg px-3 text-sm outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500"
          />
        </FilterField>
        <FilterField id="constants-industry" label="صنعت" className="w-44">
          <SearchableSelect
            id="constants-industry"
            value={filterIndustryId}
            onChange={setFilterIndustryId}
            options={industryOptions}
            variant="filter"
            emptyLabel="همه"
            placeholder="همه"
          />
        </FilterField>
        <FilterField id="constants-year" label="سال" className="w-44">
          <SearchableSelect
            id="constants-year"
            value={filterFiscalYearId}
            onChange={setFilterFiscalYearId}
            options={fiscalYearFilterOptions}
            variant="filter"
            emptyLabel="همه"
            placeholder="همه"
          />
        </FilterField>
        {(!defaultFiltersActive || !defaultSortActive) && (
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setFilterIndustryId("");
              setFilterFiscalYearId("");
              setSortBy("shamsiYear");
              setSortOrder("desc");
            }}
            className="text-xs font-bold text-stone-500 hover:text-amber-600 h-9 flex items-center"
          >
            پاک کردن فیلتر
          </button>
        )}
      </div>

      {error && (
        <p className="text-sm text-rose-600 bg-rose-50 border border-rose-100 rounded-xl px-4 py-3">
          {error}
        </p>
      )}

      {loading ? (
        <p className="text-stone-500 text-center py-16">در حال بارگذاری...</p>
      ) : items.length === 0 ? (
        <div className="py-20 text-center bg-stone-50 rounded-3xl border-2 border-dashed border-stone-100">
          <p className="text-stone-400 font-bold mb-4">
            {defaultFiltersActive
              ? "هنوز رکوردی ثبت نشده است."
              : "رکوردی با این فیلتر یافت نشد."}
          </p>
          {defaultFiltersActive && (
            <button
              type="button"
              onClick={openCreate}
              className="text-amber-600 font-bold text-sm hover:underline"
            >
              اولین رکورد را اضافه کنید
            </button>
          )}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-stone-100">
          <table className="w-full text-right min-w-[1120px]">
            <thead>
              <tr className="bg-stone-50 text-stone-500 text-xs font-black uppercase tracking-wider border-b border-stone-100">
                <SortableTh
                  label="صنعت"
                  active={sortBy === "industryName"}
                  order={sortOrder}
                  onClick={() => toggleSort("industryName")}
                />
                <SortableTh
                  label="سال"
                  active={sortBy === "shamsiYear"}
                  order={sortOrder}
                  onClick={() => toggleSort("shamsiYear")}
                />
                <SortableTh
                  label="EV/SALE"
                  active={sortBy === "evSale"}
                  order={sortOrder}
                  onClick={() => toggleSort("evSale")}
                />
                <SortableTh
                  label="EV/OpProfit"
                  active={sortBy === "evOpProfit"}
                  order={sortOrder}
                  onClick={() => toggleSort("evOpProfit")}
                />
                <SortableTh
                  label="تورم (٪)"
                  active={sortBy === "inflationRate"}
                  order={sortOrder}
                  onClick={() => toggleSort("inflationRate")}
                />
                <SortableTh
                  label="Levered Beta"
                  active={sortBy === "leveredBeta"}
                  order={sortOrder}
                  onClick={() => toggleSort("leveredBeta")}
                />
                <SortableTh
                  label="Industry D/E"
                  active={sortBy === "industryDe"}
                  order={sortOrder}
                  onClick={() => toggleSort("industryDe")}
                />
                <SortableTh
                  label="Industry Tax Rate"
                  active={sortBy === "industryTaxRate"}
                  order={sortOrder}
                  onClick={() => toggleSort("industryTaxRate")}
                />
                <SortableTh
                  label="Capital Gain %"
                  active={sortBy === "capitalGainPct"}
                  order={sortOrder}
                  onClick={() => toggleSort("capitalGainPct")}
                />
                <SortableTh
                  label="Loan Rate"
                  active={sortBy === "loanRate"}
                  order={sortOrder}
                  onClick={() => toggleSort("loanRate")}
                />
                <th className="py-4 pl-4 text-center">عملیات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-50">
              {items.map((item) => (
                <tr
                  key={item.id}
                  className="group hover:bg-stone-50/80 transition-colors"
                >
                  <td className="py-4 pr-4 font-bold text-stone-800">
                    {item.industryName}
                  </td>
                  <td className="py-4 px-4 font-mono text-sm">
                    {toPersianDigits(item.shamsiYear)}
                  </td>
                  <td className="py-4 px-4 font-mono text-sm" dir="ltr">
                    {formatRatio(item.evSale)}
                  </td>
                  <td className="py-4 px-4 font-mono text-sm" dir="ltr">
                    {formatRatio(item.evOpProfit)}
                  </td>
                  <td className="py-4 px-4 font-mono text-sm">
                    {formatPercent(item.inflationRate)}
                  </td>
                  <td className="py-4 px-4 font-mono text-sm" dir="ltr">
                    {formatRatio(item.leveredBeta)}
                  </td>
                  <td className="py-4 px-4 font-mono text-sm">
                    {formatPercent(item.industryDe)}
                  </td>
                  <td className="py-4 px-4 font-mono text-sm">
                    {formatPercent(item.industryTaxRate)}
                  </td>
                  <td className="py-4 px-4 font-mono text-sm">
                    {formatPercent(item.capitalGainPct)}
                  </td>
                  <td className="py-4 px-4 font-mono text-sm">
                    {formatPercent(item.loanRate)}
                  </td>
                  <td className="py-4 pl-4">
                    <div className="flex justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEdit(item)}
                        className="w-9 h-9 flex items-center justify-center rounded-lg bg-stone-100 text-stone-500 hover:bg-amber-600 hover:text-white transition-all"
                        title="ویرایش"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(item)}
                        className="w-9 h-9 flex items-center justify-center rounded-lg bg-rose-50 text-rose-500 hover:bg-rose-600 hover:text-white transition-all"
                        title="حذف"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

const SortableTh = ({
  label,
  active,
  order,
  onClick,
}: {
  label: string;
  active: boolean;
  order: SortOrder;
  onClick: () => void;
}) => (
  <th className="py-4 px-4">
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-1 font-black uppercase tracking-wider text-xs transition-colors ${
        active ? "text-amber-600" : "text-stone-500 hover:text-stone-700"
      }`}
    >
      {label}
      <ArrowUpDown size={12} className={active ? "opacity-100" : "opacity-40"} />
      {active && (
        <span className="text-[10px] normal-case">
          ({order === "asc" ? "صعودی" : "نزولی"})
        </span>
      )}
    </button>
  </th>
);

const FilterField = ({
  id,
  label,
  className = "",
  children,
}: {
  id: string;
  label: string;
  className?: string;
  children: React.ReactNode;
}) => (
  <div className={`flex flex-col gap-2 ${className}`}>
    <label htmlFor={id} className="text-xs font-semibold text-stone-500">
      {label}
    </label>
    {children}
  </div>
);

const FormField = ({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) => (
  <div className="space-y-2">
    <label className="text-xs font-black text-stone-500 mr-1 uppercase tracking-wider">
      {label}
    </label>
    <input
      type="text"
      inputMode="decimal"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      dir="ltr"
      className="w-full h-11 bg-stone-50 border-2 border-stone-100 rounded-2xl px-5 outline-none focus:ring-4 focus:ring-amber-500/10 focus:border-amber-500 transition-all font-mono font-bold text-stone-900 text-left"
    />
  </div>
);

export default AdminIndustryYearConstants;
