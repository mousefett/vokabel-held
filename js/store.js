/* Zustand: Einstellungen, Fortschritt (Leitner), XP/Level/Streak/Abzeichen, Laden der Vokabeldateien, Lernstoff-Auswahl. */
import { LS, DAY, fmtDay, today } from './util.js';
import { weekLabel, parseMd } from './parser.js';
import { toast, confetti, fireworks, banner } from './fx.js';
import { league, LEAGUES, leagueUp, D } from './rewards.js';

/* ================= State ================= */
export const DEFAULTS = { lang: 'en', mode: 'weeks', weeks: 1, units: [], sound: true, speak: true, name: '', anim: (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) ? 'less' : 'full' };
export let S = Object.assign({}, DEFAULTS, LS.get('vt_settings', {}));
export let P = LS.get('vt_progress', {});
export let G = Object.assign(freshGame(), LS.get('vt_game', {}));
export let IMPORTS = LS.get('vt_imports', {});
export let WORDS = [], SOURCES = [], REMOTE_OK = false, UNIT_ORDER = [], WEEK_UNITS = new Set();
export const save = () => { LS.set('vt_settings', S); LS.set('vt_progress', P); LS.set('vt_game', G); };

export async function loadVocab() {
  const files = {}; REMOTE_OK = false;
  try {
    const r = await fetch('vokabeln/dateien.txt', { cache: 'no-cache' });
    if (r.ok) {
      const list = (await r.text()).split(/\r?\n/).map(s => s.replace(/^﻿/, '').trim()).filter(s => s && !s.startsWith('#'));
      const texts = await Promise.all(list.map(async n => {
        try { const rr = await fetch('vokabeln/' + n.split('/').map(encodeURIComponent).join('/'), { cache: 'no-cache' }); if (rr.ok) return await rr.text(); } catch (e) {}
        return null;
      }));
      list.forEach((n, i) => { if (texts[i] !== null) files[n] = texts[i]; });
      REMOTE_OK = true;
    }
  } catch (e) {}
  for (const [n, t] of Object.entries(IMPORTS)) files[n] = t;
  const map = new Map(); UNIT_ORDER = []; WEEK_UNITS = new Set();
  for (const [name, txt] of Object.entries(files)) {
    for (const w of parseMd(txt, name)) {
      const uk = w.lang + '|' + w.unit; if (!UNIT_ORDER.includes(uk)) UNIT_ORDER.push(uk); if (w.week) WEEK_UNITS.add(uk);
      const old = map.get(w.id);
      if (!old) { w.units = [w.unit]; map.set(w.id, w); continue; }
      if (!old.units.includes(w.unit)) old.units.push(w.unit);
      if (!old.ex && w.ex) old.ex = w.ex;
      if (!old.ipa && w.ipa) old.ipa = w.ipa;
      if (w.week && (!old.week || w.week > old.week)) old.week = w.week;
    }
  }
  WORDS = [...map.values()];
  SOURCES = Object.keys(files).map(n => ({ name: n, imported: n in IMPORTS, count: Object.values(files).length ? parseMd(files[n], n).length : 0 }));
  const langs = [...new Set(WORDS.map(w => w.lang))];
  if (langs.length && !langs.includes(S.lang)) S.lang = langs[0];
}

/* ================= Lernstoff ================= */
export const langWords = () => WORDS.filter(w => w.lang === S.lang);
export const weeksAvail = () => [...new Set(langWords().map(w => w.week).filter(Boolean))].sort().reverse();
export function units() {
  const pre = S.lang + '|', own = UNIT_ORDER.filter(k => k.startsWith(pre));
  return [...own.filter(k => !WEEK_UNITS.has(k)), ...own.filter(k => WEEK_UNITS.has(k))].map(k => k.slice(pre.length));
}
export function poolInfo() {
  const L = langWords();
  if (S.mode === 'units') { const p = L.filter(w => w.units.some(u => S.units.includes(u))); return { p, label: S.units.length ? S.units.length + (S.units.length === 1 ? ' Lektion' : ' Lektionen') + ' ausgewählt' : 'Keine Lektion ausgewählt' }; }
  if (S.mode === 'weeks') {
    const wk = weeksAvail().slice(0, S.weeks);
    if (wk.length) return { p: L.filter(w => wk.includes(w.week)), label: (S.weeks === 1 ? 'Neueste Woche' : 'Letzte ' + S.weeks + ' Wochen') + ': ' + [...wk].reverse().map(weekLabel).join(', ') };
    return { p: L, label: 'Alles (noch keine Wochen-Vokabeln)' };
  }
  return { p: L, label: 'Alle Vokabeln' };
}
export const pool = () => poolInfo().p;

