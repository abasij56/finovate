import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Landmark, Plus } from "lucide-react";
import { firmEquityValueApi } from "../lib/api/firm-equity-value.api";
import { FirmEquityValue } from "../lib/api/firm-equity-value.types";
import { firmsApi } from "../lib/api/firms.api";
import { Firm } from "../lib/api/firms.types";
import { fiscalYearsApi } from "../lib/api/fiscal-years.api";
import { FiscalYear } from "../lib/api/fiscal-years.types";
import { ApiError } from "../lib/api/types";
import { toPersianDigits } from "../types";
import { SearchableSelect } from "./SearchableSelect";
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
  AdminFormSelectField,
  AdminFormShell,
} from "./AdminForm";

type SortField = "equityValue" | "createdAt";
type ViewMode = "list" | "form";

interface FormState {
  firmId: string;
  fiscalYearId: string;
  equityValue: string;
}

const emptyForm = (): FormState => ({
  firmId: "",
  fiscalYearId: "",
  equityValue: "",
});

const conflictMessages: Record<string, string> = {
  "Equity value for this firm and year already exists":
    "برای این شرکت و سال قبلاً ارزش حقوق مالکانه ثبت شده است.",
  "Firm not found": "شرکت انتخاب‌شده یافت نشد.",
  "Fiscal year not found": "سال انتخاب‌شده یافت نشد.",
};

const formatValue = (n: number) =>
  new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 2,
  }).format(n);

