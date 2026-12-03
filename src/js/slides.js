/* ============================================================
   SLIDES — дані та кроки. Цифри редагувати тут (DATA) і в index.html.
   Кожен слайд = масив кроків; крок = функція, що повертає фігуру.
   ============================================================ */
const DATA = {
  views: { ig: 1900000, fb: 1587228, tt: 42587 },  // перегляди за рік*, джерело: попередня презентація
  consultations: 700, seafarers: 500, workers: 200, wantJoin: 270
};

/* ---------- 2. Напрями ---------- */
const N2 = [330, 750, 1170, 1590];
function nodes(step) {
  const parts = [];
  for (let k = 0; k < 3; k++) parts.push(line(N2[k] + 92, 470, N2[k + 1] - 92, 470, C.dim, 12));
  N2.forEach((x, k) => {
    const hot = step >= k + 1, act = step === k + 1;
    parts.push(ring(x, 470, 80, hot ? 200 : 140, hot ? C.bright : C.dim));
    if (hot) parts.push(disc(x, 470, act ? 58 : 46, act ? 420 : 260, act ? C.amber : C.cool));
  });
  return merge(...parts);
}

/* ---------- 3. Охоплення ---------- */
function bars() {
  const x0 = 520, mx = 1100, v = DATA.views;
  return merge(...[['ig', 360, C.bright], ['fb', 500, C.cool], ['tt', 640, C.amber]].map(([k, y, c]) => rect(x0, y, Math.max(10, mx * v[k] / v.ig), 64, c)));
}

/* ---------- 4. Результати: одна клітинка = одна консультація ---------- */
const waffle = []; for (let k = 0; k < DATA.consultations; k++) waffle.push({ x: 150 + (k % 35) * 25, y: 300 + ((k / 35) | 0) * 25, k });
const join = new Set(); { let seed = 20261; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; while (join.size < DATA.wantJoin) join.add((rnd() * DATA.consultations) | 0); }
function wafflePts(stageN) {
  const p = [], col = cl => (stageN >= 2 && join.has(cl.k)) ? C.amber : cl.k < DATA.seafarers ? C.bright : C.deep;
  waffle.forEach(cl => { const c = col(cl); for (let dy = 0; dy < 3; dy++) for (let dx = 0; dx < 3; dx++) p.push({ x: cl.x + dx * 4.5, y: cl.y + dy * 4.5, c }); });
  return shape(p, g => { waffle.forEach(cl => { const c = col(cl); g.shadowBlur = 0; g.fillStyle = rgba(c, c === C.deep ? .95 : 1); g.fillRect(cl.x - 1, cl.y - 1, 11, 11); }); });
}

/* ---------- 5. Команда ---------- */
const LVL = [[0, 0], [0, 1], [-1, 2], [0, 2], [1, 2]];
const slot = (i, mode) => { const [a, b] = LVL[i]; return mode === 'final' ? { x: 960 + a * 430, y: 300 + b * 225, s: 1 } : { x: 1420 + a * 250, y: 300 + b * 215, s: .78 }; };
const FOCUS = { x: 570, y: 440, s: 2.3 };
const TEAM_LOGO = { x: 660, y: 250, w: 600 };
const TEAM_STEPS = 8; // 0 каркас · 1–5 фокуси · 6 команда · 7 маяк
function teamPose(step) {
  return [0, 1, 2, 3, 4].map(i => {
    if (step === 0) return { ...slot(i, 'final'), vis: false, state: 'ghost' };
    if (step >= 7) return { x: 960, y: 430, s: .35, vis: false, state: 'merged' };
    if (step === 6) return { ...slot(i, 'final'), vis: true, state: 'placed' };
    if (i + 1 < step) return { ...slot(i, 'side'), vis: true, state: 'placed' };
    if (i + 1 === step) return { ...FOCUS, vis: true, state: 'focus' };
    return { ...slot(i, 'side'), vis: false, state: 'hidden' };
  });
}
function teamShape(step) {
  if (step >= 7) return logo(TEAM_LOGO.x, TEAM_LOGO.y, TEAM_LOGO.w);
  const parts = [], pose = teamPose(step), whole = step === 0 || step === 6;
  [[0, 1], [1, 2], [1, 3], [1, 4]].forEach(([a, b]) => {
    const on = whole || (a + 1 < step && b + 1 < step); if (!on) return;
    const A = whole ? slot(a, 'final') : slot(a, 'side'), B = whole ? slot(b, 'final') : slot(b, 'side');
    const c = step === 0 ? C.dim : C.cool, ya = A.y + (step === 0 ? 80 : 122) * A.s, yb = B.y - 82 * B.s, my = (ya + yb) / 2;
    parts.push(line(A.x, ya, A.x, my, c, 10), line(A.x, my, B.x, my, c, 10), line(B.x, my, B.x, yb, c, 10));
  });
  pose.forEach((q, i) => {
    if (step === 0) parts.push(ring(q.x, q.y, 86, 150, C.dim, 4, 2));
    else if (q.state === 'focus') parts.push(ring(q.x, q.y, 92 * q.s, 520, C.amber, 6, 4), ring(q.x, q.y, 92 * q.s + 26, 260, C.cool, 3, 1.5));
    else if (q.state === 'placed') parts.push(ring(q.x, q.y, 90 * q.s, step === 6 ? 220 : 170, step === 6 && i === 0 ? C.amber : C.bright, 4, 2.5));
  });
  return merge(...parts);
}

