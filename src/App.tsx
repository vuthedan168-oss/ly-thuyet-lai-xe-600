import { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  ClipboardCheck,
  LayoutDashboard,
  Lightbulb,
  Menu,
  Moon,
  Scale,
  Sun,
  WifiOff,
  X,
} from 'lucide-react';
import questionsData from './data/questions.json';
import explanationsData from './data/explanations.json';
import mnemonicsData from './data/mnemonics.json';
import type {
  AppView,
  ChapterId,
  ChapterMnemonicGroup,
  ExamAttempt,
  ExplanationsMap,
  Question,
  QuestionProgress,
  StudyFilterMode,
  UserStore,
} from './types';
import { computeNextSRS, createEmptyProgress, type SRSRating } from './utils/srs';
import { withBase } from './utils/pwa';
import {
  applyTheme,
  createDefaultStore,
  loadUserStore,
  saveUserStore,
  updateStudyStreak,
} from './utils/storage';
import { DashboardView } from './components/DashboardView';
import { StudyView } from './components/StudyView';
import { ExamView } from './components/ExamView';
import { MnemonicsView } from './components/MnemonicsView';
import { StatsBackupView } from './components/StatsBackupView';
import { SourcesView } from './components/SourcesView';

const ALL_QUESTIONS = questionsData as Question[];
const ALL_EXPLANATIONS = explanationsData as ExplanationsMap;
const ALL_MNEMONICS = mnemonicsData as ChapterMnemonicGroup[];

const QUESTIONS_BY_ID: Record<number, Question> = Object.fromEntries(
  ALL_QUESTIONS.map((q) => [q.id, q])
);

const NAV_ITEMS: { id: AppView; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Tổng quan', icon: LayoutDashboard },
  { id: 'study', label: 'Luyện 600 câu', icon: BookOpen },
  { id: 'exam', label: 'Thi thử hạng B', icon: ClipboardCheck },
  { id: 'mnemonics', label: 'Mẹo 6 chương', icon: Lightbulb },
  { id: 'stats', label: 'Thống kê & Sao lưu', icon: BarChart3 },
  { id: 'sources', label: 'Nguồn & Cập nhật', icon: Scale },
];

