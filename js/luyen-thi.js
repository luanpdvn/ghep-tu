// Luyện chia động từ theo thì và cấp độ. Mỗi lần mở, câu được ghép ngẫu nhiên từ chủ ngữ + động từ + dấu hiệu thời gian.
import { tron } from './hoc.js';
import { themS, giaiThich as giaiThemS } from './dong-tu.js';

// Nhóm đuôi | động từ | cột 2 | cột 3 | thêm ing | phần sau | nghĩa cả cụm | 1: việc kéo dài được
// Cột 2, 3, ing để trống nếu theo quy tắc.
const BANG = `
o|go|went|gone||to work|đi làm|0
o|do|did|done||the housework|làm việc nhà|1
s|pass||||the park|đi qua công viên|0
s|kiss||||the baby|hôn em bé|0
s|cross||||the street|băng qua đường|0
x|fix||||the car|sửa xe|1
x|relax||||at home|nghỉ ngơi ở nhà|1
ch|watch||||TV|xem tivi|1
ch|teach|taught|taught||English|dạy tiếng Anh|1
ch|catch|caught|caught||the bus|bắt xe buýt|0
sh|wash||||the car|rửa xe|1
sh|brush||||the dog|chải lông cho chó|1
sh|finish||||the work|hoàn thành công việc|0
ies|study||||English|học tiếng Anh|1
ies|carry||||the boxes|khiêng các hộp|1
ies|fly|flew|flown||a kite|thả diều|1
ies|tidy||||the room|dọn phòng|1
ies|try||||new food|thử món mới|0
ys|play||||football|chơi bóng đá|1
ys|play||||chess|chơi cờ|1
ys|buy|bought|bought||fruit|mua trái cây|0
have|have|had|had||fun|vui chơi|1
thuong|eat|ate|eaten||noodles|ăn mì|1
thuong|drink|drank|drunk||milk|uống sữa|1
thuong|read|read|read||the news|đọc tin tức|1
thuong|write|wrote|written||a letter|viết thư|1
thuong|cook||||rice|nấu cơm|1
thuong|walk||||in the park|đi dạo trong công viên|1
thuong|clean||||the house|lau dọn nhà|1
thuong|help||||the teacher|giúp giáo viên|1
thuong|sing|sang|sung||songs|hát|1
thuong|run|ran|run|running|in the park|chạy bộ trong công viên|1
thuong|swim|swam|swum|swimming|in the lake|bơi ở hồ|1
thuong|make|made|made||a cake|làm bánh|1
thuong|ride|rode|ridden||a bike|đạp xe|1
thuong|draw|drew|drawn||a picture|vẽ tranh|1
thuong|take|took|taken||photos|chụp ảnh|1
thuong|sell|sold|sold||flowers|bán hoa|1
thuong|drive|drove|driven||a bus|lái xe buýt|1
thuong|paint||||the wall|sơn tường|1
thuong|listen||||to music|nghe nhạc|1
`;
const themEd = g => (g.endsWith('e') ? g + 'd' : /[^aeiou]y$/.test(g) ? g.slice(0, -1) + 'ied' : g + 'ed');
const themIng = g => (/[^e]e$/.test(g) ? g.slice(0, -1) : g) + 'ing';
export const DONG_TU = BANG.trim().split('\n').map(d => {
  const [nhom, goc, v2, v3, ing, sau, vi, dai] = d.split('|');
  return { nhom, goc, s: themS(goc), v2: v2 || themEd(goc), v3: v3 || v2 || themEd(goc), ing: ing || themIng(goc), batQT: !!v2, sau, vi, dai: dai === '1' };
});

// so: 1 = I, 2 = you hoặc số nhiều, 3 = một người
const CHU_NGU = [['I', 'tôi', 1], ['You', 'bạn', 2], ['We', 'chúng tôi', 2], ['They', 'họ', 2], ['My friends', 'các bạn tôi', 2], ['Lan and Nam', 'Lan và Nam', 2],
  ['He', 'anh ấy', 3], ['She', 'cô ấy', 3], ['My mother', 'mẹ tôi', 3], ['My father', 'bố tôi', 3], ['Nam', 'Nam', 3]].map(([en, vi, so]) => ({ en, vi, so }));
