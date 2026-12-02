/* Zusatz-Spiele: Ballon-Jagd, Richtig oder Falsch, Raketen-Start (Buchstaben raten), Memory. */
import { $, $$, esc, rand, shuffle } from './util.js';
import { LANG_NAME } from './parser.js';
import { S, G, save, pool, grade, addXP } from './store.js';
import { D } from './rewards.js';
import { base, scrambleWord } from './check.js';
import { sfx, speak, toast, rocket, emojiRain } from './fx.js';
import { go } from './nav.js';
import { SES, setSes, newSes, pickWords, distractors, finish, comboFx, STARTERS } from './session.js';

let TM = null; const stop = () => { clearInterval(TM); clearTimeout(TM); TM = null; };
const topBar = mid => `<div class="top"><button class="x" id="quit">✕</button>${mid}</div>`;
const bindQuit = (early = true) => { $('#quit').onclick = () => { stop(); if (early && SES && SES.ok + SES.bad > 0) finish(); else { setSes(null); go('home'); } }; };
function hit(w, res, xp) {
  if (w) grade(w, res);
  if (res === 'ok') { SES.ok++; SES.combo++; SES.maxCombo = Math.max(SES.maxCombo, SES.combo); comboFx(SES.combo); if (SES.combo >= 5) xp += 1; }
  else if (res === 'near') SES.near++;
  else { SES.bad++; SES.combo = 0; if (w) SES.errors.push(w); }
  if (xp) SES.xp += addXP(xp);
  save();
}

/* ================= 🎈 Ballon-Jagd ================= */
STARTERS.balloon = () => {
  const ws = pickWords(Math.min(10, pool().length)); if (ws.length < 4) { toast('Zu wenige Vokabeln'); return; }
  setSes(newSes('balloon', [])); SES.words = ws; SES.lives = 3; SES.round = 0; SES.popped = 0;
  $('#nav').style.display = 'none';
  $('#view').innerHTML = topBar('<div class="grow hearts" id="hearts"></div><div class="combo" id="sc">🎈 0</div>') +
    `<div class="wrap" style="padding-top:0"><div class="target" id="tg"></div><div class="arena" id="ar"><span class="cloud" style="top:8%;animation-delay:-4s">☁️</span><span class="cloud" style="top:30%;animation-delay:-17s">☁️</span></div><div class="mute center" style="margin-top:6px">Tippe den richtigen Ballon an, bevor er wegfliegt!</div></div>`;
  bindQuit(); balloonRound();
};
function balloonRound() {
  stop(); const ar = $('#ar'); if (!ar) return;
  $$('.balloon', ar).forEach(b => b.remove());
  $('#hearts').textContent = '❤️'.repeat(SES.lives) + '🤍'.repeat(3 - SES.lives);
  if (SES.lives <= 0 || SES.round >= SES.words.length) return endBalloon();
  const w = SES.words[SES.round], opts = shuffle([w, ...distractors(w, 'f', 3)]);
  $('#tg').innerHTML = `${esc(w.de)} <span class="mute" style="font-size:14px">→ ${LANG_NAME[w.lang]}</span>`;
  const cols = shuffle([1, 26, 51, 76]), speed = Math.max(4.2, 7.5 - SES.round * .3), colors = shuffle(['#ff4d6d', '#5b3df5', '#1fbf6a', '#ff9f1a', '#3ec6ff', '#e64cd8']);
  let done = false;
  opts.forEach((o, i) => {
    const b = document.createElement('button'); b.className = 'balloon'; b.textContent = o.f;
    b.style.left = cols[i] + '%'; b.style.background = colors[i]; b.style.animationDuration = (speed + Math.random() * 1.6) + 's'; b.style.animationDelay = (i * .25) + 's';
    b.onclick = () => {
      if (done || b.classList.contains('popped')) return;
      const r = b.getBoundingClientRect(), a = ar.getBoundingClientRect(), bm = document.createElement('span');
      bm.className = 'boom'; bm.textContent = o.id === w.id ? '💥' : '💨'; bm.style.left = (r.left - a.left + r.width / 2 - 23) + 'px'; bm.style.top = (r.top - a.top) + 'px'; ar.appendChild(bm); setTimeout(() => bm.remove(), 500);
      b.classList.add('popped');
      if (o.id === w.id) { done = true; sfx('ok'); if (S.speak) speak(base(w)); SES.popped++; D().balloon++; $('#sc').textContent = '🎈 ' + SES.popped; hit(w, 'ok', 5); SES.round++; TM = setTimeout(balloonRound, 650); }
      else { sfx('bad'); SES.lives--; hit(w, 'bad', 0); $('#hearts').textContent = '❤️'.repeat(SES.lives) + '🤍'.repeat(3 - SES.lives); if (SES.lives <= 0) { done = true; TM = setTimeout(endBalloon, 600); } }
    };
    if (o.id === w.id) b.addEventListener('animationend', () => { if (done) return; done = true; sfx('bad'); SES.lives--; hit(w, 'bad', 0); toast('Weggeflogen! Richtig war: ' + w.f); SES.round++; TM = setTimeout(balloonRound, 1400); });
    ar.appendChild(b);
  });
}
function endBalloon() {
  stop(); const nb = SES.popped > G.balloonBest; G.balloonBest = Math.max(G.balloonBest, SES.popped);
  SES.extra = `<div class="bignum center">🎈 ${SES.popped}</div><div class="center mute">Ballons erwischt${nb && SES.popped ? ' – neuer Rekord! 🏆' : ' · Rekord: ' + G.balloonBest}${SES.lives > 0 ? ' · alle Leben übrig: ' + '❤️'.repeat(SES.lives) : ''}</div>`;
  if (SES.lives === 3) { SES.xp += addXP(10); }
  finish();
}

