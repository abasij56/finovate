import React, { useCallback, useEffect, useState } from "react";
import { Building2, Plus } from "lucide-react";
import { firmsApi } from "../lib/api/firms.api";
import { Firm } from "../lib/api/firms.types";
import { industriesApi } from "../lib/api/industries.api";
import { Industry } from "../lib/api/industries.types";
import { ApiError } from "../lib/api/types";
import SearchableSelect from "./SearchableSelect";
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

type SortField = "name" | "symbol" | "firmCode" | "createdAt";
type ViewMode = "list" | "form";

interface FormState {
  firmCode: string;
  symbol: string;
  name: string;
  industryId: string;
}

const emptyForm = (): FormState => ({
  firmCode: "",
  symbol: "",
  name: "",
  industryId: "",
});

const conflictMessages: Record<string, string> = {
  "Firm code already exists": "کد شرکت تکراری است.",
  "Firm symbol already exists": "نماد شرکت تکراری است.",
  "Firm already exists": "این شرکت قبلاً ثبت شده است.",
  "Industry not found": "صنعت انتخاب‌شده یافت نشد.",
};

const AdminFirms: React.FC = () => {
  const [items, setItems] = useState<Firm[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [industries, setIndustries] = useState<Industry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>("list");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm());
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [filterIndustryId, setFilterIndustryId] = useState("");
  const [sortBy, setSortBy] = useState<SortField>("firmCode");
  const [sortOrder, setSortOrder] = useState<AdminSortOrder>("asc");

  const loadIndustries = useCallback(async () => {
    const result = await industriesApi.list({
      limit: 100,
      sortBy: "name",
      sortOrder: "asc",
    });
    setIndustries(result.items);
  }, []);

  const loadItems = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await firmsApi.list({
        search: search.trim() || undefined,
        industryId: filterIndustryId || undefined,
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
      setError(err instanceof ApiError ? err.message : "خطا در بارگذاری شرکت‌ها");
      setItems([]);
      setTotal(0);
      setTotalPages(1);
    } finally {
      setLoading(false);
    }
  }, [search, filterIndustryId, sortBy, sortOrder, page]);

  useEffect(() => {
    void loadIndustries().catch(() => undefined);
  }, [loadIndustries]);

  useEffect(() => {
    void loadItems();
  }, [loadItems]);

  useEffect(() => {
    setPage(1);
  }, [search, filterIndustryId, sortBy, sortOrder]);

  const industryOptions = industries.map((i) => ({
    value: i.id,
    label: i.indCode ? `${i.name} (${i.indCode})` : i.name,
  }));

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm());
    setFormError(null);
    setViewMode("form");
  };

  const openEdit = (item: Firm) => {
    setEditingId(item.id);
    setForm({
      firmCode: item.firmCode,
      symbol: item.symbol,
      name: item.name,
      industryId: item.industryId,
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
    const firmCode = form.firmCode.trim();
    const symbol = form.symbol.trim();
    const name = form.name.trim();
    if (!firmCode) {
      setFormError("کد شرکت (FirmCode) الزامی است.");
      return;
    }
    if (!symbol) {
      setFormError("نماد الزامی است.");
      return;
    }
    if (!name) {
      setFormError("نام شرکت الزامی است.");
      return;
    }
    if (!form.industryId) {
      setFormError("انتخاب صنعت الزامی است.");
      return;
    }

    setSaving(true);
    setFormError(null);
    try {
      const payload = {
        firmCode,
        symbol,
        name,
        industryId: form.industryId,
      };
      if (editingId) {
        await firmsApi.update(editingId, payload);
      } else {
        await firmsApi.create(payload);
      }
      setViewMode("list");
      setEditingId(null);
      await loadItems();
    } catch (err) {
      setFormError(
        err instanceof ApiError
          ? conflictMessages[err.message] ?? err.message
          : "خطا در ذخیره شرکت",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item: Firm) => {
    if (!confirm(`شرکت «${item.symbol} — ${item.name}» حذف شود؟`)) return;
    try {
      await firmsApi.remove(item.id);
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

  const columns: AdminTableColumn<Firm>[] = [
    {
      id: "firmCode",
      header: "کد",
      sortable: true,
      align: "left",
      className: "font-mono text-stone-600",
      cell: (item) => item.firmCode,
    },
    {
      id: "symbol",
      header: "نماد",
      sortable: true,
      className: "font-bold text-stone-800",
      cell: (item) => item.symbol,
    },
    {
      id: "name",
      header: "نام",
      sortable: true,
      className: "text-stone-700",
      cell: (item) => item.name,
    },
    {
      id: "industry",
      header: "صنعت",
      className: "text-stone-500",
      cell: (item) => (
        <>
          {item.industryName}
          {item.industryIndCode ? (
            <span className="text-stone-400 font-mono text-xs mr-1" dir="ltr">
              ({item.industryIndCode})
            </span>
          ) : null}
        </>
      ),
    },
  ];

  if (viewMode === "form") {
    return (
      <AdminFormShell
        title={editingId ? "ویرایش شرکت" : "ایجاد شرکت"}
        subtitle="کد شرکت (FirmCode) برای مچ اکسل؛ اتصال صنعت با UUID"
        onClose={cancelForm}
        onCancel={cancelForm}
        onSubmit={() => void handleSave()}
        saving={saving}
        error={formError}
      >
        <AdminFormGrid>
          <AdminFormField
            label="کد شرکت (FirmCode)"
            value={form.firmCode}
            onChange={(v) => setForm((p) => ({ ...p, firmCode: v }))}
            placeholder="مثلاً Sim-1"
            maxLength={50}
            dir="ltr"
            mono
          />
          <AdminFormField
            label="نماد"
            value={form.symbol}
            onChange={(v) => setForm((p) => ({ ...p, symbol: v }))}
            placeholder="مثلاً ساروج"
            maxLength={100}
          />
          <AdminFormField
            label="نام شرکت"
            value={form.name}
            onChange={(v) => setForm((p) => ({ ...p, name: v }))}
            placeholder="نام کامل شرکت"
            maxLength={300}
            className="md:col-span-2"
          />
          <AdminFormSelectField label="صنعت" className="md:col-span-2">
            <SearchableSelect
              value={form.industryId}
              onChange={(v) => setForm((p) => ({ ...p, industryId: v }))}
              options={industryOptions}
              placeholder="انتخاب صنعت"
              variant="form"
            />
          </AdminFormSelectField>
        </AdminFormGrid>
      </AdminFormShell>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-left-4">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 pb-4 border-b border-stone-100">
        <div>
          <h3 className="text-2xl font-black text-stone-800 tracking-tight flex items-center gap-2">
            <Building2 size={24} className="text-amber-600" />
            شرکت‌ها
          </h3>
          <p className="text-stone-400 text-sm mt-1">
            شرکت‌های بورسی (FirmDim) — جدا از حساب کاربری
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="bg-amber-600 text-white px-5 py-2.5 rounded-xl font-bold text-sm shadow-lg shadow-amber-100 flex items-center gap-2 hover:bg-amber-700 shrink-0"
        >
          <Plus size={16} />
          ایجاد شرکت
        </button>
      </div>

      <div className="flex flex-wrap items-end gap-4">
        <div className="flex flex-col gap-2">
          <label className="text-xs font-semibold text-stone-500">جستجو</label>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="کد، نماد یا نام..."
            className="w-56 h-9 bg-stone-50 border border-stone-200 rounded-lg px-3 text-sm outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500"
          />
        </div>
        <div className="flex flex-col gap-2 w-56">
          <label className="text-xs font-semibold text-stone-500">صنعت</label>
          <SearchableSelect
            value={filterIndustryId}
            onChange={setFilterIndustryId}
            options={industryOptions}
            allowEmpty
            emptyLabel="همه صنایع"
            placeholder="همه صنایع"
            variant="filter"
          />
        </div>
      </div>

      <AdminDataTable
        columns={columns}
        rows={items}
        rowKey={(item) => item.id}
        loading={loading}
        error={error}
        emptyTitle="شرکتی یافت نشد."
        emptyAction={
          <button
            type="button"
            onClick={openCreate}
            className="text-amber-600 font-bold text-sm hover:underline"
          >
            اولین شرکت را اضافه کنید
          </button>
        }
        sortBy={sortBy}
        sortOrder={sortOrder}
        onSort={toggleSort}
        page={page}
        totalPages={totalPages}
        total={total}
        onPageChange={setPage}
        minWidthClassName="min-w-[720px]"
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

export default AdminFirms;