const be = so => ['am', 'are', 'is'][so - 1], beSai = so => (so === 3 ? 'are' : 'is');
const was = so => (so === 2 ? 'were' : 'was'), wasSai = so => (so === 2 ? 'was' : 'were');
const co = so => (so === 3 ? 'has' : 'have'), coSai = so => (so === 3 ? 'have' : 'has');
const lam = so => (so === 3 ? 'does' : 'do'), lamSai = so => (so === 3 ? 'do' : 'does');
const ingSai = v => (v.ing === themIng(v.goc) ? v.goc.endsWith('e') ? v.goc + 'ing' : v.goc.replace(/y$/, 'i') + 'ing' : v.goc + 'ing');
const v2Sai = v => (v.batQT ? v.goc.replace(/e$/, '') + 'ed' : v.goc.endsWith('y') ? (/[^aeiou]y$/.test(v.goc) ? v.goc + 'ed' : v.goc.slice(0, -1) + 'ied') : v.ing);
// “are read”, “was read” có thể hiểu thành câu bị động nên không dùng làm lựa chọn sai.
const beGoc = (be, v) => (v.goc === v.v3 ? 'to ' + v.goc : `${be} ${v.goc}`);

// tro: trợ động từ; phan: phần sau trợ động từ; saiPhan: các dạng sai của phần đó.
// sai: lựa chọn sai của câu khẳng định, đều phải sai chắc chắn với dấu hiệu của câu. hoiSai: trợ động từ sai ở câu hỏi.
// dich: khẳng định, phủ định, câu hỏi. S là chủ ngữ, V là nghĩa của cụm động từ.
export const THI = [
  { ma: 'htd', ten: 'Hiện tại đơn', ct: 'Hiện tại đơn: việc thường làm', dau: 'every day', dang: (v, n) => (n === 3 ? v.s : v.goc),
    tro: lam, phan: v => v.goc, saiPhan: v => [v.s, v.ing], sai: (v, n) => (n === 3 ? [v.goc, v.goc === 'have' ? 'haves' : v.s === v.goc + 's' ? v.goc.replace(/y$/, 'i') + 'es' : v.goc + 's', v.ing] : [v.s, v.ing, beGoc(be(n), v)]),
    troSai: lamSai, hoiSai: n => [lamSai(n), be(n), beSai(n)], dich: ['S V mỗi ngày.', 'S không V mỗi ngày.', 'S có V mỗi ngày không?'] },
  { ma: 'httd', ten: 'Hiện tại tiếp diễn', ct: 'Thì hiện tại tiếp diễn', dau: 'now', keo: true, dang: (v, n) => `${be(n)} ${v.ing}`,
    tro: be, phan: v => v.ing, saiPhan: v => [v.goc, ingSai(v)], sai: (v, n) => [`${beSai(n)} ${v.ing}`, `${be(n)} ${v.goc}`, `${be(n)} ${ingSai(v)}`, v.ing],
    troSai: beSai, hoiSai: n => [beSai(n), lam(n), lamSai(n)], dich: ['S đang V.', 'S không V lúc này.', 'S có đang V không?'] },
  { ma: 'qkd', ten: 'Quá khứ đơn', ct: 'Quá khứ đơn', dau: 'yesterday', dang: v => v.v2,
    tro: () => 'did', phan: v => v.goc, saiPhan: v => [v.v2, v.s], sai: (v, n) => [v.goc, v2Sai(v), v.s, beGoc(was(n), v)],
    troSai: lam, hoiSai: n => [lam(n), was(n), be(n)], dich: ['Hôm qua S đã V.', 'Hôm qua S không V.', 'Hôm qua S có V không?'] },
  { ma: 'tl', ten: 'Tương lai với will', ct: 'Tương lai với will và going to', dau: 'tomorrow', dang: v => 'will ' + v.goc,
    tro: () => 'will', phan: v => v.goc, saiPhan: v => [v.s, 'to ' + v.goc], sai: v => ['will ' + v.ing, 'will to ' + v.goc, 'will ' + v.s],
    hoiSai: n => [be(n), co(n), was(n)], dich: ['Ngày mai S sẽ V.', 'Ngày mai S sẽ không V.', 'Ngày mai S sẽ V chứ?'] },
  { ma: 'httt', ten: 'Tương lai với going to', ct: 'Tương lai với will và going to', dau: 'this weekend', dang: (v, n) => `${be(n)} going to ${v.goc}`,
    tro: be, phan: v => 'going to ' + v.goc, saiPhan: v => ['going ' + v.goc, 'going to ' + v.ing], sai: (v, n) => [`${beSai(n)} going to ${v.goc}`, `${be(n)} going ${v.goc}`, `${be(n)} going to ${v.ing}`],
    troSai: beSai, hoiSai: n => [beSai(n), lam(n), 'will'], dich: ['Cuối tuần này S định V.', 'Cuối tuần này S không định V.', 'Cuối tuần này S có định V không?'] },
  { ma: 'ht', ten: 'Hiện tại hoàn thành', ct: 'Hiện tại hoàn thành', dau: 'already', dauKhac: 'yet', dang: (v, n) => `${co(n)} ${v.v3}`,
    tro: co, phan: v => v.v3, saiPhan: v => [v.v2, v.goc, v.ing], sai: (v, n) => [`${coSai(n)} ${v.v3}`, `${co(n)} ${v.v2}`, `${co(n)} ${v.goc}`, `${co(n)} ${v.ing}`, `${co(n)} ${v.s}`],
    troSai: coSai, hoiSai: n => [coSai(n), lam(n), be(n)], dich: ['S đã V rồi.', 'S vẫn chưa V.', 'S đã V chưa?'] },
  { ma: 'qktd', ten: 'Quá khứ tiếp diễn', ct: 'Quá khứ tiếp diễn', dau: 'at eight last night', keo: true, dang: (v, n) => `${was(n)} ${v.ing}`,
    tro: was, phan: v => v.ing, saiPhan: v => [v.goc, ingSai(v)], sai: (v, n) => [`${wasSai(n)} ${v.ing}`, `${was(n)} ${v.goc}`, `${be(n)} ${v.ing}`],
    troSai: wasSai, hoiSai: n => [wasSai(n), 'did', be(n)], dich: ['Lúc tám giờ tối qua S đang V.', 'Lúc tám giờ tối qua S không V.', 'Lúc tám giờ tối qua S có đang V không?'] },
  { ma: 'qkht', ten: 'Quá khứ hoàn thành', ct: 'Quá khứ hoàn thành', dau: 'before the party started', dang: v => 'had ' + v.v3,
    tro: () => 'had', phan: v => v.v3, saiPhan: v => [v.v2, v.goc, v.ing], sai: (v, n) => [`had ${v.v2}`, `had ${v.goc}`, `${co(n)} ${v.v3}`, `had ${v.ing}`, `had ${v.s}`],
    troSai: co, hoiSai: n => [co(n), was(n), be(n)], dich: ['Trước khi bữa tiệc bắt đầu, S đã V rồi.', 'Trước khi bữa tiệc bắt đầu, S vẫn chưa V.', 'Trước khi bữa tiệc bắt đầu, S đã V chưa?'] },
  { ma: 'hthttd', ten: 'Hiện tại hoàn thành tiếp diễn', ct: 'Hiện tại hoàn thành tiếp diễn', dau: 'for an hour', keo: true, dang: (v, n) => `${co(n)} been ${v.ing}`,
    tro: co, phan: v => 'been ' + v.ing, sai: (v, n) => [`${coSai(n)} been ${v.ing}`, `${co(n)} being ${v.ing}`, `${co(n)} been ${v.goc}`],
    hoiSai: n => [coSai(n), be(n), lam(n)], dich: ['S đã V được một tiếng rồi.', null, 'S đã V được một tiếng rồi à?'] },
  { ma: 'qkhttd', ten: 'Quá khứ hoàn thành tiếp diễn', ct: 'Quá khứ hoàn thành tiếp diễn', dau: 'for an hour when the phone rang', keo: true, dang: v => 'had been ' + v.ing,
    tro: () => 'had', phan: v => 'been ' + v.ing, sai: (v, n) => [`${co(n)} been ${v.ing}`, `had being ${v.ing}`, `had been ${v.goc}`],
    hoiSai: n => [co(n), was(n), 'did'], dich: ['Khi điện thoại reo, S đã V được một tiếng.', null, 'Khi điện thoại reo, S đã V được một tiếng rồi à?'] },
  { ma: 'tltd', ten: 'Tương lai tiếp diễn', ct: 'Tương lai tiếp diễn', dau: 'at this time tomorrow', keo: true, dang: v => 'will be ' + v.ing,
    tro: () => 'will', phan: v => 'be ' + v.ing, saiPhan: v => ['be ' + v.goc, 'being ' + v.ing], sai: v => ['will ' + v.ing, 'will be ' + v.goc, 'will being ' + v.ing],
    hoiSai: n => [be(n), lam(n), co(n)], dich: ['Giờ này ngày mai S sẽ đang V.', 'Giờ này ngày mai S sẽ không V.', 'Giờ này ngày mai S có đang V không?'] },
  { ma: 'tlht', ten: 'Tương lai hoàn thành', ct: 'Tương lai hoàn thành', dau: 'by this time tomorrow', keo: true, dang: v => 'will have ' + v.v3,
    tro: () => 'will', phan: v => 'have ' + v.v3, saiPhan: v => ['has ' + v.v3, 'have ' + v.ing], sai: v => ['will has ' + v.v3, 'will have ' + v.ing, 'will ' + v.v3 + ' have'],
    hoiSai: n => [lam(n), be(n), 'had'], dich: ['Trước giờ này ngày mai, S sẽ V xong rồi.', 'Trước giờ này ngày mai, S sẽ chưa V xong.', 'Trước giờ này ngày mai, S sẽ V xong chưa?'] },
  { ma: 'tlhttd', ten: 'Tương lai hoàn thành tiếp diễn', ct: 'Tương lai hoàn thành tiếp diễn', dau: 'for two hours by noon', keo: true, dang: v => 'will have been ' + v.ing,
    tro: () => 'will', phan: v => 'have been ' + v.ing, sai: v => ['will has been ' + v.ing, 'will have being ' + v.ing, 'will have been ' + v.goc],
    hoiSai: n => [be(n), lam(n), 'had'], dich: ['Đến trưa, S sẽ V được hai tiếng.', null, 'Đến trưa, S sẽ V được hai tiếng rồi à?'] },
];
export const TRON = { ma: 'tron', ten: 'Trộn các thì' };
export const CAP_LUYEN = [
  { ten: 'Dễ', ta: 'Ba lựa chọn, có nhắc tên thì' },
  { ten: 'Vừa', ta: 'Bốn lựa chọn, đủ mọi chủ ngữ' },
  { ten: 'Khó', ta: 'Có câu phủ định và câu hỏi' },
  { ten: 'Rất khó', ta: 'Tự ghép từng chữ cái, không có lựa chọn' },
];

