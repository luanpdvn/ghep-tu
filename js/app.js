import { TU_CO_SAN, CHU_DE, CHU_DE_RIENG, taoTuRieng, docCSV } from './tu-vung.js';
import * as H from './hoc.js';
import * as C from './cap-do.js';
import { CONG_THUC, NHOM_CONG_THUC, timCongThuc } from './ngu-phap.js';
import { BAI_DONG_TU, TEN_CONG_THUC, moBaiDongTu } from './dong-tu.js';
import { THI, TRON, CAP_LUYEN, taoBaiLuyen, maSao } from './luyen-thi.js';
import { doc as docGiong, ngungDoc, docSau, keuCham, keuDung, keuSai, nhacChucMung, ngungNhac, giuLoa, loaChay, coGiong } from './am-thanh.js';
import { banPhao } from './phao-giay.js';

const $ = s => document.querySelector(s);
const man = $('#man');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const KHOA = 'ghep-tu';
const BAN = 15;   // luôn bằng số trong sw.js
const homNay = () => H.ngayChuoi();

/* ---------- Lưu trên máy ---------- */
let tt = H.trangThaiMoi();
try {
  const luuCu = localStorage.getItem(KHOA);
  if (luuCu) {
    let doc = null;
    try { doc = H.kiemTraSaoLuu(JSON.parse(luuCu)); } catch { /* dữ liệu hỏng, xử lý bên dưới */ }
    if (doc) { tt = doc; tt.caiDat.tatChuDe = C.doiChuDeCu(tt.caiDat.tatChuDe); }
    else localStorage.setItem(KHOA + '-hong', luuCu);
  }
} catch { /* trình duyệt chặn lưu, sẽ báo khi lưu */ }
function luu() {
  try { localStorage.setItem(KHOA, JSON.stringify(tt)); return true; }
  catch { bao('Không lưu được tiến độ. Hãy giải phóng bộ nhớ máy hoặc tắt chế độ duyệt riêng tư.'); return false; }
}

// Có 10.000 từ nên danh sách và bảng tra chỉ dựng lại khi từ riêng thay đổi.
let khoNho = {};
function khoTu() {
  if (khoNho.rieng !== tt.tuRieng || khoNho.so !== tt.tuRieng.length) {
    const ds = [...tt.tuRieng, ...TU_CO_SAN];
    khoNho = { rieng: tt.tuRieng, so: tt.tuRieng.length, ds, bang: new Map(ds.map(t => [t.id, t])) };
  }
  return khoNho;
}
const tatCa = () => khoTu().ds;
const timTu = id => khoTu().bang.get(id);
const chuDeDS = () => (tt.tuRieng.length ? [CHU_DE_RIENG, ...CHU_DE] : CHU_DE);

/* ---------- Thông báo, hộp hỏi ---------- */
let henBao;
function bao(chu, nut) {
  const b = $('#bao');
  b.innerHTML = `<span>${esc(chu)}</span>${nut ? `<button data-lam="${nut.lam}">${esc(nut.chu)}</button>` : ''}`;
  b.classList.add('hien');
  clearTimeout(henBao);
  if (!nut) henBao = setTimeout(() => b.classList.remove('hien'), 3500);
}
function hoi(tieuDe, noiDung, nut) {
  const d = $('#hoi');
  d.innerHTML = `<form method="dialog"><h2>${esc(tieuDe)}</h2><p>${esc(noiDung)}</p>
    <div class="hai-nut"><button value="khong" class="nut phu">Hủy</button><button value="co" class="nut">${esc(nut)}</button></div></form>`;
  d.returnValue = '';
  d.showModal();
  return new Promise(r => d.addEventListener('close', () => r(d.returnValue === 'co'), { once: true }));
}

/* ---------- Cập nhật app ---------- */
let banMoi = null, dangKy = null, dangXem = false;
function coBanMoi(sw) {
  banMoi = sw;
  if (dangXem) return doiBan();               // người dùng vừa chạm nút cập nhật
  if (trang === 'nha' || trang === 'cai-dat') ve(true);
}
function doiBan() {
  dangXem = false;
  bao('Đang chuyển sang bản mới…');
  banMoi.postMessage('dung-ban-moi');         // xong thì app tự nạp lại
}
async function capNhat() {
  if (banMoi) return doiBan();
  if (!dangKy) return location.reload();
  if (dangXem) return;
  dangXem = true;
  bao('Đang kiểm tra bản mới…');
  try { await dangKy.update(); }
  catch { dangXem = false; return bao('Không kiểm tra được. Hãy kết nối mạng rồi thử lại.'); }
  if (banMoi || !dangXem) return;
  const sw = dangKy.installing;
  if (!sw) { dangXem = false; return bao(`Bạn đang dùng bản mới nhất (bản ${BAN}).`); }
  bao('Đang tải bản mới…');
  sw.addEventListener('statechange', () => {
    if (sw.state === 'redundant' && dangXem) { dangXem = false; bao('Tải bản mới chưa xong. Hãy thử lại khi mạng ổn định.'); }
  });
}

/* ---------- Biểu tượng ---------- */
const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const BT = {
  nha: svg('<path d="M4 11.5 12 5l8 6.5V20h-5.5v-5h-5v5H4z"/>'),
  sach: svg('<path d="M12 6.5C10 5 7 4.500 4 5v13c3-.5 6 0 8 1.500 2-1.500 5-2 8-1.500V5c-3-.5-6 0-8 1.500zM12 6.500V19.500"/>'),
  cot: svg('<path d="M5 20v-7M12 20V5M19 20V10"/>'),
  chinh: svg('<path d="M4 8h9M19 8h1M4 16h1M11 16h9"/><circle cx="16" cy="8" r="2.600"/><circle cx="8" cy="16" r="2.600"/>'),
  loa: svg('<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>'),
  xoay: svg('<path d="M19.500 12a7.500 7.500 0 1 1-2.200-5.300L19.500 9M19.500 4v5h-5"/>'),
  duong: svg('<path d="M7 20h8a3.500 3.500 0 0 0 0-7H9a3.500 3.500 0 0 1 0-7h8"/><circle cx="5" cy="20" r="1.600"/><circle cx="19" cy="6" r="1.600"/>'),
  lich: svg('<path d="M5 7h14v13H5zM5 11h14M9 4v4M15 4v4"/>'),
  lua: svg('<path d="M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-2 1-3.500 2-4.500.500 1.500 1 2 2 2.500 0-4 0-6 2-9z"/>'),
  ds: svg('<path d="M9 6h11M9 12h11M9 18h11M4.500 6h.010M4.500 12h.010M4.500 18h.010"/>'),
  cup: svg('<path d="M8 4h8v6a4 4 0 0 1-8 0zM8 6H4.500c0 3 1.500 4.500 3.500 4.500M16 6h3.500c0 3-1.500 4.500-3.500 4.500M12 14v3M8.500 20h7M10 17h4v3h-4z"/>'),
  ghep: svg('<path d="M4 8h5a2.300 2.300 0 1 1 4.500 0H18v4.500a2.300 2.300 0 1 1 0 4.500v3H4z"/>'),
  dien: svg('<path d="M4 18 8 6l4 12M5.300 14h5.400M15 18h6"/>'),
  'dien-cau': svg('<path d="M3 20h18M15 4l4 4-8 8H7v-4z"/>'),
  'ghep-cau': svg('<rect x="3" y="5" width="8" height="6" rx="1.500"/><rect x="13.500" y="5" width="7.500" height="6" rx="1.500"/><rect x="3" y="13.500" width="12" height="6" rx="1.500"/>'),
  dong: svg('<path d="M6 6l12 12M18 6 6 18"/>'),
  toi: svg('<path d="M9.500 5.500 16 12l-6.500 6.500"/>'),
  lui: svg('<path d="M14.500 5.500 8 12l6.500 6.500"/>'),
  sao: svg('<path d="m12 4 2.400 5.200 5.600.700-4.100 3.900 1.100 5.600-5-2.800-5 2.800 1.100-5.600L4 9.900l5.600-.700z"/>'),
  xong: svg('<path d="m5 12.500 4.500 4.500L19 7.500"/>'),
};

/* ---------- Điều hướng ---------- */
const TAB = [['nha', 'Học', 'duong'], ['ngay', 'Hằng ngày', 'lich'], ['tu', 'Từ vựng', 'sach'], ['tien-do', 'Tiến độ', 'cot'], ['cai-dat', 'Cài đặt', 'chinh']];
let trang = 'nha', chuDeMo = null, tim = '', phien = null;

function ve(giuCuon = false) {
  if ($('#hoi').open) $('#hoi').close();
  const anTab = ['the', 'choi', 'lam', 'ket-qua', 'cap', 'chang', 'cong-thuc', 'dong-tu', 'luyen'].includes(trang);
  document.body.classList.toggle('toan-man', anTab);
  $('#tab').hidden = anTab;
  $('#tab').innerHTML = TAB.map(([id, ten, bt]) =>
    `<button data-lam="tab" data-x="${id}" ${trang === id ? 'aria-current="page"' : ''}>${BT[bt]}<span>${ten}</span>${id === 'ngay' && H.tuCanOn(tt, tatCa(), homNay()).length ? '<i class="cham-do" role="img" aria-label="có từ cần ôn"></i>' : ''}</button>`).join('');
  man.className = 'trang-' + trang;
  man.innerHTML = { nha: veDuong, chang: veDsChang, 'cong-thuc': veCongThuc, 'dong-tu': veDongTu, luyen: veLuyen, ngay: veNha, the: veThe, choi: veChoi, cap: veCap, lam: veLam, 'ket-qua': veKetQua, tu: veTu, 'tien-do': veTienDo, 'cai-dat': veCaiDat }[trang]();
  if (!giuCuon) window.scrollTo(0, 0);
}
function den(t) {
  ngungDoc(); ngungNhac(); $('#phao')?.remove();
  trang = t; ve(); if (t === 'nha') toiBaiNay(); }

