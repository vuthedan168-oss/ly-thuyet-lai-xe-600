import { ArrowUpRight, Calendar, FileCheck2, Info, Scale } from 'lucide-react';
import { HANG_B_CURRENT_SPEC, MNEMONIC_REFERENCES, OFFICIAL_SOURCES } from '../data/regulatory';

export function SourcesView() {
  return (
    <div className="space-y-6">
      {/* Disclaimer banner */}
      <section className="rounded-3xl border border-amber-500/40 bg-amber-500/10 p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-amber-700 dark:text-amber-300" />
          <div className="space-y-1.5 text-sm">
            <h1 className="text-lg font-extrabold text-slate-900 dark:text-slate-100">
              Nguồn dữ liệu chính thức & lộ trình cập nhật pháp lý
            </h1>
            <p className="text-slate-800 dark:text-slate-200">
              Đây là công cụ học tập cá nhân độc lập. Ứng dụng <strong>không thuộc, không đại diện và không được Cục Cảnh sát giao thông (CSGT) hay Bộ Công an bảo trợ</strong>.
            </p>
            <p className="text-xs text-slate-700 dark:text-slate-300">
              Các phần giải thích và mẹo nhớ được biên soạn phục vụ mục đích ôn tập; khi cần căn cứ pháp lý chính xác hoặc trước khi tái sử dụng nội dung/hình ảnh ngoài phạm vi học tập cá nhân, hãy đối chiếu văn bản gốc tại liên kết bên dưới.
            </p>
          </div>
        </div>
      </section>

      {/* Regulatory timeline highlight */}
      <section className="grid gap-4 md:grid-cols-2">
        <div className="card-surface rounded-2xl border-teal-600/35 p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-600/15 px-3 py-1 text-xs font-bold text-teal-800 dark:bg-teal-500/20 dark:text-teal-300">
              <FileCheck2 className="h-3.5 w-3.5" />
              ĐANG ÁP DỤNG (đến hết 28/02/2027)
            </span>
          </div>
          <h2 className="mt-3 text-base font-extrabold">
            {HANG_B_CURRENT_SPEC.title}
          </h2>
          <ul className="mt-2 space-y-1.5 text-sm text-slate-600 dark:text-slate-300">
            <li>• Bộ câu hỏi: 600 câu Cục CSGT 2025 (Công văn 2262/CSGT-P5, dùng từ 01/06/2025).</li>
            <li>• Thông tư 12/2025/TT-BCA: Đề hạng B 30 câu, 20 phút, đạt từ 27/30 câu.</li>
            <li>• Sai 1 trong 60 câu điểm liệt sẽ tính không đạt dù đủ điểm tổng.</li>
            <li>• Khung luật & báo hiệu: Luật 36/2024/QH15, QCVN 41:2024/BGTVT, NĐ 168/2024/NĐ-CP.</li>
          </ul>
        </div>

        <div className="card-surface rounded-2xl border-orange-500/40 p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-500/15 px-3 py-1 text-xs font-bold text-orange-800 dark:bg-orange-500/20 dark:text-orange-300">
              <Calendar className="h-3.5 w-3.5" />
              CẤU TRÚC ĐỀ MỚI (từ 01/03/2027)
            </span>
          </div>
          <h2 className="mt-3 text-base font-extrabold">
            Quy định chuyển tiếp theo Thông tư 108/2026/TT-BCA
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            Thông tư 108/2026/TT-BCA đã có hiệu lực từ <strong>01/07/2026</strong>. Riêng cấu trúc đề lý thuyết hạng B mới bắt đầu từ <strong>01/03/2027</strong>: 50 câu, 33 phút, đạt từ 45/50.
          </p>
          <p className="mt-2 rounded-xl bg-amber-500/10 p-2.5 text-xs font-medium text-amber-900 dark:text-amber-200">
            Phụ lục đề mới không nêu riêng câu điểm liệt; ứng dụng chưa có ngân hàng câu hỏi mới. Người thi sau mốc này cần đối chiếu toàn văn Thông tư và hướng dẫn mới nhất của Cục CSGT.
          </p>
        </div>
      </section>

      {/* Official Source Directory */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <Scale className="h-5 w-5 text-teal-600 dark:text-teal-400" />
          <h2 className="text-lg font-bold">Danh mục văn bản & nguồn gốc</h2>
        </div>

        <div className="grid gap-3">
          {OFFICIAL_SOURCES.map((item) => (
            <article key={item.id} className="card-surface rounded-2xl p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-md px-2 py-0.5 text-[11px] font-bold uppercase ${
                        item.status === 'sắp áp dụng'
                          ? 'bg-orange-500/15 text-orange-700 dark:text-orange-300'
                          : 'bg-teal-600/12 text-teal-800 dark:bg-teal-500/20 dark:text-teal-300'
                      }`}
                    >
                      {item.status}
                    </span>
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      {item.effectivePeriod}
                    </span>
                  </div>
                  <h3 className="mt-1 text-base font-bold text-slate-900 dark:text-slate-100">
                    {item.title}
                  </h3>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {item.issuer}
                  </p>
                </div>

                <a
                  href={item.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-bold text-teal-700 transition hover:bg-teal-600 hover:text-white dark:bg-slate-800 dark:text-teal-300"
                >
                  Mở nguồn gốc
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              </div>

              <p className="mt-2.5 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                {item.summary}
              </p>

              {item.note && (
                <p className="mt-2 text-xs font-semibold text-amber-700 dark:text-amber-300">
                  {item.note}
                </p>
              )}
            </article>
          ))}
        </div>
      </section>

      {/* Reference links for mnemonics */}
      <section className="card-surface rounded-2xl p-5">
        <h2 className="text-base font-bold">Tài liệu tham khảo biên soạn mẹo nhớ (không chép nguyên văn)</h2>
        <ul className="mt-2.5 space-y-1.5 text-sm">
          {MNEMONIC_REFERENCES.map((ref) => (
            <li key={ref.url}>
              <a
                href={ref.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-teal-700 hover:underline dark:text-teal-400"
              >
                {ref.label}
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section className="card-surface rounded-2xl border border-slate-200 p-5 dark:border-slate-700">
        <h2 className="text-base font-bold">Sách mẹo của Đỗ Thanh Tuấn & đối chiếu thư mục EMIC</h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
          Ảnh bìa do người dùng cung cấp ghi <em>“Sách mẹo giải 600 câu luật”</em>, tác giả <strong>Đỗ Thanh Tuấn</strong>, năm <strong>2025</strong>. Hồ sơ thư mục công khai tại thư viện EMIC xác nhận ấn bản <strong>2024</strong> cùng tác giả do <strong>NXB Đồng Nai</strong> xuất bản, <strong>ISBN 978-604-42-0794-0</strong>, độ dài <strong>16 trang</strong>. Hiện chưa có bản công khai của ấn bản 2025 để xác minh từng ví dụ cụ thể trong sách.
        </p>
        <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
          Ứng dụng tự diễn giải độc lập các quy tắc phổ biến từ sách và nguồn công khai bằng lời riêng, kiểm chứng trực tiếp tỷ lệ khớp/ngoại lệ trên bộ 600 câu hiện có trong <code className="text-xs">questions.json</code>, tuyệt đối không lưu bản quét (scan) hay sao chép nguyên văn trang sách.
        </p>
        <div className="mt-3 flex flex-wrap gap-3">
          <a
            href="https://www.emiclib.com/Item/ItemDetail/1825021"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-sm font-semibold text-teal-700 hover:underline dark:text-teal-400"
          >
            Hồ sơ EMIC ấn bản 2024
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
          <a
            href="https://congbaocdn.chinhphu.vn/180507251028987904/2026/9/29/470578-1790671323_v1_1790672463_signed.pdf"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-sm font-semibold text-teal-700 hover:underline dark:text-teal-400"
          >
            Công báo · bản hợp nhất 74/2026
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        </div>
      </section>
    </div>
  );
}