const hoa = s => s[0].toUpperCase() + s.slice(1);
const phuDinh = tro => ({ am: 'am not', will: "won't" }[tro] ?? tro + "n't");
const mot = (ds, rnd) => ds[Math.floor(rnd() * ds.length)];
const TEN_NHOM = {
  ing: v => `${v.goc} ${/[^e]e$/.test(v.goc) ? 'bỏ e rồi thêm ing' : v.ing.length === v.goc.length + 4 ? 'nhân đôi chữ cuối rồi thêm ing' : 'thêm ing'} thành ${v.ing}`,
  v2: v => (v.batQT ? `${v.goc} là động từ bất quy tắc: ${v.goc}, ${v.v2}, ${v.v3}` : `${v.goc} ${v.v2.endsWith('ied') ? 'đổi y thành ied' : 'thêm ed'}: ${v.v2}`),
};

// loai: 0 khẳng định, 1 phủ định, 2 câu hỏi
export function taoCau(t, v, cn, loai) {
  const n = cn.so, dau = loai && t.dauKhac ? t.dauKhac : t.dau, tro = t.tro(n);
  let truoc, dapAn, sau, sai;
  if (loai === 2) {
    const chu = /^(Nam|Lan)/.test(cn.en) ? cn.en : cn.en.toLowerCase();
    truoc = ''; dapAn = hoa(tro); sau = ` ${chu} ${t.phan(v)} ${v.sau} ${dau}?`; sai = t.hoiSai(n).map(hoa);
  } else {
    truoc = cn.en + ' '; sau = ` ${v.sau} ${dau}.`;
    dapAn = loai ? `${phuDinh(tro)} ${t.phan(v)}` : t.dang(v, n);
    sai = loai ? [...(t.troSai ? [`${phuDinh(t.troSai(n))} ${t.phan(v)}`] : []), ...t.saiPhan(v).map(p => `${phuDinh(tro)} ${p}`), `not ${t.phan(v)}`] : t.sai(v, n);
  }
  const s = cn.vi, cau = truoc + dapAn + sau;
  const dich = hoa(t.dich[loai].replace(/\bS\b/, () => s).replace(/\bV\b/, () => v.vi));
  const chu = loai === 2 ? `Câu hỏi thì đưa ${tro} lên đầu, động từ phía sau là “${t.phan(v)}”.`
    : loai === 1 ? `Câu phủ định dùng ${phuDinh(tro)}, theo sau là “${t.phan(v)}”.`
      : t.ma === 'htd' ? (n === 3 ? (v.goc === 'have' ? '' : `Chủ ngữ ${cn.en} là một người nên động từ thêm s hoặc es. `) + giaiThemS(v.goc, v.s) : `Chủ ngữ ${cn.en} không phải he, she, it nên giữ nguyên ${v.goc}.`)
        : t.ma === 'qkd' ? `${hoa(TEN_NHOM.v2(v))}.`
          : `Chủ ngữ ${cn.en} đi với ${tro}, động từ là “${t.phan(v)}”.${/ing$/.test(t.phan(v)) ? ` ${hoa(TEN_NHOM.ing(v))}.` : t.phan(v).endsWith(v.v3) && v.v3 !== v.goc ? ` ${hoa(TEN_NHOM.v2(v))}.` : ''}`;
  return { id: cau, cau, dich, truoc, dapAn, sau, goc: v.goc, en: dapAn, loai, thi: t.ma, ct: t.ct, tenThi: t.ten,
    sai: [...new Set(sai)].filter(x => x !== dapAn), giai: `Dấu hiệu “${dau}” cho biết đây là thì ${t.ten.toLowerCase()}. ${chu}` };
}

