import type { ChapterId, ExamAttempt, Question } from '../types';

export const HANG_B_DURATION_SECONDS = 20 * 60;
export const HANG_B_PASS_SCORE = 27;

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Generates an official current Hang B mock exam (valid through 28/02/2027 per TT12/2025 & 2262/CSGT-P5):
 * - 8 non-critical from Ch1 (Quy tắc giao thông)
 * - 1 critical (Điểm liệt, sampled from all 60 critical questions across Ch1/2/3)
 * - 1 non-critical from Ch2 (Văn hóa, đạo đức & PCCC/cứu nạn)
 * - 1 non-critical from Ch3 (Kỹ thuật lái xe)
 * - 1 from Ch4 (Cấu tạo & sửa chữa)
 * - 9 from Ch5 (Báo hiệu đường bộ)
 * - 9 from Ch6 (Sa hình & xử lý tình huống)
 * Total: 30 unique questions with no duplicates.
 */
export function generateHangBExam(allQuestions: Question[]): Question[] {
  const pickedIds = new Set<number>();

  const takeSample = (pool: Question[], count: number): Question[] => {
    const available = shuffleArray(pool.filter((q) => !pickedIds.has(q.id)));
    const selected = available.slice(0, count);
    for (const q of selected) pickedIds.add(q.id);
    return selected;
  };

  const criticalPick = takeSample(
    allQuestions.filter((q) => q.critical),
    1
  );
  const ch1 = takeSample(
    allQuestions.filter((q) => q.chapter === 1 && !q.critical),
    8
  );
  const ch2 = takeSample(
    allQuestions.filter((q) => q.chapter === 2 && !q.critical),
    1
  );
  const ch3 = takeSample(
    allQuestions.filter((q) => q.chapter === 3 && !q.critical),
    1
  );
  const ch4 = takeSample(
    allQuestions.filter((q) => q.chapter === 4 && !q.critical),
    1
  );
  const ch5 = takeSample(
    allQuestions.filter((q) => q.chapter === 5),
    9
  );
  const ch6 = takeSample(
    allQuestions.filter((q) => q.chapter === 6),
    9
  );

  // Order smoothly by topic progression with the critical question placed naturally in the rules/practice block
  const combined = [...ch1, ...criticalPick, ...ch2, ...ch3, ...ch4, ...ch5, ...ch6];
  return combined.sort((a, b) => a.chapter - b.chapter || a.id - b.id);
}

export function gradeHangBExam(
  examQuestions: Question[],
  answers: Record<number, number | null>,
  flaggedIds: Set<number>,
  startedAtIso: string,
  timeRemainingSeconds: number
): ExamAttempt {
  let score = 0;
  let failedCritical = false;

  const breakdown: Record<ChapterId, { correct: number; total: number }> = {
    1: { correct: 0, total: 0 },
    2: { correct: 0, total: 0 },
    3: { correct: 0, total: 0 },
    4: { correct: 0, total: 0 },
    5: { correct: 0, total: 0 },
    6: { correct: 0, total: 0 },
  };

  for (const q of examQuestions) {
    const selected = answers[q.id] ?? null;
    const isCorrect = selected === q.correctOption;
    breakdown[q.chapter].total += 1;
    if (isCorrect) {
      score += 1;
      breakdown[q.chapter].correct += 1;
    } else if (q.critical) {
      failedCritical = true;
    }
  }

  const passed = !failedCritical && score >= HANG_B_PASS_SCORE;
  const failReason = failedCritical
    ? 'critical_wrong'
    : score < HANG_B_PASS_SCORE
      ? 'below_threshold'
      : 'none';

  const durationSeconds = Math.max(0, HANG_B_DURATION_SECONDS - Math.max(0, timeRemainingSeconds));

  return {
    id: `exam-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    startedAt: startedAtIso,
    finishedAt: new Date().toISOString(),
    durationSeconds,
    timeRemainingSeconds: Math.max(0, timeRemainingSeconds),
    totalQuestions: examQuestions.length,
    score,
    passed,
    failedCritical,
    failReason,
    questionIds: examQuestions.map((q) => q.id),
    answers: { ...answers },
    flaggedIds: Array.from(flaggedIds),
    chapterBreakdown: breakdown,
  };
}

export function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
