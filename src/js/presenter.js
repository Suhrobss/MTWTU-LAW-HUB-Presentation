/* ============================================================
   PRESENTER — режим доповідача (клавіша P).
   Окреме вікно для ноутбука: що зараз на екрані, що далі, підказка,
   таймер, годинник. Клікер і клавіші працюють і в цьому вікні.
   Вікно about:blank має той самий origin, тож працює і з файлу, і онлайн.
   ============================================================ */
let PW = null, pwT0 = 0;
const PW_CSS = `
*{box-sizing:border-box;margin:0;padding:0}
body{background:#05070d;color:#e6ecf7;font:400 18px/1.45 'Onest',system-ui,'Segoe UI',sans-serif;height:100vh;display:grid;grid-template-rows:auto 1fr auto;overflow:hidden}
header{display:flex;align-items:center;gap:28px;padding:18px 28px;border-bottom:1px solid rgba(140,165,210,.18)}
header .brand{font:700 14px 'Unbounded',system-ui,sans-serif;letter-spacing:.22em;text-transform:uppercase}
header .brand span{color:#ffb547}
header .sp{flex:1}
#pw-pos{font:500 16px 'JetBrains Mono',ui-monospace,monospace;color:#8d9ab4;letter-spacing:.08em}
#pw-timer{font:700 40px 'JetBrains Mono',ui-monospace,monospace;letter-spacing:.02em;cursor:pointer}
#pw-clock{font:400 22px 'JetBrains Mono',ui-monospace,monospace;color:#8d9ab4}
main{display:grid;grid-template-columns:1.55fr 1fr;gap:0;min-height:0}
.col{padding:26px 30px;min-height:0;overflow:auto}
.col+.col{border-left:1px solid rgba(140,165,210,.18);background:rgba(13,26,51,.35)}
.lbl{font:500 13px 'JetBrains Mono',ui-monospace,monospace;letter-spacing:.2em;color:#ffb547;text-transform:uppercase;margin-bottom:12px}
.lbl.mute{color:#8d9ab4}
#pw-now-t{font:700 30px/1.15 'Unbounded',system-ui,sans-serif;letter-spacing:-.01em;margin-bottom:6px}
#pw-now-s{font:500 22px/1.3 'Onest',system-ui,sans-serif;color:#ffb547;margin-bottom:22px}
#pw-now-n{font:400 30px/1.42 'Onest',system-ui,sans-serif}
#pw-next-t{font:700 20px/1.2 'Unbounded',system-ui,sans-serif;margin-bottom:6px}
#pw-next-s{font:500 18px 'Onest',system-ui,sans-serif;color:#ffb547;margin-bottom:12px}
#pw-next-n{font:400 19px/1.45 'Onest',system-ui,sans-serif;color:#aab6cc}
#pw-blank{display:none;margin-top:22px;padding:12px 16px;border:1px solid rgba(255,181,71,.5);color:#ffb547;font:500 15px 'JetBrains Mono',ui-monospace,monospace;letter-spacing:.14em;text-transform:uppercase}
#pw-blank.on{display:inline-block}
#pw-dig{font:700 22px 'JetBrains Mono',ui-monospace,monospace;color:#ffb547;min-width:60px}
footer{padding:14px 28px;border-top:1px solid rgba(140,165,210,.18);display:flex;gap:10px;flex-wrap:wrap;align-items:center}
footer button{background:#0d1a33;color:#e6ecf7;border:1px solid rgba(140,165,210,.25);border-radius:10px;padding:10px 12px;font:500 15px 'Onest',system-ui,sans-serif;cursor:pointer;min-width:44px}
footer button.cur{background:#ffb547;color:#05070d;border-color:#ffb547}
footer .keys{margin-left:auto;font:400 13px 'JetBrains Mono',ui-monospace,monospace;color:#8d9ab4;letter-spacing:.04em}
.big{display:flex;gap:10px;margin-top:26px}
.big button{flex:1;padding:22px;font:700 22px 'Unbounded',system-ui,sans-serif;background:#0d1a33;color:#e6ecf7;border:1px solid rgba(140,165,210,.3);border-radius:14px;cursor:pointer}
.big button.nx{background:#ffb547;color:#05070d;border-color:#ffb547}
`;
const PW_HTML = `<!DOCTYPE html><html lang="uk"><head><meta charset="utf-8"><title>LAW HUB — режим доповідача</title><style>${PW_CSS}</style></head><body>
<header><div class="brand">MTWTU <span>Law Hub</span> · доповідач</div><div id="pw-pos"></div><div id="pw-dig"></div><div class="sp"></div><div id="pw-timer" title="Клік або R — скинути таймер">00:00</div><div id="pw-clock"></div></header>
<main>
  <section class="col"><div class="lbl">На екрані</div><div id="pw-now-t"></div><div id="pw-now-s"></div><div id="pw-now-n"></div><div id="pw-blank">Екран затемнено — натисніть будь-яку кнопку «далі»</div></section>
  <section class="col"><div class="lbl mute">Далі</div><div id="pw-next-t"></div><div id="pw-next-s"></div><div id="pw-next-n"></div>
    <div class="big"><button id="pw-prev">‹ Назад</button><button id="pw-nx" class="nx">Далі ›</button></div></section>
</main>
<footer id="pw-nav"><span class="keys">→ / PgDn далі · ← / PgUp назад · B затемнити · R таймер · номер + Enter — слайд</span></footer>
</body></html>`;

