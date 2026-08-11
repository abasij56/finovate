import React, { useCallback, useEffect, useState } from "react";
import { ArrowUpDown, Factory, Pencil, Plus, Trash2, X } from "lucide-react";
import { industriesApi } from "../lib/api/industries.api";
import { Industry } from "../lib/api/industries.types";
import { ApiError } from "../lib/api/types";

type SortField = "name" | "createdAt";
type SortOrder = "asc" | "desc";
type ViewMode = "list" | "form";

const AdminIndustries: React.FC = () => {
  const [items, setItems] = useState<Industry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>("list");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<SortField>("name");
  const [sortOrder, setSortOrder] = useState<SortOrder>("asc");

  const loadItems = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await industriesApi.list({
        search: search.trim() || undefined,
        sortBy,
        sortOrder,
        limit: 100,
      });
      setItems(result.items);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "خطا در بارگذاری صنایع",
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
    setName("");
    setFormError(null);
    setViewMode("form");
  };

  const openEdit = (item: Industry) => {
    setEditingId(item.id);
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
    const trimmed = name.trim();
    if (!trimmed) {
      setFormError("نام صنعت الزامی است.");
      return;
    }

    setSaving(true);
    setFormError(null);
    try {
      if (editingId) {
        await industriesApi.update(editingId, { name: trimmed });
      } else {
        await industriesApi.create({ name: trimmed });
      }
      setViewMode("list");
      setEditingId(null);
      await loadItems();
    } catch (err) {
      setFormError(
        err instanceof ApiError
          ? err.message === "Industry name already exists"
            ? "نام صنعت تکراری است."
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

  const toggleSort = (field: SortField) => {
    if (sortBy === field) {
      setSortOrder((o) => (o === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(field);
      setSortOrder("asc");
    }
  };

  const formatDate = (iso: string) =>
    new Intl.DateTimeFormat("fa-IR", {
      year: "numeric",
      month: "short",
      day: "numeric",
    }).format(new Date(iso));

  if (viewMode === "form") {
    return (
      <div className="space-y-8 animate-in fade-in slide-in-from-left-4">
        <div className="flex justify-between items-center pb-4 border-b border-stone-100">
          <div>
            <h3 className="text-2xl font-black text-stone-800 tracking-tight">
              {editingId ? "ویرایش صنعت" : "ایجاد صنعت"}
            </h3>
            <p className="text-stone-400 text-sm mt-1">
              نام صنعت باید یکتا باشد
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

        <div className="max-w-lg space-y-2">
          <label className="text-xs font-black text-stone-500 mr-1 uppercase tracking-wider">
            نام صنعت
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={200}
            className="w-full bg-stone-50 border-2 border-stone-100 rounded-2xl px-5 py-4 outline-none focus:ring-4 focus:ring-amber-500/10 focus:border-amber-500 transition-all font-bold text-stone-900"
            placeholder="مثلاً فولاد، پتروشیمی، خودرو"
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
            فیلتر نام
          </label>
          <input
            id="industry-name-filter"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="جستجو در نام صنعت..."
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
            {search ? "صنعتی با این نام یافت نشد." : "هنوز صنعتی ثبت نشده است."}
          </p>
          {!search && (
            <button
              type="button"
              onClick={openCreate}
              className="text-amber-600 font-bold text-sm hover:underline"
            >
              اولین صنعت را اضافه کنید
            </button>
          )}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-stone-100">
          <table className="w-full text-right min-w-[500px]">
            <thead>
              <tr className="bg-stone-50 text-stone-500 text-xs font-black uppercase tracking-wider border-b border-stone-100">
                <SortableTh
                  label="نام صنعت"
                  active={sortBy === "name"}
                  order={sortOrder}
                  onClick={() => toggleSort("name")}
                />
                <SortableTh
                  label="تاریخ ایجاد"
                  active={sortBy === "createdAt"}
                  order={sortOrder}
                  onClick={() => toggleSort("createdAt")}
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
                    {item.name}
                  </td>
                  <td className="py-4 px-4 text-sm text-stone-500">
                    {formatDate(item.createdAt)}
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

export default AdminIndustries;
