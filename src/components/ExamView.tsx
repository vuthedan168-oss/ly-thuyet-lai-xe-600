import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  Play,
  RotateCcw,
  ShieldAlert,
  Trophy,
  XCircle,
} from 'lucide-react';
import type { ExamAttempt, ExplanationsMap, Question, QuestionProgress } from '../types';
import { HANG_B_CURRENT_SPEC } from '../data/regulatory';
import {
  formatCountdown,
  generateHangBExam,
  gradeHangBExam,
  HANG_B_DURATION_SECONDS,
} from '../utils/exam';
import { CHAPTER_META } from '../utils/text';
import { QuestionCard } from './QuestionCard';

interface ExamViewProps {
  questions: Question[];
  explanations: ExplanationsMap;
  progressMap: Record<number, QuestionProgress>;
  examHistory: ExamAttempt[];
  onFinishExam: (attempt: ExamAttempt, examQuestions: Question[]) => void;
  onMarkWrongForReview: (questionIds: number[]) => void;
  onToggleBookmark: (questionId: number) => void;
  onSetMemoryStatus: (questionId: number, status: 'mastered' | 'review') => void;
}

type ExamPhase = 'briefing' | 'active' | 'result';
type ReviewFilter = 'all' | 'wrong' | 'critical' | 'flagged';

