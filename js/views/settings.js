/* Einstellungen, Lernstoff-Auswahl, Import von Vokabeldateien. */
import { VERSION, $, $$, LS, esc, today } from '../util.js';
import { LANG_NAME, weekLabel, parseMd } from '../parser.js';
import { S, G, IMPORTS, WORDS, SOURCES, save, loadVocab, langWords, weeksAvail, units, pool, resetProgress } from '../store.js';
import { toast, confetti } from '../fx.js';
import { register, go } from '../nav.js';

/* ================= Einstellungen ================= */
export function vSettings() {
  const langs = [...new Set(WORDS.map(w => w.lang))]; const us = units(); const L = langWords();
  $('#view').innerHTML = `<div class="wrap"><h2>⚙️ Einstellungen</h2>
  <div class="card"><h3>Dein Name</h3><input class="inp" id="nm" style="font-size:18px" value="${esc(S.name)}" placeholder="Name"></div>
  ${langs.length > 1 ? `<div class="card"><h3>Sprache</h3><div class="seg">${langs.map(l => `<button data-l="${l}" class="${S.lang === l ? 'on' : ''}">${LANG_NAME[l]}</button>`).join('')}</div></div>` : ''}
  <div class="card"><h3>📚 Was willst du lernen?</h3>
    <div class="seg" id="mode"><button data-m="weeks" class="${S.mode === 'weeks' ? 'on' : ''}">Neueste Wochen</button><button data-m="units" class="${S.mode === 'units' ? 'on' : ''}">Lektionen</button><button data-m="all" class="${S.mode === 'all' ? 'on' : ''}">Alles</button></div>
    <div id="msub" style="margin-top:12px">
    ${S.mode === 'weeks' ? `<div class="mute" style="margin-bottom:8px">Vokabeln aus den letzten Wochen-Dateien (${weeksAvail().length ? weeksAvail().map(weekLabel).join(', ') : 'noch keine vorhanden'})</div><div class="seg" id="wk">${[1, 2, 3].map(n => `<button data-w="${n}" class="${S.weeks === n ? 'on' : ''}">${n === 1 ? 'Nur neueste' : n + ' Wochen'}</button>`).join('')}</div>` : ''}
    ${S.mode === 'units' ? us.map(u => `<label class="chk"><input type="checkbox" data-u="${esc(u)}" ${S.units.includes(u) ? 'checked' : ''}><span class="grow">${esc(u)}</span><span class="mute">${L.filter(w => w.units.includes(u)).length}</span></label>`).join('') : ''}
    </div>
    <div class="mute" style="margin-top:10px">Aktuell: <b>${pool().length}</b> Vokabeln</div></div>
  <div class="card"><h3>Ton</h3>
    <label class="chk"><input type="checkbox" id="snd" ${S.sound ? 'checked' : ''}><span>Soundeffekte</span></label>
    <label class="chk"><input type="checkbox" id="spk" ${S.speak ? 'checked' : ''}><span>Aussprache nach jeder Antwort vorlesen</span></label></div>
  <div class="card"><h3>✨ Animationen</h3><div class="seg" id="anim">${[['full', 'Alle'], ['less', 'Weniger'], ['off', 'Aus']].map(([k, n]) => `<button data-a="${k}" class="${(S.anim || 'full') === k ? 'on' : ''}">${n}</button>`).join('')}</div>
    <div class="mute" style="margin-top:8px">${{ full: 'Feuerwerk, Raketen, Konfetti und Banner.', less: 'Nur kurzes Konfetti, keine Raketen und kein Feuerwerk.', off: 'Keine Effekte – Meldungen erscheinen nur als kurzer Hinweis oben.' }[S.anim || 'full']}</div></div>
  <div class="card"><h3>💾 Fortschritt sichern</h3>
    <div class="mute" style="margin-bottom:10px">Der Spielstand (XP, Level, Abzeichen, Lernstufen) liegt nur in diesem Browser. Lade ab und zu eine Sicherung herunter – damit kannst du ihn wiederherstellen oder auf ein anderes Gerät übertragen.</div>
    <div class="backup"><button class="btn" id="bk">⬇️ Sicherung speichern</button><label class="btn sec">⬆️ Sicherung laden<input type="file" id="rs" accept=".json,application/json" hidden></label></div>
    <div class="mute" style="margin-top:8px">${LS.get('vt_lastbackup', null) ? 'Letzte Sicherung: ' + LS.get('vt_lastbackup').split('-').reverse().join('.') : 'Noch keine Sicherung gespeichert.'}</div></div>
  <div class="card"><h3>📂 Vokabel-Dateien</h3>
    <ul class="list">${SOURCES.map(s => `<li><div class="grow" style="font-size:14px;word-break:break-all">${s.imported ? '📥 ' : '🌐 '}${esc(s.name)}</div><span class="mute">${s.count}</span>${s.imported ? `<button data-del="${esc(s.name)}">🗑</button>` : ''}</li>`).join('') || '<li class="mute">Keine Dateien</li>'}</ul>
    <div class="acts"><label class="btn sec" style="text-align:center">📥 Importieren<input type="file" id="imp" accept=".md,.txt,text/markdown,text/plain" multiple hidden></label><button class="btn sec" id="rl">🔄 Neu laden</button></div>
    <div class="mute" style="margin-top:8px">🌐 = vom Server (Ordner vokabeln/), 📥 = auf diesem Handy importiert.</div></div>
  <div class="card"><h3>Zurücksetzen</h3><button class="btn danger" id="rst">Fortschritt löschen</button></div>
  <div class="mute center">Vokabel-Held v${VERSION}</div></div>`;
  $('#nm').onchange = e => { S.name = e.target.value.trim(); save(); };
  $$('[data-l]').forEach(b => b.onclick = () => { S.lang = b.dataset.l; S.units = []; save(); vSettings(); });
  $$('#mode button').forEach(b => b.onclick = () => { S.mode = b.dataset.m; save(); vSettings(); });
  $$('#wk button').forEach(b => b.onclick = () => { S.weeks = +b.dataset.w; save(); vSettings(); });
  $$('[data-u]').forEach(c => c.onchange = () => { const u = c.dataset.u; S.units = c.checked ? [...new Set([...S.units, u])] : S.units.filter(x => x !== u); save(); vSettings(); });
  $('#snd').onchange = e => { S.sound = e.target.checked; save(); };
  $('#spk').onchange = e => { S.speak = e.target.checked; save(); };
  $$('#anim button').forEach(b => b.onclick = () => { S.anim = b.dataset.a; document.body.dataset.anim = S.anim; save(); vSettings(); if (S.anim !== 'off') confetti(); });
  $('#bk').onclick = exportBackup;
  $('#rs').onchange = async e => { const f = e.target.files[0]; if (f) await importBackup(f); e.target.value = ''; };
  $('#imp').onchange = async e => {
    let n = 0, words = 0;
    for (const f of e.target.files) { const t = await f.text(); const c = parseMd(t, f.name).length; if (c) { IMPORTS[f.name] = t; n++; words += c; } else toast('In ' + f.name + ' keine Vokabel-Tabelle gefunden'); }
    LS.set('vt_imports', IMPORTS); await loadVocab(); if (n) toast(`📥 ${n} Datei(en), ${words} Vokabeln importiert`); vSettings();
  };
  $$('[data-del]').forEach(b => b.onclick = async () => { delete IMPORTS[b.dataset.del]; LS.set('vt_imports', IMPORTS); await loadVocab(); vSettings(); });
  $('#rl').onclick = async () => { await loadVocab(); toast('🔄 ' + WORDS.length + ' Vokabeln geladen'); vSettings(); };
  $('#rst').onclick = e => {
    if (!e.target.dataset.sure) { e.target.dataset.sure = 1; e.target.textContent = 'Wirklich alles löschen? Nochmal tippen'; return; }
    resetProgress(); toast('Fortschritt gelöscht'); go('home');
  };
}
/* ================= Sicherung ================= */
const KEYS = ['vt_settings', 'vt_progress', 'vt_game', 'vt_imports'];
export function exportBackup() {
  save();
  const data = {}; KEYS.forEach(k => data[k] = LS.get(k, null));
  const json = JSON.stringify({ app: 'vokabel-held', version: VERSION, date: new Date().toISOString(), xp: G.xp, data }, null, 1);
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
  a.download = 'vokabel-held-sicherung-' + (S.name ? S.name.replace(/[^\wäöüÄÖÜß-]/g, '') + '-' : '') + today() + '.json';
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  LS.set('vt_lastbackup', today()); toast('💾 Sicherung gespeichert'); vSettings();
}
export async function importBackup(file) {
  let b; try { b = JSON.parse(await file.text()); } catch (e) { toast('Die Datei ist keine gültige Sicherung'); return; }
  if (!b || b.app !== 'vokabel-held' || !b.data || !b.data.vt_game) { toast('Die Datei ist keine Vokabel-Held-Sicherung'); return; }
  const d = b.date ? new Date(b.date).toLocaleDateString('de-DE') : '?';
  if (!confirm(`Sicherung vom ${d} mit ${b.xp ?? b.data.vt_game.xp ?? 0} XP laden?\n\nDer jetzige Stand (${G.xp} XP) wird dabei ersetzt.`)) return;
  KEYS.forEach(k => { if (b.data[k] != null) LS.set(k, b.data[k]); });
  toast('✅ Sicherung geladen'); setTimeout(() => location.reload(), 700);
}
register('settings', vSettings);
