import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Eye,
  Filter,
  Grid,
  Keyboard,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import type {
  ChapterId,
  ExplanationsMap,
  Question,
  QuestionProgress,
  StudyFilterMode,
} from '../types';
import { isDueSRS, type SRSRating } from '../utils/srs';
import { CHAPTER_META, normalizeSearchQuery } from '../utils/text';
import { QuestionCard } from './QuestionCard';

interface StudyViewProps {
  questions: Question[];
  explanations: ExplanationsMap;
  progressMap: Record<number, QuestionProgress>;
  activeFilter: StudyFilterMode;
  activeChapter: ChapterId | 'all';
  selectedQuestionId: number;
  onChangeFilter: (filter: StudyFilterMode) => void;
  onChangeChapter: (chapter: ChapterId | 'all') => void;
  onSelectQuestionId: (id: number) => void;
  onAnswerQuestion: (questionId: number, optionId: number) => void;
  onToggleBookmark: (questionId: number) => void;
  onSetMemoryStatus: (questionId: number, status: 'mastered' | 'review') => void;
  onRateSRS: (questionId: number, rating: SRSRating) => void;
  onOpenChapterMnemonic: (chapter: ChapterId) => void;
}

const FILTER_OPTIONS: { id: StudyFilterMode; label: string }[] = [
  { id: 'all', label: 'Tất cả' },
  { id: 'critical', label: 'Điểm liệt' },
  { id: 'wrong', label: 'Câu sai' },
  { id: 'srs_due', label: 'Đến hạn SRS' },
  { id: 'review', label: 'Cần ôn lại' },
  { id: 'bookmarked', label: 'Đã lưu' },
  { id: 'unseen', label: 'Chưa biết' },
  { id: 'mastered', label: 'Đã nhớ' },
];

