import { useMemo, useState } from 'react';
import {
  AlertOctagon,
  ArrowUpRight,
  BookOpen,
  Compass,
  Eye,
  Lightbulb,
  Scale,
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

interface PhraseStats {
  total: number;
  matchedIds: number[];
  exceptionIds: number[];
}

function analyzeSingleOptionPhrase(questions: Question[], phrase: string): PhraseStats {
  const needle = phrase.toLocaleLowerCase('vi');
  const matchedIds: number[] = [];
  const exceptionIds: number[] = [];

  for (const q of questions) {
    const hits = q.options.filter((opt) =>
      opt.text.toLocaleLowerCase('vi').includes(needle)
    );
    if (hits.length !== 1) continue;
    if (hits[0].id === q.correctOption) {
      matchedIds.push(q.id);
    } else {
      exceptionIds.push(q.id);
    }
  }

  return {
    total: matchedIds.length + exceptionIds.length,
    matchedIds: matchedIds.sort((a, b) => a - b),
    exceptionIds: exceptionIds.sort((a, b) => a - b),
  };
}

const SAFE_DISTANCE_ROWS = [
  { speed: '60 km/h', distance: '35 m', oldRule: '60 − 30 = 30 m (sai)', questionId: 161 },
  { speed: 'Trên 60 đến 80 km/h', distance: '55 m', oldRule: '80 − 30 = 50 m (lệch)', questionId: 160 },
  { speed: 'Trên 80 đến 100 km/h', distance: '70 m', oldRule: '100 − 30 = 70 m', questionId: 158 },
  { speed: 'Trên 100 đến 120 km/h', distance: '100 m', oldRule: '120 − 30 = 90 m (sai)', questionId: 159 },
];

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
  const [previewForceReveal, setPreviewForceReveal] = useState(false);

  const openQuestionModal = (id: number, revealSolutionImmediately = false) => {
    setPreviewQuestionId(id);
    setPreviewSelected(null);
    setPreviewForceReveal(revealSolutionImmediately);
  };

  const allQuestions = useMemo(
    () => Object.values(questionsById).sort((a, b) => a.id - b.id),
    [questionsById]
  );

  const activeGroup = groups.find((g) => g.chapter === selectedChapter) ?? groups[0];
  const previewQuestion = previewQuestionId ? questionsById[previewQuestionId] : null;

  const threeOptionTextQuestions = useMemo(
    () => allQuestions.filter((question) => question.chapter <= 4 && question.options.length === 3),
    [allQuestions]
  );

  const longestAnswerStats = useMemo(
    () =>
      threeOptionTextQuestions.reduce(
        (stats, question) => {
          const normalizedLength = (text: string) => text.replace(/\s+/g, ' ').trim().length;
          const lengths = question.options.map((option) => normalizedLength(option.text));
          const maxLength = Math.max(...lengths);
          const correctIndex = question.options.findIndex(
            (option) => option.id === question.correctOption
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
        { uniqueLongestIds: [] as number[], tiedCorrectCount: 0, notLongestCount: 0 }
      ),
    [threeOptionTextQuestions]
  );

  const longestIdsByChapter = useMemo(
    () =>
      groups
        .map((group) => ({
          chapter: group.chapter,
          ids: longestAnswerStats.uniqueLongestIds.filter(
            (id) => questionsById[id]?.chapter === group.chapter
          ),
        }))
        .filter((group) => group.ids.length > 0),
    [groups, longestAnswerStats.uniqueLongestIds, questionsById]
  );

  const bothAboveQuestions = useMemo(
    () =>
      allQuestions.filter((question) => {
        const hasCompoundWording = question.prompt.toLocaleLowerCase('vi').includes('những');
        const hasBothAboveOption = question.options.some((option) =>
          option.text.toLocaleLowerCase('vi').includes('cả hai ý trên')
        );
        return question.chapter <= 4 && hasCompoundWording && hasBothAboveOption;
      }),
    [allQuestions]
  );

  const bothAboveCorrectCount = useMemo(
    () =>
      bothAboveQuestions.filter((question) =>
        question.options
          .find((option) => option.id === question.correctOption)
          ?.text.toLocaleLowerCase('vi')
          .includes('cả hai ý trên')
      ).length,
    [bothAboveQuestions]
  );

  const bothAboveExceptionIds = useMemo(
    () =>
      bothAboveQuestions
        .filter(
          (question) =>
            !question.options
              .find((option) => option.id === question.correctOption)
              ?.text.toLocaleLowerCase('vi')
              .includes('cả hai ý trên')
        )
        .map((question) => question.id),
    [bothAboveQuestions]
  );

  const strictNotAllowedStats = useMemo(
    () => analyzeSingleOptionPhrase(allQuestions, 'không được phép'),
    [allQuestions]
  );

  const broadNotAllowedStats = useMemo(
    () => analyzeSingleOptionPhrase(allQuestions, 'không được'),
    [allQuestions]
  );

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
              Mỗi mẹo đều gắn nhãn tham khảo, phạm vi áp dụng và ngoại lệ cụ thể. Luôn đọc hết thân câu hỏi và hiểu bản chất luật trước khi dùng các dấu hiệu nhận diện nhanh.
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

      {/* Public-source & book synthesis section */}
      <section className="space-y-4">
        <div className="card-surface rounded-2xl p-5 sm:p-6 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-teal-700 dark:text-teal-300">
              <Scale className="h-5 w-5" />
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-slate-100">
                Mẹo từ sách Đỗ Thanh Tuấn & nguồn công khai · đối chiếu trực tiếp 600 câu
              </h2>
            </div>
            <span className="rounded-full bg-amber-500/15 px-2.5 py-1 text-[11px] font-bold uppercase text-amber-800 dark:text-amber-300">
              Mẹo tham khảo / có ngoại lệ
            </span>
          </div>
          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            Phần này tổng hợp và diễn giải độc lập các mẹo lưu hành trong sách ôn thi và nguồn công khai (như Tập Lái Xe, Chợ Giá, bài phân tích mẹo cũ), sau đó đối chiếu trực tiếp với ngân hàng 600 câu trong{' '}
            <code className="text-xs">questions.json</code> và văn bản pháp quy hiện hành.
          </p>
          <p className="rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-600 ring-1 ring-slate-200/80 dark:bg-slate-900/60 dark:text-slate-300 dark:ring-slate-700">
            <strong>Minh bạch tư liệu sách:</strong> Hồ sơ thư mục{' '}
            <a
              href="https://www.emiclib.com/Item/ItemDetail/1825021"
              target="_blank"
              rel="noreferrer"
              className="font-semibold text-teal-700 underline dark:text-teal-400"
            >
              EMIC
            </a>{' '}
            ghi nhận ấn bản <strong>2024</strong> của tác giả <strong>Đỗ Thanh Tuấn</strong> (NXB Đồng Nai, ISBN{' '}
            <span className="font-mono-num">978-604-42-0794-0</span>, <strong>16 trang</strong>); ảnh bìa người dùng cung cấp ghi năm <strong>2025</strong>. Do chưa có bản công khai để xác minh ví dụ cụ thể của bản 2025, ứng dụng tự diễn giải và kiểm chứng trực tiếp trên 600 câu hiện hành, tuyệt đối không lưu bản scan hay chép nguyên văn trang sách.
          </p>
        </div>

        {/* 1. TT38/2024 Safe Distance vs Old "-30" Trick */}
        <article className="card-surface rounded-2xl border border-teal-600/35 p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <span className="rounded-full bg-orange-500/15 px-2.5 py-1 text-xs font-bold text-orange-800 dark:text-orange-300">
                MẸO THAM KHẢO · CÓ NGOẠI LỆ · SỬA MẸO CŨ “− 30”
              </span>
              <h3 className="mt-2.5 text-lg font-extrabold text-slate-900 dark:text-slate-100">
                Khoảng cách an toàn theo TT38/2024: không dùng máy móc mẹo cũ “tốc độ lớn nhất − 30”
              </h3>
            </div>
            <button
              type="button"
              onClick={() => openQuestionModal(159, true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F1F38] px-3 py-2 text-xs font-bold text-white transition hover:bg-[#19335c] dark:bg-teal-500 dark:text-slate-950"
            >
              <Eye className="h-3.5 w-3.5" />
              Mở Câu 159 & lời giải
            </button>
          </div>

          <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-200">
            Mẹo truyền miệng cũ lấy vận tốc lớn nhất trừ 30 ra mét không còn khớp chuẩn trên bộ 2025: ở dải{' '}
            <strong>trên 100 – 120 km/h</strong>, phép tính <span className="font-mono-num">120 − 30 = 90 m</span> là{' '}
            <strong>SAI</strong> vì đáp án đúng theo Thông tư 38/2024/TT-BGTVT ở <strong>Câu 159</strong> là{' '}
            <strong className="text-teal-700 dark:text-teal-300">100 m</strong> (và ở 60 km/h là 35 m chứ không phải 30 m).
          </p>

          <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
            <table className="w-full min-w-[520px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-900/70 dark:text-slate-400">
                <tr>
                  <th className="px-3.5 py-2.5">Tốc độ lưu hành</th>
                  <th className="px-3.5 py-2.5">Khoảng cách tối thiểu (TT38/2024)</th>
                  <th className="px-3.5 py-2.5">So với mẹo cũ “− 30”</th>
                  <th className="px-3.5 py-2.5 text-right">Câu & lời giải</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800">
                {SAFE_DISTANCE_ROWS.map((row) => (
                  <tr key={row.questionId}>
                    <td className="px-3.5 py-2.5 font-semibold">{row.speed}</td>
                    <td className="font-mono-num px-3.5 py-2.5 font-extrabold text-teal-700 dark:text-teal-300">
                      {row.distance}
                    </td>
                    <td className="font-mono-num px-3.5 py-2.5 text-xs text-slate-600 dark:text-slate-400">
                      {row.oldRule}
                    </td>
                    <td className="px-3.5 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => openQuestionModal(row.questionId, true)}
                        className="font-mono-num inline-flex items-center gap-1 rounded-lg bg-teal-600/12 px-2.5 py-1 text-xs font-bold text-teal-800 hover:bg-teal-600 hover:text-white dark:bg-teal-500/20 dark:text-teal-300"
                      >
                        Câu {row.questionId}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="grid gap-3 md:grid-cols-2 text-xs leading-relaxed">
            <div className="rounded-xl border border-teal-500/30 bg-teal-500/8 p-3.5">
              <div className="font-bold uppercase tracking-wider text-teal-800 dark:text-teal-300">
                Phạm vi áp dụng bảng chuẩn
              </div>
              <p className="mt-1 text-slate-700 dark:text-slate-200">
                Chỉ áp dụng khi không có biển báo cự ly tối thiểu và mặt đường khô ráo, không có sương mù, không trơn trượt, địa hình bằng phẳng, đường thẳng, tầm nhìn bảo đảm (Câu 158–161).
              </p>
            </div>
            <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-3.5">
              <div className="font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                Ngoại lệ thời tiết & dưới 60 km/h
              </div>
              <p className="mt-1 text-slate-800 dark:text-slate-100">
                Khi trời mưa, sương mù, đường trơn trượt, quanh co, đèo dốc hoặc tầm nhìn hạn chế phải tăng khoảng cách lớn hơn mức chuẩn; chạy dưới 60 km/h chủ động giữ cự ly theo mật độ xe thực tế (
                <button
                  type="button"
                  onClick={() => openQuestionModal(162, true)}
                  className="font-mono-num font-bold underline"
                >
                  Câu 162
                </button>
                ).
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Mở nhanh câu & lời giải:
              </span>
              {[158, 159, 160, 161, 162].map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => openQuestionModal(id, true)}
                  className="font-mono-num rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-800 hover:bg-teal-600 hover:text-white dark:bg-slate-800 dark:text-teal-300"
                >
                  Câu {id}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-3 text-xs font-semibold">
              <a
                href="https://congbaocdn.chinhphu.vn/180507251028987904/2026/9/29/470578-1790671323_v1_1790672463_signed.pdf"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-teal-700 hover:underline dark:text-teal-400"
              >
                Công báo · bản hợp nhất 74/2026
                <ArrowUpRight className="h-3 w-3" />
              </a>
              <a
                href="https://kienthuccannho.wordpress.com/2025/03/10/meo-phan-ly-thuyet-chu-600-cau/"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-slate-600 hover:underline dark:text-slate-300"
              >
                Bài mẹo cũ “trừ 30”
                <ArrowUpRight className="h-3 w-3" />
              </a>
            </div>
          </div>
        </article>

        {/* 2. "Không được phép" & "Không được" dynamic card */}
        <article className="card-surface rounded-2xl border border-amber-500/40 p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className="rounded-full bg-amber-500/15 px-2.5 py-1 text-xs font-bold text-amber-800 dark:text-amber-300">
                MẸO THAM KHẢO · CÓ NGOẠI LỆ · TÍNH ĐỘNG TỪ QUESTIONS.JSON
              </span>
              <h3 className="mt-2.5 text-lg font-extrabold text-slate-900 dark:text-slate-100">
                Dấu hiệu cụm “không được phép” & mở rộng “không được” trong duy nhất một đáp án
              </h3>
            </div>
            <div className="flex flex-wrap gap-2 text-xs font-bold">
              <span className="font-mono-num rounded-xl bg-teal-600/12 px-3 py-1.5 text-teal-800 dark:bg-teal-500/20 dark:text-teal-300">
                “không được phép”: {strictNotAllowedStats.matchedIds.length}/{strictNotAllowedStats.total}
              </span>
              <span className="font-mono-num rounded-xl bg-slate-100 px-3 py-1.5 text-slate-800 dark:bg-slate-800 dark:text-slate-200">
                “không được”: {broadNotAllowedStats.matchedIds.length}/{broadNotAllowedStats.total}
              </span>
            </div>
          </div>

          <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-200">
            Đối chiếu động trên toàn bộ 600 câu trong <code className="text-xs">questions.json</code> khi chỉ có{' '}
            <strong>duy nhất 1 phương án</strong> chứa cụm từ khóa:
          </p>

          <div className="grid gap-3 md:grid-cols-2 text-sm">
            <div className="rounded-xl bg-slate-50 p-4 ring-1 ring-slate-200/80 dark:bg-slate-900/60 dark:ring-slate-700">
              <div className="font-mono-num text-xs font-bold uppercase text-teal-700 dark:text-teal-400">
                Mức hẹp: “không được phép” · Đúng {strictNotAllowedStats.matchedIds.length}/{strictNotAllowedStats.total}
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                Thường rơi vào câu hỏi hành vi bị cấm hoặc nguyên tắc an toàn; ngoại lệ sai duy nhất là{' '}
                {strictNotAllowedStats.exceptionIds.map((id) => `câu ${id}`).join(', ')} (biển làn đường dành riêng vẫn được phép chuyển làn khi gần nơi giao nhau).
              </p>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {strictNotAllowedStats.exceptionIds.map((id) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => openQuestionModal(id, true)}
                    className="font-mono-num rounded-md bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-900 ring-1 ring-amber-300 hover:bg-amber-200 dark:bg-amber-500/20 dark:text-amber-200 dark:ring-amber-500/40"
                  >
                    Câu {id} · ngoại lệ (xem lời giải)
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-xl bg-slate-50 p-4 ring-1 ring-slate-200/80 dark:bg-slate-900/60 dark:ring-slate-700">
              <div className="font-mono-num text-xs font-bold uppercase text-teal-700 dark:text-teal-400">
                Mở rộng: “không được” · Đúng {broadNotAllowedStats.matchedIds.length}/{broadNotAllowedStats.total}
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                Tỉ lệ ngoại lệ tăng lên ({broadNotAllowedStats.exceptionIds.length} câu sai:{' '}
                {broadNotAllowedStats.exceptionIds.join(', ')}). Đây chỉ là dấu hiệu tham khảo trên bộ hiện có,{' '}
                <strong>không chắc chắn đúng với đề mới</strong>.
              </p>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {broadNotAllowedStats.exceptionIds.map((id) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => openQuestionModal(id, true)}
                    className="font-mono-num rounded-md bg-amber-100 px-2 py-1 text-xs font-bold text-amber-900 ring-1 ring-amber-300 hover:bg-amber-200 dark:bg-amber-500/20 dark:text-amber-200 dark:ring-amber-500/40"
                  >
                    Câu {id} · ngoại lệ
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-orange-500/35 bg-orange-500/10 p-3.5 text-xs leading-relaxed text-orange-950 dark:text-orange-100">
            <strong>Lưu ý bắt buộc trước khi dùng dấu hiệu:</strong> Phải đọc đầy đủ thân câu hỏi và hiểu bản chất luật.{' '}
            <strong>Phủ định trong câu hỏi khác với phủ định trong đáp án</strong> — ví dụ Câu 97 hỏi xe CSGT{' '}
            <em>“không phát tín hiệu ưu tiên”</em> (nên được vượt), hay Câu 140 hỏi người <em>“chưa bị trừ hết 12 điểm”</em> (nên được phục hồi sau 12 tháng). Ngoài ra các câu 261, 270 chứa “không được” trong 1 ý thành phần nhưng đáp án đúng là tổng hợp nhiều ý, còn 341, 461, 484 hỏi trực tiếp ý nghĩa biển báo/vạch kẻ đường.
          </div>

          <details className="rounded-xl bg-slate-50 p-3.5 dark:bg-slate-900/60">
            <summary className="cursor-pointer text-sm font-bold text-teal-800 dark:text-teal-300">
              Mở từng câu & lời giải trong nhóm “không được” ({broadNotAllowedStats.total} câu)
            </summary>
            <div className="mt-3 space-y-2.5">
              <div>
                <div className="mb-1 text-xs font-bold text-teal-800 dark:text-teal-300">
                  Nhóm khớp dấu hiệu ({broadNotAllowedStats.matchedIds.length} câu — bấm để mở câu & lời giải):
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {broadNotAllowedStats.matchedIds.map((id) => {
                    const isStrict = strictNotAllowedStats.matchedIds.includes(id);
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => openQuestionModal(id, true)}
                        className="font-mono-num rounded-md bg-white px-2 py-1 text-xs font-bold text-teal-800 ring-1 ring-slate-200 hover:bg-teal-600 hover:text-white dark:bg-slate-800 dark:text-teal-300 dark:ring-slate-700"
                        title={isStrict ? 'Chứa "không được phép"' : 'Chứa "không được"'}
                      >
                        {id}
                        {isStrict ? '*' : ''}
                      </button>
                    );
                  })}
                </div>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                  Dấu <code>*</code> đánh dấu câu thuộc nhóm hẹp “không được phép”.
                </p>
              </div>
              <div>
                <div className="mb-1 text-xs font-bold text-amber-800 dark:text-amber-300">
                  Nhóm ngoại lệ sai nếu chọn theo cụm ({broadNotAllowedStats.exceptionIds.length} câu):
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {broadNotAllowedStats.exceptionIds.map((id) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => openQuestionModal(id, true)}
                      className="font-mono-num rounded-md bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-900 ring-1 ring-amber-300 hover:bg-amber-200 dark:bg-amber-500/20 dark:text-amber-200"
                    >
                      Câu {id} · ngoại lệ
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </details>

          <div className="flex flex-wrap gap-4 text-xs font-semibold">
            <a
              href="https://taplaixe.vn/meo-thi-ly-thuyet-lai-xe"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-teal-700 hover:underline dark:text-teal-400"
            >
              Tập Lái Xe — Mẹo từ khóa & ngoại lệ
              <ArrowUpRight className="h-3 w-3" />
            </a>
            <a
              href="https://chogia.vn/thi-thu-bang-lai-xe/meo-thi-bang-lai/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-teal-700 hover:underline dark:text-teal-400"
            >
              Chợ Giá — Tổng hợp mẹo tham khảo
              <ArrowUpRight className="h-3 w-3" />
            </a>
          </div>
        </article>

        {/* 3. Longest option warning */}
        <article className="card-surface rounded-2xl border border-orange-500/40 p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className="rounded-full bg-orange-500/15 px-2.5 py-1 text-xs font-bold text-orange-800 dark:text-orange-300">
                MẸO THAM KHẢO · KHÔNG DÙNG LÀM QUY TẮC CHUNG
              </span>
              <h3 className="mt-3 text-lg font-extrabold">“Chọn đáp án dài nhất” chỉ trùng ở một phần câu</h3>
            </div>
            <span className="font-mono-num rounded-xl bg-slate-100 px-3 py-2 text-sm font-bold dark:bg-slate-800">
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
                        onClick={() => openQuestionModal(id, true)}
                        className="font-mono-num rounded-md bg-white px-2 py-1 text-xs font-bold text-teal-800 ring-1 ring-slate-200 hover:bg-teal-600 hover:text-white dark:bg-slate-800 dark:text-teal-300 dark:ring-slate-700"
                        aria-label={`Mở câu ${id} và lời giải`}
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

        {/* 4. Two remaining pattern cards */}
        <div className="grid gap-4 lg:grid-cols-2">
          <article className="card-surface rounded-2xl p-5">
            <div className="font-mono-num text-xs font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400">
              Mẹo tham khảo / có ngoại lệ · {bothAboveCorrectCount}/{bothAboveQuestions.length} câu
            </div>
            <h3 className="mt-1 text-base font-extrabold">“Cả hai ý trên” khi đề hỏi “gồm những…”</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
              Chỉ xét câu chương 1–4 có từ “những” trong câu hỏi và có phương án “Cả hai ý trên”. Trong nhóm này, {bothAboveCorrectCount} câu khớp; ngoại lệ cần học là {bothAboveExceptionIds.map((id) => `câu ${id}`).join(', ')}. Đọc đủ hai vế trước khi chọn, không dùng cho câu định nghĩa đơn.
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {bothAboveQuestions.map((question) => (
                <button
                  key={question.id}
                  type="button"
                  onClick={() => openQuestionModal(question.id, true)}
                  className={`font-mono-num rounded-md px-2 py-1 text-xs font-bold ring-1 ${
                    bothAboveExceptionIds.includes(question.id)
                      ? 'bg-amber-100 text-amber-900 ring-amber-300 dark:bg-amber-500/15 dark:text-amber-200 dark:ring-amber-500/40'
                      : 'bg-slate-100 text-slate-700 ring-slate-200 hover:bg-teal-600 hover:text-white dark:bg-slate-800 dark:text-teal-300 dark:ring-slate-700'
                  }`}
                  aria-label={`Mở câu ${question.id} và lời giải${bothAboveExceptionIds.includes(question.id) ? ', ngoại lệ' : ''}`}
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
              Mẹo tham khảo / có ngoại lệ · đối chiếu nguồn công khai
            </div>
            <h3 className="mt-1 text-base font-extrabold">Bốn phương án: nhìn kỹ phương án cuối</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
              Nguồn Tập Lái Xe ghi nhận trong mẫu câu chương 1–4 có 4 phương án và phương án cuối là “Cả ba ý trên” hoặc “Ý 1 và ý 2”, quy tắc chọn phương án cuối đúng 32/37 câu. Cần học riêng 5 ngoại lệ: câu 5, 123, 170, 204, 229. Đây là mẫu hẹp của bộ 600 câu; không suy rộng sang đề mới.
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {[5, 123, 170, 204, 229].map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => openQuestionModal(id, true)}
                  className="font-mono-num rounded-md bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-900 ring-1 ring-amber-300 hover:bg-amber-200 dark:bg-amber-500/15 dark:text-amber-200 dark:ring-amber-500/40"
                >
                  Câu {id} · ngoại lệ
                </button>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap gap-3 text-xs font-semibold">
              <a
                href="https://taplaixe.vn/meo-thi-ly-thuyet-lai-xe"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-teal-700 hover:underline dark:text-teal-400"
              >
                Tập Lái Xe
                <ArrowUpRight className="h-3 w-3" />
              </a>
              <a
                href="https://chogia.vn/thi-thu-bang-lai-xe/meo-thi-bang-lai/"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-teal-700 hover:underline dark:text-teal-400"
              >
                Chợ Giá
                <ArrowUpRight className="h-3 w-3" />
              </a>
            </div>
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
                  Mẹo #{activeGroup.chapter}.{idx + 1} · Mẹo tham khảo / có ngoại lệ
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
                Kiểm chứng câu & lời giải:
              </span>
              {tip.exampleIds.map((qId) => (
                <button
                  key={qId}
                  type="button"
                  onClick={() => openQuestionModal(qId, false)}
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
          Nguồn tham khảo & căn cứ đối chiếu:
        </p>
        <p>
          Các mẹo trên được tự diễn giải và kiểm chứng trực tiếp trên bộ 600 câu hiện có trong ứng dụng, không lưu bản quét hay chép nguyên văn sách hoặc bài viết bên ngoài:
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
            className="my-auto w-full max-w-3xl space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#0F1F38] px-4 py-3 text-white">
              <span className="text-sm font-bold">
                Câu #{previewQuestion.id} — Chương {previewQuestion.chapter}
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewForceReveal((prev) => !prev)}
                  className={`inline-flex items-center gap-1 rounded-lg px-3 py-1 text-xs font-bold transition ${
                    previewForceReveal
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-white/15 text-white hover:bg-white/25'
                  }`}
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  {previewForceReveal ? 'Đang hiện lời giải' : 'Hiện đáp án & lời giải'}
                </button>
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
              key={previewQuestion.id}
              question={previewQuestion}
              explanation={explanations[String(previewQuestion.id)]}
              progress={progressMap[previewQuestion.id]}
              mode="study"
              selectedOption={previewSelected}
              revealAnswer={previewSelected !== null}
              forceShowFeedback={previewForceReveal}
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
