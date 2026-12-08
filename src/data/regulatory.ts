export interface OfficialSourceItem {
  id: string;
  title: string;
  issuer: string;
  effectivePeriod: string;
  status: 'hiện hành' | 'sắp áp dụng' | 'tham khảo';
  summary: string;
  url: string;
  note?: string;
}

export const OFFICIAL_SOURCES: OfficialSourceItem[] = [
  {
    id: 'csgt-600-2025',
    title: 'Bộ 600 câu hỏi dùng cho sát hạch lái xe cơ giới đường bộ (2025)',
    issuer: 'Cục Cảnh sát giao thông — Bộ Công an (Công văn 2262/CSGT-P5)',
    effectivePeriod: 'Áp dụng từ 01/06/2025',
    status: 'hiện hành',
    summary:
      'Ngân hàng gốc gồm 600 câu hỏi chia 6 chương, trong đó có 60 câu hỏi về tình huống mất an toàn giao thông nghiêm trọng (điểm liệt). Đáp án đúng trong tài liệu gốc được đánh dấu gạch chân.',
    url: 'https://csgt.bocongan.gov.vn/upload/services/725823572_600%20c%C3%A2u%20h%E1%BB%8Fi%20d%C3%B9ng%20cho%20s%C3%A1t%20h%E1%BA%A1ch%20GPLX%20c%C6%A1%20gi%E1%BB%9Bi%20%C4%91%C6%B0%E1%BB%9Dng%20b%E1%BB%99.pdf',
  },
  {
    id: 'chinhphu-huongdan-2262',
    title: 'Hướng dẫn sử dụng bộ 600 câu hỏi dùng để sát hạch lái xe cơ giới đường bộ',
    issuer: 'Cổng Thông tin điện tử Chính phủ (tổng hợp Công văn 2262/CSGT-P5)',
    effectivePeriod: 'Ban hành 07/05/2025 · Áp dụng từ 01/06/2025',
    status: 'hiện hành',
    summary:
      'Công bố phân bổ số lượng câu theo 6 chương, danh mục 60 câu điểm liệt (Phụ lục III), bộ đề rút gọn cho B1 (300 câu) và A1/A (250 câu), cùng cấu trúc đề thi từng hạng GPLX.',
    url: 'https://xaydungchinhsach.chinhphu.vn/huong-dan-su-dung-bo-600-cau-hoi-dung-de-sat-hach-lai-xe-co-gioi-duong-bo-119250513110514585.htm',
  },
  {
    id: 'tt-38-2024-bgtvt',
    title: 'Văn bản hợp nhất 74/2026/VBHN-TT-BXD — quy định tốc độ và khoảng cách an toàn (hợp nhất TT38/2024)',
    issuer: 'Bộ Xây dựng (Công báo Chính phủ)',
    effectivePeriod: 'Bản hợp nhất ngày 15/09/2026; TT38 có hiệu lực từ 01/01/2025, được sửa đổi bởi TT09/2025 từ 01/07/2025',
    status: 'hiện hành',
    summary:
      'Bản hợp nhất ghi tại Điều 11 các cự ly tối thiểu trong điều kiện đường khô ráo, không sương mù, không trơn trượt, bằng phẳng, đường thẳng, tầm nhìn bảo đảm: 60 km/h (35 m), >60–80 (55 m), >80–100 (70 m), >100–120 (100 m).',
    url: 'https://congbaocdn.chinhphu.vn/180507251028987904/2026/9/29/470578-1790671323_v1_1790672463_signed.pdf',
  },
  {
    id: 'tt-12-2025-bca',
    title: 'Thông tư 12/2025/TT-BCA quy định về sát hạch, cấp giấy phép lái xe',
    issuer: 'Bộ Công an',
    effectivePeriod: 'Hiện hành đến hết 28/02/2027',
    status: 'hiện hành',
    summary:
      'Cơ sở tổ chức thi thử hạng B hiện hành trong ứng dụng: 30 câu hỏi, thời gian 20 phút, đạt từ 27/30 câu trở lên và không được sai câu điểm liệt.',
    url: 'https://congbao.chinhphu.vn/tai-ve-van-ban-so-12-2025-tt-bca-44366-55281?format=pdf#page=53',
  },
  {
    id: 'tt-108-2026-bca',
    title: 'Thông tư 108/2026/TT-BCA về sát hạch, cấp giấy phép lái xe',
    issuer: 'Bộ Công an',
    effectivePeriod: 'Thông tư có hiệu lực 01/07/2026 · cấu trúc đề mới từ 01/03/2027',
    status: 'hiện hành',
    summary:
      'Thông tư đã có hiệu lực từ 01/07/2026. Theo quy định chuyển tiếp, cấu trúc lý thuyết hạng B mới áp dụng từ 01/03/2027: 50 câu, 33 phút, đạt từ 45/50. Bộ câu hỏi dùng cho cấu trúc mới chưa được đưa vào ứng dụng.',
    url: 'https://vanban.chinhphu.vn/?classid=1&docid=218725&pageid=27160&typegroupid=6',
    note: 'Phân biệt ngày hiệu lực của Thông tư với ngày bắt đầu áp dụng cấu trúc đề mới. Đối chiếu ngân hàng câu hỏi và hướng dẫn chính thức trước kỳ thi sau 01/03/2027.',
  },
  {
    id: 'luat-36-2024',
    title: 'Luật Trật tự, an toàn giao thông đường bộ 36/2024/QH15',
    issuer: 'Quốc hội',
    effectivePeriod: 'Có hiệu lực từ 01/01/2025',
    status: 'hiện hành',
    summary:
      'Đạo luật nền tảng cho phần quy tắc giao thông, phân hạng giấy phép lái xe mới (A1, A, B1, B, C1, C, D1, D2, D...), hệ thống 12 điểm GPLX, nồng độ cồn, tốc độ và ưu tiên nhường đường.',
    url: 'https://vanban.chinhphu.vn/?docid=211194&pageid=27160',
  },
  {
    id: 'qcvn-41-2024',
    title: 'Quy chuẩn kỹ thuật quốc gia QCVN 41:2024/BGTVT về báo hiệu đường bộ',
    issuer: 'Bộ Giao thông vận tải (kèm TT 51/2024/TT-BGTVT)',
    effectivePeriod: 'Có hiệu lực từ 01/01/2025',
    status: 'hiện hành',
    summary:
      'Chuẩn hóa hệ thống 5 nhóm biển báo (cấm, nguy hiểm, hiệu lệnh, chỉ dẫn, biển phụ), đèn tín hiệu và vạch kẻ đường dùng trong Chương 5 và Chương 6.',
    url: 'https://vanban.chinhphu.vn/?docid=211908&pageid=27160',
  },
  {
    id: 'nd-168-2024',
    title: 'Nghị định 168/2024/NĐ-CP xử phạt vi phạm & trừ điểm GPLX',
    issuer: 'Chính phủ',
    effectivePeriod: 'Có hiệu lực từ 01/01/2025',
    status: 'hiện hành',
    summary:
      'Quy định chế tài xử phạt hành chính, mức trừ điểm và cơ chế phục hồi điểm trên Giấy phép lái xe khi thực hiện Luật 36/2024/QH15.',
    url: 'https://vanban.chinhphu.vn/?classid=1&docid=212167&orggroupid=2orggroupid%3D2&pageid=27160',
  },
];

