import React, { useCallback, useEffect, useState } from "react";
import { Calendar, Plus } from "lucide-react";
import { fiscalYearsApi } from "../lib/api/fiscal-years.api";
import { FiscalYear } from "../lib/api/fiscal-years.types";
import { ApiError } from "../lib/api/types";
import { toPersianDigits } from "../types";
import AdminDataTable, {
  ADMIN_PAGE_SIZE,
  AdminDeleteButton,
  AdminEditButton,
  AdminSortOrder,
  AdminTableColumn,
} from "./AdminDataTable";
import {
  AdminFormField,
  AdminFormGrid,
  AdminFormShell,
  adminFormControlClass,
} from "./AdminForm";

type SortField =
  | "title"
  | "shamsiYear"
  | "gregorianYear"
  | "gregorianDate"
  | "riskFreeRate"
  | "inflationRate"
  | "createdAt";
type ViewMode = "list" | "form";

interface FormState {
  title: string;
  shamsiYear: string;
  gregorianYear: string;
  gregorianDate: string;
  riskFreeRate: string;
  inflationRate: string;
}

const emptyForm = (): FormState => ({
  title: "",
  shamsiYear: "",
  gregorianYear: "",
  gregorianDate: "",
  riskFreeRate: "",
  inflationRate: "",
});

const formatRate = (value: number | null | undefined): string =>
  value === null || value === undefined ? "—" : String(value);

const parseOptionalRate = (
  raw: string,
): { ok: true; value: number | null } | { ok: false } => {
  const trimmed = raw.trim();
  if (!trimmed) return { ok: true, value: null };
  const n = Number(trimmed);
  if (!Number.isFinite(n)) return { ok: false };
  return { ok: true, value: n };
};

const conflictMessages: Record<string, string> = {
  "Fiscal year title already exists": "عنوان سال تکراری است.",
  "Shamsi year already exists": "سال شمسی تکراری است.",
  "Gregorian year already exists": "سال میلادی تکراری است.",
  "Gregorian date already exists": "تاریخ میلادی تکراری است.",
  "Fiscal year already exists": "این سال قبلاً ثبت شده است.",
};

