export type ChapterId = 1 | 2 | 3 | 4 | 5 | 6;

export interface QuestionOption {
  id: number;
  text: string;
}

export interface Question {
  id: number;
  chapter: ChapterId;
  chapterTitle: string;
  prompt: string;
  options: QuestionOption[];
  correctOption: number;
  critical: boolean;
  figure: string | null;
  sourcePage: number;
}

export interface QuestionExplanation {
  whyCorrect: string;
  principle: string;
  distractorNote: string | null;
  verifyNote: string | null;
}

export type ExplanationsMap = Record<string, QuestionExplanation>;

export interface MnemonicTip {
  id: string;
  title: string;
  summary: string;
  rule: string;
  scope: string;
  exceptions: string;
  exampleIds: number[];
}

export interface ChapterMnemonicGroup {
  chapter: ChapterId;
  chapterTitle: string;
  rangeLabel: string;
  coreIdea: string;
  antiTrapNote: string;
  tips: MnemonicTip[];
}

export type MemoryStatus = 'unseen' | 'review' | 'mastered';

export interface SRSState {
  intervalDays: number;
  easeFactor: number;
  repetitions: number;
  dueAt: string; // ISO date string YYYY-MM-DD or timestamp
  lastReviewedAt: string;
}

export interface QuestionProgress {
  attempts: number;
  correctAttempts: number;
  lastSelectedOption: number | null;
  lastCorrect: boolean | null;
  lastAnsweredAt: string | null;
  memoryStatus: MemoryStatus;
  bookmarked: boolean;
  srs: SRSState | null;
}

export interface ExamAnswerRecord {
  questionId: number;
  selectedOption: number | null;
  correctOption: number;
  isCorrect: boolean;
  critical: boolean;
  flagged: boolean;
}

export interface ExamAttempt {
  id: string;
  startedAt: string;
  finishedAt: string;
  durationSeconds: number;
  timeRemainingSeconds: number;
  totalQuestions: number;
  score: number;
  passed: boolean;
  failedCritical: boolean;
  failReason: 'none' | 'critical_wrong' | 'below_threshold';
  questionIds: number[];
  answers: Record<number, number | null>;
  flaggedIds: number[];
  chapterBreakdown: Record<ChapterId, { correct: number; total: number }>;
}

export interface UserStore {
  version: number;
  theme: 'light' | 'dark';
  progress: Record<number, QuestionProgress>;
  examHistory: ExamAttempt[];
  studyStreakDays: number;
  lastStudyDate: string | null;
}

export type AppView =
  | 'dashboard'
  | 'study'
  | 'exam'
  | 'mnemonics'
  | 'stats'
  | 'sources';

export type StudyFilterMode =
  | 'all'
  | 'critical'
  | 'bookmarked'
  | 'wrong'
  | 'unseen'
  | 'review'
  | 'srs_due'
  | 'mastered';
