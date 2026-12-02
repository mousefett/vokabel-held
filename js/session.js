/* Lern-Sitzungen: Training, Spiele, Übungstypen, Paare, Auswertung. */
import { $, $$, esc, rand, shuffle } from './util.js';
import { LANG_NAME } from './parser.js';
import { S, P, G, save, langWords, pool, grade, currentStreak, addXP } from './store.js';
import { checkBadges, checkChallenges, D, giftText } from './rewards.js';
import { norm, checkTyped, base, scrambleWord, orderTokens } from './check.js';
import { sfx, canSpeak, speak, toast, confetti, celebrate, rocket, fireworks, emojiRain } from './fx.js';
import { go } from './nav.js';

export const PRAISE = ['Super!', 'Klasse!', 'Stark!', 'Genau!', 'Richtig!', 'Wow!', 'Perfekt!', 'Yes!', 'Top!'];
/* ================= Sitzung ================= */
export let SES = null;
export const setSes = x => { SES = x; };
export function pickWords(n, filt) {
  let p = pool(); if (filt) p = p.filter(filt); if (!p.length) return [];
  const now = Date.now();
  const sc = p.map(w => { const q = P[w.id]; let s; if (!q) s = 55 + Math.random() * 15; else if (q.due <= now) s = 100 - q.b * 10 + Math.min(q.bad, 5) * 4 + Math.random() * 12; else s = Math.random() * 25 - q.b * 4; return [s, w]; });
  sc.sort((a, b) => b[0] - a[0]);
  return shuffle(sc.slice(0, Math.min(n, p.length)).map(x => x[1]));
}
export function chooseType(w) {
  const b = (P[w.id] || {}).b || 0; const o = [];
  if (b <= 1) { o.push('mc_fd', 'mc_fd', 'mc_df'); if (canSpeak()) o.push('listen_mc'); }
  else { o.push('type_df', 'type_df', 'mc_df'); if (scrambleWord(w)) o.push('scramble', 'scramble'); if (orderTokens(w)) o.push('order', 'order'); if (canSpeak()) o.push('listen_type'); }
  return rand(o);
}
/* Weitere Spiele (games.js) tragen sich hier ein */
export const STARTERS = {};
export function start(kind) {
  const p = pool();
  if (!p.length) { toast('Keine Vokabeln im Lernstoff'); return; }
  if (STARTERS[kind]) return STARTERS[kind]();
  let q = [];
  if (kind === 'train') q = pickWords(12).map(w => ({ w, type: chooseType(w) }));
  else if (kind === 'test') q = pickWords(Math.min(10, p.length)).map(w => ({ w, type: 'type_df' }));
  else if (kind === 'scramble') { q = pickWords(10, w => scrambleWord(w) || orderTokens(w)).map(w => ({ w, type: scrambleWord(w) ? 'scramble' : 'order' })); if (!q.length) { toast('Keine passenden Wörter'); return; } }
  else if (kind === 'listen') { if (!canSpeak()) { toast('Sprachausgabe auf diesem Gerät nicht verfügbar'); return; } q = pickWords(10).map(w => ({ w, type: 'listen_type' })); }
  else if (kind === 'cards') q = pickWords(Math.min(20, p.length)).map(w => ({ w, type: 'card' }));
  else if (kind === 'match') { const ws = pickWords(Math.min(6, p.length)); if (ws.length < 3) { toast('Zu wenige Vokabeln'); return; } SES = newSes(kind, []); SES.words = ws; return vMatch(); }
  else if (kind === 'blitz') { SES = newSes(kind, []); SES.end = Date.now() + 60000; SES.queue.push(blitzItem()); }
  if (kind !== 'blitz') SES = newSes(kind, q);
  renderSession();
}
export const newSes = (kind, queue) => ({ kind, queue, i: 0, ok: 0, near: 0, bad: 0, combo: 0, maxCombo: 0, xp: 0, errors: [], requeued: new Set(), results: [], answered: false, t0: Date.now() });
export function blitzItem() { const w = rand(pool()); return { w, type: Math.random() < .5 ? 'mc_fd' : 'mc_df' }; }

