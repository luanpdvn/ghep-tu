// Đọc từ bằng giọng có sẵn trong máy và tiếng báo đúng/sai tự tạo, nên không cần mạng.
import { tachTu } from './hoc.js';
let giong = null;
function timGiong() {
  const ds = speechSynthesis.getVoices().filter(v => /^en[-_]US/i.test(v.lang));
  giong = ds.find(v => /samantha/i.test(v.name)) || ds.find(v => v.localService) || ds[0] || null;
}
export const coGiong = 'speechSynthesis' in window;
if (coGiong) {
  timGiong();
  speechSynthesis.addEventListener?.('voiceschanged', timGiong);
}
let dangDoc = [];   // giữ lại để máy không dọn mất câu còn đang chờ đọc
let hen;
export const ngungDoc = () => { clearTimeout(hen); if (coGiong && (speechSynthesis.speaking || speechSynthesis.pending)) speechSynthesis.cancel(); };
// Chờ tiếng báo sai kêu xong rồi mới đọc
export const docSau = (f, ms) => { ngungDoc(); hen = setTimeout(f, ms); };
// tungTu: mỗi từ là một lượt đọc riêng nên giữa hai từ có quãng nghỉ.
export function doc(chu, tocDo = 1, tungTu = false) {
  if (!coGiong) return;
  ngungDoc();
  dangDoc = (tungTu ? tachTu(chu) : [chu]).map(c => {
    const u = new SpeechSynthesisUtterance(c);
    u.lang = 'en-US';
    if (giong) u.voice = giong;
    u.rate = tocDo;
    return u;
  });
  for (const u of dangDoc) speechSynthesis.speak(u);
}

/* ---------- Tiếng trong trò chơi, tự tạo nên không cần file nhạc ---------- */
let ctx, ra, vang, dich;   // dich: nơi các nốt đang được nối vào
let lucMo = 0, moc = null;
// iPhone hay treo bộ phát tiếng sau khi app chạy nền hoặc có cuộc gọi: đồng hồ của nó đứng yên dù vẫn báo đang chạy.
function biTreo() {
  const nay = performance.now();
  if (nay - lucMo < 1000) return false;
  if (ctx.state !== 'running') return true;
  const cu = moc;
  if (!cu || nay - cu.luc > 300) moc = { luc: nay, gio: ctx.currentTime };
  return !!cu && nay - cu.luc > 300 && ctx.currentTime === cu.gio;
}
function moLoa() {
  // Chỉ mở lại được khi người dùng vừa chạm màn hình
  if (ctx && navigator.userActivation?.isActive !== false && biTreo()) {
    ctx.close().catch(() => {});
    ctx = nhac = moc = null;
  }
  if (!ctx) {
    // Để tiếng vẫn phát khi iPhone đang gạt im lặng (iOS 16.4 trở lên)
    if (navigator.audioSession) try { navigator.audioSession.type = 'playback'; } catch { /* máy không cho đổi */ }
    lucMo = performance.now();
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    ra = ctx.createDynamicsCompressor();
    ra.connect(ctx.destination);
    dich = ra;
    // Tiếng vọng nhẹ cho đỡ khô
    vang = ctx.createGain(); vang.gain.value = .22;
    const tre = ctx.createDelay(.5), lap = ctx.createGain();
    tre.delayTime.value = .13; lap.gain.value = .3;
    vang.connect(tre); tre.connect(lap).connect(tre); tre.connect(ra);
  }
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
  return ctx.currentTime + .01;
}
const hz = not => 440 * 2 ** ((not - 69) / 12);   // số nốt MIDI sang tần số

function not(t, tan, { dai = .3, to = .2, dang = 'sine', den = tan, vong = true } = {}) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = dang;
  o.frequency.setValueAtTime(tan, t);
  if (den !== tan) o.frequency.exponentialRampToValueAtTime(den, t + dai);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(to, t + .006);
  g.gain.exponentialRampToValueAtTime(.0008, t + dai);
  o.connect(g); g.connect(dich);
  if (vong) g.connect(vang);
  o.start(t); o.stop(t + dai + .02);
}
// Tiếng gõ kiểu đàn gỗ: nốt chính cộng một bồi âm ngắn
function go(t, n, to = .22) {
  not(t, hz(n), { dai: .38, to });
  not(t, hz(n) * 4, { dai: .07, to: to * .35 });
}
function xao(t, dai, to, tan) {
  const n = Math.floor(ctx.sampleRate * dai), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  const s = ctx.createBufferSource(), l = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = b; l.type = 'bandpass'; l.frequency.value = tan; l.Q.value = .8;
  g.gain.setValueAtTime(to, t);
  g.gain.exponentialRampToValueAtTime(.0008, t + dai);
  s.connect(l).connect(g).connect(dich);
  s.start(t);
}
// Gọi ở mỗi lần chạm để loa luôn sẵn sàng, kể cả khi tiếng phát sau đó một chút.
export const giuLoa = () => { try { moLoa(); } catch { /* không có loa */ } };
export const loaChay = () => ctx?.state === 'running' && ctx.currentTime > 0;
const anToan = f => (...a) => { try { f(moLoa(), ...a); } catch { /* máy không cho phát tiếng thì bỏ qua */ } };

// Đặt một chữ hoặc một từ xuống
export const keuCham = anToan(t => { xao(t, .03, .16, 2400); not(t, hz(76), { dai: .09, to: .07, vong: false }); });

