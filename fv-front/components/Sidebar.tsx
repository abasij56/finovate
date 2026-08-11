import React, { useState } from "react";
import { Page, UserType } from "../types";
import { AuthUser } from "../lib/api/types";
import {
  BarChart3,
  BrainCircuit,
  TrendingUp,
  Landmark,
  ChevronDown,
  ChevronLeft,
  Factory,
  Globe,
  Database,
  Scale,
  RefreshCw,
  Sparkles,
  User,
  LogOut,
  Building2,
  LineChart,
} from "lucide-react";

interface SidebarProps {
  currentPage: Page;
  setPage: (page: Page) => void;
  setUserType: (type: UserType) => void;
  user?: AuthUser | null;
  onLogout?: () => Promise<void>;
}

const Sidebar: React.FC<SidebarProps> = ({
  currentPage,
  setPage,
  setUserType,
  user,
  onLogout,
}) => {
  const [openMenus, setOpenMenus] = useState<Record<string, boolean>>({
    reporting: true,
    analysis: true,
  });

  const toggleMenu = (menu: string) => {
    setOpenMenus((prev) => ({ ...prev, [menu]: !prev[menu] }));
  };

  const navItems = [
    {
      id: "reporting",
      label: "گزارشگری",
      icon: <BarChart3 size={18} />,
      children: [
        {
          id: Page.MacroEconomic,
          label: "گزارشات کلان اقتصادی",
          icon: <Globe size={16} />,
        },
        {
          id: Page.IndustryEconomic,
          label: "گزارشات اقتصادی صنایع",
          icon: <Factory size={16} />,
        },
      ],
    },
    {
      id: "analysis",
      label: "تحلیل اقتصادی و استراتژیک",
      icon: <BrainCircuit size={18} />,
      children: [
        {
          id: Page.DataEntry,
          label: "ورودی داده‌های مالی",
          icon: <Database size={16} />,
        },
        {
          id: Page.IndustryComparison,
          label: "مقایسه با صنعت",
          icon: <Scale size={16} />,
        },
        {
          id: Page.FinancialAnalysis,
          label: "مشاهده اطلاعات تحلیل مالی",
          icon: <LineChart size={16} />,
        },
        {
          id: Page.AiStrategic,
          label: "تحلیل استراتژیک AI",
          icon: <Sparkles size={16} className="text-amber-500 animate-pulse" />,
        },
      ],
    },
    {
      id: Page.Modeling,
      label: "مدل‌سازی و برنامه‌ریزی مالی",
      icon: <TrendingUp size={18} />,
    },
    {
      id: Page.MasterBudget,
      label: "تهیه Master Budget",
      icon: <Landmark size={18} />,
    },
    {
      id: Page.UserProfile,
      label: "پروفایل کاربر",
      icon: <Building2 size={18} />,
    },
    {
      id: Page.UserAccount,
      label: "اطلاعات کاربر",
      icon: <User size={18} />,
    },
  ];

  return (
    <div className="w-72 bg-[#0f172a] h-screen sticky top-0 flex flex-col shadow-xl overflow-hidden border-l border-slate-800/60 z-50">
      {/* Branding */}
      <div className="px-6 py-8 flex items-center gap-3">
        <div className="w-9 h-9 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg flex items-center justify-center font-bold text-white text-lg shadow-lg shadow-blue-500/20 shrink-0">
          F
        </div>
        <h1 className="text-white text-xl font-black tracking-tight">
          FINOVATE{" "}
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-indigo-400">
            360
          </span>
        </h1>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-4 space-y-1 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
        {navItems.map((item) => {
          if (item.children) {
            return (
              <div key={item.id} className="mb-1">
                <button
                  onClick={() => toggleMenu(item.id)}
                  className="w-full text-right px-3 py-2.5 flex items-center justify-between text-slate-300 hover:text-white hover:bg-slate-800/40 rounded-lg transition-colors duration-200"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-slate-400">{item.icon}</span>
                    <span className="font-semibold text-sm">{item.label}</span>
                  </div>
                  <span
                    className={`text-slate-500 transition-transform duration-300 ${openMenus[item.id] ? "-rotate-90" : ""}`}
                  >
                    <ChevronLeft size={16} />
                  </span>
                </button>
                <div
                  className={`overflow-hidden transition-all duration-300 ease-in-out ${
                    openMenus[item.id]
                      ? "max-h-64 opacity-100 mt-1"
                      : "max-h-0 opacity-0"
                  }`}
                >
                  <div className="pr-5 pl-2 space-y-1 border-r-2 border-slate-800/60 mr-4">
                    {item.children.map((child) => {
                      const isActive = currentPage === child.id;
                      return (
                        <button
                          key={child.id}
                          onClick={() => setPage(child.id as Page)}
                          className={`w-full text-right pr-4 pl-3 py-2.5 flex items-center gap-2.5 rounded-lg transition-all duration-200 text-[13px] ${
                            isActive
                              ? "bg-blue-500/10 text-blue-400 font-medium"
                              : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/30"
                          }`}
                        >
                          <span
                            className={`${isActive ? "text-blue-400" : "text-slate-500"}`}
                          >
                            {child.icon}
                          </span>
                          <span>{child.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          }

          const isActive = currentPage === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setPage(item.id as Page)}
              className={`w-full text-right px-3 py-2.5 flex items-center gap-3 rounded-lg transition-all duration-200 mb-1 ${
                isActive
                  ? "bg-blue-500/10 text-blue-400 font-semibold"
                  : "text-slate-300 hover:text-white hover:bg-slate-800/40"
              }`}
            >
              <span
                className={`${isActive ? "text-blue-400" : "text-slate-400"}`}
              >
                {item.icon}
              </span>
              <span className="text-sm">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Footer / Account Type */}
      <div className="p-5 border-t border-slate-800/60 bg-[#0b1120]">
        <div className="bg-slate-800/30 rounded-xl p-4 border border-slate-700/30">
          <div className="flex items-center justify-between mb-2">
            <p className="text-slate-500 text-[11px] font-medium uppercase tracking-widest">
              نوع حساب
            </p>
            <span className="px-2 py-0.5 bg-blue-500/10 text-blue-400 text-[10px] rounded-full border border-blue-500/20">
              {user?.role === "ADMIN" ? "Admin" : "Enterprise"}
            </span>
          </div>
          <p className="text-slate-200 font-bold text-sm mb-1 truncate">
            {user?.fullName ?? "سازمانی / شرکتی"}
          </p>
          <p className="text-slate-500 text-[11px] mb-4 truncate">
            {user?.email}
          </p>
          <button
            onClick={() => setPage(Page.UserAccount)}
            className="w-full text-[12px] text-slate-300 hover:text-white transition-colors flex items-center gap-2 justify-center py-2 bg-slate-800/50 hover:bg-slate-700/50 rounded-lg mb-2"
          >
            <User size={12} />
            اطلاعات کاربر
          </button>
          <button
            onClick={() => setUserType(UserType.None)}
            className="w-full text-[12px] text-slate-400 hover:text-white transition-colors flex items-center gap-2 justify-center py-2 bg-slate-800/50 hover:bg-slate-700/50 rounded-lg mb-2"
          >
            <RefreshCw size={12} />
            تغییر نوع حساب
          </button>
          {onLogout && (
            <button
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

export default Sidebar;
