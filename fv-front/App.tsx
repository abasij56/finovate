import React, { useEffect, useState } from "react";
import { Page, UserType } from "./types";
import Sidebar from "./components/Sidebar";
import Auth from "./components/Auth";
import Login from "./components/Login";
import MacroEconomic from "./components/MacroEconomic";
import IndustryEconomic from "./components/IndustryEconomic";
import DataEntry from "./components/DataEntry";
import MyIndustries from "./components/MyIndustries";
import OrgMembers from "./components/OrgMembers";
import IndustryComparison from "./components/IndustryComparison";
import Modeling from "./components/Simulation";
import MasterBudget from "./components/MasterBudget";
import AiStrategic from "./components/AiStrategic";
import FinancialAnalysis from "./components/FinancialAnalysis";
import FinancialScenarioAnalysis from "./components/FinancialScenarioAnalysis";
import UserAccount from "./components/UserAccount";
import UserProfile from "./components/UserProfile";
import UserAccountMenu from "./components/UserAccountMenu";
import AdminPanel from "./components/AdminPanel";
import AdminIndustryGlance from "./components/AdminIndustryGlance";
import AdminSalesProfitability from "./components/AdminSalesProfitability";
import AdminOpsProductivity from "./components/AdminOpsProductivity";
import AdminOpsProductivityTrend from "./components/AdminOpsProductivityTrend";
import AdminCashCycleTrend from "./components/AdminCashCycleTrend";
import { Search, Bell } from "lucide-react";
import { useAuth, userTypeFromRole } from "./context/AuthContext";
import {
  canAccessPage,
  pageAccessDeniedMessage,
  resolveAllowedPage,
} from "./lib/orgAccess";

