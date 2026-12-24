// Đọc từ bằng giọng có sẵn trong máy và tiếng báo đúng/sai tự tạo, nên không cần mạng.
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
export function doc(chu, cham = false) {
  if (!coGiong) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(chu);
  u.lang = 'en-US';
  if (giong) u.voice = giong;
  u.rate = cham ? 0.6 : 0.9;
  speechSynthesis.speak(u);
}

let ctx;
export function keu(kieu) {
  try {
    ctx ??= new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state !== 'running') ctx.resume();
    const not = { dung: [[660, 0], [990, .07]], sai: [[190, 0]], het: [[523, 0], [659, .11], [784, .22], [1047, .33]] }[kieu];
    for (const [hz, tre] of not) {
      const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + tre;
      o.type = kieu === 'sai' ? 'triangle' : 'sine';
      o.frequency.value = hz;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(.12, t + .01);
      g.gain.exponentialRampToValueAtTime(.001, t + .2);
      o.connect(g).connect(ctx.destination);
      o.start(t); o.stop(t + .22);
    }
  } catch { /* máy không cho phát tiếng thì bỏ qua */ }
}
