import { useState } from 'react';
import {
  AlertOctagon,
  ArrowUpRight,
  Compass,
  Lightbulb,
  ShieldCheck,
  X,
} from 'lucide-react';
import type {
  ChapterId,
  ChapterMnemonicGroup,
  ExplanationsMap,
  Question,
  QuestionProgress,
} from '../types';
import { MNEMONIC_REFERENCES } from '../data/regulatory';
import { QuestionCard } from './QuestionCard';

interface MnemonicsViewProps {
  groups: ChapterMnemonicGroup[];
  questionsById: Record<number, Question>;
  explanations: ExplanationsMap;
  progressMap: Record<number, QuestionProgress>;
  selectedChapter: ChapterId;
  onSelectChapter: (ch: ChapterId) => void;
  onJumpToQuestionInStudy: (questionId: number) => void;
  onAnswerQuestion: (questionId: number, optionId: number) => void;
  onToggleBookmark: (questionId: number) => void;
}

export function MnemonicsView({
  groups,
  questionsById,
  explanations,
  progressMap,
  selectedChapter,
  onSelectChapter,
  onJumpToQuestionInStudy,
  onAnswerQuestion,
  onToggleBookmark,
}: MnemonicsViewProps) {
  const [previewQuestionId, setPreviewQuestionId] = useState<number | null>(null);
  const [previewSelected, setPreviewSelected] = useState<number | null>(null);

  const activeGroup = groups.find((g) => g.chapter === selectedChapter) ?? groups[0];
  const previewQuestion = previewQuestionId ? questionsById[previewQuestionId] : null;
  const threeOptionTextQuestions = Object.values(questionsById).filter(
    (question) => question.chapter <= 4 && question.options.length === 3,
  );
  const longestAnswerStats = threeOptionTextQuestions.reduce(
    (stats, question) => {
      const normalizedLength = (text: string) => text.replace(/\s+/g, ' ').trim().length;
      const lengths = question.options.map((option) => normalizedLength(option.text));
      const maxLength = Math.max(...lengths);
      const correctIndex = question.options.findIndex(
        (option) => option.id === question.correctOption,
      );
      const correctLength = lengths[correctIndex];
      const numberOfLongestOptions = lengths.filter((length) => length === maxLength).length;

      if (correctLength === maxLength && numberOfLongestOptions === 1) {
        stats.uniqueLongestIds.push(question.id);
      } else if (correctLength === maxLength) {
        stats.tiedCorrectCount += 1;
      } else {
        stats.notLongestCount += 1;
      }
      return stats;
    },
    { uniqueLongestIds: [] as number[], tiedCorrectCount: 0, notLongestCount: 0 },
  );
  const longestIdsByChapter = groups
    .map((group) => ({
      chapter: group.chapter,
      ids: longestAnswerStats.uniqueLongestIds.filter(
        (id) => questionsById[id]?.chapter === group.chapter,
      ),
    }))
    .filter((group) => group.ids.length > 0);
  const bothAboveQuestions = Object.values(questionsById).filter((question) => {
    const hasCompoundWording = question.prompt.toLocaleLowerCase('vi').includes('những');
    const hasBothAboveOption = question.options.some((option) =>
      option.text.toLocaleLowerCase('vi').includes('cả hai ý trên'),
    );
    return question.chapter <= 4 && hasCompoundWording && hasBothAboveOption;
  });
  const bothAboveCorrectCount = bothAboveQuestions.filter((question) =>
    question.options
      .find((option) => option.id === question.correctOption)
      ?.text.toLocaleLowerCase('vi')
      .includes('cả hai ý trên'),
  ).length;
  const bothAboveExceptionIds = bothAboveQuestions
    .filter(
      (question) =>
        !question.options
          .find((option) => option.id === question.correctOption)
          ?.text.toLocaleLowerCase('vi')
          .includes('cả hai ý trên'),
    )
    .map((question) => question.id);

  return (
    <div className="space-y-6">
      {/* Intro banner */}
      <section className="card-surface rounded-3xl p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-600/12 px-3 py-1 text-xs font-bold text-teal-700 dark:bg-teal-500/20 dark:text-teal-300">
              <Lightbulb className="h-3.5 w-3.5" />
              Phương pháp 1 · Mẹo nhớ tự biên soạn theo 6 chương
            </span>
            <h1 className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-slate-100">
              Quy tắc rút gọn có phạm vi & ngoại lệ
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              Mỗi mẹo đều chỉ rõ phạm vi áp dụng và câu ngoại lệ. Những mẹo đoán đáp án chỉ dùng trong đúng mẫu câu đã kiểm chứng; không áp dụng máy móc cho câu khác.
            </p>
          </div>
        </div>

        {/* Chapter selector tabs */}
        <div className="mt-5 flex flex-wrap gap-2" role="tablist" aria-label="Chọn chương mẹo nhớ">
          {groups.map((g) => {
            const active = g.chapter === activeGroup.chapter;
            return (
              <button
                key={g.chapter}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onSelectChapter(g.chapter)}
                className={`rounded-xl px-3.5 py-2 text-xs sm:text-sm font-bold transition ${
                  active
                    ? 'bg-[#0F1F38] text-white shadow-xs dark:bg-teal-500 dark:text-slate-950'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                Chương {g.chapter}: {g.chapterTitle.split('&')[0].trim()}
              </button>
            );
          })}
        </div>
      </section>

      {/* Public-source tips with explicit scope and dataset checks */}
      <section className="space-y-4">
        <div className="card-surface rounded-2xl p-5 sm:p-6">
          <div className="flex items-center gap-2 text-teal-700 dark:text-teal-300">
            <Lightbulb className="h-5 w-5" />
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-slate-100">
              Mẹo từ sách và nguồn công khai · đã ghi rõ phạm vi
            </h2>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            Các quy tắc dưới đây được diễn giải lại bằng lời riêng, đối chiếu với ngân hàng 600 câu đang có trong ứng dụng. Chúng giúp ôn nhanh nhưng không thay cho việc hiểu luật và đọc đủ đề.
          </p>
        </div>

        <article className="card-surface rounded-2xl border border-orange-500/40 p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className="rounded-full bg-orange-500/15 px-2.5 py-1 text-xs font-bold text-orange-800 dark:text-orange-300">
                CẢNH BÁO · KHÔNG DÙNG LÀM QUY TẮC CHUNG
              </span>
              <h3 className="mt-3 text-lg font-extrabold">“Chọn đáp án dài nhất” chỉ trùng ở một phần câu</h3>
            </div>
            <span className="rounded-xl bg-slate-100 px-3 py-2 text-sm font-bold dark:bg-slate-800">
              {longestAnswerStats.uniqueLongestIds.length}/{threeOptionTextQuestions.length} câu
            </span>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
            Tính trực tiếp trên câu chữ của bộ đề trong app, chương 1–4 có {threeOptionTextQuestions.length} câu gồm đúng 3 phương án. Ở {longestAnswerStats.uniqueLongestIds.length} câu, đáp án đúng là lựa chọn dài nhất duy nhất; {longestAnswerStats.tiedCorrectCount} câu đồng hạng dài nhất và {longestAnswerStats.notLongestCount} câu có đáp án đúng ngắn hơn một lựa chọn khác. Vì vậy độ dài không đủ để suy ra đáp án.
          </p>
          <details className="mt-4 rounded-xl bg-slate-50 p-3.5 dark:bg-slate-900/60">
            <summary className="cursor-pointer text-sm font-bold text-teal-800 dark:text-teal-300">
              Xem {longestAnswerStats.uniqueLongestIds.length} câu mà đáp án đúng dài nhất duy nhất
            </summary>
            <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">
              Đây là kết quả so độ dài trên ngân hàng hiện có, không phải danh sách câu được phép đoán. Bấm số câu để đọc đề và lời giải.
            </p>
            <div className="mt-3 space-y-3">
              {longestIdsByChapter.map(({ chapter, ids }) => (
                <div key={chapter}>
                  <div className="mb-1.5 text-xs font-bold text-slate-600 dark:text-slate-300">
                    Chương {chapter}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {ids.map((id) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => {
                          setPreviewQuestionId(id);
                          setPreviewSelected(null);
                        }}
                        className="font-mono-num rounded-md bg-white px-2 py-1 text-xs font-bold text-teal-800 ring-1 ring-slate-200 hover:bg-teal-600 hover:text-white dark:bg-slate-800 dark:text-teal-300 dark:ring-slate-700"
                        aria-label={`Mở câu ${id}`}
                      >
                        {id}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </details>
          <a
            href="https://hoclaixeonline.com/meo-thi"
            target="_blank"
            rel="noreferrer"
            className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline dark:text-teal-400"
          >
            Đọc nguồn phân tích đáp án dài nhất trên bộ 600 câu
            <ArrowUpRight className="h-3 w-3" />
          </a>
        </article>

        <div className="grid gap-4 lg:grid-cols-2">
          <article className="card-surface rounded-2xl p-5">
            <div className="font-mono-num text-xs font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400">
              Mẹo theo từ khóa · {bothAboveCorrectCount}/{bothAboveQuestions.length} câu trong ngân hàng app
            </div>
            <h3 className="mt-1 text-base font-extrabold">“Cả hai ý trên” khi đề hỏi “gồm những…”</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
              Chỉ xét câu chương 1–4 có từ “những” trong câu hỏi và có phương án “Cả hai ý trên”. Trong nhóm này, {bothAboveCorrectCount} câu khớp; ngoại lệ cần học là {bothAboveExceptionIds.map((id) => `câu ${id}`).join(', ')}. Không áp dụng cho câu chỉ hỏi một định nghĩa hay hành vi.
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {bothAboveQuestions.map((question) => (
                <button
                  key={question.id}
                  type="button"
                  onClick={() => {
                    setPreviewQuestionId(question.id);
                    setPreviewSelected(null);
                  }}
                  className={`font-mono-num rounded-md px-2 py-1 text-xs font-bold ring-1 ${
                    bothAboveExceptionIds.includes(question.id)
                      ? 'bg-amber-100 text-amber-900 ring-amber-300 dark:bg-amber-500/15 dark:text-amber-200 dark:ring-amber-500/40'
                      : 'bg-slate-100 text-slate-700 ring-slate-200 hover:bg-teal-600 hover:text-white dark:bg-slate-800 dark:text-teal-300 dark:ring-slate-700'
                  }`}
                  aria-label={`Mở câu ${question.id}${bothAboveExceptionIds.includes(question.id) ? ', ngoại lệ' : ''}`}
                >
                  {question.id}{bothAboveExceptionIds.includes(question.id) ? ' · ngoại lệ' : ''}
                </button>
              ))}
            </div>
            <a
              href="https://taplaixe.vn/meo-thi-ly-thuyet-lai-xe"
              target="_blank"
              rel="noreferrer"
              className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline dark:text-teal-400"
            >
              Nguồn mẹo và câu ngoại lệ
              <ArrowUpRight className="h-3 w-3" />
            </a>
          </article>

          <article className="card-surface rounded-2xl p-5">
            <div className="font-mono-num text-xs font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400">
              Mẹo có ngoại lệ · theo thống kê của nguồn
            </div>
            <h3 className="mt-1 text-base font-extrabold">Bốn phương án: nhìn kỹ phương án cuối</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
              Tập Lái Xe ghi nhận trong mẫu câu chương 1–4 có 4 phương án và phương án cuối là “Cả ba ý trên” hoặc “Ý 1 và ý 2”, mẹo chọn phương án cuối đúng 32/37 câu. Học riêng 5 ngoại lệ: câu 5, 123, 170, 204, 229. Đây là mẫu hẹp của bộ 600 câu; không suy rộng sang đề mới.
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {[5, 123, 170, 204, 229].map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setPreviewQuestionId(id);
                    setPreviewSelected(null);
                  }}
                  className="font-mono-num rounded-md bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-900 ring-1 ring-amber-300 hover:bg-amber-200 dark:bg-amber-500/15 dark:text-amber-200 dark:ring-amber-500/40"
                >
                  Câu {id} · ngoại lệ
                </button>
              ))}
            </div>
            <a
              href="https://taplaixe.vn/meo-thi-ly-thuyet-lai-xe"
              target="_blank"
              rel="noreferrer"
              className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline dark:text-teal-400"
            >
              Xem thống kê và phạm vi của mẹo
              <ArrowUpRight className="h-3 w-3" />
            </a>
          </article>
        </div>
      </section>

      {/* Active Chapter Header + Anti-trap Callout */}
      <section className="grid gap-4 lg:grid-cols-2">
        <div className="card-surface rounded-2xl p-5">
          <div className="font-mono-num text-xs font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400">
            Chương {activeGroup.chapter} · {activeGroup.rangeLabel}
          </div>
          <h2 className="mt-1 text-lg font-extrabold">{activeGroup.chapterTitle}</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
            {activeGroup.coreIdea}
          </p>
        </div>

        <div className="rounded-2xl border border-orange-500/40 bg-orange-500/10 p-5">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-orange-700 dark:text-orange-300">
            <AlertOctagon className="h-4 w-4" />
            Tránh bẫy đoán mò ở Chương {activeGroup.chapter}
          </div>
          <p className="mt-2 text-sm leading-relaxed text-orange-950 dark:text-orange-100">
            {activeGroup.antiTrapNote}
          </p>
        </div>
      </section>

      {/* Tips List */}
      <section className="space-y-4">
        {activeGroup.tips.map((tip, idx) => (
          <article key={tip.id} className="card-surface rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <span className="font-mono-num text-xs font-bold text-teal-700 dark:text-teal-400">
                  Mẹo #{activeGroup.chapter}.{idx + 1}
                </span>
                <h3 className="mt-0.5 text-lg font-extrabold text-slate-900 dark:text-slate-100">
                  {tip.title}
                </h3>
                <p className="mt-1 text-sm font-medium text-slate-600 dark:text-slate-300">
                  {tip.summary}
                </p>
              </div>
            </div>

            <div className="rounded-xl bg-slate-50 p-4 text-sm leading-relaxed text-slate-800 ring-1 ring-slate-200/80 dark:bg-slate-900/60 dark:text-slate-100 dark:ring-slate-700">
              {tip.rule}
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              <div className="rounded-xl border border-teal-500/30 bg-teal-500/8 p-3.5 text-sm">
                <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-teal-800 dark:text-teal-300">
                  <Compass className="h-3.5 w-3.5" />
                  Phạm vi áp dụng
                </div>
                <p className="mt-1.5 text-slate-700 dark:text-slate-200">{tip.scope}</p>
              </div>

              <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-3.5 text-sm">
                <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Ngoại lệ & điểm dễ nhầm
                </div>
                <p className="mt-1.5 text-slate-800 dark:text-slate-100">{tip.exceptions}</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Kiểm chứng bằng câu thực tế:
              </span>
              {tip.exampleIds.map((qId) => (
                <button
                  key={qId}
                  type="button"
                  onClick={() => {
                    setPreviewQuestionId(qId);
                    setPreviewSelected(null);
                  }}
                  className="font-mono-num inline-flex items-center gap-1 rounded-lg bg-[#0F1F38]/10 px-2.5 py-1 text-xs font-bold text-[#0F1F38] transition hover:bg-teal-600 hover:text-white dark:bg-slate-800 dark:text-teal-300 dark:hover:bg-teal-500 dark:hover:text-slate-950"
                >
                  Câu {qId}
                </button>
              ))}
            </div>
          </article>
        ))}
      </section>

      {/* Reference note */}
      <section className="card-surface rounded-2xl p-5 text-xs text-slate-600 dark:text-slate-400 space-y-2">
        <p className="font-bold text-slate-800 dark:text-slate-200">
          Ghi chú đối chiếu phương pháp học:
        </p>
        <p>
          Các mẹo trên được biên soạn độc lập dựa trên nội dung Bộ 600 câu 2025 và quy chuẩn hiện hành, không chép nguyên văn từ các trang tổng hợp bên ngoài. Các bài viết tham khảo thêm về hạn chế của mẹo đoán chữ:
        </p>
        <ul className="space-y-1">
          {MNEMONIC_REFERENCES.map((ref) => (
            <li key={ref.url}>
              <a
                href={ref.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-teal-700 hover:underline dark:text-teal-400"
              >
                {ref.label}
                <ArrowUpRight className="h-3 w-3" />
              </a>
            </li>
          ))}
        </ul>
      </section>

      {/* Quick Inline Question Preview Modal */}
      {previewQuestion && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Xem nhanh câu ${previewQuestion.id}`}
          onClick={() => setPreviewQuestionId(null)}
        >
          <div
            className="w-full max-w-3xl space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between rounded-2xl bg-[#0F1F38] px-4 py-3 text-white">
              <span className="text-sm font-bold">
                Thực hành câu ví dụ #{previewQuestion.id}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const id = previewQuestion.id;
                    setPreviewQuestionId(null);
                    onJumpToQuestionInStudy(id);
                  }}
                  className="rounded-lg bg-teal-500 px-3 py-1 text-xs font-bold text-slate-950 hover:bg-teal-400"
                >
                  Mở trong phần Luyện câu →
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewQuestionId(null)}
                  className="rounded-lg bg-white/15 p-1 text-white hover:bg-white/25"
                  aria-label="Đóng xem nhanh"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <QuestionCard
              question={previewQuestion}
              explanation={explanations[String(previewQuestion.id)]}
              progress={progressMap[previewQuestion.id]}
              mode="study"
              selectedOption={previewSelected}
              revealAnswer={previewSelected !== null}
              onSelectOption={(optId) => {
                setPreviewSelected(optId);
                onAnswerQuestion(previewQuestion.id, optId);
              }}
              onToggleBookmark={() => onToggleBookmark(previewQuestion.id)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