/* ================= ✅❌ Richtig oder Falsch ================= */
const TF_TIME = 45000;
STARTERS.tf = () => {
  if (pool().length < 4) { toast('Zu wenige Vokabeln'); return; }
  setSes(newSes('tf', [])); SES.end = Date.now() + TF_TIME; SES.score = 0;
  $('#nav').style.display = 'none';
  $('#view').innerHTML = topBar('<div class="grow timer" id="tm"></div><div class="combo" id="cb"></div><div class="combo" id="sc">0</div>') +
    `<div class="ex"><div class="q-label">Passt das zusammen? Schnell entscheiden!</div><div class="tfcard" id="tc"></div>
    <div class="tfbtns"><button class="no" id="no">✗</button><button class="yes" id="yes">✓</button></div><div class="mute center" style="margin-top:12px">Tastatur: ← falsch · → richtig · Fehler kosten 3 Sekunden</div></div>`;
  bindQuit(false);
  const upd = () => { const s = Math.max(0, Math.ceil((SES.end - Date.now()) / 1000)); const e = $('#tm'); if (e) e.textContent = '⏱ ' + s + ' s'; if (s <= 0) endTf(); };
  TM = setInterval(upd, 200); upd(); tfNext();
  $('#yes').onclick = () => tfAnswer(true); $('#no').onclick = () => tfAnswer(false);
  document.onkeydown = e => { if (!SES || SES.kind !== 'tf') return; if (e.key === 'ArrowRight') tfAnswer(true); if (e.key === 'ArrowLeft') tfAnswer(false); };
};
function tfNext() {
  const w = rand(pool()), right = Math.random() < .5, other = right ? null : distractors(w, 'de', 1)[0];
  SES.cur = { w, right: right || !other, shown: right || !other ? w.de : other.de }; SES.lock = false;
  const c = $('#tc'); c.className = 'tfcard'; c.innerHTML = `<div class="f">${esc(w.f)}</div><div class="eq">=</div><div class="d">${esc(SES.cur.shown)}</div>`;
}
function tfAnswer(says) {
  if (!SES || SES.kind !== 'tf' || SES.lock) return; SES.lock = true;
  const ok = says === SES.cur.right, c = $('#tc');
  if (ok) { SES.score++; sfx('ok'); c.classList.add('ok'); hit(null, 'ok', 2); }
  else { sfx('bad'); c.classList.add('bad', 'shake'); SES.end -= 3000; hit(null, 'bad', 0); if (SES.cur.right) grade(SES.cur.w, 'bad'); SES.errors.push(SES.cur.w); c.innerHTML += `<div class="mute" style="margin-top:8px">Richtig: ${esc(SES.cur.w.f)} = ${esc(SES.cur.w.de)}</div>`; }
  $('#sc').textContent = SES.score; $('#cb').textContent = SES.combo >= 3 ? '🔥x' + SES.combo : '';
  setTimeout(() => { if (SES && SES.kind === 'tf' && Date.now() < SES.end) tfNext(); }, ok ? 260 : 1300);
}
function endTf() {
  if (!SES || SES.kind !== 'tf' || SES.ended) return; stop(); document.onkeydown = null;
  const nb = SES.score > G.tfBest; G.tfBest = Math.max(G.tfBest, SES.score); D().tf = Math.max(D().tf, SES.score);
  SES.extra = `<div class="bignum center">${SES.score}</div><div class="center mute">Punkte in 45 Sekunden${nb && SES.score ? ' – neuer Rekord! 🏆' : ' · Rekord: ' + G.tfBest}</div>`;
  finish();
}

