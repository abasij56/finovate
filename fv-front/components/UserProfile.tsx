import React from "react";
import { useAuth } from "../context/AuthContext";
import UserAvatar from "./UserAvatar";

const UserProfile: React.FC = () => {
  const { user, avatarVersion } = useAuth();

  if (!user) return null;

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl font-black text-slate-900 mb-2">
          پروفایل کاربر
        </h1>
        <p className="text-slate-500 text-sm">
          اطلاعات پروفایل سازمان شما در این بخش نمایش داده می‌شود.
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

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <InfoField label="نام و نام خانوادگی" value={user.fullName} />
          <InfoField label="سمت" value={user.title} />
          <InfoField label="واحد سازمانی" value={user.department} />
          <InfoField label="ایمیل" value={user.email} />
        </div>
      </div>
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
