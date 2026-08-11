import React, { useCallback, useEffect, useState } from "react";
import { ArrowUpDown, Calendar, Pencil, Plus, Trash2, X } from "lucide-react";
import { fiscalYearsApi } from "../lib/api/fiscal-years.api";
import { FiscalYear } from "../lib/api/fiscal-years.types";
import { ApiError } from "../lib/api/types";
import { toPersianDigits } from "../types";

type SortField = "title" | "shamsiYear" | "gregorianYear" | "createdAt";
type SortOrder = "asc" | "desc";
type ViewMode = "list" | "form";

interface FormState {
  title: string;
  shamsiYear: string;
  gregorianYear: string;
}

const emptyForm = (): FormState => ({
  title: "",
  shamsiYear: "",
  gregorianYear: "",
});

const conflictMessages: Record<string, string> = {
  "Fiscal year title already exists": "عنوان سال تکراری است.",
  "Shamsi year already exists": "سال شمسی تکراری است.",
  "Gregorian year already exists": "سال میلادی تکراری است.",
  "Fiscal year already exists": "این سال قبلاً ثبت شده است.",
};

const AdminFiscalYears: React.FC = () => {
  const [items, setItems] = useState<FiscalYear[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>("list");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm());
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<SortField>("shamsiYear");
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc");

  const loadItems = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fiscalYearsApi.list({
        search: search.trim() || undefined,
        sortBy,
        sortOrder,
        limit: 100,
      });
      setItems(result.items);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "خطا در بارگذاری سال‌ها",
      );
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [search, sortBy, sortOrder]);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm());
    setFormError(null);
    setViewMode("form");
  };

  const openEdit = (item: FiscalYear) => {
    setEditingId(item.id);
    setForm({
      title: item.title,
      shamsiYear: String(item.shamsiYear),
      gregorianYear: String(item.gregorianYear),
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
    const title = form.title.trim();
    const shamsiYear = parseInt(form.shamsiYear, 10);
    const gregorianYear = parseInt(form.gregorianYear, 10);

    if (!title) {
      setFormError("عنوان الزامی است.");
      return;
    }
    if (Number.isNaN(shamsiYear) || shamsiYear < 1300 || shamsiYear > 1500) {
      setFormError("سال شمسی باید بین ۱۳۰۰ تا ۱۵۰۰ باشد.");
      return;
    }
    if (Number.isNaN(gregorianYear) || gregorianYear < 1900 || gregorianYear > 2200) {
      setFormError("سال میلادی باید بین ۱۹۰۰ تا ۲۲۰۰ باشد.");
      return;
    }

    setSaving(true);
    setFormError(null);
    try {
      const payload = { title, shamsiYear, gregorianYear };
      if (editingId) {
        await fiscalYearsApi.update(editingId, payload);
      } else {
        await fiscalYearsApi.create(payload);
      }
      setViewMode("list");
      setEditingId(null);
      await loadItems();
    } catch (err) {
      setFormError(
        err instanceof ApiError
          ? conflictMessages[err.message] ?? err.message
          : "خطا در ذخیره سال",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item: FiscalYear) => {
    if (!confirm(`«${item.title}» حذف شود؟`)) return;
    try {
      await fiscalYearsApi.remove(item.id);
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
      setSortOrder(field === "title" ? "asc" : "desc");
    }
  };

  const defaultSortActive =
    sortBy === "shamsiYear" && sortOrder === "desc" && !search;

  if (viewMode === "form") {
    return (
      <div className="space-y-8 animate-in fade-in slide-in-from-left-4">
        <div className="flex justify-between items-center pb-4 border-b border-stone-100">
          <div>
            <h3 className="text-2xl font-black text-stone-800 tracking-tight">
              {editingId ? "ویرایش سال" : "ایجاد سال"}
            </h3>
            <p className="text-stone-400 text-sm mt-1">
              عنوان، سال شمسی و سال میلادی باید یکتا باشند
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
          <FormField
            label="عنوان"
            value={form.title}
            onChange={(v) => setForm((p) => ({ ...p, title: v }))}
            placeholder="مثلاً سال ۱۴۰۵"
            className="md:col-span-2"
          />
          <FormField
            label="تاریخ شمسی"
            value={form.shamsiYear}
            onChange={(v) => setForm((p) => ({ ...p, shamsiYear: v }))}
            placeholder="۱۴۰۵"
            type="number"
            min={1300}
            max={1500}
          />
          <FormField
            label="تاریخ میلادی"
            value={form.gregorianYear}
            onChange={(v) => setForm((p) => ({ ...p, gregorianYear: v }))}
            placeholder="۲۰۲۶"
            type="number"
            min={1900}
            max={2200}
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
            <Calendar size={24} className="text-amber-600" />
            سال‌ها
          </h3>
          <p className="text-stone-400 text-sm mt-1">
            مدیریت سال‌های مالی سامانه
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="bg-amber-600 text-white px-5 py-2.5 rounded-xl font-bold text-sm shadow-lg shadow-amber-100 flex items-center gap-2 hover:bg-amber-700 transition-all shrink-0"
        >
          <Plus size={16} />
          ایجاد سال
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <div className="flex flex-col gap-2">
          <label
            htmlFor="fiscal-year-title-filter"
            className="text-xs font-semibold text-stone-500"
          >
            فیلتر عنوان
          </label>
          <input
            id="fiscal-year-title-filter"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="جستجو در عنوان..."
            className="w-56 h-9 bg-stone-50 border border-stone-200 rounded-lg px-3 text-sm outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500"
          />
        </div>
        {!defaultSortActive && (
          <button
            type="button"
            onClick={() => {
              setSearch("");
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
            {search ? "سالی با این عنوان یافت نشد." : "هنوز سالی ثبت نشده است."}
          </p>
          {!search && (
            <button
              type="button"
              onClick={openCreate}
              className="text-amber-600 font-bold text-sm hover:underline"
            >
              اولین سال را اضافه کنید
            </button>
          )}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-stone-100">
          <table className="w-full text-right min-w-[640px]">
            <thead>
              <tr className="bg-stone-50 text-stone-500 text-xs font-black uppercase tracking-wider border-b border-stone-100">
                <SortableTh
                  label="عنوان"
                  active={sortBy === "title"}
                  order={sortOrder}
                  onClick={() => toggleSort("title")}
                />
                <SortableTh
                  label="سال شمسی"
                  active={sortBy === "shamsiYear"}
                  order={sortOrder}
                  onClick={() => toggleSort("shamsiYear")}
                />
                <SortableTh
                  label="سال میلادی"
                  active={sortBy === "gregorianYear"}
                  order={sortOrder}
                  onClick={() => toggleSort("gregorianYear")}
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
                    {item.title}
                  </td>
                  <td className="py-4 px-4 font-mono text-sm">
                    {toPersianDigits(item.shamsiYear)}
                  </td>
                  <td className="py-4 px-4 font-mono text-sm" dir="ltr">
                    {item.gregorianYear}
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

const FormField = ({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  min,
  max,
  className = "",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
  min?: number;
  max?: number;
  className?: string;
}) => (
  <div className={`space-y-2 ${className}`}>
    <label className="text-xs font-black text-stone-500 mr-1 uppercase tracking-wider">
      {label}
    </label>
    <input
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      min={min}
      max={max}
      className="w-full h-11 bg-stone-50 border-2 border-stone-100 rounded-2xl px-5 outline-none focus:ring-4 focus:ring-amber-500/10 focus:border-amber-500 transition-all font-bold text-stone-900"
    />
  </div>
);

export default AdminFiscalYears;
