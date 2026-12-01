import React from 'react';
import {
  BarChart3,
  BookOpen,
  Calendar,
  CalendarClock,
  CheckSquare,
  Clock,
  Home,
  LayoutGrid,
  Moon,
  RefreshCw,
  Sun,
  X,
} from 'lucide-react';
import { StudyProvider, useStudy } from './store/StudyContext';
import { PrimaryTab } from './types/study';
import { toPersianDigits } from './utils/jalali';
import { OfflineBanner, PWAInstallButton } from './components/common/PWAInstallBanner';
import { OnboardingScreen } from './components/screens/OnboardingScreen';
import { DashboardScreen } from './components/screens/DashboardScreen';
import { SubjectsScreen } from './components/screens/SubjectsScreen';
import { SubjectDetailScreen } from './components/screens/SubjectDetailScreen';
import { TasksScreen } from './components/screens/TasksScreen';
import { FocusTimerScreen } from './components/screens/FocusTimerScreen';
import { SessionSummaryScreen } from './components/screens/SessionSummaryScreen';
import { StudyHistoryScreen } from './components/screens/StudyHistoryScreen';
import { ExamsScreen } from './components/screens/ExamsScreen';
import { ExamDetailScreen } from './components/screens/ExamDetailScreen';
import { ReviewsScreen } from './components/screens/ReviewsScreen';
import { ReviewDetailScreen } from './components/screens/ReviewDetailScreen';
import { StatisticsScreen } from './components/screens/StatisticsScreen';
import { CalendarScreen } from './components/screens/CalendarScreen';
import { WidgetsScreen } from './components/screens/WidgetsScreen';
import {
  AppearanceSettingsScreen,
  BackupRestoreScreen,
  GeneralSettingsScreen,
  MoreHubScreen,
  NotificationSettingsScreen,
} from './components/screens/MoreAndSettingsScreens';

const PRIMARY_TABS: { id: PrimaryTab; label: string; icon: React.ReactNode }[] = [
  { id: 'home', label: 'خانه', icon: <Home className="w-5 h-5" /> },
  { id: 'subjects', label: 'درس‌ها', icon: <BookOpen className="w-5 h-5" /> },
  { id: 'focus', label: 'تمرکز', icon: <Clock className="w-5 h-5" /> },
  { id: 'tasks', label: 'کارها', icon: <CheckSquare className="w-5 h-5" /> },
  { id: 'more', label: 'بیشتر', icon: <LayoutGrid className="w-5 h-5" /> },
];

