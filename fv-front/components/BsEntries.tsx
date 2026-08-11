import React, { useCallback, useEffect, useState } from "react";
import { toPersianDigits } from "../types";
import { balanceSheetApi } from "../lib/api/balance-sheet.api";
import {
  BalanceSheetEntry,
  BalanceSheetPayload,
  BALANCE_SHEET_FIELDS,
} from "../lib/api/balance-sheet.types";
import { ApiError } from "../lib/api/types";
import { useAuth } from "../context/AuthContext";
import ActiveIndustryBanner from "./ActiveIndustryBanner";
import { ArrowUpDown, Pencil, Plus, Trash2, X } from "lucide-react";

type SortField = "year" | "cashAndEquivalent" | "equity" | "loan" | "createdAt";
type SortOrder = "asc" | "desc";
type ViewMode = "list" | "form";

const emptyForm = (industryId: string): BalanceSheetPayload => ({
  industryId,
  year: 1403,
  cashAndEquivalent: 0,
  operationalReceivables: 0,
  inventory: 0,
  prePayment: 0,
  nonOperationalReceivables: 0,
  investments: 0,
  longTermInvestments: 0,
  operationalPayables: 0,
  preReceived: 0,
  nonOperationalPayables: 0,
  otherDebt: 0,
  loan: 0,
  shareholdersPayables: 0,
  equity: 0,
});

const entryToForm = (entry: BalanceSheetEntry): BalanceSheetPayload => ({
  industryId: entry.industryId,
  year: entry.year,
  cashAndEquivalent: entry.cashAndEquivalent,
  operationalReceivables: entry.operationalReceivables,
  inventory: entry.inventory,
  prePayment: entry.prePayment,
  nonOperationalReceivables: entry.nonOperationalReceivables,
  investments: entry.investments,
  longTermInvestments: entry.longTermInvestments,
  operationalPayables: entry.operationalPayables,
  preReceived: entry.preReceived,
  nonOperationalPayables: entry.nonOperationalPayables,
  otherDebt: entry.otherDebt,
  loan: entry.loan,
  shareholdersPayables: entry.shareholdersPayables,
  equity: entry.equity,
});

