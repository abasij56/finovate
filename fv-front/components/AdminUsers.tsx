import React, { useCallback, useEffect, useState } from "react";
import { Plus, Users } from "lucide-react";
import { adminUsersApi } from "../lib/api/admin-users.api";
import { AdminUser } from "../lib/api/admin-users.types";
import { ApiError, UserRole } from "../lib/api/types";
import { useAuth } from "../context/AuthContext";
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
  adminFormControlClass,
} from "./AdminForm";

type SortField = "fullName" | "email" | "createdAt" | "role";
type ViewMode = "list" | "form";
type ActiveFilter = "" | "true" | "false";

interface FormState {
  email: string;
  fullName: string;
  title: string;
  department: string;
  role: UserRole;
  isActive: boolean;
  password: string;
  confirmPassword: string;
}

const emptyForm = (): FormState => ({
  email: "",
  fullName: "",
  title: "",
  department: "",
  role: "CORPORATE",
  isActive: true,
  password: "",
  confirmPassword: "",
});

const ROLE_LABELS: Record<UserRole, string> = {
  ADMIN: "ادمین",
  CORPORATE: "سازمانی",
  INDIVIDUAL: "معمولی",
};

const conflictMessages: Record<string, string> = {
  "Email already exists": "این ایمیل قبلاً ثبت شده است.",
  "Role not found": "نقش انتخاب‌شده یافت نشد.",
  "Cannot remove the last active admin":
    "نمی‌توان آخرین ادمین فعال را حذف یا غیرفعال کرد.",
  "You cannot delete your own account": "حذف حساب خودتان مجاز نیست.",
  "You cannot demote or deactivate your own admin account":
    "نمی‌توانید نقش یا وضعیت حساب ادمین خودتان را تغییر دهید.",
  "confirmPassword is required when setting password":
    "تکرار رمز عبور الزامی است.",
  "confirmPassword must match password": "تکرار رمز عبور مطابقت ندارد.",
  "password must be at least 8 characters and include uppercase, lowercase, and a number":
    "رمز عبور باید حداقل ۸ کاراکتر و شامل حروف بزرگ، کوچک و عدد باشد.",
};

