import React from "react";
import {
  User,
  LogOut,
  Shield,
  Factory,
  Calendar,
  Layers,
  Building2,
  Scale,
  LineChart,
  Landmark,
  LayoutDashboard,
  TrendingUp,
  Gauge,
  Activity,
  RefreshCw,
  Bot,
} from "lucide-react";
import { AuthUser } from "../lib/api/types";

export type AdminPage =
  | "account"
  | "industries"
  | "firms"
  | "years"
  | "constants"
  | "firmBalanceSheet"
  | "firmPnl"
  | "firmEquityValue"
  | "industryGlance"
  | "salesProfitability"
  | "opsProductivity"
  | "opsProductivityTrend"
  | "cashCycleTrend"
  | "aiSettings";

interface AdminSidebarProps {
  currentPage: AdminPage;
  setPage: (page: AdminPage) => void;
  user?: AuthUser | null;
  onLogout?: () => Promise<void>;
}

const AdminSidebar: React.FC<AdminSidebarProps> = ({
  currentPage,
  setPage,
  user,
  onLogout,
}) => {
  return (
    <div className="w-72 bg-[#1c1917] h-screen sticky top-0 flex flex-col shadow-xl overflow-hidden border-l border-stone-800/60 z-50">
      <div className="px-6 py-8 flex items-center gap-3">
        <div className="w-9 h-9 bg-gradient-to-br from-amber-500 to-orange-600 rounded-lg flex items-center justify-center text-white shadow-lg shadow-amber-500/20 shrink-0">
          <Shield size={18} />
        </div>
        <div>
          <h1 className="text-white text-lg font-black tracking-tight">
            FINOVATE{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-orange-400">
              Admin
            </span>
          </h1>
          <p className="text-stone-500 text-[10px] font-medium mt-0.5">
            پنل مدیریت سامانه
          </p>
        </div>
      </div>

      <nav className="flex-1 px-4 space-y-1">
        <button
          type="button"
          onClick={() => setPage("industries")}
          className={`w-full text-right px-3 py-2.5 flex items-center gap-3 rounded-lg transition-all duration-200 mb-1 ${
            currentPage === "industries"
              ? "bg-amber-500/10 text-amber-400 font-semibold"
              : "text-stone-300 hover:text-white hover:bg-stone-800/40"
          }`}
        >
          <Factory
            size={18}
            className={
              currentPage === "industries" ? "text-amber-400" : "text-stone-400"
            }
          />
          <span className="text-sm">صنایع</span>
        </button>
        <button
          type="button"
          onClick={() => setPage("firms")}
          className={`w-full text-right px-3 py-2.5 flex items-center gap-3 rounded-lg transition-all duration-200 mb-1 ${
            currentPage === "firms"
              ? "bg-amber-500/10 text-amber-400 font-semibold"
              : "text-stone-300 hover:text-white hover:bg-stone-800/40"
          }`}
        >
          <Building2
            size={18}
            className={
              currentPage === "firms" ? "text-amber-400" : "text-stone-400"
            }
          />
          <span className="text-sm">شرکت‌ها</span>
        </button>
        <button
          type="button"
          onClick={() => setPage("years")}
          className={`w-full text-right px-3 py-2.5 flex items-center gap-3 rounded-lg transition-all duration-200 mb-1 ${
            currentPage === "years"
              ? "bg-amber-500/10 text-amber-400 font-semibold"
              : "text-stone-300 hover:text-white hover:bg-stone-800/40"
          }`}
        >
          <Calendar
            size={18}
            className={
              currentPage === "years" ? "text-amber-400" : "text-stone-400"
            }
          />
          <span className="text-sm">سال‌ها</span>
        </button>
        <button
          type="button"
          onClick={() => setPage("constants")}
          className={`w-full text-right px-3 py-2.5 flex items-center gap-3 rounded-lg transition-all duration-200 mb-1 ${
            currentPage === "constants"
              ? "bg-amber-500/10 text-amber-400 font-semibold"
              : "text-stone-300 hover:text-white hover:bg-stone-800/40"
          }`}
        >
          <Layers
            size={18}
            className={
              currentPage === "constants" ? "text-amber-400" : "text-stone-400"
            }
          />
          <span className="text-sm">مقادیر ثابت</span>
        </button>
        <button
          type="button"
          onClick={() => setPage("firmBalanceSheet")}
          className={`w-full text-right px-3 py-2.5 flex items-center gap-3 rounded-lg transition-all duration-200 mb-1 ${
            currentPage === "firmBalanceSheet"
              ? "bg-amber-500/10 text-amber-400 font-semibold"
              : "text-stone-300 hover:text-white hover:bg-stone-800/40"
          }`}
        >
          <Scale
            size={18}
            className={
              currentPage === "firmBalanceSheet"
                ? "text-amber-400"
                : "text-stone-400"
            }
          />
          <span className="text-sm">ترازنامه شرکت‌ها</span>
        </button>
        <button
          type="button"
          onClick={() => setPage("firmPnl")}
          className={`w-full text-right px-3 py-2.5 flex items-center gap-3 rounded-lg transition-all duration-200 mb-1 ${
            currentPage === "firmPnl"
              ? "bg-amber-500/10 text-amber-400 font-semibold"
              : "text-stone-300 hover:text-white hover:bg-stone-800/40"
          }`}
        >
          <LineChart
            size={18}
            className={
              currentPage === "firmPnl" ? "text-amber-400" : "text-stone-400"
            }
          />
          <span className="text-sm">سود و زیان شرکت‌ها</span>
        </button>
        <button
          type="button"
          onClick={() => setPage("firmEquityValue")}
          className={`w-full text-right px-3 py-2.5 flex items-center gap-3 rounded-lg transition-all duration-200 mb-1 ${
            currentPage === "firmEquityValue"
              ? "bg-amber-500/10 text-amber-400 font-semibold"
              : "text-stone-300 hover:text-white hover:bg-stone-800/40"
          }`}
        >
          <Landmark
            size={18}
            className={
              currentPage === "firmEquityValue"
                ? "text-amber-400"
                : "text-stone-400"
            }
          />
          <span className="text-sm">ارزش حقوق مالکانه</span>
        </button>

        <div className="my-3 mx-1 border-t border-stone-800/80" />
        <p className="px-3 mb-2 text-[10px] font-medium text-stone-500 uppercase tracking-widest">
          داشبوردها
        </p>
        <button
          type="button"
          onClick={() => setPage("industryGlance")}
          className={`w-full text-right px-3 py-2.5 flex items-center gap-3 rounded-lg transition-all duration-200 mb-1 ${
            currentPage === "industryGlance"
              ? "bg-amber-500/10 text-amber-400 font-semibold"
              : "text-stone-300 hover:text-white hover:bg-stone-800/40"
          }`}
        >
          <LayoutDashboard
            size={18}
            className={
              currentPage === "industryGlance"
                ? "text-amber-400"
                : "text-stone-400"
            }
          />
          <span className="text-sm">صنعت در یک نگاه</span>
        </button>
        <button
          type="button"
          onClick={() => setPage("salesProfitability")}
          className={`w-full text-right px-3 py-2.5 flex items-center gap-3 rounded-lg transition-all duration-200 mb-1 ${
            currentPage === "salesProfitability"
              ? "bg-amber-500/10 text-amber-400 font-semibold"
              : "text-stone-300 hover:text-white hover:bg-stone-800/40"
          }`}
        >
          <TrendingUp
            size={18}
            className={
              currentPage === "salesProfitability"
                ? "text-amber-400"
                : "text-stone-400"
            }
          />
          <span className="text-sm">سودآوری و فروش</span>
        </button>
        <button
          type="button"
          onClick={() => setPage("opsProductivity")}
          className={`w-full text-right px-3 py-2.5 flex items-center gap-3 rounded-lg transition-all duration-200 mb-1 ${
            currentPage === "opsProductivity"
              ? "bg-amber-500/10 text-amber-400 font-semibold"
              : "text-stone-300 hover:text-white hover:bg-stone-800/40"
          }`}
        >
          <Gauge
            size={18}
            className={
              currentPage === "opsProductivity"
                ? "text-amber-400"
                : "text-stone-400"
            }
          />
          <span className="text-sm">بازده و بهره‌وری عملیات</span>
        </button>
        <button
          type="button"
          onClick={() => setPage("opsProductivityTrend")}
          className={`w-full text-right px-3 py-2.5 flex items-center gap-3 rounded-lg transition-all duration-200 mb-1 ${
            currentPage === "opsProductivityTrend"
              ? "bg-amber-500/10 text-amber-400 font-semibold"
              : "text-stone-300 hover:text-white hover:bg-stone-800/40"
          }`}
        >
          <Activity
            size={18}
            className={
              currentPage === "opsProductivityTrend"
                ? "text-amber-400"
                : "text-stone-400"
            }
          />
          <span className="text-sm">روند بازده و بهره‌وری</span>
        </button>
        <button
          type="button"
          onClick={() => setPage("cashCycleTrend")}
          className={`w-full text-right px-3 py-2.5 flex items-center gap-3 rounded-lg transition-all duration-200 mb-1 ${
            currentPage === "cashCycleTrend"
              ? "bg-amber-500/10 text-amber-400 font-semibold"
              : "text-stone-300 hover:text-white hover:bg-stone-800/40"
          }`}
        >
          <RefreshCw
            size={18}
            className={
              currentPage === "cashCycleTrend"
                ? "text-amber-400"
                : "text-stone-400"
            }
          />
          <span className="text-sm">روند چرخه عملیاتی و نقد</span>
        </button>

        <div className="my-3 mx-1 border-t border-stone-800/80" />
        <p className="px-3 mb-2 text-[10px] font-medium text-stone-500 uppercase tracking-widest">
          تنظیمات
        </p>
        <button
          type="button"
          onClick={() => setPage("aiSettings")}
          className={`w-full text-right px-3 py-2.5 flex items-center gap-3 rounded-lg transition-all duration-200 mb-1 ${
            currentPage === "aiSettings"
              ? "bg-amber-500/10 text-amber-400 font-semibold"
              : "text-stone-300 hover:text-white hover:bg-stone-800/40"
          }`}
        >
          <Bot
            size={18}
            className={
              currentPage === "aiSettings" ? "text-amber-400" : "text-stone-400"
            }
          />
          <span className="text-sm">تنظیمات هوش مصنوعی</span>
        </button>

        <div className="my-3 mx-1 border-t border-stone-800/80" />
        <button
          type="button"
          onClick={() => setPage("account")}
          className={`w-full text-right px-3 py-2.5 flex items-center gap-3 rounded-lg transition-all duration-200 mb-1 ${
            currentPage === "account"
              ? "bg-amber-500/10 text-amber-400 font-semibold"
              : "text-stone-300 hover:text-white hover:bg-stone-800/40"
          }`}
        >
          <User
            size={18}
            className={
              currentPage === "account" ? "text-amber-400" : "text-stone-400"
            }
          />
          <span className="text-sm">اطلاعات کاربر</span>
        </button>
      </nav>

      <div className="p-5 border-t border-stone-800/60 bg-[#141210]">
        <div className="bg-stone-800/30 rounded-xl p-4 border border-stone-700/30">
          <div className="flex items-center justify-between mb-2">
            <p className="text-stone-500 text-[11px] font-medium uppercase tracking-widest">
              نقش
            </p>
            <span className="px-2 py-0.5 bg-amber-500/10 text-amber-400 text-[10px] rounded-full border border-amber-500/20">
              Admin
            </span>
          </div>
          <p className="text-stone-200 font-bold text-sm mb-1 truncate">
            {user?.fullName ?? "مدیر سامانه"}
          </p>
          <p className="text-stone-500 text-[11px] mb-4 truncate">
            {user?.email}
          </p>
          {onLogout && (
            <button
              type="button"
              onClick={() => void onLogout()}
              className="w-full text-[12px] text-rose-400 hover:text-rose-300 transition-colors flex items-center gap-2 justify-center py-2 bg-rose-500/10 hover:bg-rose-500/20 rounded-lg"
            >
              <LogOut size={12} />
              خروج
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminSidebar;