const AdminFiscalYears: React.FC = () => {
  const [items, setItems] = useState<FiscalYear[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>("list");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm());
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<SortField>("shamsiYear");
  const [sortOrder, setSortOrder] = useState<AdminSortOrder>("desc");

  const loadItems = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fiscalYearsApi.list({
        search: search.trim() || undefined,
        sortBy,
        sortOrder,
        page,
        limit: ADMIN_PAGE_SIZE,
      });
      setItems(result.items);
      setTotal(result.total);
      setTotalPages(Math.max(result.totalPages, 1));
      if (result.totalPages > 0 && page > result.totalPages) {
        setPage(result.totalPages);
      }
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "خطا در بارگذاری سال‌ها",
      );
      setItems([]);
      setTotal(0);
      setTotalPages(1);
    } finally {
      setLoading(false);
    }
  }, [search, sortBy, sortOrder, page]);

  useEffect(() => {
    void loadItems();
  }, [loadItems]);

  useEffect(() => {
    setPage(1);
  }, [search, sortBy, sortOrder]);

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
      gregorianDate: item.gregorianDate ?? "",
      riskFreeRate:
        item.riskFreeRate === null || item.riskFreeRate === undefined
          ? ""
          : String(item.riskFreeRate),
      inflationRate:
        item.inflationRate === null || item.inflationRate === undefined
          ? ""
          : String(item.inflationRate),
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
    const gregorianDate = form.gregorianDate.trim();
    const riskFreeParsed = parseOptionalRate(form.riskFreeRate);
    const inflationParsed = parseOptionalRate(form.inflationRate);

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
    if (!/^\d{4}-\d{2}-\d{2}$/.test(gregorianDate)) {
      setFormError("تاریخ میلادی کامل الزامی است (مثل 2026-03-20).");
      return;
    }
    if (!riskFreeParsed.ok) {
      setFormError("نرخ بدون ریسک معتبر نیست.");
      return;
    }
    if (!inflationParsed.ok) {
      setFormError("نرخ تورم معتبر نیست.");
      return;
    }

    setSaving(true);
    setFormError(null);
    try {
      const payload = {
        title,
        shamsiYear,
        gregorianYear,
        gregorianDate,
        riskFreeRate: riskFreeParsed.value,
        inflationRate: inflationParsed.value,
      };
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

  const toggleSort = (field: string) => {
    const next = field as SortField;
    if (sortBy === next) {
      setSortOrder((o) => (o === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(next);
      setSortOrder(next === "title" ? "asc" : "desc");
    }
  };

  const defaultSortActive =
    sortBy === "shamsiYear" && sortOrder === "desc" && !search;

  const columns: AdminTableColumn<FiscalYear>[] = [
    {
      id: "title",
      header: "عنوان",
      sortable: true,
      className: "font-bold text-stone-800",
      cell: (item) => item.title,
    },
    {
      id: "shamsiYear",
      header: "سال شمسی",
      sortable: true,
      className: "font-mono text-stone-700",
      cell: (item) => toPersianDigits(item.shamsiYear),
    },
    {
      id: "gregorianYear",
      header: "سال میلادی",
      sortable: true,
      align: "left",
      className: "font-mono text-stone-600",
      cell: (item) => item.gregorianYear,
    },
    {
      id: "gregorianDate",
      header: "تاریخ میلادی",
      sortable: true,
      align: "left",
      className: "font-mono text-stone-600",
      cell: (item) =>
        item.gregorianDate ?? (
          <span className="text-amber-600 font-sans text-xs">تکمیل نشده</span>
        ),
    },
    {
      id: "riskFreeRate",
      header: "RiskFree",
      sortable: true,
      align: "left",
      className: "font-mono text-stone-600",
      cell: (item) => formatRate(item.riskFreeRate),
    },
    {
      id: "inflationRate",
      header: "تورم",
      sortable: true,
      align: "left",
      className: "font-mono text-stone-600",
      cell: (item) => formatRate(item.inflationRate),
    },
  ];

  if (viewMode === "form") {
    return (
      <AdminFormShell
        title={editingId ? "ویرایش سال" : "ایجاد سال"}
        subtitle="عنوان، سال شمسی و تاریخ میلادی کامل (DateCode) باید یکتا باشند"
        onClose={cancelForm}
        onCancel={cancelForm}
        onSubmit={() => void handleSave()}
        saving={saving}
        error={formError}
      >
        <AdminFormGrid>
          <AdminFormField
            label="عنوان"
            value={form.title}
            onChange={(v) => setForm((p) => ({ ...p, title: v }))}
            placeholder="مثلاً سال ۱۴۰۵"
            className="md:col-span-2"
          />
          <AdminFormField
            label="سال شمسی"
            value={form.shamsiYear}
            onChange={(v) => setForm((p) => ({ ...p, shamsiYear: v }))}
            placeholder="۱۴۰۵"
            type="number"
            min={1300}
            max={1500}
          />
          <AdminFormField
            label="سال میلادی"
            value={form.gregorianYear}
            onChange={(v) => setForm((p) => ({ ...p, gregorianYear: v }))}
            placeholder="۲۰۲۶"
            type="number"
            min={1900}
            max={2200}
          />
          <div className="space-y-1.5 md:col-span-2">
            <label className="block text-xs font-bold text-stone-500 mr-0.5">
              تاریخ میلادی کامل (DateCode)
            </label>
            <input
              type="date"
              value={form.gregorianDate}
              onChange={(e) =>
                setForm((p) => ({ ...p, gregorianDate: e.target.value }))
              }
              className={adminFormControlClass}
              dir="ltr"
            />
          </div>
          <AdminFormField
            label="نرخ بدون ریسک (RiskFreeRate)"
            value={form.riskFreeRate}
            onChange={(v) => setForm((p) => ({ ...p, riskFreeRate: v }))}
            placeholder="مثلاً 0.345"
            mono
            dir="ltr"
            hint="اعشار مطابق شیت Rates اکسل"
          />
          <AdminFormField
            label="تورم (Inflation)"
            value={form.inflationRate}
            onChange={(v) => setForm((p) => ({ ...p, inflationRate: v }))}
            placeholder="مثلاً 0.5"
            mono
            dir="ltr"
            hint="اعشار مطابق شیت Rates اکسل"
          />
        </AdminFormGrid>
      </AdminFormShell>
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

      <AdminDataTable
        columns={columns}
        rows={items}
        rowKey={(item) => item.id}
        loading={loading}
        error={error}
        emptyTitle={
          search ? "سالی با این عنوان یافت نشد." : "هنوز سالی ثبت نشده است."
        }
        emptyAction={
          !search ? (
            <button
              type="button"
              onClick={openCreate}
              className="text-amber-600 font-bold text-sm hover:underline"
            >
              اولین سال را اضافه کنید
            </button>
          ) : undefined
        }
        sortBy={sortBy}
        sortOrder={sortOrder}
        onSort={toggleSort}
        page={page}
        totalPages={totalPages}
        total={total}
        onPageChange={setPage}
        minWidthClassName="min-w-[920px]"
        actions={(item) => (
          <>
            <AdminEditButton onClick={() => openEdit(item)} />
            <AdminDeleteButton onClick={() => void handleDelete(item)} />
          </>
        )}
      />
    </div>
  );
};

export default AdminFiscalYears;