/* ---------- Đường học ---------- */
const LECH = [0, 42, 68, 42, 0, -42, -68, -42];     // độ lệch ngang của từng nút, tạo đường ngoằn ngoèo
const changNay = () => C.dsChang()[Math.min(tt.caiDat.chang, C.dsChang().length - 1)];
const toiBaiNay = () => $('.bai.nay')?.scrollIntoView({ block: 'center' });
// Nhân vật của app: một mảnh ghép
const NHAN_VAT = `<svg class="nhan-vat" viewBox="0 0 120 130" aria-hidden="true"><ellipse cx="58" cy="122" rx="38" ry="6" class="bong"/>
  <path class="than" d="M22 34h23a14 14 0 1 1 26 0h23v24a14 14 0 1 1 0 26v26a8 8 0 0 1-8 8H30a8 8 0 0 1-8-8z"/>
  <path class="ria" d="M22 102v8a8 8 0 0 0 8 8h56a8 8 0 0 0 8-8v-8a8 8 0 0 1-8 8H30a8 8 0 0 1-8-8z"/>
  <circle cx="45" cy="62" r="10" fill="#fff"/><circle cx="71" cy="62" r="10" fill="#fff"/><circle cx="47" cy="63" r="5" fill="#14213D"/><circle cx="69" cy="63" r="5" fill="#14213D"/>
  <path d="M46 80q12 13 24 0z" fill="#14213D"/><path d="M52 84.500q6 4 12 0" stroke="#FF7C93" stroke-width="3" fill="none"/>
  <circle cx="33" cy="76" r="4.500" fill="#fff" opacity=".35"/><circle cx="83" cy="76" r="4.500" fill="#fff" opacity=".35"/></svg>`;
const tenBai = b => (b.cap.ten ? b.cap.ten : C.KIEU[b.kieu].ten);

function veDuong() {
  const c = changNay(), ds = C.dsChang(), qua = C.daQuaChang(tt, c), het = qua === c.bai.length;
  const nay = c.bai.findIndex(b => !C.saoBai(tt, b));
  const sao = Object.values(tt.cap).reduce((s, x) => s + x, 0), hoc = Object.keys(tt.tienDo).length, chuoi = H.chuoiNgay(tt, homNay());
  const so = (bt, n, ten, lop) => `<span class="${lop}" role="img" aria-label="${n} ${ten}">${BT[bt]}<b>${n}</b></span>`;
  const lech = k => `style="--x:${LECH[k % LECH.length]}px"`;
  return `
  <div class="dau-duong">${so('lua', chuoi, 'ngày học liên tiếp', chuoi ? 'lua co' : 'lua')}${so('sao', sao, 'sao', 'vang')}${so('sach', hoc, 'từ đã học', 'xanh')}
    <button class="nut-cap-nhat ${banMoi ? 'co' : ''}" data-lam="cap-nhat">${BT.xoay}${banMoi ? 'Có bản mới' : 'Cập nhật'}</button></div>
  <button class="nut-ct" data-lam="cong-thuc">${BT.sach}<span>Công thức các thì và mẫu câu</span>${BT.toi}</button>
  <button class="nut-ct" data-lam="luyen">${BT['dien-cau']}<span>Luyện chia động từ, 4 cấp độ</span>${BT.toi}</button>
  <div class="mau">
  <button class="bang" data-lam="ds-chang"><span><small>${C.TRINH_DO[c.trinhDo]}, chặng ${c.i + 1}</small><strong>${esc(c.ten)}</strong></span><i aria-label="Chọn chặng khác" role="img">${BT.ds}</i></button>
  <ol class="duong">${c.bai.map((b, k) => {
    const s = C.saoBai(tt, b), dau = b.nhom && b.kieu === 'ghep', tu = c.bai.filter(x => x.kieu === 'ghep' && x.nhom < b.nhom).reduce((n, x) => n + x.cap.muc.length, 0);
    return `${dau ? `<li class="moc"><span>Nhóm ${b.nhom}: từ ${tu + 1}–${tu + b.cap.muc.length}</span></li>` : b.cap.ten && b.kieu === 'dien-cau' ? '<li class="moc"><span>Ngữ pháp</span></li>' : ''}<li class="bai ${s ? 'qua' : ''} ${k === nay ? 'nay' : ''}" ${lech(k)}>${k === nay ? `<em data-lam="mo-bai" data-x="${k}" aria-hidden="true">${qua ? 'Tiếp tục' : 'Bắt đầu'}</em>` : ''}
      <button data-lam="mo-bai" data-x="${k}" aria-label="Bài ${k + 1}, ${esc(tenBai(b))}${s ? `, ${s} sao` : ', chưa học'}">${b.cap.ten ? BT.sach : BT[b.kieu]}</button>${s ? veSao(s) : ''}<span class="ten-bai" aria-hidden="true">${b.cap.ten ? 'Ngữ pháp' : C.KIEU[b.kieu].ten}</span>
      ${k % 8 === 2 ? `<div class="ban-duong trai">${NHAN_VAT}</div>` : k % 8 === 6 ? `<div class="ban-duong phai">${NHAN_VAT}</div>` : ''}</li>`;
  }).join('')}
    <li class="bai cup ${het ? 'qua' : ''}" ${lech(c.bai.length)}><button data-lam="cup" aria-label="Cúp của chặng, ${het ? 'đã nhận' : 'chưa nhận'}">${BT.cup}</button></li></ol>
  </div>
  <div class="hai-nut chuyen">${c.i ? `<button class="nut phu" data-lam="toi-chang" data-x="${c.i - 1}">Chặng ${c.i}</button>` : ''}${ds[c.i + 1] ? `<button class="nut ${het ? '' : 'phu'}" data-lam="toi-chang" data-x="${c.i + 1}">Chặng ${c.i + 2}</button>` : ''}</div>
  ${laIOS && !daCaiApp() ? '<p class="ghi"><strong>Cài vào iPhone:</strong> trong Safari, chạm nút Chia sẻ, chọn “Thêm vào MH chính”, rồi mở app từ biểu tượng vừa tạo. Hãy cài trước khi học, vì tiến độ ở Safari không chuyển sang app.</p>' : ''}`;
}
function moBai(k) {
  const b = changNay().bai[k], s = C.saoBai(tt, b), d = $('#hoi'), cau = b.kieu.includes('cau');
  const moTa = b.cap.ten ? b.cap.chung : `${C.KIEU[b.kieu].ta}. Bài này có ${b.cap.muc.length} ${cau ? 'câu dùng các từ vừa học trong nhóm' : 'từ'}.`;
  d.innerHTML = `<div class="the-bai"><h2>${esc(tenBai(b))}</h2>${s ? veSao(s) : ''}<p>${esc(moTa)}</p>
    <button class="nut rong" data-lam="vao-chang" data-x="${k}">${s ? 'Chơi lại' : 'Bắt đầu'}</button>
    ${b.cap.ten ? `<button class="nut phu rong" data-lam="xem-ct" data-x="${esc(b.cap.ten)}">Xem công thức</button>` : ''}
    ${b.kieu === 'ghep' ? `<button class="nut phu rong" data-lam="xem-the" data-x="${k}">Xem thẻ từ trước</button>` : ''}
    <button class="nut chu rong" data-lam="dong-hoi">Để sau</button></div>`;
  d.showModal();
}
function vaoChang(k) {
  const c = changNay(), b = c.bai[k];
  vaoCap(b.kieu, b.cap, { chang: c.i, k });
}
// Bài kế tiếp trên đường học, hết chặng thì sang chặng sau.
function baiSau({ chang, k }) {
  const ds = C.dsChang();
  return ds[chang].bai[k + 1] ? { chang, k: k + 1 } : ds[chang + 1] ? { chang: chang + 1, k: 0 } : null;
}
function veDsChang() {
  const ds = C.dsChang(), nay = changNay();
  return `<div class="thanh"><button class="tron" data-lam="thoat" aria-label="Quay lại">${BT.lui}</button><h1>Chọn chặng</h1></div>
  <p class="ghi">Chặng nào cũng mở sẵn. Bạn có thể sang chặng khác hoặc học lại chặng cũ.</p>
  ${C.TRINH_DO.map((t, i) => {
    const cs = ds.filter(c => c.trinhDo === i);
    return `<details class="nhom-cap" ${i === nay.trinhDo ? 'open' : ''}><summary>${t} <small>${cs.length} chặng</small></summary>${cs.map(c => {
      const q = C.daQuaChang(tt, c);
      return `<button class="o-chang mau ${c === nay ? 'nay' : ''}" data-lam="toi-chang" data-x="${c.i}"><b>${q === c.bai.length ? BT.xong : c.i + 1}</b><span><strong>${esc(c.ten)}</strong><span class="tien"><i style="width:${q / c.bai.length * 100}%"></i></span></span><small>${q}/${c.bai.length}</small></button>`;
    }).join('')}</details>`;
  }).join('')}`;
}

/* ---------- Công thức ngữ pháp ---------- */
const DAU_GHI = { '*': 'Cần nhớ', '?': 'Dấu hiệu', '!': 'Hay nhầm' };
const veMotCongThuc = c => `<dl class="cong-thuc">${c.dong.map(d => `<div><dt>${esc(d.nhan)}</dt><dd class="ct">${esc(d.congThuc)}</dd><dd><button data-lam="doc-cau" data-x="${esc(d.vd)}" aria-label="Nghe câu ví dụ"><strong lang="en">${esc(d.vd)}</strong>${coGiong ? BT.loa : ''}</button></dd><dd class="dich">${esc(d.dich)}</dd></div>`).join('')}</dl>
  ${c.ghi.map(g => `<p class="ghi-ct ${g.loai === '!' ? 'nham' : ''}"><strong>${DAU_GHI[g.loai]}:</strong> ${esc(g.chu)}</p>${c.ten === TEN_CONG_THUC && g.chu.startsWith('Thêm es') && (trang !== 'lam' || (phien.gioiThieu && !phien.cap.luyen)) ? '<button class="nut rong" data-lam="dong-tu">Luyện chia động từ</button>' : ''}`).join('')}`;
