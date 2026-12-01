import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { createEmptyData, createSeedData } from '../data/seedData';
import {
  AcademicEvent,
  AppData,
  AppSettings,
  Chapter,
  Exam,
  FocusTimerState,
  PrimaryTab,
  ReviewItem,
  RouteView,
  StudySession,
  Subject,
  TaskItem,
  TimerPhase,
  Topic,
  TopicStatus,
} from '../types/study';
import { addDaysISO, formatDurationFa, getTodayISO, toPersianDigits } from '../utils/jalali';
import { playTimerChime, sendLocalNotification } from '../utils/soundAndNotify';

const STORAGE_KEY = 'daneshyar_app_data_v1';
const TIMER_STORAGE_KEY = 'daneshyar_timer_state_v1';
const IDB_NAME = 'daneshyar_offline_db';
const IDB_STORE = 'kv_store';

export interface ToastMessage {
  id: string;
  text: string;
  tone: 'success' | 'info' | 'warning' | 'error';
}

function genId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

// Lightweight IndexedDB mirror for robust offline persistence
function saveToIndexedDB(key: string, value: unknown): void {
  if (typeof indexedDB === 'undefined') return;
  try {
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => {
      const db = req.result;
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(value, key);
    };
  } catch {
    // Fallback to localStorage already persisted synchronously
  }
}

function loadInitialAppData(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AppData;
      if (parsed && Array.isArray(parsed.subjects) && parsed.settings) {
        return {
          ...createEmptyData(),
          ...parsed,
          events: Array.isArray(parsed.events) ? parsed.events : [],
        };
      }
    }
  } catch {
    // Ignore parse error and fall back to seed data
  }
  return createSeedData(false);
}

function loadInitialTimer(data: AppData): FocusTimerState {
  const defaultFocus = data.settings.defaultFocusMinutes || 25;
  const defaultShort = data.settings.defaultShortBreakMinutes || 5;
  const defaultLong = data.settings.defaultLongBreakMinutes || 15;
  const fallbackSubject = data.subjects[0]?.id || '';

  try {
    const raw = localStorage.getItem(TIMER_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as FocusTimerState;
      if (parsed && typeof parsed.focusMinutes === 'number') {
        if (parsed.status === 'running' && parsed.targetEndTime) {
          const rem = Math.max(0, Math.ceil((parsed.targetEndTime - Date.now()) / 1000));
          return { ...parsed, remainingSeconds: rem };
        }
        return parsed;
      }
    }
  } catch {
    // Ignore
  }

  return {
    phase: 'focus',
    status: 'idle',
    focusMinutes: defaultFocus,
    shortBreakMinutes: defaultShort,
    longBreakMinutes: defaultLong,
    cyclesBeforeLongBreak: 4,
    completedCycles: 0,
    subjectId: fallbackSubject,
    topicId: undefined,
    targetEndTime: null,
    remainingSeconds: defaultFocus * 60,
    sessionStartedAt: null,
  };
}

interface StudyContextValue {
  data: AppData;
  timer: FocusTimerState;
  route: RouteView;
  activeTab: PrimaryTab;
  toasts: ToastMessage[];
  navigate: (view: RouteView) => void;
  goBack: () => void;
  switchTab: (tab: PrimaryTab) => void;
  showToast: (text: string, tone?: ToastMessage['tone']) => void;
  dismissToast: (id: string) => void;

  // Onboarding & settings
  completeOnboarding: (options: { studentName: string; themeMode: AppSettings['themeMode']; useSampleData: boolean }) => void;
  reopenOnboarding: () => void;
  updateSettings: (patch: Partial<AppSettings>) => void;
  updateNotificationSettings: (patch: Partial<AppSettings['notifications']>) => void;

  // Subjects, Chapters, Topics
  addSubject: (input: Omit<Subject, 'id' | 'createdAt'>) => Subject;
  updateSubject: (id: string, patch: Partial<Omit<Subject, 'id' | 'createdAt'>>) => void;
  deleteSubject: (id: string) => void;
  addChapter: (subjectId: string, title: string) => Chapter;
  updateChapter: (id: string, title: string) => void;
  deleteChapter: (id: string) => void;
  addTopic: (subjectId: string, chapterId: string, title: string, notes?: string) => Topic;
  updateTopic: (id: string, patch: Partial<Omit<Topic, 'id' | 'subjectId' | 'chapterId'>>) => void;
  setTopicStatus: (id: string, status: TopicStatus) => void;
  deleteTopic: (id: string) => void;