const AdminFirmEquityValue: React.FC = () => {
  const [items, setItems] = useState<FirmEquityValue[]>([]);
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

  const [firms, setFirms] = useState<Firm[]>([]);
  const [years, setYears] = useState<FiscalYear[]>([]);
  const [search, setSearch] = useState("");
  const [filterFirmId, setFilterFirmId] = useState("");
  const [filterYearId, setFilterYearId] = useState("");
  const [sortBy, setSortBy] = useState<SortField>("equityValue");
  const [sortOrder, setSortOrder] = useState<AdminSortOrder>("desc");

  useEffect(() => {
    void (async () => {
      try {
        const [firmRes, yearRes] = await Promise.all([
          firmsApi.list({ limit: 200, sortBy: "firmCode", sortOrder: "asc" }),
          fiscalYearsApi.list({
            limit: 100,
            sortBy: "shamsiYear",
            sortOrder: "desc",
          }),
        ]);
        setFirms(firmRes.items);
        setYears(yearRes.items);
      } catch {
        /* filters stay empty */
      }
    })();
  }, []);

  const firmOptions = useMemo(
    () =>
      firms.map((f) => ({
        value: f.id,
        label: `${f.firmCode} — ${f.symbol}`,
      })),
    [firms],
  );

  const yearOptions = useMemo(
    () =>
      years.map((y) => ({
        value: y.id,
        label: `${y.title} (${y.gregorianDate ?? y.shamsiYear})`,
      })),
    [years],
  );

  const loadItems = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await firmEquityValueApi.list({
        search: search.trim() || undefined,
        firmId: filterFirmId || undefined,
        fiscalYearId: filterYearId || undefined,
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
        err instanceof ApiError
          ? err.message
          : "خطا در بارگذاری ارزش حقوق مالکانه",
      );
      setItems([]);
      setTotal(0);
      setTotalPages(1);
    } finally {
      setLoading(false);
    }
  }, [search, filterFirmId, filterYearId, sortBy, sortOrder, page]);

  useEffect(() => {
    void loadItems();
  }, [loadItems]);

  useEffect(() => {
    setPage(1);
  }, [search, filterFirmId, filterYearId, sortBy, sortOrder]);

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm());
    setFormError(null);
    setViewMode("form");
  };

  const openEdit = (item: FirmEquityValue) => {
    setEditingId(item.id);
    setForm({
      firmId: item.firmId,
      fiscalYearId: item.fiscalYearId,
      equityValue: String(item.equityValue),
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
    const equityValue = Number(form.equityValue);
    if (!form.firmId) {
      setFormError("انتخاب شرکت الزامی است.");
      return;
    }
    if (!form.fiscalYearId) {
      setFormError("انتخاب سال الزامی است.");
      return;
    }
    if (!Number.isFinite(equityValue)) {
      setFormError("مقدار معتبر نیست.");
      return;
    }

    setSaving(true);
    setFormError(null);
    try {
      const payload = {
        firmId: form.firmId,
        fiscalYearId: form.fiscalYearId,
        equityValue,
      };
      if (editingId) {
        await firmEquityValueApi.update(editingId, payload);
      } else {
        await firmEquityValueApi.create(payload);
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

  const handleDelete = async (item: FirmEquityValue) => {
    if (
      !confirm(
        `ارزش «${item.firmCode}» / ${item.fiscalYearTitle} حذف شود؟`,
      )
    ) {
      return;
    }
    try {
      await firmEquityValueApi.remove(item.id);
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
      setSortOrder("desc");
    }
  };

  const defaultFilters =
    !search &&
    !filterFirmId &&
    !filterYearId &&
    sortBy === "equityValue" &&
    sortOrder === "desc";

  const columns: AdminTableColumn<FirmEquityValue>[] = [
    {
      id: "firm",
      header: "شرکت",
      className: "font-bold text-stone-800 whitespace-nowrap",
      cell: (item) => `${item.firmCode} · ${item.firmSymbol}`,
    },
    {
      id: "year",
      header: "سال",
      className: "font-mono text-stone-700 whitespace-nowrap",
      cell: (item) => toPersianDigits(item.shamsiYear),
    },
    {
      id: "date",
      header: "تاریخ",
      align: "left",
      className: "font-mono text-stone-600",
      cell: (item) => item.gregorianDate ?? "—",
    },
    {
      id: "equityValue",
      header: "EquityValue",
      sortable: true,
      align: "left",
      className: "font-mono text-stone-800",
      cell: (item) => formatValue(item.equityValue),
    },
  ];

  if (viewMode === "form") {
    return (
      <AdminFormShell
        title={
          editingId
            ? "ویرایش ارزش حقوق مالکانه"
            : "ایجاد ارزش حقوق مالکانه"
        }
        subtitle="دادهٔ بازار شیت EquityValue — یک مقدار به ازای هر شرکت و سال"
        onClose={cancelForm}
        onCancel={cancelForm}
        onSubmit={() => void handleSave()}
        saving={saving}
        error={formError}
      >
        <AdminFormGrid>
          <AdminFormSelectField label="شرکت" className="md:col-span-2">
            <SearchableSelect
              value={form.firmId}
              onChange={(v) => setForm((p) => ({ ...p, firmId: v }))}
              options={firmOptions}
              placeholder="انتخاب شرکت"
              variant="form"
            />
          </AdminFormSelectField>
          <AdminFormSelectField label="سال" className="md:col-span-2">
            <SearchableSelect
              value={form.fiscalYearId}
              onChange={(v) => setForm((p) => ({ ...p, fiscalYearId: v }))}
              options={yearOptions}
              placeholder="انتخاب سال"
              variant="form"
            />
          </AdminFormSelectField>
          <AdminFormField
            label="EquityValue"
            value={form.equityValue}
            onChange={(v) => setForm((p) => ({ ...p, equityValue: v }))}
            placeholder="مثلاً 69644336862093"
            mono
            dir="ltr"
            className="md:col-span-2"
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
            <Landmark size={24} className="text-amber-600" />
            ارزش حقوق مالکانه
          </h3>
          <p className="text-stone-400 text-sm mt-1">
            دادهٔ بازار از شیت EquityValue اکسل
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="bg-amber-600 text-white px-5 py-2.5 rounded-xl font-bold text-sm shadow-lg shadow-amber-100 flex items-center gap-2 hover:bg-amber-700 transition-all shrink-0"
        >
          <Plus size={16} />
          ایجاد ردیف
        </button>
      </div>

      <div className="flex flex-wrap items-end gap-4">
        <div className="flex flex-col gap-2">
          <label className="text-xs font-semibold text-stone-500">
            جستجوی شرکت
          </label>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="کد / نماد / نام..."
            className="w-56 h-9 bg-stone-50 border border-stone-200 rounded-lg px-3 text-sm outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500"
          />
        </div>
        <div className="flex flex-col gap-2 w-56">
          <label className="text-xs font-semibold text-stone-500">شرکت</label>
          <SearchableSelect
            value={filterFirmId}
            onChange={setFilterFirmId}
            options={firmOptions}
            placeholder="همه شرکت‌ها"
            variant="filter"
            allowEmpty
            emptyLabel="همه شرکت‌ها"
          />
        </div>
        <div className="flex flex-col gap-2 w-56">
          <label className="text-xs font-semibold text-stone-500">سال</label>
          <SearchableSelect
            value={filterYearId}
            onChange={setFilterYearId}
            options={yearOptions}
            placeholder="همه سال‌ها"
            variant="filter"
            allowEmpty
            emptyLabel="همه سال‌ها"
          />
        </div>
        {!defaultFilters && (
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setFilterFirmId("");
              setFilterYearId("");
              setSortBy("equityValue");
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
        emptyTitle="ردیفی یافت نشد."
        emptyAction={
          <button
            type="button"
            onClick={openCreate}
            className="text-amber-600 font-bold text-sm hover:underline"
          >
            اولین ردیف را اضافه کنید
          </button>
        }
        sortBy={sortBy}
        sortOrder={sortOrder}
        onSort={toggleSort}
        page={page}
        totalPages={totalPages}
        total={total}
        onPageChange={setPage}
        minWidthClassName="min-w-[800px]"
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

export default AdminFirmEquityValue;