export function renderSession() {
  $('#nav').style.display = 'none';
  const it = SES.queue[SES.i]; SES.answered = false;
  const prog = SES.kind === 'blitz' ? '' : `<div class="bar"><i style="width:${Math.round(SES.i / SES.queue.length * 100)}%"></i></div>`;
  $('#view').innerHTML = `<div class="top"><button class="x" id="quit">✕</button>${SES.kind === 'blitz' ? `<div class="grow timer" id="tm">60</div><div class="combo">⚡ ${SES.ok}</div>` : prog}<div class="combo" id="cb">${SES.combo >= 3 ? '🔥x' + SES.combo : ''}</div></div><div class="ex" id="ex"></div><div class="sheet" id="sheet"></div>`;
  $('#quit').onclick = () => { stopTimer(); if (SES.kind !== 'blitz' && SES.i > 0) finish(); else go('home'); };
  if (SES.kind === 'blitz') startTimer();
  ({ mc_fd: exMC, mc_df: exMC, listen_mc: exMC, type_df: exType, listen_type: exType, scramble: exTiles, order: exTiles, card: exCard })[it.type](it);
}
export let TIMER;
export function startTimer() { stopTimer(); const upd = () => { const s = Math.max(0, Math.ceil((SES.end - Date.now()) / 1000)); const el = $('#tm'); if (el) el.textContent = '⏱ ' + s + ' s'; if (s <= 0) { stopTimer(); finish(); } }; upd(); TIMER = setInterval(upd, 250); }
export function stopTimer() { clearInterval(TIMER); }

export function distractors(w, field, k = 3) {
  const L = langWords().filter(x => x.id !== w.id && x.de !== w.de && x.f !== w.f);
  const wc = s => s.split(' ').length, tw = wc(w[field]);
  const cand = shuffle(L).sort((a, b) => ((a.unit === w.unit ? 0 : 2) + Math.min(3, Math.abs(wc(a[field]) - tw))) - ((b.unit === w.unit ? 0 : 2) + Math.min(3, Math.abs(wc(b[field]) - tw))) + (Math.random() - .5) * 2);
  const out = [], seen = new Set([w[field]]);
  for (const c of cand) { if (!seen.has(c[field])) { seen.add(c[field]); out.push(c); } if (out.length >= k) break; }
  return out;
}
export const sayBtn = w => canSpeak() ? `<button class="say" data-say="${esc(base(w))}">🔊</button>` : '';
export function bindSay(root = document) { $$('[data-say]', root).forEach(b => b.onclick = e => { e.stopPropagation(); speak(b.dataset.say, b.dataset.slow ? .55 : .9); }); }