function veDongTu() {
  return `<div class="thanh"><button class="tron" data-lam="thoat" aria-label="Quay lại">${BT.lui}</button><h1>Quy tắc thêm s, es</h1></div>
  <p class="ghi">Dạng của động từ khi đi với he, she, it ở thì hiện tại đơn. Mỗi bài 10 câu.</p>
  <ul class="ds ds-dt">${BAI_DONG_TU.map(b => `<li><button data-lam="vao-dt" data-x="${b.dongTu}"><span><strong>${esc(b.ten)}</strong><br>${b.muc && b.dongTu < 4 ? [0, 1, 2].map(i => `<span class="cap-dt" lang="en">${esc(b.muc[i].goc)} → <b>${esc(b.muc[i].dapAn)}</b></span>`).join('') : esc(b.chung)}</span>${veSao(C.saoCua(tt, b.kieu, b.id))}</button></li>`).join('')}</ul>`;
}
// Luyện các thì: chọn thì, chọn cấp độ, câu lấy ngẫu nhiên.
let thiLuyen = 'htd';
function veLuyen() {
  const t = THI.find(x => x.ma === thiLuyen);
  return `<div class="thanh"><button class="tron" data-lam="thoat" aria-label="Quay lại">${BT.lui}</button><h1>Luyện chia động từ</h1></div>
  <label class="chon-thi"><span>Chọn thì muốn luyện</span><select id="chon-thi">${[THI[0], TRON, ...THI.slice(1)].map(x => `<option value="${x.ma}" ${x.ma === thiLuyen ? 'selected' : ''}>${esc(x.ten)}</option>`).join('')}</select></label>
  <p class="ghi">${t ? `Dấu hiệu trong bài: <strong lang="en">${t.dau}${t.dauKhac ? ', ' + t.dauKhac : ''}</strong>. ${t.ma === 'htd' ? 'Mỗi lượt trộn đủ động từ tận cùng là o, s, x, ch, sh, y và have.' : 'Động từ có quy tắc và bất quy tắc được trộn ngẫu nhiên.'}` : 'Mỗi câu một thì khác nhau. Bạn nhìn dấu hiệu thời gian để chọn đúng.'}</p>
  <ul class="ds cap-luyen">${CAP_LUYEN.map((c, i) => `<li><button data-lam="vao-luyen" data-x="${i + 1}"><b>${i + 1}</b><span><strong>${c.ten}</strong><br>${c.ta}</span>${veSao(C.saoCua(tt, ...maSao(thiLuyen, i + 1)))}</button></li>`).join('')}</ul>
  ${t ? `<button class="nut phu rong" data-lam="xem-ct" data-x="${esc(t.ct)}">Xem công thức thì này</button>` : ''}
  ${thiLuyen === 'htd' ? '<button class="nut phu rong" data-lam="dong-tu">Học từng quy tắc thêm s, es</button>' : ''}`;
}
const vaoLuyen = (ma, cap) => { const b = taoBaiLuyen(ma, cap); vaoCap(b.kieu, b); };
const vaoDongTu = so => { const b = moBaiDongTu(so); vaoCap(b.kieu, b); };
function veCongThuc() {
  return `<div class="thanh"><button class="tron" data-lam="thoat" aria-label="Quay lại">${BT.lui}</button><h1>Công thức</h1></div>
  <p class="ghi">Chạm một mục để xem công thức, ví dụ và lỗi hay gặp.</p>
  <button class="nut phu rong" data-lam="luyen">Luyện chia động từ, 4 cấp độ</button>
  ${NHOM_CONG_THUC.map((n, i) => `<details class="nhom-cap" ${i ? '' : 'open'}><summary>${esc(n)} <small>${CONG_THUC.filter(c => c.nhom === n).length} mục</small></summary><ul class="ds">${CONG_THUC.filter(c => c.nhom === n).map(c => `<li><button data-lam="xem-ct" data-x="${esc(c.ten)}"><span><strong>${esc(c.ten)}</strong><br>${esc(c.dong[0].congThuc)}</span>${BT.toi}</button></li>`).join('')}</ul></details>`).join('')}`;
}
function xemCongThuc(ten) {
  const thi = trang !== 'lam' && trang !== 'luyen' && THI.find(t => t.ct === ten);
  const d = $('#hoi'), coBai = trang === 'cong-thuc' && C.timCap('dien-cau', `bai/${ten}`);
  d.innerHTML = `<div class="hop-ct"><h2 tabindex="-1" autofocus>${esc(ten)}</h2>${veMotCongThuc(timCongThuc(ten))}
    <div class="chan-ct">${coBai ? `<button class="nut rong" data-lam="luyen-ct" data-x="${esc(ten)}">Luyện 10 câu</button>` : ''}${thi ? `<button class="nut ${coBai ? 'phu' : ''} rong" data-lam="luyen-thi" data-x="${thi.ma}">Luyện 4 cấp độ</button>` : ''}<button class="nut phu rong" data-lam="dong-hoi">Đóng</button></div></div>`;
  if (!d.open) d.showModal();
  d.scrollTop = 0;
}

/* ---------- Trang hằng ngày ---------- */
const conMoi = () => H.chuanBiHomNay(tt, tatCa(), homNay()).tuMoi.filter(id => !tt.tienDo[id] && timTu(id));
const daCaiApp = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
const laIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

function veNha() {
  const ngay = homNay(), moi = conMoi().length, on = H.tuCanOn(tt, tatCa(), ngay).length;
  const chuoi = H.chuoiNgay(tt, ngay), daHoc = Object.keys(tt.tienDo).length;
  const tuan = Array.from({ length: 7 }, (_, i) => H.congNgay(ngay, i - 6));
  const thu = n => { const [y, m, d] = n.split('-').map(Number); const t = new Date(y, m - 1, d).getDay(); return t ? 'T' + (t + 1) : 'CN'; };
  const cd = tt.caiDat;
  const conTu = tatCa().some(t => !tt.tienDo[t.id] && !cd.tatChuDe.includes(t.chuDe));
  return `
  <header class="dau"><h1>Hằng ngày</h1><p>${chuoi ? `${chuoi} ngày học liên tiếp` : 'Học màn đầu tiên để bắt đầu chuỗi ngày'}</p></header>
  <ol class="tuan" aria-label="Bảy ngày gần đây">${tuan.map(n =>
    `<li class="${tt.lichSu[n]?.cap ? 'co' : ''} ${n === ngay ? 'nay' : ''}" aria-label="${thu(n)}: ${tt.lichSu[n]?.cap ? 'đã học' : 'chưa học'}"><i>${tt.lichSu[n]?.cap ? BT.xong : ''}</i>${thu(n)}</li>`).join('')}</ol>
  <div class="cap-lon">
    <button class="manh en" data-lam="hoc-moi" ${moi ? '' : 'disabled'}>
      ${moi ? `<b>${moi}</b><span>từ mới</span><em>Học ngay</em>` : `<b class="dau-xong">${BT.xong}</b><span>từ mới</span><em>${conTu ? 'Đã xong' : 'Hết từ'}</em>`}
    </button>
    <button class="manh vi" data-lam="on" ${on ? '' : 'disabled'}>
      ${on ? `<b>${on}</b><span>từ cần ôn</span><em>Ôn ngay</em>` : `<b class="${daHoc ? 'dau-xong' : ''}">${daHoc ? BT.xong : 0}</b><span>từ cần ôn</span><em>${daHoc ? 'Đã xong' : 'Chưa có'}</em>`}
    </button>
  </div>
  ${!moi && conTu ? `<button class="nut phu rong" data-lam="hoc-them">Học thêm ${cd.tuMoi} từ mới</button>` : ''}
  ${!moi && !conTu ? '<p class="ghi">Không còn từ mới trong các chủ đề đang bật. Mở mục Từ vựng để bật thêm chủ đề hoặc thêm từ của bạn.</p>' : ''}
  <button class="nut phu rong" data-lam="toi-nhac">Đặt giờ nhắc học</button>
  <section class="khoi">
    <h2>Chơi theo cấp độ</h2>
    <div class="kieu">${Object.entries(C.KIEU).map(([k, v]) => {
      const c = C.capChuaQua(tt, k);
      return `<button data-lam="mo-cap" data-x="${k}"><strong>${v.ten}</strong><span>${v.ta}</span><small>${c ? `Cấp ${c.so}` : 'Đã qua hết'}</small></button>`;
    }).join('')}</div>
  </section>
  <section class="khoi">
    <h2>Ghép từ tự do</h2>
    <div class="hang-chon" role="group" aria-label="Số cặp mỗi màn">
      ${[10, 15, 20, 30].map(n => `<button data-lam="so-cap" data-x="${n}" aria-pressed="${cd.kieuCap === 'co-dinh' && cd.soCap === n}">${n} cặp</button>`).join('')}
      ${cd.kieuCap === 'co-dinh' && ![10, 15, 20, 30].includes(cd.soCap) ? `<button aria-pressed="true" data-lam="so-cap" data-x="${cd.soCap}">${cd.soCap} cặp</button>` : ''}
      <button data-lam="ngau-nhien" aria-pressed="${cd.kieuCap === 'ngau-nhien'}">Ngẫu nhiên ${Math.min(cd.capMin, cd.capMax)}–${Math.max(cd.capMin, cd.capMax)}</button>
    </div>
    <div class="hang-chon" role="group" aria-label="Lấy từ ở đâu">
      <button data-lam="nguon" data-x="tat-ca" aria-pressed="${cd.nguon === 'tat-ca' || daHoc < 2}">Tất cả từ</button>
      <button data-lam="nguon" data-x="da-hoc" aria-pressed="${cd.nguon === 'da-hoc' && daHoc >= 2}" ${daHoc < 2 ? 'disabled' : ''}>Từ đã học (${daHoc})</button>
    </div>
    <button class="nut rong" data-lam="tu-do">Chơi một màn</button>
  </section>`;
}

