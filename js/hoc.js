// Quy tắc học: chọn từ mới, lịch ôn, ghép cặp. Không đụng tới giao diện để kiểm thử được.
export const KHOANG_ON = [1, 3, 7, 14, 30]; // số ngày chờ sau mỗi lần nhớ đúng
export const BAC_THUOC = 4;                 // từ bậc này trở lên coi là đã thuộc

export const MAC_DINH = {
  tuMoi: 10,          // số từ mới mỗi ngày
  kieuCap: 'co-dinh', // hoặc 'ngau-nhien'
  soCap: 10, capMin: 8, capMax: 20,
  capHien: 5,         // số cặp cùng hiện trên màn hình
  thuTu: 'chu-de',    // hoặc 'tron'
  tatChuDe: [],       // chủ đề không học
  nguon: 'tat-ca',    // chơi tự do lấy từ: 'tat-ca' hoặc 'da-hoc'
  docTu: true, tiengDong: true,
};

export const trangThaiMoi = () => ({
  phienBan: 1, caiDat: { ...MAC_DINH }, tienDo: {}, tuRieng: [], homNay: null, lichSu: {},
});

export function ngayChuoi(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export function congNgay(ngay, n) {
  const [y, m, d] = ngay.split('-').map(Number);
  return ngayChuoi(new Date(y, m - 1, d + n));
}

export function tron(mang, rnd = Math.random) {
  const a = [...mang];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* ---------- Từ mới và lịch ôn ---------- */
export function chonTuMoi(tt, tatCa, soLuong) {
  const tat = new Set(tt.caiDat.tatChuDe);
  const chua = tatCa.filter(t => !tt.tienDo[t.id] && !tat.has(t.chuDe));
  const xep = tt.caiDat.thuTu === 'tron' ? tron(chua) : chua;
  return xep.slice(0, soLuong).map(t => t.id);
}

// Danh sách từ mới được chốt một lần mỗi ngày, thoát ra vào lại không bị đổi.
export function chuanBiHomNay(tt, tatCa, ngay) {
  if (tt.homNay?.ngay !== ngay) {
    tt.homNay = { ngay, tuMoi: chonTuMoi(tt, tatCa, tt.caiDat.tuMoi) };
  }
  return tt.homNay;
}
// Gọi khi đổi số từ mới hoặc chủ đề: giữ các từ đã học hôm nay, chọn lại phần còn lại.
export function chonLaiHomNay(tt, tatCa, ngay) {
  chuanBiHomNay(tt, tatCa, ngay);
  const daHoc = tt.homNay.tuMoi.filter(id => tt.tienDo[id]);
  tt.homNay.tuMoi = [...daHoc, ...chonTuMoi(tt, tatCa, Math.max(0, tt.caiDat.tuMoi - daHoc.length))];
}
export function themTuMoi(tt, tatCa, soLuong) {
  const them = chonTuMoi(tt, tatCa, soLuong);
  tt.homNay.tuMoi.push(...them);
  return them.length;
}

export function tuCanOn(tt, tatCa, ngay) {
  return tatCa.filter(t => tt.tienDo[t.id]?.han <= ngay)
    .sort((a, b) => (tt.tienDo[a.id].han < tt.tienDo[b.id].han ? -1 : tt.tienDo[a.id].han > tt.tienDo[b.id].han ? 1 : 0));
}

// che: 'moi' | 'on' | 'tu-do'
export function ghiKetQua(tt, id, dung, che, ngay) {
  const ls = (tt.lichSu[ngay] ??= { moi: 0, on: 0, cap: 0 });
  ls.cap++;
  let p = tt.tienDo[id];
  if (!p) {
    if (che !== 'moi') return;           // chơi tự do với từ chưa học: không ghi tiến độ
    p = tt.tienDo[id] = { bac: 0, han: congNgay(ngay, 1), sai: dung ? 0 : 1, tu: ngay };
    ls.moi++;
    return;
  }
  if (!dung) { p.sai++; p.bac = 0; p.han = congNgay(ngay, 1); }
  else if (che === 'on' && p.han <= ngay) {
    p.bac = Math.min(p.bac + 1, KHOANG_ON.length);
    p.han = congNgay(ngay, KHOANG_ON[Math.min(p.bac, KHOANG_ON.length - 1)]);
  }
  if (che === 'on') ls.on++;
}

export function chuoiNgay(tt, ngay) {
  let d = tt.lichSu[ngay]?.cap ? ngay : congNgay(ngay, -1), n = 0;
  while (tt.lichSu[d]?.cap) { n++; d = congNgay(d, -1); }
  return n;
}

export function soCapMan(cd, rnd = Math.random) {
  if (cd.kieuCap !== 'ngau-nhien') return cd.soCap;
  const [a, b] = [Math.min(cd.capMin, cd.capMax), Math.max(cd.capMin, cd.capMax)];
  return a + Math.floor(rnd() * (b - a + 1));
}

/* ---------- Ghép cặp ---------- */
const nghia = t => t.vi.replace(/\([^)]*\)/g, '').split(/[,;/]/).map(x => x.trim().toLowerCase()).filter(Boolean);
export function trungNghia(a, b) {
  if (a.en.toLowerCase() === b.en.toLowerCase()) return true;
  const na = nghia(a);
  return nghia(b).some(x => na.includes(x));
}

export class ManChoi {
  constructor(dsTu, soO, rnd = Math.random) {
    this.rnd = rnd;
    this.hang = tron(dsTu, rnd);
    this.tong = this.hang.length;
    this.xong = 0;
    this.sai = new Set();
    this.lanSai = 0;
    const n = Math.min(soO, this.tong);
    this.trai = Array(n).fill(null);
    this.phai = Array(n).fill(null);
    this.lapDay();
  }
  get dangHien() { return this.trai.filter(Boolean); }
  get hetMan() { return this.xong === this.tong; }

  // Đưa cặp mới vào các ô trống. Chờ có từ 2 ô trống để cặp mới không lộ ngay đáp án.
  lapDay() {
    const trong = this.trai.filter(t => !t).length;
    if (!this.hang.length || (trong < 2 && this.dangHien.length)) return [];
    const them = [];
    while (them.length < trong) {
      const co = [...this.dangHien, ...them];
      const i = this.hang.findIndex(t => !co.some(c => trungNghia(c, t)));
      if (i < 0) break;
      them.push(this.hang.splice(i, 1)[0]);
    }
    for (const cot of [this.trai, this.phai]) {
      const o = tron(cot.flatMap((t, i) => (t ? [] : [i])), this.rnd);
      them.forEach((t, k) => { cot[o[k]] = t; });
    }
    return them;
  }

  // Từ được chạm trước là từ đang được hỏi, nên lỗi tính cho từ đó.
  ghep(idTruoc, idSau) {
    if (idTruoc !== idSau) { this.sai.add(idTruoc); this.lanSai++; return { dung: false }; }
    this.trai = this.trai.map(t => (t?.id === idTruoc ? null : t));
    this.phai = this.phai.map(t => (t?.id === idTruoc ? null : t));
    this.xong++;
    return { dung: true, tungSai: this.sai.has(idTruoc) };
  }
}

/* ---------- Sao lưu ---------- */
export function kiemTraSaoLuu(o) {
  const laDT = x => x && typeof x === 'object' && !Array.isArray(x);
  if (!laDT(o) || o.phienBan !== 1 || !laDT(o.tienDo) || !laDT(o.lichSu) || !Array.isArray(o.tuRieng)) return null;
  const so = (x, a, b, md) => (Number.isInteger(x) && x >= a && x <= b ? x : md);
  const laNgay = x => /^\d{4}-\d\d-\d\d$/.test(x);
  const m = trangThaiMoi(), c = laDT(o.caiDat) ? o.caiDat : {}, d = MAC_DINH;
  m.caiDat = {
    tuMoi: so(c.tuMoi, 1, 100, d.tuMoi),
    kieuCap: c.kieuCap === 'ngau-nhien' ? 'ngau-nhien' : 'co-dinh',
    soCap: so(c.soCap, 2, 200, d.soCap), capMin: so(c.capMin, 2, 200, d.capMin), capMax: so(c.capMax, 2, 200, d.capMax),
    capHien: so(c.capHien, 4, 6, d.capHien),
    thuTu: c.thuTu === 'tron' ? 'tron' : 'chu-de',
    tatChuDe: Array.isArray(c.tatChuDe) ? c.tatChuDe.filter(x => typeof x === 'string') : [],
    nguon: c.nguon === 'da-hoc' ? 'da-hoc' : 'tat-ca',
    docTu: c.docTu !== false, tiengDong: c.tiengDong !== false,
  };
  for (const [id, p] of Object.entries(o.tienDo)) {
    if (laDT(p) && laNgay(p.han)) m.tienDo[id] = { bac: so(p.bac, 0, 5, 0), han: p.han, sai: so(p.sai, 0, 1e6, 0), tu: laNgay(p.tu) ? p.tu : p.han };
  }
  for (const [n, l] of Object.entries(o.lichSu)) {
    if (laNgay(n) && laDT(l)) m.lichSu[n] = { moi: so(l.moi, 0, 1e6, 0), on: so(l.on, 0, 1e6, 0), cap: so(l.cap, 0, 1e6, 0) };
  }
  m.tuRieng = o.tuRieng.filter(t => laDT(t) && ['id', 'en', 'vi', 'ipa', 'vd', 'dich', 'chuDe'].every(k => typeof t[k] === 'string'));
  if (laDT(o.homNay) && laNgay(o.homNay.ngay) && Array.isArray(o.homNay.tuMoi)) {
    m.homNay = { ngay: o.homNay.ngay, tuMoi: o.homNay.tuMoi.filter(x => typeof x === 'string') };
  }
  return m;
}