/* ================= 🚀 Raketen-Start (Buchstaben raten) ================= */
const MAX_MISS = 6;
STARTERS.rocket = () => {
  const ws = pickWords(5, w => scrambleWord(w)); if (!ws.length) { toast('Keine passenden Wörter'); return; }
  setSes(newSes('rocket', [])); SES.words = ws; SES.round = 0; SES.launched = 0;
  rocketRound();
};
function rocketRound() {
  if (SES.round >= SES.words.length) return endRocket();
  const w = SES.words[SES.round], word = scrambleWord(w).toLowerCase(), got = new Set(), miss = new Set();
  const letters = [...new Set([...'abcdefghijklmnopqrstuvwxyz', ...[...word].filter(c => /\p{L}/u.test(c))])];
  $('#nav').style.display = 'none';
  $('#view').innerHTML = topBar(`<div class="grow"><div class="bar"><i style="width:${SES.round / SES.words.length * 100}%"></i></div></div><div class="combo">🚀 ${SES.launched}</div>`) +
    `<div class="ex"><div class="q-label">Rate das Wort Buchstabe für Buchstabe – sonst geht der Treibstoff aus!</div><div class="q-word center" style="margin-bottom:6px">${esc(w.de)}</div>
    <div class="pad"><div class="fuel" id="fuel"></div><div class="rk" id="rk">🚀</div></div><div class="slots" id="slots"></div>
    <div class="keys">${letters.map(c => `<button class="key" data-k="${esc(c)}">${esc(c)}</button>`).join('')}</div></div><div class="sheet" id="sheet"></div>`;
  bindQuit();
  const draw = () => {
    $('#slots').innerHTML = [...word].map(c => /\p{L}/u.test(c) ? `<span>${got.has(c) ? esc(c) : '&nbsp;'}</span>` : `<span class="sp">${esc(c)}</span>`).join('');
    $('#fuel').innerHTML = Array.from({ length: MAX_MISS }, (_, i) => `<i class="${i < MAX_MISS - miss.size ? '' : 'out'}"></i>`).join('');
  };
  draw();
  const won = () => [...word].every(c => !/\p{L}/u.test(c) || got.has(c));
  $$('.key').forEach(b => b.onclick = () => {
    const c = b.dataset.k; if (b.disabled || SES.answered) return; b.disabled = true;
    if (word.includes(c)) { got.add(c); b.classList.add('hit'); sfx('ok'); } else { miss.add(c); b.classList.add('miss'); sfx('bad'); }
    draw();
    if (won()) {
      SES.answered = true; const res = miss.size <= 2 ? 'ok' : 'near'; SES.launched++; G.rocketWins++; D().rocket++;
      hit(w, res, Math.max(4, 12 - miss.size * 2)); $('#rk').classList.add('go'); rocket(); if (S.speak) speak(base(w));
      setTimeout(() => sheet('ok', `🚀 Start geglückt! ${miss.size ? miss.size + ' Fehlversuch' + (miss.size > 1 ? 'e' : '') : 'Ohne Fehler!'}`, w), 900);
    } else if (miss.size >= MAX_MISS) {
      SES.answered = true; hit(w, 'bad', 0); $('#rk').classList.add('fail'); word.split('').forEach(ch => got.add(ch)); draw();
      setTimeout(() => sheet('bad', '💨 Treibstoff leer!', w), 500);
    }
  });
  SES.answered = false;
  document.onkeydown = e => { if (SES && SES.kind === 'rocket' && !SES.answered && e.key.length === 1) { const k = $(`.key[data-k="${CSS.escape(e.key.toLowerCase())}"]`); if (k) k.click(); } };
}
function sheet(res, title, w) {
  const sh = $('#sheet'); sh.className = 'sheet ' + res;
  sh.innerHTML = `<h2>${title}</h2><div class="ans"><b>${esc(w.f)}</b>${w.ipa ? `<span class="ipa">${esc(w.ipa)}</span>` : ''} = ${esc(w.de)}</div>${w.ex ? `<div class="exs">${esc(w.ex)}</div>` : ''}<button class="btn" id="nx">Weiter</button>`;
  requestAnimationFrame(() => sh.classList.add('show'));
  $('#nx').onclick = () => { SES.round++; rocketRound(); };
  document.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); $('#nx') && $('#nx').click(); } };
}
function endRocket() {
  document.onkeydown = null;
  SES.extra = `<div class="bignum center">🚀 ${SES.launched} / ${SES.words.length}</div><div class="center mute">Raketen gestartet · insgesamt ${G.rocketWins}</div>`;
  finish();
}