  // Focus Timer & Sessions
  startTimer: () => void;
  pauseTimer: () => void;
  resumeTimer: () => void;
  stopTimer: (saveIfElapsed?: boolean) => StudySession | null;
  skipTimerPhase: () => void;
  setTimerPhase: (phase: TimerPhase) => void;
  updateTimerConfig: (patch: Partial<Pick<FocusTimerState, 'focusMinutes' | 'shortBreakMinutes' | 'longBreakMinutes' | 'cyclesBeforeLongBreak' | 'subjectId' | 'topicId'>>) => void;
  updateSessionNote: (sessionId: string, note: string) => void;
  deleteSession: (sessionId: string) => void;
  startFocusForSubject: (subjectId: string, topicId?: string) => void;

  // Tasks
  addTask: (input: Omit<TaskItem, 'id' | 'completed' | 'createdAt' | 'completedAt'>) => TaskItem;
  updateTask: (id: string, patch: Partial<Omit<TaskItem, 'id' | 'createdAt'>>) => void;
  toggleTask: (id: string) => void;
  deleteTask: (id: string) => void;

  // Exams
  addExam: (input: Omit<Exam, 'id' | 'createdAt'>) => Exam;
  updateExam: (id: string, patch: Partial<Omit<Exam, 'id' | 'createdAt'>>) => void;
  toggleExamCompleted: (id: string) => void;
  deleteExam: (id: string) => void;

  // Reviews
  scheduleReview: (input: { topicId: string; subjectId: string; intervals: number[]; startInDays?: number }) => ReviewItem;
  completeReviewStep: (reviewId: string, note?: string) => void;
  rescheduleReview: (reviewId: string, newDueDate: string) => void;
  updateReviewIntervals: (reviewId: string, intervals: number[]) => void;
  deleteReview: (reviewId: string) => void;

  // Academic Calendar Events
  addEvent: (input: Omit<AcademicEvent, 'id'>) => AcademicEvent;
  deleteEvent: (id: string) => void;

  // Backup & Restore
  restoreBackupData: (backup: AppData) => void;
  resetToSampleData: () => void;
  clearAllData: () => void;
}

const StudyContext = createContext<StudyContextValue | null>(null);

function getPrimaryTabForRoute(view: RouteView): PrimaryTab {
  switch (view.name) {
    case 'home':
      return 'home';
    case 'subjects':
    case 'subject-detail':
      return 'subjects';
    case 'focus':
    case 'session-summary':
      return 'focus';
    case 'tasks':
      return 'tasks';
    default:
      return 'more';
  }
}

