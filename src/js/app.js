/* ============================================================
   APP — навігація (клавіатура, клікер, дотик), HUD, запуск.
   ============================================================ */
const slides = [...document.querySelectorAll('.slide')];
let cs = 0, st = 0;
const $ = id => document.getElementById(id);
const prog = $('prog'); slides.forEach(() => prog.appendChild(document.createElement('i')));
prog.style.gridTemplateColumns = `repeat(${slides.length},1fr)`;

function render(fast) {
  slides.forEach((s, i) => s.classList.toggle('active', i === cs));
  const sl = slides[cs];
  sl.querySelectorAll('.el').forEach(e => { const a = +e.dataset.s, u = e.dataset.u; e.classList.toggle('in', st >= a && (u === undefined || st <= +u)); });
  sl.querySelectorAll('.node-t').forEach((e, k) => e.classList.toggle('hot', st === k + 1));
  if (sl.id === 'team') {
    const pose = teamPose(st);
    sl.querySelectorAll('.person').forEach((e, i) => {
      const q = pose[i]; e.style.transform = `translate(${q.x - 75}px,${q.y - 75}px) scale(${q.s})`;
      e.classList.toggle('vis', q.vis); e.classList.toggle('focus', q.state === 'focus');
      if (fast) { e.style.transition = 'none'; e.offsetWidth; e.style.transition = ''; }
    });
  }
  const coh = !fast && COHERENT[sl.id] ? COHERENT[sl.id](st) : false;
  setShape(STEPS[cs][st](), fast, coh);
  [...prog.children].forEach((b, i) => b.style.setProperty('--p', i < cs ? 1 : i === cs ? (st + 1) / STEPS[cs].length : 0));
  try { history.replaceState(null, '', `#${cs + 1}.${st}`); } catch (e) { /* закрите вікно перегляду */ }
  updatePresenter();
}
function next() { if (st < STEPS[cs].length - 1) st++; else if (cs < slides.length - 1) { cs++; st = 0; } else return; render(); }
function prev() { if (st > 0) st--; else if (cs > 0) { cs--; st = STEPS[cs].length - 1; } else return; render(); }
function go(i, s = 0, fast) { cs = Math.max(0, Math.min(slides.length - 1, i)); st = Math.max(0, Math.min(s, STEPS[cs].length - 1)); render(fast); }

/* ---------- затемнення екрана (B / . — як у PowerPoint) ---------- */
let blanked = false;
function setBlank(v) { blanked = v; $('blank').classList.toggle('on', v); updatePresenter(); }

/* ---------- повний екран + не давати екрану згаснути ---------- */
let wake = null;
function keepAwake() { try { if (!wake && navigator.wakeLock) navigator.wakeLock.request('screen').then(w => { wake = w; w.addEventListener('release', () => wake = null); }).catch(() => {}); } catch (e) {} }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') keepAwake(); });
function toggleFs() {
  try { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {}); } catch (e) {}
  keepAwake();
}

/* ---------- клавіатура та клікер ----------
   Клікери надсилають PageDown/PageUp (рідше стрілки, Пробіл, F5/Esc, B або «.»).
   Повтор клавіші й подвійні спрацьовування ігноруються. */
const NEXT = ['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Spacebar', 'Enter', 'MediaTrackNext'];
const PREV = ['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace', 'MediaTrackPrevious'];
let lastNav = 0, digits = '', digitT = 0;
function jumpTo() { const n = +digits; digits = ''; clearTimeout(digitT); if (n >= 1 && n <= slides.length) go(n - 1); updatePresenter(); }
function onKey(e) {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key, c = e.code || '';
  const nav = dir => {
    e.preventDefault(); keepAwake();
    if (e.repeat) return;
    const t = performance.now(); if (t - lastNav < 140) return; lastNav = t;
    if (blanked) { setBlank(false); return; }
    dir();
  };
  if (/^(Digit|Numpad)\d$/.test(c)) { e.preventDefault(); digits = (digits + c.slice(-1)).slice(-2); clearTimeout(digitT); digitT = setTimeout(jumpTo, 1100); if (digits.length === 2) jumpTo(); updatePresenter(); }
  else if (k === 'Enter' && digits) { e.preventDefault(); jumpTo(); }
  else if (NEXT.includes(k)) nav(next);
  else if (PREV.includes(k)) nav(prev);
  else if (k === 'Home') { e.preventDefault(); go(0); }
  else if (k === 'End') { e.preventDefault(); go(slides.length - 1); }
  else if (k === 'F5' || c === 'KeyF') { e.preventDefault(); toggleFs(); }
  else if (c === 'KeyB' || c === 'Period' || c === 'Comma' || c === 'KeyW') { e.preventDefault(); setBlank(!blanked); }
  else if (c === 'KeyP' || c === 'KeyS') { e.preventDefault(); openPresenter(); }
  else if (c === 'KeyH' || k === '?') $('help').classList.toggle('on');
  else if (k === 'Escape') { $('help').classList.remove('on'); if (blanked) setBlank(false); }
}
addEventListener('keydown', onKey);

