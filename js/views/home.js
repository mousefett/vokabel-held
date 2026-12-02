/* Startseite mit Tagesziel, Lernstoff und Spiele-Kacheln. */
import { $, $$, esc, today } from '../util.js';
import { S, G, WORDS, REMOTE_OK, poolInfo, isDue, readiness, GOAL, level, currentStreak } from '../store.js';
import { BADGES, league, todayChallenges, weekChallenge, D, giftText, boostLeft } from '../rewards.js';
import { ringSvg } from '../fx.js';
import { register, go } from '../nav.js';
import { start } from '../session.js';

/* ================= Startseite ================= */
export const GAMES = [
  { k: 'test', e: '📝', n: 'Probetest', d: 'Wie im Vokabeltest – mit Note' },
  { k: 'blitz', e: '⚡', n: 'Blitz-Runde', d: '60 Sekunden, so viele wie geht' },
  { k: 'match', e: '🧩', n: 'Paare finden', d: 'Wort und Bedeutung verbinden' },
  { k: 'scramble', e: '🔤', n: 'Buchstabensalat', d: 'Wörter richtig zusammensetzen' },
  { k: 'listen', e: '🎧', n: 'Hör-Diktat', d: 'Hören und richtig schreiben' },
  { k: 'cards', e: '🃏', n: 'Karteikarten', d: 'Durchblättern und selbst prüfen' },
  { k: 'balloon', e: '🎈', n: 'Ballon-Jagd', d: 'Den richtigen Ballon platzen lassen', neu: 1 },
  { k: 'tf', e: '⚖️', n: 'Richtig oder Falsch?', d: '45 Sekunden blitzschnell entscheiden', neu: 1 },
  { k: 'rocket', e: '🚀', n: 'Raketen-Start', d: 'Buchstaben raten, Rakete zünden', neu: 1 },
  { k: 'memory', e: '🧠', n: 'Memory', d: 'Wort-Karten aufdecken und Paare finden', neu: 1 }
];
export function vHome() {
  const { p, label } = poolInfo(); const lv = level(); const t = G.days[today()] || 0; const due = p.filter(isDue).length; const ready = readiness(p); const lg = league(), bl = boostLeft(); const chs = [...todayChallenges(), weekChallenge()], dn = D().done;
  $('#view').innerHTML = `
  <header class="hero">
    <div class="hello">Hi${S.name ? ' ' + esc(S.name) : ''}! 👋</div>
    <div class="lvl"><span class="badge-lvl">Lv ${lv.n}</span>${lv.title}</div>
    <div class="bar"><i style="width:${lv.pct}%"></i></div>
    <div class="small">noch ${lv.need - lv.into} XP bis Level ${lv.n + 1}</div>
    <div class="chips"><span class="chip">${lg.e} ${lg.n}</span><span class="chip">🔥 ${currentStreak()} ${currentStreak() === 1 ? 'Tag' : 'Tage'}${G.freezers ? ' · 🧊' + G.freezers : ''}</span><span class="chip">⭐ ${G.xp} XP</span><span class="chip">💰 ${G.coins}</span><span class="chip">🏅 ${Object.keys(G.badges).length}/${BADGES.length}</span></div>
  </header>
  <div class="wrap">
    ${!WORDS.length ? `<div class="note">Noch keine Vokabeln geladen. ${REMOTE_OK ? '' : 'Die App läuft gerade ohne Server (z.B. direkt als Datei geöffnet). '}Unter <b>Einstellungen → Vokabeln importieren</b> kannst du eine .md-Datei laden.</div>` : ''}
    ${bl ? `<div class="boostbar">${G.boostMul === 3 ? '🔥' : '⚡'} ×${G.boostMul} XP aktiv – noch ${bl} Min.</div>` : ''}
    <div class="card row">${ringSvg(t, GOAL)}<div class="grow"><h3>Tagesziel</h3><div class="mute">${Math.min(t, GOAL)} / ${GOAL} XP heute${t >= GOAL ? ' – geschafft! 🎉' : ''}</div></div></div>
    <div class="card">
      <div class="row"><div class="grow"><h3>📚 Lernstoff</h3><div class="mute">${esc(label)} · ${p.length} Vokabeln</div></div><button class="link" id="chg">ändern</button></div>
      <div class="row" style="margin-top:12px"><div class="grow"><div class="mute">Test-Bereitschaft</div><div class="bar"><i style="width:${ready}%;background:linear-gradient(90deg,#1fbf6a,#7be0a6)"></i></div></div><b style="font-size:22px">${ready}%</b></div>
      <div class="mute" style="margin-top:8px">${due ? `Heute dran: <b>${due}</b> ${due === 1 ? 'Vokabel' : 'Vokabeln'}` : 'Alles wiederholt – stark! 💪'}</div>
    </div>
    <div class="card"><div class="row"><h3 class="grow" style="margin:0">🎯 Challenges</h3><button class="link" id="rw">🎁 Preise</button></div>
      ${chs.map((c, i) => { const v = Math.min(c.v(), c.n), done = i < 3 ? dn[c.id] : G.weekDone[c.id]; return `<div class="ch ${done ? 'done' : ''}"><div class="grow"><b>${i === 3 ? '📅 Woche: ' : ''}${esc(c.txt)}</b><div class="bar"><i style="width:${Math.round(v / c.n * 100)}%"></i></div></div><div class="rw">${done ? '✅' : v + '/' + c.n}<br>${giftText(c.r)}</div></div>`; }).join('')}
    </div>
    <button class="big" id="train" ${p.length ? '' : 'disabled style="opacity:.5"'}>▶ Training starten</button>
    <div class="grid">${GAMES.map(g => `<button class="tile" data-g="${g.k}">${g.neu ? '<span class="new">NEU</span>' : ''}<div class="ico">${g.e}</div><b>${g.n}</b><span>${g.d}</span></button>`).join('')}</div>
  </div>`;
  $('#chg').onclick = () => go('settings'); $('#rw').onclick = () => go('rewards');
  $('#train').onclick = () => start('train');
  $$('.tile').forEach(b => b.onclick = () => start(b.dataset.g));
}
register('home', vHome);
