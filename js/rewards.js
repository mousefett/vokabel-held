/* Belohnungssystem: Ligen, Abzeichen (nach Liga gestaffelt), Tages-/Wochen-Challenges, Münz-Shop, XP-Booster, Streak-Freezer. */
import { DAY, fmtDay, today } from './util.js';
import { G, S, WORDS, save, mastered, level, currentStreak, GOAL, FREEZE_EVERY, FREEZE_MAX } from './store.js';
import { toast, banner, fireworks, rocket, emojiRain } from './fx.js';

/* ================= Ligen (nach Gesamt-XP) ================= */
export const LEAGUES = [
  { n: 'Holz-Liga', e: '🪵', xp: 0, c: '#b0896a', gift: null },
  { n: 'Bronze-Liga', e: '🥉', xp: 400, c: '#cd7f32', gift: { coins: 30 } },
  { n: 'Silber-Liga', e: '🥈', xp: 1500, c: '#9aa3b5', gift: { coins: 50, boost2: 1 } },
  { n: 'Gold-Liga', e: '🥇', xp: 4000, c: '#e6a800', gift: { coins: 75, freezer: 1 } },
  { n: 'Platin-Liga', e: '💠', xp: 8000, c: '#3ec6ff', gift: { coins: 100, boost3: 1 } },
  { n: 'Diamant-Liga', e: '💎', xp: 14000, c: '#5b8cff', gift: { coins: 150, boost3: 1, freezer: 1 } },
  { n: 'Meister-Liga', e: '🏆', xp: 22000, c: '#ff7a1a', gift: { coins: 250, boost3: 2 } },
  { n: 'Legenden-Liga', e: '👑', xp: 35000, c: '#d63bff', gift: { coins: 500, boost3: 3, freezer: 3 } }
];
export function league(xp = G.xp) {
  let i = 0; while (i + 1 < LEAGUES.length && xp >= LEAGUES[i + 1].xp) i++;
  const L = LEAGUES[i], N = LEAGUES[i + 1];
  return { i, ...L, next: N || null, pct: N ? Math.round((xp - L.xp) / (N.xp - L.xp) * 100) : 100, toNext: N ? N.xp - xp : 0 };
}
export const giftText = g => !g ? '' : [g.coins && g.coins + ' 💰', g.boost2 && g.boost2 + '× XP-Booster', g.boost3 && g.boost3 + '× Mega-Booster', g.freezer && g.freezer + '× 🧊 Freezer'].filter(Boolean).join(', ');
export function giveGift(g) {
  if (!g) return;
  G.coins += g.coins || 0; G.inv.boost2 += g.boost2 || 0; G.inv.boost3 += g.boost3 || 0;
  if (g.freezer) G.freezers = Math.min(FREEZE_MAX, G.freezers + g.freezer);
}
export function leagueUp(lg) {
  giveGift(lg.gift); save();
  banner(lg.e, 'Aufstieg!', lg.n + (lg.gift ? ' · Geschenk: ' + giftText(lg.gift) : ''));
  fireworks(7); setTimeout(rocket, 900);
}