export const StudyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [data, setData] = useState<AppData>(() => loadInitialAppData());
  const [timer, setTimer] = useState<FocusTimerState>(() => loadInitialTimer(loadInitialAppData()));
  const [historyStack, setHistoryStack] = useState<RouteView[]>([{ name: 'home' }]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const route = historyStack[historyStack.length - 1];
  const activeTab = getPrimaryTabForRoute(route);

  const showToast = useCallback((text: string, tone: ToastMessage['tone'] = 'info') => {
    const id = genId('toast');
    setToasts((prev) => [...prev.slice(-2), { id, text, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Persist AppData to localStorage & IndexedDB
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      saveToIndexedDB(STORAGE_KEY, data);
    } catch {
      // Handle storage quota silently
    }
  }, [data]);

  // Persist Timer State
  useEffect(() => {
    try {
      localStorage.setItem(TIMER_STORAGE_KEY, JSON.stringify(timer));
    } catch {
      // Ignore
    }
  }, [timer]);

  // Sync Light/Dark theme class on <html>
  useEffect(() => {
    const root = document.documentElement;
    const applyTheme = () => {
      const mode = data.settings.themeMode;
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      const shouldBeDark = mode === 'dark' || (mode === 'system' && prefersDark);
      root.classList.toggle('dark', shouldBeDark);
      const metaTheme = document.querySelector('meta[name="theme-color"]');
      if (metaTheme) {
        metaTheme.setAttribute('content', shouldBeDark ? '#0B0F19' : '#4338CA');
      }
    };
    applyTheme();
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener('change', applyTheme);
    return () => mq.removeEventListener('change', applyTheme);
  }, [data.settings.themeMode]);

  const navigate = useCallback((view: RouteView) => {
    setHistoryStack((prev) => {
      const current = prev[prev.length - 1];
      if (JSON.stringify(current) === JSON.stringify(view)) return prev;
      return [...prev.slice(-14), view];
    });
  }, []);

  const goBack = useCallback(() => {
    setHistoryStack((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev));
  }, []);

  const switchTab = useCallback((tab: PrimaryTab) => {
    const map: Record<PrimaryTab, RouteView> = {
      home: { name: 'home' },
      subjects: { name: 'subjects' },
      focus: { name: 'focus' },
      tasks: { name: 'tasks' },
      more: { name: 'more' },
    };
    setHistoryStack([map[tab]]);
  }, []);

  // Handle phase completion safely (even after backgrounding)
  const completingRef = useRef(false);
  const handleTimerComplete = useCallback(
    (finishedTimer: FocusTimerState) => {
      if (completingRef.current) return;
      completingRef.current = true;

      if (data.settings.soundEnabled) {
        playTimerChime();
      }

      if (finishedTimer.phase === 'focus') {
        const subject = data.subjects.find((s) => s.id === finishedTimer.subjectId);
        const nowIso = new Date().toISOString();
        const session: StudySession = {
          id: genId('ses'),
          subjectId: finishedTimer.subjectId || data.subjects[0]?.id || '',
          topicId: finishedTimer.topicId,
          durationMinutes: finishedTimer.focusMinutes,
          startedAt: finishedTimer.sessionStartedAt || nowIso,
          endedAt: nowIso,
          date: getTodayISO(),
        };

        setData((prev) => ({
          ...prev,
          sessions: [session, ...prev.sessions],
        }));

        const nextCycles = finishedTimer.completedCycles + 1;
        const isLongBreak = nextCycles % finishedTimer.cyclesBeforeLongBreak === 0;
        const nextPhase: TimerPhase = isLongBreak ? 'long_break' : 'short_break';
        const nextDuration = isLongBreak ? finishedTimer.longBreakMinutes : finishedTimer.shortBreakMinutes;

        setTimer((prev) => ({
          ...prev,
          phase: nextPhase,
          status: 'idle',
          completedCycles: nextCycles,
          targetEndTime: null,
          remainingSeconds: nextDuration * 60,
          sessionStartedAt: null,
        }));

        sendLocalNotification(
          'جلسه تمرکز با موفقیت کامل شد',
          `${toPersianDigits(session.durationMinutes, data.settings.usePersianDigits)} دقیقه مطالعه${subject ? ` (${subject.name})` : ''} ثبت شد.`
        );
        showToast('جلسه مطالعه ثبت شد! وقت استراحت کوتاه است.', 'success');
        navigate({ name: 'session-summary', sessionId: session.id });
      } else {
        // Break finished -> switch back to focus
        setTimer((prev) => ({
          ...prev,
          phase: 'focus',
          status: 'idle',
          targetEndTime: null,
          remainingSeconds: prev.focusMinutes * 60,
          sessionStartedAt: null,
        }));
        sendLocalNotification('پایان زمان استراحت', 'آماده شروع دور جدید تمرکز هستید؟');
        showToast('زمان استراحت به پایان رسید.', 'info');
      }

      setTimeout(() => {
        completingRef.current = false;
      }, 400);
    },
    [data.settings.soundEnabled, data.settings.usePersianDigits, data.subjects, navigate, showToast]
  );

  // Tick timer reliably via wall clock targetEndTime
  useEffect(() => {
    if (timer.status !== 'running' || !timer.targetEndTime) return;

    const syncTick = () => {
      const rem = Math.max(0, Math.ceil((timer.targetEndTime! - Date.now()) / 1000));
      if (rem <= 0) {
        handleTimerComplete(timer);
      } else {
        setTimer((prev) => (prev.remainingSeconds !== rem ? { ...prev, remainingSeconds: rem } : prev));
      }
    };

    syncTick();
    const intervalId = window.setInterval(syncTick, 500);
    const onVis = () => {
      if (document.visibilityState === 'visible') {
        syncTick();
      }
    };
    document.addEventListener('visibilitychange', onVis);

    return () => {
      clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [timer.status, timer.targetEndTime, timer, handleTimerComplete]);

  // --- Timer Controls ---
  const startTimer = useCallback(() => {
    setTimer((prev) => {
      const seconds =
        prev.phase === 'focus'
          ? prev.focusMinutes * 60
          : prev.phase === 'short_break'
            ? prev.shortBreakMinutes * 60
            : prev.longBreakMinutes * 60;
      const subjectId = prev.subjectId || data.subjects[0]?.id || '';
      return {
        ...prev,
        subjectId,
        status: 'running',
        remainingSeconds: seconds,
        targetEndTime: Date.now() + seconds * 1000,
        sessionStartedAt: prev.phase === 'focus' ? new Date().toISOString() : null,
      };
    });
  }, [data.subjects]);

  const pauseTimer = useCallback(() => {
    setTimer((prev) => {
      if (prev.status !== 'running') return prev;
      const rem = prev.targetEndTime
        ? Math.max(1, Math.ceil((prev.targetEndTime - Date.now()) / 1000))
        : prev.remainingSeconds;
      return {
        ...prev,
        status: 'paused',
        targetEndTime: null,
        remainingSeconds: rem,
      };
    });
  }, []);

  const resumeTimer = useCallback(() => {
    setTimer((prev) => {
      if (prev.status !== 'paused') return prev;
      return {
        ...prev,
        status: 'running',
        targetEndTime: Date.now() + prev.remainingSeconds * 1000,
      };
    });
  }, []);

  const stopTimer = useCallback(
    (saveIfElapsed = false): StudySession | null => {
      let createdSession: StudySession | null = null;
      if (saveIfElapsed && timer.phase === 'focus' && timer.status !== 'idle') {
        const totalSec = timer.focusMinutes * 60;
        const elapsedMin = Math.round((totalSec - timer.remainingSeconds) / 60);
        if (elapsedMin >= 1 && timer.subjectId) {
          const nowIso = new Date().toISOString();
          createdSession = {
            id: genId('ses'),
            subjectId: timer.subjectId,
            topicId: timer.topicId,
            durationMinutes: elapsedMin,
            startedAt: timer.sessionStartedAt || nowIso,
            endedAt: nowIso,
            date: getTodayISO(),
          };
          setData((prev) => ({
            ...prev,
            sessions: [createdSession!, ...prev.sessions],
          }));
          showToast(
            `${formatDurationFa(elapsedMin, data.settings.usePersianDigits)} مطالعه ذخیره شد.`,
            'success'
          );
        }
      }

      setTimer((prev) => {
        const defaultSec =
          prev.phase === 'focus'
            ? prev.focusMinutes * 60
            : prev.phase === 'short_break'
              ? prev.shortBreakMinutes * 60
              : prev.longBreakMinutes * 60;
        return {
          ...prev,
          status: 'idle',
          targetEndTime: null,
          remainingSeconds: defaultSec,
          sessionStartedAt: null,
        };
      });

      if (createdSession) {
        navigate({ name: 'session-summary', sessionId: createdSession.id });
      }
      return createdSession;
    },
    [timer, data.settings.usePersianDigits, navigate, showToast]
  );

  const setTimerPhase = useCallback((phase: TimerPhase) => {
    setTimer((prev) => {
      const mins =
        phase === 'focus'
          ? prev.focusMinutes
          : phase === 'short_break'
            ? prev.shortBreakMinutes
            : prev.longBreakMinutes;
      return {
        ...prev,
        phase,
        status: 'idle',
        targetEndTime: null,
        remainingSeconds: mins * 60,
        sessionStartedAt: null,
      };
    });
  }, []);

  const skipTimerPhase = useCallback(() => {
    setTimer((prev) => {
      const nextPhase: TimerPhase = prev.phase === 'focus' ? 'short_break' : 'focus';
      const mins = nextPhase === 'focus' ? prev.focusMinutes : prev.shortBreakMinutes;
      return {
        ...prev,
        phase: nextPhase,
        status: 'idle',
        targetEndTime: null,
        remainingSeconds: mins * 60,
        sessionStartedAt: null,
      };
    });
  }, []);

  const updateTimerConfig = useCallback(
    (
      patch: Partial<
        Pick<
          FocusTimerState,
          | 'focusMinutes'
          | 'shortBreakMinutes'
          | 'longBreakMinutes'
          | 'cyclesBeforeLongBreak'
          | 'subjectId'
          | 'topicId'
        >
      >
    ) => {
      setTimer((prev) => {
        const next = { ...prev, ...patch };
        if (prev.status === 'idle') {
          const mins =
            next.phase === 'focus'
              ? next.focusMinutes
              : next.phase === 'short_break'
                ? next.shortBreakMinutes
                : next.longBreakMinutes;
          next.remainingSeconds = mins * 60;
        }
        return next;
      });
    },
    []
  );

  const startFocusForSubject = useCallback(
    (subjectId: string, topicId?: string) => {
      setTimer((prev) => ({
        ...prev,
        phase: 'focus',
        status: 'idle',
        subjectId,
        topicId,
        targetEndTime: null,
        remainingSeconds: prev.focusMinutes * 60,
        sessionStartedAt: null,
      }));
      navigate({ name: 'focus' });
    },
    [navigate]
  );

  // --- Onboarding & Settings ---
  const completeOnboarding = useCallback(
    (options: { studentName: string; themeMode: AppSettings['themeMode']; useSampleData: boolean }) => {
      const trimmed = options.studentName.trim() || 'دانش‌آموز';
      if (options.useSampleData) {
        const seeded = createSeedData(true);
        seeded.settings.studentName = trimmed;
        seeded.settings.themeMode = options.themeMode;
        setData(seeded);
        setTimer((prev) => ({ ...prev, subjectId: seeded.subjects[0]?.id || '' }));
      } else {
        const empty = createEmptyData(trimmed);
        empty.settings.themeMode = options.themeMode;
        setData(empty);
        setTimer((prev) => ({ ...prev, subjectId: '', topicId: undefined }));
      }
      showToast('خوش آمدید! محیط مطالعه شما آماده است.', 'success');
    },
    [showToast]
  );

  const reopenOnboarding = useCallback(() => {
    setData((prev) => ({
      ...prev,
      settings: { ...prev.settings, onboardingCompleted: false },
    }));
  }, []);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setData((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  }, []);

  const updateNotificationSettings = useCallback(
    (patch: Partial<AppSettings['notifications']>) => {
      setData((prev) => ({
        ...prev,
        settings: {
          ...prev.settings,
          notifications: { ...prev.settings.notifications, ...patch },
        },
      }));
    },
    []
  );

  // --- Subjects, Chapters, Topics ---
  const addSubject = useCallback(
    (input: Omit<Subject, 'id' | 'createdAt'>): Subject => {
      const created: Subject = {
        ...input,
        id: genId('sub'),
        createdAt: new Date().toISOString(),
      };
      setData((prev) => ({ ...prev, subjects: [...prev.subjects, created] }));
      setTimer((prev) => (!prev.subjectId ? { ...prev, subjectId: created.id } : prev));
      showToast(`درس «${created.name}» اضافه شد.`, 'success');
      return created;
    },
    [showToast]
  );

  const updateSubject = useCallback(
    (id: string, patch: Partial<Omit<Subject, 'id' | 'createdAt'>>) => {
      setData((prev) => ({
        ...prev,
        subjects: prev.subjects.map((s) => (s.id === id ? { ...s, ...patch } : s)),
      }));
      showToast('تغییرات درس ذخیره شد.', 'success');
    },
    [showToast]
  );

  const deleteSubject = useCallback(
    (id: string) => {
      setData((prev) => ({
        ...prev,
        subjects: prev.subjects.filter((s) => s.id !== id),
        chapters: prev.chapters.filter((c) => c.subjectId !== id),
        topics: prev.topics.filter((t) => t.subjectId !== id),
        tasks: prev.tasks.map((tk) => (tk.subjectId === id ? { ...tk, subjectId: undefined } : tk)),
        exams: prev.exams.filter((ex) => ex.subjectId !== id),
        reviews: prev.reviews.filter((rv) => rv.subjectId !== id),
        sessions: prev.sessions.filter((se) => se.subjectId !== id),
      }));
      showToast('درس و موارد مرتبط حذف شدند.', 'info');
    },
    [showToast]
  );

  const addChapter = useCallback(
    (subjectId: string, title: string): Chapter => {
      const nextOrder =
        data.chapters.filter((c) => c.subjectId === subjectId).length + 1;
      const ch: Chapter = {
        id: genId('ch'),
        subjectId,
        title,
        order: nextOrder,
      };
      setData((prev) => ({ ...prev, chapters: [...prev.chapters, ch] }));
      showToast('فصل جدید اضافه شد.', 'success');
      return ch;
    },
    [data.chapters, showToast]
  );

  const updateChapter = useCallback((id: string, title: string) => {
    setData((prev) => ({
      ...prev,
      chapters: prev.chapters.map((c) => (c.id === id ? { ...c, title } : c)),
    }));
  }, []);

  const deleteChapter = useCallback(
    (id: string) => {
      setData((prev) => {
        const removedTopicIds = new Set(prev.topics.filter((t) => t.chapterId === id).map((t) => t.id));
        return {
          ...prev,
          chapters: prev.chapters.filter((c) => c.id !== id),
          topics: prev.topics.filter((t) => t.chapterId !== id),
          reviews: prev.reviews.filter((r) => !removedTopicIds.has(r.topicId)),
        };
      });
      showToast('فصل و مباحث آن حذف شد.', 'info');
    },
    [showToast]
  );

  const addTopic = useCallback(
    (subjectId: string, chapterId: string, title: string, notes?: string): Topic => {
      const topic: Topic = {
        id: genId('top'),
        subjectId,
        chapterId,
        title,
        status: 'not_started',
        notes,
      };
      setData((prev) => ({ ...prev, topics: [...prev.topics, topic] }));
      showToast('مبحث جدید اضافه شد.', 'success');
      return topic;
    },
    [showToast]
  );

  const updateTopic = useCallback(
    (id: string, patch: Partial<Omit<Topic, 'id' | 'subjectId' | 'chapterId'>>) => {
      setData((prev) => ({
        ...prev,
        topics: prev.topics.map((t) => (t.id === id ? { ...t, ...patch } : t)),
      }));
    },
    []
  );

  const setTopicStatus = useCallback((id: string, status: TopicStatus) => {
    setData((prev) => ({
      ...prev,
      topics: prev.topics.map((t) => (t.id === id ? { ...t, status } : t)),
    }));
  }, []);

  const deleteTopic = useCallback(
    (id: string) => {
      setData((prev) => ({
        ...prev,
        topics: prev.topics.filter((t) => t.id !== id),
        reviews: prev.reviews.filter((r) => r.topicId !== id),
      }));
      showToast('مبحث حذف شد.', 'info');
    },
    [showToast]
  );

  // --- Sessions ---
  const updateSessionNote = useCallback(
    (sessionId: string, note: string) => {
      setData((prev) => ({
        ...prev,
        sessions: prev.sessions.map((s) => (s.id === sessionId ? { ...s, note } : s)),
      }));
      showToast('یادداشت جلسه ذخیره شد.', 'success');
    },
    [showToast]
  );

  const deleteSession = useCallback(
    (sessionId: string) => {
      setData((prev) => ({
        ...prev,
        sessions: prev.sessions.filter((s) => s.id !== sessionId),
      }));
      showToast('رکورد جلسه مطالعه حذف شد.', 'info');
    },
    [showToast]
  );

  // --- Tasks ---
  const addTask = useCallback(
    (input: Omit<TaskItem, 'id' | 'completed' | 'createdAt' | 'completedAt'>): TaskItem => {
      const task: TaskItem = {
        ...input,
        id: genId('tsk'),
        completed: false,
        createdAt: new Date().toISOString(),
      };
      setData((prev) => ({ ...prev, tasks: [task, ...prev.tasks] }));
      showToast('تکلیف جدید ثبت شد.', 'success');
      return task;
    },
    [showToast]
  );

  const updateTask = useCallback(
    (id: string, patch: Partial<Omit<TaskItem, 'id' | 'createdAt'>>) => {
      setData((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)),
      }));
      showToast('تکلیف ویرایش شد.', 'success');
    },
    [showToast]
  );

  const toggleTask = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === id
          ? {
              ...t,
              completed: !t.completed,
              completedAt: !t.completed ? new Date().toISOString() : undefined,
            }
          : t
      ),
    }));
  }, []);

  const deleteTask = useCallback(
    (id: string) => {
      setData((prev) => ({
        ...prev,
        tasks: prev.tasks.filter((t) => t.id !== id),
      }));
      showToast('تکلیف حذف شد.', 'info');
    },
    [showToast]
  );

  // --- Exams ---
  const addExam = useCallback(
    (input: Omit<Exam, 'id' | 'createdAt'>): Exam => {
      const exam: Exam = {
        ...input,
        id: genId('exm'),
        createdAt: new Date().toISOString(),
      };
      setData((prev) => ({ ...prev, exams: [...prev.exams, exam] }));
      showToast('آزمون جدید ثبت شد.', 'success');
      return exam;
    },
    [showToast]
  );

  const updateExam = useCallback(
    (id: string, patch: Partial<Omit<Exam, 'id' | 'createdAt'>>) => {
      setData((prev) => ({
        ...prev,
        exams: prev.exams.map((e) => (e.id === id ? { ...e, ...patch } : e)),
      }));
      showToast('اطلاعات آزمون به‌روزرسانی شد.', 'success');
    },
    [showToast]
  );

  const toggleExamCompleted = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      exams: prev.exams.map((e) => (e.id === id ? { ...e, completed: !e.completed } : e)),
    }));
  }, []);

  const deleteExam = useCallback(
    (id: string) => {
      setData((prev) => ({
        ...prev,
        exams: prev.exams.filter((e) => e.id !== id),
      }));
      showToast('آزمون حذف شد.', 'info');
    },
    [showToast]
  );

  // --- Reviews ---
  const scheduleReview = useCallback(
    (input: { topicId: string; subjectId: string; intervals: number[]; startInDays?: number }): ReviewItem => {
      const cleanIntervals = input.intervals.filter((n) => n > 0);
      const intervals = cleanIntervals.length > 0 ? cleanIntervals : [1, 3, 7, 14];
      const firstOffset = input.startInDays !== undefined ? input.startInDays : intervals[0];
      const item: ReviewItem = {
        id: genId('rev'),
        topicId: input.topicId,
        subjectId: input.subjectId,
        intervals,
        currentStep: 0,
        nextDueDate: addDaysISO(getTodayISO(), firstOffset),
        history: [],
        status: 'active',
        createdAt: new Date().toISOString(),
      };
      setData((prev) => ({ ...prev, reviews: [item, ...prev.reviews] }));
      showToast('مرور زمان‌بندی شد.', 'success');
      return item;
    },
    [showToast]
  );

  const completeReviewStep = useCallback(
    (reviewId: string, note?: string) => {
      const today = getTodayISO();
      setData((prev) => ({
        ...prev,
        reviews: prev.reviews.map((r) => {
          if (r.id !== reviewId) return r;
          const usedInterval = r.intervals[r.currentStep] || r.intervals[r.intervals.length - 1] || 1;
          const entry = {
            id: genId('rh'),
            date: today,
            completedAt: new Date().toISOString(),
            intervalDays: usedInterval,
            note,
          };
          const nextStep = r.currentStep + 1;
          const isFinished = nextStep >= r.intervals.length;
          const nextDue = isFinished
            ? today
            : addDaysISO(today, r.intervals[nextStep]);
          return {
            ...r,
            currentStep: nextStep,
            nextDueDate: nextDue,
            history: [...r.history, entry],
            status: isFinished ? 'completed' : 'active',
          };
        }),
      }));
      showToast('مرور ثبت شد و گام بعدی زمان‌بندی گردید.', 'success');
    },
    [showToast]
  );

  const rescheduleReview = useCallback(
    (reviewId: string, newDueDate: string) => {
      setData((prev) => ({
        ...prev,
        reviews: prev.reviews.map((r) =>
          r.id === reviewId ? { ...r, nextDueDate: newDueDate, status: 'active' } : r
        ),
      }));
      showToast('تاریخ مرور تغییر یافت.', 'success');
    },
    [showToast]
  );

  const updateReviewIntervals = useCallback(
    (reviewId: string, intervals: number[]) => {
      const clean = intervals.filter((n) => n > 0);
      if (clean.length === 0) return;
      setData((prev) => ({
        ...prev,
        reviews: prev.reviews.map((r) => (r.id === reviewId ? { ...r, intervals: clean } : r)),
      }));
      showToast('فواصل مرور به‌روزرسانی شد.', 'success');
    },
    [showToast]
  );

  const deleteReview = useCallback(
    (reviewId: string) => {
      setData((prev) => ({
        ...prev,
        reviews: prev.reviews.filter((r) => r.id !== reviewId),
      }));
      showToast('برنامه مرور حذف شد.', 'info');
    },
    [showToast]
  );

  // --- Academic Calendar Events ---
  const addEvent = useCallback(
    (input: Omit<AcademicEvent, 'id'>): AcademicEvent => {
      const ev: AcademicEvent = { ...input, id: genId('evt') };
      setData((prev) => ({ ...prev, events: [...prev.events, ev] }));
      showToast('رویداد در تقویم ثبت شد.', 'success');
      return ev;
    },
    [showToast]
  );

  const deleteEvent = useCallback(
    (id: string) => {
      setData((prev) => ({
        ...prev,
        events: prev.events.filter((e) => e.id !== id),
      }));
      showToast('رویداد حذف شد.', 'info');
    },
    [showToast]
  );

  // --- Backup & Restore ---
  const restoreBackupData = useCallback(
    (backup: AppData) => {
      setData({
        ...backup,
        settings: { ...backup.settings, onboardingCompleted: true },
      });
      setTimer((prev) => ({
        ...prev,
        status: 'idle',
        targetEndTime: null,
        subjectId: backup.subjects[0]?.id || '',
        topicId: undefined,
      }));
      showToast('پشتیبان با موفقیت بازیابی شد.', 'success');
    },
    [showToast]
  );

  const resetToSampleData = useCallback(() => {
    const seeded = createSeedData(true);
    setData(seeded);
    setTimer((prev) => ({
      ...prev,
      status: 'idle',
      targetEndTime: null,
      subjectId: seeded.subjects[0]?.id || '',
      topicId: undefined,
    }));
    showToast('داده‌های نمونه بارگذاری شدند.', 'info');
  }, [showToast]);

  const clearAllData = useCallback(() => {
    const empty = createEmptyData(data.settings.studentName);
    setData(empty);
    setTimer((prev) => ({
      ...prev,
      status: 'idle',
      targetEndTime: null,
      subjectId: '',
      topicId: undefined,
    }));
    showToast('تمامی داده‌ها پاک‌سازی شدند.', 'warning');
  }, [data.settings.studentName, showToast]);

  const value = useMemo<StudyContextValue>(
    () => ({
      data,
      timer,
      route,
      activeTab,
      toasts,
      navigate,
      goBack,
      switchTab,
      showToast,
      dismissToast,
      completeOnboarding,
      reopenOnboarding,
      updateSettings,
      updateNotificationSettings,
      addSubject,
      updateSubject,
      deleteSubject,
      addChapter,
      updateChapter,
      deleteChapter,
      addTopic,
      updateTopic,
      setTopicStatus,
      deleteTopic,
      startTimer,
      pauseTimer,
      resumeTimer,
      stopTimer,
      skipTimerPhase,
      setTimerPhase,
      updateTimerConfig,
      updateSessionNote,
      deleteSession,
      startFocusForSubject,
      addTask,
      updateTask,
      toggleTask,
      deleteTask,
      addExam,
      updateExam,
      toggleExamCompleted,
      deleteExam,
      scheduleReview,
      completeReviewStep,
      rescheduleReview,
      updateReviewIntervals,
      deleteReview,
      addEvent,
      deleteEvent,
      restoreBackupData,
      resetToSampleData,
      clearAllData,
    }),
    [
      data,
      timer,
      route,
      activeTab,
      toasts,
      navigate,
      goBack,
      switchTab,
      showToast,
      dismissToast,
      completeOnboarding,
      reopenOnboarding,
      updateSettings,
      updateNotificationSettings,
      addSubject,
      updateSubject,
      deleteSubject,
      addChapter,
      updateChapter,
      deleteChapter,
      addTopic,
      updateTopic,
      setTopicStatus,
      deleteTopic,
      startTimer,
      pauseTimer,
      resumeTimer,
      stopTimer,
      skipTimerPhase,
      setTimerPhase,
      updateTimerConfig,
      updateSessionNote,
      deleteSession,
      startFocusForSubject,
      addTask,
      updateTask,
      toggleTask,
      deleteTask,
      addExam,
      updateExam,
      toggleExamCompleted,
      deleteExam,
      scheduleReview,
      completeReviewStep,
      rescheduleReview,
      updateReviewIntervals,
      deleteReview,
      addEvent,
      deleteEvent,
      restoreBackupData,
      resetToSampleData,
      clearAllData,
    ]
  );

  return <StudyContext.Provider value={value}>{children}</StudyContext.Provider>;
};

export function useStudy(): StudyContextValue {
  const ctx = useContext(StudyContext);
  if (!ctx) throw new Error('useStudy must be used inside StudyProvider');
  return ctx;
}
