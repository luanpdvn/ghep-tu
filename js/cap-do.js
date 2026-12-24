// Chia từ và câu thành các cấp độ, và quy tắc của ba kiểu chơi: điền từ, điền vào câu, ghép câu.
// Không đụng tới giao diện để kiểm thử được.
import { TU_CO_SAN, CHU_DE } from './tu-vung.js';
import { tron, trungNghia } from './hoc.js';
import { giaiCau } from './ngu-phap.js';
import boCau from '../du-lieu/cau.js';

export const TRINH_DO = ['Cơ bản', 'Sơ cấp', 'Trung cấp', 'Nâng cao'];
export const KIEU = {
  ghep: { ten: 'Ghép từ', ta: 'Nối từ với nghĩa' },
  dien: { ten: 'Điền từ', ta: 'Xem nghĩa, điền chữ cái' },
  'dien-cau': { ten: 'Điền vào câu', ta: 'Chọn từ cho chỗ trống' },
  'ghep-cau': { ten: 'Ghép câu', ta: 'Xếp các từ thành câu' },
};
export const MOI_CAP = 10;   // số từ hoặc số câu trong một cấp

export function docBoCau(vanBan) {
  const bai = [];
  for (const dong of vanBan.split('\n')) {
    const s = dong.trim();
    if (!s) continue;
    if (s.startsWith('#')) {
      const [trinhDo, ten, chung] = s.slice(1).split('|').map(x => x.trim());
      bai.push({ trinhDo: TRINH_DO.indexOf(trinhDo), ten, chung, muc: [] });
      continue;
    }
    const [cau, dich, sai, giai] = s.split('|').map(x => x.trim());
    const [, truoc, dapAn, sau] = cau.match(/^(.*)\[(.+)\](.*)$/);
    bai.at(-1).muc.push({ id: truoc + dapAn + sau, cau: truoc + dapAn + sau, dich, truoc, dapAn, sau, sai: sai.split(',').map(x => x.trim()), giai });
  }
  return bai;
}
export const BAI = docBoCau(boCau);

// Câu ví dụ của một từ: khoét từ đó ra làm chỗ trống, kể cả khi từ đã thêm s, es hoặc ed.
const BAT_QUY_TAC = { get: 'got' };
export function cauCuaTu(t) {
  const goc = t.en.toLowerCase().replace(/[^a-z ]/g, '\\$&');
  const tim = dang => ` ${t.vd} `.match(new RegExp(`(?<![a-z'-])(?:${dang})(?![a-z'-])`, 'i'));
  const m = tim(goc) ?? tim(`${goc}(?:s|es|ed|d)|${BAT_QUY_TAC[t.en] ?? goc}`);
  const dapAn = m[0], vt = m.index - 1, truoc = t.vd.slice(0, vt), sau = t.vd.slice(vt + dapAn.length), d = dapAn.toLowerCase();
  const bien = d === t.en.toLowerCase() ? ''
    : d.endsWith('ed') || BAT_QUY_TAC[t.en] ? (/\b(are|is) (not )?$/.test(truoc) ? 'cột 3' : 'quá khứ')
      : /\b(she|he|everyone) $/i.test(truoc) && !/s$/.test(t.en) && /^(teach|earn|make|lead)$/.test(t.en) ? 'đi với he, she, it' : 'số nhiều';
  return { id: t.vd, cau: t.vd, dich: t.dich, tu: t, truoc, dapAn, sau, np: giaiCau(t.vd),
    giai: `${t.en}${t.ipa ? ` /${t.ipa}/` : ''}: ${t.vi}.${bien ? ` Trong câu, ${t.en} đổi thành ${d} (dạng ${bien}).` : ''}` };
}

// Chủ đề mở rộng có tên trình độ đứng trước, ví dụ "Sơ cấp: Cảm xúc"; 20 chủ đề gốc là cơ bản.
export const trinhDoCua = chuDe => Math.max(0, TRINH_DO.indexOf(chuDe.split(': ')[0]));
export const tenChuDe = chuDe => (trinhDoCua(chuDe) ? chuDe.slice(chuDe.indexOf(': ') + 2) : chuDe);
// Trước bản 15, từ mở rộng nằm trong các nhóm "Mở rộng 1" đến "Mở rộng 18".
// Ai đã tắt hết nhóm cũ của một trình độ thì các chủ đề mới của trình độ đó cũng tắt.
export function doiChuDeCu(tat) {
  if (!tat.some(c => c.startsWith('Mở rộng '))) return tat;
  const tatHet = [[1, 4], [5, 10], [11, 18]].map(([a, b]) => Array.from({ length: b - a + 1 }, (_, i) => `Mở rộng ${a + i}`).every(c => tat.includes(c)));
  return [...tat.filter(c => !c.startsWith('Mở rộng ')), ...CHU_DE.filter(c => tatHet[trinhDoCua(c) - 1])];
}
const theoChuDe = new Map(CHU_DE.map(c => [c, []]));
for (const t of TU_CO_SAN) theoChuDe.get(t.chuDe).push(t);

