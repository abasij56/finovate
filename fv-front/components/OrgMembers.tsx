import React, { useCallback, useEffect, useState } from "react";
import { Plus, Users } from "lucide-react";
import { orgMembersApi } from "../lib/api/org-members.api";
import { OrgMember, OrgPermission, ASSIGNABLE_ORG_PERMISSIONS, ORG_PERMISSION_LABELS } from "../lib/api/org-members.types";
import { usersApi } from "../lib/api/users.api";
import { ApiError, MyIndustryItem } from "../lib/api/types";
import { useAuth } from "../context/AuthContext";
import AdminDataTable, {
  AdminDeleteButton,
  AdminEditButton,
  AdminTableColumn,
} from "./AdminDataTable";
import {
  AdminFormField,
  AdminFormGrid,
  AdminFormSelectField,
  AdminFormShell,
  adminFormControlClass,
} from "./AdminForm";

type ViewMode = "list" | "form";

interface FormState {
  email: string;
  fullName: string;
  title: string;
  department: string;
  isActive: boolean;
  password: string;
  confirmPassword: string;
  industryIds: string[];
  permissions: OrgPermission[];
}

const emptyForm = (): FormState => ({
  email: "",
  fullName: "",
  title: "",
  department: "",
  isActive: true,
  password: "",
  confirmPassword: "",
  industryIds: [],
  permissions: [...ASSIGNABLE_ORG_PERMISSIONS],
});

const conflictMessages: Record<string, string> = {
  "Email already exists": "این ایمیل قبلاً ثبت شده است.",
  "این ایمیل قبلاً ثبت شده است.": "این ایمیل قبلاً ثبت شده است.",
  "Only organization owners can manage members":
    "فقط مالک سازمان می‌تواند اعضا را مدیریت کند.",
  "فقط مالک سازمان می‌تواند اعضا را مدیریت کند.":
    "فقط مالک سازمان می‌تواند اعضا را مدیریت کند.",
  "One or more industries are not linked to this organization":
    "یک یا چند صنعت انتخاب‌شده به سازمان وصل نیست.",
  "یک یا چند صنعت انتخاب‌شده به سازمان وصل نیست.":
    "یک یا چند صنعت انتخاب‌شده به سازمان وصل نیست.",
  "Cannot edit organization owner via members API":
    "مالک سازمان از این بخش قابل ویرایش نیست.",
  "مالک سازمان از این بخش قابل ویرایش نیست.":
    "مالک سازمان از این بخش قابل ویرایش نیست.",
  "Cannot delete organization owner": "مالک سازمان قابل حذف نیست.",
  "مالک سازمان قابل حذف نیست.": "مالک سازمان قابل حذف نیست.",
  "Member not found": "عضو مورد نظر یافت نشد.",
  "عضو مورد نظر یافت نشد.": "عضو مورد نظر یافت نشد.",
  "At least one valid permission is required":
    "حداقل یک دسترسی معتبر باید انتخاب شود.",
  "حداقل یک دسترسی معتبر باید انتخاب شود.":
    "حداقل یک دسترسی معتبر باید انتخاب شود.",
  "confirmPassword must match password": "تکرار رمز عبور مطابقت ندارد.",
  "confirmPassword is required when setting password":
    "برای تغییر رمز عبور، تکرار رمز نیز الزامی است.",
  "برای تغییر رمز عبور، تکرار رمز نیز الزامی است.":
    "برای تغییر رمز عبور، تکرار رمز نیز الزامی است.",
  "password must be at least 8 characters and include uppercase, lowercase, and a number":
    "رمز عبور باید حداقل ۸ کاراکتر و شامل حروف بزرگ، کوچک و عدد باشد.",
};

