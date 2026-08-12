import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Scale, Plus } from "lucide-react";
import { firmBalanceSheetApi } from "../lib/api/firm-balance-sheet.api";
import { FirmBalanceSheetEntry } from "../lib/api/firm-balance-sheet.types";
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

type SortField =
  | "accountTitle"
  | "layer1"
  | "layer2"
  | "layer3"
  | "value"
  | "createdAt";
type ViewMode = "list" | "form";

interface FormState {
  firmId: string;
  fiscalYearId: string;
  accountTitle: string;
  layer1: string;
  layer2: string;
  layer3: string;
  value: string;
}

const emptyForm = (): FormState => ({
  firmId: "",
  fiscalYearId: "",
  accountTitle: "",
  layer1: "",
  layer2: "",
  layer3: "",
  value: "",
});

const conflictMessages: Record<string, string> = {
  "Balance sheet line for this firm, year and account hierarchy already exists":
    "برای این شرکت، سال و سلسله‌مراتب سرفصل قبلاً ردیف ثبت شده است.",
  "Firm not found": "شرکت انتخاب‌شده یافت نشد.",
  "Fiscal year not found": "سال انتخاب‌شده یافت نشد.",
};

const formatValue = (n: number) =>
  new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 2,
  }).format(n);

const AdminFirmBalanceSheet: React.FC = () => {
  const [items, setItems] = useState<FirmBalanceSheetEntry[]>([]);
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
  const [layer1Options, setLayer1Options] = useState<string[]>([]);
  const [layer2Options, setLayer2Options] = useState<string[]>([]);
  const [layer3Options, setLayer3Options] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [filterFirmId, setFilterFirmId] = useState("");
  const [filterYearId, setFilterYearId] = useState("");
  const [filterLayer1, setFilterLayer1] = useState("");
  const [filterLayer2, setFilterLayer2] = useState("");
  const [filterLayer3, setFilterLayer3] = useState("");
  const [sortBy, setSortBy] = useState<SortField>("accountTitle");
  const [sortOrder, setSortOrder] = useState<AdminSortOrder>("asc");

  useEffect(() => {
    void (async () => {
      try {
        const [firmRes, yearRes, filterOpts] = await Promise.all([
          firmsApi.list({ limit: 200, sortBy: "firmCode", sortOrder: "asc" }),
          fiscalYearsApi.list({
            limit: 100,
            sortBy: "shamsiYear",
            sortOrder: "desc",
          }),
          firmBalanceSheetApi.filterOptions(),
        ]);
        setFirms(firmRes.items);
        setYears(yearRes.items);
        setLayer1Options(filterOpts.layer1);
        setLayer2Options(filterOpts.layer2);
        setLayer3Options(filterOpts.layer3);
      } catch {
        /* list filters stay empty */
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

  const layerSelectOptions = (values: string[]) =>
    values.map((v) => ({ value: v, label: v }));

  const loadItems = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await firmBalanceSheetApi.list({
        search: search.trim() || undefined,
        firmId: filterFirmId || undefined,
        fiscalYearId: filterYearId || undefined,
        layer1: filterLayer1 || undefined,
        layer2: filterLayer2 || undefined,
        layer3: filterLayer3 || undefined,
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
          : "خطا در بارگذاری ترازنامه شرکت‌ها",
      );
      setItems([]);
      setTotal(0);
      setTotalPages(1);
    } finally {
      setLoading(false);
    }
  }, [
    search,
    filterFirmId,
    filterYearId,
    filterLayer1,
    filterLayer2,
    filterLayer3,
    sortBy,
    sortOrder,
    page,
  ]);

  useEffect(() => {
    void loadItems();
  }, [loadItems]);

  useEffect(() => {
    setPage(1);
  }, [
    search,
    filterFirmId,
    filterYearId,
    filterLayer1,
    filterLayer2,
    filterLayer3,
    sortBy,
    sortOrder,
  ]);

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm());
    setFormError(null);
    setViewMode("form");
  };

  const openEdit = (item: FirmBalanceSheetEntry) => {
    setEditingId(item.id);
    setForm({
      firmId: item.firmId,
      fiscalYearId: item.fiscalYearId,
      accountTitle: item.accountTitle,
      layer1: item.layer1,
      layer2: item.layer2,
      layer3: item.layer3,
      value: String(item.value),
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
    const accountTitle = form.accountTitle.trim();
    const layer1 = form.layer1.trim();
    const layer2 = form.layer2.trim();
    const layer3 = form.layer3.trim();
    const value = Number(form.value);

    if (!form.firmId) {
      setFormError("انتخاب شرکت الزامی است.");
      return;
    }
    if (!form.fiscalYearId) {
      setFormError("انتخاب سال الزامی است.");
      return;
    }
    if (!accountTitle || !layer1 || !layer2 || !layer3) {
      setFormError("سرفصل و لایه‌ها الزامی هستند.");
      return;
    }
    if (!Number.isFinite(value)) {
      setFormError("مقدار معتبر نیست.");
      return;
    }

    setSaving(true);
    setFormError(null);
    try {
      const payload = {
        firmId: form.firmId,
        fiscalYearId: form.fiscalYearId,
        accountTitle,
        layer1,
        layer2,
        layer3,
        value,
      };
      if (editingId) {
        await firmBalanceSheetApi.update(editingId, payload);
      } else {
        await firmBalanceSheetApi.create(payload);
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

  const handleDelete = async (item: FirmBalanceSheetEntry) => {
    if (
      !confirm(
        `ردیف «${item.accountTitle}» برای ${item.firmCode} / ${item.fiscalYearTitle} حذف شود؟`,
      )
    ) {
      return;
    }
    try {
      await firmBalanceSheetApi.remove(item.id);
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
      setSortOrder("asc");
    }
  };

  const defaultFilters =
    !search &&
    !filterFirmId &&
    !filterYearId &&
    !filterLayer1 &&
    !filterLayer2 &&
    !filterLayer3 &&
    sortBy === "accountTitle" &&
    sortOrder === "asc";

  const columns: AdminTableColumn<FirmBalanceSheetEntry>[] = [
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
      id: "accountTitle",
      header: "سرفصل",
      sortable: true,
      className: "text-stone-800",
      cell: (item) => item.accountTitle,
    },
    {
      id: "layer1",
      header: "لایه ۱",
      sortable: true,
      className: "text-stone-600 text-xs",
      cell: (item) => item.layer1,
    },
    {
      id: "layer2",
      header: "لایه ۲",
      sortable: true,
      className: "text-stone-600 text-xs",
      cell: (item) => item.layer2,
    },
    {
      id: "layer3",
      header: "لایه ۳",
      sortable: true,
      className: "text-stone-600 text-xs",
      cell: (item) => item.layer3,
    },
    {
      id: "value",
      header: "مقدار",
      sortable: true,
      align: "left",
      className: "font-mono text-stone-800",
      cell: (item) => formatValue(item.value),
    },
  ];

  if (viewMode === "form") {
    return (
      <AdminFormShell
        title={editingId ? "ویرایش ردیف ترازنامه" : "ایجاد ردیف ترازنامه"}
        subtitle="دادهٔ بازار شرکت بورسی (شیت BalanceSheet) — جدا از ترازنامه کاربر"
        onClose={cancelForm}
        onCancel={cancelForm}
        onSubmit={() => void handleSave()}
        saving={saving}
        error={formError}
        maxWidthClassName="max-w-4xl"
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
            label="سرفصل"
            value={form.accountTitle}
            onChange={(v) => setForm((p) => ({ ...p, accountTitle: v }))}
            placeholder="مثلاً موجودی نقد"
            className="md:col-span-2"
          />
          <AdminFormField
            label="لایه ۱"
            value={form.layer1}
            onChange={(v) => setForm((p) => ({ ...p, layer1: v }))}
            placeholder="مثلاً دارایی"
          />
          <AdminFormField
            label="لایه ۲"
            value={form.layer2}
            onChange={(v) => setForm((p) => ({ ...p, layer2: v }))}
            placeholder="مثلاً دارایی جاری"
          />
          <AdminFormField
            label="لایه ۳"
            value={form.layer3}
            onChange={(v) => setForm((p) => ({ ...p, layer3: v }))}
            placeholder="مثلاً وجوه نقد"
          />
          <AdminFormField
            label="مقدار (Bsvalue)"
            value={form.value}
            onChange={(v) => setForm((p) => ({ ...p, value: v }))}
            placeholder="510570"
            mono
            dir="ltr"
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
            <Scale size={24} className="text-amber-600" />
            ترازنامه شرکت‌ها
          </h3>
          <p className="text-stone-400 text-sm mt-1">
            دادهٔ بازار از شیت BalanceSheet اکسل (نه ترازنامه کاربر)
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
          <label className="text-xs font-semibold text-stone-500">سرفصل</label>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="جستجو در سرفصل..."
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
        <div className="flex flex-col gap-2 w-48">
          <label className="text-xs font-semibold text-stone-500">لایه ۱</label>
          <SearchableSelect
            value={filterLayer1}
            onChange={setFilterLayer1}
            options={layerSelectOptions(layer1Options)}
            placeholder="همه"
            variant="filter"
            allowEmpty
            emptyLabel="همه"
          />
        </div>
        <div className="flex flex-col gap-2 w-52">
          <label className="text-xs font-semibold text-stone-500">لایه ۲</label>
          <SearchableSelect
            value={filterLayer2}
            onChange={setFilterLayer2}
            options={layerSelectOptions(layer2Options)}
            placeholder="همه"
            variant="filter"
            allowEmpty
            emptyLabel="همه"
          />
        </div>
        <div className="flex flex-col gap-2 w-56">
          <label className="text-xs font-semibold text-stone-500">لایه ۳</label>
          <SearchableSelect
            value={filterLayer3}
            onChange={setFilterLayer3}
            options={layerSelectOptions(layer3Options)}
            placeholder="همه"
            variant="filter"
            allowEmpty
            emptyLabel="همه"
          />
        </div>
        {!defaultFilters && (
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setFilterFirmId("");
              setFilterYearId("");
              setFilterLayer1("");
              setFilterLayer2("");
              setFilterLayer3("");
              setSortBy("accountTitle");
              setSortOrder("asc");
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
        minWidthClassName="min-w-[1100px]"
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

export default AdminFirmBalanceSheet;