/* ---------- миша та дотик ----------
   Клік / дотик: ліва третина — назад, решта — далі. На телефоні — ще й свайп.
   Якщо телефон тримають вертикально, сцена повернута: «ліво» — це верх екрана. */
let ignoreClick = 0, touch = null;
const along = (x, y) => ROT ? y / innerHeight : x / innerWidth;
$('viewport').addEventListener('click', e => {
  if (performance.now() < ignoreClick || e.target.closest('#help')) return;
  if (blanked) { setBlank(false); return; }
  (along(e.clientX, e.clientY) < 1 / 3 ? prev : next)();
});
$('viewport').addEventListener('touchstart', e => { const t = e.touches[0]; touch = { x: t.clientX, y: t.clientY, t: performance.now() }; }, { passive: true });
$('viewport').addEventListener('touchend', e => {
  if (!touch) return; const t = e.changedTouches[0];
  const dx = t.clientX - touch.x, dy = t.clientY - touch.y, d = ROT ? dy : dx, o = ROT ? dx : dy; touch = null;
  if (Math.abs(d) > 45 && Math.abs(d) > Math.abs(o) * 1.2) { ignoreClick = performance.now() + 450; if (blanked) setBlank(false); else (d < 0 ? next : prev)(); }
}, { passive: true });
let mt; addEventListener('mousemove', () => { const v = $('viewport'); v.classList.add('cursor'); clearTimeout(mt); mt = setTimeout(() => v.classList.remove('cursor'), 1800); });
let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { fit(); rotHint(); }, 120); });
function rotHint() { const h = $('rot-hint'); h.classList.toggle('on', ROT); clearTimeout(h._t); if (ROT) h._t = setTimeout(() => h.classList.remove('on'), 4500); }

/* значення біля стовпчиків тем (слайд 3) */
DATA.topics.forEach((v, i) => { const d = document.createElement('div'); d.className = 'el tval'; d.dataset.s = 1; d.dataset.u = 1;
  d.style.cssText = `left:${TOPIC_X0 + topicW(i) + 24}px;top:${TOPIC_Y[i] + 6}px;--d:${1.1 + i * .08}s`; d.textContent = v.toLocaleString('uk-UA').replace(/ /g, ' ');
  $('topic-vals').parentNode.appendChild(d); });

/* підписи на карті (слайд «З будь-якої точки світу») */
(() => {
  const box = $('map-labels').parentNode, add = (html, cls, css, s, d) => { const e = document.createElement('div'); e.className = 'el ' + cls; e.dataset.s = s; e.style.cssText = css + `;--d:${d}s`; e.innerHTML = html; box.appendChild(e); };
  add('MTWTU <span>LAW HUB</span>', 'mhub', `left:${HUB.x + 34}px;top:${HUB.y - 14}px`, 0, 1.5);
  PLACES.forEach((o, i) => {
    const css = o.a === 'c' ? `left:${o.x - 150}px;width:300px;text-align:center;top:${o.y + o.ly}px`
      : o.a === 'r' ? `right:${W - o.x - o.lx}px;text-align:right;top:${o.y + o.ly - 14}px` : `left:${o.x + o.lx}px;top:${o.y + o.ly - 14}px`;
    add(o.n, 'mlabel', css, 1, .9 + i * .1);
  });
  add('у рейсі', 'mlabel mship', `left:${SHIPS[0].x + 16}px;top:${SHIPS[0].y - 14}px`, 1, 1.6);
})();

/* QR: чіткі SVG-картки (темні модулі на світлому тлі) */
const qrSvg = m => { const n = m.length; let d = ''; for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (m[r][c]) d += `M${c} ${r}h1v1h-1z`;
  return `<svg viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges" role="img"><path d="${d}" fill="#05070d"/></svg>`; };
['ig', 'fb', 'tt'].forEach(k => $('qr-' + k).innerHTML = qrSvg(QR[k].m));

/* запуск: анімація стартує одразу, слайди — коли готові шрифти й логотип (не довше 2.5 с) */
fit(); rotHint(); requestAnimationFrame(frame);
const logoReady = new Promise(r => { const i = new Image(); i.onload = () => { LOGO_IMG = i; r(); }; i.onerror = r; i.src = LOGO_SRC; });
const fonts = ['900 100px Unbounded', '400 40px Unbounded', '700 40px Unbounded', '400 20px Onest', '500 20px Onest', '400 20px "JetBrains Mono"', '500 20px "JetBrains Mono"']
  .flatMap(f => [document.fonts.load(f, 'ABC'), document.fonts.load(f, 'ЧОМУПРАВАЄЇ')]);
Promise.race([Promise.all([...fonts, logoReady]), new Promise(r => setTimeout(r, 2500))]).then(() => {
  let h = []; try { h = location.hash.slice(1).split('.'); } catch (e) {}
  if (h[0] && !isNaN(+h[0])) go(+h[0] - 1, +(h[1] || 0), true); else render();
});