const OrgMembers: React.FC = () => {
  const { user } = useAuth();
  const [items, setItems] = useState<OrgMember[]>([]);
  const [orgName, setOrgName] = useState("");
  const [orgIndustries, setOrgIndustries] = useState<MyIndustryItem[]>([]);
  const [assignablePermissions, setAssignablePermissions] = useState<
    OrgPermission[]
  >(ASSIGNABLE_ORG_PERMISSIONS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>("list");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm());
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const isOwner = user?.orgRole === "OWNER";

  const loadItems = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [members, industries] = await Promise.all([
        orgMembersApi.list(),
        usersApi.listMyIndustries(),
      ]);
      setItems(members.items);
      setOrgName(members.organizationName);
      setAssignablePermissions(
        members.assignablePermissions?.length
          ? members.assignablePermissions
          : ASSIGNABLE_ORG_PERMISSIONS,
      );
      setOrgIndustries(industries.items);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? conflictMessages[err.message] ?? err.message
          : "خطا در بارگذاری اعضای سازمان",
      );
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isOwner) void loadItems();
  }, [isOwner, loadItems]);

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm());
    setFormError(null);
    setViewMode("form");
  };

  const openEdit = (item: OrgMember) => {
    if (item.role === "OWNER") return;
    setEditingId(item.id);
    setForm({
      email: item.user.email,
      fullName: item.user.fullName,
      title: item.user.title,
      department: item.user.department,
      isActive: item.isActive,
      password: "",
      confirmPassword: "",
      industryIds: item.industries.map((i) => i.id),
      permissions: item.permissions.filter((p) =>
        ASSIGNABLE_ORG_PERMISSIONS.includes(p),
      ),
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

  const toggleIndustry = (id: string) => {
    setForm((prev) => ({
      ...prev,
      industryIds: prev.industryIds.includes(id)
        ? prev.industryIds.filter((x) => x !== id)
        : [...prev.industryIds, id],
    }));
  };

  const togglePermission = (permission: OrgPermission) => {
    setForm((prev) => ({
      ...prev,
      permissions: prev.permissions.includes(permission)
        ? prev.permissions.filter((x) => x !== permission)
        : [...prev.permissions, permission],
    }));
  };

  const handleSave = async () => {
    const fullName = form.fullName.trim();
    const title = form.title.trim();
    const department = form.department.trim();
    const email = form.email.trim().toLowerCase();

    if (!fullName || !title || !department) {
      setFormError("نام، عنوان و دپارتمان الزامی است.");
      return;
    }
    if (form.industryIds.length === 0) {
      setFormError("حداقل یک صنعت باید انتخاب شود.");
      return;
    }
    if (form.permissions.length === 0) {
      setFormError("حداقل یک دسترسی باید انتخاب شود.");
      return;
    }

    if (!editingId) {
      if (!email) {
        setFormError("ایمیل الزامی است.");
        return;
      }
      if (!form.password) {
        setFormError("رمز عبور الزامی است.");
        return;
      }
      if (form.password !== form.confirmPassword) {
        setFormError("تکرار رمز عبور مطابقت ندارد.");
        return;
      }
    } else if (form.password || form.confirmPassword) {
      if (!form.password || form.password !== form.confirmPassword) {
        setFormError("رمز عبور و تکرار آن را درست وارد کنید.");
        return;
      }
    }

    setSaving(true);
    setFormError(null);
    try {
      if (editingId) {
        const payload: {
          fullName: string;
          title: string;
          department: string;
          isActive: boolean;
          industryIds: string[];
          permissions: OrgPermission[];
          password?: string;
          confirmPassword?: string;
        } = {
          fullName,
          title,
          department,
          isActive: form.isActive,
          industryIds: form.industryIds,
          permissions: form.permissions,
        };
        if (form.password) {
          payload.password = form.password;
          payload.confirmPassword = form.confirmPassword;
        }
        await orgMembersApi.update(editingId, payload);
      } else {
        await orgMembersApi.create({
          email,
          fullName,
          title,
          department,
          isActive: form.isActive,
          industryIds: form.industryIds,
          permissions: form.permissions,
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
          : "خطا در ذخیره عضو",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item: OrgMember) => {
    if (item.role === "OWNER") return;
    if (!confirm(`عضو «${item.user.fullName}» حذف شود؟`)) return;
    try {
      await orgMembersApi.remove(item.id);
      await loadItems();
    } catch (err) {
      alert(
        err instanceof ApiError
          ? conflictMessages[err.message] ?? err.message
          : "خطا در حذف",
      );
    }
  };

  const columns: AdminTableColumn<OrgMember>[] = [
    {
      id: "fullName",
      header: "نام",
      className: "font-bold text-slate-800",
      cell: (item) => item.user.fullName,
    },
    {
      id: "email",
      header: "ایمیل",
      align: "left",
      className: "font-mono text-xs text-slate-600",
      cell: (item) => item.user.email,
    },
    {
      id: "role",
      header: "نقش در سازمان",
      cell: (item) => (
        <span
          className={`inline-flex px-2.5 py-1 rounded-lg text-xs font-bold border ${
            item.role === "OWNER"
              ? "bg-amber-50 text-amber-700 border-amber-200"
              : "bg-sky-50 text-sky-700 border-sky-200"
          }`}
        >
          {item.role === "OWNER" ? "مالک" : "عضو"}
        </span>
      ),
    },
    {
      id: "industries",
      header: "صنایع مجاز",
      cell: (item) =>
        item.role === "OWNER" ? (
          <span className="text-xs text-slate-500">همه صنایع سازمان</span>
        ) : item.industries.length === 0 ? (
          <span className="text-xs text-rose-500">بدون صنعت</span>
        ) : (
          <span className="text-xs text-slate-600">
            {item.industries.map((i) => i.name).join("، ")}
          </span>
        ),
    },
    {
      id: "permissions",
      header: "دسترسی‌ها",
      cell: (item) =>
        item.role === "OWNER" ? (
          <span className="text-xs text-slate-500">کامل</span>
        ) : (
          <span className="text-xs text-slate-600">
            {item.permissions
              .filter((p) => p !== "MEMBERS_MANAGE")
              .map((p) => ORG_PERMISSION_LABELS[p])
              .join("، ") || "—"}
          </span>
        ),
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
  ];

  if (!isOwner) {
    return (
      <div className="rounded-2xl border border-amber-100 bg-amber-50 px-6 py-8 text-amber-800">
        <p className="font-bold mb-1">دسترسی محدود</p>
        <p className="text-sm">
          فقط مالک سازمان می‌تواند اعضا را مدیریت کند.
        </p>
      </div>
    );
  }

  if (viewMode === "form") {
    return (
      <AdminFormShell
        title={editingId ? "ویرایش عضو سازمان" : "افزودن عضو سازمان"}
        subtitle="عضو با نقش سازمانی ساخته می‌شود و فقط به صنایع انتخاب‌شده دسترسی دارد"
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
            placeholder="مثلاً سارا احمدی"
          />
          {!editingId ? (
            <AdminFormField
              label="ایمیل"
              value={form.email}
              onChange={(v) => setField("email", v)}
              placeholder="member@company.com"
              dir="ltr"
              mono
            />
          ) : (
            <AdminFormField
              label="ایمیل"
              value={form.email}
              onChange={() => undefined}
              dir="ltr"
              mono
              hint="ایمیل پس از ایجاد قابل تغییر نیست"
            />
          )}
          <AdminFormField
            label="عنوان شغلی"
            value={form.title}
            onChange={(v) => setField("title", v)}
          />
          <AdminFormField
            label="دپارتمان"
            value={form.department}
            onChange={(v) => setField("department", v)}
          />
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
            dir="ltr"
            mono
          />
          <AdminFormField
            label="تکرار رمز عبور"
            value={form.confirmPassword}
            onChange={(v) => setField("confirmPassword", v)}
            type="password"
            dir="ltr"
            mono
          />
        </AdminFormGrid>

        <div className="mt-2 space-y-2">
          <p className="text-xs font-bold text-stone-500">صنایع مجاز</p>
          {orgIndustries.length === 0 ? (
            <p className="text-sm text-amber-700 bg-amber-50 border border-amber-100 rounded-xl px-4 py-3">
              ابتدا از بخش «صنایع من» حداقل یک صنعت به سازمان اضافه کنید.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {orgIndustries.map((ind) => {
                const checked = form.industryIds.includes(ind.id);
                return (
                  <label
                    key={ind.id}
                    className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 cursor-pointer transition-colors ${
                      checked
                        ? "border-blue-300 bg-blue-50"
                        : "border-stone-200 bg-white hover:bg-stone-50"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleIndustry(ind.id)}
                      className="rounded border-stone-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="text-sm font-bold text-stone-800">
                      {ind.name}
                    </span>
                  </label>
                );
              })}
            </div>
          )}
        </div>

        <div className="mt-4 space-y-2">
          <p className="text-xs font-bold text-stone-500">دسترسی‌ها</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {assignablePermissions.map((permission) => {
              const checked = form.permissions.includes(permission);
              return (
                <label
                  key={permission}
                  className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 cursor-pointer transition-colors ${
                    checked
                      ? "border-emerald-300 bg-emerald-50"
                      : "border-stone-200 bg-white hover:bg-stone-50"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => togglePermission(permission)}
                    className="rounded border-stone-300 text-emerald-600 focus:ring-emerald-500"
                  />
                  <span className="text-sm font-bold text-stone-800">
                    {ORG_PERMISSION_LABELS[permission]}
                  </span>
                </label>
              );
            })}
          </div>
        </div>
      </AdminFormShell>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-left-4">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 pb-4 border-b border-slate-100">
        <div>
          <h3 className="text-2xl font-black text-slate-800 tracking-tight flex items-center gap-2">
            <Users size={24} className="text-blue-600" />
            اعضای سازمان
          </h3>
          <p className="text-slate-400 text-sm mt-1">
            {orgName
              ? `مدیریت اعضای «${orgName}» و تعیین صنایع مجاز`
              : "مدیریت اعضای سازمان و تعیین صنایع مجاز"}
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="bg-blue-600 text-white px-5 py-2.5 rounded-xl font-bold text-sm shadow-lg shadow-blue-100 flex items-center gap-2 hover:bg-blue-700 transition-all shrink-0"
        >
          <Plus size={16} />
          افزودن عضو
        </button>
      </div>

      <AdminDataTable
        columns={columns}
        rows={items}
        rowKey={(item) => item.id}
        loading={loading}
        error={error}
        emptyTitle="هنوز عضوی به‌جز مالک ثبت نشده است."
        emptyAction={
          <button
            type="button"
            onClick={openCreate}
            className="text-blue-600 font-bold text-sm hover:underline"
          >
            اولین عضو را اضافه کنید
          </button>
        }
        page={1}
        totalPages={1}
        total={items.length}
        onPageChange={() => undefined}
        actions={(item) =>
          item.role === "OWNER" ? (
            <span className="text-[11px] text-slate-400 px-2">مالک</span>
          ) : (
            <>
              <AdminEditButton onClick={() => openEdit(item)} />
              <AdminDeleteButton onClick={() => void handleDelete(item)} />
            </>
          )
        }
      />
    </div>
  );
};

export default OrgMembers;
