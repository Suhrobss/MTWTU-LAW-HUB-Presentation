/* ============================================================
   APP — навігація, HUD, QR-картки, запуск.
   ============================================================ */
const slides = [...document.querySelectorAll('.slide')];
let cs = 0, st = 0;
const prog = document.getElementById('prog'); slides.forEach(() => prog.appendChild(document.createElement('i')));
const $ = id => document.getElementById(id);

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
  setShape(STEPS[cs][st](), fast, !fast && sl.id === 'team' && st === TEAM_STEPS - 1);
  $('cur').textContent = String(cs + 1).padStart(2, '0');
  $('ttl').textContent = sl.dataset.title;
  [...prog.children].forEach((b, i) => b.style.setProperty('--p', i < cs ? 1 : i === cs ? (st + 1) / STEPS[cs].length : 0));
  try { history.replaceState(null, '', `#${cs + 1}.${st}`); } catch (e) { /* закрите вікно перегляду */ }
}
function next() { if (st < STEPS[cs].length - 1) st++; else if (cs < slides.length - 1) { cs++; st = 0; } else return; render(); }
function prev() { if (st > 0) st--; else if (cs > 0) { cs--; st = STEPS[cs].length - 1; } else return; render(); }
function go(i, s = 0, fast) { cs = Math.max(0, Math.min(slides.length - 1, i)); st = Math.max(0, Math.min(s, STEPS[cs].length - 1)); render(fast); }

addEventListener('keydown', e => {
  const k = e.key;
  if (['ArrowRight', ' ', 'PageDown', 'Enter', 'ArrowDown'].includes(k)) { e.preventDefault(); next(); }
  else if (['ArrowLeft', 'PageUp', 'Backspace', 'ArrowUp'].includes(k)) { e.preventDefault(); prev(); }
  else if (k === 'Home') go(0); else if (k === 'End') go(slides.length - 1);
  else if (/^[1-9]$/.test(k)) go(+k - 1);
  else if ('fFаА'.includes(k)) { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {}); }
  else if ('hHрР'.includes(k)) $('help').classList.toggle('on');
  $('hint').style.opacity = 0;
});
$('viewport').addEventListener('click', e => { (e.clientX < innerWidth / 3 ? prev : next)(); $('hint').style.opacity = 0; });
let mt; addEventListener('mousemove', () => { const v = $('viewport'); v.classList.add('cursor'); clearTimeout(mt); mt = setTimeout(() => v.classList.remove('cursor'), 1800); });
addEventListener('resize', fit);

/* значення біля стовпчиків тем (слайд 3) */
DATA.topics.forEach((v, i) => { const d = document.createElement('div'); d.className = 'el tval'; d.dataset.s = 1; d.dataset.u = 1;
  d.style.cssText = `left:${TOPIC_X0 + topicW(i) + 24}px;top:${TOPIC_Y[i] + 6}px;--d:${1.1 + i * .08}s`; d.textContent = v.toLocaleString('uk-UA').replace(/\u00a0/g, ' ');
  $('topic-vals').parentNode.appendChild(d); });

/* QR: чіткі SVG-картки (темні модулі на світлому тлі) */
const qrSvg = m => { const n = m.length; let d = ''; for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (m[r][c]) d += `M${c} ${r}h1v1h-1z`;
  return `<svg viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges" role="img"><path d="${d}" fill="#05070d"/></svg>`; };
['ig', 'fb', 'tt'].forEach(k => $('qr-' + k).innerHTML = qrSvg(QR[k].m));

/* запуск: анімація стартує одразу, слайди — коли готові шрифти й логотип (не довше 2.5 с) */
fit(); requestAnimationFrame(frame);
const logoReady = new Promise(r => { const i = new Image(); i.onload = () => { LOGO_IMG = i; r(); }; i.onerror = r; i.src = LOGO_SRC; });
const fonts = ['900 100px Unbounded', '400 40px Unbounded', '700 40px Unbounded', '400 20px Onest', '500 20px Onest', '400 20px "JetBrains Mono"', '500 20px "JetBrains Mono"']
  .flatMap(f => [document.fonts.load(f, 'ABC'), document.fonts.load(f, 'ЧОМУПРАВАЄЇ')]);
Promise.race([Promise.all([...fonts, logoReady]), new Promise(r => setTimeout(r, 2500))]).then(() => {
  let h = []; try { h = location.hash.slice(1).split('.'); } catch (e) {}
  if (h[0] && !isNaN(+h[0])) go(+h[0] - 1, +(h[1] || 0), true); else render();
  setTimeout(() => $('hint').style.opacity = 0, 6000);
});