/* ================= Abzeichen ================= */
/* lg = ab welcher Liga das Abzeichen freigeschaltet ist */
const kinds = () => Object.keys(G.played || {}).length;
export const ALL_GAMES = ['train', 'test', 'blitz', 'match', 'scramble', 'listen', 'cards', 'balloon', 'tf', 'rocket', 'memory'];
export const BADGES = [
  { id: 'first', lg: 0, e: '🎉', name: 'Los geht\'s', desc: 'Erstes Training', t: () => G.sessions >= 1 },
  { id: 's3', lg: 0, e: '🔥', name: 'Dranbleiber', desc: '3 Tage in Folge', t: () => G.best >= 3 },
  { id: 'm25', lg: 0, e: '🌱', name: 'Sprössling', desc: '25 Wörter gemeistert', t: () => mastered(WORDS) >= 25 },
  { id: 'combo5', lg: 0, e: '✨', name: 'Funkenflug', desc: '5 richtig in Folge', t: () => G.maxCombo >= 5 },
  { id: 'ok50', lg: 0, e: '✅', name: 'Fleißig', desc: '50 richtige Antworten', t: () => G.totalOk >= 50 },
  { id: 'explore3', lg: 0, e: '🧭', name: 'Entdecker', desc: '3 verschiedene Spiele', t: () => kinds() >= 3 },
  { id: 's7', lg: 1, e: '🌋', name: 'Wochen-Held', desc: '7 Tage in Folge', t: () => G.best >= 7 },
  { id: 'm100', lg: 1, e: '🌳', name: 'Wort-Baum', desc: '100 Wörter gemeistert', t: () => mastered(WORDS) >= 100 },
  { id: 'perfect', lg: 1, e: '💎', name: 'Fehlerlos', desc: 'Training ohne Fehler', t: () => G.perfect >= 1 },
  { id: 'blitz15', lg: 1, e: '⚡', name: 'Blitzmerker', desc: '15 Punkte im Blitz', t: () => G.blitzBest >= 15 },
  { id: 'balloon8', lg: 1, e: '🎈', name: 'Ballon-Profi', desc: '8 Ballons in einer Runde', t: () => G.balloonBest >= 8 },
  { id: 'ch1', lg: 1, e: '🎯', name: 'Herausforderer', desc: 'Erste Challenge geschafft', t: () => G.chDone >= 1 },
  { id: 'combo10', lg: 2, e: '🚀', name: 'Combo-Rakete', desc: '10 richtig in Folge', t: () => G.maxCombo >= 10 },
  { id: 'note1', lg: 2, e: '🏆', name: 'Einser-Kandidat', desc: 'Note 1 im Probetest', t: () => G.testBest === 1 },
  { id: 'tf25', lg: 2, e: '⚖️', name: 'Durchblicker', desc: '25 Punkte bei Richtig/Falsch', t: () => G.tfBest >= 25 },
  { id: 'rocket5', lg: 2, e: '🛸', name: 'Raketen-Pilot', desc: '5 Raketen gestartet', t: () => G.rocketWins >= 5 },
  { id: 'freeze1', lg: 2, e: '🧊', name: 'Eiskalt gerettet', desc: 'Streak mit Freezer gerettet', t: () => G.freezesUsed >= 1 },
  { id: 'lv5', lg: 2, e: '⭐', name: 'Level 5', desc: 'Level 5 erreicht', t: () => level().n >= 5 },
  { id: 's14', lg: 3, e: '☄️', name: 'Feuerschweif', desc: '14 Tage in Folge', t: () => G.best >= 14 },
  { id: 'm300', lg: 3, e: '🏰', name: 'Wort-Burg', desc: '300 Wörter gemeistert', t: () => mastered(WORDS) >= 300 },
  { id: 'ok500', lg: 3, e: '🎖️', name: 'Antwort-Maschine', desc: '500 richtige Antworten', t: () => G.totalOk >= 500 },
  { id: 'ch10', lg: 3, e: '🏅', name: 'Challenge-Jäger', desc: '10 Challenges geschafft', t: () => G.chDone >= 10 },
  { id: 'allgames', lg: 3, e: '🎮', name: 'Allrounder', desc: 'Jedes Spiel gespielt', t: () => ALL_GAMES.every(k => (G.played || {})[k]) },
  { id: 'memory12', lg: 3, e: '🧠', name: 'Gedächtnis-Ass', desc: 'Memory in max. 9 Zügen', t: () => G.memoryBest !== null && G.memoryBest <= 9 },
  { id: 's30', lg: 4, e: '👑', name: 'Monats-König', desc: '30 Tage in Folge', t: () => G.best >= 30 },
  { id: 'combo25', lg: 4, e: '🌠', name: 'Sternschnuppe', desc: '25 richtig in Folge', t: () => G.maxCombo >= 25 },
  { id: 'perfect5', lg: 4, e: '💍', name: 'Perfektionist', desc: '5 Trainings ohne Fehler', t: () => G.perfect >= 5 },
  { id: 'boost5', lg: 4, e: '🧪', name: 'Turbo-Fan', desc: '5 Booster benutzt', t: () => G.boostsUsed >= 5 },
  { id: 'note1x5', lg: 4, e: '📜', name: 'Einser-Serie', desc: '5× Note 1 im Probetest', t: () => G.notes1 >= 5 },
  { id: 'blitz25', lg: 4, e: '🌩️', name: 'Gewitter', desc: '25 Punkte im Blitz', t: () => G.blitzBest >= 25 },
  { id: 'm600', lg: 5, e: '🗻', name: 'Wort-Gebirge', desc: '600 Wörter gemeistert', t: () => mastered(WORDS) >= 600 },
  { id: 's60', lg: 5, e: '🐉', name: 'Drachen-Ausdauer', desc: '60 Tage in Folge', t: () => G.best >= 60 },
  { id: 'ok2000', lg: 5, e: '💯', name: 'Tausendsassa', desc: '2000 richtige Antworten', t: () => G.totalOk >= 2000 },
  { id: 'ch50', lg: 5, e: '🥋', name: 'Challenge-Meister', desc: '50 Challenges geschafft', t: () => G.chDone >= 50 },
  { id: 's100', lg: 6, e: '🦄', name: 'Einhorn', desc: '100 Tage in Folge', t: () => G.best >= 100 },
  { id: 'm1000', lg: 6, e: '🌌', name: 'Wort-Galaxie', desc: '1000 Wörter gemeistert', t: () => mastered(WORDS) >= 1000 },
  { id: 'rocket50', lg: 6, e: '🪐', name: 'Weltraum-Flotte', desc: '50 Raketen gestartet', t: () => G.rocketWins >= 50 },
  { id: 'legend', lg: 7, e: '🧙', name: 'Vokabel-Zauberer', desc: 'Legenden-Liga erreicht', t: () => true },
  { id: 'all', lg: 7, e: '🌟', name: 'Alles gemeistert', desc: 'Jedes Wort gemeistert', t: () => WORDS.length > 0 && mastered(WORDS) === WORDS.length }
];
export const BADGE_COINS = 15;
export function checkBadges() {
  const neu = [], li = league().i;
  for (const b of BADGES) if (!G.badges[b.id] && li >= b.lg && b.t()) { G.badges[b.id] = today(); G.coins += BADGE_COINS; neu.push(b); }
  return neu;
}

