import React, { useState } from "react";
import AdminSidebar, { AdminPage } from "./AdminSidebar";
import UserAccount from "./UserAccount";
import AdminIndustries from "./AdminIndustries";
import AdminFirms from "./AdminFirms";
import AdminFiscalYears from "./AdminFiscalYears";
import AdminIndustryYearConstants from "./AdminIndustryYearConstants";
import AdminFirmBalanceSheet from "./AdminFirmBalanceSheet";
import AdminFirmPnl from "./AdminFirmPnl";
import AdminFirmEquityValue from "./AdminFirmEquityValue";
import AdminIndustryGlance from "./AdminIndustryGlance";
import AdminSalesProfitability from "./AdminSalesProfitability";
import AdminOpsProductivity from "./AdminOpsProductivity";
import AdminOpsProductivityTrend from "./AdminOpsProductivityTrend";
import AdminCashCycleTrend from "./AdminCashCycleTrend";
import AdminAiSettings from "./AdminAiSettings";
import UserAvatar from "./UserAvatar";
import { useAuth } from "../context/AuthContext";

const AdminPanel: React.FC = () => {
  const { user, logout, avatarVersion } = useAuth();
  const [currentPage, setCurrentPage] = useState<AdminPage>("account");

  const pageTitles: Record<AdminPage, { title: string; subtitle: string }> = {
    account: {
      title: "پنل مدیریت",
      subtitle: "مدیریت حساب و تنظیمات مدیر سامانه",
    },
    industries: {
      title: "مدیریت صنایع",
      subtitle: "تعریف و ویرایش صنایع سامانه",
    },
    firms: {
      title: "مدیریت شرکت‌ها",
      subtitle: "شرکت‌های بورسی (FirmDim) و اتصال به صنعت",
    },
    years: {
      title: "مدیریت سال‌ها",
      subtitle: "تعریف سال‌های مالی شمسی و میلادی",
    },
    constants: {
      title: "مقادیر ثابت سال و صنعت",
      subtitle: "نسبت‌های EV/SALE و EV/OpProfit",
    },
    firmBalanceSheet: {
      title: "ترازنامه شرکت‌ها",
      subtitle: "دادهٔ بازار BalanceSheet اکسل (شرکت بورسی × سال × سرفصل)",
    },
    firmPnl: {
      title: "سود و زیان شرکت‌ها",
      subtitle: "دادهٔ بازار Profit & Loss اکسل (شرکت بورسی × سال × سرفصل)",
    },
    firmEquityValue: {
      title: "ارزش حقوق مالکانه",
      subtitle: "دادهٔ بازار EquityValue اکسل (شرکت بورسی × سال)",
    },
    industryGlance: {
      title: "صنعت در یک نگاه",
      subtitle: "خلاصه ارزش، سرمایه عملیاتی، سودآوری و نسبت‌ها",
    },
    salesProfitability: {
      title: "سودآوری و فروش",
      subtitle: "روند فروش و سود و حاشیه سود عملیاتی / خالص",
    },
    opsProductivity: {
      title: "بازده و بهره‌وری عملیات",
      subtitle: "چرخه نقد، سرمایه به‌کاررفته و بازده عملیات در برابر بازده مورد انتظار",
    },
    opsProductivityTrend: {
      title: "روند بازده و بهره‌وری",
      subtitle: "روند سالانه ROIC، حاشیه عملیاتی و گردش سرمایه",
    },
    cashCycleTrend: {
      title: "روند چرخه‌های عملیاتی و چرخه وجه نقد",
      subtitle: "روند CCC و اجزای DIO / DSO / DPO",
    },
    aiSettings: {
      title: "تنظیمات هوش مصنوعی",
      subtitle: "پرووایدر پیش‌فرض، کلیدها، مدل‌ها و override تسک‌ها",
    },
  };

  const header = pageTitles[currentPage];

  const renderContent = () => {
    switch (currentPage) {
      case "industries":
        return <AdminIndustries />;
      case "firms":
        return <AdminFirms />;
      case "years":
        return <AdminFiscalYears />;
      case "constants":
        return <AdminIndustryYearConstants />;
      case "firmBalanceSheet":
        return <AdminFirmBalanceSheet />;
      case "firmPnl":
        return <AdminFirmPnl />;
      case "firmEquityValue":
        return <AdminFirmEquityValue />;
      case "industryGlance":
        return <AdminIndustryGlance />;
      case "salesProfitability":
        return <AdminSalesProfitability />;
      case "opsProductivity":
        return <AdminOpsProductivity />;
      case "opsProductivityTrend":
        return <AdminOpsProductivityTrend />;
      case "cashCycleTrend":
        return <AdminCashCycleTrend />;
      case "aiSettings":
        return <AdminAiSettings />;
      case "account":
        return <UserAccount />;
      default:
        return <UserAccount />;
    }
  };

  return (
    <div className="flex min-h-screen bg-[#fafaf9] text-stone-900 selection:bg-amber-100">
      <AdminSidebar
        currentPage={currentPage}
        setPage={setCurrentPage}
        user={user}
        onLogout={logout}
      />

      <main className="flex-1 flex flex-col h-screen overflow-hidden">
        <header className="h-20 bg-white/80 backdrop-blur-md border-b border-stone-100 flex items-center justify-between px-10 shrink-0">
          <div>
            <h2 className="text-lg font-black text-stone-800">{header.title}</h2>
            <p className="text-xs text-stone-500 mt-0.5">{header.subtitle}</p>
          </div>

          <button
            type="button"
            onClick={() => setCurrentPage("account")}
            className="flex items-center gap-3 cursor-pointer group"
          >
            <div className="text-right">
              <p className="text-xs font-bold text-stone-800 group-hover:text-amber-600 transition-colors">
                {user?.fullName}
              </p>
              <p className="text-[10px] text-stone-500 font-medium">
                {user?.title} — {user?.department}
              </p>
            </div>
            <UserAvatar
              fullName={user?.fullName ?? ""}
              hasAvatar={user?.hasAvatar}
              size={40}
              cacheKey={avatarVersion}
            />
          </button>
        </header>

        <div className="p-8 flex-1 overflow-y-auto [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-stone-200 [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-stone-300">
          {renderContent()}
        </div>
      </main>
    </div>
  );
};

export default AdminPanel;
