// Đọc bộ từ có sẵn và danh sách từ người dùng nhập vào.
import t1 from '../du-lieu/tu-1.js';
import t2 from '../du-lieu/tu-2.js';
import t3 from '../du-lieu/tu-3.js';
import t4 from '../du-lieu/tu-4.js';
import t5 from '../du-lieu/tu-5.js';
import t6 from '../du-lieu/tu-6.js';
import t7 from '../du-lieu/tu-7.js';
import t8 from '../du-lieu/tu-8.js';

export const CHU_DE_RIENG = 'Từ của tôi';

export function docBoTu(vanBan) {
  const kq = [];
  let chuDe = '';
  for (const dong of vanBan.split('\n')) {
    const s = dong.trim();
    if (!s) continue;
    if (s.startsWith('#')) { chuDe = s.slice(1).trim(); continue; }
    const [en, ipa, vi, vd = '', dich = ''] = s.split('|').map(x => x.trim());
    kq.push({ id: en, en, ipa, vi, vd, dich, chuDe });
  }
  return kq;
}

export const TU_CO_SAN = [t1, t2, t3, t4, t5, t6, t7, t8].flatMap(docBoTu);
export const CHU_DE = [...new Set(TU_CO_SAN.map(t => t.chuDe))];

export function taoTuRieng({ en, vi, ipa = '', vd = '', dich = '' }) {
  en = en.trim(); vi = vi.trim();
  return { id: 'rieng:' + en.toLowerCase(), en, vi, ipa: ipa.trim().replace(/^[/[]|[/\]]$/g, ''), vd: vd.trim(), dich: dich.trim(), chuDe: CHU_DE_RIENG };
}

// Tách CSV, hỗ trợ ô có dấu ngoặc kép và ba loại dấu ngăn cách mà Excel hay dùng.
export function tachCSV(vanBan) {
  vanBan = vanBan.replace(/^\uFEFF/, '');
  const dongDau = vanBan.split(/\r?\n/, 1)[0];
  const dem = c => dongDau.split(c).length;
  const ngan = ['\t', ';', ','].reduce((a, b) => (dem(b) > dem(a) ? b : a));
  const bang = [];
  let hang = [], o = '', trongNgoac = false;
  for (let i = 0; i < vanBan.length; i++) {
    const c = vanBan[i];
    if (trongNgoac) {
      if (c === '"' && vanBan[i + 1] === '"') { o += '"'; i++; }
      else if (c === '"') trongNgoac = false;
      else o += c;
    } else if (c === '"' && o === '') trongNgoac = true;
    else if (c === ngan) { hang.push(o); o = ''; }
    else if (c === '\n') { hang.push(o); bang.push(hang); hang = []; o = ''; }
    else if (c !== '\r') o += c;
  }
  if (o || hang.length) { hang.push(o); bang.push(hang); }
  return bang.map(h => h.map(x => x.trim())).filter(h => h.some(Boolean));
}

// Cột: tiếng Anh, nghĩa tiếng Việt, phiên âm, ví dụ, dịch ví dụ
export function docCSV(vanBan) {
  const bang = tachCSV(vanBan);
  if (bang.length && /^(tiếng anh|từ|english|word|từ tiếng anh)$/i.test(bang[0][0])) bang.shift();
  const tu = [];
  let boQua = 0;
  for (const [en = '', vi = '', ipa = '', vd = '', dich = ''] of bang) {
    if (en && vi) tu.push(taoTuRieng({ en, vi, ipa, vd, dich }));
    else boQua++;
  }
  return { tu, boQua };
}
