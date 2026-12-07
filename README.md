# Lái Xe 600 — Web App Ôn 600 Câu Lý Thuyết Ô Tô (CSGT 2025)

Ứng dụng web tĩnh (React + TypeScript + Vite + Tailwind CSS), hoạt động hoàn toàn trên trình duyệt bằng `localStorage` và hỗ trợ PWA ngoại tuyến, phục vụ ôn luyện **Bộ 600 câu hỏi dùng cho sát hạch lái xe cơ giới đường bộ (2025)** và **thi thử hạng B hiện hành đến hết 28/02/2027**.

> **Lưu ý miễn trừ:** Đây là công cụ học tập cá nhân độc lập, **không thuộc, không đại diện và không được Cục Cảnh sát giao thông (CSGT) hay Bộ Công an bảo trợ**.

---

## Tính năng chính

1. **Hai phương pháp học song hành**
   - **Mẹo nhớ 6 chương (`src/data/mnemonics.json`)**: Tự biên soạn ngắn gọn theo từng chương, ghi rõ **phạm vi áp dụng**, **ngoại lệ** và gắn câu ví dụ thực tế để kiểm chứng. Mục mẹo nguồn công khai nêu rõ tỷ lệ khớp trên bộ câu hỏi hiện có và các câu ngoại lệ; không biến mẹo đoán thành quy tắc chung.
   - **Học hiểu (`src/data/explanations.json`)**: Tất cả **600/600 câu** đều có lời giải riêng (`whyCorrect`, `principle`, `distractorNote`, `verifyNote` khi cần đối chiếu). Không lặp văn mẫu chung; không bịa số điều/khoản luật.
2. **Luyện & duyệt câu thông minh**
   - Lọc theo 6 chương, 60 câu **điểm liệt** (nhấn màu cam), câu đã lưu, câu trả lời sai, chưa biết, đánh dấu **"Đã nhớ / Cần ôn lại"**.
   - Tìm nhanh theo **số câu** (`1–600`) hoặc **từ khóa tiếng Việt** (không phân biệt dấu).
   - Phóng to hình minh họa (`/figures/qXXX.webp`), phím tắt bàn phím (`1–4`, `←/→`, `S`, `M`, `R`).
3. **Ôn cách quãng (SRS) & hàng đợi ưu tiên**
   - Thuật toán lặp lại ngắt quãng với 3 mức đánh giá (`Quên`, `Nhớ`, `Chắc`) và hàng đợi ưu tiên cho câu sai gần nhất / câu điểm liệt chưa nắm chắc / câu đến hạn SRS.
4. **Thi thử hạng B hiện hành (đến hết 28/02/2027)**
   - **30 câu · 20 phút · Đạt ≥ 27/30** và **trượt ngay nếu sai 1 câu điểm liệt**.
   - Bốc ngẫu nhiên không lặp câu đúng cơ cấu: `8 quy tắc (không điểm liệt) + 1 điểm liệt + 1 văn hóa + 1 kỹ thuật + 1 cấu tạo/sửa chữa + 9 biển báo + 9 sa hình`.
   - Đồng hồ đếm ngược, bảng điều hướng 30 câu, đánh dấu xem lại, xác nhận nộp bài, chấm điểm chi tiết kèm giải thích từng câu.
5. **Sao lưu JSON, giao diện Sáng/Tối & PWA Offline**
   - Xuất/nhập tệp `.json` (hỗ trợ gộp tiến độ hoặc ghi đè).
   - Chế độ sáng/tối (`#0F1F38` navy, `#0D9488` teal, `#EA580C` cam điểm liệt), font `Be Vietnam Pro` + `JetBrains Mono`.
   - Service Worker tự sinh khi build (`dist/sw.js`) và nút tải sẵn toàn bộ 318 hình để ôn ngoại tuyến.

---

## Cách cài đặt & chạy

Yêu cầu: **Node.js ≥ 20** và **npm**.