/* ---------- Học thẻ từ mới ---------- */
function batDauHocMoi() {
  const ds = conMoi().slice(0, 10).map(timTu);
  if (!ds.length) return ve();
  phien = { che: 'moi', ds, i: 0 };
  den('the');
  if (tt.caiDat.docTu) doc(ds[0].en);
}
function veThe() {
  const { ds, i } = phien, t = ds[i];
  return `
  <div class="thanh"><button class="tron" data-lam="thoat" aria-label="Thoát">${BT.dong}</button>${thanhTien(i + 1, ds.length)}</div>
  <div class="the">
    <button class="manh-doc tren" data-lam="doc" data-x="${esc(t.id)}" aria-label="Nghe ${esc(t.en)}">
      <strong lang="en">${esc(t.en)}</strong>${t.ipa ? `<span>/${esc(t.ipa)}/</span>` : ''}${coGiong ? BT.loa : ''}</button>
    <div class="manh-doc duoi"><strong>${esc(t.vi)}</strong>
      ${t.vd ? `<p lang="en">${esc(t.vd)}</p><p class="dich">${esc(t.dich)}</p>` : ''}</div>
    ${hangTocDo(t.en)}${coGiong && t.vd ? `<div class="hang-chon giua"><button data-lam="doc-vd" data-x="${esc(t.id)}">Đọc câu ví dụ</button></div>` : ''}
  </div>
  <div class="hai-nut"><button class="nut phu" data-lam="the-truoc" ${i ? '' : 'disabled'}>Trước</button>
    <button class="nut" data-lam="the-sau">${i === ds.length - 1 ? 'Vào ghép từ' : 'Tiếp'}</button></div>`;
}
const thanhTien = (a, b) => `<div class="tien" role="progressbar" aria-valuemin="0" aria-valuemax="${b}" aria-valuenow="${a}" aria-label="Tiến độ"><i style="width:${(a / b) * 100}%"></i></div><output>${a}/${b}</output>`;

/* ---------- Màn ghép cặp ---------- */
let chon = null, dangBay = 0;
const itDong = matchMedia('(prefers-reduced-motion: reduce)');

function batDauChoi(ds, che, cap = null, nut = null) {
  phien = { che, ds, cap, nut, man: new H.ManChoi(ds, tt.caiDat.capHien), luc: Date.now(), chuoi: 0, dai: 0 };
  chon = null; dangBay = 0;
  den('choi');
}
function oTu(t, phia) {
  if (!t) return '<div class="o"></div>';
  const chu = phia === 'en' ? t.en : t.vi;
  return `<div class="o"><button class="manh ${phia} ${chu.length > 12 ? 'dai' : ''}" data-lam="cham" data-phia="${phia}" data-x="${esc(t.id)}" lang="${phia}" aria-pressed="false">${esc(chu)}</button></div>`;
}
function veChoi() {
  const m = phien.man;
  return `
  <div class="thanh"><button class="tron" data-lam="thoat" aria-label="Thoát màn chơi">${BT.dong}</button><div id="tien">${thanhTien(m.xong, m.tong)}</div><b id="chuoi" hidden></b></div>
  <div class="ban"><div class="cot" id="cot-en">${m.trai.map(t => oTu(t, 'en')).join('')}</div><div class="cot" id="cot-vi">${m.phai.map(t => oTu(t, 'vi')).join('')}</div></div>`;
}
const nutCua = (phia, id) => [...document.querySelectorAll(`#cot-${phia} .manh`)].find(b => b.dataset.x === id);

function cham(b) {
  const phia = b.dataset.phia, id = b.dataset.x;
  if (b.dataset.khoa) return;
  if (phia === 'en' && tt.caiDat.docTu) doc(timTu(id).en);
  if (!chon || chon.phia === phia) {
    chon?.b.setAttribute('aria-pressed', 'false');
    if (chon?.b === b) { chon = null; return; }
    chon = { phia, id, b };
    b.setAttribute('aria-pressed', 'true');
    return;
  }
  const a = chon;
  chon = null;
  a.b.setAttribute('aria-pressed', 'false');
  const kq = phien.man.ghep(a.id, id);
  phien.chuoi = kq.dung ? phien.chuoi + 1 : 0;
  phien.dai = Math.max(phien.dai, phien.chuoi);
  veChuoi();
  if (!kq.dung) return ghepSai(a.b, b);
  H.ghiKetQua(tt, id, !kq.tungSai, phien.che, homNay());
  luu();
  ghepDung(nutCua('en', id), nutCua('vi', id));
}
// Từ 3 lần đúng liên tiếp thì hiện số đếm, càng dài tiếng càng cao.
function veChuoi() {
  const c = $('#chuoi'), n = phien.chuoi;
  c.hidden = n < 3;
  if (n < 3) return;
  c.textContent = '×' + n;
  c.setAttribute('aria-label', n + ' lần đúng liên tiếp');
  c.classList.toggle('lon', n % 5 === 0);
  c.style.animation = 'none'; void c.offsetWidth; c.style.animation = '';
}
function ghepSai(...ds) {
  if (tt.caiDat.tiengDong) keuSai();
  for (const b of ds) {
    b.dataset.khoa = 1;
    b.classList.add('sai');
    setTimeout(() => { b.classList.remove('sai'); delete b.dataset.khoa; }, 450);
  }
}
async function ghepDung(en, vi) {
  const p = phien;
  if (tt.caiDat.tiengDong) keuDung(p.chuoi);
  $('#tien').innerHTML = thanhTien(p.man.xong, p.man.tong);
  dangBay++;
  const re = en.getBoundingClientRect(), rv = vi.getBoundingClientRect();
  const y = (re.top + re.height / 2 + rv.top + rv.height / 2) / 2, khe = (rv.left - re.right) / 2;
  const bay = [[en, khe, y - re.top - re.height / 2], [vi, -khe, y - rv.top - rv.height / 2]].map(([b, dx, dy]) => {
    b.dataset.khoa = 1;
    b.classList.add('dung');
    const cho = `translate(${dx}px,${dy}px)`;
    const k = itDong.matches ? [{ opacity: 1 }, { opacity: 0 }]
      : [{ transform: 'none', opacity: 1 }, { transform: cho, opacity: 1, offset: .45, easing: 'linear' }, { transform: cho, opacity: 1, offset: .75 }, { transform: cho + ' scale(.9)', opacity: 0 }];
    return b.animate(k, { duration: 520, easing: 'cubic-bezier(.3,.9,.3,1)', fill: 'forwards' });
  });
  // Dùng thêm hẹn giờ vì hoạt ảnh có thể bị ngưng khi app chạy nền.
  await Promise.race([Promise.allSettled(bay.map(a => a.finished)), new Promise(r => setTimeout(r, 700))]);
  if (phien !== p || trang !== 'choi') return;
  dangBay--;
  for (const b of [en, vi]) b.parentElement.replaceChildren();
  if (dangBay) return;           // còn cặp đang bay thì để cặp cuối lấp ô
  if (p.man.hetMan) return hetMan();
  if (!p.man.lapDay().length) return;          // nhóm đang hiện chưa ghép hết
  chon = null;
  for (const [phia, cot] of [['en', p.man.trai], ['vi', p.man.phai]]) {
    $('#cot-' + phia).innerHTML = cot.map(t => oTu(t, phia)).join('');
    for (const b of $('#cot-' + phia).querySelectorAll('.manh')) b.classList.add('moi');
  }
}
function hetMan() {
  phien.giay = Math.round((Date.now() - phien.luc) / 1000);
  const dungHet = !phien.man.sai.size;
  if (phien.cap) {
    phien.sao = C.tinhSao(phien.man.sai.size, phien.man.tong);
    C.ghiSao(tt, phien.kieu ?? 'ghep', phien.cap.id, phien.sao);
    luu();
  }
  den('ket-qua');
  if (tt.caiDat.tiengDong) nhacChucMung(dungHet);
  banPhao(dungHet);
}

/* ---------- Chọn cấp độ ---------- */
const veSao = n => `<span class="sao" role="img" aria-label="${n} trên 3 sao">${[1, 2, 3].map(i => `<i class="${i <= n ? 'co' : ''}">${BT.sao}</i>`).join('')}</span>`;
function veCap() {
  const { kieu, trinhDo } = tt.caiDat, ds = C.dsCap(kieu).filter(c => c.trinhDo === trinhDo);
  const tiep = C.capChuaQua(tt, kieu, trinhDo), qua = ds.filter(c => C.saoCua(tt, kieu, c.id)).length;
  const nhom = new Map();
  for (const c of ds) nhom.set(c.nhom, [...(nhom.get(c.nhom) ?? []), c]);
  const oCap = c => { const s = C.saoCua(tt, kieu, c.id); return `<button data-lam="vao-cap" data-x="${esc(c.id)}" class="${s ? 'qua' : ''} ${c === tiep ? 'tiep' : ''}" aria-label="Cấp ${c.so}${s ? `, ${s} sao` : ', chưa chơi'}"><b>${c.so}</b>${veSao(s)}</button>`; };
  const dongBai = c => `<li><button data-lam="vao-cap" data-x="${esc(c.id)}"><span><small>Cấp ${c.so}</small><br><strong>${esc(c.ten)}</strong></span>${veSao(C.saoCua(tt, kieu, c.id))}</button></li>`;
  return `
  <div class="thanh"><button class="tron" data-lam="thoat" aria-label="Quay lại">${BT.lui}</button><h1>Chọn cấp độ</h1></div>
  <div class="hang-chon" role="group" aria-label="Kiểu chơi">${Object.entries(C.KIEU).map(([k, v]) => `<button data-lam="mo-cap" data-x="${k}" aria-pressed="${k === kieu}">${v.ten}</button>`).join('')}</div>
  <div class="trinh-do" role="group" aria-label="Trình độ">${C.TRINH_DO.map((t, i) => `<button data-lam="trinh-do" data-x="${i}" aria-pressed="${i === trinhDo}">${t}</button>`).join('')}</div>
  <p class="ghi">Đã qua ${qua}/${ds.length} cấp. Cấp nào cũng mở sẵn, chơi lại không mất sao cũ.</p>
  ${tiep ? `<button class="nut" data-lam="vao-cap" data-x="${esc(tiep.id)}">Chơi cấp ${tiep.so}</button>` : ''}
  ${[...nhom].map(([ten, cs]) => cs[0].ten
    ? `<section class="nhom-cap"><h2>${esc(ten)}</h2><ul class="ds">${cs.map(dongBai).join('')}</ul></section>`
    : `<details class="nhom-cap" ${cs.includes(tiep) || (!tiep && cs[0] === ds[0]) ? 'open' : ''}><summary>${esc(ten)} <small>${cs.filter(c => C.saoCua(tt, kieu, c.id)).length}/${cs.length}</small></summary><div class="luoi-cap">${cs.map(oCap).join('')}</div></details>`).join('')}`;
}
// Từ gặp ở bài ghép từ được đưa vào lịch ôn như từ mới. nut: vị trí trên đường học, nếu có.
function vaoCap(kieu, cap, nut = null) {
  if (kieu === 'ghep') return batDauChoi(cap.muc, 'moi', cap, nut);
  phien = { che: 'cap', kieu, cap, nut, ds: cap.muc, man: new C.LamBai(kieu, cap.muc), luc: Date.now(), chuoi: 0, dai: 0, gioiThieu: !!cap.chung };
  den('lam');
}

