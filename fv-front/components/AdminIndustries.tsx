import React, { useCallback, useEffect, useState } from "react";
import { Factory, Plus } from "lucide-react";
import { industriesApi } from "../lib/api/industries.api";
import { Industry } from "../lib/api/industries.types";
import { ApiError } from "../lib/api/types";
import AdminDataTable, {
  ADMIN_PAGE_SIZE,
  AdminDeleteButton,
  AdminEditButton,
  AdminSortOrder,
  AdminTableColumn,
} from "./AdminDataTable";
import { AdminFormField, AdminFormGrid, AdminFormShell } from "./AdminForm";

type SortField = "name" | "indCode" | "createdAt";
type ViewMode = "list" | "form";

const AdminIndustries: React.FC = () => {
  const [items, setItems] = useState<Industry[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>("list");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [indCode, setIndCode] = useState("");
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<SortField>("name");
  const [sortOrder, setSortOrder] = useState<AdminSortOrder>("asc");

  const loadItems = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await industriesApi.list({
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
        err instanceof ApiError ? err.message : "خطا در بارگذاری صنایع",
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
    setIndCode("");
    setName("");
    setFormError(null);
    setViewMode("form");
  };

  const openEdit = (item: Industry) => {
    setEditingId(item.id);
    setIndCode(item.indCode ?? "");
    setName(item.name);
    setFormError(null);
    setViewMode("form");
  };

  const cancelForm = () => {
    setViewMode("list");
    setEditingId(null);
    setFormError(null);
  };

  const handleSave = async () => {
    const trimmedName = name.trim();
    const trimmedCode = indCode.trim();
    if (!trimmedCode) {
      setFormError("کد صنعت (IndCode) الزامی است.");
      return;
    }
    if (!trimmedName) {
      setFormError("نام صنعت الزامی است.");
      return;
    }

    setSaving(true);
    setFormError(null);
    try {
      const payload = { indCode: trimmedCode, name: trimmedName };
      if (editingId) {
        await industriesApi.update(editingId, payload);
      } else {
        await industriesApi.create(payload);
      }
      setViewMode("list");
      setEditingId(null);
      await loadItems();
    } catch (err) {
      setFormError(
        err instanceof ApiError
          ? err.message === "Industry name already exists"
            ? "نام صنعت تکراری است."
            : err.message === "Industry indCode already exists"
              ? "کد صنعت تکراری است."
              : err.message
          : "خطا در ذخیره صنعت",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item: Industry) => {
    if (!confirm(`صنعت «${item.name}» حذف شود؟`)) return;
    try {
      await industriesApi.remove(item.id);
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

  const formatDate = (iso: string) =>
    new Intl.DateTimeFormat("fa-IR", {
      year: "numeric",
      month: "short",
      day: "numeric",
    }).format(new Date(iso));

  const columns: AdminTableColumn<Industry>[] = [
    {
      id: "indCode",
      header: "کد (IndCode)",
      sortable: true,
      align: "left",
      className: "font-mono text-stone-600",
      cell: (item) =>
        item.indCode ?? (
          <span className="text-amber-600 font-sans text-xs">تکمیل نشده</span>
        ),
    },
    {
      id: "name",
      header: "نام صنعت",
      sortable: true,
      className: "font-bold text-stone-800",
      cell: (item) => item.name,
    },
    {
      id: "createdAt",
      header: "تاریخ ایجاد",
      sortable: true,
      className: "text-stone-500",
      cell: (item) => formatDate(item.createdAt),
    },
  ];

  if (viewMode === "form") {
    return (
      <AdminFormShell
        title={editingId ? "ویرایش صنعت" : "ایجاد صنعت"}
        subtitle="کد صنعت برای مچ با اکسل (مثل I-1) و نام باید یکتا باشند"
        onClose={cancelForm}
        onCancel={cancelForm}
        onSubmit={() => void handleSave()}
        saving={saving}
        error={formError}
        maxWidthClassName="max-w-xl"
      >
        <AdminFormGrid cols={1}>
          <AdminFormField
            label="کد صنعت (IndCode)"
            value={indCode}
            onChange={setIndCode}
            placeholder="مثلاً I-1"
            maxLength={50}
            dir="ltr"
            mono
          />
          <AdminFormField
            label="نام صنعت"
            value={name}
            onChange={setName}
            placeholder="مثلاً فولاد، پتروشیمی، خودرو"
            maxLength={200}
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
            <Factory size={24} className="text-amber-600" />
            صنایع
          </h3>
          <p className="text-stone-400 text-sm mt-1">
            مدیریت لیست صنایع سامانه
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="bg-amber-600 text-white px-5 py-2.5 rounded-xl font-bold text-sm shadow-lg shadow-amber-100 flex items-center gap-2 hover:bg-amber-700 transition-all shrink-0"
        >
          <Plus size={16} />
          ایجاد صنعت
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <div className="flex flex-col gap-2">
          <label
            htmlFor="industry-name-filter"
            className="text-xs font-semibold text-stone-500"
          >
            فیلتر نام / کد
          </label>
          <input
            id="industry-name-filter"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="جستجو در نام یا IndCode..."
            className="w-56 h-9 bg-stone-50 border border-stone-200 rounded-lg px-3 text-sm outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500"
          />
        </div>
        {(search || sortBy !== "name" || sortOrder !== "asc") && (
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setSortBy("name");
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
        emptyTitle={
          search ? "صنعتی با این فیلتر یافت نشد." : "هنوز صنعتی ثبت نشده است."
        }
        emptyAction={
          !search ? (
            <button
              type="button"
              onClick={openCreate}
              className="text-amber-600 font-bold text-sm hover:underline"
            >
              اولین صنعت را اضافه کنید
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

export default AdminIndustries;