// Hiện tại đơn: mỗi lượt có đủ các đuôi o, s, x, ch, sh, y và have. Thì khác: xen động từ có quy tắc và bất quy tắc.
function chonDongTu(t, rnd) {
  const kho = tron(DONG_TU.filter(v => v.dai || !t.keo), rnd);
  if (t.ma !== 'htd') return kho;
  const dau = ['o', 's', 'x', 'ch', 'sh', 'ies', 'ys', 'have'].map(n => kho.find(v => v.nhom === n));
  return [...tron(dau, rnd), ...kho.filter(v => !dau.includes(v) && v.nhom === 'thuong')];
}
export function taoBaiLuyen(ma, cap, rnd = Math.random) {
  const t = THI.find(x => x.ma === ma), muc = [], daDung = new Set(), khoRieng = t && chonDongTu(t, rnd);
  // Trộn các thì: cấp dễ lấy 5 thì hay gặp, cấp vừa 8 thì, cấp khó lấy hết.
  const cacThi = t ? null : tron(THI.slice(0, [5, 8, 13, 13][cap - 1]), rnd);
  for (let i = 0; i < 10; i++) {
    const th = t ?? cacThi[i % cacThi.length];
    const v = (khoRieng ?? chonDongTu(th, rnd)).find(x => !daDung.has(x));
    daDung.add(v);
    let loai = cap < 3 ? 0 : cap === 3 ? i % 3 : i % 2;      // tự ghép chữ chỉ có khẳng định và phủ định
    if (!th.dich[loai]) loai = cap === 3 ? 2 * (i % 2) : 0;
    // Hiện tại đơn cần nhiều câu he, she, it để luyện thêm s.
    const soIt = th.ma === 'htd' && loai === 0 && (cap === 1 || rnd() < .7);
    const m = taoCau(th, v, mot(CHU_NGU.filter(c => (soIt ? c.so === 3 : loai !== 2 || !['I', 'We'].includes(c.en))), rnd), loai);
    m.sai = tron(m.sai, rnd).slice(0, cap === 1 ? 2 : 3);
    if (cap === 1) m.nhac = `Thì ${th.ten.toLowerCase()}`;
    muc.push(m);
  }
  const ten = (t ?? TRON).ten, c = CAP_LUYEN[cap - 1];
  return { id: `luyen/${ma}/${cap}`, luyen: { ma, cap }, kieu: cap === 4 ? 'dien' : 'dien-cau', ten, ct: t?.ct, chung: `Cấp ${c.ten.toLowerCase()}: ${c.ta[0].toLowerCase()}${c.ta.slice(1)}. Mỗi lần chơi là 10 câu khác nhau.`, muc };
}
export const maSao = (ma, cap) => [cap === 4 ? 'dien' : 'dien-cau', `luyen/${ma}/${cap}`];
