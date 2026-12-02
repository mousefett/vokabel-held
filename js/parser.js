/* Liest Vokabel-Markdown-Dateien (Tabellen) in Wort-Objekte. */
import { DAY, pad } from './util.js';

/* ================= Parser ================= */
export const FOREIGN = { englisch: 'en', english: 'en', 'französisch': 'fr', franzoesisch: 'fr', 'français': 'fr', francais: 'fr', french: 'fr' };
export const LANG_NAME = { en: 'Englisch', fr: 'Französisch' };
export function isoWeekKey(d) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day);
  const y = t.getUTCFullYear(); const w = Math.ceil(((t - Date.UTC(y, 0, 1)) / DAY + 1) / 7);
  return y + '-W' + pad(w);
}
export function parseWeek(s) {
  let m = s.match(/(\d{4})\s*[-_ ]?\s*KW\s*(\d{1,2})/i) || s.match(/(\d{4})-W(\d{1,2})/i);
  if (m) return m[1] + '-W' + pad(+m[2]);
  m = s.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (m) return isoWeekKey(new Date(+m[1], +m[2] - 1, +m[3]));
  m = s.match(/(\d{1,2})\.(\d{1,2})\.(\d{4})/);
  if (m) return isoWeekKey(new Date(+m[3], +m[2] - 1, +m[1]));
  return null;
}
export const weekLabel = k => k ? 'KW ' + (+k.split('-W')[1]) : '';
export function cells(line) { let s = line.trim(); if (s.startsWith('|')) s = s.slice(1); if (s.endsWith('|')) s = s.slice(0, -1); return s.split('|').map(c => c.trim()); }
export const clean = s => s.replace(/\*\*|__/g, '').replace(/\s+/g, ' ').trim();
export function hash(s) { let h = 2166136261; for (const c of s) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }

export function parseMd(text, filename = '') {
  const out = [];
  let week = parseWeek(filename), lang = /franz|french|_fr\b|-fr\b/i.test(filename) ? 'fr' : null;
  let unit = null, title = null, header = null, inComment = false;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (inComment) { if (line.includes('-->')) inComment = false; continue; }
    if (line.startsWith('<!--')) { if (!line.includes('-->')) inComment = true; continue; }
    if (!line.startsWith('|')) {
      header = null; let m;
      if ((m = line.match(/^woche\s*:\s*(.+)$/i))) { week = parseWeek(m[1]) || week; continue; }
      if ((m = line.match(/^sprache\s*:\s*(.+)$/i))) { lang = /^fr|^franz/i.test(m[1].trim()) ? 'fr' : 'en'; continue; }
      if ((m = line.match(/^(?:thema|lektion)\s*:\s*(.+)$/i))) { unit = clean(m[1]); continue; }
      if ((m = line.match(/^#\s+(.+)/))) { title = clean(m[1]); continue; }
      if ((m = line.match(/^##\s+(.+)/))) { unit = clean(m[1]); continue; }
      continue;
    }
    const c = cells(line);
    if (c.every(x => /^:?-{2,}:?$/.test(x) || x === '')) continue;
    if (!header) {
      const h = c.map(x => clean(x).toLowerCase());
      const fi = h.findIndex(x => FOREIGN[x]);
      if (fi < 0) continue;
      header = { f: fi, lang: FOREIGN[h[fi]], de: h.indexOf('deutsch'), zahl: h.indexOf('zahl'), ipa: h.indexOf('lautschrift'), ex: h.findIndex(x => x.startsWith('beispiel')) };
      continue;
    }
    const get = i => (i >= 0 ? clean(c[i] || '') : '');
    const f = get(header.f); let de = get(header.de); if (!de) de = get(header.zahl);
    if (!f || !de) continue;
    const l = lang || header.lang || 'en';
    out.push({ id: hash(l + '|' + f + '|' + de), f, de, ipa: get(header.ipa), ex: get(header.ex), lang: l, unit: unit || title || filename.replace(/\.md$/i, ''), week, file: filename });
  }
  return out;
}
