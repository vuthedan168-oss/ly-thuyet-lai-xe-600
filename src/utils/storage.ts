import type { ExamAttempt, QuestionProgress, UserStore } from '../types';
import { createEmptyProgress } from './srs';

const STORAGE_KEY = 'lx600:store:v1';
const THEME_KEY = 'lx600:theme';

export function todayDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getInitialTheme(): 'light' | 'dark' {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
    if (window.matchMedia('(prefers-color-scheme: dark)').matches) return 'dark';
  } catch {
    // ignore storage failures in restricted contexts
  }
  return 'light';
}

export function applyTheme(theme: 'light' | 'dark'): void {
  const root = document.documentElement;
  if (theme === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // ignore
  }
}

export function createDefaultStore(): UserStore {
  return {
    version: 1,
    theme: getInitialTheme(),
    progress: {},
    examHistory: [],
    studyStreakDays: 0,
    lastStudyDate: null,
  };
}

function sanitizeProgressEntry(raw: unknown): QuestionProgress | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const base = createEmptyProgress();
  const memoryStatus =
    obj.memoryStatus === 'mastered' || obj.memoryStatus === 'review' || obj.memoryStatus === 'unseen'
      ? obj.memoryStatus
      : 'unseen';
  let srs: QuestionProgress['srs'] = null;
  if (obj.srs && typeof obj.srs === 'object') {
    const s = obj.srs as Record<string, unknown>;
    if (typeof s.dueAt === 'string' && typeof s.lastReviewedAt === 'string') {
      srs = {
        intervalDays: typeof s.intervalDays === 'number' ? Math.max(0, s.intervalDays) : 0,
        easeFactor: typeof s.easeFactor === 'number' ? Math.max(1.3, s.easeFactor) : 2.5,
        repetitions: typeof s.repetitions === 'number' ? Math.max(0, s.repetitions) : 0,
        dueAt: s.dueAt,
        lastReviewedAt: s.lastReviewedAt,
      };
    }
  }
  return {
    ...base,
    attempts: typeof obj.attempts === 'number' ? Math.max(0, obj.attempts) : 0,
    correctAttempts: typeof obj.correctAttempts === 'number' ? Math.max(0, obj.correctAttempts) : 0,
    lastSelectedOption: typeof obj.lastSelectedOption === 'number' ? obj.lastSelectedOption : null,
    lastCorrect: typeof obj.lastCorrect === 'boolean' ? obj.lastCorrect : null,
    lastAnsweredAt: typeof obj.lastAnsweredAt === 'string' ? obj.lastAnsweredAt : null,
    memoryStatus,
    bookmarked: Boolean(obj.bookmarked),
    srs,
  };
}

function sanitizeExamAttempt(raw: unknown): ExamAttempt | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.id !== 'string' || !Array.isArray(obj.questionIds)) return null;
  return obj as unknown as ExamAttempt;
}

export function loadUserStore(): UserStore {
  const fallback = createDefaultStore();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') return fallback;

    const cleanProgress: Record<number, QuestionProgress> = {};
    if (parsed.progress && typeof parsed.progress === 'object') {
      for (const [k, v] of Object.entries(parsed.progress as Record<string, unknown>)) {
        const id = Number(k);
        if (!Number.isInteger(id) || id < 1 || id > 600) continue;
        const entry = sanitizeProgressEntry(v);
        if (entry) cleanProgress[id] = entry;
      }
    }

    const cleanHistory: ExamAttempt[] = Array.isArray(parsed.examHistory)
      ? parsed.examHistory.map(sanitizeExamAttempt).filter((x): x is ExamAttempt => x !== null).slice(0, 100)
      : [];

    return {
      version: 1,
      theme: getInitialTheme(),
      progress: cleanProgress,
      examHistory: cleanHistory,
      studyStreakDays: typeof parsed.studyStreakDays === 'number' ? Math.max(0, parsed.studyStreakDays) : 0,
      lastStudyDate: typeof parsed.lastStudyDate === 'string' ? parsed.lastStudyDate : null,
    };
  } catch {
    return fallback;
  }
}

export function saveUserStore(store: UserStore): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // ignore quota errors gracefully
  }
}

export function updateStudyStreak(store: UserStore, date = new Date()): Pick<UserStore, 'studyStreakDays' | 'lastStudyDate'> {
  const today = todayDateKey(date);
  if (store.lastStudyDate === today) {
    return { studyStreakDays: Math.max(1, store.studyStreakDays), lastStudyDate: today };
  }
  const yesterday = new Date(date.getTime());
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayKey = todayDateKey(yesterday);
  const nextStreak = store.lastStudyDate === yesterdayKey ? store.studyStreakDays + 1 : 1;
  return { studyStreakDays: nextStreak, lastStudyDate: today };
}

export function exportProgressJson(store: UserStore): string {
  const payload = {
    app: 'LaiXe600',
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    data: store,
  };
  return JSON.stringify(payload, null, 2);
}

export function parseImportedProgressJson(
  rawText: string
): { ok: true; store: UserStore } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(rawText) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') {
      return { ok: false, error: 'Tệp JSON không đúng định dạng đối tượng.' };
    }
    const candidate = (parsed.data && typeof parsed.data === 'object'
      ? parsed.data
      : parsed) as Record<string, unknown>;

    if (!candidate.progress || typeof candidate.progress !== 'object') {
      return { ok: false, error: 'Thiếu trường dữ liệu "progress" trong tệp JSON.' };
    }

    const cleanProgress: Record<number, QuestionProgress> = {};
    for (const [k, v] of Object.entries(candidate.progress as Record<string, unknown>)) {
      const id = Number(k);
      if (!Number.isInteger(id) || id < 1 || id > 600) continue;
      const entry = sanitizeProgressEntry(v);
      if (entry) cleanProgress[id] = entry;
    }

    const cleanHistory: ExamAttempt[] = Array.isArray(candidate.examHistory)
      ? candidate.examHistory.map(sanitizeExamAttempt).filter((x): x is ExamAttempt => x !== null).slice(0, 100)
      : [];

    const theme =
      candidate.theme === 'dark' || candidate.theme === 'light' ? candidate.theme : getInitialTheme();

    return {
      ok: true,
      store: {
        version: 1,
        theme,
        progress: cleanProgress,
        examHistory: cleanHistory,
        studyStreakDays:
          typeof candidate.studyStreakDays === 'number' ? Math.max(0, candidate.studyStreakDays) : 0,
        lastStudyDate: typeof candidate.lastStudyDate === 'string' ? candidate.lastStudyDate : null,
      },
    };
  } catch {
    return { ok: false, error: 'Không đọc được tệp JSON. Hãy kiểm tra cú pháp tệp sao lưu.' };
  }
}