export const MNEMONIC_REFERENCES = [
  {
    label: 'Thư viện EMIC — Sách mẹo của Đỗ Thanh Tuấn (NXB Đồng Nai, ấn bản 2024, ISBN 978-604-42-0794-0, 16 trang)',
    url: 'https://www.emiclib.com/Item/ItemDetail/1825021',
  },
  {
    label: 'Tập Lái Xe — Mẹo có phạm vi áp dụng và câu ngoại lệ (tham khảo)',
    url: 'https://taplaixe.vn/meo-thi-ly-thuyet-lai-xe',
  },
  {
    label: 'Chợ Giá — Tổng hợp mẹo thi lý thuyết bằng lái xe (tham khảo đối chiếu)',
    url: 'https://chogia.vn/thi-thu-bang-lai-xe/meo-thi-bang-lai/',
  },
  {
    label: 'Kiến Thức Cần Nhớ — Bài mẹo cũ "trừ 30" (để đối chiếu sai lệch với bộ 2025 & TT38/2024)',
    url: 'https://kienthuccannho.wordpress.com/2025/03/10/meo-phan-ly-thuyet-chu-600-cau/',
  },
  {
    label: 'Công báo Chính phủ — Văn bản hợp nhất 74/2026/VBHN-TT-BXD (TT38/2024, bản cập nhật hợp nhất)',
    url: 'https://congbaocdn.chinhphu.vn/180507251028987904/2026/9/29/470578-1790671323_v1_1790672463_signed.pdf',
  },
  {
    label: 'Ôn Thi GPLX — mẹo theo mẫu câu, có câu ví dụ và ngoại lệ (rà soát 26/11/2026)',
    url: 'https://www.thigplx.net/meo-ghi-nho-ly-thuyet-gplx/',
  },
  {
    label: 'HocLaiXeOnline — kiểm tra các mẹo trên bộ 600 câu 2025',
    url: 'https://hoclaixeonline.com/meo-thi',
  },
  {
    label: 'ThiLyThuyetB2 — Mẹo hạng B được kiểm chứng trên bộ 600 câu (10/2026)',
    url: 'https://www.thilythuyetb2.com/meo-thi-b2/',
  },
  {
    label: 'Car Things — Ôn 600 câu theo 6 chương, phân tích mẹo sai (10/2026)',
    url: 'https://carthings.vn/bai-viet/cach-hoc-ly-thuyet-lai-xe-o-to-de-nho-on-600-cau-theo-6-chuong-2',
  },
  {
    label: 'Báo Tuổi Trẻ — Cảnh báo rủi ro lạm dụng mẹo đoán chữ ở bộ 600 câu 2025',
    url: 'https://tuoitre.vn/600-cau-hoi-sat-hach-lai-xe-co-lo-hong-de-thi-sinh-doan-meo-20250907170940549.htm',
  },
];

