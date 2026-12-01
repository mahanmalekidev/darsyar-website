import React, { useState } from 'react';
import { Download, Smartphone, WifiOff } from 'lucide-react';
import { usePWAInstall } from '../../hooks/usePWAInstall';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import { ModalSheet } from './ModalSheet';

export const PWAInstallButton: React.FC<{ variant?: 'compact' | 'card' }> = ({
  variant = 'compact',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    if (variant === 'card') {
      return (
        <button
          type="button"
          onClick={install}
          className="w-full flex items-center justify-between gap-3 rounded-2xl border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/80 dark:bg-indigo-950/40 p-4 text-right transition-colors hover:bg-indigo-100/70 dark:hover:bg-indigo-950/60 min-h-[56px]"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                نصب اپلیکیشن روی موبایل
              </div>
              <div className="text-xs text-slate-600 dark:text-slate-400">
                اجرای تمام‌صفحه و دسترسی آفلاین سریع از صفحه اصلی
              </div>
            </div>
          </div>
          <span className="px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold shrink-0">
            نصب
          </span>
        </button>
      );
    }

    return (
      <button
        type="button"
        onClick={install}
        className="flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-3 py-2 text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
      >
        <Download className="w-4 h-4" />
        <span>نصب برنامه</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
        >
          <Smartphone className="w-4 h-4" />
          <span>نصب در آیفون</span>
        </button>

        <ModalSheet
          open={showIOSGuide}
          onClose={() => setShowIOSGuide(false)}
          title="افزودن به صفحه اصلی در آیفون و آیپد"
          footer={
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold min-h-[44px]"
            >
              متوجه شدم
            </button>
          }
        >
          <ol className="space-y-2.5 text-sm leading-7 text-slate-700 dark:text-slate-300 list-decimal list-inside">
            <li>در نوار پایین مرورگر سافاری، دکمه اشتراک‌گذاری (Share) را لمس کنید.</li>
            <li>صفحه را به پایین بکشید و گزینه «Add to Home Screen» را انتخاب نمایید.</li>
            <li>روی «Add» بزنید تا آیکون دانش‌یار به صفحه اصلی اضافه شود.</li>
          </ol>
        </ModalSheet>
      </>
    );
  }

  return null;
};

export const OfflineBanner: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 lg:bottom-5 left-4 z-40 flex items-center gap-2 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white shadow-lg"
    >
      <WifiOff className="w-4 h-4 shrink-0" />
      <span>حالت آفلاین فعال است · داده‌ها به‌صورت محلی ذخیره می‌شوند</span>
    </div>
  );
};