const nho = {};
// Danh sách cấp của một kiểu chơi, đánh số liền từ 1.
export function dsCap(kieu) {
  if (nho[kieu]) return nho[kieu];
  const cauHoi = kieu === 'dien-cau' || kieu === 'ghep-cau', ds = [];
  if (cauHoi) for (const b of BAI) ds.push({ id: `bai/${b.ten}`, trinhDo: b.trinhDo, nhom: 'Bài học về câu', ten: b.ten, chung: b.chung, muc: b.muc });
  for (const [chuDe, tu] of theoChuDe) {
    // Cấp câu số n dùng đúng 10 từ của cấp ghép từ số n.
    if (cauHoi && !tu[0].vd) continue;
    const muc = cauHoi ? tu.map(cauCuaTu) : tu;
    // Phần lẻ cuối chủ đề nhập vào cấp trước nếu quá ngắn.
    const so = Math.max(1, Math.round(muc.length / MOI_CAP));
    for (let i = 0; i < so; i++) {
      ds.push({ id: `${chuDe}/${i + 1}`, trinhDo: trinhDoCua(chuDe), nhom: tenChuDe(chuDe), chuDe, muc: muc.slice(i * MOI_CAP, i === so - 1 ? undefined : (i + 1) * MOI_CAP) });
    }
  }
  ds.sort((a, b) => a.trinhDo - b.trinhDo);      // sắp xếp ổn định nên giữ thứ tự trong trình độ
  ds.forEach((c, i) => { c.so = i + 1; });
  return (nho[kieu] = ds);
}
export const timCap = (kieu, id) => dsCap(kieu).find(c => c.id === id);

/* ---------- Đường học ---------- */
// Mỗi chặng gồm khoảng 50 từ cùng chủ đề, chia thành nhóm 10 từ. Mỗi nhóm học lần lượt theo THU_TU, cùng một bộ từ;
// nhóm chưa có câu ví dụ thì chỉ có ghép từ và điền từ.
// Các bài ngữ pháp rải đều trong từng trình độ. Bài trên đường học chính là các cấp ở trên nên dùng chung sao.
const THU_TU = ['ghep', 'dien', 'ghep-cau', 'dien-cau'];
const TU_MOI_CHANG = 5;      // số bài ghép từ mỗi chặng
let changNho = null;
export function dsChang() {
  if (changNho) return changNho;
  const ds = [], theoNhom = dsCap('ghep').reduce((m, c) => m.set(c.chuDe, [...(m.get(c.chuDe) ?? []), c]), new Map());
  for (const caps of theoNhom.values()) {
    const so = Math.max(1, Math.round(caps.length / TU_MOI_CHANG));   // chia đều để không có chặng quá ngắn
    for (let i = 0; i < so; i++) {
      const phan = caps.slice(Math.round(i * caps.length / so), Math.round((i + 1) * caps.length / so));
      ds.push({
        ten: so === 1 ? phan[0].nhom : `${phan[0].nhom}, phần ${i + 1}`, trinhDo: phan[0].trinhDo,
        bai: phan.flatMap((c, k) => THU_TU.map(kieu => ({ kieu, cap: timCap(kieu, c.id), nhom: k + 1 })).filter(b => b.cap)),
      });
    }
  }
  TRINH_DO.forEach((_, t) => {
    const chang = ds.filter(c => c.trinhDo === t), bai = BAI.filter(b => b.trinhDo === t);
    bai.forEach((b, j) => {
      const c = chang[Math.floor(j * chang.length / bai.length)], id = `bai/${b.ten}`;
      c.bai.splice(4, 0, { kieu: 'dien-cau', cap: timCap('dien-cau', id) });
      c.bai.push({ kieu: 'ghep-cau', cap: timCap('ghep-cau', id) });
    });
  });
  ds.forEach((c, i) => { c.i = i; });
  return (changNho = ds);
}
export const saoBai = (tt, b) => saoCua(tt, b.kieu, b.cap.id);
export const daQuaChang = (tt, c) => c.bai.filter(b => saoBai(tt, b)).length;