const BsEntries: React.FC = () => {
  const { user } = useAuth();
  const activeIndustryId = user?.activeIndustryId ?? null;
  const activeIndustryName = user?.activeIndustryName ?? null;
  const [entries, setEntries] = useState<BalanceSheetEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>("list");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<BalanceSheetPayload>(() => emptyForm(""));
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [yearFilter, setYearFilter] = useState("");
  const [sortBy, setSortBy] = useState<SortField>("year");
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc");

  const loadEntries = useCallback(async () => {
    if (!activeIndustryId) {
      setEntries([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const year = yearFilter.trim() ? parseInt(yearFilter, 10) : undefined;
      const result = await balanceSheetApi.list({
        industryId: activeIndustryId,
        year: Number.isNaN(year) ? undefined : year,
        sortBy,
        sortOrder,
        limit: 100,
      });
      setEntries(result.items);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "خطا در بارگذاری داده‌ها",
      );
      setEntries([]);
    } finally {
      setLoading(false);
    }
  }, [activeIndustryId, yearFilter, sortBy, sortOrder]);

  useEffect(() => {
    loadEntries();
  }, [loadEntries]);

  const openCreate = () => {
    if (!activeIndustryId) return;
    setEditingId(null);
    setForm(emptyForm(activeIndustryId));
    setFormError(null);
    setViewMode("form");
  };

  const openEdit = (entry: BalanceSheetEntry) => {
    setEditingId(entry.id);
    setForm(entryToForm(entry));
    setFormError(null);
    setViewMode("form");
  };

  const cancelForm = () => {
    setViewMode("list");
    setEditingId(null);
    setFormError(null);
  };

  const handleSave = async () => {
    setSaving(true);
    setFormError(null);
    try {
      if (editingId) {
        await balanceSheetApi.update(editingId, form);
      } else {
        await balanceSheetApi.create(form);
      }
      setViewMode("list");
      setEditingId(null);
      await loadEntries();
    } catch (err) {
      setFormError(
        err instanceof ApiError ? err.message : "خطا در ذخیره اطلاعات",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (entry: BalanceSheetEntry) => {
    if (!confirm(`رکورد سال ${toPersianDigits(entry.year)} حذف شود؟`)) return;
    try {
      await balanceSheetApi.remove(entry.id);
      await loadEntries();
    } catch (err) {
      alert(err instanceof ApiError ? err.message : "خطا در حذف");
    }
  };

  const toggleSort = (field: SortField) => {
    if (sortBy === field) {
      setSortOrder((o) => (o === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(field);
      setSortOrder("desc");
    }
  };

  const handleFormChange = (field: keyof BalanceSheetPayload, value: string) => {
    if (field === "year") {
      setForm((prev) => ({ ...prev, year: parseInt(value, 10) || 0 }));
      return;
    }
    const numValue = parseFloat(value.replace(/,/g, "")) || 0;
    setForm((prev) => ({ ...prev, [field]: numValue }));
  };

  const formatNum = (num: number) =>
    new Intl.NumberFormat("fa-IR").format(num);

  const assetFields = BALANCE_SHEET_FIELDS.filter((f) => f.section === "assets");
  const liabilityFields = BALANCE_SHEET_FIELDS.filter(
    (f) => f.section === "liabilities",
  );

  if (!activeIndustryId) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 px-6 py-8 text-center">
        <p className="text-amber-800 font-bold mb-2">صنعت فعال انتخاب نشده</p>
        <p className="text-sm text-amber-700">
          برای ورود و مشاهده داده‌های مالی، ابتدا از بخش «پروفایل کاربر» صنعت
          فعال را انتخاب کنید.
        </p>
      </div>
    );
  }

  if (viewMode === "form") {
    return (
      <div className="space-y-8 animate-in fade-in slide-in-from-left-4">
        {activeIndustryName && (
          <ActiveIndustryBanner industryName={activeIndustryName} mode="form" />
        )}
        <div className="flex justify-between items-center pb-4 border-b border-slate-100">
          <SectionHeader
            title={
              editingId
                ? "ویرایش اقلام ترازنامه‌ای"
                : "افزودن اقلام ترازنامه‌ای"
            }
            subtitle="ورود وضعیت دارایی‌ها و بدهی‌ها به تفکیک سال"
          />
          <button
            type="button"
            onClick={cancelForm}
            className="p-2 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100"
          >
            <X size={20} />
          </button>
        </div>

        <YearField
          value={form.year}
          onChange={(v) => handleFormChange("year", v)}
        />

        <FormSection title="دارایی‌ها">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-6">
            {assetFields.map((field) => (
              <InputField
                key={field.key}
                label={`${field.label} — ${field.labelEn}`}
                value={form[field.key]}
                onChange={(v) => handleFormChange(field.key, v)}
              />
            ))}
          </div>
        </FormSection>

        <FormSection title="بدهی‌ها و حقوق صاحبان سهام">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-6">
            {liabilityFields.map((field) => (
              <InputField
                key={field.key}
                label={`${field.label} — ${field.labelEn}`}
                value={form[field.key]}
                onChange={(v) => handleFormChange(field.key, v)}
                color={field.key === "equity" ? "text-emerald-600" : undefined}
              />
            ))}
          </div>
        </FormSection>

        {formError && (
          <p className="text-sm text-rose-600 bg-rose-50 border border-rose-100 rounded-xl px-4 py-3">
            {formError}
          </p>
        )}

        <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
          <button
            type="button"
            onClick={cancelForm}
            disabled={saving}
            className="px-6 py-3 rounded-xl font-bold text-sm text-slate-600 hover:bg-slate-100 transition-colors"
          >
            انصراف
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="px-8 py-3 bg-blue-600 text-white rounded-xl font-bold text-sm shadow-lg shadow-blue-200 hover:bg-blue-700 transition-all disabled:opacity-60"
          >
            {saving ? "در حال ذخیره..." : "ذخیره"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-left-4">
      {activeIndustryName && (
        <ActiveIndustryBanner industryName={activeIndustryName} mode="list" />
      )}
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 pb-4 border-b border-slate-50">
        <SectionHeader
          title="اقلام ترازنامه‌ای"
          subtitle="مدیریت داده‌های سالانه — هر سال یک رکورد"
        />
        <button
          type="button"
          onClick={openCreate}
          className="bg-blue-600 text-white px-5 py-2.5 rounded-xl font-bold text-sm shadow-lg shadow-blue-100 flex items-center gap-2 hover:bg-blue-700 transition-all shrink-0"
        >
          <Plus size={16} />
          افزودن
        </button>
      </div>

      <div className="flex flex-wrap gap-4 items-end">
        <div className="space-y-1.5">
          <label className="text-[10px] font-black text-slate-400 uppercase pr-1">
            فیلتر سال
          </label>
          <input
            type="number"
            value={yearFilter}
            onChange={(e) => setYearFilter(e.target.value)}
            placeholder="مثلاً ۱۴۰۳"
            className="w-36 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-bold outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        {(yearFilter || sortBy !== "year" || sortOrder !== "desc") && (
          <button
            type="button"
            onClick={() => {
              setYearFilter("");
              setSortBy("year");
              setSortOrder("desc");
            }}
            className="text-xs font-bold text-slate-500 hover:text-blue-600 py-2.5"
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
        <p className="text-slate-500 text-center py-16">در حال بارگذاری...</p>
      ) : entries.length === 0 ? (
        <div className="py-20 text-center bg-slate-50 rounded-3xl border-2 border-dashed border-slate-100">
          <p className="text-slate-400 font-bold mb-4">
            هنوز رکوردی ثبت نشده است.
          </p>
          <button
            type="button"
            onClick={openCreate}
            className="text-blue-600 font-bold text-sm hover:underline"
          >
            اولین رکورد را اضافه کنید
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-100">
          <table className="w-full text-right min-w-[960px]">
            <thead>
              <tr className="bg-slate-50 text-slate-500 text-xs font-black uppercase tracking-wider border-b border-slate-100">
                <SortableTh
                  label="سال"
                  active={sortBy === "year"}
                  order={sortOrder}
                  onClick={() => toggleSort("year")}
                />
                <SortableTh
                  label="نقد و معادل نقد"
                  active={sortBy === "cashAndEquivalent"}
                  order={sortOrder}
                  onClick={() => toggleSort("cashAndEquivalent")}
                />
                <th className="py-4 px-4">موجودی کالا</th>
                <th className="py-4 px-4">مطالبات عملیاتی</th>
                <SortableTh
                  label="تسهیلات"
                  active={sortBy === "loan"}
                  order={sortOrder}
                  onClick={() => toggleSort("loan")}
                />
                <SortableTh
                  label="حقوق صاحبان سهام"
                  active={sortBy === "equity"}
                  order={sortOrder}
                  onClick={() => toggleSort("equity")}
                />
                <th className="py-4 pl-4 text-center">عملیات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {entries.map((entry) => (
                <tr
                  key={entry.id}
                  className="group hover:bg-slate-50/80 transition-colors"
                >
                  <td className="py-4 pr-4 font-black text-slate-800">
                    {toPersianDigits(entry.year)}
                  </td>
                  <td className="py-4 px-4 font-mono text-sm">
                    {formatNum(entry.cashAndEquivalent)}
                  </td>
                  <td className="py-4 px-4 font-mono text-sm">
                    {formatNum(entry.inventory)}
                  </td>
                  <td className="py-4 px-4 font-mono text-sm">
                    {formatNum(entry.operationalReceivables)}
                  </td>
                  <td className="py-4 px-4 font-mono text-sm">
                    {formatNum(entry.loan)}
                  </td>
                  <td className="py-4 px-4 font-mono text-sm font-bold text-emerald-600">
                    {formatNum(entry.equity)}
                  </td>
                  <td className="py-4 pl-4">
                    <div className="flex justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEdit(entry)}
                        className="w-9 h-9 flex items-center justify-center rounded-lg bg-slate-100 text-slate-500 hover:bg-blue-600 hover:text-white transition-all"
                        title="ویرایش"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(entry)}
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
        active ? "text-blue-600" : "text-slate-500 hover:text-slate-700"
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

const SectionHeader = ({
  title,
  subtitle,
}: {
  title: string;
  subtitle: string;
}) => (
  <div className="pb-2">
    <h3 className="text-2xl font-black text-slate-800 tracking-tight">
      {title}
    </h3>
    <p className="text-slate-400 text-sm mt-1">{subtitle}</p>
  </div>
);

const FormSection = ({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) => (
  <div className="space-y-4">
    <h4 className="text-sm font-black text-slate-700 border-r-4 border-blue-500 pr-3">
      {title}
    </h4>
    {children}
  </div>
);

const YearField = ({
  value,
  onChange,
}: {
  value: number;
  onChange: (v: string) => void;
}) => (
  <div className="space-y-2 group">
    <label className="text-xs font-black text-slate-500 mr-1 uppercase tracking-wider group-focus-within:text-blue-600 transition-colors">
      سال مالی
    </label>
    <input
      type="number"
      value={value || ""}
      onChange={(e) => onChange(e.target.value)}
      min={1300}
      max={1500}
      className="w-full max-w-xs bg-slate-50 border-2 border-slate-100 rounded-2xl px-5 py-4 outline-none focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all font-mono font-bold text-slate-900"
      placeholder="مثلاً ۱۴۰۳"
    />
  </div>
);

const InputField = ({
  label,
  value,
  onChange,
  color = "text-slate-900",
}: {
  label: string;
  value: number;
  onChange: (v: string) => void;
  color?: string;
}) => (
  <div className="space-y-2 group">
    <label className="text-xs font-black text-slate-500 mr-1 uppercase tracking-wider group-focus-within:text-blue-600 transition-colors leading-relaxed">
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
        میلیون ریال
      </span>
    </div>
  </div>
);

export default BsEntries;