const AdminUsers: React.FC = () => {
  const { user: currentUser } = useAuth();
  const [items, setItems] = useState<AdminUser[]>([]);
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
  const [filterRole, setFilterRole] = useState<"" | UserRole>("");
  const [filterActive, setFilterActive] = useState<ActiveFilter>("");
  const [sortBy, setSortBy] = useState<SortField>("createdAt");
  const [sortOrder, setSortOrder] = useState<AdminSortOrder>("desc");

  const loadItems = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await adminUsersApi.list({
        search: search.trim() || undefined,
        role: filterRole || undefined,
        isActive:
          filterActive === ""
            ? undefined
            : filterActive === "true",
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
        err instanceof ApiError ? err.message : "خطا در بارگذاری کاربران",
      );
      setItems([]);
      setTotal(0);
      setTotalPages(1);
    } finally {
      setLoading(false);
    }
  }, [search, filterRole, filterActive, sortBy, sortOrder, page]);

  useEffect(() => {
    void loadItems();
  }, [loadItems]);

  useEffect(() => {
    setPage(1);
  }, [search, filterRole, filterActive, sortBy, sortOrder]);

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm());
    setFormError(null);
    setViewMode("form");
  };

  const openEdit = (item: AdminUser) => {
    setEditingId(item.id);
    setForm({
      email: item.email,
      fullName: item.fullName,
      title: item.title,
      department: item.department,
      role: item.role,
      isActive: item.isActive,
      password: "",
      confirmPassword: "",
    });
    setFormError(null);
    setViewMode("form");
  };

  const cancelForm = () => {
    setViewMode("list");
    setEditingId(null);
    setFormError(null);
  };

  const setField = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = async () => {
    const email = form.email.trim().toLowerCase();
    const fullName = form.fullName.trim();
    const title = form.title.trim();
    const department = form.department.trim();

    if (!email) {
      setFormError("ایمیل الزامی است.");
      return;
    }
    if (!fullName) {
      setFormError("نام کامل الزامی است.");
      return;
    }
    if (!title) {
      setFormError("عنوان شغلی الزامی است.");
      return;
    }
    if (!department) {
      setFormError("دپارتمان الزامی است.");
      return;
    }

    if (!editingId) {
      if (!form.password) {
        setFormError("رمز عبور الزامی است.");
        return;
      }
      if (form.password !== form.confirmPassword) {
        setFormError("تکرار رمز عبور مطابقت ندارد.");
        return;
      }
    } else if (form.password || form.confirmPassword) {
      if (!form.password) {
        setFormError("رمز عبور جدید را وارد کنید.");
        return;
      }
      if (form.password !== form.confirmPassword) {
        setFormError("تکرار رمز عبور مطابقت ندارد.");
        return;
      }
    }

    setSaving(true);
    setFormError(null);
    try {
      if (editingId) {
        const payload: {
          email: string;
          fullName: string;
          title: string;
          department: string;
          role: UserRole;
          isActive: boolean;
          password?: string;
          confirmPassword?: string;
        } = {
          email,
          fullName,
          title,
          department,
          role: form.role,
          isActive: form.isActive,
        };
        if (form.password) {
          payload.password = form.password;
          payload.confirmPassword = form.confirmPassword;
        }
        await adminUsersApi.update(editingId, payload);
      } else {
        await adminUsersApi.create({
          email,
          fullName,
          title,
          department,
          role: form.role,
          isActive: form.isActive,
          password: form.password,
          confirmPassword: form.confirmPassword,
        });
      }
      setViewMode("list");
      setEditingId(null);
      await loadItems();
    } catch (err) {
      setFormError(
        err instanceof ApiError
          ? conflictMessages[err.message] ?? err.message
          : "خطا در ذخیره کاربر",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item: AdminUser) => {
    if (item.id === currentUser?.id) {
      alert("حذف حساب خودتان مجاز نیست.");
      return;
    }
    if (!confirm(`کاربر «${item.fullName}» حذف شود؟`)) return;
    try {
      await adminUsersApi.remove(item.id);
      await loadItems();
    } catch (err) {
      alert(
        err instanceof ApiError
          ? conflictMessages[err.message] ?? err.message
          : "خطا در حذف",
      );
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

  const formatDate = (iso: string | null) => {
    if (!iso) return "—";
    return new Intl.DateTimeFormat("fa-IR", {
      year: "numeric",
      month: "short",
      day: "numeric",
    }).format(new Date(iso));
  };

  const hasFilters =
    Boolean(search) ||
    Boolean(filterRole) ||
    Boolean(filterActive) ||
    sortBy !== "createdAt" ||
    sortOrder !== "desc";

  const columns: AdminTableColumn<AdminUser>[] = [
    {
      id: "fullName",
      header: "نام",
      sortable: true,
      className: "font-bold text-stone-800",
      cell: (item) => item.fullName,
    },
    {
      id: "email",
      header: "ایمیل",
      sortable: true,
      align: "left",
      className: "font-mono text-stone-600 text-xs",
      cell: (item) => item.email,
    },
    {
      id: "role",
      header: "نقش",
      sortable: true,
      cell: (item) => (
        <span
          className={`inline-flex px-2.5 py-1 rounded-lg text-xs font-bold border ${
            item.role === "ADMIN"
              ? "bg-amber-50 text-amber-700 border-amber-200"
              : item.role === "CORPORATE"
                ? "bg-sky-50 text-sky-700 border-sky-200"
                : "bg-stone-50 text-stone-600 border-stone-200"
          }`}
        >
          {ROLE_LABELS[item.role]}
        </span>
      ),
    },
    {
      id: "title",
      header: "عنوان",
      className: "text-stone-600",
      cell: (item) => item.title,
    },
    {
      id: "department",
      header: "دپارتمان",
      className: "text-stone-500",
      cell: (item) => item.department,
    },
    {
      id: "isActive",
      header: "وضعیت",
      cell: (item) => (
        <span
          className={`inline-flex px-2.5 py-1 rounded-lg text-xs font-bold ${
            item.isActive
              ? "bg-emerald-50 text-emerald-700"
              : "bg-rose-50 text-rose-700"
          }`}
        >
          {item.isActive ? "فعال" : "غیرفعال"}
        </span>
      ),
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
        title={editingId ? "ویرایش کاربر" : "ایجاد کاربر"}
        subtitle="نقش‌های فعلی: ادمین، سازمانی و معمولی"
        onClose={cancelForm}
        onCancel={cancelForm}
        onSubmit={() => void handleSave()}
        saving={saving}
        error={formError}
        maxWidthClassName="max-w-3xl"
      >
        <AdminFormGrid cols={2}>
          <AdminFormField
            label="نام کامل"
            value={form.fullName}
            onChange={(v) => setField("fullName", v)}
            placeholder="مثلاً علی رضایی"
            maxLength={200}
          />
          <AdminFormField
            label="ایمیل"
            value={form.email}
            onChange={(v) => setField("email", v)}
            placeholder="user@example.com"
            maxLength={200}
            dir="ltr"
            mono
          />
          <AdminFormField
            label="عنوان شغلی"
            value={form.title}
            onChange={(v) => setField("title", v)}
            placeholder="مثلاً مدیر مالی"
            maxLength={200}
          />
          <AdminFormField
            label="دپارتمان"
            value={form.department}
            onChange={(v) => setField("department", v)}
            placeholder="مثلاً مالی"
            maxLength={200}
          />
          <AdminFormSelectField label="نقش">
            <select
              value={form.role}
              onChange={(e) => setField("role", e.target.value as UserRole)}
              className={adminFormControlClass}
            >
              <option value="CORPORATE">سازمانی</option>
              <option value="INDIVIDUAL">معمولی</option>
              <option value="ADMIN">ادمین</option>
            </select>
          </AdminFormSelectField>
          <AdminFormSelectField label="وضعیت">
            <select
              value={form.isActive ? "true" : "false"}
              onChange={(e) => setField("isActive", e.target.value === "true")}
              className={adminFormControlClass}
            >
              <option value="true">فعال</option>
              <option value="false">غیرفعال</option>
            </select>
          </AdminFormSelectField>
          <AdminFormField
            label={editingId ? "رمز عبور جدید (اختیاری)" : "رمز عبور"}
            value={form.password}
            onChange={(v) => setField("password", v)}
            type="password"
            placeholder="حداقل ۸ کاراکتر، حروف بزرگ/کوچک و عدد"
            dir="ltr"
            mono
            hint={
              editingId
                ? "خالی بگذارید تا رمز فعلی حفظ شود"
                : undefined
            }
          />
          <AdminFormField
            label="تکرار رمز عبور"
            value={form.confirmPassword}
            onChange={(v) => setField("confirmPassword", v)}
            type="password"
            placeholder="تکرار رمز عبور"
            dir="ltr"
            mono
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
            <Users size={24} className="text-amber-600" />
            کاربران
          </h3>
          <p className="text-stone-400 text-sm mt-1">
            مدیریت کاربران ادمین، سازمانی و معمولی
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="bg-amber-600 text-white px-5 py-2.5 rounded-xl font-bold text-sm shadow-lg shadow-amber-100 flex items-center gap-2 hover:bg-amber-700 transition-all shrink-0"
        >
          <Plus size={16} />
          ایجاد کاربر
        </button>
      </div>

      <div className="flex flex-wrap items-end gap-4">
        <div className="flex flex-col gap-2">
          <label
            htmlFor="user-search-filter"
            className="text-xs font-semibold text-stone-500"
          >
            جستجو
          </label>
          <input
            id="user-search-filter"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="نام، ایمیل، عنوان..."
            className="w-56 h-9 bg-stone-50 border border-stone-200 rounded-lg px-3 text-sm outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500"
          />
        </div>
        <div className="flex flex-col gap-2">
          <label
            htmlFor="user-role-filter"
            className="text-xs font-semibold text-stone-500"
          >
            نقش
          </label>
          <select
            id="user-role-filter"
            value={filterRole}
            onChange={(e) =>
              setFilterRole(e.target.value as "" | UserRole)
            }
            className="w-40 h-9 bg-stone-50 border border-stone-200 rounded-lg px-3 text-sm outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500"
          >
            <option value="">همه</option>
            <option value="ADMIN">ادمین</option>
            <option value="CORPORATE">سازمانی</option>
            <option value="INDIVIDUAL">معمولی</option>
          </select>
        </div>
        <div className="flex flex-col gap-2">
          <label
            htmlFor="user-active-filter"
            className="text-xs font-semibold text-stone-500"
          >
            وضعیت
          </label>
          <select
            id="user-active-filter"
            value={filterActive}
            onChange={(e) =>
              setFilterActive(e.target.value as ActiveFilter)
            }
            className="w-36 h-9 bg-stone-50 border border-stone-200 rounded-lg px-3 text-sm outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500"
          >
            <option value="">همه</option>
            <option value="true">فعال</option>
            <option value="false">غیرفعال</option>
          </select>
        </div>
        {hasFilters && (
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setFilterRole("");
              setFilterActive("");
              setSortBy("createdAt");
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
          hasFilters
            ? "کاربری با این فیلتر یافت نشد."
            : "هنوز کاربری ثبت نشده است."
        }
        emptyAction={
          !hasFilters ? (
            <button
              type="button"
              onClick={openCreate}
              className="text-amber-600 font-bold text-sm hover:underline"
            >
              اولین کاربر را اضافه کنید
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
            <AdminDeleteButton
              onClick={() => void handleDelete(item)}
              disabled={item.id === currentUser?.id}
            />
          </>
        )}
      />
    </div>
  );
};

export default AdminUsers;
