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
function text(str, { x = 960, y = 460, size = 300, maxW = 1600, weight = 900, c = C.bright, amber = .14, step = 4, max = 4600, accent = false, ok = false } = {}) {
  og.clearRect(0, 0, W, H); og.font = `${weight} ${size}px Unbounded`;
  const w = og.measureText(str).width; if (w > maxW) { size *= maxW / w; og.font = `${weight} ${size}px Unbounded`; }
  og.fillStyle = '#fff'; og.textAlign = 'center'; og.textBaseline = 'middle'; og.fillText(str, x, y);
  const p = sampleAlpha(150, step, (xx, yy) => ({ x: xx, y: yy, c: ok ? C.ok : Math.random() < amber ? C.amber : c, j: 1 })).slice(0, max);
  return shape(p, g => {
    g.font = `${weight} ${size}px Unbounded`; g.textAlign = 'center'; g.textBaseline = 'middle';
    const gr = g.createLinearGradient(0, y - size * .45, 0, y + size * .45);
    if (accent) { gr.addColorStop(0, '#ffd08a'); gr.addColorStop(1, '#ff9f1c'); } else if (ok) { gr.addColorStop(0, '#c9ffe0'); gr.addColorStop(1, '#4fd18b'); } else { gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#a9bbe0'); }
    glow(g, accent ? 'rgba(255,181,71,.35)' : ok ? 'rgba(110,226,160,.38)' : 'rgba(140,165,210,.40)', 46); g.fillStyle = gr; g.fillText(str, x, y);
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

/* крива Безьє (дуга карти) */
function arc(x1, y1, x2, y2, lift, c, gap = 8, alpha = .85) {
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2 - lift, L = Math.hypot(x2 - x1, y2 - y1) + lift, n = Math.max(6, L / gap | 0), p = [];
  for (let k = 0; k <= n; k++) { const t = k / n, u = 1 - t; p.push({ x: u * u * x1 + 2 * u * t * mx + t * t * x2, y: u * u * y1 + 2 * u * t * my + t * t * y2, c }); }
  return shape(p, g => { glow(g, rgba(c, .45), 10); g.setLineDash([2, 8]); g.strokeStyle = rgba(c, alpha); g.lineWidth = 2.2; g.beginPath(); g.moveTo(x1, y1); g.quadraticCurveTo(mx, my, x2, y2); g.stroke(); g.setLineDash([]); });
}
/* контур заокругленого прямокутника */
function rrect(x, y, w, h, r, c, gap = 7) {
  const p = [], path = g => { g.beginPath(); g.roundRect(x, y, w, h, r); };
  const per = 2 * (w + h - 4 * r) + 2 * Math.PI * r, n = per / gap | 0;
  for (let k = 0; k < n; k++) {
    let d = k * gap, q;
    const seg = [w - 2 * r, Math.PI * r / 2, h - 2 * r, Math.PI * r / 2, w - 2 * r, Math.PI * r / 2, h - 2 * r, Math.PI * r / 2];
    let i = 0; while (d > seg[i]) { d -= seg[i]; i = (i + 1) % 8; }
    const arcPt = (cx, cy, a0) => { const a = a0 + d / r; return { x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r }; };
    q = [() => ({ x: x + r + d, y }), () => arcPt(x + w - r, y + r, -Math.PI / 2), () => ({ x: x + w, y: y + r + d }), () => arcPt(x + w - r, y + h - r, 0),
         () => ({ x: x + w - r - d, y: y + h }), () => arcPt(x + r, y + h - r, Math.PI / 2), () => ({ x, y: y + h - r - d }), () => arcPt(x + r, y + r, Math.PI)][i]();
    p.push({ ...q, c });
  }
  return shape(p, g => { glow(g, rgba(c, .5), 16); g.strokeStyle = rgba(c, .9); g.lineWidth = 2; path(g); g.stroke(); });
}
/* галочка в колі */
function check(cx, cy, r, c) {
  const pts = [[-.42, .02], [-.12, .32], [.45, -.3]], p = [];
  for (let s = 0; s < 2; s++) { const [a, b] = [pts[s], pts[s + 1]]; for (let k = 0; k <= 14; k++) { const t = k / 14; p.push({ x: cx + (a[0] + (b[0] - a[0]) * t) * r, y: cy + (a[1] + (b[1] - a[1]) * t) * r, c: C.bright }); } }
  const d = disc(cx, cy, r, 160, c);
  return merge(d, shape(p, g => { g.shadowBlur = 0; g.strokeStyle = '#05070d'; g.lineWidth = r * .16; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(cx + pts[0][0] * r, cy + pts[0][1] * r); g.lineTo(cx + pts[1][0] * r, cy + pts[1][1] * r); g.lineTo(cx + pts[2][0] * r, cy + pts[2][1] * r); g.stroke(); }));
}
