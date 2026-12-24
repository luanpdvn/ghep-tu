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
export const ngungDoc = () => { if (coGiong) speechSynthesis.cancel(); };
// tungTu: mỗi từ là một lượt đọc riêng nên giữa hai từ có quãng nghỉ.
export function doc(chu, tocDo = 1, tungTu = false) {
  if (!coGiong) return;
  speechSynthesis.cancel();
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
let ctx, ra, vang;
function moLoa() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    ra = ctx.createDynamicsCompressor();
    ra.connect(ctx.destination);
    // Tiếng vọng nhẹ cho đỡ khô
    vang = ctx.createGain(); vang.gain.value = .22;
    const tre = ctx.createDelay(.5), lap = ctx.createGain();
    tre.delayTime.value = .13; lap.gain.value = .3;
    vang.connect(tre); tre.connect(lap).connect(tre); tre.connect(ra);
  }
  if (ctx.state !== 'running') ctx.resume();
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
  o.connect(g); g.connect(ra);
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
  s.connect(l).connect(g).connect(ra);
  s.start(t);
}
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

// Sai thì vui tai chứ không gắt: ba kiểu thay nhau để không bị nhàm.
let kieuSai = -1;
export const keuSai = anToan(t => {
  kieuSai = (kieuSai + 1 + Math.floor(Math.random() * 2)) % 3;
  if (kieuSai === 0) {                             // lò xo "boing"
    not(t, 330, { den: 110, dai: .16, to: .22, dang: 'triangle', vong: false });
    not(t + .13, 130, { den: 260, dai: .12, to: .16, dang: 'triangle', vong: false });
    not(t + .24, 230, { den: 95, dai: .2, to: .12, dang: 'triangle', vong: false });
  } else if (kieuSai === 1) {                      // kèn "ua uà"
    not(t, hz(58), { den: hz(57), dai: .17, to: .13, dang: 'sawtooth', vong: false });
    not(t + .17, hz(55), { den: hz(51), dai: .34, to: .13, dang: 'sawtooth', vong: false });
  } else {                                         // hai tiếng gõ trầm "tộc tộc"
    go(t, 50, .28); go(t + .11, 45, .28);
  }
});

// Qua màn: trống dồn, kèn mừng, chuông lấp lánh và vỗ tay. Đúng hết thì thêm một nhịp nữa.
export const keuQuaMan = anToan((t, dungHet = false) => {
  const hop = (luc, ds, dai) => ds.forEach(n => { not(luc, hz(n), { dai, to: .1, dang: 'triangle' }); not(luc, hz(n) * 1.004, { dai, to: .035, dang: 'sawtooth' }); });
  const trong = luc => { not(luc, 150, { den: 48, dai: .2, to: .4, vong: false }); xao(luc, .08, .15, 1800); };
  [0, .12, .24].forEach(d => { trong(t + d); hop(t + d, [60, 64, 67], .13); });
  trong(t + .4); hop(t + .4, [65, 69, 72], .3);
  trong(t + .66); hop(t + .66, [67, 72, 76, 79], .95);
  let cuoi = t + .7;
  if (dungHet) { trong(t + 1.15); trong(t + 1.3); hop(t + 1.3, [72, 76, 79, 84], 1.3); cuoi = t + 1.35; }
  [84, 88, 91, 96, 91, 96, 100, 103].forEach((n, i) => not(cuoi + i * .07, hz(n), { dai: .35, to: .05 }));
  for (let i = 0; i < (dungHet ? 70 : 40); i++) {  // vỗ tay
    xao(cuoi + Math.random() * (dungHet ? 1.7 : 1.1), .03 + Math.random() * .03, .05 + Math.random() * .06, 1100 + Math.random() * 1300);
  }
});