/* ---------- 7. Кейси ---------- */
function route(y, c, big) {
  const xs = big ? [300, 760, 1220, 1680] : [700, 1000, 1300, 1600], r = big ? 34 : 16, parts = [];
  for (let k = 0; k < 3; k++) parts.push(line(xs[k] + r + 10, y, xs[k + 1] - r - 10, y, big ? C.cool : C.dim, 11));
  xs.forEach((x, k) => parts.push(k === 3 ? disc(x, y, r, big ? 260 : 70, C.amber) : ring(x, y, r, big ? 120 : 50, c, 3)));
  return merge(...parts);
}

/* ---------- 8. Поширення ---------- */
function net(step) {
  const X = 1240, Y = 530, parts = [disc(X, Y, 34, 300, C.amber)];
  if (step >= 1) for (let k = 0; k < 6; k++) {
    const a = k / 6 * Math.PI * 2 - Math.PI / 2, x = X + Math.cos(a) * 190, y = Y + Math.sin(a) * 190;
    parts.push(line(X, Y, x, y, C.cool, 10), disc(x, y, 20, 110, C.bright));
    if (step >= 2) for (let j = -1.5; j <= 1.5; j++) {
      const b = a + j * .24, x2 = X + Math.cos(b) * 350, y2 = Y + Math.sin(b) * 350;
      parts.push(line(x, y, x2, y2, C.dim, 10), disc(x2, y2, 11, 40, j === .5 && k % 2 ? C.amber : C.cool));
    }
  }
  return merge(...parts);
}

/* ---------- 9. QR (чіткі картки — у DOM) ---------- */
function qrShape() {
  const p = [];
  [['ig', 480], ['fb', 960], ['tt', 1440]].forEach(([k, cx]) => {
    const m = QR[k].m, n = m.length, sz = 300, ms = sz / n, x0 = cx - sz / 2, y0 = 474 - sz / 2;
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (m[r][c]) p.push({ x: x0 + c * ms + ms * .3, y: y0 + r * ms + ms * .3, c: C.bright }, { x: x0 + c * ms + ms * .75, y: y0 + r * ms + ms * .75, c: C.bright });
  });
  return shape(p, null);
}

const STEPS = [
  [() => logo(660, 130, 600)],
  [0, 1, 2, 3, 4].map(k => () => nodes(k)),
  [() => text('3 529 815', { y: 470, size: 270, max: 4800 }), () => bars(), () => text('795 926', { y: 450, size: 230, max: 4200, amber: .05 })],
  [() => text('700+', { y: 470, size: 400, max: 4800, accent: true }), () => wafflePts(1), () => wafflePts(2)],
  [...Array(TEAM_STEPS).keys()].map(k => () => teamShape(k)),
  [() => text('ЧОМУ?', { y: 430, size: 300, max: 4400 }), () => text('ПРАВА', { y: 430, size: 280 }), () => text('ДОСТУП', { y: 430, size: 280 }), () => text('РАЗОМ', { y: 430, size: 280, accent: true })],
  [() => merge(route(410, C.cool, false), route(670, C.cool, false)), () => route(520, C.bright, true), () => route(520, C.deep, true)],
  [0, 1, 2].map(k => () => net(k)),
  [() => qrShape()]
];