/* ---------- Điền từ, điền vào câu, ghép câu ---------- */
function veLam() {
  const { man: m, kieu, cap } = phien;
  const dau = `<div class="thanh"><button class="tron" data-lam="thoat-cap" aria-label="Thoát màn chơi">${BT.dong}</button><div id="tien">${thanhTien(m.xong, m.tong)}</div><b id="chuoi" hidden></b></div>`;
  if (phien.gioiThieu) return `${dau}
    <div class="de"><p>${cap.dongTu || cap.luyen ? 'Luyện chia động từ' : phien.nut ? 'Bài học về câu' : `Cấp ${cap.so}`}</p><h1>${esc(cap.ten)}</h1><p class="giang">${esc(cap.chung)}</p>
    ${cap.luyen && !cap.ct ? `<dl class="so-lieu dau-thi">${[...new Set(cap.muc.map(m => m.thi))].map(m => THI.find(t => t.ma === m)).map(t => `<div><dt>${esc(t.ten)}</dt><dd lang="en">${esc(t.dau)}</dd></div>`).join('')}</dl>` : cap.dongTu ? (cap.dongTu < 4 ? `<ul class="bang-dt" lang="en">${cap.muc.map(m => `<li>${esc(m.goc)} → <b>${esc(m.dapAn)}</b></li>`).join('')}</ul>` : '') : veMotCongThuc(timCongThuc(cap.ct ?? cap.ten))}</div>
    <div class="day"><button class="nut rong" data-lam="vao-bai">Bắt đầu</button></div>`;
  const q = m.muc, xong = m.kq !== null;
  const than = {
    dien: () => `${q.goc ? `<div class="de"><p>Viết dạng đúng của động từ <strong lang="en">${esc(q.goc)}</strong></p><h1 class="cau" lang="en">${esc(q.truoc)}<span class="cho-trong"><span class="an-chu">chỗ trống</span></span>${esc(q.sau)}</h1><p class="dich">${esc(q.dich)}${q.loai === 1 ? ' (câu phủ định)' : ''}</p></div>` : `<div class="de"><p>Điền từ tiếng Anh có nghĩa là</p><h1>${esc(q.vi)}</h1></div>`}
      <div class="dong-chu" lang="en" aria-label="Từ đang điền">${tachO(m.o)}</div>
      ${xong ? '' : `<div class="kho chu-cai">${m.manh.map((p, i) => `<button data-lam="dat-chu" data-x="${i}" lang="en" ${p.dung ? 'disabled' : ''}>${esc(p.c)}</button>`).join('')}</div>
      <div class="hang-chon giua">${coGiong ? '<button data-lam="nghe-cau">Nghe từ</button>' : ''}<button data-lam="goi-y">Gợi ý một chữ</button></div>`}`,
    'dien-cau': () => `${q.doc ? `<div class="de"><p>Đuôi s hoặc es của từ này đọc là gì?</p><h1 lang="en">${esc(q.doc)}</h1>${coGiong && !xong ? '<div class="hang-chon"><button data-lam="nghe-cau">Nghe từ</button></div>' : ''}</div>` : `<div class="de"><p>${q.loai === 2 ? 'Chọn từ đứng đầu câu hỏi' : q.goc ? `Chọn dạng đúng của động từ <strong lang="en">${esc(q.goc)}</strong>` : 'Chọn từ điền vào chỗ trống'}</p><h1 class="cau" lang="en">${esc(q.truoc)}<span class="cho-trong ${xong ? 'da' : ''}">${xong ? esc(q.dapAn) : '<span class="an-chu">chỗ trống</span>'}</span>${esc(q.sau)}</h1><p class="dich">${esc(q.dich)}</p>${q.nhac ? `<p class="nhac">${esc(q.nhac)}</p>` : ''}</div>`}
      <div class="kho lua-chon">${m.chon.map((c, i) => `<button data-lam="tra-loi" data-x="${i}" lang="en" class="${!xong ? '' : c === q.dapAn ? 'dung' : c === phien.daChon ? 'sai' : ''}" ${xong ? 'disabled' : ''}>${esc(c)}</button>`).join('')}</div>`,
    'ghep-cau': () => `<div class="de"><p>Xếp các từ thành câu tiếng Anh</p><h1 class="cau">${esc(q.dich)}</h1></div>
      <div class="xep ${!xong ? '' : m.kq ? 'dung' : 'sai'}" lang="en" aria-label="Câu đang xếp">${m.xep.map((i, k) => `<button data-lam="bo-tu" data-x="${k}" ${xong ? 'disabled' : ''}>${esc(m.manh[i])}</button>`).join('')}</div>
      ${xong ? '' : `<div class="kho cac-tu" lang="en">${m.manh.map((c, i) => `<button data-lam="dat-tu" data-x="${i}" ${m.xep.includes(i) ? 'disabled' : ''}>${esc(c)}</button>`).join('')}</div>`}`,
  }[kieu]();
  return `${dau}${than}${xong ? veGiai(q, m.kq) : kieu === 'ghep-cau' ? `<div class="day"><button class="nut rong" data-lam="kiem-tra" ${m.xep.length === m.manh.length ? '' : 'disabled'}>Kiểm tra</button></div>` : ''}`;
}
// Mỗi từ là một cụm để cụm nhiều từ xuống dòng ở đúng chỗ dấu cách.
function tachO(o) {
  let kq = '<span>', dau = true;
  for (const x of o) {
    if (x.c === ' ') { kq += '</span><span>'; continue; }
    kq += x.trong ? `<i class="${dau ? 'ke' : ''}"></i>` : `<i class="da">${esc(x.c)}</i>`;
    if (x.trong) dau = false;
  }
  return kq + '</span>';
}
function veGiai(q, dung) {
  const { kieu, cap } = phien, m = phien.man, ct = q.ct ?? cap.ct ?? cap.ten ?? q.np?.ten;
  const nham = !dung && kieu === 'dien-cau' && q.tu && TU_CO_SAN.find(t => t.en.toLowerCase() === phien.daChon.toLowerCase());
  const nghe = coGiong ? `<button class="tron" data-lam="nghe-cau" aria-label="Nghe lại">${BT.loa}</button>` : '';
  const noi = kieu === 'dien' && !q.goc
    ? `<p><strong lang="en">${esc(q.en)}</strong>${q.ipa ? ` /${esc(q.ipa)}/` : ''}</p><p>${esc(q.vi)}</p>${q.vd ? `<p lang="en">${esc(q.vd)}</p><p class="dich">${esc(q.dich)}</p>` : ''}`
    : `${kieu === 'dien-cau' && !q.doc ? '' : `<p lang="en"><strong>${esc(q.cau)}</strong></p>${dung && kieu === 'ghep-cau' ? '' : `<p class="dich">${esc(q.dich)}</p>`}`}<p>${esc(q.giai)}</p>${nham ? `<p>Bạn đã chọn ${esc(nham.en)}, nghĩa là “${esc(nham.vi)}”.</p>` : ''}${q.np ? `<p>Mẫu câu: <strong>${esc(q.np.ten)}</strong>${q.np.congThuc ? `<br><span class="ct">${esc(q.np.congThuc)}</span>` : ''}</p>` : ''}${!dung && cap.chung && !cap.luyen ? `<p class="dich">${esc(cap.chung)}</p>` : ''}${ct ? `<button class="xem-ct" data-lam="xem-ct" data-x="${esc(ct)}">Xem đầy đủ công thức</button>` : ''}`;
  return `<div class="day giai" role="status"><div class="giai-dau"><h2 class="${dung ? 'tot' : 'chua'}">${dung ? 'Đúng rồi!' : 'Chưa đúng, câu này sẽ hỏi lại'}</h2>${nghe}</div>${hangTocDo(chuDoc())}${noi}
    <button class="nut rong" data-lam="cau-tiep">${m.hetMan ? 'Xem kết quả' : 'Tiếp'}</button></div>`;
}
function chamXong(dung) {
  // Điền từ mà phải nhờ gợi ý hoặc sai nhiều chữ thì đứt chuỗi đúng
  const tron = dung && !(phien.kieu === 'dien' && phien.man.sai.has(phien.man.muc.id));
  phien.chuoi = tron ? phien.chuoi + 1 : 0;
  phien.dai = Math.max(phien.dai, phien.chuoi);
  if (tt.caiDat.tiengDong) dung ? keuDung(phien.chuoi) : keuSai();
  if (dung) { H.ghiLuot(tt, homNay()); luu(); }
  ve();
  veChuoi();
  $('[data-lam="cau-tiep"]').focus({ preventScroll: true });
  if (tt.caiDat.docTu) dung || !tt.caiDat.tiengDong ? ngheCau() : docSau(ngheCau, 800);
}
const doc = chu => docGiong(chu, ...H.TOC_DO[tt.caiDat.tocDo].slice(1));
// Chữ chỉ có một từ thì không cần nút đọc từng từ.
const hangTocDo = chu => (coGiong ? `<div class="hang-chon toc-do" role="group" aria-label="Tốc độ đọc">${Object.entries(H.TOC_DO).filter(([k]) => k !== 'tung' || H.tachTu(chu).length > 1).map(([k, [ten]]) => `<button data-lam="toc-do" data-x="${k}" aria-pressed="${k === tt.caiDat.tocDo}">${ten}</button>`).join('')}</div>` : '');
const ngheCau = () => doc(chuDoc());
const chuDoc = () => (phien.man.muc.doc ?? (phien.kieu === 'dien' && !(phien.man.muc.goc && phien.man.kq) ? phien.man.muc.en : phien.man.muc.cau));
function datChu(dung, b) {
  if (dung === null) return;
  if (phien.man.kq) return chamXong(true);
  if (!dung) {
    if (tt.caiDat.tiengDong) keuSai();
    b.classList.add('sai');
    setTimeout(() => b.classList.remove('sai'), 450);
    return;
  }
  if (tt.caiDat.tiengDong) keuCham();
  ve(true);
}

