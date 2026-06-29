import React, { useState, useEffect } from "react";
import { User, Lock, Save, ArrowRight } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { usersApi } from "../lib/api/users.api";
import { ApiError } from "../lib/api/types";

const UserAccount: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const [fullName, setFullName] = useState(user?.fullName ?? "");
  const [title, setTitle] = useState(user?.title ?? "");
  const [department, setDepartment] = useState(user?.department ?? "");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [profileMessage, setProfileMessage] = useState<string | null>(null);
  const [passwordMessage, setPasswordMessage] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    if (!user) return;
    setFullName(user.fullName);
    setTitle(user.title);
    setDepartment(user.department);
  }, [user]);

  if (!user) return null;

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileError(null);
    setProfileMessage(null);
    try {
      await usersApi.updateMe({ fullName, title, department });
      await refreshUser();
      setProfileMessage("اطلاعات با موفقیت ذخیره شد.");
    } catch (err) {
      setProfileError(
        err instanceof ApiError ? err.message : "خطا در ذخیره اطلاعات",
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPassword(true);
    setPasswordError(null);
    setPasswordMessage(null);
    try {
      await usersApi.changePassword({
        currentPassword,
        newPassword,
        confirmPassword,
      });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordMessage("رمز عبور با موفقیت تغییر کرد.");
    } catch (err) {
      setPasswordError(
        err instanceof ApiError ? err.message : "خطا در تغییر رمز عبور",
      );
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-8 animate-fade-in">
      <div>
        <h1 className="text-2xl font-black text-slate-800 mb-2">
          اطلاعات کاربر
        </h1>
        <p className="text-slate-500 text-sm">
          مدیریت اطلاعات حساب و تغییر رمز عبور
        </p>
      </div>

      <form
        onSubmit={handleProfileSave}
        className="bg-white rounded-2xl border border-slate-100 p-8 shadow-sm space-y-5"
      >
        <div className="flex items-center gap-2 text-slate-800 font-bold mb-2">
          <User size={18} />
          <span>مشخصات کاربر</span>
        </div>

        <div>
          <label className="block text-sm font-bold text-slate-700 mb-2">
            ایمیل
          </label>
          <input
            type="email"
            value={user.email}
            disabled
            dir="ltr"
            className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 px-4 text-slate-500 text-left cursor-not-allowed"
          />
        </div>

        <div>
          <label className="block text-sm font-bold text-slate-700 mb-2">
            نام کاربر
          </label>
          <input
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
            className="w-full bg-white border border-slate-200 rounded-xl py-3 px-4 text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div>
          <label className="block text-sm font-bold text-slate-700 mb-2">
            عنوان
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            className="w-full bg-white border border-slate-200 rounded-xl py-3 px-4 text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div>
          <label className="block text-sm font-bold text-slate-700 mb-2">
            بخش
          </label>
          <input
            type="text"
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            required
            className="w-full bg-white border border-slate-200 rounded-xl py-3 px-4 text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {profileError && (
          <p className="text-sm text-rose-600">{profileError}</p>
        )}
        {profileMessage && (
          <p className="text-sm text-emerald-600">{profileMessage}</p>
        )}

        <button
          type="submit"
          disabled={savingProfile}
          className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-xl font-bold transition-colors disabled:opacity-60"
        >
          <Save size={16} />
          {savingProfile ? "در حال ذخیره..." : "ذخیره اطلاعات"}
        </button>
      </form>

      <form
        onSubmit={handlePasswordChange}
        className="bg-white rounded-2xl border border-slate-100 p-8 shadow-sm space-y-5"
      >
        <div className="flex items-center gap-2 text-slate-800 font-bold mb-2">
          <Lock size={18} />
          <span>تغییر رمز عبور</span>
        </div>

        <div>
          <label className="block text-sm font-bold text-slate-700 mb-2">
            رمز فعلی
          </label>
          <input
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            required
            dir="ltr"
            className="w-full bg-white border border-slate-200 rounded-xl py-3 px-4 text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 text-left"
          />
        </div>

        <div>
          <label className="block text-sm font-bold text-slate-700 mb-2">
            رمز جدید
          </label>
          <input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
            minLength={8}
            dir="ltr"
            className="w-full bg-white border border-slate-200 rounded-xl py-3 px-4 text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 text-left"
          />
        </div>

        <div>
          <label className="block text-sm font-bold text-slate-700 mb-2">
            تکرار رمز جدید
          </label>
          <input
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
            minLength={8}
            dir="ltr"
            className="w-full bg-white border border-slate-200 rounded-xl py-3 px-4 text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 text-left"
          />
        </div>

        {passwordError && (
          <p className="text-sm text-rose-600">{passwordError}</p>
        )}
        {passwordMessage && (
          <p className="text-sm text-emerald-600">{passwordMessage}</p>
        )}

        <button
          type="submit"
          disabled={savingPassword}
          className="inline-flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-white px-6 py-3 rounded-xl font-bold transition-colors disabled:opacity-60"
        >
          <ArrowRight size={16} />
          {savingPassword ? "در حال تغییر..." : "تغییر رمز عبور"}
        </button>
      </form>
    </div>
  );
};

export default UserAccount;
