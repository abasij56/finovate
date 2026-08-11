import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Building2, Save } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { usersApi } from "../lib/api/users.api";
import { industriesApi } from "../lib/api/industries.api";
import { ApiError } from "../lib/api/types";
import UserAvatar from "./UserAvatar";
import { SearchableSelect } from "./SearchableSelect";

interface UserProfileProps {
  onNavigateToDataEntry?: () => void;
}

const UserProfile: React.FC<UserProfileProps> = ({ onNavigateToDataEntry }) => {
  const { user, refreshUser, avatarVersion } = useAuth();
  const [industryOptions, setIndustryOptions] = useState<
    { value: string; label: string }[]
  >([]);
  const [loadingIndustries, setLoadingIndustries] = useState(true);
  const [selectedIndustryId, setSelectedIndustryId] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadIndustries = useCallback(async () => {
    setLoadingIndustries(true);
    try {
      const result = await industriesApi.list({
        sortBy: "name",
        sortOrder: "asc",
        limit: 100,
      });
      setIndustryOptions(
        result.items.map((i) => ({ value: i.id, label: i.name })),
      );
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "خطا در بارگذاری صنایع",
      );
    } finally {
      setLoadingIndustries(false);
    }
  }, []);

  useEffect(() => {
    void loadIndustries();
  }, [loadIndustries]);

  useEffect(() => {
    if (user?.activeIndustryId) {
      setSelectedIndustryId(user.activeIndustryId);
    }
  }, [user?.activeIndustryId]);

  const userIndustries = useMemo(
    () => user?.industries ?? [],
    [user?.industries],
  );

  if (!user) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedIndustryId) {
      setError("لطفاً صنعت فعال را انتخاب کنید.");
      return;
    }

    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      await usersApi.setActiveIndustry(selectedIndustryId);
      await refreshUser();
      setMessage("صنعت فعال با موفقیت ذخیره شد.");
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "خطا در ذخیره صنعت فعال",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl font-black text-slate-900 mb-2">
          پروفایل کاربر
        </h1>
        <p className="text-slate-500 text-sm">
          اطلاعات پروفایل و صنعت فعال سازمان شما در این بخش مدیریت می‌شود.
        </p>
      </div>

      <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-8">
        <div className="flex items-center gap-5 mb-8 pb-8 border-b border-slate-100">
          <UserAvatar
            fullName={user.fullName}
            hasAvatar={user.hasAvatar}
            size={72}
            cacheKey={avatarVersion}
          />
          <div>
            <h2 className="text-lg font-bold text-slate-900">{user.fullName}</h2>
            <p className="text-sm text-slate-500">{user.title}</p>
            <p className="text-sm text-slate-400">{user.department}</p>
            <p className="text-xs text-slate-400 mt-1">{user.email}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-8">
          <InfoField label="نام و نام خانوادگی" value={user.fullName} />
          <InfoField label="سمت" value={user.title} />
          <InfoField label="واحد سازمانی" value={user.department} />
          <InfoField label="ایمیل" value={user.email} />
        </div>
      </div>

      <form
        onSubmit={handleSave}
        className="bg-white rounded-3xl border border-slate-100 shadow-sm p-8 space-y-6"
      >
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600">
            <Building2 size={20} />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">صنعت فعال</h2>
            <p className="text-sm text-slate-500">
              در هر زمان فقط یک صنعت فعال دارید. داده‌های مالی بر اساس صنعت
              انتخاب‌شده نمایش داده می‌شوند.
            </p>
          </div>
        </div>

        <div className="max-w-md">
          <label className="block text-sm font-bold text-slate-700 mb-2">
            انتخاب صنعت فعال
          </label>
          <SearchableSelect
            value={selectedIndustryId}
            onChange={setSelectedIndustryId}
            options={industryOptions}
            placeholder={
              loadingIndustries ? "در حال بارگذاری..." : "انتخاب صنعت"
            }
            disabled={loadingIndustries || saving}
            variant="form"
          />
        </div>

        {userIndustries.length > 0 && (
          <div>
            <p className="text-sm font-bold text-slate-700 mb-3">
              صنایع ثبت‌شده سازمان
            </p>
            <div className="flex flex-wrap gap-2">
              {userIndustries.map((ind) => (
                <span
                  key={ind.id}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold border ${
                    ind.id === user.activeIndustryId
                      ? "bg-amber-50 text-amber-700 border-amber-200"
                      : "bg-slate-50 text-slate-600 border-slate-200"
                  }`}
                >
                  {ind.name}
                  {ind.id === user.activeIndustryId && " (فعال)"}
                </span>
              ))}
            </div>
          </div>
        )}

        {error && (
          <p className="text-sm text-rose-600 bg-rose-50 border border-rose-100 rounded-xl px-4 py-3">
            {error}
          </p>
        )}
        {message && (
          <p className="text-sm text-emerald-700 bg-emerald-50 border border-emerald-100 rounded-xl px-4 py-3">
            {message}
            {onNavigateToDataEntry && (
              <>
                {" "}
                <button
                  type="button"
                  onClick={onNavigateToDataEntry}
                  className="font-bold underline"
                >
                  رفتن به ورود داده‌ها
                </button>
              </>
            )}
          </p>
        )}

        <div className="flex justify-end pt-4 border-t border-slate-100">
          <button
            type="submit"
            disabled={saving || loadingIndustries || !selectedIndustryId}
            className="flex items-center gap-2 px-6 py-3 rounded-xl font-bold text-sm bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-50 transition-colors"
          >
            <Save size={16} />
            {saving ? "در حال ذخیره..." : "ذخیره صنعت فعال"}
          </button>
        </div>
      </form>
    </div>
  );
};

const InfoField: React.FC<{ label: string; value: string }> = ({
  label,
  value,
}) => (
  <div>
    <p className="text-xs font-medium text-slate-400 mb-1">{label}</p>
    <p className="text-sm font-bold text-slate-800">{value}</p>
  </div>
);

export default UserProfile;
