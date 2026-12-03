/* ============================================================
   SHAPES — кожна функція повертає {p: точки, draw: g => векторна копія}
   ============================================================ */
const off = document.createElement('canvas'); off.width = W; off.height = H;
const og = off.getContext('2d', { willReadFrequently: true });
const shape = (p, draw) => ({ p, draw });
const merge = (...xs) => ({ p: xs.flatMap(x => x.p), draw: g => xs.forEach(x => x.draw && x.draw(g)) });
const glow = (g, color, blur) => { g.shadowColor = color; g.shadowBlur = blur * SC * dpr; };

function sampleAlpha(th, step, mk) {
  const d = og.getImageData(0, 0, W, H).data, p = [];
  for (let y = 0; y < H; y += step) for (let x = (y / step % 2) * step / 2; x < W; x += step)
    if (d[((y * W + (x | 0)) << 2) + 3] > th) p.push(mk(x, y));
  return shuffle(p);
}

/* слово або число шрифтом Unbounded */
function text(str, { x = 960, y = 460, size = 300, maxW = 1600, weight = 900, c = C.bright, amber = .14, step = 4, max = 4600, accent = false } = {}) {
  og.clearRect(0, 0, W, H); og.font = `${weight} ${size}px Unbounded`;
  const w = og.measureText(str).width; if (w > maxW) { size *= maxW / w; og.font = `${weight} ${size}px Unbounded`; }
  og.fillStyle = '#fff'; og.textAlign = 'center'; og.textBaseline = 'middle'; og.fillText(str, x, y);
  const p = sampleAlpha(150, step, (xx, yy) => ({ x: xx, y: yy, c: Math.random() < amber ? C.amber : c, j: 1 })).slice(0, max);
  return shape(p, g => {
    g.font = `${weight} ${size}px Unbounded`; g.textAlign = 'center'; g.textBaseline = 'middle';
    const gr = g.createLinearGradient(0, y - size * .45, 0, y + size * .45);
    if (accent) { gr.addColorStop(0, '#ffd08a'); gr.addColorStop(1, '#ff9f1c'); } else { gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#a9bbe0'); }
    glow(g, accent ? 'rgba(255,181,71,.35)' : 'rgba(140,165,210,.40)', 46); g.fillStyle = gr; g.fillText(str, x, y);
  });
}

/* логотип MTWTU LAW HUB (золотий знак) */
let LOGO_IMG = null;
function logo(x, y, w) {
  if (!LOGO_IMG) return text('LAW HUB', { y: y + 200, size: 300 });
  const h = w * LOGO_IMG.height / LOGO_IMG.width;
  og.clearRect(0, 0, W, H); og.drawImage(LOGO_IMG, x, y, w, h);
  const p = sampleAlpha(110, 4, (xx, yy) => ({ x: xx, y: yy, c: Math.random() < .12 ? C.bright : C.gold, j: 1 })).slice(0, 6400);
  return shape(p, g => { glow(g, 'rgba(222,180,112,.30)', 40); g.drawImage(LOGO_IMG, x, y, w, h); });
}

/* геометрія */
function ring(cx, cy, r, n, c, th = 5, lw = 2.5) {
  const p = []; for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2, rr = r + (Math.random() - .5) * th; p.push({ x: cx + Math.cos(a) * rr, y: cy + Math.sin(a) * rr, c }); }
  return shape(p, g => { glow(g, rgba(c, .5), 14); g.strokeStyle = rgba(c, 1); g.lineWidth = lw; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke(); });
}
function disc(cx, cy, r, n, c) {
  const p = [], ga = Math.PI * (3 - Math.sqrt(5));
  for (let k = 0; k < n; k++) { const rr = r * Math.sqrt((k + .5) / n), a = k * ga; p.push({ x: cx + Math.cos(a) * rr, y: cy + Math.sin(a) * rr, c }); }
  return shape(p, g => {
    const gr = g.createRadialGradient(cx - r * .3, cy - r * .3, r * .1, cx, cy, r);
    gr.addColorStop(0, rgba(c, 1)); gr.addColorStop(1, rgba(c, .78));
    glow(g, rgba(c, .55), r * .9); g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill();
  });
}
function line(x1, y1, x2, y2, c, gap = 9, alpha = .7) {
  const p = [], L = Math.hypot(x2 - x1, y2 - y1), n = Math.max(2, L / gap | 0);
  for (let k = 0; k <= n; k++) { const t = k / n; p.push({ x: x1 + (x2 - x1) * t, y: y1 + (y2 - y1) * t, c }); }
  return shape(p, g => { g.shadowBlur = 0; g.setLineDash([1, 9]); g.strokeStyle = rgba(c, alpha); g.lineWidth = 2.4; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); g.setLineDash([]); });
}
function rect(x, y, w, h, c, step = 6) {
  const p = []; for (let yy = y; yy < y + h; yy += step) for (let xx = x; xx < x + w; xx += step) p.push({ x: xx, y: yy, c });
  return shape(p, g => {
    const gr = g.createLinearGradient(x, 0, x + w, 0); gr.addColorStop(0, rgba(c, .55)); gr.addColorStop(1, rgba(c, 1));
    glow(g, rgba(c, .4), 18); g.fillStyle = gr; g.fillRect(x, y, w, h);
  });
}
