import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, LogOut, RefreshCw, User } from "lucide-react";
import { AuthUser } from "../lib/api/types";
import UserAvatar from "./UserAvatar";

interface UserAccountMenuProps {
  user?: AuthUser | null;
  avatarVersion?: number;
  onAccount: () => void;
  onSwitchAccountType?: () => void;
  onLogout?: () => Promise<void>;
  /** Visual accent for corporate (blue) vs admin (amber) */
  accent?: "blue" | "amber";
}

const MENU_WIDTH = 288;
const MENU_GAP = 8;

const UserAccountMenu: React.FC<UserAccountMenuProps> = ({
  user,
  avatarVersion,
  onAccount,
  onSwitchAccountType,
  onLogout,
  accent = "blue",
}) => {
  const [open, setOpen] = useState(false);
  const [menuStyle, setMenuStyle] = useState<React.CSSProperties>({});
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const isAdmin = accent === "amber" || user?.role === "ADMIN";
  const hoverText = isAdmin
    ? "group-hover:text-amber-600"
    : "group-hover:text-blue-600";
  const badgeClass = isAdmin
    ? "bg-amber-500/10 text-amber-600 border-amber-500/20"
    : "bg-blue-500/10 text-blue-600 border-blue-500/20";
  const roleBadge =
    user?.role === "ADMIN"
      ? "Admin"
      : user?.role === "INDIVIDUAL"
        ? "Individual"
        : "Enterprise";

  const updateMenuPosition = () => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const left = Math.min(
      Math.max(8, rect.right - MENU_WIDTH),
      window.innerWidth - MENU_WIDTH - 8,
    );
    setMenuStyle({
      position: "fixed",
      top: rect.bottom + MENU_GAP,
      left,
      width: MENU_WIDTH,
      zIndex: 9999,
    });
  };

  useLayoutEffect(() => {
    if (!open) return;
    updateMenuPosition();
  }, [open]);

  useEffect(() => {
    if (!open) return;

    const onDocClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        rootRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const onReposition = () => updateMenuPosition();

    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", onReposition);
    window.addEventListener("scroll", onReposition, true);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onReposition);
      window.removeEventListener("scroll", onReposition, true);
    };
  }, [open]);

  const menu = open
    ? createPortal(
        <div
          ref={menuRef}
          role="menu"
          style={menuStyle}
          className="rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-900/20 overflow-hidden"
        >
          <div className="px-4 py-3 border-b border-slate-100 bg-slate-50/80">
            <div className="flex items-center justify-between mb-2">
              <p className="text-slate-500 text-[11px] font-medium uppercase tracking-widest">
                نقش
              </p>
              <span
                className={`px-2 py-0.5 text-[10px] rounded-full border ${badgeClass}`}
              >
                {roleBadge}
              </span>
            </div>
            <p className="text-slate-800 font-bold text-sm truncate">
              {user?.fullName ?? (isAdmin ? "مدیر سامانه" : "سازمانی / شرکتی")}
            </p>
            <p className="text-slate-500 text-[11px] truncate">{user?.email}</p>
          </div>

          <div className="p-2 space-y-1">
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onAccount();
              }}
              className="w-full text-[13px] text-slate-700 hover:text-slate-900 hover:bg-slate-50 transition-colors flex items-center gap-2.5 justify-start py-2.5 px-3 rounded-xl"
            >
              <User size={14} className="text-slate-400" />
              اطلاعات کاربر
            </button>
            {onSwitchAccountType ? (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  onSwitchAccountType();
                }}
                className="w-full text-[13px] text-slate-700 hover:text-slate-900 hover:bg-slate-50 transition-colors flex items-center gap-2.5 justify-start py-2.5 px-3 rounded-xl"
              >
                <RefreshCw size={14} className="text-slate-400" />
                تغییر نوع حساب
              </button>
            ) : null}
            {onLogout ? (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  void onLogout();
                }}
                className="w-full text-[13px] text-rose-600 hover:text-rose-700 hover:bg-rose-50 transition-colors flex items-center gap-2.5 justify-start py-2.5 px-3 rounded-xl"
              >
                <LogOut size={14} />
                خروج
              </button>
            ) : null}
          </div>
        </div>,
        document.body,
      )
    : null;

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-3 cursor-pointer group rounded-xl px-2 py-1.5 hover:bg-slate-50 transition-colors"
        aria-expanded={open}
        aria-haspopup="menu"
      >
        <div className="text-right">
          <p
            className={`text-xs font-bold text-slate-800 transition-colors ${hoverText}`}
          >
            {user?.fullName}
          </p>
          <p className="text-[10px] text-slate-500 font-medium">
            {user?.title} — {user?.department}
          </p>
        </div>
        <UserAvatar
          fullName={user?.fullName ?? ""}
          hasAvatar={user?.hasAvatar}
          size={40}
          cacheKey={avatarVersion}
        />
        <ChevronDown
          size={16}
          className={`text-slate-400 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>
      {menu}
    </div>
  );
};

export default UserAccountMenu;
