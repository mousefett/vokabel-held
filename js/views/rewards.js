/* Seite „Preise": Liga, Münzen, Streak-Freezer, Booster, Shop, Challenges, Abzeichen. */
import { $, $$, esc } from '../util.js';
import { G } from '../store.js';
import { FREEZE_EVERY, FREEZE_MAX, currentStreak } from '../store.js';
import { LEAGUES, league, giftText, BADGES, SHOP, buy, BOOSTS, activateBoost, boostLeft, todayChallenges, weekChallenge, D } from '../rewards.js';
import { toast, emojiRain } from '../fx.js';
import { register } from '../nav.js';

export function vRewards() {
  const lg = league(), bl = boostLeft(), nextFreeze = FREEZE_EVERY - G.xp % FREEZE_EVERY;
  const chs = [...todayChallenges(), weekChallenge()], dn = D().done;
  $('#view').innerHTML = `<div class="wrap"><h2>🎁 Preise</h2>
  <div class="card"><div class="lghead"><span class="e">${lg.e}</span><div class="grow"><b style="font-size:20px">${lg.n}</b>
    <div class="bar"><i style="width:${lg.pct}%;background:${lg.c}"></i></div>
    <div class="mute">${lg.next ? `noch ${lg.toNext} XP bis zur ${lg.next.n} ${lg.next.e}` : 'Höchste Liga erreicht! 👑'}</div></div></div>
    <ul class="lg-ladder" style="margin-top:10px">${LEAGUES.map((L, i) => `<li class="${i === lg.i ? 'cur' : i > lg.i ? 'lock' : ''}"><span class="e">${L.e}</span><div class="grow">${L.n}<div class="mute" style="font-size:12px">${L.xp ? 'ab ' + L.xp + ' XP' : 'Start'}${L.gift ? ' · 🎁 ' + giftText(L.gift) : ''}</div></div>${i < lg.i ? '✅' : i === lg.i ? '📍' : '🔒'}</li>`).join('')}</ul></div>

  <div class="card"><h3>Dein Schatz</h3><div class="inv">
    <div><b>💰 ${G.coins}</b>Münzen<div class="mute" style="font-size:12px">1 Münze pro 20 XP</div></div>
    <div><b>🧊 ${G.freezers}/${FREEZE_MAX}</b>Streak-Freezer<div class="mute" style="font-size:12px">${G.freezers >= FREEZE_MAX ? 'Lager voll' : 'nächster gratis in ' + nextFreeze + ' XP'}</div></div>
    ${Object.entries(BOOSTS).map(([id, b]) => `<div><b>${b.e} ${G.inv[id] || 0}</b>${b.name}<div style="margin-top:6px"><button class="btn" data-act="${id}" ${G.inv[id] ? '' : 'disabled style="opacity:.4"'}>Aktivieren</button></div></div>`).join('')}
  </div>
  ${bl ? `<div class="boostbar" style="margin:12px 0 0">${G.boostMul === 3 ? '🔥' : '⚡'} ×${G.boostMul} XP aktiv – noch ${bl} Min.</div>` : ''}
  <div class="mute" style="margin-top:10px">🧊 So funktioniert der Freezer: Lernst du an einem Tag nicht, wird beim nächsten Öffnen automatisch ein Freezer pro verpasstem Tag verbraucht – dein Streak (${currentStreak()} ${currentStreak() === 1 ? 'Tag' : 'Tage'}) bleibt erhalten. Alle ${FREEZE_EVERY} XP gibt es einen gratis.</div></div>

  <div class="card"><h3>🛒 Shop</h3><div class="shop">${SHOP.map(it => { const lock = it.lock(), poor = G.coins < it.cost; return `<div class="it"><span class="e">${it.e}</span><div class="grow"><b>${it.name}</b><div class="mute" style="font-size:13px">${it.desc}</div></div><button class="btn" data-buy="${it.id}" ${lock || poor ? 'disabled' : ''}>${lock ? '🔒 ' + lock : it.cost + ' 💰'}</button></div>`; }).join('')}</div></div>

  <div class="card"><h3>🎯 Challenges</h3>${chs.map((c, i) => { const v = Math.min(c.v(), c.n), done = i < 3 ? dn[c.id] : G.weekDone[c.id]; return `<div class="ch ${done ? 'done' : ''}"><div class="grow"><b>${i === 3 ? '📅 Woche: ' : ''}${esc(c.txt)}</b><div class="bar"><i style="width:${Math.round(v / c.n * 100)}%"></i></div></div><div class="rw">${done ? '✅' : v + '/' + c.n}<br>${giftText(c.r)}</div></div>`; }).join('')}
    <div class="mute" style="margin-top:6px">Jeden Tag gibt es 3 neue Challenges, dazu eine Wochen-Challenge. Geschafft: ${G.chDone}</div></div>

  <div class="card"><h3>🏅 Abzeichen (${Object.keys(G.badges).length}/${BADGES.length})</h3><div class="mute">Jede Liga schaltet neue Abzeichen frei. Jedes Abzeichen bringt 15 💰.</div>
    ${LEAGUES.map((L, i) => { const bs = BADGES.filter(b => b.lg === i); if (!bs.length) return ''; return `<div class="bdg-group"><h4>${L.e} ${L.n}${i > lg.i ? ' – noch gesperrt 🔒' : ''}</h4><div class="badges">${bs.map(b => `<div class="bdg ${G.badges[b.id] ? '' : 'lock'}"><span class="e">${b.e}</span><b>${b.name}</b><br>${b.desc}${G.badges[b.id] ? `<span class="lgt">✅ ${G.badges[b.id].split('-').reverse().join('.')}</span>` : ''}</div>`).join('')}</div></div>`; }).join('')}
  </div></div>`;
  $$('[data-buy]').forEach(b => b.onclick = () => { const it = SHOP.find(s => s.id === b.dataset.buy); if (buy(it.id)) { toast(it.e + ' ' + it.name + ' gekauft!'); emojiRain('💰', 20); vRewards(); } });
  $$('[data-act]').forEach(b => b.onclick = () => { if (activateBoost(b.dataset.act)) vRewards(); });
}
register('rewards', vRewards);