export const HANG_B_CURRENT_SPEC = {
  title: 'Sát hạch lý thuyết hạng B (hiện hành đến hết 28/02/2027)',
  legalBasis: 'Thông tư 12/2025/TT-BCA & Công văn 2262/CSGT-P5',
  totalQuestions: 30,
  durationMinutes: 20,
  passScore: 27,
  failOnCritical: true,
  quotas: [
    { label: 'Quy tắc giao thông (không tính điểm liệt)', count: 8, chapter: 1, criticalOnly: false },
    { label: 'Tình huống mất ATGT nghiêm trọng (điểm liệt)', count: 1, chapter: null, criticalOnly: true },
    { label: 'Văn hóa, đạo đức & PCCC/cứu nạn', count: 1, chapter: 2, criticalOnly: false },
    { label: 'Kỹ thuật lái xe', count: 1, chapter: 3, criticalOnly: false },
    { label: 'Cấu tạo & sửa chữa', count: 1, chapter: 4, criticalOnly: false },
    { label: 'Báo hiệu đường bộ', count: 9, chapter: 5, criticalOnly: false },
    { label: 'Sa hình & xử lý tình huống', count: 9, chapter: 6, criticalOnly: false },
  ],
  upcomingNote:
    'Thông tư 108/2026/TT-BCA đã có hiệu lực từ 01/07/2026; cấu trúc sát hạch lý thuyết hạng B mới bắt đầu từ 01/03/2027: 50 câu / 33 phút, đạt từ 45/50. Ngân hàng câu hỏi mới chưa có trong ứng dụng; hãy đối chiếu hướng dẫn chính thức trước kỳ thi sau mốc này.',
};
