/* ============================================================
   ENGINE — сцена 1920×1080, частинки та «чистий» шар.
   Кожен крок = набір точок (куди летять частинки) + функція
   draw(g), що малює ту саму фігуру векторно. Частинки збирають
   фігуру, потім проявляється чіткий шар, а частинки гаснуть.
   ============================================================ */
const W = 1920, H = 1080, N = 8200;
const CRISP_DELAY = 1250;   // мс від початку кроку до появи чіткого шару
const CRISP_FADE  = 750;    // тривалість проявлення
const PARTICLE_REST = 0.08; // яскравість частинок під чітким шаром
const stage = document.getElementById('stage'), cv = document.getElementById('fx'), ctx = cv.getContext('2d');
let SC = 1, dpr = 1; // масштаб сцени та щільність пікселів

// кольори частинок (індекси використовуються у фігурах)
const COL = [[140,165,210],[223,232,248],[255,181,71],[80,98,138],[95,127,184],[222,180,112],[110,226,160]];
const C = { cool:0, bright:1, amber:2, dim:3, deep:4, gold:5, ok:6 };
const rgba = (i, a = 1) => `rgba(${COL[i][0]},${COL[i][1]},${COL[i][2]},${a})`;

let bg;
let ROT = false; // телефон у портреті: сцену повернуто на 90°, щоб займала весь екран
function fit() {
  ROT = matchMedia('(pointer:coarse)').matches && innerHeight > innerWidth * 1.05;
  const vw = ROT ? innerHeight : innerWidth, vh = ROT ? innerWidth : innerHeight;
  SC = Math.min(vw / W, vh / H); dpr = Math.min(devicePixelRatio || 1, 2);
  stage.style.transform = `translate(-50%,-50%)${ROT ? ' rotate(90deg)' : ''} scale(${SC})`;
  document.body.classList.toggle('rot', ROT);
  cv.width = Math.round(W * SC * dpr); cv.height = Math.round(H * SC * dpr);
  bg = document.createElement('canvas'); bg.width = cv.width; bg.height = cv.height;
  const g = bg.getContext('2d'); g.scale(SC * dpr, SC * dpr);
  g.fillStyle = '#04060c'; g.fillRect(0, 0, W, H);
  const r = g.createRadialGradient(960, 1250, 50, 960, 1150, 1100);
  r.addColorStop(0, '#13254a'); r.addColorStop(.45, '#0a1428'); r.addColorStop(1, 'rgba(4,6,12,0)');
  g.fillStyle = r; g.fillRect(0, 0, W, H);
  if (cur) cur.layer = renderLayer(cur.draw);
}

/* ---------- чіткий шар ---------- */
function renderLayer(draw) {
  if (!draw) return null;
  const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height;
  const g = c.getContext('2d'); g.setTransform(SC * dpr, 0, 0, SC * dpr, 0, 0);
  g.lineCap = 'round'; g.lineJoin = 'round';
  draw(g); return c;
}
let cur = null, prevL = null; // {draw, layer, t0}

/* ---------- частинки ---------- */
const P = []; for (let k = 0; k < N; k++) P.push({ x: Math.random() * W, y: Math.random() * H, tx: 0, ty: 0, c: 0, on: false, dl: 0, t0: 0, j: 0, si: k });
const order = [...Array(N).keys()];
const COLS = 150, ROWS = 32;
function sea(j, t) {
  const c = j % COLS, r = ((j / COLS) | 0) % ROWS, k = r / (ROWS - 1);
  const y0 = 790 + Math.pow(k, 1.35) * 340, sx = W / COLS * (.55 + 2.1 * k);
  return [W / 2 + (c - COLS / 2 + .5) * sx,
          y0 + Math.sin(c * .23 + t * 1.1 + r * .6) * (1.5 + k * 7) + Math.sin(c * .07 - t * .6) * (2 + k * 4), k];
}
function shuffle(a) { for (let k = a.length - 1; k > 0; k--) { const m = (Math.random() * (k + 1)) | 0; [a[k], a[m]] = [a[m], a[k]]; } return a; }

