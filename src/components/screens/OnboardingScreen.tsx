import React, { useState } from 'react';
import { BookOpen, CheckCircle2, Clock, Moon, RefreshCw, Sparkles, Sun, Monitor } from 'lucide-react';
import { useStudy } from '../../store/StudyContext';
import { ThemeMode } from '../../types/study';

export const OnboardingScreen: React.FC = () => {
  const { data, completeOnboarding, updateSettings } = useStudy();
  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [studentName, setStudentName] = useState(data.settings.studentName || 'سارا محمدی');
  const [themeMode, setThemeMode] = useState<ThemeMode>(data.settings.themeMode);
  const [useSampleData, setUseSampleData] = useState(true);

  const handleThemeSelect = (mode: ThemeMode) => {
    setThemeMode(mode);
    updateSettings({ themeMode: mode });
  };

  const slides = [
    {
      icon: <Clock className="w-7 h-7" />,
      title: 'مدیریت حرفه‌ای مطالعه و تمرکز',
      description:
        'جلسات مطالعه خود را با زمان‌سنج پومودورو ثبت کنید، برای هر درس سرفصل و مبحث تعریف کنید و پیشرفت واقعی خود را ببینید.',
    },
    {
      icon: <RefreshCw className="w-7 h-7" />,
      title: 'مرور فاصله‌دار، آزمون‌ها و تکالیف',
      description:
        'فواصل مرور مباحث را به دلخواه تنظیم کنید، روزشمار آزمون‌ها را دنبال کنید و تمام کارهای درسی را در تقویم جلالی ببینید.',
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0B0F19] text-slate-900 dark:text-slate-100 flex items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-xl rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl overflow-hidden">
        {/* Progress bar */}
        <div className="grid grid-cols-3 gap-1.5 px-6 pt-6">
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className={`h-1.5 rounded-full transition-colors ${
                idx <= step ? 'bg-indigo-600' : 'bg-slate-200 dark:bg-slate-800'
              }`}
            />
          ))}
        </div>

        <div className="p-6 sm:p-8">
          {step < 2 ? (
            <div className="space-y-6">
              <div className="w-14 h-14 rounded-2xl bg-indigo-600/10 dark:bg-indigo-400/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                {slides[step].icon}
              </div>

              <div className="space-y-2.5">
                <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
                  دانش‌یار · دستیار شخصی مطالعه
                </p>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-slate-50 leading-snug">
                  {slides[step].title}
                </h1>
                <p className="text-sm sm:text-base leading-7 text-slate-600 dark:text-slate-300">
                  {slides[step].description}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                {[
                  { icon: <BookOpen className="w-4 h-4" />, text: 'آفلاین و سریع' },
                  { icon: <CheckCircle2 className="w-4 h-4" />, text: 'تقویم کامل جلالی' },
                  { icon: <Sparkles className="w-4 h-4" />, text: 'پشتیبان‌گیری محلی' },
                ].map((item) => (
                  <div
                    key={item.text}
                    className="flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 px-3 py-2.5 text-xs font-medium text-slate-700 dark:text-slate-200"
                  >
                    <span className="text-indigo-600 dark:text-indigo-400">{item.icon}</span>
                    <span>{item.text}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              <div>
                <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-slate-50">
                  شخصی‌سازی محیط مطالعه
                </h1>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  نام خود و ظاهر دلخواه برنامه را انتخاب کنید.
                </p>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="onboarding-name"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  نام یا نام مستعار
                </label>
                <input
                  id="onboarding-name"
                  type="text"
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  placeholder="مثلاً سارا محمدی"
                  className="w-full h-11 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="space-y-2">
                <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  تم ظاهری
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'light' as const, label: 'روشن', icon: <Sun className="w-4 h-4" /> },
                    { id: 'dark' as const, label: 'تیره', icon: <Moon className="w-4 h-4" /> },
                    { id: 'system' as const, label: 'سیستم', icon: <Monitor className="w-4 h-4" /> },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleThemeSelect(opt.id)}
                      className={`h-11 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                        themeMode === opt.id
                          ? 'border-indigo-600 bg-indigo-600 text-white'
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700'
                      }`}
                    >
                      {opt.icon}
                      <span>{opt.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  شروع اولیه داده‌ها
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setUseSampleData(true)}
                    className={`p-3 rounded-xl border text-right transition-colors min-h-[60px] ${
                      useSampleData
                        ? 'border-indigo-600 bg-indigo-50/70 dark:bg-indigo-950/40'
                        : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      شروع با داده‌های نمونه
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                      شامل درس‌ها، آزمون‌ها و جلسات آماده برای بررسی سریع
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setUseSampleData(false)}
                    className={`p-3 rounded-xl border text-right transition-colors min-h-[60px] ${
                      !useSampleData
                        ? 'border-indigo-600 bg-indigo-50/70 dark:bg-indigo-950/40'
                        : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      شروع با صفحه خالی
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                      ساخت درس‌ها و برنامه شخصی از ابتدا
                    </div>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Footer Controls */}
          <div className="mt-8 flex items-center justify-between gap-3">
            {step > 0 ? (
              <button
                type="button"
                onClick={() => setStep((s) => (s === 2 ? 1 : 0))}
                className="px-4 py-2.5 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 min-h-[44px]"
              >
                مرحله قبل
              </button>
            ) : (
              <button
                type="button"
                onClick={() => completeOnboarding({ studentName, themeMode, useSampleData: true })}
                className="px-3 py-2.5 rounded-xl text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 min-h-[44px]"
              >
                رد کردن
              </button>
            )}

            {step < 2 ? (
              <button
                type="button"
                onClick={() => setStep((s) => (s === 0 ? 1 : 2))}
                className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition-colors min-h-[44px]"
              >
                ادامه
              </button>
            ) : (
              <button
                type="button"
                onClick={() => completeOnboarding({ studentName, themeMode, useSampleData })}
                className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition-colors min-h-[44px]"
              >
                ورود به دانش‌یار
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