const App: React.FC = () => {
  const { user, isAuthenticated, isLoading, logout, avatarVersion } = useAuth();
  const [userType, setUserType] = useState<UserType>(UserType.None);
  const [currentPage, setCurrentPage] = useState<Page>(Page.DataEntryPnl);
  const [accessNotice, setAccessNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!isLoading && isAuthenticated && user && userType === UserType.None) {
      setUserType(userTypeFromRole(user.role));
    }
  }, [isLoading, isAuthenticated, user, userType]);

  useEffect(() => {
    if (userType !== UserType.Corporate || !user) return;
    const opts = {
      orgRole: user.orgRole,
      permissions: user.permissions,
    };
    if (canAccessPage(currentPage, opts)) return;
    setAccessNotice(pageAccessDeniedMessage(currentPage));
    setCurrentPage(resolveAllowedPage(currentPage, opts));
  }, [userType, user, currentPage]);

  const setPage = (page: Page) => {
    setAccessNotice(null);
    setCurrentPage(page);
  };

  const handleSetUserType = async (type: UserType) => {
    if (type === UserType.None) {
      await logout();
    }
    setUserType(type);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <p className="text-slate-500 font-medium">در حال بارگذاری...</p>
      </div>
    );
  }

  if (userType === UserType.None) {
    return <Auth setUserType={setUserType} />;
  }

  if (!isAuthenticated) {
    return (
      <Login userType={userType} onBack={() => handleSetUserType(UserType.None)} />
    );
  }

  const roleMatchesType =
    (userType === UserType.Admin && user?.role === "ADMIN") ||
    (userType === UserType.Corporate && user?.role === "CORPORATE") ||
    (userType === UserType.Individual && user?.role === "INDIVIDUAL");

  if (!roleMatchesType) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
        <div className="text-center max-w-md">
          <p className="text-slate-600 mb-4">
            نوع حساب انتخاب‌شده با نقش کاربر شما مطابقت ندارد.
          </p>
          <button
            onClick={() => handleSetUserType(UserType.None)}
            className="bg-slate-900 text-white px-6 py-3 rounded-xl font-medium"
          >
            بازگشت
          </button>
        </div>
      </div>
    );
  }

  if (userType === UserType.Admin) {
    return (
      <AdminPanel
        onSwitchAccountType={() => void handleSetUserType(UserType.None)}
      />
    );
  }

  if (userType === UserType.Individual) {
    return (
      <div className="min-h-screen bg-[#f8fafc] flex flex-col items-center justify-center p-6">
        <div className="text-center max-w-md">
          <div className="text-6xl mb-6">🚀</div>
          <h1 className="text-2xl font-bold text-slate-800 mb-4">
            بخش فردی / شخصی
          </h1>
          <p className="text-slate-500 mb-4 leading-relaxed">
            خوش آمدید {user?.fullName}
          </p>
          <p className="text-slate-500 mb-8 leading-relaxed">
            این بخش در حال توسعه است و به زودی با امکانات پیشرفته مدیریت ثروت
            شخصی در دسترس قرار خواهد گرفت.
          </p>
          <button
            onClick={() => handleSetUserType(UserType.None)}
            className="bg-slate-900 text-white px-6 py-3 rounded-xl font-medium hover:bg-slate-800 transition-colors"
          >
            خروج
          </button>
        </div>
      </div>
    );
  }

  const renderContent = () => {
    switch (currentPage) {
      case Page.MacroEconomic:
        return <MacroEconomic />;
      case Page.IndustryEconomic:
        return <IndustryEconomic />;
      case Page.DataEntryPnl:
        return <DataEntry activeTab="pnl" />;
      case Page.DataEntryBs:
        return <DataEntry activeTab="bs" />;
      case Page.DataEntryAssumptions:
        return <DataEntry activeTab="assumptions" />;
      case Page.DataEntryIndustry:
        return <DataEntry activeTab="industry" />;
      case Page.MyIndustries:
        return <MyIndustries />;
      case Page.OrgMembers:
        return <OrgMembers />;
      case Page.IndustryGlance:
        return <AdminIndustryGlance />;
      case Page.SalesProfitability:
        return <AdminSalesProfitability />;
      case Page.OpsProductivity:
        return <AdminOpsProductivity />;
      case Page.OpsProductivityTrend:
        return <AdminOpsProductivityTrend />;
      case Page.CashCycleTrend:
        return <AdminCashCycleTrend />;
      case Page.IndustryComparison:
        return <IndustryComparison />;
      case Page.Modeling:
        return <Modeling />;
      case Page.MasterBudget:
        return <MasterBudget />;
      case Page.AiStrategic:
        return <AiStrategic />;
      case Page.FinancialAnalysis:
        return <FinancialAnalysis />;
      case Page.FinancialScenarioAnalysis:
        return <FinancialScenarioAnalysis />;
      case Page.UserAccount:
        return <UserAccount />;
      case Page.UserProfile:
        return <UserProfile />;
      default:
        return <MacroEconomic />;
    }
  };

  return (
    <div className="flex min-h-screen bg-[#f8fafc] text-slate-900 selection:bg-blue-100">
      <Sidebar currentPage={currentPage} setPage={setPage} />

      <main className="flex-1 flex flex-col h-screen overflow-hidden">
        <header className="h-20 bg-white/80 backdrop-blur-md border-b border-slate-100 flex items-center justify-between px-10 shrink-0 relative z-40">
          <div className="flex items-center gap-6">
            <div className="relative">
              <input
                type="text"
                placeholder="جستجو در سامانه..."
                className="bg-slate-100 border-none rounded-xl px-4 py-2.5 pr-10 text-sm w-80 focus:ring-2 focus:ring-blue-500 outline-none"
              />
              <span className="absolute right-3 top-2.5 text-slate-400">
                <Search size={18} />
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <button
              type="button"
              className="w-10 h-10 flex items-center justify-center rounded-xl hover:bg-slate-100 text-slate-500 relative transition-colors"
            >
              <Bell size={20} />
              <span className="absolute top-2.5 right-2.5 w-2 h-2 bg-rose-500 rounded-full border-2 border-white"></span>
            </button>
            <div className="h-8 w-[1px] bg-slate-200 mx-2"></div>
            <UserAccountMenu
              user={user}
              avatarVersion={avatarVersion}
              onAccount={() => setPage(Page.UserAccount)}
              onSwitchAccountType={() => void handleSetUserType(UserType.None)}
              onLogout={logout}
            />
          </div>
        </header>

        <div className="p-8 flex-1 overflow-y-auto [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-slate-200 [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-slate-300 relative">
          {accessNotice && (
            <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              {accessNotice}
            </div>
          )}
          {renderContent()}
        </div>
      </main>
    </div>
  );
};

export default App;