```bash
# 1. Cài đặt phụ thuộc
npm install

# 2. Chạy môi trường phát triển
npm run dev

# 3. Kiểm tra TypeScript & build production (kèm Service Worker dist/sw.js)
npm run build

# Kiểm tra cấu trúc 600 câu, đáp án, lời giải, mẹo và hình minh họa
npm run check:data

# 4. Xem thử bản build production (hỗ trợ kiểm tra PWA/offline)
npm run preview
```

---

## Cấu trúc thư mục

```text
├── index.html                  # Khung HTML, font Be Vietnam Pro & khôi phục theme
├── package.json                # Khai báo script dev/build/preview và thư viện
├── vite.config.ts              # Cấu hình Vite, Tailwind v4 & plugin sinh dist/sw.js
├── public/
│   ├── icon.svg                # Biểu tượng ứng dụng
│   ├── manifest.webmanifest    # Cấu hình PWA
│   └── figures/                # 318 ảnh minh họa câu hỏi (q036.webp ... q600.webp)
├── scripts/
│   ├── extract_question_bank.py # Script tách câu hỏi/đáp án/hình từ bản PDF bộ câu 2025
│   ├── validate_question_bank.mjs # Kiểm tra tính đầy đủ và liên kết của dữ liệu
│   └── extraction-report.json
└── src/
    ├── main.tsx                # Điểm khởi chạy React & đăng ký Service Worker
    ├── App.tsx                 # Quản lý điều hướng, state, localStorage, SRS
    ├── index.css               # Biến màu Navy/Teal/Orange và Tailwind v4
    ├── types.ts                # Kiểu dữ liệu TypeScript
    ├── data/
    │   ├── questions.json      # 600 câu hỏi chuẩn hóa (correctOption 1-based)
    │   ├── explanations.json   # 600 lời giải chi tiết riêng cho từng câu
    │   ├── mnemonics.json      # Mẹo nhớ tự viết theo 6 chương (phạm vi & ngoại lệ)
    │   └── regulatory.ts       # Danh mục nguồn chính thức & lộ trình 01/03/2027
    ├── utils/
    │   ├── exam.ts             # Sinh đề hạng B 30 câu & chấm điểm theo quy chế
    │   ├── pwa.ts              # Đăng ký SW & tải trước 318 hình offline
    │   ├── srs.ts              # Tính lịch ôn cách quãng & hàng đợi ưu tiên
    │   ├── storage.ts          # Lưu/tải localStorage, export/import JSON
    │   └── text.ts             # Chuẩn hóa tìm kiếm tiếng Việt & metadata 6 chương
    └── components/
        ├── DashboardView.tsx   # Bảng tổng quan, hàng đợi ưu tiên, tiến độ 6 chương
        ├── StudyView.tsx       # Duyệt, lọc, tìm kiếm, phím tắt & học hiểu
        ├── ExamView.tsx        # Thi thử hạng B 30 câu / 20 phút & chấm bài
        ├── MnemonicsView.tsx   # Mẹo 6 chương, mẹo nguồn mở và xem nhanh câu ví dụ
        ├── StatsBackupView.tsx # Thống kê chi tiết, xuất/nhập JSON & cache offline
        ├── SourcesView.tsx     # Nguồn văn bản chính thức & mốc 01/03/2027
        ├── QuestionCard.tsx    # Thẻ câu hỏi tái sử dụng (Học / Thi / Chấm bài)
        └── FigureLightbox.tsx  # Hộp thoại phóng to hình biển báo / sa hình
```

---

## Nguồn dữ liệu & lưu ý pháp lý

