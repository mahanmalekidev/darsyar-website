export type TopicStatus = 'not_started' | 'in_progress' | 'completed';
export type TaskPriority = 'high' | 'medium' | 'low';
export type ThemeMode = 'light' | 'dark' | 'system';
export type TimerPhase = 'focus' | 'short_break' | 'long_break';
export type TimerRunStatus = 'idle' | 'running' | 'paused';

export type SubjectColorId =
  | 'indigo'
  | 'blue'
  | 'violet'
  | 'emerald'
  | 'amber'
  | 'rose'
  | 'teal'
  | 'slate';

export type SubjectIconId =
  | 'book'
  | 'calculator'
  | 'atom'
  | 'dna'
  | 'flask'
  | 'globe'
  | 'pen'
  | 'cpu';

export interface Subject {
  id: string;
  name: string;
  colorId: SubjectColorId;
  iconId: SubjectIconId;
  description: string;
  createdAt: string;
}

export interface Chapter {
  id: string;
  subjectId: string;
  title: string;
  order: number;
}

export interface Topic {
  id: string;
  chapterId: string;
  subjectId: string;
  title: string;
  status: TopicStatus;
  notes?: string;
}

export interface StudySession {
  id: string;
  subjectId: string;
  topicId?: string;
  durationMinutes: number;
  startedAt: string;
  endedAt: string;
  date: string; // YYYY-MM-DD local ISO
  note?: string;
}

export interface TaskItem {
  id: string;
  title: string;
  description: string;
  subjectId?: string;
  dueDate?: string; // YYYY-MM-DD
  priority: TaskPriority;
  completed: boolean;
  completedAt?: string;
  createdAt: string;
}

export interface Exam {
  id: string;
  title: string;
  subjectId: string;
  date: string; // YYYY-MM-DD
  time?: string; // HH:mm
  description: string;
  completed: boolean;
  createdAt: string;
}

export interface ReviewHistoryEntry {
  id: string;
  date: string; // YYYY-MM-DD
  completedAt: string;
  intervalDays: number;
  note?: string;
}

export interface ReviewItem {
  id: string;
  topicId: string;
  subjectId: string;
  intervals: number[]; // Configurable sequence e.g. [1, 3, 7, 14, 30]
  currentStep: number;
  nextDueDate: string; // YYYY-MM-DD
  history: ReviewHistoryEntry[];
  status: 'active' | 'completed';
  createdAt: string;
}

export interface AcademicEvent {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  note?: string;
}

export interface NotificationSettings {
  examsEnabled: boolean;
  examDaysBefore: number;
  reviewsEnabled: boolean;
  tasksEnabled: boolean;
  studyReminderEnabled: boolean;
  studyReminderTime: string;
}

export interface AppSettings {
  studentName: string;
  studyGoalDailyMinutes: number;
  themeMode: ThemeMode;
  usePersianDigits: boolean;
  onboardingCompleted: boolean;
  soundEnabled: boolean;
  defaultFocusMinutes: number;
  defaultShortBreakMinutes: number;
  defaultLongBreakMinutes: number;
  notifications: NotificationSettings;
}

export interface FocusTimerState {
  phase: TimerPhase;
  status: TimerRunStatus;
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  cyclesBeforeLongBreak: number;
  completedCycles: number;
  subjectId: string;
  topicId?: string;
  targetEndTime: number | null;
  remainingSeconds: number;
  sessionStartedAt: string | null;
}

export interface AppData {
  version: number;
  exportedAt?: string;
  subjects: Subject[];
  chapters: Chapter[];
  topics: Topic[];
  sessions: StudySession[];
  tasks: TaskItem[];
  exams: Exam[];
  reviews: ReviewItem[];
  events: AcademicEvent[];
  settings: AppSettings;
}

export type PrimaryTab = 'home' | 'subjects' | 'focus' | 'tasks' | 'more';

export type RouteView =
  | { name: 'home' }
  | { name: 'subjects' }
  | { name: 'subject-detail'; subjectId: string }
  | { name: 'focus' }
  | { name: 'session-summary'; sessionId: string }
  | { name: 'study-history' }
  | { name: 'tasks' }
  | { name: 'more' }
  | { name: 'exams' }
  | { name: 'exam-detail'; examId: string }
  | { name: 'reviews' }
  | { name: 'review-detail'; reviewId: string }
  | { name: 'statistics' }
  | { name: 'calendar' }
  | { name: 'widgets' }
  | { name: 'settings-notifications' }
  | { name: 'settings-appearance' }
  | { name: 'settings-backup' }
  | { name: 'settings-general' };