/* ---------- Kết quả ---------- */
function veKetQuaCap() {
  const { man: m, cap, sao, giay } = phien, kieu = phien.kieu ?? 'ghep', sai = phien.ds.filter(t => m.sai.has(t.id));
  const sau = cap.luyen ? CAP_LUYEN[cap.luyen.cap] : cap.dongTu ? BAI_DONG_TU[cap.dongTu] : phien.nut ? baiSau(phien.nut) : C.dsCap(kieu)[cap.so], donVi = cap.dongTu || cap.luyen ? 'câu' : { ghep: 'cặp', dien: 'từ' }[kieu] ?? 'câu';
  return `
  <header class="dau giua"><p>${cap.luyen ? `${esc(cap.ten)}, cấp ${CAP_LUYEN[cap.luyen.cap - 1].ten.toLowerCase()}` : cap.dongTu ? `Chia động từ: ${esc(cap.ten)}` : phien.nut ? `Chặng ${phien.nut.chang + 1}, bài ${phien.nut.k + 1}` : `${C.KIEU[kieu].ten}, cấp ${cap.so}`}</p><h1>${sao === 3 ? 'Đúng hết!' : 'Qua bài!'}</h1><div class="sao-lon">${veSao(sao)}</div>
    <p>${m.tong} ${donVi} trong ${giay >= 60 ? `${Math.floor(giay / 60)} phút ` : ''}${giay % 60} giây, làm tốt ngay lần đầu ${m.tong - sai.length} ${donVi}.${phien.dai >= 3 ? ` Chuỗi đúng dài nhất: ${phien.dai}.` : ''}</p></header>
  ${sai.length ? `<h2>Cần xem lại</h2><ul class="ds">${sai.map(t => (t.en && !t.goc ? dongTu(t) : `<li><button data-lam="doc-cau" data-x="${esc(t.cau)}"><span><strong lang="en">${esc(t.cau)}</strong><br>${esc(t.dich)}<br><small>${esc(t.giai)}</small></span></button></li>`)).join('')}</ul>` : ''}
  ${kieu === 'ghep' ? '<p class="ghi">Các từ này đã vào lịch ôn. Ngày mai mở mục Hằng ngày để ôn lại.</p>' : ''}
  <div class="day">
    ${sau ? `<button class="nut rong" data-lam="cap-sau">${cap.luyen ? `Lên cấp ${sau.ten.toLowerCase()}` : cap.dongTu ? `Bài tiếp: ${esc(sau.ten)}` : phien.nut ? (sau.k ? 'Bài tiếp theo' : `Sang chặng ${sau.chang + 1}`) : `Sang cấp ${sau.so}`}</button>` : ''}
    <div class="hai-nut cach"><button class="nut phu" data-lam="cap-lai">${cap.luyen ? '10 câu khác' : 'Chơi lại'}</button><button class="nut phu" data-lam="thoat-cap">${phien.nut ? 'Về đường học' : cap.dongTu ? 'Chọn bài khác' : cap.luyen ? 'Chọn thì khác' : 'Chọn cấp khác'}</button></div>
  </div>`;
}
function veKetQua() {
  if (phien.cap) return veKetQuaCap();
  const { man: m, giay, che } = phien, sai = phien.ds.filter(t => m.sai.has(t.id));
  const on = H.tuCanOn(tt, tatCa(), homNay()).length, moi = conMoi().length;
  const tiep = moi && che === 'moi' ? ['hoc-moi', `Học tiếp ${Math.min(moi, 10)} từ mới`]
    : on && che !== 'tu-do' ? ['on', `Ôn tiếp, còn ${on} từ`]
      : che === 'tu-do' ? ['tu-do', 'Chơi màn khác'] : null;
  return `
  <header class="dau"><h1>${sai.length ? 'Xong màn này' : 'Đúng hết!'}</h1>
    <p>Ghép ${m.tong} cặp trong ${giay >= 60 ? `${Math.floor(giay / 60)} phút ` : ''}${giay % 60} giây, đúng ngay lần đầu ${m.tong - sai.length} từ.${phien.dai >= 3 ? ` Chuỗi đúng dài nhất: ${phien.dai}.` : ''}</p></header>
  ${sai.length ? `<h2>Từ cần xem lại</h2><ul class="ds">${sai.map(dongTu).join('')}</ul>` : ''}
  ${che === 'moi' ? '<p class="ghi">Các từ này sẽ xuất hiện trong phần ôn tập ngày mai.</p>' : ''}
  <div class="day">
    ${sai.length > 1 ? '<button class="nut phu rong" data-lam="choi-lai-sai">Ghép lại các từ sai</button>' : ''}
    ${tiep ? `<button class="nut rong" data-lam="${tiep[0]}">${tiep[1]}</button>` : ''}
    <button class="nut ${tiep ? 'phu' : ''} rong" data-lam="tab" data-x="ngay">Về mục Hằng ngày</button>
  </div>`;
}

/* ---------- Từ vựng ---------- */
const mucNho = t => { const p = tt.tienDo[t.id]; return !p ? '' : p.bac >= H.BAC_THUOC ? 'Đã thuộc' : 'Đang học'; };
const dongTu = t => `<li><button data-lam="doc" data-x="${esc(t.id)}" aria-label="Nghe ${esc(t.en)}"><span><strong lang="en">${esc(t.en)}</strong>${t.ipa ? ` <small>/${esc(t.ipa)}/</small>` : ''}<br>${esc(t.vi)}</span><small class="${mucNho(t) === 'Đã thuộc' ? 'thuoc' : ''}">${mucNho(t)}</small></button>${t.chuDe === CHU_DE_RIENG && trang === 'tu' ? `<button class="tron" data-lam="xoa-tu" data-x="${esc(t.id)}" aria-label="Xóa ${esc(t.en)}">${BT.dong}</button>` : ''}</li>`;

function dsTimThay() {
  const k = tim.trim().toLowerCase();
  const kq = tatCa().filter(t => t.en.toLowerCase().includes(k) || t.vi.toLowerCase().includes(k));
  kq.sort((a, b) => b.en.toLowerCase().startsWith(k) - a.en.toLowerCase().startsWith(k));
  return kq.length ? `<ul class="ds">${kq.slice(0, 60).map(dongTu).join('')}</ul>${kq.length > 60 ? '<p class="ghi">Gõ thêm chữ để thu hẹp kết quả.</p>' : ''}`
    : '<p class="ghi">Không tìm thấy từ này. Bạn có thể tự thêm ở mục “Thêm từ của bạn”.</p>';
}
let tdTu = 0;   // trình độ đang mở trong mục Từ vựng, để quay lại từ một chủ đề vẫn đúng chỗ
function dsChuDe() {
  const theoCD = new Map();
  for (const t of tatCa()) theoCD.has(t.chuDe) ? theoCD.get(t.chuDe).push(t) : theoCD.set(t.chuDe, [t]);
  return `<details class="khoi"><summary>Thêm từ của bạn</summary>
    <form id="form-tu">
      <label>Tiếng Anh<input name="en" required maxlength="60" autocapitalize="none" autocomplete="off" lang="en"></label>
      <label>Nghĩa tiếng Việt<input name="vi" required maxlength="80" autocomplete="off"></label>
      <label>Câu ví dụ (không bắt buộc)<input name="vd" maxlength="160" autocomplete="off" lang="en"></label>
      <label>Dịch câu ví dụ (không bắt buộc)<input name="dich" maxlength="160" autocomplete="off"></label>
      <button class="nut rong">Thêm từ</button>
    </form>
    <p class="ghi">Nhập nhiều từ từ Excel: cột A là tiếng Anh, cột B là nghĩa, các cột sau (phiên âm, ví dụ, dịch) có thể để trống. Lưu bằng kiểu “CSV UTF-8”.</p>
    <button class="nut phu rong" data-lam="nhap-csv">Chọn file CSV</button>
  </details>
  ${C.TRINH_DO.map((ten, i) => { const cs = chuDeDS().filter(c => C.trinhDoCua(c) === i); return `<details class="nhom-cap" ${i === tdTu ? 'open' : ''}><summary>${ten} <small>${cs.length} chủ đề</small></summary><ul class="ds">${cs.map(c => {
    const ds = theoCD.get(c) ?? [], n = ds.filter(t => tt.tienDo[t.id]).length;
    return `<li><button data-lam="mo-chu-de" data-x="${esc(c)}"><span><strong>${esc(C.tenChuDe(c))}</strong><br>${tt.caiDat.tatChuDe.includes(c) ? 'Đang tắt' : `Đã học ${n}/${ds.length} từ`}</span></button></li>`;
  }).join('')}</ul></details>`; }).join('')}`;
}
function veTu() {
  if (chuDeMo) {
    const ds = tatCa().filter(t => t.chuDe === chuDeMo), bat = !tt.caiDat.tatChuDe.includes(chuDeMo);
    return `<div class="thanh"><button class="tron" data-lam="dong-chu-de" aria-label="Quay lại">${BT.lui}</button><h1>${esc(chuDeMo)}</h1></div>
      <label class="dong-cd khoi"><span>Học chủ đề này</span><input type="checkbox" role="switch" data-chu-de="${esc(chuDeMo)}" ${bat ? 'checked' : ''}></label>
      <ul class="ds">${ds.map(dongTu).join('')}</ul>`;
  }
  return `<header class="dau"><h1>Từ vựng</h1></header>
    <input type="search" id="tim" placeholder="Tìm tiếng Anh hoặc tiếng Việt" aria-label="Tìm từ" value="${esc(tim)}" autocapitalize="none" autocomplete="off">
    <div id="ds-tu">${tim.trim() ? dsTimThay() : dsChuDe()}</div>`;
}