function openPresenter() {
  if (PW && !PW.closed) { PW.focus(); return; }
  PW = window.open('', 'lawhub-presenter', 'width=1180,height=760');
  if (!PW) { alert('Браузер заблокував вікно доповідача. Дозвольте спливаючі вікна для цієї сторінки й натисніть P ще раз.'); return; }
  let ff = ''; try { ff = [...document.styleSheets[0].cssRules].filter(r => r.type === 5).map(r => r.cssText).join(''); } catch (e) {}
  const d = PW.document; d.open(); d.write(PW_HTML.replace('</style>', ff + '</style>')); d.close();
  pwT0 = Date.now();
  PW.addEventListener('keydown', e => { if (e.code === 'KeyR') { pwT0 = Date.now(); tickPresenter(); return; } onKey(e); });
  d.getElementById('pw-timer').onclick = () => { pwT0 = Date.now(); tickPresenter(); };
  d.getElementById('pw-prev').onclick = () => prev();
  d.getElementById('pw-nx').onclick = () => { if (blanked) setBlank(false); else next(); };
  const nav = d.getElementById('pw-nav');
  slides.forEach((s, i) => { const b = d.createElement('button'); b.textContent = i + 1; b.title = s.dataset.title; b.onclick = () => go(i); nav.insertBefore(b, nav.lastChild); });
  clearInterval(openPresenter.iv); openPresenter.iv = setInterval(tickPresenter, 500);
  updatePresenter(); tickPresenter();
}
const pad = n => String(n).padStart(2, '0');
function tickPresenter() {
  if (!PW || PW.closed) { clearInterval(openPresenter.iv); return; }
  const s = Math.floor((Date.now() - pwT0) / 1000), d = PW.document, now = new Date();
  d.getElementById('pw-timer').textContent = `${pad(Math.floor(s / 60))}:${pad(s % 60)}`;
  d.getElementById('pw-clock').textContent = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
}
function updatePresenter() {
  if (!PW || PW.closed) return;
  const d = PW.document, note = (i, s) => (NOTES[i] && NOTES[i][s]) || [slides[i].dataset.title, ''];
  const [nt, nn] = note(cs, st);
  d.getElementById('pw-pos').textContent = `СЛАЙД ${cs + 1} / ${slides.length} · КРОК ${st + 1} / ${STEPS[cs].length}`;
  d.getElementById('pw-dig').textContent = digits ? `→ ${digits}` : '';
  d.getElementById('pw-now-t').textContent = slides[cs].dataset.title;
  d.getElementById('pw-now-s').textContent = nt;
  d.getElementById('pw-now-n').textContent = nn;
  let ni = cs, ns = st + 1; if (ns >= STEPS[cs].length) { ni = cs + 1; ns = 0; }
  if (ni < slides.length) {
    const [xt, xn] = note(ni, ns);
    d.getElementById('pw-next-t').textContent = ni === cs ? 'Той самий слайд' : `Слайд ${ni + 1}: ${slides[ni].dataset.title}`;
    d.getElementById('pw-next-s').textContent = xt; d.getElementById('pw-next-n').textContent = xn;
  } else { d.getElementById('pw-next-t').textContent = 'Кінець презентації'; d.getElementById('pw-next-s').textContent = ''; d.getElementById('pw-next-n').textContent = ''; }
  d.getElementById('pw-blank').classList.toggle('on', blanked);
  [...d.querySelectorAll('#pw-nav button')].forEach((b, i) => b.classList.toggle('cur', i === cs));
}
