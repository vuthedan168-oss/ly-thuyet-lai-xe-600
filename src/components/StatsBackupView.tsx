import { useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  HardDriveDownload,
  RotateCcw,
  Trash2,
  Upload,
  Wifi,
  WifiOff,
} from 'lucide-react';
import type { Question, UserStore } from '../types';
import { precacheAllFigures } from '../utils/pwa';
import { exportProgressJson, parseImportedProgressJson } from '../utils/storage';
import { CHAPTER_META } from '../utils/text';

interface StatsBackupViewProps {
  questions: Question[];
  store: UserStore;
  isOnline: boolean;
  onImportStore: (imported: UserStore, mode: 'replace' | 'merge') => void;
  onResetAll: () => void;
}

export function StatsBackupView({
  questions,
  store,
  isOnline,
  onImportStore,
  onResetAll,
}: StatsBackupViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [importFeedback, setImportFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );
  const [confirmReset, setConfirmReset] = useState(false);
  const [cacheProgress, setCacheProgress] = useState<{
    running: boolean;
    done: number;
    total: number;
    finished: boolean;
  }>({ running: false, done: 0, total: 318, finished: false });

  const stats = (() => {
    let mastered = 0;
    let review = 0;
    let unseen = 0;
    let wrongLast = 0;
    let bookmarked = 0;
    let attempts = 0;
    let correctAttempts = 0;
    let critMastered = 0;

    for (const q of questions) {
      const p = store.progress[q.id];
      if (!p || p.memoryStatus === 'unseen') unseen += 1;
      else if (p.memoryStatus === 'mastered') mastered += 1;
      else review += 1;

      if (p?.lastCorrect === false) wrongLast += 1;
      if (p?.bookmarked) bookmarked += 1;
      if (p) {
        attempts += p.attempts;
        correctAttempts += p.correctAttempts;
        if (q.critical && p.memoryStatus === 'mastered') critMastered += 1;
      }
    }

    return {
      mastered,
      review,
      unseen,
      wrongLast,
      bookmarked,
      attempts,
      correctAttempts,
      accuracy: attempts > 0 ? Math.round((correctAttempts / attempts) * 100) : 0,
      critMastered,
    };
  })();

  const handleDownloadJson = () => {
    const content = exportProgressJson(store);
    const blob = new Blob([content], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const dateTag = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = `lai-xe-600-tien-do-${dateTag}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseImportedProgressJson(text);
      if (!parsed.ok) {
        setImportFeedback({ type: 'err', text: parsed.error });
        return;
      }
      onImportStore(parsed.store, importMode);
      const count = Object.keys(parsed.store.progress).length;
      setImportFeedback({
        type: 'ok',
        text: `Đã ${importMode === 'merge' ? 'gộp' : 'khôi phục'} tiến độ (${count} câu có lịch sử, ${parsed.store.examHistory.length} bài thi thử).`,
      });
    } finally {
      e.target.value = '';
    }
  };

  const handlePrecacheFigures = async () => {
    setCacheProgress({ running: true, done: 0, total: 318, finished: false });
    const res = await precacheAllFigures(questions, (done, total) => {
      setCacheProgress({ running: true, done, total, finished: false });
    });
    setCacheProgress({ running: false, done: res.cached, total: res.total, finished: true });
  };

  return (
    <div className="space-y-6">
      {/* Top KPI Grid */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <div className="card-surface rounded-2xl p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Đã nhớ vững</div>
          <div className="font-mono-num mt-1 text-2xl font-extrabold text-teal-600 dark:text-teal-400">
            {stats.mastered}/600
          </div>
        </div>
        <div className="card-surface rounded-2xl p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Cần ôn lại</div>
          <div className="font-mono-num mt-1 text-2xl font-extrabold text-amber-600 dark:text-amber-400">
            {stats.review}
          </div>
        </div>
        <div className="card-surface rounded-2xl p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Đang sai</div>
          <div className="font-mono-num mt-1 text-2xl font-extrabold text-rose-600 dark:text-rose-400">
            {stats.wrongLast}
          </div>
        </div>
        <div className="card-surface rounded-2xl p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Chưa học</div>
          <div className="font-mono-num mt-1 text-2xl font-extrabold">{stats.unseen}</div>
        </div>
        <div className="card-surface rounded-2xl p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Điểm liệt nắm chắc</div>
          <div className="font-mono-num mt-1 text-2xl font-extrabold text-orange-600 dark:text-orange-400">
            {stats.critMastered}/60
          </div>
        </div>
        <div className="card-surface rounded-2xl p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Độ chính xác</div>
          <div className="font-mono-num mt-1 text-2xl font-extrabold">{stats.accuracy}%</div>
        </div>
      </section>

      {/* Chapter statistics table */}
      <section className="card-surface rounded-2xl p-5 overflow-x-auto">
        <h2 className="text-base font-bold">Chi tiết theo 6 chương</h2>
        <table className="mt-3 w-full min-w-[540px] text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-xs uppercase text-slate-500 dark:border-slate-700 dark:text-slate-400">
              <th className="py-2 pr-3">Chương</th>
              <th className="py-2 px-3">Tổng câu</th>
              <th className="py-2 px-3">Đã nhớ</th>
              <th className="py-2 px-3">Cần ôn</th>
              <th className="py-2 px-3">Đang sai</th>
              <th className="py-2 pl-3">Đã lưu</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800">
            {CHAPTER_META.map((ch) => {
              const qs = questions.filter((q) => q.chapter === ch.id);
              const m = qs.filter((q) => store.progress[q.id]?.memoryStatus === 'mastered').length;
              const r = qs.filter((q) => store.progress[q.id]?.memoryStatus === 'review').length;
              const w = qs.filter((q) => store.progress[q.id]?.lastCorrect === false).length;
              const b = qs.filter((q) => store.progress[q.id]?.bookmarked).length;
              return (
                <tr key={ch.id}>
                  <td className="py-2.5 pr-3 font-semibold">
                    {ch.short}: {ch.title}
                  </td>
                  <td className="font-mono-num py-2.5 px-3">{qs.length}</td>
                  <td className="font-mono-num py-2.5 px-3 font-bold text-teal-700 dark:text-teal-400">
                    {m}
                  </td>
                  <td className="font-mono-num py-2.5 px-3 text-amber-600 dark:text-amber-400">
                    {r}
                  </td>
                  <td className="font-mono-num py-2.5 px-3 text-rose-600 dark:text-rose-400">
                    {w}
                  </td>
                  <td className="font-mono-num py-2.5 pl-3">{b}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      {/* Export / Import JSON + Offline Cache */}
      <section className="grid gap-4 lg:grid-cols-2">
        <div className="card-surface rounded-2xl p-5 space-y-4">
          <div>
            <h2 className="text-base font-bold">Sao lưu & khôi phục tiến độ (JSON)</h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              Dữ liệu học lưu cục bộ trong <code className="text-xs">localStorage</code> trên trình duyệt, không gửi lên máy chủ. Hãy xuất tệp JSON định kỳ để chuyển sang thiết bị khác hoặc dự phòng.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleDownloadJson}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0F1F38] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#19335c] dark:bg-teal-500 dark:text-slate-950"
            >
              <Download className="h-4 w-4" />
              Xuất tiến độ (.json)
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
            >
              <Upload className="h-4 w-4" />
              Nhập từ tệp JSON
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleFileChange}
              className="hidden"
              aria-label="Chọn tệp sao lưu JSON"
            />
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 dark:text-slate-300">
            <label className="inline-flex cursor-pointer items-center gap-1.5">
              <input
                type="radio"
                name="import-mode"
                checked={importMode === 'merge'}
                onChange={() => setImportMode('merge')}
                className="accent-teal-600"
              />
              Gộp với tiến độ hiện tại (khuyên dùng)
            </label>
            <label className="inline-flex cursor-pointer items-center gap-1.5">
              <input
                type="radio"
                name="import-mode"
                checked={importMode === 'replace'}
                onChange={() => setImportMode('replace')}
                className="accent-teal-600"
              />
              Ghi đè toàn bộ
            </label>
          </div>

          {importFeedback && (
            <div
              role="status"
              className={`rounded-xl p-3 text-xs font-semibold ${
                importFeedback.type === 'ok'
                  ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-200'
                  : 'bg-rose-500/15 text-rose-800 dark:text-rose-200'
              }`}
            >
              {importFeedback.text}
            </div>
          )}
        </div>

        {/* Offline PWA + Reset */}
        <div className="card-surface rounded-2xl p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold">Học ngoại tuyến (PWA Offline)</h2>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${
                  isOnline
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                    : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                }`}
              >
                {isOnline ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
                {isOnline ? 'Đang trực tuyến' : 'Ngoại tuyến'}
              </span>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Khi chạy bản build chính thức, Service Worker tự lưu khung ứng dụng và từng hình bạn đã xem. Nhấn nút dưới để tải sẵn toàn bộ 318 hình (~7,4 MB) vào bộ đệm trình duyệt.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={cacheProgress.running}
                onClick={handlePrecacheFigures}
                className="inline-flex items-center gap-2 rounded-xl bg-teal-600/15 px-4 py-2 text-sm font-bold text-teal-800 transition hover:bg-teal-600/25 disabled:opacity-50 dark:bg-teal-500/20 dark:text-teal-300"
              >
                <HardDriveDownload className="h-4 w-4" />
                {cacheProgress.running
                  ? `Đang lưu hình ${cacheProgress.done}/${cacheProgress.total}...`
                  : cacheProgress.finished
                    ? `Đã lưu xong ${cacheProgress.done}/${cacheProgress.total} hình`
                    : 'Tải sẵn 318 hình offline'}
              </button>
              {cacheProgress.finished && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="h-4 w-4" />
                  Sẵn sàng mất mạng
                </span>
              )}
            </div>
          </div>

          <div className="border-t border-slate-200 pt-4 dark:border-slate-700">
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600 hover:underline dark:text-rose-400"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Đặt lại toàn bộ dữ liệu học tập trên trình duyệt
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-rose-700 dark:text-rose-300">
                  Xóa hết lịch sử & điểm SRS?
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onResetAll();
                    setConfirmReset(false);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-3 py-1 text-xs font-bold text-white"
                >
                  Xác nhận xóa
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-200 px-3 py-1 text-xs font-semibold text-slate-800 dark:bg-slate-700 dark:text-slate-100"
                >
                  <RotateCcw className="h-3 w-3" />
                  Hủy
                </button>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