- **Ngân hàng 600 câu hỏi (2025):** Cục CSGT — Bộ Công an ([PDF 600 câu](https://csgt.bocongan.gov.vn/upload/services/725823572_600%20c%C3%A2u%20h%E1%BB%8Fi%20d%C3%B9ng%20cho%20s%C3%A1t%20h%E1%BA%A1ch%20GPLX%20c%C6%A1%20gi%E1%BB%9Bi%20%C4%91%C6%B0%E1%BB%9Dng%20b%E1%BB%99.pdf), [Hướng dẫn 2262/CSGT-P5](https://xaydungchinhsach.chinhphu.vn/huong-dan-su-dung-bo-600-cau-hoi-dung-de-sat-hach-lai-xe-co-gioi-duong-bo-119250513110514585.htm)).
- **Nguồn biên soạn mẹo:** [ThiLyThuyetB2 — kiểm chứng trên 600 câu](https://www.thilythuyetb2.com/meo-thi-b2/), [Car Things — học theo 6 chương và cảnh báo mẹo sai](https://carthings.vn/bai-viet/cach-hoc-ly-thuyet-lai-xe-o-to-de-nho-on-600-cau-theo-6-chuong-2), [Tập Lái Xe — nêu phạm vi và câu ngoại lệ](https://taplaixe.vn/meo-thi-ly-thuyet-lai-xe), [Ôn Thi GPLX — mẹo theo mẫu câu](https://www.thigplx.net/meo-ghi-nho-ly-thuyet-gplx/), [HocLaiXeOnline — thống kê mẹo trên bộ 600 câu 2025](https://hoclaixeonline.com/meo-thi) và [Báo Tuổi Trẻ — rủi ro học mẹo đoán chữ](https://tuoitre.vn/600-cau-hoi-sat-hach-lai-xe-co-lo-hong-de-thi-sinh-doan-meo-20250907170940549.htm). Các mẹo được diễn giải bằng lời riêng, kèm phạm vi/ngoại lệ; phần so độ dài đáp án được tính lại từ chính ngân hàng trong app.
- **Sách người dùng cung cấp:** Ảnh bìa ghi *Sách mẹo giải 600 câu luật*, Đỗ Thanh Tuấn, năm 2025. [Hồ sơ thư mục công khai của EMIC](https://www.emiclib.com/Item/ItemDetail/1825021) ghi nhận ấn bản 2024 cùng tác giả, NXB Đồng Nai, ISBN 978-604-42-0794-0. Link Shopee yêu cầu xác minh lưu lượng, nên chưa đối chiếu được ISBN/nội dung của ấn bản 2025. App không lưu bản quét hoặc chép nguyên văn trang sách; cần làm rõ quyền sử dụng câu hỏi/hình ảnh và nội dung xuất bản trước thương mại hóa.
- **Quy chế thi hiện hành (đến hết 28/02/2027):** Thông tư `12/2025/TT-BCA` ([Công báo](https://congbao.chinhphu.vn/tai-ve-van-ban-so-12-2025-tt-bca-44366-55281?format=pdf#page=53)).
- **Mốc đổi cấu trúc đề hạng B:** Thông tư `108/2026/TT-BCA` ([Cổng TTĐT Chính phủ](https://vanban.chinhphu.vn/?classid=1&docid=218725&pageid=27160&typegroupid=6)) có hiệu lực từ 01/07/2026; cấu trúc đề mới 50 câu / 33 phút / đạt từ 45 câu bắt đầu từ 01/03/2027 theo quy định chuyển tiếp. Ứng dụng ghi riêng hai mốc này và chưa có ngân hàng câu hỏi mới.
- **Văn bản nền tảng:** Luật Trật tự, an toàn giao thông đường bộ `36/2024/QH15`, Quy chuẩn `QCVN 41:2024/BGTVT`, Nghị định `168/2024/NĐ-CP`.

### Lưu ý bản quyền trước khi thương mại hóa

Dữ liệu câu chữ và 318 hình minh họa trong `src/data/questions.json` và `public/figures/` được trích xuất từ tài liệu công bố phục vụ công tác sát hạch lái xe của Cục CSGT (2025). Nếu sử dụng dự án cho mục đích **thương mại hóa hoặc phát hành công khai quy mô lớn**, cần **làm rõ quyền sử dụng câu chữ, hình ảnh minh họa và nhãn hiệu/tài liệu gốc** với cơ quan chủ quản hoặc thay thế bằng bộ hình minh họa tự vẽ có bản quyền riêng.
