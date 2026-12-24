// Luyện chia động từ với he, she, it: quy tắc, lựa chọn sai, lời giải thích và danh sách bài.
import boDongTu from '../du-lieu/dong-tu.js';
import { tron } from './hoc.js';

export const TEN_CONG_THUC = 'Hiện tại đơn: việc thường làm';

export function themS(goc) {
  if (goc === 'have') return 'has';
  if (/(o|s|x|ch|sh)$/.test(goc)) return goc + 'es';
  if (/[^aeiou]y$/.test(goc)) return goc.slice(0, -1) + 'ies';
  return goc + 's';
}
function giaiThich(goc, dung) {
  if (goc === dung) return 'Chủ ngữ là I, you, we, they hoặc nhiều người nên giữ nguyên have.';
  if (goc === 'have') return 'Chủ ngữ là một người, một vật nên have đổi thành has.';
  const duoi = goc.match(/(ch|sh|o|s|x)$/)?.[1];
  if (duoi) return `${goc} tận cùng là ${duoi} nên thêm es: ${dung}.`;
  if (dung.endsWith('ies')) return `${goc} có phụ âm ${goc.at(-2)} đứng trước y nên đổi y thành ies: ${dung}.`;
  if (goc.endsWith('y')) return `${goc} có nguyên âm ${goc.at(-2)} đứng trước y nên chỉ thêm s: ${dung}.`;
  return `${goc} là động từ thường nên chỉ thêm s: ${dung}.`;
}
function luaChonSai(goc, dung) {
  if (goc === 'have') return ['have', 'has', 'haves'].filter(x => x !== dung);
  const than = goc.replace(/[ey]$/, '');
  return [...new Set([goc, goc + 's', goc.endsWith('e') ? than + 'ies' : goc + 'es', than + 'ies'])].filter(x => x !== dung).slice(0, 2);
}

const BAI = [];
for (const dong of boDongTu.split('\n')) {
  const s = dong.trim();
  if (!s) continue;
  if (s[0] === '#') {
    const [ten, chung] = s.slice(1).split('|').map(x => x.trim());
    BAI.push({ id: `dong-tu/${ten}`, kieu: 'dien-cau', ten, chung, muc: [] });
    continue;
  }
  const [goc, cau, dich] = s.split('|').map(x => x.trim());
  const [, truoc, dapAn, sau] = cau.match(/^(.*)\[(.+)\](.*)$/);
  BAI.at(-1).muc.push({ id: truoc + dapAn + sau, cau: truoc + dapAn + sau, dich, truoc, dapAn, sau, goc, en: dapAn, sai: luaChonSai(goc, dapAn), giai: giaiThich(goc, dapAn) });
}
export const CAU_DONG_TU = BAI.flatMap(b => b.muc);
export const BAI_DONG_TU = [...BAI,
  { id: 'dong-tu/tron', kieu: 'dien-cau', ten: 'Trộn cả bốn loại', chung: 'Mười câu ngẫu nhiên, mỗi lần chơi một khác.' },
  { id: 'dong-tu/ghep-chu', kieu: 'dien', ten: 'Tự ghép chữ', chung: 'Không có lựa chọn sẵn. Bạn chạm từng chữ cái để viết dạng đúng của động từ.' },
].map((b, i) => ({ ...b, dongTu: i + 1, ct: TEN_CONG_THUC }));

// Hai bài cuối lấy câu ngẫu nhiên từ cả bốn loại, mỗi lần mở lấy lại.
export function moBaiDongTu(so) {
  const b = BAI_DONG_TU[so - 1];
  if (b.muc) return b;
  const muc = tron(BAI.flatMap((x, i) => tron(x.muc).slice(0, i < 2 ? 3 : 2)));
  return { ...b, muc };
}