/* ================= Leitner / Fortschritt ================= */
export const INTERVAL = [0, 1, 2, 4, 8, 16];
export const pr = id => P[id] || (P[id] = { b: 0, due: 0, n: 0, ok: 0, bad: 0 });
export function grade(w, res) {
  const p = pr(w.id); p.n++; p.last = Date.now();
  if (res === 'ok') { p.ok++; p.b = Math.min(5, p.b + 1); p.due = Date.now() + INTERVAL[p.b] * DAY - 3 * 3600000; }
  else if (res === 'bad') { p.bad++; p.b = Math.max(0, p.b - 2); p.due = 0; }
}
export const isDue = w => !P[w.id] || P[w.id].due <= Date.now();
export const mastered = list => list.filter(w => (P[w.id] || {}).b >= 3).length;
export const readiness = list => list.length ? Math.round(100 * list.reduce((s, w) => s + Math.min((P[w.id] || {}).b || 0, 3) / 3, 0) / list.length) : 0;

export const GOAL = 100, STREAK_MIN = 25;
export const TITLES = ['Vokabel-Küken', 'Wort-Entdecker', 'Satz-Abenteurer', 'Vokabel-Ninja', 'Sprach-Ritter', 'Wort-Magier', 'Grammar-Guru', 'Vokabel-Legende', 'Sprach-Superheld'];
export function level(xp = G.xp) {
  let n = 1; while (75 * n * (n + 1) <= xp) n++;
  const base = 75 * (n - 1) * n, next = 75 * n * (n + 1);
  return { n, title: TITLES[Math.min(n - 1, TITLES.length - 1)], into: xp - base, need: next - base, pct: Math.round((xp - base) / (next - base) * 100) };
}
export function currentStreak() { const ys = fmtDay(new Date(Date.now() - DAY)); return (G.lastDay === today() || G.lastDay === ys) ? G.streak : 0; }
export const FREEZE_EVERY = 750, FREEZE_MAX = 3, XP_PER_COIN = 20;
export const boostActive = () => G.boostUntil > Date.now() ? G.boostMul : 1;
/* Vergibt XP (mit Booster), Münzen, Streak, Freezer-Meilensteine, Level- und Liga-Aufstieg. Gibt die tatsächlich vergebenen XP zurück. */
export function addXP(n) {
  const before = level().n, lgBefore = league().i;
  const got = Math.round(n * boostActive());
  const old = G.xp; G.xp += got; const t = today(); G.days[t] = (G.days[t] || 0) + got; D().xp += got;
  G.coins += Math.floor(G.xp / XP_PER_COIN) - Math.floor(old / XP_PER_COIN);
  const steps = Math.floor(G.xp / FREEZE_EVERY) - Math.floor(old / FREEZE_EVERY);
  for (let k = 0; k < steps; k++) {
    if (G.freezers < FREEZE_MAX) { G.freezers++; setTimeout(() => toast('🧊 Streak-Freezer verdient! (' + G.freezers + '/' + FREEZE_MAX + ')'), 1200); }
    else { G.coins += 50; setTimeout(() => toast('🧊 Freezer-Lager voll – dafür +50 💰'), 1200); }
  }
  if (G.lastDay !== t && G.days[t] >= STREAK_MIN) {
    const ys = fmtDay(new Date(Date.now() - DAY));
    G.streak = G.lastDay === ys ? G.streak + 1 : 1; G.lastDay = t; G.best = Math.max(G.best, G.streak);
    toast('🔥 Streak: ' + G.streak + (G.streak === 1 ? ' Tag' : ' Tage') + '!');
  }
  if (G.days[t] >= GOAL && G.days[t] - got < GOAL) { toast('🎯 Tagesziel geschafft!'); confetti(); }
  const after = level();
  if (after.n > before) setTimeout(() => { banner('⬆️', 'Level ' + after.n, after.title); fireworks(4); }, 600);
  const lg = league();
  if (lg.i > lgBefore) setTimeout(() => leagueUp(lg), 1400);
  return got;
}
export function freshGame() {
  return { xp: 0, days: {}, streak: 0, best: 0, lastDay: null, badges: {}, sessions: 0, perfect: 0, maxCombo: 0, blitzBest: 0, testBest: null, matchBest: null,
    coins: 0, freezers: 0, frozen: {}, freezesUsed: 0, boostUntil: 0, boostMul: 1, boostsUsed: 0, inv: { boost2: 0, boost3: 0 }, daily: null, weekDone: {}, chDone: 0,
    totalOk: 0, played: {}, notes1: 0, balloonBest: 0, tfBest: 0, memoryBest: null, rocketWins: 0, leagueSeen: 0 };
}
export function resetProgress() { for (const k in P) delete P[k]; for (const k in G) delete G[k]; Object.assign(G, freshGame()); save(); }