export function exMC(it) {
  const w = it.w, df = it.type === 'mc_df', fa = df ? 'f' : 'de';
  const opts = shuffle([w, ...distractors(w, fa)]);
  let q;
  if (it.type === 'listen_mc') q = `<div class="q-label">🎧 Hör zu – was bedeutet das?</div><button class="speaker" data-say="${esc(base(w))}">🔊</button><button class="slow" data-say="${esc(base(w))}" data-slow="1">🐢 langsam</button>`;
  else if (df) q = `<div class="q-label">Wie heißt das auf ${LANG_NAME[w.lang]}?</div><div class="q-word">${esc(w.de)}</div>`;
  else q = `<div class="q-label">Was bedeutet das?</div><div class="q-word">${esc(w.f)} ${sayBtn(w)}</div>`;
  $('#ex').innerHTML = q + `<div class="opts">${opts.map((o, i) => `<button class="opt" data-i="${i}">${esc(o[fa])}</button>`).join('')}</div>`;
  bindSay($('#ex'));
  if (it.type === 'listen_mc') setTimeout(() => speak(base(w)), 250);
  $$('.opt').forEach(b => b.onclick = () => {
    if (SES.answered) return;
    const o = opts[+b.dataset.i], right = o[fa] === w[fa];
    b.classList.add(right ? 'ok' : 'bad');
    if (!right) $$('.opt').forEach(x => { if (opts[+x.dataset.i][fa] === w[fa]) x.classList.add('ok'); });
    answer(right ? 'ok' : 'bad');
  });
}
export function exType(it) {
  const w = it.w, listen = it.type === 'listen_type';
  const q = listen
    ? `<div class="q-label">🎧 Hör zu und schreib das Wort</div><button class="speaker" data-say="${esc(base(w))}">🔊</button><button class="slow" data-say="${esc(base(w))}" data-slow="1">🐢 langsam</button>`
    : `<div class="q-label">${SES.kind === 'test' ? `Frage ${SES.i + 1} von ${SES.queue.length} · ` : ''}Schreib auf ${LANG_NAME[w.lang]}:</div><div class="q-word">${esc(w.de)}</div>`;
  $('#ex').innerHTML = q + `<input class="inp" id="inp" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Deine Antwort …">
    <div class="acts">${SES.kind !== 'test' ? '<button class="btn sec" id="hint">💡 Tipp</button><button class="btn sec" id="skip">Weiß nicht</button>' : ''}<button class="btn" id="chk">Prüfen</button></div><div class="mute" id="hinttxt" style="margin-top:10px"></div>`;
  bindSay($('#ex'));
  if (listen) setTimeout(() => speak(base(w)), 250);
  const inp = $('#inp'); setTimeout(() => inp.focus(), 50);
  const submit = () => { if (SES.answered) return; const r = checkTyped(inp.value, w); it.input = inp.value; answer(r.res, r.why); };
  $('#chk').onclick = submit; inp.onkeydown = e => { if (e.key === 'Enter') submit(); };
  if ($('#skip')) $('#skip').onclick = () => { it.input = ''; answer('bad'); };
  if ($('#hint')) $('#hint').onclick = () => { it.hint = true; const b = base(w); $('#hinttxt').textContent = 'Tipp: ' + b.split(' ').map(t => t[0] + t.slice(1).replace(/[^\s'-]/g, '_')).join('  '); inp.focus(); };
}
export function exTiles(it) {
  const w = it.w, isWord = it.type === 'scramble';
  const target = isWord ? scrambleWord(w) : orderTokens(w).join(' ');
  let pieces = isWord ? [...target.toLowerCase()] : orderTokens(w);
  let sh = shuffle(pieces); for (let k = 0; k < 5 && sh.join('') === pieces.join(''); k++) sh = shuffle(pieces);
  const chosen = [];
  $('#ex').innerHTML = `<div class="q-label">${isWord ? '🔤 Setz das Wort zusammen' : '🧱 Bring die Wörter in die richtige Reihenfolge'}</div><div class="q-word" style="font-size:24px">${esc(w.de)}</div>
    <div class="tiles ans" id="ans"></div><div class="tiles" id="pool">${sh.map((p, i) => `<button class="tl" data-i="${i}">${esc(p)}</button>`).join('')}</div>
    <div class="acts"><button class="btn sec" id="skip">Weiß nicht</button><button class="btn sec" id="clr">↺ Neu</button></div>`;
  const draw = () => { $('#ans').innerHTML = chosen.map((i, k) => `<button class="tl" data-k="${k}">${esc(sh[i])}</button>`).join(''); $$('#pool .tl').forEach(b => b.classList.toggle('used', chosen.includes(+b.dataset.i))); $$('#ans .tl').forEach(b => b.onclick = () => { if (SES.answered) return; chosen.splice(+b.dataset.k, 1); draw(); }); };
  $$('#pool .tl').forEach(b => b.onclick = () => {
    if (SES.answered || chosen.includes(+b.dataset.i)) return; chosen.push(+b.dataset.i); draw();
    if (chosen.length === sh.length) {
      const got = chosen.map(i => sh[i]).join(isWord ? '' : ' ');
      const right = isWord ? got === target.toLowerCase() : norm(got) === norm(target);
      $('#ans').classList.add(right ? 'pop' : 'shake'); it.input = got; answer(right ? 'ok' : 'bad');
    }
  });
  $('#clr').onclick = () => { if (SES.answered) return; chosen.length = 0; draw(); };
  $('#skip').onclick = () => { if (!SES.answered) answer('bad'); };
}
export function exCard(it) {
  const w = it.w;
  $('#ex').innerHTML = `<div class="q-label">🃏 Weißt du es? Dann umdrehen!</div><div class="card center" style="padding:34px 16px"><div class="q-word" style="margin:0">${esc(w.de)}</div><div id="back" style="display:none;margin-top:18px"><div class="q-word" style="color:var(--pri);margin:0">${esc(w.f)} ${sayBtn(w)}</div>${w.ipa ? `<div class="ipa">${esc(w.ipa)}</div>` : ''}${w.ex ? `<div class="exs">${esc(w.ex)}</div>` : ''}</div></div>
  <div class="acts" id="ca"><button class="btn" id="flip">Umdrehen</button></div>`;
  $('#flip').onclick = () => {
    $('#back').style.display = ''; bindSay($('#ex')); if (S.speak) speak(base(w));
    $('#ca').innerHTML = '<button class="btn danger" id="no">✗ Wusste ich nicht</button><button class="btn" id="yes" style="background:var(--ok);box-shadow:0 3px 0 #13894a">✓ Gewusst</button>';
    $('#no').onclick = () => answer('bad', null, true); $('#yes').onclick = () => answer('ok', null, true);
  };
}

export function answer(res, why, quiet) {
  if (SES.answered) return; SES.answered = true;
  const it = SES.queue[SES.i], w = it.w;
  grade(w, res);
  let xp = 0;
  if (res === 'ok') {
    SES.ok++; SES.combo++; SES.maxCombo = Math.max(SES.maxCombo, SES.combo);
    xp = ['type_df', 'listen_type', 'scramble', 'order'].includes(it.type) ? 8 : 5; if (it.hint) xp = 3; if (it.type === 'card') xp = 3;
    if (SES.combo >= 5) xp += 2;
  } else if (res === 'near') { SES.near++; xp = 4; }
  else { SES.bad++; SES.combo = 0; SES.errors.push(w); }
  if (xp) { xp = addXP(xp); SES.xp += xp; }
  if (res === 'ok') comboFx(SES.combo);
  SES.results.push({ w, res, input: it.input });
  save();
  if (SES.kind === 'test') { next(); return; }
  sfx(res);
  if (res === 'bad' && SES.kind === 'train' && !SES.requeued.has(w.id)) { SES.requeued.add(w.id); SES.queue.push({ w, type: it.type.startsWith('mc') || it.type === 'listen_mc' ? 'mc_df' : 'type_df' }); }
  if (SES.kind === 'blitz') { const cb = $('#cb'); if (cb) cb.textContent = SES.combo >= 3 ? '🔥x' + SES.combo : ''; setTimeout(next, res === 'ok' ? 280 : 1100); return; }
  if (quiet) { next(); return; }
  if (S.speak) speak(base(w));
  const sh = $('#sheet');
  sh.className = 'sheet ' + res;
  sh.innerHTML = `<h2>${res === 'ok' ? '✓ ' + rand(PRAISE) : res === 'near' ? '≈ ' + (why || 'Fast richtig!') : '✗ Nicht ganz'}${xp ? ` <span style="float:right;font-size:17px">+${xp} XP</span>` : ''}</h2>
    <div class="ans"><b>${esc(w.f)}</b>${w.ipa ? `<span class="ipa">${esc(w.ipa)}</span>` : ''} = ${esc(w.de)}</div>
    ${res !== 'ok' && it.input ? `<div class="mute">Deine Antwort: ${esc(it.input)}</div>` : ''}${w.ex ? `<div class="exs">${esc(w.ex)}</div>` : ''}
    <button class="btn" id="nx">Weiter</button>`;
  requestAnimationFrame(() => sh.classList.add('show'));
  $('#nx').onclick = next;
  const inp = $('#inp'); if (inp) { inp.blur(); inp.readOnly = true; }
  document.onkeydown = e => { if (e.key === 'Enter' && SES && SES.answered) { e.preventDefault(); next(); } };
  if (res === 'ok' && it.type.includes('mc')) SES.auto = setTimeout(next, 1100);
}
/* Kleine Feiern bei Combo-Meilensteinen */
export function comboFx(c) {
  if (c === 5) { emojiRain('🔥', 18); toast('🔥 5er-Combo!'); }
  else if (c === 10) { rocket(); toast('🚀 10er-Combo – Raketenstart!'); }
  else if (c > 0 && c % 15 === 0) { fireworks(4); toast('🎆 ' + c + 'er-Combo – Wahnsinn!'); }
}
export function next() {
  if (!SES) return; clearTimeout(SES.auto); document.onkeydown = null;
  if (SES.kind === 'blitz' && Date.now() >= SES.end) return finish();
  SES.i++;
  if (SES.kind === 'blitz' && SES.i >= SES.queue.length) SES.queue.push(blitzItem());
  if (SES.i >= SES.queue.length) return finish();
  renderSession();
}

/* ================= Paare finden ================= */
export function vMatch() {
  $('#nav').style.display = 'none';
  const ws = SES.words, L = shuffle(ws), R = shuffle(ws); let sel = null, done = 0; const missed = new Set();
  $('#view').innerHTML = `<div class="top"><button class="x" id="quit">✕</button><div class="grow timer" id="tm">⏱ 0 s</div><div class="combo" id="mm">❌ 0</div></div>
  <div class="ex"><div class="q-label">🧩 Finde die Paare!</div><div class="match">${L.map((w, i) => `<button class="opt" data-s="L" data-id="${w.id}" style="grid-column:1;grid-row:${i + 1}">${esc(w.f)}</button>`).join('')}${R.map((w, i) => `<button class="opt" data-s="R" data-id="${w.id}" style="grid-column:2;grid-row:${i + 1}">${esc(w.de)}</button>`).join('')}</div></div>`;
  $('#quit').onclick = () => { stopTimer(); go('home'); };
  stopTimer(); TIMER = setInterval(() => { const e = $('#tm'); if (e) e.textContent = '⏱ ' + Math.floor((Date.now() - SES.t0) / 1000) + ' s'; }, 500);
  $$('.match .opt').forEach(b => b.onclick = () => {
    if (b.classList.contains('gone')) return;
    if (!sel || sel.dataset.s === b.dataset.s) { $$('.match .opt').forEach(x => x.classList.remove('sel')); sel = b; b.classList.add('sel'); if (b.dataset.s === 'L') speak(base(ws.find(w => w.id === b.dataset.id))); return; }
    const a = sel; sel = null; a.classList.remove('sel');
    if (a.dataset.id === b.dataset.id) {
      [a, b].forEach(x => { x.classList.add('ok'); setTimeout(() => x.classList.add('gone'), 250); }); sfx('ok');
      const w = ws.find(x => x.id === a.dataset.id); const r = missed.has(w.id) ? 'near' : 'ok'; grade(w, r); SES[r]++; const xp = addXP(r === 'ok' ? 5 : 2); SES.xp += xp; SES.combo = r === 'ok' ? SES.combo + 1 : 0; SES.maxCombo = Math.max(SES.maxCombo, SES.combo);
      if (++done === ws.length) { stopTimer(); save(); setTimeout(finish, 500); }
    } else {
      SES.bad++; sfx('bad'); [a.dataset.id, b.dataset.id].forEach(id => missed.add(id));
      [a, b].forEach(x => { x.classList.add('bad', 'shake'); setTimeout(() => x.classList.remove('bad', 'shake'), 450); }); $('#mm').textContent = '❌ ' + SES.bad;
    }
  });
}

/* ================= Auswertung ================= */
export function schoolGrade(pct) { return pct >= 92 ? 1 : pct >= 81 ? 2 : pct >= 67 ? 3 : pct >= 50 ? 4 : pct >= 30 ? 5 : 6; }
export function finish() {
  stopTimer(); if (!SES) return go('home');
  const s = SES; s.ended = true;
  const total = s.ok + s.near + s.bad; const acc = total ? (s.ok + s.near * .5) / total : 0;
  G.sessions++; G.maxCombo = Math.max(G.maxCombo, s.maxCombo);
  if (s.kind === 'train' && s.bad === 0 && total >= 8) G.perfect++;
  let extra = '', note = null;
  if (s.kind === 'test') {
    note = schoolGrade(acc * 100); if (G.testBest === null || note < G.testBest) G.testBest = note;
    if (note === 1) G.notes1++; if (note <= 2) D().testgood++;
    let bonus = [0, 25, 15, 10, 5, 0, 0][note]; if (bonus) { bonus = addXP(bonus); s.xp += bonus; }
    extra = `<div class="grade">${note}</div><div class="center mute">Note im Probetest (${Math.round(acc * 100)} % richtig)${bonus ? ` · Bonus +${bonus} XP` : ''}</div>`;
  }
  if (s.kind === 'blitz') { D().blitz = Math.max(D().blitz, s.ok); const nb = s.ok > G.blitzBest; G.blitzBest = Math.max(G.blitzBest, s.ok); extra = `<div class="bignum center">${s.ok}</div><div class="center mute">Punkte in 60 Sekunden${nb ? ' – neuer Rekord! 🏆' : ` · Rekord: ${G.blitzBest}`}</div>`; }
  if (s.kind === 'match') { const sec = Math.round((Date.now() - s.t0) / 1000); const nb = G.matchBest === null || sec < G.matchBest; if (nb) G.matchBest = sec; extra = `<div class="bignum center">${sec} s</div><div class="center mute">${nb ? 'Neue Bestzeit! 🏆' : 'Bestzeit: ' + G.matchBest + ' s'} · ${s.bad} Fehlversuche</div>`; }
  if (s.extra) extra = s.extra;
  const stars = acc >= .9 ? 3 : acc >= .7 ? 2 : acc >= .4 ? 1 : 0;
  const d = D(); d.ok += s.ok; d.rounds++; d.kinds[s.kind] = 1; d.combo = Math.max(d.combo, s.maxCombo); if (s.kind === 'train' && s.bad === 0 && total >= 8) d.perfect++;
  G.totalOk += s.ok; G.played[s.kind] = (G.played[s.kind] || 0) + 1;
  const chs = checkChallenges(); const neu = checkBadges(); save();
  const errs = [...new Map(s.errors.map(w => [w.id, w])).values()];
  const testList = s.kind === 'test' ? `<div class="card"><h3>Auswertung</h3><ul class="list">${s.results.map(r => `<li><span>${r.res === 'ok' ? '✅' : r.res === 'near' ? '🟡' : '❌'}</span><div class="grow"><b>${esc(r.w.f)}</b> = ${esc(r.w.de)}${r.res !== 'ok' ? `<div class="mute">Du: ${esc(r.input || '–')}</div>` : ''}</div></li>`).join('')}</ul></div>` : '';
  $('#nav').style.display = 'none';
  $('#view').innerHTML = `<div class="wrap" style="padding-top:28px">
    <h2 class="center" style="margin:0">${stars === 3 ? 'Mega! 🤩' : stars === 2 ? 'Gut gemacht! 😃' : stars === 1 ? 'Weiter so! 💪' : 'Übung macht den Meister! 🙂'}</h2>
    <div class="stars">${[1, 2, 3].map(i => `<span class="${i <= stars ? '' : 'off'}">⭐</span>`).join('')}</div>
    ${extra}
    <div class="kv" style="margin:16px 0"><div><b>+${s.xp}</b>XP verdient</div><div><b>${Math.round(acc * 100)}%</b>richtig</div><div><b>${s.maxCombo}</b>beste Combo</div><div><b>🔥 ${currentStreak()}</b>Tage Streak</div></div>
    ${neu.map(b => `<div class="card row pop" style="background:#fff7d6"><span style="font-size:40px">${b.e}</span><div><b>Neues Abzeichen: ${b.name}</b><div class="mute">${b.desc} · +15 💰</div></div></div>`).join('')}
    ${chs.map(c => `<div class="card row pop" style="background:#e3f9ec"><span style="font-size:40px">🎯</span><div><b>Challenge geschafft!</b><div class="mute">${esc(c.txt)} · ${giftText(c.r)}</div></div></div>`).join('')}
    ${testList}
    ${errs.length && s.kind !== 'test' ? `<div class="card"><h3>Diese üben wir nochmal 💪</h3><ul class="list">${errs.map(w => `<li><b>${esc(w.f)}</b> = ${esc(w.de)}</li>`).join('')}</ul></div>` : ''}
    <button class="big" id="again">Nochmal</button><button class="btn sec" style="width:100%" id="home">Fertig</button></div>`;
  if (stars === 3 || neu.length || chs.length) { celebrate(stars === 3 && (neu.length || chs.length) ? 3 : 2); sfx('win'); }
  else if (stars === 2) { celebrate(1); sfx('win'); }
  const k = s.kind; SES = null;
  $('#again').onclick = () => start(k); $('#home').onclick = () => go('home');
}
