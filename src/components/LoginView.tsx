import React, { useState } from 'react';
import {
  AlertCircle,
  CalendarPlus,
  Eye,
  EyeOff,
  Languages,
  Lock,
  LogIn,
  Moon,
  Sun,
  User,
} from 'lucide-react';
import { Language } from '../i18n/translations';
import { AuthenticatedStaff, authService } from '../services/authService';
import { DOCTOR_PROFILE } from '../types/clinic';
import { ClinicLogoImage, MotherBabyWatermarkSvg } from './ClinicLogoMark';

interface LoginViewProps {
  lang: Language;
  darkMode: boolean;
  onToggleLang: () => void;
  onToggleDarkMode: () => void;
  onLoginSuccess: (user: AuthenticatedStaff) => void;
  onOpenPatientPortal: () => void;
}

export function LoginView({
  lang,
  darkMode,
  onToggleLang,
  onToggleDarkMode,
  onLoginSuccess,
  onOpenPatientPortal,
}: LoginViewProps) {
  const isAr = lang === 'ar';
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      setErrorMsg(
        isAr
          ? 'يرجى إدخال اسم المستخدم وكلمة المرور.'
          : 'Please enter both username and password.'
      );
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    try {
      const { user } = await authService.login(username.trim(), password);
      onLoginSuccess(user);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : isAr
          ? 'تعذر تسجيل الدخول. يرجى التحقق من البيانات.'
          : 'Sign in failed. Please check your credentials.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col bg-[#FAF8F7] text-stone-900 dark:bg-stone-950 dark:text-stone-100">
      {/* Subtle Background Watermark */}
      <div
        className="pointer-events-none fixed inset-0 z-0 flex items-center justify-center text-[#7D5A5A] opacity-[0.045] dark:text-[#D5A79F] dark:opacity-[0.04] select-none"
        aria-hidden="true"
      >
        <MotherBabyWatermarkSvg className="h-[520px] w-[520px]" />
      </div>

      {/* Top Utility Bar */}
      <header className="relative z-10 flex items-center justify-between px-4 py-4 sm:px-8">
        <div className="flex items-center gap-2.5">
          <ClinicLogoImage size="sm" />
          <span className="hidden text-xs font-bold text-[#6E4E4E] dark:text-[#DFB6AE] sm:inline">
            {isAr ? DOCTOR_PROFILE.name : DOCTOR_PROFILE.nameEn}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleLang}
            title={isAr ? 'Switch to English' : 'التبديل للعربية'}
            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-bold text-stone-700 transition-colors hover:bg-stone-50 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200 dark:hover:bg-stone-800 whitespace-nowrap"
          >
            <Languages className="h-4 w-4 text-[#8A5E5A] dark:text-[#DFB6AE]" />
            <span>{isAr ? 'EN' : 'عربي'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleDarkMode}
            aria-label={darkMode ? 'تفعيل الوضع النهاري' : 'تفعيل الوضع الليلي'}
            title={darkMode ? 'الوضع النهاري' : 'الوضع الليلي'}
            className="inline-flex items-center justify-center rounded-lg border border-stone-200 bg-white p-1.5 text-stone-700 transition-colors hover:bg-stone-50 dark:border-stone-700 dark:bg-stone-900 dark:text-amber-300 dark:hover:bg-stone-800"
          >
            {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </header>

      {/* Main Centered Login Card */}
      <main className="relative z-10 flex flex-1 items-center justify-center px-4 pb-10 pt-2">
        <div className="w-full max-w-md space-y-5">
          <section className="rounded-2xl border border-[#E5D8D5] bg-white p-7 shadow-sm sm:p-8 dark:border-stone-800 dark:bg-stone-900">
            {/* Brand Identity */}
            <div className="flex flex-col items-center text-center">
              <ClinicLogoImage size="lg" />
              <h1 className="mt-4 text-xl font-bold text-[#6E4E4E] dark:text-[#E5C4BE]">
                {isAr ? DOCTOR_PROFILE.name : DOCTOR_PROFILE.nameEn}
              </h1>
              <p className="mt-1 text-xs font-semibold text-stone-600 dark:text-stone-400">
                {isAr
                  ? 'نظام إدارة عيادة النساء والتوليد والعقم والحقن المجهري'
                  : 'OB/GYN & Fertility Clinic Management System'}
              </p>
              <p className="mt-1 text-[11px] font-bold text-[#B47971]">
                {isAr ? DOCTOR_PROFILE.tagline : DOCTOR_PROFILE.taglineEn}
              </p>
            </div>

            <div className="my-5 border-t border-stone-100 dark:border-stone-800" />

            <div className="mb-4 text-center">
              <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">
                {isAr ? 'تسجيل دخول الطاقم الطبي والإدارة' : 'Staff & Admin Sign In'}
              </h2>
              <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">
                {isAr
                  ? 'مخصص لحسابات الإدارة والدكتور والتمريض'
                  : 'Authorized access for Admin, Doctor, and Nursing Staff'}
              </p>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="mb-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800 dark:border-rose-900/70 dark:bg-rose-950/50 dark:text-rose-300"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="login-username"
                  className="block text-xs font-bold text-stone-700 dark:text-stone-300"
                >
                  {isAr ? 'اسم المستخدم' : 'Username'}
                </label>
                <div className="relative mt-1.5">
                  <User
                    className={`pointer-events-none absolute top-3 h-4 w-4 text-stone-400 ${
                      isAr ? 'right-3.5' : 'left-3.5'
                    }`}
                  />
                  <input
                    id="login-username"
                    type="text"
                    autoComplete="username"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder={isAr ? 'مثال: admin أو doctor أو Clinic1' : 'e.g. admin, doctor, Clinic1'}
                    dir="ltr"
                    className={`w-full rounded-xl border border-stone-200 bg-stone-50 py-2.5 text-sm font-medium text-stone-900 placeholder:text-stone-400 focus:border-[#7B5656] focus:bg-white focus:font-bold focus:text-black focus:outline-none dark:border-stone-700 dark:bg-stone-800 dark:text-white dark:focus:bg-white dark:focus:font-bold dark:focus:text-black ${
                      isAr ? 'pr-10 pl-3.5 text-right' : 'pl-10 pr-3.5 text-left'
                    }`}
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-xs font-bold text-stone-700 dark:text-stone-300"
                >
                  {isAr ? 'كلمة المرور' : 'Password'}
                </label>
                <div className="relative mt-1.5">
                  <Lock
                    className={`pointer-events-none absolute top-3 h-4 w-4 text-stone-400 ${
                      isAr ? 'right-3.5' : 'left-3.5'
                    }`}
                  />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    dir="ltr"
                    className={`w-full rounded-xl border border-stone-200 bg-stone-50 py-2.5 text-sm font-medium text-stone-900 placeholder:text-stone-400 focus:border-[#7B5656] focus:bg-white focus:font-bold focus:text-black focus:outline-none dark:border-stone-700 dark:bg-stone-800 dark:text-white dark:focus:bg-white dark:focus:font-bold dark:focus:text-black ${
                      isAr ? 'pr-10 pl-10 text-right' : 'pl-10 pr-10 text-left'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
                    className={`absolute top-2.5 rounded p-0.5 text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 ${
                      isAr ? 'left-3' : 'right-3'
                    }`}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#6E4E4E] px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-[#5A3E3E] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <LogIn className="h-4 w-4" />
                <span>
                  {submitting
                    ? isAr
                      ? 'جاري التحقق...'
                      : 'Signing in...'
                    : isAr
                    ? 'تسجيل الدخول'
                    : 'Sign In'}
                </span>
              </button>
            </form>

            {/* Authorized Roles Legend (no passwords shown) */}
            <div className="mt-5 grid grid-cols-3 gap-2 rounded-xl border border-stone-100 bg-stone-50/80 p-2.5 text-center text-[11px] font-semibold text-stone-600 dark:border-stone-800 dark:bg-stone-800/50 dark:text-stone-400">
              <span>{isAr ? 'الإدارة' : 'Admin'}</span>
              <span className="border-x border-stone-200 dark:border-stone-700">
                {isAr ? 'الدكتور' : 'Doctor'}
              </span>
              <span>{isAr ? 'تمريض الفرعين' : 'Clinic Staff'}</span>
            </div>
          </section>

          {/* Direct Public Access for Patient Self-Booking */}
          <button
            type="button"
            onClick={onOpenPatientPortal}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#DFD2CE] bg-white/90 px-4 py-3 text-xs font-bold text-[#6E4E4E] transition-colors hover:bg-[#FAF1EF] dark:border-stone-800 dark:bg-stone-900 dark:text-[#E5C4BE] dark:hover:bg-stone-800"
          >
            <CalendarPlus className="h-4 w-4 text-[#B47971]" />
            <span>
              {isAr
                ? 'دخول بوابة حجز المرضى (حجز موعد جديد بدون تسجيل دخول)'
                : 'Open Patient Self-Booking Portal'}
            </span>
          </button>
        </div>
      </main>
    </div>
  );
}