// Đúng liên tiếp thì tiếng leo dần theo thang âm; mỗi 5 lần đúng có thêm chuỗi lấp lánh.
const THANG = [60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84];
export const keuDung = anToan((t, chuoi = 1) => {
  const n = THANG[Math.min(chuoi - 1, THANG.length - 1)];
  xao(t, .035, .25, 2400);                         // tiếng "tách" khi hai mảnh khớp
  go(t, n); go(t + .07, n + 7);
  if (chuoi >= 3) go(t + .14, n + 12, .16);
  if (chuoi % 5 === 0) [0, 4, 7, 12, 16, 19].forEach((k, i) => not(t + .2 + i * .045, hz(n + 12 + k), { dai: .25, to: .08, dang: 'triangle' }));
});

// Sai: còi báo trầm kiểu game show, "è" ngắn rồi "èèè" dài. Hai sóng lệch nhau một chút tạo tiếng rè.
function coi(t, dai) {
  const g = ctx.createGain(), l = ctx.createBiquadFilter();
  l.type = 'lowpass'; l.frequency.value = 3200;       // bớt chói
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(.16, t + .012);
  g.gain.setValueAtTime(.16, t + dai - .05);
  g.gain.linearRampToValueAtTime(0, t + dai);
  for (const [tan, dang] of [[185, 'sawtooth'], [196, 'sawtooth'], [93, 'square']]) {
    const o = ctx.createOscillator();
    o.type = dang; o.frequency.value = tan;
    o.connect(l); o.start(t); o.stop(t + dai + .02);
  }
  l.connect(g).connect(ra);
}
export const keuSai = anToan(t => { coi(t, .17); coi(t + .24, .5); });

// Nhạc chúc mừng khi qua màn, tự soạn. Mỗi ô nhịp 4 phách: giai điệu "nốt:số phách", hợp âm, nốt trầm.
const PHACH = 60 / 138;
const O_NHIP = {
  C: ['67:.5 72:.5 76:1 76:.5 74:.5 76:1', [60, 64, 67], 48],
  F: ['81:1 81:.5 79:.5 77:1 81:1', [60, 65, 69], 41],
  Am: ['76:.5 81:.5 84:1 83:.5 81:.5 76:1', [60, 64, 69], 45],
  G: ['79:.5 81:.5 83:1 81:.5 83:.5 86:1', [59, 62, 67], 43],
  het: ['84:.5 84:.5 84:3', [60, 64, 67, 72], 48],
};
let nhac = null;
export function ngungNhac() {
  if (!nhac) return;
  nhac.gain.setTargetAtTime(0, ctx.currentTime, .05);   // tắt dần cho khỏi bụp
  nhac = null;
}
// Làm đúng hết thì bản nhạc dài hơn: 4 ô nhịp thay vì 2, rồi tới đoạn kết.
export const nhacChucMung = anToan((t, dungHet = false) => {
  ngungNhac();
  nhac = dich = ctx.createGain();
  nhac.gain.value = 1.5;
  nhac.connect(ra); nhac.connect(vang);
  try {
    const k = { vong: false };
    const ken = (luc, n, dai, to = .15) => { not(luc, hz(n), { ...k, dai, to, dang: 'triangle' }); not(luc, hz(n) * 1.004, { ...k, dai, to: to * .6, dang: 'sawtooth' }); not(luc, hz(n - 12), { ...k, dai, to: to * .35, dang: 'sawtooth' }); not(luc, hz(n + 12), { ...k, dai: dai * .6, to: to * .3 }); };
    const trong = luc => not(luc, 150, { ...k, den: 48, dai: .2, to: .4 });
    const vo = luc => [0, .012, .025].forEach(d => xao(luc + d, .09, .2, 1500));
    const hop = (luc, ds, dai) => ds.forEach(n => not(luc, hz(n), { ...k, dai, to: .055, dang: 'triangle' }));
    for (const o of dungHet ? ['C', 'F', 'Am', 'G', 'het'] : ['C', 'G', 'het']) {
      const [giai, ds, tram] = O_NHIP[o], het = o === 'het';
      let luc = t;
      for (const x of giai.split(' ')) {
        const [n, dai] = x.split(':').map(Number);
        ken(luc, n, Math.max(dai * PHACH * 1.15, .3));
        if (het) { ken(luc, n - 8, dai * PHACH, .08); trong(luc); vo(luc); hop(luc, ds, dai * PHACH); not(luc, hz(tram), { ...k, dai: dai * PHACH, to: .2, dang: 'triangle' }); }
        luc += dai * PHACH;
      }
      if (!het) for (let i = 0; i < 4; i++) {
        const p = t + i * PHACH;
        i % 2 ? vo(p) : trong(p);
        not(p, hz(i % 2 ? tram + 7 : tram), { ...k, dai: .32, to: .2, dang: 'triangle' });
        hop(p + PHACH / 2, ds, .2); xao(p + PHACH / 2, .03, .1, 7000);
      }
      t = het ? t + PHACH : luc;
    }
    [84, 88, 91, 96, 91, 96, 100, 103].forEach((n, i) => not(t + i * .07, hz(n), { ...k, dai: .35, to: .05 }));
    for (let i = 0; i < (dungHet ? 80 : 45); i++) {  // vỗ tay
      xao(t + Math.random() * 1.6, .03 + Math.random() * .03, .05 + Math.random() * .06, 1100 + Math.random() * 1300);
    }
  } finally { dich = ra; }
});
