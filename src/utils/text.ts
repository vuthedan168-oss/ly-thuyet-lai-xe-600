export function stripVietnameseDiacritics(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

export function normalizeSearchQuery(query: string): string {
  return stripVietnameseDiacritics(query.trim().replace(/\s+/g, ' '));
}

export const CHAPTER_META = [
  { id: 1 as const, short: 'C1', title: 'Quy định chung & quy tắc giao thông', range: '1–180' },
  { id: 2 as const, short: 'C2', title: 'Văn hóa & đạo đức giao thông', range: '181–205' },
  { id: 3 as const, short: 'C3', title: 'Kỹ thuật lái xe', range: '206–263' },
  { id: 4 as const, short: 'C4', title: 'Cấu tạo & sửa chữa', range: '264–300' },
  { id: 5 as const, short: 'C5', title: 'Báo hiệu đường bộ', range: '301–485' },
  { id: 6 as const, short: 'C6', title: 'Sa hình & xử lý tình huống', range: '486–600' },
];
