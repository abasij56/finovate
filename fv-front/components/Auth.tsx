import React from "react";
import { UserType } from "../types";

interface AuthProps {
  setUserType: (type: UserType) => void;
}

const Auth: React.FC<AuthProps> = ({ setUserType }) => {
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 selection:bg-blue-100 relative overflow-hidden">
      {/* Background decoration */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden z-0">
        <div className="absolute -top-40 -right-40 w-96 h-96 bg-blue-400 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob"></div>
        <div className="absolute top-40 -left-40 w-96 h-96 bg-indigo-400 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-2000"></div>
        <div className="absolute -bottom-40 left-20 w-96 h-96 bg-purple-400 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-4000"></div>
      </div>

      <div className="max-w-4xl w-full grid grid-cols-1 md:grid-cols-2 gap-8 z-10">
        {/* Left Branding Panel */}
        <div className="bg-slate-900 rounded-3xl p-10 text-white shadow-2xl flex flex-col justify-between relative overflow-hidden group">
          <div className="absolute inset-0 bg-gradient-to-br from-blue-600/20 to-indigo-900/40 z-0"></div>

          <div className="relative z-10">
            <div className="w-14 h-14 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center font-bold text-white text-3xl shadow-lg shadow-blue-500/30 mb-8">
              F
            </div>
            <h1 className="text-4xl font-black tracking-tight mb-4">
              FINOVATE{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-indigo-400">
                360
              </span>
            </h1>
            <p className="text-slate-400 text-lg leading-relaxed">
              پلتفرم هوشمند مدیریت مالی و خلق ارزش.
              <br /> جامع‌ترین ابزار برای برنامه‌ریزی استراتژیک، مدلسازی و
              گزارشگری مالی مبتنی بر هوش مصنوعی.
            </p>
          </div>

          <div className="relative z-10 mt-12 bg-slate-800/50 backdrop-blur-md border border-slate-700/50 p-6 rounded-2xl">
            <p className="text-sm font-medium text-slate-300 italic">
              "دسترسی به بینش‌های عمیق مالی، کلید موفقیت در بازارهای پیچیده
              امروز است."
            </p>
          </div>
        </div>

        {/* Right Selection Panel */}
        <div className="bg-white rounded-3xl p-10 shadow-xl border border-slate-100 flex flex-col justify-center">
          <div className="text-center mb-10">
            <h2 className="text-2xl font-bold text-slate-800 mb-2">
              به سامانه خوش آمدید
            </h2>
            <p className="text-slate-500">
              لطفا نوع حساب کاربری خود را انتخاب کنید
            </p>
          </div>

          <div className="space-y-4">
            <button
              onClick={() => setUserType(UserType.Corporate)}
              className="w-full group bg-white border-2 border-slate-100 hover:border-blue-500 rounded-2xl p-6 text-right transition-all duration-300 hover:shadow-xl hover:shadow-blue-500/10"
            >
              <div className="flex items-center justify-between mb-2">
                <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center text-2xl group-hover:bg-blue-600 group-hover:text-white transition-colors">
                  🏢
                </div>
                <span className="text-slate-300 group-hover:text-blue-500 transition-colors">
                  ←
                </span>
              </div>
              <h3 className="text-lg font-bold text-slate-800 mb-1">
                سازمانی / شرکتی (Enterprise)
              </h3>
              <p className="text-sm text-slate-500 leading-relaxed">
                مناسب برای هلدینگ‌ها، شرکت‌های سرمایه‌گذاری و تیم‌های مالی با
                نیاز به گزارشات کلان و مدلسازی پیشرفته.
              </p>
            </button>

            <button
              onClick={() => setUserType(UserType.Individual)}
              className="w-full group bg-white border-2 border-slate-100 hover:border-indigo-500 rounded-2xl p-6 text-right transition-all duration-300 hover:shadow-xl hover:shadow-indigo-500/10"
            >
              <div className="flex items-center justify-between mb-2">
                <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center text-2xl group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                  👤
                </div>
                <span className="text-slate-300 group-hover:text-indigo-500 transition-colors">
                  ←
                </span>
              </div>
              <h3 className="text-lg font-bold text-slate-800 mb-1">
                فردی / شخصی (Personal)
              </h3>
              <p className="text-sm text-slate-500 leading-relaxed">
                مناسب برای افراد جهت مدیریت ثروت، بودجه‌بندی شخصی و تحلیل بازدهی
                سرمایه‌گذاری‌ها.
              </p>
            </button>

            <button
              onClick={() => setUserType(UserType.Admin)}
              className="w-full group bg-white border-2 border-slate-100 hover:border-amber-500 rounded-2xl p-6 text-right transition-all duration-300 hover:shadow-xl hover:shadow-amber-500/10"
            >
              <div className="flex items-center justify-between mb-2">
                <div className="w-12 h-12 bg-amber-50 text-amber-600 rounded-xl flex items-center justify-center text-2xl group-hover:bg-amber-600 group-hover:text-white transition-colors">
                  🛡️
                </div>
                <span className="text-slate-300 group-hover:text-amber-500 transition-colors">
                  ←
                </span>
              </div>
              <h3 className="text-lg font-bold text-slate-800 mb-1">
                مدیریت سامانه (Admin)
              </h3>
              <p className="text-sm text-slate-500 leading-relaxed">
                ورود مدیران سامانه برای مدیریت کاربران و تنظیمات پلتفرم.
              </p>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Auth;
