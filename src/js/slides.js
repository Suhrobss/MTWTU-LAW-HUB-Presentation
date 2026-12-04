/* ============================================================
   SLIDES — дані та кроки. Цифри редагувати тут (DATA) і в index.html.
   Кожен слайд = масив кроків; крок = функція, що повертає фігуру.
   ============================================================ */
const DATA = {
  // перегляди 63 відео в Instagram за темами — внутрішня таблиця відео (період не вказано)
  topics: [861872, 358799, 247721, 225648, 72259, 29061],
  // консультації за 2026 рік — оцінка ПРМТУ (≈5 на робочий день): 800 моряки, 100 працівники, 100 здобувачі освіти
  consultations: 1000, seafarers: 800, workers: 100
};
const TOPIC_Y = [300, 385, 470, 555, 640, 725], TOPIC_X0 = 640, TOPIC_MAX = 980;

/* ---------- 2. Напрями ---------- */
const N2 = [450, 930, 1410], N2Y = 420;
function nodes(step) {
  const parts = [];
  for (let k = 0; k < N2.length - 1; k++) parts.push(line(N2[k] + 92, N2Y, N2[k + 1] - 92, N2Y, C.dim, 12));
  N2.forEach((x, k) => {
    const hot = step >= k + 1, act = step === k + 1;
    parts.push(ring(x, N2Y, 80, hot ? 200 : 140, hot ? C.bright : C.dim));
    if (hot) parts.push(disc(x, N2Y, act ? 58 : 46, act ? 420 : 260, act ? C.amber : C.cool));
  });
  return merge(...parts);
}

/* ---------- 3. Охоплення ---------- */
const topicW = i => Math.max(8, TOPIC_MAX * DATA.topics[i] / DATA.topics[0]);
function bars() { return merge(...DATA.topics.map((v, i) => rect(TOPIC_X0, TOPIC_Y[i] + 2, topicW(i), 44, i === 0 ? C.amber : i < 2 ? C.bright : C.cool))); }

/* ---------- 4. Результати: одна клітинка = одна консультація ---------- */
const WAF_COLS = 50, WAF_PITCH = 18; // 1000 клітинок = 50 × 20
const waffle = []; for (let k = 0; k < DATA.consultations; k++) waffle.push({ x: 150 + (k % WAF_COLS) * WAF_PITCH, y: 340 + ((k / WAF_COLS) | 0) * WAF_PITCH, k });
function wafflePts(stageN) {
  const p = [], col = cl => cl.k < DATA.seafarers ? C.bright : cl.k < DATA.seafarers + DATA.workers ? C.deep : C.amber;
  waffle.forEach(cl => { const c = col(cl); for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) p.push({ x: cl.x + 3 + dx * 6, y: cl.y + 3 + dy * 6, c }); });
  return shape(p, g => { waffle.forEach(cl => { const c = col(cl); g.shadowBlur = 0; g.fillStyle = rgba(c, 1); g.fillRect(cl.x, cl.y, 13, 13); }); });
}

/* ---------- 5. Команда ---------- */
const LVL = [[0, 0], [0, 1], [-1, 2], [0, 2], [1, 2]];
const slot = (i, mode) => { const [a, b] = LVL[i]; return mode === 'final' ? { x: 960 + a * 430, y: 300 + b * 225, s: 1 } : { x: 1420 + a * 250, y: 300 + b * 215, s: .78 }; };
const FOCUS = { x: 570, y: 440, s: 2.3 };
const TEAM_LOGO = { x: 510, y: 205, w: 900 }; // співрозмірно з ієрархією команди
const TEAM_STEPS = 8; // 0 каркас · 1–5 фокуси · 6 команда · 7 маяк
function teamPose(step) {
  return [0, 1, 2, 3, 4].map(i => {
    if (step === 0) return { ...slot(i, 'final'), vis: false, state: 'ghost' };
    if (step >= 7) return { ...slot(i, 'final'), vis: false, state: 'merged' };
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
  [0, 1, 2, 3].map(k => () => nodes(k)),
  [() => text('1 795 360', { y: 470, size: 270, max: 4800 }), () => bars(), () => text('213 000', { y: 450, size: 260, max: 4400 }), () => text('1 480', { y: 450, size: 300, max: 4400, accent: true })],
  [() => text('1 000+', { y: 470, size: 380, max: 4800, accent: true }), () => wafflePts(1), () => text('600', { y: 450, size: 340, max: 4600 })],
  [...Array(TEAM_STEPS).keys()].map(k => () => teamShape(k)),
  [() => merge(text('ЧОМУ ВАРТО ЗНАТИ', { y: 400, size: 112, maxW: 1720, max: 3900 }), text('ПРО MTWTU LAW HUB?', { y: 560, size: 112, maxW: 1720, max: 3900, accent: true })), () => text('ПРАВА', { y: 430, size: 280 }), () => text('ДОСТУП', { y: 430, size: 280 }), () => text('МОЛОДЬ', { y: 430, size: 280 }), () => text('РАЗОМ', { y: 430, size: 280, accent: true })],
  [() => merge(route(410, C.cool, false), route(670, C.cool, false)), () => route(470, C.bright, true), () => route(470, C.deep, true)],
  [0, 1, 2].map(k => () => net(k)),
  [() => qrShape()]
];