/* ---------- Tiến độ ---------- */
function veTienDo() {
  const ds = tatCa().filter(t => tt.tienDo[t.id]), thuoc = ds.filter(t => tt.tienDo[t.id].bac >= H.BAC_THUOC).length;
  const kho = ds.filter(t => tt.tienDo[t.id].sai > 0).sort((a, b) => tt.tienDo[b.id].sai - tt.tienDo[a.id].sai).slice(0, 20);
  const cap = Object.values(tt.lichSu).reduce((s, l) => s + l.cap, 0), mai = H.congNgay(homNay(), 1);
  const onMai = ds.filter(t => tt.tienDo[t.id].han <= mai).length;
  if (!ds.length) return `<header class="dau"><h1>Tiến độ</h1><p>Chưa có từ nào. Học màn từ mới đầu tiên để xem tiến độ ở đây.</p></header><button class="nut rong" data-lam="tab" data-x="nha">Vào đường học</button>`;
  return `<header class="dau"><h1>Tiến độ</h1></header>
    <dl class="so-lieu"><div><dt>Từ đã học</dt><dd>${ds.length} / ${tatCa().length}</dd></div><div><dt>Từ đã thuộc</dt><dd>${thuoc}</dd></div>
      <div><dt>Ngày học liên tiếp</dt><dd>${H.chuoiNgay(tt, homNay())}</dd></div><div><dt>Tổng số cặp và câu đã làm</dt><dd>${cap}</dd></div><div><dt>Từ cần ôn đến hết ngày mai</dt><dd>${onMai}</dd></div></dl>
    <p class="ghi">Một từ được tính là đã thuộc sau 4 lần ôn đúng liên tiếp, kéo dài khoảng 25 ngày.</p>
    ${kho.length ? `<h2>Từ hay sai</h2><ul class="ds">${kho.map(dongTu).join('')}</ul>${kho.length > 1 ? '<button class="nut phu rong" data-lam="choi-kho">Ghép các từ hay sai</button>' : ''}` : ''}`;
}