const AppShell: React.FC = () => {
  const {
    data,
    timer,
    route,
    activeTab,
    toasts,
    switchTab,
    navigate,
    updateSettings,
    dismissToast,
  } = useStudy();

  if (!data.settings.onboardingCompleted) {
    return <OnboardingScreen />;
  }

  const pd = data.settings.usePersianDigits;
  const isDark =
    data.settings.themeMode === 'dark' ||
    (data.settings.themeMode === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);

  const toggleDarkQuick = () => {
    updateSettings({ themeMode: isDark ? 'light' : 'dark' });
  };

  const renderRoute = () => {
    switch (route.name) {
      case 'home':
        return <DashboardScreen />;
      case 'subjects':
        return <SubjectsScreen />;
      case 'subject-detail':
        return <SubjectDetailScreen subjectId={route.subjectId} />;
      case 'focus':
        return <FocusTimerScreen />;
      case 'session-summary':
        return <SessionSummaryScreen sessionId={route.sessionId} />;
      case 'study-history':
        return <StudyHistoryScreen />;
      case 'tasks':
        return <TasksScreen />;
      case 'more':
        return <MoreHubScreen />;
      case 'exams':
        return <ExamsScreen />;
      case 'exam-detail':
        return <ExamDetailScreen examId={route.examId} />;
      case 'reviews':
        return <ReviewsScreen />;
      case 'review-detail':
        return <ReviewDetailScreen reviewId={route.reviewId} />;
      case 'statistics':
        return <StatisticsScreen />;
      case 'calendar':
        return <CalendarScreen />;
      case 'widgets':
        return <WidgetsScreen />;
      case 'settings-notifications':
        return <NotificationSettingsScreen />;
      case 'settings-appearance':
        return <AppearanceSettingsScreen />;
      case 'settings-backup':
        return <BackupRestoreScreen />;
      case 'settings-general':
        return <GeneralSettingsScreen />;
    }
  };

  const mm = String(Math.floor(timer.remainingSeconds / 60)).padStart(2, '0');
  const ss = String(timer.remainingSeconds % 60).padStart(2, '0');

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0B0F19] text-slate-900 dark:text-slate-100 flex flex-col">
      {/* Compact Sticky Top App Bar (56px) */}
      <header className="sticky top-0 z-30 h-14 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/85 dark:bg-[#0B0F19]/85 backdrop-blur-md">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => switchTab('home')}
            className="text-base sm:text-lg font-extrabold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap shrink-0"
          >
            دانش‌یار
          </button>

          <div className="flex items-center gap-2 shrink-0">
            {timer.status === 'running' && route.name !== 'focus' && (
              <button
                type="button"
                onClick={() => navigate({ name: 'focus' })}
                className="px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-bold font-mono-tabular whitespace-nowrap shrink-0 min-h-[36px]"
              >
                {toPersianDigits(`${mm}:${ss}`, pd)}
              </button>
            )}

            <PWAInstallButton variant="compact" />

            <button
              type="button"
              onClick={toggleDarkQuick}
              aria-label={isDark ? 'تغییر به تم روشن' : 'تغییر به تم تیره'}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area with Desktop Sidebar + Responsive Canvas */}
      <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-5 pb-24 lg:pb-8 flex gap-6">
        {/* Desktop Navigation Rail */}
        <aside className="hidden lg:flex flex-col w-60 shrink-0 space-y-6">
          <nav aria-label="منوی اصلی" className="space-y-1">
            {PRIMARY_TABS.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => switchTab(tab.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors min-h-[44px] ${
                    active
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Desktop Quick Links to Secondary Study Tools */}
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-1">
            <p className="px-3.5 pb-1 text-[11px] font-semibold text-slate-400 dark:text-slate-500">
              ابزارهای مطالعه
            </p>
            {[
              { name: 'exams' as const, label: 'آزمون‌ها', icon: <CalendarClock className="w-4 h-4" /> },
              { name: 'reviews' as const, label: 'مرکز مرور', icon: <RefreshCw className="w-4 h-4" /> },
              { name: 'statistics' as const, label: 'آمار و عملکرد', icon: <BarChart3 className="w-4 h-4" /> },
              { name: 'calendar' as const, label: 'تقویم جلالی', icon: <Calendar className="w-4 h-4" /> },
            ].map((item) => {
              const active = route.name === item.name;
              return (
                <button
                  key={item.name}
                  type="button"
                  onClick={() => navigate({ name: item.name })}
                  className={`w-full flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors min-h-[40px] ${
                    active
                      ? 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </aside>

        <main className="flex-1 min-w-0">{renderRoute()}</main>
      </div>

      {/* Fixed 5-Tab Bottom Navigation Bar (Mobile & Tablet) */}
      <nav
        aria-label="ناوبری پایین"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 border-t border-slate-200/80 dark:border-slate-800/80 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md pb-safe"
      >
        <div className="grid grid-cols-5 items-center h-16 max-w-lg mx-auto">
          {PRIMARY_TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => switchTab(tab.id)}
                className={`flex flex-col items-center justify-center gap-0.5 h-full min-h-[48px] transition-colors ${
                  active
                    ? 'text-indigo-600 dark:text-indigo-400 font-bold'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {tab.icon}
                <span className="text-[11px] tracking-tight whitespace-nowrap">
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Toast Feedback Stack */}
      {toasts.length > 0 && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 flex flex-col gap-2 w-[90%] max-w-sm pointer-events-none">
          {toasts.map((t) => (
            <div
              key={t.id}
              role="status"
              className="pointer-events-auto flex items-center justify-between gap-3 rounded-xl bg-slate-900 dark:bg-slate-800 text-white px-4 py-2.5 text-xs font-medium shadow-lg border border-slate-800 dark:border-slate-700"
            >
              <span>{t.text}</span>
              <button
                type="button"
                onClick={() => dismissToast(t.id)}
                aria-label="بستن پیام"
                className="text-slate-400 hover:text-white p-1"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      <OfflineBanner />
    </div>
  );
};

export default function App() {
  return (
    <StudyProvider>
      <AppShell />
    </StudyProvider>
  );
}
