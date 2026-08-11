import React, { useState } from "react";
import { UserType } from "../types";
import {
  Mail,
  Lock,
  User,
  Building,
  ArrowRight,
  ArrowLeft,
} from "lucide-react";
import { useAuth, accountTypeFromUserType } from "../context/AuthContext";
import { ApiError } from "../lib/api/types";

interface LoginProps {
  userType: UserType;
  onBack: () => void;
}

const Login: React.FC<LoginProps> = ({ userType, onBack }) => {
  const { login } = useAuth();
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const isCorporate = userType === UserType.Corporate;
  const isAdmin = userType === UserType.Admin;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await login({
        email,
        password,
        accountType: accountTypeFromUserType(userType),
      });
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "خطا در ورود. لطفاً دوباره تلاش کنید.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen flex bg-slate-50 selection:bg-blue-100 font-sans"
      dir="rtl"
    >
      <div className="w-full lg:w-1/2 flex flex-col justify-center items-center p-8 lg:p-24 relative">
        <button
          onClick={onBack}
          className="absolute top-8 right-8 text-slate-500 hover:text-slate-800 transition-colors flex items-center gap-2 text-sm font-medium"
        >
          <ArrowRight size={16} />
          بازگشت به انتخاب حساب
        </button>

        <div className="w-full max-w-md animate-fade-in">
          <div className="mb-10 text-center">
            <h2 className="text-3xl font-black text-slate-800 mb-3 tracking-tight">
              {isLogin ? "ورود به سامانه" : "ثبت نام در سامانه"}
            </h2>
            <p className="text-slate-500">
              {isAdmin
                ? "ورود مدیران سامانه"
                : isCorporate
                  ? "ویژه سازمان‌ها و شرکت‌های سرمایه‌گذاری"
                  : "ویژه اشخاص و مدیریت ثروت فردی"}
            </p>
          </div>

          <form className="space-y-5" onSubmit={handleSubmit}>
            {!isLogin && (
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">
                  {isCorporate ? "نام شرکت / سازمان" : "نام و نام خانوادگی"}
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none text-slate-400">
                    {isCorporate ? <Building size={18} /> : <User size={18} />}
                  </div>
                  <input
                    type="text"
                    required
                    className="w-full bg-white border border-slate-200 rounded-xl py-3 pl-4 pr-12 text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                    placeholder={
                      isCorporate ? "مثال: هلدینگ تابان" : "مثال: علی رضایی"
                    }
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">
                ایمیل
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none text-slate-400">
                  <Mail size={18} />
                </div>
                <input
                  type="email"
                  required
                  dir="ltr"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl py-3 pl-4 pr-12 text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all text-left"
                  placeholder="name@company.com"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">
                رمز عبور
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none text-slate-400">
                  <Lock size={18} />
                </div>
                <input
                  type="password"
                  required
                  dir="ltr"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl py-3 pl-4 pr-12 text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all text-left"
                  placeholder="••••••••"
                />
              </div>
            </div>

            {error && (
              <p className="text-sm text-rose-600 bg-rose-50 border border-rose-100 rounded-xl px-4 py-3">
                {error}
              </p>
            )}

            {isLogin && (
              <div className="flex items-center justify-between mt-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="text-sm text-slate-600">
                    مرا به خاطر بسپار
                  </span>
                </label>
                <a
                  href="#"
                  className="text-sm font-semibold text-blue-600 hover:text-blue-700 transition-colors"
                >
                  فراموشی رمز عبور؟
                </a>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className={`w-full py-3.5 rounded-xl text-white font-bold text-lg flex items-center justify-center gap-2 transition-all transform hover:translate-y-[-1px] hover:shadow-lg disabled:opacity-60 disabled:transform-none ${
                isAdmin
                  ? "bg-amber-600 hover:bg-amber-700 shadow-amber-500/30"
                  : isCorporate
                    ? "bg-blue-600 hover:bg-blue-700 shadow-blue-500/30"
                    : "bg-indigo-600 hover:bg-indigo-700 shadow-indigo-500/30"
              }`}
            >
              {loading
                ? "در حال ورود..."
                : isLogin
                  ? "ورود به حساب کاربری"
                  : "ایجاد حساب کاربری"}
              <ArrowLeft size={18} />
            </button>
          </form>

          <div className="mt-8 text-center">
            <p className="text-slate-500 text-sm">
              {isLogin ? "حساب کاربری ندارید؟" : "قبلاً ثبت نام کرده‌اید؟"}{" "}
              <button
                onClick={() => setIsLogin(!isLogin)}
                className={`font-bold transition-colors ${
                  isCorporate
                    ? "text-blue-600 hover:text-blue-700"
                    : "text-indigo-600 hover:text-indigo-700"
                }`}
              >
                {isLogin ? "ثبت نام کنید" : "وارد شوید"}
              </button>
            </p>
          </div>
        </div>
      </div>

      <div
        className={`hidden lg:flex w-1/2 relative overflow-hidden flex-col justify-between p-12 ${
          isAdmin
            ? "bg-gradient-to-br from-stone-900 via-amber-900 to-stone-900"
            : isCorporate
              ? "bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900"
              : "bg-gradient-to-br from-slate-900 via-indigo-900 to-slate-900"
        }`}
      >
        <div className="absolute inset-0 opacity-20">
          <svg
            className="absolute w-full h-full"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <pattern
                id="grid"
                width="40"
                height="40"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M 40 0 L 0 0 0 40"
                  fill="none"
                  stroke="white"
                  strokeWidth="0.5"
                />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#grid)" />
          </svg>
        </div>

        <div
          className={`absolute top-20 right-20 w-64 h-64 rounded-full mix-blend-multiply filter blur-3xl opacity-40 animate-blob ${
            isAdmin ? "bg-amber-500" : isCorporate ? "bg-blue-500" : "bg-indigo-500"
          }`}
        ></div>
        <div
          className={`absolute bottom-20 left-20 w-64 h-64 rounded-full mix-blend-multiply filter blur-3xl opacity-40 animate-blob animation-delay-2000 ${
            isAdmin ? "bg-orange-500" : isCorporate ? "bg-cyan-500" : "bg-purple-500"
          }`}
        ></div>

        <div className="relative z-10 flex items-center gap-3">
          <div className="w-10 h-10 bg-white/10 rounded-xl backdrop-blur-md border border-white/20 flex items-center justify-center font-bold text-white text-xl">
            F
          </div>
          <h1 className="text-white text-2xl font-black tracking-tight">
            FINOVATE <span className="text-white/70">360</span>
          </h1>
        </div>

        <div className="relative z-10 max-w-lg">
          <h2 className="text-4xl lg:text-5xl font-black text-white leading-tight mb-6 whitespace-pre-line">
            {isAdmin
              ? "مدیریت سامانه،\nکنترل متمرکز"
              : isCorporate
                ? "هوشمندی مالی،\nخلق ارزش پایدار"
                : "مدیریت هوشمند ثروت،\nآینده‌ای روشن"}
          </h2>
          <p className="text-lg text-blue-100/80 leading-relaxed font-light mb-8">
            {isAdmin
              ? "پنل اختصاصی مدیران برای مدیریت کاربران، تنظیمات و نظارت بر سامانه."
              : isCorporate
                ? "پلتفرم جامع مدیریت مالی، برنامه‌ریزی استراتژیک و گزارشگری مبتنی بر هوش مصنوعی برای سازمان‌های پیشرو."
                : "بینش عمیق بر دارایی‌ها، تحلیل دقیق سرمایه‌گذاری‌ها و مسیر اختصاصی رشد ثروت فردی شما."}
          </p>
        </div>

        <div className="relative z-10">
          <p className="text-sm text-white/50">
            {isAdmin
              ? "دسترسی محدود به کاربران با نقش مدیر سامانه"
              : isCorporate
                ? "مورد اعتماد بیش از ۱۰۰۰ مدیر مالی و استراتژیست ارشد در سراسر کشور"
                : "همراه بیش از هزاران سرمایه‌گذار موفق در مدیریت دارایی"}
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