export function StudyView({
  questions,
  explanations,
  progressMap,
  activeFilter,
  activeChapter,
  selectedQuestionId,
  onChangeFilter,
  onChangeChapter,
  onSelectQuestionId,
  onAnswerQuestion,
  onToggleBookmark,
  onSetMemoryStatus,
  onRateSRS,
  onOpenChapterMnemonic,
}: StudyViewProps) {
  const [searchText, setSearchText] = useState('');
  const [showGrid, setShowGrid] = useState(true);
  const [selfTestHideAnswer, setSelfTestHideAnswer] = useState(false);
  const [sessionAnswers, setSessionAnswers] = useState<Record<number, number | null>>({});
  const [revealedIds, setRevealedIds] = useState<Record<number, boolean>>({});

  const normalizedQuery = normalizeSearchQuery(searchText);
  const numericLookup = useMemo(() => {
    const cleaned = searchText.trim().replace(/^#/, '');
    if (/^\d{1,3}$/.test(cleaned)) {
      const n = Number(cleaned);
      if (n >= 1 && n <= questions.length) return n;
    }
    return null;
  }, [searchText, questions.length]);

  const filteredQuestions = useMemo(() => {
    const nowMs = Date.now();
    return questions.filter((q) => {
      if (activeChapter !== 'all' && q.chapter !== activeChapter) return false;
      const p = progressMap[q.id];

      switch (activeFilter) {
        case 'critical':
          if (!q.critical) return false;
          break;
        case 'wrong':
          if (p?.lastCorrect !== false) return false;
          break;
        case 'bookmarked':
          if (!p?.bookmarked) return false;
          break;
        case 'unseen':
          if (p && (p.attempts > 0 || p.memoryStatus !== 'unseen')) return false;
          break;
        case 'review':
          if (p?.memoryStatus !== 'review') return false;
          break;
        case 'mastered':
          if (p?.memoryStatus !== 'mastered') return false;
          break;
        case 'srs_due':
          if (!isDueSRS(p, nowMs)) return false;
          break;
        case 'all':
        default:
          break;
      }

      if (!normalizedQuery) return true;
      if (numericLookup !== null && q.id === numericLookup) return true;

      const exp = explanations[String(q.id)];
      const haystack = normalizeSearchQuery(
        [
          String(q.id),
          q.prompt,
          ...q.options.map((o) => o.text),
          exp?.whyCorrect ?? '',
          exp?.principle ?? '',
        ].join(' ')
      );
      return haystack.includes(normalizedQuery);
    });
  }, [
    questions,
    activeChapter,
    activeFilter,
    progressMap,
    normalizedQuery,
    numericLookup,
    explanations,
  ]);

  const currentIndex = useMemo(() => {
    const idx = filteredQuestions.findIndex((q) => q.id === selectedQuestionId);
    return idx >= 0 ? idx : 0;
  }, [filteredQuestions, selectedQuestionId]);

  const currentQuestion = filteredQuestions[currentIndex] ?? null;

  useEffect(() => {
    if (currentQuestion && currentQuestion.id !== selectedQuestionId) {
      onSelectQuestionId(currentQuestion.id);
    }
  }, [currentQuestion, selectedQuestionId, onSelectQuestionId]);

  const handleSelectOption = (questionId: number, optionId: number) => {
    setSessionAnswers((prev) => ({ ...prev, [questionId]: optionId }));
    onAnswerQuestion(questionId, optionId);
    if (!selfTestHideAnswer) {
      setRevealedIds((prev) => ({ ...prev, [questionId]: true }));
    }
  };

  const handleResetQuestionSession = (questionId: number) => {
    setSessionAnswers((prev) => ({ ...prev, [questionId]: null }));
    setRevealedIds((prev) => ({ ...prev, [questionId]: false }));
  };

  // Keyboard shortcuts (ignore when typing in input/textarea)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }
      if (!currentQuestion) return;

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        if (currentIndex > 0) onSelectQuestionId(filteredQuestions[currentIndex - 1].id);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        if (currentIndex < filteredQuestions.length - 1) {
          onSelectQuestionId(filteredQuestions[currentIndex + 1].id);
        }
      } else if (['1', '2', '3', '4'].includes(e.key)) {
        const optId = Number(e.key);
        if (currentQuestion.options.some((o) => o.id === optId)) {
          handleSelectOption(currentQuestion.id, optId);
        }
      } else if (e.key.toLowerCase() === 's') {
        onToggleBookmark(currentQuestion.id);
      } else if (e.key.toLowerCase() === 'm') {
        onSetMemoryStatus(currentQuestion.id, 'mastered');
      } else if (e.key.toLowerCase() === 'r') {
        onSetMemoryStatus(currentQuestion.id, 'review');
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const currentSelected = currentQuestion
    ? sessionAnswers[currentQuestion.id] !== undefined
      ? sessionAnswers[currentQuestion.id]
      : progressMap[currentQuestion.id]?.lastSelectedOption ?? null
    : null;

  const isRevealed = currentQuestion
    ? !selfTestHideAnswer || Boolean(revealedIds[currentQuestion.id])
    : false;

  return (
    <div className="space-y-4">
      {/* Filter & Search Toolbar */}
      <section className="card-surface rounded-2xl p-4 space-y-3" aria-label="Bộ lọc và tìm kiếm câu hỏi">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Tìm số câu (vd: 362) hoặc từ khóa (vd: nồng độ cồn, vượt xe, tốc độ)..."
              aria-label="Tìm kiếm theo số câu hoặc từ khóa"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:bg-slate-950"
            />
            {searchText && (
              <button
                type="button"
                onClick={() => setSearchText('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:text-slate-600"
                aria-label="Xóa từ khóa tìm kiếm"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
              <input
                type="checkbox"
                checked={selfTestHideAnswer}
                onChange={(e) => setSelfTestHideAnswer(e.target.checked)}
                className="h-4 w-4 accent-teal-600"
              />
              Ẩn đáp án tới khi bấm kiểm tra
            </label>

            <button
              type="button"
              onClick={() => setShowGrid((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              aria-expanded={showGrid}
            >
              <Grid className="h-4 w-4 text-teal-600 dark:text-teal-400" />
              Bảng số ({filteredQuestions.length})
            </button>
          </div>
        </div>

        {/* Chapter pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 inline-flex items-center gap-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
            <Filter className="h-3.5 w-3.5" />
            Chương:
          </span>
          <button
            type="button"
            onClick={() => onChangeChapter('all')}
            className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
              activeChapter === 'all'
                ? 'bg-[#0F1F38] text-white dark:bg-teal-500 dark:text-slate-950'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            Tất cả (600)
          </button>
          {CHAPTER_META.map((ch) => (
            <button
              key={ch.id}
              type="button"
              onClick={() => onChangeChapter(ch.id)}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                activeChapter === ch.id
                  ? 'bg-[#0F1F38] text-white dark:bg-teal-500 dark:text-slate-950'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
              }`}
              title={ch.title}
            >
              {ch.short} · {ch.title.split('&')[0].trim()}
            </button>
          ))}
        </div>

        {/* Status pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          {FILTER_OPTIONS.map((f) => {
            const isCritical = f.id === 'critical';
            const active = activeFilter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => onChangeFilter(f.id)}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                  active
                    ? isCritical
                      ? 'bg-orange-600 text-white dark:bg-orange-500 dark:text-slate-950'
                      : 'bg-teal-600 text-white dark:bg-teal-500 dark:text-slate-950'
                    : isCritical
                      ? 'bg-orange-500/12 text-orange-700 hover:bg-orange-500/20 dark:text-orange-300'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {isCritical && <AlertTriangle className="h-3 w-3" />}
                {f.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Main workspace: Question card + optional side/top number navigator */}
      <div className={`grid gap-4 ${showGrid ? 'lg:grid-cols-[1fr_290px]' : ''}`}>
        <div className="space-y-4">
          {currentQuestion ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                <span className="font-mono-num text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Đang xem {currentIndex + 1} / {filteredQuestions.length} câu phù hợp
                </span>
                <div className="flex items-center gap-2">
                  {selfTestHideAnswer && currentSelected !== null && !isRevealed && (
                    <button
                      type="button"
                      onClick={() =>
                        setRevealedIds((prev) => ({ ...prev, [currentQuestion.id]: true }))
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-teal-500"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Kiểm tra & xem giải thích
                    </button>
                  )}
                  {currentSelected !== null && (
                    <button
                      type="button"
                      onClick={() => handleResetQuestionSession(currentQuestion.id)}
                      className="inline-flex items-center gap-1 rounded-xl bg-slate-200/80 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-300 dark:bg-slate-800 dark:text-slate-300"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Chọn lại
                    </button>
                  )}
                </div>
              </div>

              <QuestionCard
                question={currentQuestion}
                explanation={explanations[String(currentQuestion.id)]}
                progress={progressMap[currentQuestion.id]}
                mode="study"
                selectedOption={currentSelected}
                revealAnswer={isRevealed}
                onSelectOption={(optId) => handleSelectOption(currentQuestion.id, optId)}
                onToggleBookmark={() => onToggleBookmark(currentQuestion.id)}
                onToggleMemoryStatus={(st) => onSetMemoryStatus(currentQuestion.id, st)}
                onRateSRS={(rating) => onRateSRS(currentQuestion.id, rating)}
                onOpenChapterMnemonic={onOpenChapterMnemonic}
              />

              {/* Prev / Next Navigation + shortcut hint */}
              <div className="card-surface flex flex-wrap items-center justify-between gap-3 rounded-2xl p-3">
                <button
                  type="button"
                  disabled={currentIndex <= 0}
                  onClick={() =>
                    currentIndex > 0 && onSelectQuestionId(filteredQuestions[currentIndex - 1].id)
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-800 transition hover:bg-slate-200 disabled:opacity-40 dark:bg-slate-800 dark:text-slate-100"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Câu trước
                </button>

                <div className="hidden sm:flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <Keyboard className="h-3.5 w-3.5" />
                  <span>Phím tắt: 1–4 chọn · ←/→ chuyển câu · S lưu · M nhớ · R ôn lại</span>
                </div>

                <button
                  type="button"
                  disabled={currentIndex >= filteredQuestions.length - 1}
                  onClick={() =>
                    currentIndex < filteredQuestions.length - 1 &&
                    onSelectQuestionId(filteredQuestions[currentIndex + 1].id)
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F1F38] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#19335c] disabled:opacity-40 dark:bg-teal-500 dark:text-slate-950"
                >
                  Câu tiếp
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </>
          ) : (
            <div className="card-surface rounded-2xl p-10 text-center space-y-3">
              <p className="text-base font-bold text-slate-800 dark:text-slate-100">
                Không có câu hỏi nào khớp bộ lọc hiện tại
              </p>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Thử đổi bộ lọc trạng thái, chọn tất cả 6 chương hoặc xóa từ khóa tìm kiếm.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchText('');
                  onChangeChapter('all');
                  onChangeFilter('all');
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-sm font-bold text-white"
              >
                Hiển thị lại tất cả 600 câu
              </button>
            </div>
          )}
        </div>

        {/* Question number navigator grid */}
        {showGrid && filteredQuestions.length > 0 && (
          <aside
            className="card-surface h-fit max-h-[75vh] overflow-y-auto rounded-2xl p-3.5"
            aria-label="Danh sách số thứ tự câu hỏi"
          >
            <div className="mb-2.5 flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                Chọn nhanh câu
              </span>
              <span className="font-mono-num text-xs text-slate-500">
                {filteredQuestions.length} câu
              </span>
            </div>

            <div className="mb-3 flex flex-wrap gap-2 text-[10px] text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-xs bg-teal-500" /> Nhớ
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-xs bg-rose-500" /> Sai
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-xs border border-orange-500" /> Liệt
              </span>
            </div>

            <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-8 lg:grid-cols-5">
              {filteredQuestions.map((q) => {
                const p = progressMap[q.id];
                const isCurrent = currentQuestion?.id === q.id;
                let tileStyle =
                  'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300';

                if (p?.lastCorrect === false) {
                  tileStyle =
                    'bg-rose-500/15 text-rose-700 dark:bg-rose-500/25 dark:text-rose-300';
                } else if (p?.memoryStatus === 'mastered') {
                  tileStyle =
                    'bg-teal-500/15 text-teal-800 dark:bg-teal-500/25 dark:text-teal-300';
                } else if (p?.memoryStatus === 'review') {
                  tileStyle =
                    'bg-amber-500/15 text-amber-800 dark:bg-amber-500/25 dark:text-amber-300';
                }

                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => onSelectQuestionId(q.id)}
                    aria-label={`Câu ${q.id}${q.critical ? ' (điểm liệt)' : ''}`}
                    className={`font-mono-num relative rounded-lg py-1.5 text-xs font-bold transition ${tileStyle} ${
                      q.critical ? 'ring-1 ring-orange-500/50' : ''
                    } ${
                      isCurrent
                        ? 'ring-2 ring-[#0F1F38] ring-offset-1 dark:ring-white dark:ring-offset-slate-900'
                        : ''
                    }`}
                  >
                    {q.id}
                    {p?.bookmarked && (
                      <span
                        className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-teal-500"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
