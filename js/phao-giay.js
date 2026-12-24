// Pháo giấy khi qua màn: các mảnh ghép nhỏ bung lên rồi rơi xuống, bắn nhiều đợt cho hết bản nhạc.
const MAU = ['#2447C9', '#FFC22E', '#147A4F', '#FFFFFF', '#F0648A'];
export function banPhao(nhieu) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.querySelector('#phao')?.remove();
  const c = document.createElement('canvas'), g = c.getContext('2d');
  c.id = 'phao';
  c.setAttribute('aria-hidden', 'true');
  const W = innerWidth, H = innerHeight, ti = Math.min(devicePixelRatio || 1, 2);
  c.width = W * ti; c.height = H * ti;
  g.scale(ti, ti);
  document.body.append(c);
  // Đợt cuối trùng với đoạn kết của nhacChucMung
  const dot = nhieu ? [0, 1.75, 3.5, 5.2, 7] : [0, 1.75, 3.5], tong = dot.at(-1) + 3.2;
  const manh = Array.from({ length: dot.length * 50 }, (_, i) => {
    const trai = i % 2 === 0, goc = (trai ? -1.05 : -2.09) + (Math.random() - .5) * .8, v = H * (.75 + Math.random() * .65);
    return { x: trai ? 0 : W, y: H * .72, vx: Math.cos(goc) * v * .62, vy: Math.sin(goc) * v, q: Math.random() * 6, vq: (Math.random() - .5) * 9, r: 5 + Math.random() * 4, m: MAU[i % MAU.length], tre: dot[Math.floor(i / 50)] };
  });
  const dau = performance.now();
  let truoc = dau;
  const ve = nay => {
    const dt = Math.min((nay - truoc) / 1000, .04), t = (nay - dau) / 1000;
    truoc = nay;
    if (t > tong || !c.isConnected) return c.remove();
    g.clearRect(0, 0, W, H);
    g.globalAlpha = Math.min(1, Math.max(0, (tong - t) / .8));
    for (const p of manh) {
      if (t < p.tre || p.y > H + 20) continue;
      p.vy += H * 1.15 * dt; p.vx *= 1 - .9 * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.q += p.vq * dt;
      g.save();
      g.translate(p.x, p.y); g.rotate(p.q);
      g.fillStyle = p.m;
      g.fillRect(-p.r, -p.r * .7, p.r * 2, p.r * 1.4);
      g.beginPath(); g.arc(p.r, 0, p.r * .45, 0, 7); g.fill();
      g.restore();
    }
    requestAnimationFrame(ve);
  };
  requestAnimationFrame(ve);
  setTimeout(() => c.remove(), tong * 1000 + 900);              // phòng khi app chạy nền, hoạt ảnh bị ngưng
}
