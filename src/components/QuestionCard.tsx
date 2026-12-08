import { useState } from 'react';
import {
  AlertTriangle,
  Bookmark,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  FileWarning,
  Flag,
  Lightbulb,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  XCircle,
  ZoomIn,
} from 'lucide-react';
import type { Question, QuestionExplanation, QuestionProgress } from '../types';
import { withBase } from '../utils/pwa';
import { formatDueLabel, type SRSRating } from '../utils/srs';
import { FigureLightbox } from './FigureLightbox';

interface QuestionCardProps {
  question: Question;
  explanation?: QuestionExplanation;
  progress?: QuestionProgress;
  mode: 'study' | 'exam-active' | 'exam-review';
  selectedOption: number | null;
  revealAnswer: boolean;
  forceShowFeedback?: boolean;
  showExplanationDefault?: boolean;
  isFlagged?: boolean;
  onSelectOption: (optionId: number) => void;
  onToggleBookmark?: () => void;
  onToggleMemoryStatus?: (status: 'mastered' | 'review') => void;
  onRateSRS?: (rating: SRSRating) => void;
  onToggleFlag?: () => void;
  onOpenChapterMnemonic?: (chapter: Question['chapter']) => void;
}

export function QuestionCard({
  question,
  explanation,
  progress,
  mode,
  selectedOption,
  revealAnswer,
  forceShowFeedback = false,
  showExplanationDefault = true,
  isFlagged = false,
  onSelectOption,
  onToggleBookmark,
  onToggleMemoryStatus,
  onRateSRS,
  onToggleFlag,
  onOpenChapterMnemonic,
}: QuestionCardProps) {
  const [expOpen, setExpOpen] = useState(showExplanationDefault);
  const [zoomed, setZoomed] = useState(false);

  const hasAnswered = selectedOption !== null;
  const isCorrect = hasAnswered && selectedOption === question.correctOption;
  const showFeedback =
    mode !== 'exam-active' &&
    (forceShowFeedback || (revealAnswer && (mode === 'exam-review' || hasAnswered)));
  const effectiveExpOpen = showFeedback && (expOpen || mode === 'exam-review' || forceShowFeedback);

  const memoryStatus = progress?.memoryStatus ?? 'unseen';
  const bookmarked = progress?.bookmarked ?? false;

  return (
    <article
      className={`card-surface rounded-2xl p-4 sm:p-6 shadow-xs transition ${
        question.critical
          ? 'ring-1 ring-orange-500/35 dark:ring-orange-400/35'
          : ''
      }`}
      aria-labelledby={`q-title-${question.id}`}
    >
      {/* Header metadata bar */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 pb-3 dark:border-slate-700/80">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono-num inline-flex items-center rounded-lg bg-[#0F1F38] px-2.5 py-1 text-xs font-bold text-white dark:bg-teal-500/20 dark:text-teal-300">
            Câu {question.id}
          </span>
          <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
            Chương {question.chapter}: {question.chapterTitle}
          </span>
          {question.critical && mode !== 'exam-active' && (
            <span className="inline-flex items-center gap-1 rounded-lg bg-orange-600/12 px-2.5 py-1 text-xs font-bold text-orange-700 ring-1 ring-orange-500/30 dark:bg-orange-500/20 dark:text-orange-300">
              <AlertTriangle className="h-3.5 w-3.5" />
              ĐIỂM LIỆT
            </span>
          )}
          <span className="font-mono-num text-[11px] text-slate-500 dark:text-slate-400">
            Trang {question.sourcePage}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {mode === 'exam-active' && onToggleFlag && (
            <button
              type="button"
              onClick={onToggleFlag}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                isFlagged
                  ? 'bg-amber-500/15 text-amber-700 ring-1 ring-amber-500/40 dark:text-amber-300'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
              }`}
              aria-pressed={isFlagged}
            >
              <Flag className="h-3.5 w-3.5" />
              {isFlagged ? 'Đã đánh dấu' : 'Đánh dấu (F)'}
            </button>
          )}

          {mode !== 'exam-active' && onToggleBookmark && (
            <button
              type="button"
              onClick={onToggleBookmark}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                bookmarked
                  ? 'bg-teal-600/15 text-teal-700 ring-1 ring-teal-500/40 dark:bg-teal-500/20 dark:text-teal-300'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
              }`}
              aria-pressed={bookmarked}
              title="Lưu câu hỏi (phím S)"
            >
              <Bookmark className={`h-3.5 w-3.5 ${bookmarked ? 'fill-current' : ''}`} />
              {bookmarked ? 'Đã lưu' : 'Lưu câu'}
            </button>
          )}
        </div>
      </div>

      {/* Prompt */}
      <h2
        id={`q-title-${question.id}`}
        className="text-base sm:text-lg font-semibold leading-relaxed text-slate-900 dark:text-slate-100"
      >
        {question.prompt}
      </h2>

      {/* Optional figure */}
      {question.figure && (
        <div className="my-4">
          <button
            type="button"
            onClick={() => setZoomed(true)}
            className="group relative block w-full max-w-xl overflow-hidden rounded-xl border border-slate-200 bg-white p-2.5 text-left shadow-xs transition hover:border-teal-500/60 dark:border-slate-700"
            aria-label={`Xem phóng to hình minh họa câu ${question.id}`}
          >
            <img
              src={withBase(question.figure)}
              alt={`Hình minh họa câu ${question.id}`}
              loading="lazy"
              className="mx-auto max-h-72 w-auto object-contain"
            />
            <span className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 group-hover:text-teal-700">
              <ZoomIn className="h-3.5 w-3.5" />
              Nhấn vào hình để phóng to
            </span>
          </button>
          <FigureLightbox
            src={zoomed ? withBase(question.figure) : null}
            alt={`Câu ${question.id} — Chương ${question.chapter}`}
            onClose={() => setZoomed(false)}
          />
        </div>
      )}

      {/* Options list */}
      <div
        role="radiogroup"
        aria-label={`Các lựa chọn cho câu ${question.id}`}
        className="mt-4 space-y-2.5"
      >
        {question.options.map((opt) => {
          const isSelected = selectedOption === opt.id;
          const isOfficialCorrect = opt.id === question.correctOption;

          let containerClass =
            'border-slate-200 bg-slate-50/70 hover:border-teal-500/60 hover:bg-teal-50/40 dark:border-slate-700/80 dark:bg-slate-800/40 dark:hover:border-teal-400/50 dark:hover:bg-slate-800/80';
          let badgeClass =
            'bg-white text-slate-700 border-slate-300 dark:bg-slate-900 dark:text-slate-300 dark:border-slate-600';

          if (mode === 'exam-active') {
            if (isSelected) {
              containerClass =
                'border-teal-600 bg-teal-600/10 ring-1 ring-teal-500/40 dark:border-teal-400 dark:bg-teal-500/15';
              badgeClass =
                'bg-teal-600 text-white border-teal-600 dark:bg-teal-500 dark:text-slate-950 dark:border-teal-400';
            }
          } else if (showFeedback) {
            if (isOfficialCorrect) {
              containerClass =
                'border-emerald-600/70 bg-emerald-500/10 ring-1 ring-emerald-500/35 dark:border-emerald-400/70 dark:bg-emerald-500/15';
              badgeClass =
                'bg-emerald-600 text-white border-emerald-600 dark:bg-emerald-500 dark:text-slate-950';
            } else if (isSelected && !isOfficialCorrect) {
              containerClass =
                'border-rose-600/70 bg-rose-500/10 ring-1 ring-rose-500/35 dark:border-rose-400/70 dark:bg-rose-500/15';
              badgeClass =
                'bg-rose-600 text-white border-rose-600 dark:bg-rose-500 dark:text-white';
            }
          }

          return (
            <button
              key={opt.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => onSelectOption(opt.id)}
              className={`flex w-full items-start gap-3 rounded-xl border p-3.5 text-left transition ${containerClass}`}
            >
              <span
                className={`font-mono-num mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border text-xs font-bold transition ${badgeClass}`}
              >
                {opt.id}
              </span>
              <span className="flex-1 text-sm sm:text-[15px] leading-relaxed text-slate-800 dark:text-slate-100">
                {opt.text}
              </span>
              {showFeedback && isOfficialCorrect && (
                <CheckCircle2
                  className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400"
                  aria-label="Đáp án đúng"
                />
              )}
              {showFeedback && isSelected && !isOfficialCorrect && (
                <XCircle
                  className="mt-0.5 h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400"
                  aria-label="Bạn chọn sai"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Study feedback & memory/SRS controls */}
      {mode === 'study' && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/80 pt-4 dark:border-slate-700/80">
          <div className="flex flex-wrap items-center gap-2">
            {onToggleMemoryStatus && (
              <>
                <button
                  type="button"
                  onClick={() => onToggleMemoryStatus('mastered')}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                    memoryStatus === 'mastered'
                      ? 'bg-teal-600 text-white shadow-xs dark:bg-teal-500 dark:text-slate-950'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                  }`}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Đã nhớ
                </button>
                <button
                  type="button"
                  onClick={() => onToggleMemoryStatus('review')}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                    memoryStatus === 'review'
                      ? 'bg-orange-600 text-white shadow-xs dark:bg-orange-500 dark:text-slate-950'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                  }`}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Cần ôn lại
                </button>
              </>
            )}

            {progress?.srs && (
              <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                <Clock className="h-3 w-3 text-teal-600 dark:text-teal-400" />
                SRS: {formatDueLabel(progress)}
              </span>
            )}
          </div>

          {onRateSRS && (
            <div className="flex flex-wrap items-center gap-1.5" aria-label="Lên lịch ôn cách quãng">
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Ôn cách quãng:
              </span>
              <button
                type="button"
                onClick={() => onRateSRS('again')}
                className="rounded-lg border border-rose-300 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 dark:border-rose-500/40 dark:bg-rose-500/15 dark:text-rose-300"
              >
                Quên (Hôm nay)
              </button>
              <button
                type="button"
                onClick={() => onRateSRS('good')}
                className="rounded-lg border border-teal-300 bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-700 transition hover:bg-teal-100 dark:border-teal-500/40 dark:bg-teal-500/15 dark:text-teal-300"
              >
                Nhớ (1–4 ngày)
              </button>
              <button
                type="button"
                onClick={() => onRateSRS('easy')}
                className="rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-300"
              >
                Chắc (3–7+ ngày)
              </button>
            </div>
          )}
        </div>
      )}

      {/* Critical fail warning banner in review/study */}
      {showFeedback && question.critical && hasAnswered && !isCorrect && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2.5 rounded-xl border border-orange-500/50 bg-orange-500/10 p-3.5 text-sm text-orange-900 dark:text-orange-200"
        >
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-orange-600 dark:text-orange-400" />
          <div>
            <p className="font-bold">Sai câu điểm liệt — trượt bài thi sát hạch ngay lập tức</p>
            <p className="mt-0.5 text-xs opacity-90">
              Trong quy chế hạng B hiện hành (đến 28/02/2027), chỉ cần sai 1 câu điểm liệt là không đạt kể cả khi tổng điểm đạt từ 27/30 trở lên.
            </p>
          </div>
        </div>
      )}

      {/* Detailed explanation section */}
      {showFeedback && (
        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/90 dark:border-slate-700/90 dark:bg-slate-900/60">
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
            <button
              type="button"
              onClick={() => setExpOpen((prev) => !prev)}
              className="flex flex-1 items-center gap-2 text-left text-sm font-bold text-[#0F1F38] dark:text-teal-300"
              aria-expanded={effectiveExpOpen}
            >
              <BookOpen className="h-4 w-4 text-teal-600 dark:text-teal-400" />
              <span>
                Học hiểu & Giải thích (Đáp án {question.correctOption})
              </span>
              {mode !== 'exam-review' && (
                effectiveExpOpen ? (
                  <ChevronUp className="ml-auto h-4 w-4" />
                ) : (
                  <ChevronDown className="ml-auto h-4 w-4" />
                )
              )}
            </button>

            {onOpenChapterMnemonic && (
              <button
                type="button"
                onClick={() => onOpenChapterMnemonic(question.chapter)}
                className="inline-flex items-center gap-1 rounded-lg bg-teal-600/10 px-2.5 py-1 text-xs font-semibold text-teal-700 transition hover:bg-teal-600/20 dark:bg-teal-500/15 dark:text-teal-300"
              >
                <Lightbulb className="h-3.5 w-3.5" />
                Mẹo Chương {question.chapter}
              </button>
            )}
          </div>

          {effectiveExpOpen && (
            <div className="space-y-3 border-t border-slate-200/80 px-4 py-3.5 text-sm leading-relaxed dark:border-slate-700/80">
              {explanation ? (
                <>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400">
                      Vì sao đúng
                    </p>
                    <p className="mt-1 text-slate-800 dark:text-slate-100">
                      {explanation.whyCorrect}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Nguyên tắc liên quan
                    </p>
                    <p className="mt-1 text-slate-700 dark:text-slate-300">
                      {explanation.principle}
                    </p>
                  </div>

                  {explanation.distractorNote && (
                    <div className="rounded-lg bg-white/80 p-3 ring-1 ring-slate-200/80 dark:bg-slate-800/70 dark:ring-slate-700">
                      <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                        <Sparkles className="h-3.5 w-3.5" />
                        Phân biệt lựa chọn dễ nhầm
                      </p>
                      <p className="mt-1 text-slate-700 dark:text-slate-200">
                        {explanation.distractorNote}
                      </p>
                    </div>
                  )}

                  {explanation.verifyNote && (
                    <div className="flex items-start gap-2 rounded-lg bg-amber-500/10 p-2.5 text-xs text-amber-900 dark:text-amber-200">
                      <FileWarning className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                      <span>{explanation.verifyNote}</span>
                    </div>
                  )}
                </>
              ) : (
                <p className="text-slate-500">Chưa có dữ liệu giải thích cho câu hỏi này.</p>
              )}
            </div>
          )}
        </div>
      )}
    </article>
  );
}