/* coherent: частинки летять до найближчих за розташуванням точок (плавне перетворення без «вибуху») */
function setShape(shape, fast, coherent) {
  const now = performance.now();
  if (cur) prevL = { ...cur, a: crispAlpha(now), t1: now, fadeMs: coherent ? 1100 : 350 };
  cur = { draw: shape.draw, layer: renderLayer(shape.draw), t0: now - (fast ? CRISP_DELAY : 0) + (coherent ? 700 : 0) };
  const pts = shape.p;
  let seq;
  if (coherent) {
    const byPos = (a, b) => (a.y - b.y) || (a.x - b.x);
    const onP = P.filter(p => p.on).sort(byPos), offP = P.filter(p => !p.on).sort((a, b) => a.x - b.x);
    const sorted = [...pts].sort(byPos), slots = new Array(sorted.length).fill(null), take = Math.min(onP.length, sorted.length);
    for (let j = 0; j < take; j++) slots[Math.floor((j + .5) * sorted.length / take)] = onP[j];
    const rest = onP.slice(take).concat(offP).sort((a, b) => a.x - b.x);
    const empty = []; for (let i = 0; i < slots.length; i++) if (!slots[i]) empty.push(i);
    empty.sort((a, b) => sorted[a].x - sorted[b].x);
    const step = rest.length / Math.max(1, empty.length), used = new Set();
    empty.forEach((i, j) => { const k = Math.min(rest.length - 1, Math.floor((j + .5) * step)); slots[i] = rest[k]; used.add(k); });
    const o = 0; const left = rest.filter((_, k) => !used.has(k));
    pts.length = 0; sorted.forEach(q => pts.push(q));
    seq = slots.concat(left);
  } else { shuffle(order); seq = order.map(i => P[i]); }
  for (let n = 0; n < N; n++) {
    const p = seq[n];
    if (n < pts.length) { const q = pts[n]; p.tx = q.x; p.ty = q.y; p.c = q.c; p.on = true; p.j = q.j || 0; }
    else { p.on = false; p.si = n - pts.length; }
    p.dl = fast ? 0 : coherent ? Math.random() * 120 : Math.random() * 380; p.t0 = now; p.k = coherent ? .045 : .085;
  }
}
const ease = x => x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x);
function crispAlpha(now) { return cur && cur.layer ? ease((now - cur.t0 - CRISP_DELAY) / CRISP_FADE) : 0; }

const A = [.16, .32, .55, .92];
function frame(now) {
  const t = now / 1000, cA = crispAlpha(now);
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.drawImage(bg, 0, 0);
  // чіткий шар (попередній гасне за 350 мс)
  if (prevL && prevL.layer) { const pa = prevL.a * (1 - ease((now - prevL.t1) / prevL.fadeMs)); if (pa > 0) { ctx.globalAlpha = pa; ctx.drawImage(prevL.layer, 0, 0); } else prevL = null; }
  if (cA > 0) { ctx.globalAlpha = cA; ctx.drawImage(cur.layer, 0, 0); }
  ctx.globalAlpha = 1;
  ctx.setTransform(SC * dpr, 0, 0, SC * dpr, 0, 0); ctx.globalCompositeOperation = 'lighter';
  const sea_ = [[], [], [], []], on = []; for (let i = 0; i < COL.length; i++) on.push([]);
  for (let k = 0; k < N; k++) {
    const p = P[k]; let tx, ty;
    if (p.on) { tx = p.tx + (p.j ? Math.sin(t * 1.4 + k) * .7 : 0); ty = p.ty + (p.j ? Math.cos(t * 1.2 + k * .7) * .7 : 0); on[p.c].push(p); }
    else { const s = sea(p.si, t); tx = s[0]; ty = s[1]; sea_[Math.min(3, (s[2] * 4) | 0)].push(p); }
    const e = (now - p.t0) < p.dl ? .008 : (p.k || .085); p.x += (tx - p.x) * e; p.y += (ty - p.y) * e;
  }
  const SA = [.13, .3, .5, .78]; for (let ai = 0; ai < 4; ai++) { ctx.fillStyle = rgba(0, SA[ai]); const z = 1.3 + ai * .25; for (const p of sea_[ai]) ctx.fillRect(p.x - z / 2, p.y - z / 2, z, z); }
  const fade = 1 - (1 - PARTICLE_REST) * cA;
  for (let ci = 0; ci < COL.length; ci++) { if (!on[ci].length) continue; ctx.fillStyle = rgba(ci, A[3] * fade); for (const p of on[ci]) ctx.fillRect(p.x - 1.25, p.y - 1.25, 2.5, 2.5); }
  ctx.globalCompositeOperation = 'source-over';
  requestAnimationFrame(frame);
}
