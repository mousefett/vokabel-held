/* Prüft getippte Antworten (Varianten, Tippfehler, Akzente) und liefert Grundformen für Spiele. */
import { langWords } from './store.js';

/* ================= Antwort prüfen ================= */
export const norm = s => s.toLowerCase().replace(/[’`´]/g, "'").replace(/[.,!?¿¡;:"„“”«»…]/g, ' ').replace(/\s+/g, ' ').trim();
export const noAcc = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '');
export const ART_EN = /^(to|a|an|the)\s+/, ART_FR = /^(le|la|les|un|une|des|l')\s*/;
export function alts(f) {
  const a = [];
  let s = f.replace(/\((?:auch:?|=)\s*([^)]*)\)/gi, (m, x) => { a.push(x); return ' '; });
  a.unshift(...s.split(/\s+\/\s+|;/));
  return a.map(x => x.replace(/,\s*pl\.?\s.*$/i, '').trim()).filter(Boolean);
}
export function variants(f, lang) {
  const out = new Set();
  for (const a of alts(f)) for (let v of [a.replace(/[()]/g, ''), a.replace(/\([^)]*\)/g, ' ')]) {
    v = norm(v); if (!v) continue; out.add(v);
    if (lang === 'en') { let v2 = v; while (ART_EN.test(v2)) v2 = v2.replace(ART_EN, ''); out.add(v2); }
  }
  return out;
}
export function lev(a, b) {
  if (Math.abs(a.length - b.length) > 1) return 9;
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}
export function swapped(a, b) { if (a.length !== b.length) return false; const d = []; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) d.push(i); return d.length === 2 && d[1] === d[0] + 1 && a[d[0]] === b[d[1]] && a[d[1]] === b[d[0]]; }
/* Ergebnis: ok | near (Tippfehler/Akzent/Artikel) | bad */
export function checkTyped(input, w) {
  if (!norm(input)) return { res: 'bad' };
  const same = langWords().filter(x => x.de === w.de); if (!same.includes(w)) same.push(w);
  const acc = new Set(); same.forEach(x => variants(x.f, x.lang).forEach(v => acc.add(v)));
  const uv = variants(input, w.lang);
  for (const v of uv) if (acc.has(v)) return { res: 'ok' };
  const strip = s => noAcc(s.replace(ART_FR, '').replace(ART_EN, ''));
  for (const v of uv) for (const a of acc) {
    if (noAcc(v) === noAcc(a)) return { res: 'near', why: 'Achte auf die Akzente!' };
    if (w.lang === 'fr' && strip(v) === strip(a)) return { res: 'near', why: 'Achte auf den Artikel!' };
    if (a.length >= 5 && (lev(v, a) <= 1 || swapped(v, a))) return { res: 'near', why: 'Fast! Kleiner Schreibfehler.' };
  }
  return { res: 'bad' };
}
/* Grundform für Sprachausgabe, Buchstabensalat & Satzbau */
export function base(w) { let a = alts(w.f)[0] || w.f; a = a.replace(/^\(to\)\s*/i, '').replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim(); return a; }
export const scrambleWord = w => { const b = base(w).replace(/^(a|an|the)\s+/i, ''); return /^[A-Za-zÀ-ÿœŒ'-]{3,12}$/.test(b) ? b : null; };
export const orderTokens = w => { const t = base(w).split(' '); return t.length >= 3 && t.length <= 8 && !/\.\.\./.test(base(w)) ? t : null; };
