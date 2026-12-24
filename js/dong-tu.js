// Luyện chia động từ với he, she, it: quy tắc, lựa chọn sai, lời giải thích và danh sách bài.
import boDongTu from '../du-lieu/dong-tu.js';
import { tron } from './hoc.js';

export const TEN_CONG_THUC = 'Hiện tại đơn: việc thường làm';

export function themS(goc) {
  if (goc === 'have') return 'has';
  if (/(o|s|x|z|ch|sh)$/.test(goc)) return goc + 'es';
  if (/[^aeiou]y$/.test(goc)) return goc.slice(0, -1) + 'ies';
  return goc + 's';
}
export function giaiThich(goc, dung) {
  if (goc === dung) return 'Chủ ngữ là I, you, we, they hoặc nhiều người nên giữ nguyên have.';
  if (goc === 'have') return 'Chủ ngữ là một người, một vật nên have đổi thành has.';
  const duoi = goc.match(/(ch|sh|o|s|x|z)$/)?.[1];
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

const DUOI = ['/s/', '/z/', '/ɪz/'];

const BAI = [];
for (const dong of boDongTu.split('\n')) {
  const s = dong.trim();
  if (!s) continue;
  if (s[0] === '#') {
    const [ten, chung] = s.slice(1).split('|').map(x => x.trim());
    BAI.push({ id: `dong-tu/${ten}`, kieu: 'dien-cau', ten, chung, muc: [] });
    continue;
  }
  if (s[0] === '@') {
    const [, goc, doc, ipa, dapAn, cau, dich, giai] = s.split('|').map(x => x.trim());
    BAI.at(-1).cachDoc = true;
    BAI.at(-1).muc.push({ id: 'doc ' + doc, goc, doc, cau, dich, dapAn, sai: DUOI.filter(x => x !== dapAn), thuTu: DUOI, giai: `${doc} đọc là /${ipa}/. ${giai}` });
    continue;
  }
  const [goc, cau, dich, rieng] = s.split('|').map(x => x.trim());
  const [, truoc, dapAn, sau] = cau.match(/^(.*)\[(.+)\](.*)$/);
  BAI.at(-1).muc.push({ id: truoc + dapAn + sau, cau: truoc + dapAn + sau, dich, truoc, dapAn, sau, goc, en: dapAn, sai: luaChonSai(goc, dapAn), giai: rieng ?? giaiThich(goc, dapAn) });
}
const BAI_VIET = BAI.filter(b => !b.cachDoc);
export const CAU_DONG_TU = BAI_VIET.flatMap(b => b.muc);
export const CAU_CACH_DOC = BAI.filter(b => b.cachDoc).flatMap(b => b.muc);
export const BAI_DONG_TU = [...BAI,
  { id: 'dong-tu/tron', kieu: 'dien-cau', ten: 'Trộn các loại', chung: 'Mười câu ngẫu nhiên, mỗi lần chơi một khác.' },
  { id: 'dong-tu/ghep-chu', kieu: 'dien', ten: 'Tự ghép chữ', chung: 'Không có lựa chọn sẵn. Bạn chạm từng chữ cái để viết dạng đúng của động từ.' },
].map((b, i) => ({ ...b, dongTu: i + 1, ct: TEN_CONG_THUC }));

// Hai bài cuối lấy ngẫu nhiên hai câu ở mỗi bài viết, mỗi lần mở lấy lại.
export function moBaiDongTu(so) {
  const b = BAI_DONG_TU[so - 1];
  if (b.muc) return b;
  const muc = tron(BAI_VIET.flatMap(x => tron(x.muc).slice(0, 2)));
  return { ...b, muc };
}