export function ExamView({
  questions,
  explanations,
  progressMap,
  examHistory,
  onFinishExam,
  onMarkWrongForReview,
  onToggleBookmark,
  onSetMemoryStatus,
}: ExamViewProps) {
  const [phase, setPhase] = useState<ExamPhase>('briefing');
  const [examQuestions, setExamQuestions] = useState<Question[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number | null>>({});
  const [flaggedIds, setFlaggedIds] = useState<Set<number>>(new Set());
  const [timeRemaining, setTimeRemaining] = useState(HANG_B_DURATION_SECONDS);
  const [startedAtIso, setStartedAtIso] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [latestAttempt, setLatestAttempt] = useState<ExamAttempt | null>(null);
  const [reviewFilter, setReviewFilter] = useState<ReviewFilter>('all');
  const [savedWrongNotice, setSavedWrongNotice] = useState(false);

  const startNewExam = () => {
    const generated = generateHangBExam(questions);
    setExamQuestions(generated);
    setCurrentIdx(0);
    setAnswers({});
    setFlaggedIds(new Set());
    setTimeRemaining(HANG_B_DURATION_SECONDS);
    setStartedAtIso(new Date().toISOString());
    setConfirmOpen(false);
    setLatestAttempt(null);
    setReviewFilter('all');
    setSavedWrongNotice(false);
    setPhase('active');
  };

  const submitExam = (remainingOverride?: number) => {
    const attempt = gradeHangBExam(
      examQuestions,
      answers,
      flaggedIds,
      startedAtIso,
      remainingOverride ?? timeRemaining
    );
    setLatestAttempt(attempt);
    setConfirmOpen(false);
    setPhase('result');
    onFinishExam(attempt, examQuestions);
  };

  // Countdown timer during active exam
  useEffect(() => {
    if (phase !== 'active') return;
    const timer = window.setInterval(() => {
      setTimeRemaining((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [phase]);

  // Auto-submit on timeout
  useEffect(() => {
    if (phase === 'active' && timeRemaining === 0 && examQuestions.length > 0) {
      submitExam(0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, timeRemaining]);

  const currentQuestion = examQuestions[currentIdx] ?? null;
  const answeredCount = useMemo(
    () => examQuestions.filter((q) => answers[q.id] !== undefined && answers[q.id] !== null).length,
    [examQuestions, answers]
  );

  // Keyboard shortcuts during active exam
  useEffect(() => {
    if (phase !== 'active' || !currentQuestion) return;
    const onKey = (e: KeyboardEvent) => {
      if (confirmOpen) {
        if (e.key === 'Escape') setConfirmOpen(false);
        return;
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setCurrentIdx((i) => Math.max(0, i - 1));
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setCurrentIdx((i) => Math.min(examQuestions.length - 1, i + 1));
      } else if (['1', '2', '3', '4'].includes(e.key)) {
        const optId = Number(e.key);
        if (currentQuestion.options.some((o) => o.id === optId)) {
          setAnswers((prev) => ({ ...prev, [currentQuestion.id]: optId }));
        }
      } else if (e.key.toLowerCase() === 'f') {
        setFlaggedIds((prev) => {
          const next = new Set(prev);
          if (next.has(currentQuestion.id)) next.delete(currentQuestion.id);
          else next.add(currentQuestion.id);
          return next;
        });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, currentQuestion, confirmOpen, examQuestions.length]);

  const reviewList = useMemo(() => {
    if (!latestAttempt) return [];
    return examQuestions.filter((q) => {
      const sel = latestAttempt.answers[q.id] ?? null;
      const wrong = sel !== q.correctOption;
      if (reviewFilter === 'wrong') return wrong;
      if (reviewFilter === 'critical') return q.critical;
      if (reviewFilter === 'flagged') return latestAttempt.flaggedIds.includes(q.id);
      return true;
    });
  }, [examQuestions, latestAttempt, reviewFilter]);

  if (phase === 'briefing') {
    return (
      <div className="space-y-6">
        <section className="card-surface rounded-3xl p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-600/12 px-3 py-1 text-xs font-bold text-teal-700 dark:bg-teal-500/20 dark:text-teal-300">
                Hiện hành đến hết 28/02/2027
              </span>
              <h1 className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-slate-100">
                {HANG_B_CURRENT_SPEC.title}
              </h1>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                Căn cứ {HANG_B_CURRENT_SPEC.legalBasis}. Đề được bốc ngẫu nhiên không lặp câu theo đúng tỷ trọng từng chương.
              </p>
            </div>

            <button
              type="button"
              onClick={startNewExam}
              className="inline-flex items-center gap-2 rounded-2xl bg-teal-600 px-6 py-3.5 text-sm font-bold text-white shadow-md transition hover:bg-teal-500 dark:bg-teal-500 dark:text-slate-950"
            >
              <Play className="h-4 w-4 fill-current" />
              Bắt đầu thi thử (20 phút)
            </button>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-2xl bg-slate-50 p-4 ring-1 ring-slate-200 dark:bg-slate-900/60 dark:ring-slate-700">
              <div className="text-xs font-semibold text-slate-500">Số lượng & thời gian</div>
              <div className="font-mono-num mt-1 text-xl font-extrabold">30 câu · 20 phút</div>
            </div>
            <div className="rounded-2xl bg-slate-50 p-4 ring-1 ring-slate-200 dark:bg-slate-900/60 dark:ring-slate-700">
              <div className="text-xs font-semibold text-slate-500">Ngưỡng đạt yêu cầu</div>
              <div className="font-mono-num mt-1 text-xl font-extrabold text-teal-700 dark:text-teal-400">
                ≥ 27 / 30 câu
              </div>
            </div>
            <div className="rounded-2xl bg-orange-500/10 p-4 ring-1 ring-orange-500/35">
              <div className="text-xs font-semibold text-orange-700 dark:text-orange-300">
                Quy tắc điểm liệt
              </div>
              <div className="mt-1 text-sm font-extrabold text-orange-800 dark:text-orange-200">
                Sai 1 câu điểm liệt = TRƯỢT ngay
              </div>
            </div>
          </div>

          <div className="mt-6">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Cơ cấu phân bổ 30 câu mỗi đề
            </h2>
            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {HANG_B_CURRENT_SPEC.quotas.map((q) => (
                <div
                  key={q.label}
                  className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-sm ${
                    q.criticalOnly
                      ? 'border-orange-500/40 bg-orange-500/10 font-semibold text-orange-800 dark:text-orange-200'
                      : 'border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900/50'
                  }`}
                >
                  <span className="pr-2 text-xs sm:text-sm">{q.label}</span>
                  <span className="font-mono-num shrink-0 font-extrabold">{q.count}</span>
                </div>
              ))}
            </div>
          </div>

          <p className="mt-5 rounded-xl bg-slate-100 p-3 text-xs text-slate-600 dark:bg-slate-800/80 dark:text-slate-300">
            <strong>Lưu ý lộ trình:</strong> {HANG_B_CURRENT_SPEC.upcomingNote} Trong lúc làm bài, nhãn “Điểm liệt” được ẩn để giữ đúng trải nghiệm sát hạch thực tế và sẽ hiện đầy đủ khi nộp bài.
          </p>
        </section>

        {examHistory.length > 0 && (
          <section className="card-surface rounded-2xl p-5">
            <h2 className="text-base font-bold">Lịch sử thi thử gần đây</h2>
            <div className="mt-3 space-y-2">
              {examHistory.slice(0, 6).map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm dark:border-slate-700"
                >
                  <div className="flex items-center gap-2.5">
                    {item.passed ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <XCircle className="h-4 w-4 text-rose-600 dark:text-rose-400" />
                    )}
                    <span className="font-mono-num font-bold">
                      {item.score}/{item.totalQuestions}
                    </span>
                    <span
                      className={`rounded-md px-2 py-0.5 text-xs font-bold ${
                        item.passed
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                      }`}
                    >
                      {item.passed
                        ? 'ĐẠT'
                        : item.failedCritical
                          ? 'TRƯỢT (Sai điểm liệt)'
                          : 'CHƯA ĐẠT'}
                    </span>
                  </div>
                  <div className="font-mono-num text-xs text-slate-500 dark:text-slate-400">
                    Thời gian: {formatCountdown(item.durationSeconds)} ·{' '}
                    {new Date(item.finishedAt).toLocaleString('vi-VN')}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    );
  }

  if (phase === 'active' && currentQuestion) {
    const lowTime = timeRemaining <= 180;
    const criticalTime = timeRemaining <= 60;

    return (
      <div className="space-y-4">
        {/* Sticky Exam Control Bar */}
        <div className="card-surface sticky top-16 z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl p-3.5 shadow-sm">
          <div className="flex items-center gap-3">
            <div
              className={`font-mono-num inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-base font-extrabold ${
                criticalTime
                  ? 'bg-rose-600 text-white animate-pulse'
                  : lowTime
                    ? 'bg-amber-500/20 text-amber-800 dark:text-amber-300'
                    : 'bg-[#0F1F38] text-white dark:bg-teal-500/20 dark:text-teal-300'
              }`}
              aria-live="off"
              aria-label={`Thời gian còn lại ${formatCountdown(timeRemaining)}`}
            >
              <Clock className="h-4 w-4" />
              {formatCountdown(timeRemaining)}
            </div>
            <div className="text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200">
              Đã chọn: <span className="font-mono-num font-bold">{answeredCount}/30</span>
              {flaggedIds.size > 0 && (
                <span className="ml-2 text-amber-600 dark:text-amber-400">
                  · {flaggedIds.size} đánh dấu
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              if (answeredCount < examQuestions.length) {
                setConfirmOpen(true);
              } else {
                submitExam();
              }
            }}
            className="rounded-xl bg-teal-600 px-4 py-2 text-sm font-bold text-white transition hover:bg-teal-500 dark:bg-teal-500 dark:text-slate-950"
          >
            Nộp bài
          </button>
        </div>

        <div className="grid gap-4 lg:grid-cols-[1fr_290px]">
          <div className="space-y-4">
            <div className="flex items-center justify-between px-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
              <span className="font-mono-num">
                Câu đề thi {currentIdx + 1} / {examQuestions.length} (ID #{currentQuestion.id})
              </span>
              <span>Phím tắt: 1–4 chọn · ←/→ chuyển · F đánh dấu</span>
            </div>

            <QuestionCard
              question={currentQuestion}
              mode="exam-active"
              selectedOption={answers[currentQuestion.id] ?? null}
              revealAnswer={false}
              isFlagged={flaggedIds.has(currentQuestion.id)}
              onSelectOption={(optId) =>
                setAnswers((prev) => ({ ...prev, [currentQuestion.id]: optId }))
              }
              onToggleFlag={() =>
                setFlaggedIds((prev) => {
                  const next = new Set(prev);
                  if (next.has(currentQuestion.id)) next.delete(currentQuestion.id);
                  else next.add(currentQuestion.id);
                  return next;
                })
              }
            />

            <div className="card-surface flex items-center justify-between rounded-2xl p-3">
              <button
                type="button"
                disabled={currentIdx === 0}
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-800 disabled:opacity-40 dark:bg-slate-800 dark:text-slate-100"
              >
                <ChevronLeft className="h-4 w-4" />
                Câu trước
              </button>

              <button
                type="button"
                disabled={currentIdx >= examQuestions.length - 1}
                onClick={() => setCurrentIdx((i) => Math.min(examQuestions.length - 1, i + 1))}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F1F38] px-4 py-2 text-sm font-semibold text-white disabled:opacity-40 dark:bg-teal-500 dark:text-slate-950"
              >
                Câu tiếp
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* 30-question exam navigation grid */}
          <aside className="card-surface h-fit rounded-2xl p-4" aria-label="Bảng 30 câu đề thi">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Điều hướng 30 câu
            </h2>
            <div className="mt-3 grid grid-cols-6 gap-2 sm:grid-cols-10 lg:grid-cols-5">
              {examQuestions.map((q, idx) => {
                const answered = answers[q.id] !== undefined && answers[q.id] !== null;
                const flagged = flaggedIds.has(q.id);
                const isCurrent = idx === currentIdx;

                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setCurrentIdx(idx)}
                    aria-label={`Câu đề ${idx + 1}${answered ? ', đã chọn' : ''}${flagged ? ', đã đánh dấu' : ''}`}
                    className={`font-mono-num relative rounded-xl py-2 text-xs font-bold transition ${
                      answered
                        ? 'bg-teal-600 text-white dark:bg-teal-500 dark:text-slate-950'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                    } ${
                      isCurrent
                        ? 'ring-2 ring-[#0F1F38] ring-offset-2 dark:ring-white dark:ring-offset-slate-900'
                        : ''
                    }`}
                  >
                    {idx + 1}
                    {flagged && (
                      <Flag className="absolute -right-1 -top-1 h-3 w-3 fill-amber-500 text-amber-500" />
                    )}
                  </button>
                );
              })}
            </div>
          </aside>
        </div>

        {/* Submit confirm modal */}
        {confirmOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-submit-title"
          >
            <div className="card-surface w-full max-w-md rounded-2xl p-6 shadow-xl">
              <h2 id="confirm-submit-title" className="text-lg font-bold">
                Xác nhận nộp bài?
              </h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                Bạn mới hoàn thành <strong>{answeredCount}/30</strong> câu (còn{' '}
                <strong>{30 - answeredCount}</strong> câu chưa chọn đáp án). Các câu bỏ trống sẽ tính là sai.
              </p>
              <div className="mt-5 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setConfirmOpen(false)}
                  className="rounded-xl bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
                >
                  Làm tiếp
                </button>
                <button
                  type="button"
                  onClick={() => submitExam()}
                  className="rounded-xl bg-teal-600 px-4 py-2 text-sm font-bold text-white hover:bg-teal-500"
                >
                  Nộp bài ngay
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Result & review phase
  if (phase === 'result' && latestAttempt) {
    const wrongQuestions = examQuestions.filter(
      (q) => (latestAttempt.answers[q.id] ?? null) !== q.correctOption
    );
    const wrongCriticalQ = examQuestions.find(
      (q) => q.critical && (latestAttempt.answers[q.id] ?? null) !== q.correctOption
    );

    return (
      <div className="space-y-6">
        <section
          className={`rounded-3xl p-6 sm:p-8 text-white shadow-lg ${
            latestAttempt.passed
              ? 'bg-gradient-to-br from-[#0F1F38] to-[#0D9488]'
              : latestAttempt.failedCritical
                ? 'bg-gradient-to-br from-[#2B1209] via-[#7C2D12] to-[#C2410C]'
                : 'bg-gradient-to-br from-[#1E1B2E] to-[#9F1239]'
          }`}
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-bold uppercase tracking-wider">
                {latestAttempt.passed ? (
                  <>
                    <Trophy className="h-4 w-4 text-amber-300" />
                    KẾT QUẢ: ĐẠT SÁT HẠCH HẠNG B
                  </>
                ) : (
                  <>
                    <ShieldAlert className="h-4 w-4 text-orange-200" />
                    KẾT QUẢ: KHÔNG ĐẠT
                  </>
                )}
              </div>
              <h1 className="font-mono-num text-3xl sm:text-4xl font-extrabold">
                {latestAttempt.score} / {latestAttempt.totalQuestions} câu đúng
              </h1>
              <p className="text-sm text-white/90">
                {latestAttempt.passed
                  ? 'Bạn đạt từ 27/30 trở lên và trả lời đúng câu điểm liệt.'
                  : latestAttempt.failedCritical && wrongCriticalQ
                    ? `Trượt do trả lời sai câu điểm liệt #${wrongCriticalQ.id} (kể cả nếu tổng điểm cao).`
                    : 'Chưa đạt ngưỡng tối thiểu 27/30 câu đúng.'}{' '}
                Thời gian làm bài: {formatCountdown(latestAttempt.durationSeconds)}.
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5">
              {wrongQuestions.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    onMarkWrongForReview(wrongQuestions.map((q) => q.id));
                    setSavedWrongNotice(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-4 py-2.5 text-sm font-bold text-white ring-1 ring-white/25 hover:bg-white/25"
                >
                  <AlertTriangle className="h-4 w-4" />
                  {savedWrongNotice
                    ? 'Đã đưa câu sai vào hàng đợi'
                    : `Đưa ${wrongQuestions.length} câu sai vào hàng đợi ôn`}
                </button>
              )}
              <button
                type="button"
                onClick={startNewExam}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-slate-900 hover:bg-slate-100"
              >
                <RotateCcw className="h-4 w-4" />
                Thi đề mới
              </button>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
            {CHAPTER_META.map((ch) => {
              const stat = latestAttempt.chapterBreakdown[ch.id];
              return (
                <div key={ch.id} className="rounded-xl bg-black/20 px-3 py-2 text-xs">
                  <div className="text-white/75">{ch.short}: {ch.title.split('&')[0]}</div>
                  <div className="font-mono-num mt-0.5 text-sm font-bold">
                    {stat.correct}/{stat.total} đúng
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Review filter bar */}
        <div className="card-surface flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
          <div className="flex flex-wrap gap-2">
            {(
              [
                ['all', `Tất cả (${examQuestions.length})`],
                ['wrong', `Câu sai (${wrongQuestions.length})`],
                ['critical', `Câu điểm liệt (${examQuestions.filter((q) => q.critical).length})`],
                ['flagged', `Đã đánh dấu (${latestAttempt.flaggedIds.length})`],
              ] as [ReviewFilter, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setReviewFilter(key)}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                  reviewFilter === key
                    ? 'bg-[#0F1F38] text-white dark:bg-teal-500 dark:text-slate-950'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setPhase('briefing')}
            className="text-xs font-semibold text-teal-700 hover:underline dark:text-teal-400"
          >
            ← Về màn hình hướng dẫn đề thi
          </button>
        </div>

        {/* Review cards with full explanations */}
        <div className="space-y-4">
          {reviewList.map((q) => (
            <QuestionCard
              key={q.id}
              question={q}
              explanation={explanations[String(q.id)]}
              progress={progressMap[q.id]}
              mode="exam-review"
              selectedOption={latestAttempt.answers[q.id] ?? null}
              revealAnswer={true}
              onSelectOption={() => {}}
              onToggleBookmark={() => onToggleBookmark(q.id)}
              onToggleMemoryStatus={(st) => onSetMemoryStatus(q.id, st)}
            />
          ))}
        </div>
      </div>
    );
  }

  return null;
}