/* ================= 🧠 Memory ================= */
STARTERS.memory = () => {
  const ws = pickWords(Math.min(6, pool().length)); if (ws.length < 3) { toast('Zu wenige Vokabeln'); return; }
  setSes(newSes('memory', [])); SES.moves = 0; SES.found = 0;
  const cards = shuffle(ws.flatMap(w => [{ w, side: 'f' }, { w, side: 'de' }]));
  $('#nav').style.display = 'none';
  $('#view').innerHTML = topBar('<div class="grow timer" id="tm">⏱ 0 s</div><div class="combo" id="mv">Züge: 0</div>') +
    `<div class="ex"><div class="q-label">🧠 Finde die Paare: Wort und Bedeutung</div><div class="mem">${cards.map((c, i) => `<div class="mc" data-i="${i}" data-id="${c.w.id}"><div class="in"><div class="fr">❓</div><div class="bk ${c.side === 'de' ? 'de' : ''}">${esc(c.w[c.side])}</div></div></div>`).join('')}</div></div>`;
  bindQuit(false);
  TM = setInterval(() => { const e = $('#tm'); if (e) e.textContent = '⏱ ' + Math.floor((Date.now() - SES.t0) / 1000) + ' s'; }, 500);
  let open = [], busy = false; const seen = new Set();
  $$('.mc').forEach(el => el.onclick = () => {
    if (busy || el.classList.contains('open') || el.classList.contains('done')) return;
    el.classList.add('open'); open.push(el); const c = cards[+el.dataset.i]; if (c.side === 'f') speak(base(c.w));
    if (open.length < 2) return;
    SES.moves++; $('#mv').textContent = 'Züge: ' + SES.moves;
    const [a, b] = open; open = [];
    if (a.dataset.id === b.dataset.id) {
      a.classList.add('done'); b.classList.add('done'); sfx('ok'); SES.found++;
      const w = c.w; hit(w, seen.has(w.id) ? 'near' : 'ok', 4);
      if (SES.found === ws.length) {
        stop(); const nb = G.memoryBest === null || SES.moves < G.memoryBest; if (nb) G.memoryBest = SES.moves; D().memory++;
        const sec = Math.round((Date.now() - SES.t0) / 1000);
        SES.extra = `<div class="bignum center">${SES.moves} Züge</div><div class="center mute">${sec} Sekunden · ${nb ? 'neuer Rekord! 🏆' : 'Rekord: ' + G.memoryBest + ' Züge'}</div>`;
        if (SES.moves <= ws.length + 3) { SES.xp += addXP(10); emojiRain('🧠', 20); }
        setTimeout(finish, 700);
      }
    } else {
      busy = true; SES.bad++; SES.combo = 0; seen.add(a.dataset.id); seen.add(b.dataset.id); sfx('bad');
      setTimeout(() => { a.classList.remove('open'); b.classList.remove('open'); busy = false; }, 900);
    }
  });
};