export function App() {
  const [store, setStore] = useState<UserStore>(() => loadUserStore());
  const [view, setView] = useState<AppView>('dashboard');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  // Study state
  const [studyFilter, setStudyFilter] = useState<StudyFilterMode>('all');
  const [studyChapter, setStudyChapter] = useState<ChapterId | 'all'>('all');
  const [selectedQuestionId, setSelectedQuestionId] = useState<number>(1);
  const [mnemonicChapter, setMnemonicChapter] = useState<ChapterId>(1);

  useEffect(() => {
    applyTheme(store.theme);
  }, [store.theme]);

  useEffect(() => {
    saveUserStore(store);
  }, [store]);

  useEffect(() => {
    const goOnline = () => setIsOnline(true);
    const goOffline = () => setIsOnline(false);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  const toggleTheme = () => {
    setStore((prev) => ({
      ...prev,
      theme: prev.theme === 'dark' ? 'light' : 'dark',
    }));
  };

  const navigateTo = (nextView: AppView) => {
    setView(nextView);
    setMobileNavOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenStudyFilter = (filter: StudyFilterMode, chapter: ChapterId | 'all' = 'all') => {
    setStudyFilter(filter);
    setStudyChapter(chapter);
    navigateTo('study');
  };

  const handleJumpToQuestionInStudy = (questionId: number) => {
    setStudyFilter('all');
    setStudyChapter('all');
    setSelectedQuestionId(questionId);
    navigateTo('study');
  };

  const handleAnswerQuestion = (questionId: number, optionId: number) => {
    const q = QUESTIONS_BY_ID[questionId];
    if (!q) return;
    const isCorrect = optionId === q.correctOption;
    const nowIso = new Date().toISOString();

    setStore((prev) => {
      const existing = prev.progress[questionId] ?? createEmptyProgress();
      const srsResult =
        existing.srs === null
          ? computeNextSRS(null, isCorrect ? 'good' : 'again')
          : isCorrect
            ? { srs: existing.srs, memoryStatus: existing.memoryStatus === 'unseen' ? ('review' as const) : existing.memoryStatus }
            : computeNextSRS(existing.srs, 'again');

      const nextProgress: QuestionProgress = {
        ...existing,
        attempts: existing.attempts + 1,
        correctAttempts: existing.correctAttempts + (isCorrect ? 1 : 0),
        lastSelectedOption: optionId,
        lastCorrect: isCorrect,
        lastAnsweredAt: nowIso,
        memoryStatus: isCorrect
          ? existing.memoryStatus === 'mastered'
            ? 'mastered'
            : srsResult.memoryStatus
          : 'review',
        srs: srsResult.srs,
      };

      const streak = updateStudyStreak(prev);
      return {
        ...prev,
        ...streak,
        progress: {
          ...prev.progress,
          [questionId]: nextProgress,
        },
      };
    });
  };

  const handleToggleBookmark = (questionId: number) => {
    setStore((prev) => {
      const existing = prev.progress[questionId] ?? createEmptyProgress();
      return {
        ...prev,
        progress: {
          ...prev.progress,
          [questionId]: {
            ...existing,
            bookmarked: !existing.bookmarked,
          },
        },
      };
    });
  };

  const handleSetMemoryStatus = (questionId: number, status: 'mastered' | 'review') => {
    setStore((prev) => {
      const existing = prev.progress[questionId] ?? createEmptyProgress();
      const toggled = existing.memoryStatus === status ? 'unseen' : status;
      const nextSrs =
        toggled === 'mastered'
          ? computeNextSRS(existing.srs, 'easy').srs
          : toggled === 'review'
            ? computeNextSRS(existing.srs, 'again').srs
            : existing.srs;

      const streak = updateStudyStreak(prev);
      return {
        ...prev,
        ...streak,
        progress: {
          ...prev.progress,
          [questionId]: {
            ...existing,
            memoryStatus: toggled,
            srs: nextSrs,
          },
        },
      };
    });
  };

  const handleRateSRS = (questionId: number, rating: SRSRating) => {
    setStore((prev) => {
      const existing = prev.progress[questionId] ?? createEmptyProgress();
      const { srs, memoryStatus } = computeNextSRS(existing.srs, rating);
      const streak = updateStudyStreak(prev);
      return {
        ...prev,
        ...streak,
        progress: {
          ...prev.progress,
          [questionId]: {
            ...existing,
            srs,
            memoryStatus,
          },
        },
      };
    });
  };

  const handleFinishExam = (attempt: ExamAttempt, examQuestions: Question[]) => {
    const nowIso = new Date().toISOString();
    setStore((prev) => {
      const nextProgressMap = { ...prev.progress };
      for (const q of examQuestions) {
        const selected = attempt.answers[q.id] ?? null;
        if (selected === null) continue;
        const isCorrect = selected === q.correctOption;
        const existing = nextProgressMap[q.id] ?? createEmptyProgress();
        const nextSrs = isCorrect
          ? existing.srs ?? computeNextSRS(null, 'good').srs
          : computeNextSRS(existing.srs, 'again').srs;

        nextProgressMap[q.id] = {
          ...existing,
          attempts: existing.attempts + 1,
          correctAttempts: existing.correctAttempts + (isCorrect ? 1 : 0),
          lastSelectedOption: selected,
          lastCorrect: isCorrect,
          lastAnsweredAt: nowIso,
          memoryStatus: isCorrect
            ? existing.memoryStatus === 'unseen'
              ? 'review'
              : existing.memoryStatus
            : 'review',
          srs: nextSrs,
        };
      }

      const streak = updateStudyStreak(prev);
      return {
        ...prev,
        ...streak,
        progress: nextProgressMap,
        examHistory: [attempt, ...prev.examHistory].slice(0, 100),
      };
    });
  };

  const handleMarkWrongForReview = (questionIds: number[]) => {
    setStore((prev) => {
      const nextProgress = { ...prev.progress };
      for (const id of questionIds) {
        const existing = nextProgress[id] ?? createEmptyProgress();
        nextProgress[id] = {
          ...existing,
          memoryStatus: 'review',
          bookmarked: true,
          srs: computeNextSRS(existing.srs, 'again').srs,
        };
      }
      return {
        ...prev,
        progress: nextProgress,
      };
    });
  };

  const handleImportStore = (imported: UserStore, mode: 'replace' | 'merge') => {
    if (mode === 'replace') {
      setStore((prev) => ({
        ...imported,
        theme: prev.theme,
      }));
      return;
    }

    setStore((prev) => {
      const mergedProgress: Record<number, QuestionProgress> = { ...prev.progress };
      for (const [k, incoming] of Object.entries(imported.progress)) {
        const id = Number(k);
        const current = mergedProgress[id];
        if (!current) {
          mergedProgress[id] = incoming;
          continue;
        }
        const incomingNewer =
          (incoming.lastAnsweredAt ?? '') > (current.lastAnsweredAt ?? '');
        mergedProgress[id] = {
          attempts: Math.max(current.attempts, incoming.attempts),
          correctAttempts: Math.max(current.correctAttempts, incoming.correctAttempts),
          lastSelectedOption: incomingNewer
            ? incoming.lastSelectedOption
            : current.lastSelectedOption,
          lastCorrect: incomingNewer ? incoming.lastCorrect : current.lastCorrect,
          lastAnsweredAt: incomingNewer ? incoming.lastAnsweredAt : current.lastAnsweredAt,
          memoryStatus:
            current.memoryStatus === 'mastered' || incoming.memoryStatus === 'mastered'
              ? 'mastered'
              : current.memoryStatus === 'review' || incoming.memoryStatus === 'review'
                ? 'review'
                : 'unseen',
          bookmarked: current.bookmarked || incoming.bookmarked,
          srs: incomingNewer ? incoming.srs ?? current.srs : current.srs ?? incoming.srs,
        };
      }

      const historyById = new Map<string, ExamAttempt>();
      for (const item of [...prev.examHistory, ...imported.examHistory]) {
        historyById.set(item.id, item);
      }
      const mergedHistory = Array.from(historyById.values())
        .sort((a, b) => (b.finishedAt > a.finishedAt ? 1 : -1))
        .slice(0, 100);

      return {
        ...prev,
        progress: mergedProgress,
        examHistory: mergedHistory,
        studyStreakDays: Math.max(prev.studyStreakDays, imported.studyStreakDays),
        lastStudyDate:
          (prev.lastStudyDate ?? '') >= (imported.lastStudyDate ?? '')
            ? prev.lastStudyDate
            : imported.lastStudyDate,
      };
    });
  };

  const handleResetAll = () => {
    const fresh = createDefaultStore();
    setStore((prev) => ({
      ...fresh,
      theme: prev.theme,
    }));
  };

  const wrongCount = useMemo(
    () => ALL_QUESTIONS.filter((q) => store.progress[q.id]?.lastCorrect === false).length,
    [store.progress]
  );

  return (
    <div className="min-h-screen flex flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-teal-600 focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-white"
      >
        Bỏ qua tới nội dung chính
      </a>

      {/* Top Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md dark:border-slate-800 dark:bg-[#08101D]/90">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          <button
            type="button"
            onClick={() => navigateTo('dashboard')}
            className="flex items-center gap-2.5 text-left"
          >
            <img src={withBase('icon.svg')} alt="" className="h-9 w-9 rounded-xl shadow-xs" />
            <div>
              <div className="text-sm font-extrabold tracking-tight text-[#0F1F38] dark:text-white">
                Lái Xe 600
              </div>
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Ôn CSGT 2025 · Thi hạng B
              </div>
            </div>
          </button>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1" aria-label="Điều hướng chính">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = view === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTo(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition ${
                    active
                      ? 'bg-[#0F1F38] text-white dark:bg-teal-500 dark:text-slate-950'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                  {item.id === 'study' && wrongCount > 0 && (
                    <span className="font-mono-num rounded-full bg-rose-500 px-1.5 py-0.2 text-[10px] text-white">
                      {wrongCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right Utilities */}
          <div className="flex items-center gap-2">
            {!isOnline && (
              <span className="inline-flex items-center gap-1 rounded-lg bg-amber-500/15 px-2.5 py-1 text-xs font-bold text-amber-700 dark:text-amber-300">
                <WifiOff className="h-3.5 w-3.5" />
                Offline
              </span>
            )}

            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              aria-label={store.theme === 'dark' ? 'Chuyển giao diện sáng' : 'Chuyển giao diện tối'}
              title={store.theme === 'dark' ? 'Giao diện sáng' : 'Giao diện tối'}
            >
              {store.theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => setMobileNavOpen((p) => !p)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 lg:hidden dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              aria-label="Mở menu điều hướng"
              aria-expanded={mobileNavOpen}
            >
              {mobileNavOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileNavOpen && (
          <nav
            className="border-t border-slate-200 bg-white px-4 py-3 lg:hidden dark:border-slate-800 dark:bg-[#08101D]"
            aria-label="Menu di động"
          >
            <div className="grid grid-cols-2 gap-2">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = view === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigateTo(item.id)}
                    className={`flex items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-bold transition ${
                      active
                        ? 'bg-[#0F1F38] text-white dark:bg-teal-500 dark:text-slate-950'
                        : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </nav>
        )}
      </header>

      {/* Main Content */}
      <main id="main-content" className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
        {view === 'dashboard' && (
          <DashboardView
            questions={ALL_QUESTIONS}
            store={store}
            onNavigate={navigateTo}
            onOpenStudyFilter={handleOpenStudyFilter}
          />
        )}

        {view === 'study' && (
          <StudyView
            questions={ALL_QUESTIONS}
            explanations={ALL_EXPLANATIONS}
            progressMap={store.progress}
            activeFilter={studyFilter}
            activeChapter={studyChapter}
            selectedQuestionId={selectedQuestionId}
            onChangeFilter={setStudyFilter}
            onChangeChapter={setStudyChapter}
            onSelectQuestionId={setSelectedQuestionId}
            onAnswerQuestion={handleAnswerQuestion}
            onToggleBookmark={handleToggleBookmark}
            onSetMemoryStatus={handleSetMemoryStatus}
            onRateSRS={handleRateSRS}
            onOpenChapterMnemonic={(ch) => {
              setMnemonicChapter(ch);
              navigateTo('mnemonics');
            }}
          />
        )}

        {view === 'exam' && (
          <ExamView
            questions={ALL_QUESTIONS}
            explanations={ALL_EXPLANATIONS}
            progressMap={store.progress}
            examHistory={store.examHistory}
            onFinishExam={handleFinishExam}
            onMarkWrongForReview={handleMarkWrongForReview}
            onToggleBookmark={handleToggleBookmark}
            onSetMemoryStatus={handleSetMemoryStatus}
          />
        )}

        {view === 'mnemonics' && (
          <MnemonicsView
            groups={ALL_MNEMONICS}
            questionsById={QUESTIONS_BY_ID}
            explanations={ALL_EXPLANATIONS}
            progressMap={store.progress}
            selectedChapter={mnemonicChapter}
            onSelectChapter={setMnemonicChapter}
            onJumpToQuestionInStudy={handleJumpToQuestionInStudy}
            onAnswerQuestion={handleAnswerQuestion}
            onToggleBookmark={handleToggleBookmark}
          />
        )}

        {view === 'stats' && (
          <StatsBackupView
            questions={ALL_QUESTIONS}
            store={store}
            isOnline={isOnline}
            onImportStore={handleImportStore}
            onResetAll={handleResetAll}
          />
        )}

        {view === 'sources' && <SourcesView />}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200/80 bg-white/70 py-4 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-[#08101D]/70 dark:text-slate-400">
        <div className="mx-auto max-w-7xl px-4 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <span>
            Lái Xe 600 · Công cụ học tập cá nhân độc lập, không được Cục CSGT hay Bộ Công an bảo trợ.
          </span>
          <button
            type="button"
            onClick={() => navigateTo('sources')}
            className="font-semibold text-teal-700 hover:underline dark:text-teal-400"
          >
            Xem nguồn bộ câu 2025 & mốc 01/03/2027 (TT108/2026)
          </button>
        </div>
      </footer>
    </div>
  );
}