/* ---------- Cài đặt ---------- */
// iPhone không cho app web tự hẹn giờ thông báo khi đang đóng, nên nhờ app Lịch báo.
const diaChiNhac = () => (laIOS ? 'webcal://' + location.host : location.origin) + location.pathname.replace(/[^/]*$/, '') + `nhac/${tt.caiDat.nhac}h.ics`;
function veCaiDat() {
  const c = tt.caiDat;
  const so = (k, ten, min, max) => `<label class="dong-cd"><span>${ten}</span><input type="number" inputmode="numeric" data-so="${k}" min="${min}" max="${max}" value="${c[k]}"></label>`;
  const chonL = (k, ten, ds) => `<label class="dong-cd"><span>${ten}</span><select data-chon="${k}">${ds.map(([v, t]) => `<option value="${v}" ${String(c[k]) === String(v) ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`;
  const bat = (k, ten) => `<label class="dong-cd"><span>${ten}</span><input type="checkbox" role="switch" data-bat="${k}" ${c[k] ? 'checked' : ''}></label>`;
  return `<header class="dau"><h1>Cài đặt</h1></header>
  <section class="khoi"><h2 id="nhac">Nhắc học mỗi ngày</h2>
    <p>Lịch của iPhone sẽ báo đúng giờ bạn chọn, kể cả khi app đang đóng.</p>
    ${chonL('nhac', 'Giờ nhắc', H.GIO_NHAC.map(g => [g, g + ' giờ']))}
    <a class="nut rong" id="dat-nhac" href="${diaChiNhac()}">Đặt nhắc lúc ${c.nhac} giờ</a>
    <p class="ghi">Lịch mở ra thì chạm “Đăng ký”. Nếu có mục xóa cảnh báo thì để tắt, nếu không máy sẽ không báo. Muốn đổi giờ hoặc bỏ nhắc: mở app Lịch, chạm “Lịch” ở cạnh dưới, chạm chữ i bên cạnh “Nhắc học Ghép Từ” để xóa, rồi đặt lại.</p>
  </section>
  <section class="khoi"><h2>Mỗi màn chơi</h2>
    ${chonL('kieuCap', 'Số cặp', [['co-dinh', 'Cố định'], ['ngau-nhien', 'Ngẫu nhiên']])}
    ${c.kieuCap === 'co-dinh' ? so('soCap', 'Số cặp mỗi màn (2–200)', 2, 200) : so('capMin', 'Ít nhất', 2, 200) + so('capMax', 'Nhiều nhất', 2, 200)}
    ${chonL('capHien', 'Số cặp hiện cùng lúc', [[4, '4'], [5, '5'], [6, '6']])}
  </section>
  <section class="khoi"><h2>Từ mới</h2>
    ${so('tuMoi', 'Số từ mới mỗi ngày (1–100)', 1, 100)}
    ${chonL('thuTu', 'Thứ tự', [['chu-de', 'Theo chủ đề'], ['tron', 'Trộn lẫn']])}
  </section>
  <section class="khoi"><h2>Âm thanh</h2>
    ${coGiong ? bat('docTu', 'Đọc từ tiếng Anh khi chạm') + chonL('tocDo', 'Tốc độ đọc', Object.entries(H.TOC_DO).map(([k, [ten]]) => [k, ten])) : ''}${bat('tiengDong', 'Âm thanh trò chơi')}
    <p>Nghe thử</p>
    <div class="hang-chon"><button data-lam="nghe-thu" data-x="dung">Chọn đúng</button><button data-lam="nghe-thu" data-x="sai">Chọn sai</button><button data-lam="nghe-thu" data-x="man">Qua màn</button></div>
  </section>
  <section class="khoi"><h2>Sao lưu</h2>
    <p>Tiến độ chỉ nằm trong máy này. Xóa app là mất, nên thỉnh thoảng hãy lưu một bản vào Tệp hoặc iCloud.</p>
    <button class="nut rong" data-lam="sao-luu">Lưu bản sao</button>
    <button class="nut phu rong" data-lam="khoi-phuc">Khôi phục từ bản sao</button>
  </section>
  <section class="khoi"><h2>Phiên bản</h2>
    <p>Bạn đang dùng bản ${BAN}.${banMoi ? ' Đã có bản mới hơn.' : ''} Cập nhật không làm mất tiến độ học.</p>
    <button class="nut ${banMoi ? '' : 'phu'} rong" data-lam="cap-nhat">${banMoi ? 'Cập nhật ngay' : 'Kiểm tra bản mới'}</button>
  </section>`;
}

async function saoLuu() {
  const chu = JSON.stringify(tt), ten = `ghep-tu-${homNay()}`;
  for (const [duoi, kieu] of [['json', 'application/json'], ['txt', 'text/plain']]) {
    const f = new File([chu], `${ten}.${duoi}`, { type: kieu });
    if (laIOS && navigator.canShare?.({ files: [f] })) {
      try { await navigator.share({ files: [f] }); bao('Đã lưu bản sao.'); }
      catch (e) { if (e.name !== 'AbortError') bao('Không mở được bảng chia sẻ. Hãy thử lại.'); }
      return;
    }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([chu], { type: 'application/json' }));
  a.download = `${ten}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  bao('Đã lưu bản sao vào mục tải xuống.');
}
function chonFile(xuLy) {
  const i = $('#chon-file');
  i.value = '';
  i.onchange = async () => { if (i.files[0]) xuLy(await i.files[0].text()); };
  i.click();
}
async function khoiPhuc(chu) {
  let m = null;
  try { m = H.kiemTraSaoLuu(JSON.parse(chu)); } catch { /* không phải JSON */ }
  if (!m) return bao('File này không phải bản sao của Ghép Từ.');
  const n = Object.keys(m.tienDo).length;
  if (!await hoi('Khôi phục bản sao?', `Bản sao có ${n} từ đã học. Tiến độ hiện tại trên máy (${Object.keys(tt.tienDo).length} từ) sẽ bị thay thế.`, 'Khôi phục')) return;
  m.caiDat.tatChuDe = C.doiChuDeCu(m.caiDat.tatChuDe);
  const cu = tt;
  tt = m;
  if (!luu()) { tt = cu; return; }
  bao(`Đã khôi phục ${n} từ.`);
  ve();
}
function themTuRieng(ds) {
  let n = 0;
  for (const t of ds) if (!tt.tuRieng.some(x => x.id === t.id)) { tt.tuRieng.push(t); n++; }
  if (n) { H.chonLaiHomNay(tt, tatCa(), homNay()); luu(); }
  return n;
}
function nhapCSV(chu) {
  if (chu.includes('\uFFFD')) return bao('File bị lỗi dấu tiếng Việt. Trong Excel, hãy lưu lại bằng kiểu “CSV UTF-8”.');
  const { tu, boQua } = docCSV(chu), n = themTuRieng(tu), trung = tu.length - n;
  ve();
  bao(`Đã thêm ${n} từ.${trung ? ` ${trung} từ đã có sẵn trong danh sách.` : ''}${boQua ? ` ${boQua} dòng thiếu từ hoặc nghĩa bị bỏ qua.` : ''}`);
}

/* ---------- Xử lý chạm ---------- */
const LAM = {
  tab: x => { chuDeMo = null; tim = ''; den(x); },
  thoat: () => {
    if (trang === 'chang' || trang === 'cong-thuc') return den('nha');
    if (trang === 'dong-tu') return den('luyen');
    if (trang === 'luyen') return den('nha');
    if (trang === 'cap' || !phien?.cap) return den('ngay');
    den(phien.nut ? 'nha' : 'cap');
  },
  'thoat-cap': () => den(phien.nut ? 'nha' : phien.cap.dongTu ? 'dong-tu' : phien.cap.luyen ? 'luyen' : 'cap'),
  luyen: () => den('luyen'),
  'luyen-thi': x => { thiLuyen = x; den('luyen'); },
  'vao-luyen': x => vaoLuyen(thiLuyen, +x),
  'dong-tu': () => den('dong-tu'),
  'vao-dt': x => vaoDongTu(+x),
  'ds-chang': () => { den('chang'); $('.o-chang.nay')?.scrollIntoView({ block: 'center' }); },
  'toi-chang': x => { tt.caiDat.chang = +x; luu(); den('nha'); },
  'mo-bai': x => moBai(+x),
  'vao-chang': x => vaoChang(+x),
  'xem-the': x => {
    const c = changNay(), cap = c.bai[+x].cap;
    phien = { che: 'moi', ds: cap.muc, i: 0, cap, nut: { chang: c.i, k: +x } };
    den('the');
    if (tt.caiDat.docTu) doc(phien.ds[0].en);
  },
  'toi-nhac': () => { den('cai-dat'); $('#nhac').scrollIntoView({ block: 'center' }); },
  'cong-thuc': () => den('cong-thuc'),
  'xem-ct': xemCongThuc,
  'luyen-ct': x => { const c = C.timCap('dien-cau', `bai/${x}`); Object.assign(tt.caiDat, { kieu: 'dien-cau', trinhDo: c.trinhDo }); luu(); vaoCap('dien-cau', c); },
  'dong-hoi': () => $('#hoi').close(),
  cup: () => {
    const c = changNay(), con = c.bai.length - C.daQuaChang(tt, c);
    if (con) return bao(`Qua ${con} bài nữa để nhận cúp của chặng này.`);
    if (tt.caiDat.tiengDong) nhacChucMung(true);
    banPhao(true);
    bao(`Bạn đã hoàn thành chặng ${c.i + 1}!`);
  },
  'mo-cap': x => {
    if (trang !== 'cap') tt.caiDat.trinhDo = C.capChuaQua(tt, x)?.trinhDo ?? tt.caiDat.trinhDo;
    tt.caiDat.kieu = x;
    luu(); den('cap');
  },
  'trinh-do': x => { tt.caiDat.trinhDo = +x; luu(); ve(true); },
  'vao-cap': x => vaoCap(tt.caiDat.kieu, C.timCap(tt.caiDat.kieu, x)),
  'cap-lai': () => phien.cap.luyen ? vaoLuyen(phien.cap.luyen.ma, phien.cap.luyen.cap) : phien.cap.dongTu ? vaoDongTu(phien.cap.dongTu) : vaoCap(phien.kieu ?? 'ghep', phien.cap, phien.nut),
  'cap-sau': () => {
    if (phien.cap.dongTu) return vaoDongTu(phien.cap.dongTu + 1);
    if (phien.cap.luyen) return vaoLuyen(phien.cap.luyen.ma, phien.cap.luyen.cap + 1);
    if (phien.nut) {
      const n = baiSau(phien.nut);
      tt.caiDat.chang = n.chang;
      luu();
      return n.k ? vaoChang(n.k) : den('nha');
    }
    const c = C.dsCap(tt.caiDat.kieu)[phien.cap.so];
    tt.caiDat.trinhDo = c.trinhDo;
    luu(); vaoCap(tt.caiDat.kieu, c);
  },
  'vao-bai': () => { phien.gioiThieu = false; phien.luc = Date.now(); ve(); },
  'dat-chu': (x, b) => datChu(phien.man.dat(+x), b),
  'goi-y': (x, b) => datChu(phien.man.goiY(), b),
  'dat-tu': x => { phien.man.xep.push(+x); if (tt.caiDat.tiengDong) keuCham(); ve(true); },
  'bo-tu': x => { phien.man.xep.splice(+x, 1); ve(true); },
  'tra-loi': x => { phien.daChon = phien.man.chon[+x]; chamXong(phien.man.cham(phien.daChon)); },
  'kiem-tra': () => chamXong(phien.man.cham()),
  'cau-tiep': () => { ngungDoc(); if (phien.man.hetMan) return hetMan(); phien.man.tiep(); ve(); veChuoi(); },
  'nghe-cau': () => ngheCau(),
  'doc-cau': x => doc(x),
  'hoc-moi': batDauHocMoi,
  'hoc-them': () => { H.themTuMoi(tt, tatCa(), tt.caiDat.tuMoi); luu(); batDauHocMoi(); },
  on: () => {
    const ds = H.tuCanOn(tt, tatCa(), homNay()).slice(0, H.soCapMan(tt.caiDat));
    ds.length ? batDauChoi(ds, 'on') : den('ngay');
  },
  'tu-do': () => {
    const n = Object.keys(tt.tienDo).length;
    const kho = tatCa().filter(t => (tt.caiDat.nguon === 'da-hoc' && n >= 2 ? tt.tienDo[t.id] : !tt.caiDat.tatChuDe.includes(t.chuDe)));
    if (kho.length < 2) return bao('Các chủ đề đều đang tắt. Hãy bật lại trong mục Từ vựng.');
    batDauChoi(H.tron(kho).slice(0, H.soCapMan(tt.caiDat)), 'tu-do');
  },
  'so-cap': x => { tt.caiDat.kieuCap = 'co-dinh'; tt.caiDat.soCap = +x; luu(); ve(true); },
  'ngau-nhien': () => { tt.caiDat.kieuCap = 'ngau-nhien'; luu(); ve(true); },
  nguon: x => { tt.caiDat.nguon = x; luu(); ve(true); },
  cham: (x, b) => cham(b),
  doc: x => doc(timTu(x).en),
  // Chạm tốc độ nào thì đọc lại ngay ở tốc độ đó và nhớ cho lần sau.
  'toc-do': x => {
    tt.caiDat.tocDo = x; luu();
    for (const b of document.querySelectorAll('[data-lam="toc-do"]')) b.setAttribute('aria-pressed', b.dataset.x === x);
    trang === 'the' ? doc(phien.ds[phien.i].en) : ngheCau();
  },
  'doc-vd': x => doc(timTu(x).vd),
  'the-truoc': () => { phien.i--; ve(); if (tt.caiDat.docTu) doc(phien.ds[phien.i].en); },
  'the-sau': () => {
    if (phien.i === phien.ds.length - 1) return batDauChoi(phien.ds, 'moi', phien.cap, phien.nut);
    phien.i++; ve();
    if (tt.caiDat.docTu) doc(phien.ds[phien.i].en);
  },
  'choi-lai-sai': () => batDauChoi(phien.ds.filter(t => phien.man.sai.has(t.id)), 'tu-do'),
  'choi-kho': () => batDauChoi(tatCa().filter(t => tt.tienDo[t.id]?.sai > 0).sort((a, b) => tt.tienDo[b.id].sai - tt.tienDo[a.id].sai).slice(0, 20), 'tu-do'),
  'mo-chu-de': x => { chuDeMo = x; tdTu = C.trinhDoCua(x); ve(); },
  'dong-chu-de': () => { chuDeMo = null; ve(); },
  'xoa-tu': async x => {
    const t = timTu(x);
    if (!await hoi(`Xóa từ “${t.en}”?`, 'Tiến độ học của từ này cũng bị xóa.', 'Xóa từ')) return;
    tt.tuRieng = tt.tuRieng.filter(r => r.id !== x);
    delete tt.tienDo[x];
    H.chonLaiHomNay(tt, tatCa(), homNay());
    if (!tt.tuRieng.length) chuDeMo = null;
    luu(); ve(true);
  },
  'nhap-csv': () => chonFile(nhapCSV),
  'sao-luu': saoLuu,
  'khoi-phuc': () => chonFile(khoiPhuc),
  'cap-nhat': capNhat,
  'nghe-thu': x => {
    ngungNhac();
    ({ dung: () => keuDung(3), sai: keuSai, man: () => { nhacChucMung(true); banPhao(true); } })[x]();
    setTimeout(() => bao(loaChay() ? 'Máy đang phát tiếng. Nếu không nghe thấy, hãy tăng âm lượng hoặc ngắt tai nghe.' : 'iPhone đang chặn tiếng. Hãy đóng hẳn app rồi mở lại.'), 500);
  },
};
$('#hoi').addEventListener('click', e => { if (e.target.id === 'hoi') e.target.close(); });   // chạm ra ngoài để đóng
document.addEventListener('click', e => {
  if (tt.caiDat.tiengDong) giuLoa();
  const b = e.target.closest('[data-lam]');
  if (b && !b.disabled) LAM[b.dataset.lam](b.dataset.x, b);
});
document.addEventListener('input', e => {
  if (e.target.id !== 'tim') return;
  tim = e.target.value;
  $('#ds-tu').innerHTML = tim.trim() ? dsTimThay() : dsChuDe();
});
document.addEventListener('submit', e => {
  if (e.target.id !== 'form-tu') return;
  e.preventDefault();
  const t = taoTuRieng(Object.fromEntries(new FormData(e.target)));
  if (!t.en || !t.vi) return bao('Hãy nhập cả từ tiếng Anh và nghĩa.');
  if (!themTuRieng([t])) return bao(`Từ “${t.en}” đã có trong danh sách của bạn.`);
  ve(true);
  bao(`Đã thêm “${t.en}”.`);
});
document.addEventListener('change', e => {
  const i = e.target, d = i.dataset, c = tt.caiDat;
  if (i.id === 'chon-thi') { thiLuyen = i.value; return ve(true); }
  if (d.so) {
    const n = Math.round(Number(i.value));
    if (i.value !== '' && Number.isFinite(n)) c[d.so] = Math.min(+i.max, Math.max(+i.min, n));
    i.value = c[d.so];
  } else if (d.chon) c[d.chon] = ['capHien', 'nhac'].includes(d.chon) ? +i.value : i.value;
  else if (d.bat) c[d.bat] = i.checked;
  else if (d.chuDe) c.tatChuDe = i.checked ? c.tatChuDe.filter(x => x !== d.chuDe) : [...c.tatChuDe, d.chuDe];
  else return;
  if (d.so === 'tuMoi' || d.chon === 'thuTu' || d.chuDe) H.chonLaiHomNay(tt, tatCa(), homNay());
  luu();
  if (['kieuCap', 'nhac'].includes(d.chon)) ve(true);
});

/* ---------- Khởi động ---------- */
let ngayVe = homNay();
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return;
  dangKy?.update().catch(() => {});            // app trên iPhone thường chỉ mở lại từ nền
  if (ngayVe !== homNay()) { ngayVe = homNay(); if (['nha', 'ngay', 'tien-do'].includes(trang)) ve(); }
});
navigator.storage?.persist?.().catch(() => {});
den('nha');
luu();

if ('serviceWorker' in navigator) {
  const daCo = !!navigator.serviceWorker.controller;
  let nap = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (daCo && !nap) { nap = true; location.reload(); } });
  navigator.serviceWorker.register('./sw.js').then(r => {
    dangKy = r;
    const xem = sw => {
      if (!sw) return;
      const xong = () => { if (sw.state === 'installed' && navigator.serviceWorker.controller) coBanMoi(sw); };
      sw.addEventListener('statechange', xong);
      xong();
    };
    xem(r.waiting);
    r.addEventListener('updatefound', () => xem(r.installing));
  }).catch(() => bao('Chưa lưu được app để dùng khi không có mạng. Hãy mở lại khi có mạng.'));
}
