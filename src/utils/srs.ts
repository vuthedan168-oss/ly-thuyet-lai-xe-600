import type { MemoryStatus, Question, QuestionProgress, SRSState } from '../types';

export type SRSRating = 'again' | 'good' | 'easy';

function addDaysIso(baseDate: Date, days: number): string {
  const next = new Date(baseDate.getTime());
  next.setDate(next.getDate() + days);
  return next.toISOString();
}

export function createEmptyProgress(): QuestionProgress {
  return {
    attempts: 0,
    correctAttempts: 0,
    lastSelectedOption: null,
    lastCorrect: null,
    lastAnsweredAt: null,
    memoryStatus: 'unseen',
    bookmarked: false,
    srs: null,
  };
}

/**
 * Computes next SM-2 inspired spaced-repetition interval.
 * `again` keeps the item in active review due immediately on the next day/session;
 * `good` and `easy` stretch intervals cleanly for pre-exam retention.
 */
export function computeNextSRS(
  current: SRSState | null,
  rating: SRSRating,
  now = new Date()
): { srs: SRSState; memoryStatus: MemoryStatus } {
  const prevEase = current?.easeFactor ?? 2.5;
  const prevReps = current?.repetitions ?? 0;
  const prevInterval = current?.intervalDays ?? 0;

  if (rating === 'again') {
    const easeFactor = Math.max(1.3, Number((prevEase - 0.2).toFixed(2)));
    return {
      srs: {
        intervalDays: 0,
        easeFactor,
        repetitions: 0,
        dueAt: now.toISOString(),
        lastReviewedAt: now.toISOString(),
      },
      memoryStatus: 'review',
    };
  }

  const quality = rating === 'easy' ? 5 : 4;
  const repetitions = prevReps + 1;
  let intervalDays: number;
  if (repetitions === 1) {
    intervalDays = rating === 'easy' ? 3 : 1;
  } else if (repetitions === 2) {
    intervalDays = rating === 'easy' ? 7 : 4;
  } else {
    const multiplier = rating === 'easy' ? prevEase * 1.25 : prevEase;
    intervalDays = Math.min(45, Math.max(2, Math.round(prevInterval * multiplier)));
  }

  const easeDelta = 0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02);
  const easeFactor = Math.max(1.3, Number((prevEase + easeDelta).toFixed(2)));

  return {
    srs: {
      intervalDays,
      easeFactor,
      repetitions,
      dueAt: addDaysIso(now, intervalDays),
      lastReviewedAt: now.toISOString(),
    },
    memoryStatus: rating === 'easy' || repetitions >= 2 ? 'mastered' : 'review',
  };
}

export function isDueSRS(progress: QuestionProgress | undefined, nowMs = Date.now()): boolean {
  if (!progress?.srs) return false;
  return new Date(progress.srs.dueAt).getTime() <= nowMs;
}

export function formatDueLabel(progress: QuestionProgress | undefined, nowMs = Date.now()): string {
  if (!progress?.srs) return 'Chưa lên lịch';
  const diffMs = new Date(progress.srs.dueAt).getTime() - nowMs;
  if (diffMs <= 0) return 'Đến hạn ôn ngay';
  const diffHours = Math.ceil(diffMs / (1000 * 60 * 60));
  if (diffHours < 24) return `Ôn sau ~${diffHours} giờ`;
  const diffDays = Math.ceil(diffHours / 24);
  return `Ôn sau ${diffDays} ngày`;
}

export function buildPriorityQueue(
  questions: Question[],
  progressMap: Record<number, QuestionProgress>,
  nowMs = Date.now()
): {
  wrongIds: number[];
  criticalPendingIds: number[];
  dueSrsIds: number[];
  reviewMarkedIds: number[];
} {
  const wrongIds: number[] = [];
  const criticalPendingIds: number[] = [];
  const dueSrsIds: number[] = [];
  const reviewMarkedIds: number[] = [];

  for (const q of questions) {
    const p = progressMap[q.id];
    if (p?.lastCorrect === false) {
      wrongIds.push(q.id);
    }
    if (q.critical && (!p || p.lastCorrect === false || p.memoryStatus !== 'mastered')) {
      criticalPendingIds.push(q.id);
    }
    if (isDueSRS(p, nowMs)) {
      dueSrsIds.push(q.id);
    }
    if (p?.memoryStatus === 'review') {
      reviewMarkedIds.push(q.id);
    }
  }

  return { wrongIds, criticalPendingIds, dueSrsIds, reviewMarkedIds };
}
