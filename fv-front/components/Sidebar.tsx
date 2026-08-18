import React, { useEffect, useMemo, useState } from "react";
import { Page } from "../types";
import {
  BarChart3,
  BrainCircuit,
  TrendingUp,
  Landmark,
  ChevronLeft,
  Factory,
  Globe,
  Database,
  Scale,
  RefreshCw,
  Sparkles,
  Building2,
  LineChart,
  FileSpreadsheet,
  Calculator,
  Trophy,
  LayoutDashboard,
  Gauge,
  Activity,
  Users,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { canAccessPage } from "../lib/orgAccess";

const DATA_ENTRY_PAGES: Page[] = [
  Page.DataEntryPnl,
  Page.DataEntryBs,
  Page.DataEntryAssumptions,
  Page.DataEntryIndustry,
  Page.MyIndustries,
  Page.OrgMembers,
];

const DASHBOARD_PAGES: Page[] = [
  Page.IndustryGlance,
  Page.SalesProfitability,
  Page.OpsProductivity,
  Page.OpsProductivityTrend,
  Page.CashCycleTrend,
];

interface SidebarProps {
  currentPage: Page;
  setPage: (page: Page) => void;
}

type NavChild = {
  id: Page;
  label: string;
  icon: React.ReactNode;
};

type NavItem = {
  id: string | Page;
  label: string;
  icon: React.ReactNode;
  maxHeight?: string;
  children?: NavChild[];
};

const Sidebar: React.FC<SidebarProps> = ({ currentPage, setPage }) => {
  const { user } = useAuth();
  const isOwner = user?.orgRole === "OWNER";

  const canAccess = (page: Page): boolean =>
    canAccessPage(page, {
      orgRole: user?.orgRole,
      permissions: user?.permissions,
    });

  const [openMenus, setOpenMenus] = useState<Record<string, boolean>>({
    dataEntry: true,
    dashboards: true,
    reporting: true,
    analysis: true,
  });

  useEffect(() => {
    if (DATA_ENTRY_PAGES.includes(currentPage)) {
      setOpenMenus((prev) => ({ ...prev, dataEntry: true }));
    }
    if (DASHBOARD_PAGES.includes(currentPage)) {
      setOpenMenus((prev) => ({ ...prev, dashboards: true }));
    }
  }, [currentPage]);

  const toggleMenu = (menu: string) => {
    setOpenMenus((prev) => ({ ...prev, [menu]: !prev[menu] }));
  };

  const navItems = useMemo(() => {
    const all: NavItem[] = [
      {
        id: "dataEntry",
        label: "ورود اطلاعات",
        icon: <Database size={18} />,
        maxHeight: "max-h-80",
        children: [
          {
            id: Page.DataEntryPnl,
            label: "سود و زیان (P&L)",
            icon: <FileSpreadsheet size={16} />,
          },
          {
            id: Page.DataEntryBs,
            label: "ترازنامه (Balance Sheet)",
            icon: <Scale size={16} />,
          },
          {
            id: Page.DataEntryAssumptions,
            label: "مفروضات و رشد",
            icon: <Calculator size={16} />,
          },
          {
            id: Page.DataEntryIndustry,
            label: "بنچ‌مارک صنعت",
            icon: <Trophy size={16} />,
          },
          {
            id: Page.MyIndustries,
            label: "صنایع من",
            icon: <Factory size={16} />,
          },
          ...(isOwner
            ? [
                {
                  id: Page.OrgMembers,
                  label: "اعضای سازمان",
                  icon: <Users size={16} />,
                },
              ]
            : []),
        ],
      },
      {
        id: "dashboards",
        label: "داشبوردها",
        icon: <LayoutDashboard size={18} />,
        maxHeight: "max-h-96",
        children: [
          {
            id: Page.IndustryGlance,
            label: "صنعت در یک نگاه",
            icon: <LayoutDashboard size={16} />,
          },
          {
            id: Page.SalesProfitability,
            label: "سودآوری و فروش",
            icon: <TrendingUp size={16} />,
          },
          {
            id: Page.OpsProductivity,
            label: "بازده و بهره‌وری عملیات",
            icon: <Gauge size={16} />,
          },
          {
            id: Page.OpsProductivityTrend,
            label: "روند بازده و بهره‌وری",
            icon: <Activity size={16} />,
          },
          {
            id: Page.CashCycleTrend,
            label: "روند چرخه عملیاتی و نقد",
            icon: <RefreshCw size={16} />,
          },
        ],
      },
      {
        id: "reporting",
        label: "گزارشگری",
        icon: <BarChart3 size={18} />,
        maxHeight: "max-h-64",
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
        maxHeight: "max-h-80",
        children: [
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
            id: Page.FinancialScenarioAnalysis,
            label: "تحلیل مالی",
            icon: <Calculator size={16} />,
          },
          {
            id: Page.AiStrategic,
            label: "تحلیل استراتژیک AI",
            icon: (
              <Sparkles size={16} className="text-amber-500 animate-pulse" />
            ),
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
    ];

    return all
      .map((item) => {
        if (item.children) {
          const children = item.children.filter((c) => canAccess(c.id));
          if (children.length === 0) return null;
          return { ...item, children };
        }
        if (typeof item.id === "string" && Object.values(Page).includes(item.id as Page)) {
          return canAccess(item.id as Page) ? item : null;
        }
        return item;
      })
      .filter(Boolean) as NavItem[];
  }, [user?.orgRole, user?.permissions]);

  return (
    <div className="w-72 bg-[#0f172a] h-screen sticky top-0 flex flex-col shadow-xl overflow-hidden border-l border-slate-800/60 z-50">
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

      <nav className="flex-1 overflow-y-auto px-4 pb-4 space-y-1 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
        {navItems.map((item) => {
          if (item.children) {
            const panelMaxHeight = item.maxHeight ?? "max-h-64";
            return (
              <div key={String(item.id)} className="mb-1">
                <button
                  onClick={() => toggleMenu(String(item.id))}
                  className="w-full text-right px-3 py-2.5 flex items-center justify-between text-slate-300 hover:text-white hover:bg-slate-800/40 rounded-lg transition-colors duration-200"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={
                        openMenus[String(item.id)]
                          ? "text-blue-400"
                          : "text-slate-400"
                      }
                    >
                      {item.icon}
                    </span>
                    <span className="text-sm font-medium">{item.label}</span>
                  </div>
                  <ChevronLeft
                    size={14}
                    className={`transition-transform duration-200 text-slate-500 ${
                      openMenus[String(item.id)] ? "-rotate-90" : ""
                    }`}
                  />
                </button>
                <div
                  className={`overflow-hidden transition-all duration-300 ease-in-out ${
                    openMenus[String(item.id)]
                      ? `${panelMaxHeight} opacity-100`
                      : "max-h-0 opacity-0"
                  }`}
                >
                  <div className="pr-4 mt-1 space-y-0.5 border-r border-slate-800/80 mr-4">
                    {item.children.map((child) => {
                      const isActive = currentPage === child.id;
                      return (
                        <button
                          key={child.id}
                          onClick={() => setPage(child.id)}
                          className={`w-full text-right px-3 py-2 flex items-center gap-3 rounded-lg text-sm transition-all duration-200 ${
                            isActive
                              ? "bg-blue-500/10 text-blue-400 font-semibold"
                              : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/30"
                          }`}
                        >
                          <span
                            className={
                              isActive ? "text-blue-400" : "text-slate-500"
                            }
                          >
                            {child.icon}
                          </span>
                          {child.label}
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
              key={String(item.id)}
              onClick={() => setPage(item.id as Page)}
              className={`w-full text-right px-3 py-2.5 flex items-center gap-3 rounded-lg transition-all duration-200 mb-1 ${
                isActive
                  ? "bg-blue-500/10 text-blue-400 font-semibold"
                  : "text-slate-300 hover:text-white hover:bg-slate-800/40"
              }`}
            >
              <span className={isActive ? "text-blue-400" : "text-slate-400"}>
                {item.icon}
              </span>
              <span className="text-sm">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};

export default Sidebar;
