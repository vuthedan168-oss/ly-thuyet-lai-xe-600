import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Flame,
  Lightbulb,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  XCircle,
} from 'lucide-react';
import type { AppView, ChapterId, Question, StudyFilterMode, UserStore } from '../types';
import { HANG_B_CURRENT_SPEC } from '../data/regulatory';
import { buildPriorityQueue } from '../utils/srs';
import { CHAPTER_META } from '../utils/text';

interface DashboardViewProps {
  questions: Question[];
  store: UserStore;
  onNavigate: (view: AppView) => void;
  onOpenStudyFilter: (filter: StudyFilterMode, chapter?: ChapterId | 'all') => void;
}

export function DashboardView({
  questions,
  store,
  onNavigate,
  onOpenStudyFilter,
}: DashboardViewProps) {
  const { progress, examHistory, studyStreakDays } = store;

  let attempted = 0;
  let mastered = 0;
  let totalAttempts = 0;
  let totalCorrectAttempts = 0;
  let criticalMastered = 0;

  for (const q of questions) {
    const p = progress[q.id];
    if (!p) continue;
    if (p.attempts > 0) attempted += 1;
    if (p.memoryStatus === 'mastered') mastered += 1;
    totalAttempts += p.attempts;
    totalCorrectAttempts += p.correctAttempts;
    if (q.critical && p.memoryStatus === 'mastered') criticalMastered += 1;
  }

  const accuracy = totalAttempts > 0 ? Math.round((totalCorrectAttempts / totalAttempts) * 100) : 0;
  const masteryPct = Math.round((mastered / questions.length) * 100);
  const queues = buildPriorityQueue(questions, progress);
  const latestExam = examHistory[0];

  return (
    <div className="space-y-6">
      {/* Hero overview panel */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0F1F38] via-[#13294B] to-[#0D4C52] p-6 sm:p-8 text-white shadow-lg">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl space-y-3">
            <div className="inline-flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-teal-400/20 px-3 py-1 text-xs font-bold uppercase tracking-wider text-teal-200 ring-1 ring-teal-300/30">
                Bộ 600 câu CSGT 2025
              </span>
              <span className="rounded-full bg-orange-500/20 px-3 py-1 text-xs font-semibold text-orange-200 ring-1 ring-orange-400/30">
                Hạng B hiện hành đến hết 28/02/2027
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Ôn chắc bản chất · Vượt 60 câu điểm liệt
            </h1>
            <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
              Kết hợp hai trục ôn luyện: <strong className="text-white">Học hiểu</strong> có lời giải riêng cho từng câu và{' '}
              <strong className="text-white">Mẹo nhớ 6 chương</strong> ghi rõ phạm vi & ngoại lệ, nói không với đoán mò.
            </p>

            <div className="flex flex-wrap gap-3 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('exam')}
                className="inline-flex items-center gap-2 rounded-xl bg-teal-500 px-4 py-2.5 text-sm font-bold text-slate-950 shadow-sm transition hover:bg-teal-400"
              >
                <ClipboardCheck className="h-4 w-4" />
                Thi thử hạng B (30 câu · 20 phút)
              </button>
              <button
                type="button"
                onClick={() =>
                  onOpenStudyFilter(
                    queues.wrongIds.length > 0
                      ? 'wrong'
                      : queues.dueSrsIds.length > 0
                        ? 'srs_due'
                        : 'all',
                    'all'
                  )
                }
                className="inline-flex items-center gap-2 rounded-xl bg-white/12 px-4 py-2.5 text-sm font-semibold text-white ring-1 ring-white/20 transition hover:bg-white/20"
              >
                <BookOpen className="h-4 w-4" />
                {queues.wrongIds.length > 0
                  ? `Xử lý ${queues.wrongIds.length} câu đang sai`
                  : queues.dueSrsIds.length > 0
                    ? `Ôn ${queues.dueSrsIds.length} câu đến hạn`
                    : 'Duyệt & luyện 600 câu'}
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Metrics box */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-2 lg:min-w-[300px]">
            <div className="rounded-2xl bg-white/10 p-3.5 ring-1 ring-white/15 backdrop-blur-xs">
              <div className="text-xs text-slate-300">Đã nhớ vững</div>
              <div className="font-mono-num mt-1 text-2xl font-extrabold text-teal-300">
                {mastered}
                <span className="text-sm font-normal text-slate-300">/600</span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/15">
                <div
                  className="h-full rounded-full bg-teal-400 transition-all"
                  style={{ width: `${masteryPct}%` }}
                />
              </div>
            </div>

            <div className="rounded-2xl bg-white/10 p-3.5 ring-1 ring-white/15 backdrop-blur-xs">
              <div className="text-xs text-slate-300">Điểm liệt nắm chắc</div>
              <div className="font-mono-num mt-1 text-2xl font-extrabold text-orange-300">
                {criticalMastered}
                <span className="text-sm font-normal text-slate-300">/60</span>
              </div>
              <div className="mt-1 text-[11px] text-orange-200/90">
                {60 - criticalMastered} câu cần chú ý
              </div>
            </div>

            <div className="rounded-2xl bg-white/10 p-3.5 ring-1 ring-white/15 backdrop-blur-xs">
              <div className="text-xs text-slate-300">Tỉ lệ làm đúng</div>
              <div className="font-mono-num mt-1 text-2xl font-extrabold text-white">
                {accuracy}%
              </div>
              <div className="mt-1 text-[11px] text-slate-300">
                Đã làm {attempted}/600 câu
              </div>
            </div>

            <div className="rounded-2xl bg-white/10 p-3.5 ring-1 ring-white/15 backdrop-blur-xs">
              <div className="text-xs text-slate-300">Chuỗi ngày học</div>
              <div className="font-mono-num mt-1 flex items-center gap-1.5 text-2xl font-extrabold text-amber-300">
                <Flame className="h-5 w-5" />
                {studyStreakDays}
              </div>
              <div className="mt-1 text-[11px] text-slate-300">
                {examHistory.length} lượt thi thử
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Priority queues */}
      <section aria-labelledby="queue-heading" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 id="queue-heading" className="text-lg font-bold text-slate-900 dark:text-slate-100">
            Hàng đợi ưu tiên hôm nay
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Chạm thẻ để vào thẳng nhóm câu cần luyện
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <button
            type="button"
            onClick={() => onOpenStudyFilter('wrong', 'all')}
            className="card-surface group flex items-center justify-between rounded-2xl p-4 text-left transition hover:border-rose-500/60"
          >
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-rose-600 dark:text-rose-400">
                <XCircle className="h-4 w-4" />
                Câu làm sai gần nhất
              </div>
              <div className="font-mono-num mt-1.5 text-2xl font-extrabold">
                {queues.wrongIds.length}
              </div>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Ưu tiên sửa lỗi trước khi thi thử
              </p>
            </div>
            <ArrowRight className="h-5 w-5 text-slate-400 transition group-hover:translate-x-1 group-hover:text-rose-500" />
          </button>

          <button
            type="button"
            onClick={() => onOpenStudyFilter('critical', 'all')}
            className="card-surface group flex items-center justify-between rounded-2xl border-orange-500/35 p-4 text-left transition hover:border-orange-500"
          >
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-orange-600 dark:text-orange-400">
                <ShieldAlert className="h-4 w-4" />
                60 câu điểm liệt
              </div>
              <div className="font-mono-num mt-1.5 text-2xl font-extrabold text-orange-600 dark:text-orange-400">
                {queues.criticalPendingIds.length}
                <span className="text-sm font-medium text-slate-500 dark:text-slate-400"> chưa chắc</span>
              </div>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Sai 1 câu là trượt dù đúng 29/30
              </p>
            </div>
            <ArrowRight className="h-5 w-5 text-orange-400 transition group-hover:translate-x-1" />
          </button>

          <button
            type="button"
            onClick={() => onOpenStudyFilter('srs_due', 'all')}
            className="card-surface group flex items-center justify-between rounded-2xl p-4 text-left transition hover:border-teal-500/60"
          >
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-teal-700 dark:text-teal-400">
                <CalendarClock className="h-4 w-4" />
                Đến hạn ôn cách quãng
              </div>
              <div className="font-mono-num mt-1.5 text-2xl font-extrabold">
                {queues.dueSrsIds.length}
              </div>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Lịch lặp lại thông minh (SRS)
              </p>
            </div>
            <ArrowRight className="h-5 w-5 text-slate-400 transition group-hover:translate-x-1 group-hover:text-teal-500" />
          </button>

          <button
            type="button"
            onClick={() => onOpenStudyFilter('review', 'all')}
            className="card-surface group flex items-center justify-between rounded-2xl p-4 text-left transition hover:border-amber-500/60"
          >
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-amber-600 dark:text-amber-400">
                <RotateCcw className="h-4 w-4" />
                Đánh dấu cần ôn lại
              </div>
              <div className="font-mono-num mt-1.5 text-2xl font-extrabold">
                {queues.reviewMarkedIds.length}
              </div>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Nhóm bạn tự gắn cờ ôn lại
              </p>
            </div>
            <ArrowRight className="h-5 w-5 text-slate-400 transition group-hover:translate-x-1 group-hover:text-amber-500" />
          </button>
        </div>
      </section>

      {/* Two study methods + Mock Exam summary */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="card-surface flex flex-col justify-between rounded-2xl p-5">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600/12 px-2.5 py-1 text-xs font-bold text-teal-700 dark:bg-teal-500/20 dark:text-teal-300">
              <Sparkles className="h-3.5 w-3.5" />
              Phương pháp 1 · Học hiểu
            </span>
            <h3 className="mt-3 text-base font-bold">Giải thích riêng cho tất cả 600 câu</h3>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
              Mỗi câu đều có phần phân tích riêng: vì sao đúng theo nội dung/hình vẽ, nguyên tắc liên quan và bẫy dễ nhầm. Không lặp văn mẫu chung.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenStudyFilter('unseen', 'all')}
            className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-teal-700 hover:underline dark:text-teal-400"
          >
            Luyện các câu chưa học ({questions.length - attempted} câu)
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="card-surface flex flex-col justify-between rounded-2xl p-5">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F1F38]/10 px-2.5 py-1 text-xs font-bold text-[#0F1F38] dark:bg-slate-700 dark:text-slate-200">
              <Lightbulb className="h-3.5 w-3.5 text-amber-500" />
              Phương pháp 2 · Mẹo nhớ 6 chương
            </span>
            <h3 className="mt-3 text-base font-bold">Mẹo tự viết có phạm vi & ngoại lệ</h3>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
              Hệ thống hóa quy tắc tốc độ, thứ tự sa hình 5 tầng, chuỗi biển cấm và vạch kẻ đường QCVN 41:2024; tránh mẹo đoán dài/ngắn dễ sập bẫy.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('mnemonics')}
            className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-teal-700 hover:underline dark:text-teal-400"
          >
            Mở sổ tay mẹo nhớ 6 chương
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="card-surface flex flex-col justify-between rounded-2xl border-teal-600/35 p-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-orange-500/15 px-2.5 py-1 text-xs font-bold text-orange-700 dark:text-orange-300">
                <AlertTriangle className="h-3.5 w-3.5" />
                Thi thử hạng B
              </span>
              <span className="font-mono-num text-xs font-semibold text-slate-500 dark:text-slate-400">
                Đến 28/02/2027
              </span>
            </div>
            <h3 className="mt-3 text-base font-bold">
              {HANG_B_CURRENT_SPEC.totalQuestions} câu · {HANG_B_CURRENT_SPEC.durationMinutes} phút · Đạt ≥ {HANG_B_CURRENT_SPEC.passScore}/30
            </h3>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
              8 quy tắc + 1 điểm liệt + 1 văn hóa + 1 kỹ thuật + 1 cấu tạo + 9 biển báo + 9 sa hình.
              {latestExam && (
                <span className="mt-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Lần gần nhất: {latestExam.score}/30 ({latestExam.passed ? 'Đạt' : 'Không đạt'})
                </span>
              )}
            </p>
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => onNavigate('exam')}
              className="inline-flex items-center gap-1.5 text-sm font-bold text-teal-700 hover:underline dark:text-teal-400"
            >
              Vào thi thử ngay
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('sources')}
              className="text-xs font-medium text-slate-500 underline-offset-2 hover:underline dark:text-slate-400"
            >
              Mốc 01/03/2027 (TT108/2026)
            </button>
          </div>
        </div>
      </section>

      {/* Chapter breakdown */}
      <section aria-labelledby="chapters-heading" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 id="chapters-heading" className="text-lg font-bold text-slate-900 dark:text-slate-100">
            Tiến độ theo 6 chương
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('stats')}
            className="text-xs font-semibold text-teal-700 hover:underline dark:text-teal-400"
          >
            Xem thống kê & sao lưu JSON →
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {CHAPTER_META.map((ch) => {
            const chQs = questions.filter((q) => q.chapter === ch.id);
            const chMastered = chQs.filter((q) => progress[q.id]?.memoryStatus === 'mastered').length;
            const chWrong = chQs.filter((q) => progress[q.id]?.lastCorrect === false).length;
            const chCrit = chQs.filter((q) => q.critical).length;
            const pct = Math.round((chMastered / chQs.length) * 100);

            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => onOpenStudyFilter('all', ch.id)}
                className="card-surface flex flex-col justify-between rounded-2xl p-4 text-left transition hover:border-teal-500/60"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono-num text-xs font-bold text-teal-700 dark:text-teal-400">
                      Chương {ch.id} · Câu {ch.range}
                    </span>
                    <h3 className="mt-0.5 text-sm font-bold text-slate-900 dark:text-slate-100">
                      {ch.title}
                    </h3>
                  </div>
                  <span className="font-mono-num rounded-lg bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    {chQs.length} câu
                  </span>
                </div>

                <div className="mt-3">
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300">
                      <CheckCircle2 className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
                      Đã nhớ {chMastered}/{chQs.length} ({pct}%)
                    </span>
                    <div className="flex items-center gap-2">
                      {chWrong > 0 && (
                        <span className="font-semibold text-rose-600 dark:text-rose-400">
                          {chWrong} sai
                        </span>
                      )}
                      {chCrit > 0 && (
                        <span className="font-semibold text-orange-600 dark:text-orange-400">
                          {chCrit} liệt
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-teal-600 transition-all dark:bg-teal-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