/* ================= Tageszähler ================= */
export function D() {
  const t = today();
  if (!G.daily || G.daily.d !== t) G.daily = { d: t, ok: 0, xp: 0, combo: 0, kinds: {}, blitz: 0, perfect: 0, testgood: 0, balloon: 0, rocket: 0, memory: 0, tf: 0, rounds: 0, done: {} };
  return G.daily;
}

/* ================= Challenges ================= */
export const CHALLENGES = [
  { id: 'ok20', txt: 'Beantworte 20 Wörter richtig', v: () => D().ok, n: 20, r: { coins: 15 } },
  { id: 'ok40', txt: 'Beantworte 40 Wörter richtig', v: () => D().ok, n: 40, r: { coins: 25 } },
  { id: 'xp100', txt: 'Verdiene heute 100 XP', v: () => D().xp, n: 100, r: { coins: 15 } },
  { id: 'xp250', txt: 'Verdiene heute 200 XP', v: () => D().xp, n: 200, r: { coins: 25 } },
  { id: 'combo8', txt: 'Schaffe eine 8er-Combo', v: () => D().combo, n: 8, r: { coins: 20 } },
  { id: 'kinds2', txt: 'Spiele 2 verschiedene Spiele', v: () => Object.keys(D().kinds).length, n: 2, r: { coins: 15 } },
  { id: 'kinds4', txt: 'Spiele 4 verschiedene Spiele', v: () => Object.keys(D().kinds).length, n: 4, r: { coins: 25 } },
  { id: 'blitz10', txt: 'Hol 10 Punkte in der Blitz-Runde', v: () => D().blitz, n: 10, r: { coins: 20 } },
  { id: 'perfect', txt: 'Ein Training ganz ohne Fehler', v: () => D().perfect, n: 1, r: { coins: 25 } },
  { id: 'test2', txt: 'Probetest mit Note 2 oder besser', v: () => D().testgood, n: 1, r: { coins: 25 } },
  { id: 'balloon', txt: 'Lass 8 richtige Ballons platzen', v: () => D().balloon, n: 8, r: { coins: 15 } },
  { id: 'rocket', txt: 'Starte 2 Raketen', v: () => D().rocket, n: 2, r: { coins: 15 } },
  { id: 'memory', txt: 'Löse ein Memory', v: () => D().memory, n: 1, r: { coins: 15 } },
  { id: 'tf', txt: 'Hol 20 Punkte bei Richtig oder Falsch', v: () => D().tf, n: 20, r: { coins: 20 } },
  { id: 'rounds4', txt: 'Spiele 4 Runden', v: () => D().rounds, n: 4, r: { coins: 20 } }
];
const hash = s => { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
export function todayChallenges() {
  let h = hash(today()); const pool = [...CHALLENGES], out = [];
  while (out.length < 3) { h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; const c = pool.splice(h % pool.length, 1)[0]; if (!out.some(o => o.v === c.v)) out.push(c); }
  return out;
}
/* Wochen-Challenge (Mo–So) aus dem Tagesverlauf berechnet */
export function weekInfo() {
  const now = new Date(), wd = (now.getDay() + 6) % 7, mon = new Date(now.getFullYear(), now.getMonth(), now.getDate() - wd);
  const days = Array.from({ length: 7 }, (_, i) => fmtDay(new Date(mon.getTime() + i * DAY + 3600000 * 12)));
  return { id: days[0], days };
}
export function weekChallenge() {
  const w = weekInfo(), odd = hash(w.id) % 2;
  if (odd) return { id: 'w-goal-' + w.id, txt: 'Schaffe an 5 Tagen dieser Woche das Tagesziel', v: () => w.days.filter(d => (G.days[d] || 0) >= GOAL).length, n: 5, r: { coins: 75, freezer: 1 } };
  return { id: 'w-xp-' + w.id, txt: 'Verdiene diese Woche 800 XP', v: () => w.days.reduce((s, d) => s + (G.days[d] || 0), 0), n: 800, r: { coins: 75, boost2: 1 } };
}
/* Prüft alle Challenges, vergibt Belohnungen, liefert die neu geschafften */
export function checkChallenges() {
  const got = [], d = D();
  for (const c of todayChallenges()) if (!d.done[c.id] && c.v() >= c.n) { d.done[c.id] = 1; G.chDone++; giveGift(c.r); got.push(c); }
  const wc = weekChallenge();
  if (!G.weekDone[wc.id] && wc.v() >= wc.n) { G.weekDone[wc.id] = 1; G.chDone++; giveGift(wc.r); got.push(wc); }
  if (got.length) save();
  return got;
}

/* ================= Shop & Booster ================= */
export const SHOP = [
  { id: 'freezer', e: '🧊', name: 'Streak-Freezer', desc: 'Rettet deinen Streak, wenn du einen Tag nicht lernst', cost: 100, lock: () => G.xp < FREEZE_EVERY ? 'ab ' + FREEZE_EVERY + ' XP' : G.freezers >= FREEZE_MAX ? 'Lager voll (' + FREEZE_MAX + ')' : '' },
  { id: 'boost2', e: '⚡', name: 'XP-Booster ×2', desc: '15 Minuten doppelte XP', cost: 60, lock: () => '' },
  { id: 'boost3', e: '🔥', name: 'Mega-Booster ×3', desc: '10 Minuten dreifache XP', cost: 150, lock: () => league().i < 3 ? 'ab Gold-Liga' : '' }
];
export function buy(id) {
  const it = SHOP.find(s => s.id === id); if (!it || it.lock() || G.coins < it.cost) return false;
  G.coins -= it.cost;
  if (id === 'freezer') G.freezers++; else G.inv[id]++;
  save(); return true;
}
export const BOOSTS = { boost2: { mul: 2, min: 15, e: '⚡', name: 'XP-Booster ×2' }, boost3: { mul: 3, min: 10, e: '🔥', name: 'Mega-Booster ×3' } };
export function activateBoost(id) {
  const b = BOOSTS[id]; if (!b || !G.inv[id]) return false;
  if (G.boostUntil > Date.now() && G.boostMul > b.mul) { toast('Ein stärkerer Booster läuft noch'); return false; }
  G.inv[id]--; G.boostsUsed++;
  const from = G.boostUntil > Date.now() && G.boostMul === b.mul ? G.boostUntil : Date.now();
  G.boostUntil = from + b.min * 60000; G.boostMul = b.mul; save();
  emojiRain(b.e, 30); toast(b.e + ' ' + b.name + ' aktiv!');
  return true;
}
export const boostLeft = () => Math.max(0, Math.ceil((G.boostUntil - Date.now()) / 60000));

/* ================= Streak-Freezer ================= */
/* Beim Start: verpasste Tage mit Freezern überbrücken (nur wenn genug Freezer für alle Lücken da sind). */
export function applyFreeze() {
  if (!G.lastDay || !G.streak) return 0;
  const ys = fmtDay(new Date(Date.now() - DAY));
  if (G.lastDay >= ys) return 0;
  const miss = []; let d = new Date(G.lastDay + 'T12:00').getTime() + DAY;
  while (fmtDay(new Date(d)) <= ys && miss.length <= FREEZE_MAX) { miss.push(fmtDay(new Date(d))); d += DAY; }
  if (!miss.length || miss.length > G.freezers) return 0;
  G.freezers -= miss.length; G.freezesUsed += miss.length; miss.forEach(m => G.frozen[m] = 1); G.lastDay = ys; save();
  return miss.length;
}
export { currentStreak };
