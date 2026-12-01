import { AppData } from '../types/study';
import { getTodayISO, isoToJalaali } from './jalali';

export interface BackupValidationResult {
  valid: boolean;
  error?: string;
  data?: AppData;
  summary?: {
    subjectsCount: number;
    topicsCount: number;
    sessionsCount: number;
    tasksCount: number;
    examsCount: number;
    reviewsCount: number;
    exportedAt?: string;
  };
}

export function exportBackupFile(data: AppData): void {
  const payload: AppData = {
    ...data,
    version: 1,
    exportedAt: new Date().toISOString(),
  };

  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);

  const today = isoToJalaali(getTodayISO());
  const dateTag = `${today.jy}-${String(today.jm).padStart(2, '0')}-${String(today.jd).padStart(2, '0')}`;
  const link = document.createElement('a');
  link.href = url;
  link.download = `daneshyar-backup-${dateTag}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function validateBackupJson(rawText: string): BackupValidationResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { valid: false, error: 'فایل انتخاب‌شده ساختار JSON معتبر ندارد.' };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { valid: false, error: 'محتوای فایل پشتیبان نامعتبر است.' };
  }

  const obj = parsed as Record<string, unknown>;

  const requiredArrays = [
    'subjects',
    'chapters',
    'topics',
    'sessions',
    'tasks',
    'exams',
    'reviews',
  ];

  for (const key of requiredArrays) {
    if (!Array.isArray(obj[key])) {
      return {
        valid: false,
        error: `بخش «${key}» در فایل پشتیبان یافت نشد یا فرمت درستی ندارد.`,
      };
    }
  }

  if (!obj.settings || typeof obj.settings !== 'object') {
    return {
      valid: false,
      error: 'تنظیمات برنامه در فایل پشتیبان یافت نشد.',
    };
  }

  const subjects = obj.subjects as unknown[];
  for (const s of subjects) {
    if (!s || typeof s !== 'object' || typeof (s as { id?: unknown }).id !== 'string' || typeof (s as { name?: unknown }).name !== 'string') {
      return { valid: false, error: 'اطلاعات یکی از درس‌ها در فایل پشتیبان ناقص است.' };
    }
  }

  const normalized: AppData = {
    version: typeof obj.version === 'number' ? obj.version : 1,
    exportedAt: typeof obj.exportedAt === 'string' ? obj.exportedAt : undefined,
    subjects: obj.subjects as AppData['subjects'],
    chapters: obj.chapters as AppData['chapters'],
    topics: obj.topics as AppData['topics'],
    sessions: obj.sessions as AppData['sessions'],
    tasks: obj.tasks as AppData['tasks'],
    exams: obj.exams as AppData['exams'],
    reviews: obj.reviews as AppData['reviews'],
    events: Array.isArray(obj.events) ? (obj.events as AppData['events']) : [],
    settings: obj.settings as AppData['settings'],
  };

  return {
    valid: true,
    data: normalized,
    summary: {
      subjectsCount: normalized.subjects.length,
      topicsCount: normalized.topics.length,
      sessionsCount: normalized.sessions.length,
      tasksCount: normalized.tasks.length,
      examsCount: normalized.exams.length,
      reviewsCount: normalized.reviews.length,
      exportedAt: normalized.exportedAt,
    },
  };
}
