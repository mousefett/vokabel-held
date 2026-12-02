/* Fortschrittsseite. */
import { $, $$, esc } from '../util.js';
import { P, G, langWords, units, pool, mastered, level } from '../store.js';
import { league } from '../rewards.js';
import { speak } from '../fx.js';
import { base } from '../check.js';
import { register } from '../nav.js';

/* ================= Fortschritt ================= */
export function vStats() {
  const L = langWords(), p = pool();
  const boxes = [0, 1, 2, 3, 4, 5].map(b => p.filter(w => ((P[w.id] || {}).b || 0) === b && (b > 0 || P[w.id])).length);
  const fresh = p.filter(w => !P[w.id]).length; const mx = Math.max(1, fresh, ...boxes);
  const prob = L.filter(w => P[w.id] && P[w.id].bad > 0).sort((a, b) => (P[b.id].bad - P[b.id].ok * .5) - (P[a.id].bad - P[a.id].ok * .5)).slice(0, 8);
  const lv = level();
  $('#view').innerHTML = `<div class="wrap"><h2>📊 Fortschritt</h2>
  <div class="kv card" style="padding:12px"><div><b>Lv ${lv.n}</b>${lv.title}</div><div><b>${G.xp}</b>XP gesamt</div><div><b>${mastered(L)} / ${L.length}</b>Wörter gemeistert</div><div><b>${G.best}</b>längster Streak</div><div><b>${G.sessions}</b>Runden gespielt</div><div><b>${G.testBest ?? '–'}</b>beste Testnote</div></div>
  <div class="card"><h3>Lernstoff nach Stufen</h3><div class="mute">Jede richtige Antwort bringt ein Wort eine Stufe höher. Ab Stufe 3 gilt es als gemeistert.</div>
    <div class="boxes">${[['Neu', fresh], ...[1, 2, 3, 4, 5].map(b => ['Stufe ' + b, boxes[b]])].map(([n, v]) => `<div><i style="height:${Math.round(v / mx * 80)}px"></i>${v}<br>${n}</div>`).join('')}</div></div>
  <div class="card"><h3>Lektionen</h3><div class="mute" style="margin-bottom:4px">Tippe auf eine Lektion, um ihre Wörter zu sehen. Die Punkte zeigen die Lernstufe (grün = gelernt).</div>${units().map((u, i) => { const ws = L.filter(w => w.units.includes(u)); const m = mastered(ws); return `<details class="unit" data-u="${i}"><summary><span class="arr">▶</span><div class="grow"><div style="font-size:14px;font-weight:600">${esc(u)}</div><div class="bar" style="margin-top:4px;height:8px"><i style="width:${Math.round(m / ws.length * 100)}%;background:var(--ok)"></i></div></div><span class="mute">${m}/${ws.length}</span></summary><ul class="wl"></ul></details>`; }).join('')}</div>
  ${prob.length ? `<div class="card"><h3>Knifflige Wörter</h3><ul class="list">${prob.map(w => `<li><div class="grow"><b>${esc(w.f)}</b> = ${esc(w.de)}</div><span class="mute">❌${P[w.id].bad} ✅${P[w.id].ok}</span></li>`).join('')}</ul></div>` : ''}
  <div class="card row"><span style="font-size:40px">${league().e}</span><div class="grow"><b>${league().n}</b><div class="mute">Abzeichen, Shop und Challenges findest du unter 🎁 Preise.</div></div></div></div>`;
  const U = units();
  $$('details.unit').forEach(d => d.addEventListener('toggle', () => {
    const ul = $('.wl', d); if (!d.open || ul.childElementCount) return;
    const ws = L.filter(w => w.units.includes(U[+d.dataset.u]));
    ul.innerHTML = ws.map(w => { const b = (P[w.id] || {}).b || 0; return `<li><div class="grow"><b>${esc(w.f)}</b> = ${esc(w.de)}</div><span class="lv" title="Stufe ${b}">${[1, 2, 3, 4, 5].map(k => `<i class="${k <= b ? 'on' : ''}"></i>`).join('')}</span><button data-say="${esc(base(w))}">🔊</button></li>`; }).join('');
    $$('[data-say]', ul).forEach(btn => btn.onclick = () => speak(btn.dataset.say));
  }));
}
register('stats', vStats);