/* ---------- Sao và tiến độ từng cấp ---------- */
export const tinhSao = (soSai, tong) => (soSai === 0 ? 3 : soSai <= tong * .3 ? 2 : 1);
export const saoCua = (tt, kieu, id) => tt.cap[`${kieu}:${id}`] ?? 0;
export function ghiSao(tt, kieu, id, sao) {
  const k = `${kieu}:${id}`;
  tt.cap[k] = Math.max(tt.cap[k] ?? 0, sao);   // chơi lại không làm mất sao cũ
}
// Cấp đầu tiên chưa qua; trinhDo bỏ trống thì tìm trong mọi trình độ.
export const capChuaQua = (tt, kieu, trinhDo) =>
  dsCap(kieu).find(c => (trinhDo === undefined || c.trinhDo === trinhDo) && !saoCua(tt, kieu, c.id));

/* ---------- Một lượt làm bài ---------- */
export const tachTu = cau => cau.split(/\s+/).filter(Boolean);

// Trộn sao cho không trùng ngay thứ tự đúng.
function tronKhac(ds, rnd) {
  let kq = ds;
  for (let i = 0; i < 20 && kq.every((x, k) => x === ds[k]); i++) kq = tron(ds, rnd);
  return kq;
}
function saiTheoChuDe(muc, rnd) {
  const hoa = /^[A-Z]/.test(muc.dapAn) && !/^[A-Z]/.test(muc.tu.en);
  const ds = [];
  for (const t of tron(theoChuDe.get(muc.tu.chuDe), rnd)) {
    if (ds.length === 3) break;
    if ([muc.tu, ...ds].some(x => trungNghia(x, t))) continue;
    ds.push(t);
  }
  return ds.map(t => (hoa ? t.en[0].toUpperCase() + t.en.slice(1) : t.en));
}

export class LamBai {
  constructor(kieu, dsMuc, rnd = Math.random) {
    this.kieu = kieu; this.rnd = rnd;
    this.hang = kieu === 'dien' || dsMuc[0].tu || dsMuc[0].goc ? tron(dsMuc, rnd) : [...dsMuc];   // bài ngữ pháp giữ thứ tự soạn
    this.tong = dsMuc.length;
    this.xong = 0;
    this.sai = new Set();
    this.moCau();
  }
  get hetMan() { return this.xong === this.tong; }
  get muc() { return this.hang[0]; }

  moCau() {
    const m = this.muc;
    this.kq = null;                                // null: đang làm; true/false: đã chấm
    if (!m) return;
    if (this.kieu === 'dien') {
      this.o = [...m.en].map(c => ({ c, trong: /\p{L}|\d/u.test(c) }));   // dấu cách, gạch nối cho sẵn
      this.manh = tronKhac(this.o.filter(x => x.trong).map(x => x.c), this.rnd).map(c => ({ c, dung: false }));
      this.loi = 0;
    } else if (this.kieu === 'dien-cau') {
      this.chon = m.thuTu ?? tron([m.dapAn, ...(m.sai ?? saiTheoChuDe(m, this.rnd))], this.rnd);
    } else {
      this.manh = tronKhac(tachTu(m.cau), this.rnd);
      this.xep = [];                               // số thứ tự các mảnh đã đặt
    }
  }

  // Điền từ: đặt một chữ cái vào ô trống kế tiếp.
  dat(i) {
    const o = this.o.find(x => x.trong), p = this.manh[i];
    if (this.kq !== null || p.dung) return null;
    if (o.c !== p.c) {
      if (++this.loi > 1) this.sai.add(this.muc.id);   // lỡ tay một lần thì bỏ qua
      return false;
    }
    p.dung = true; o.trong = false;
    if (!this.o.some(x => x.trong)) { this.kq = true; this.xong++; }
    return true;
  }
  goiY() {
    const o = this.o.find(x => x.trong);
    this.sai.add(this.muc.id);
    return this.dat(this.manh.findIndex(p => !p.dung && p.c === o.c));
  }

  // Điền vào câu và ghép câu: chấm một lần, sai thì câu đó quay lại ở cuối.
  cham(traLoi) {
    if (this.kq !== null) return null;
    const m = this.muc;
    this.kq = this.kieu === 'dien-cau' ? traLoi === m.dapAn : this.xep.map(i => this.manh[i]).join(' ') === tachTu(m.cau).join(' ');
    this.kq ? this.xong++ : this.sai.add(m.id);
    return this.kq;
  }
  tiep() {
    const m = this.hang.shift();
    if (!this.kq) this.hang.push(m);
    this.moCau();
  }
}
