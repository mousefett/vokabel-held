/* Ton, Sprachausgabe, Toast-Meldungen, Konfetti, Fortschrittsring. */
import { $, rand } from './util.js';
import { S } from './store.js';

/* ================= Ton & Sprache ================= */
export let AC = null;
export function sfx(kind) {
  if (!S.sound) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    const notes = { ok: [660, 880], near: [520, 620], bad: [220, 170], win: [523, 659, 784, 1046] }[kind];
    notes.forEach((f, i) => {
      const o = AC.createOscillator(), g = AC.createGain(); o.type = kind === 'bad' ? 'sawtooth' : 'triangle'; o.frequency.value = f;
      const t = AC.currentTime + i * 0.09; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.18, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
      o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + 0.2);
    });
  } catch (e) {}
}
export let VOICES = [];
export function loadVoices() { try { VOICES = speechSynthesis.getVoices(); } catch (e) {} }
if ('speechSynthesis' in window) { loadVoices(); speechSynthesis.onvoiceschanged = loadVoices; }
export const canSpeak = () => 'speechSynthesis' in window && (VOICES.length === 0 || VOICES.some(v => v.lang.toLowerCase().startsWith(S.lang)));
export function speak(text, rate = 0.9) {
  if (!('speechSynthesis' in window)) return;
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text); const L = S.lang === 'fr' ? 'fr-FR' : 'en-GB'; u.lang = L; u.rate = rate;
    const v = VOICES.find(v => v.lang.replace('_', '-') === L) || VOICES.find(v => v.lang.toLowerCase().startsWith(S.lang)); if (v) u.voice = v;
    speechSynthesis.speak(u);
  } catch (e) {}
}

/* ================= UI-Helfer ================= */
export let toastT;
export function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2200); }
/* ================= Animationen (gemeinsame Partikel-Schleife auf #confetti) ================= */
const COLS = ['#5b3df5', '#ffc61a', '#ff7ab6', '#1fbf6a', '#3ec6ff', '#ff7a1a'];
const FX = []; let running = false, CV, CX;
/* Animations-Stufe aus den Einstellungen: full = alles, less = nur kurzes Konfetti, off = keine */
export const animLevel = () => S.anim || 'full';
let lastLess = 0;
function calm() { if (animLevel() === 'off') return true; if (animLevel() === 'less') { if (Date.now() - lastLess > 1500) { lastLess = Date.now(); smallConfetti(); } return true; } return false; }
function smallConfetti() { canvas(); add(...Array.from({ length: 40 }, () => piece(CV.width / 2 + (Math.random() - .5) * 60, CV.height * .35, (Math.random() - .5) * 8, -Math.random() * 9 - 2))); }
function canvas() { CV = CV || $('#confetti'); CX = CX || CV.getContext('2d'); if (CV.width !== innerWidth || CV.height !== innerHeight) { CV.width = innerWidth; CV.height = innerHeight; } return CX; }
function add(...items) { canvas(); FX.push(...items); if (!running) { running = true; requestAnimationFrame(loop); } }
function loop() {
  const x = canvas(); x.clearRect(0, 0, CV.width, CV.height);
  for (let i = FX.length - 1; i >= 0; i--) if (!FX[i].step(x)) FX.splice(i, 1);
  if (FX.length) requestAnimationFrame(loop); else { running = false; x.clearRect(0, 0, CV.width, CV.height); }
}
const piece = (px, py, vx, vy, opt = {}) => ({ px, py, vx, vy, life: opt.life || 110, age: 0, c: opt.c || rand(COLS), s: opt.s || 5 + Math.random() * 6, r: Math.random() * 6, g: opt.g ?? .35, kind: opt.kind || 'rect', drag: opt.drag || 1, txt: opt.txt,
  step(x) {
    this.vy += this.g; this.vx *= this.drag; this.vy *= this.drag; this.px += this.vx; this.py += this.vy; this.r += .2; this.age++;
    const a = Math.max(0, 1 - this.age / this.life); x.save(); x.globalAlpha = this.kind === 'rect' ? 1 : a; x.translate(this.px, this.py);
    if (this.kind === 'rect') { x.rotate(this.r); x.fillStyle = this.c; x.fillRect(-this.s / 2, -this.s / 2, this.s, this.s * .6); }
    else if (this.kind === 'spark') { x.fillStyle = this.c; x.shadowColor = this.c; x.shadowBlur = 8; x.beginPath(); x.arc(0, 0, this.s * a + .5, 0, 7); x.fill(); }
    else { x.font = this.s + 'px serif'; x.textAlign = 'center'; x.fillText(this.txt, 0, 0); }
    x.restore(); return this.age < this.life && this.py < CV.height + 60;
  } });
export function confetti() {
  if (animLevel() === 'off') return; if (animLevel() === 'less') return smallConfetti();
  canvas();
  add(...Array.from({ length: 140 }, () => piece(CV.width / 2 + (Math.random() - .5) * 80, CV.height * .35, (Math.random() - .5) * 12, -Math.random() * 13 - 3)));
}
/* Feuerwerk: Raketen steigen auf und explodieren in bunte Funken */
export function fireworks(n = 5) {
  if (calm()) return;
  canvas();
  for (let k = 0; k < n; k++) setTimeout(() => {
    const tx = CV.width * (.15 + Math.random() * .7), ty = CV.height * (.12 + Math.random() * .3), c = rand(COLS), c2 = rand(COLS);
    const sh = { px: tx + (Math.random() - .5) * 60, py: CV.height + 10, age: 0,
      step(x) {
        this.age++; const vy = -(this.py - ty) / 14 - 2; this.py += vy; this.px += (tx - this.px) / 20;
        add(piece(this.px, this.py, (Math.random() - .5), 1, { kind: 'spark', s: 2.5, life: 22, g: .05, c: '#ffd58a' }));
        if (this.py <= ty + 4 || this.age > 90) {
          const m = 70 + Math.floor(Math.random() * 40);
          add(...Array.from({ length: m }, (_, i) => { const ang = i / m * Math.PI * 2, sp = 3 + Math.random() * 4; return piece(this.px, this.py, Math.cos(ang) * sp, Math.sin(ang) * sp, { kind: 'spark', s: 3, life: 60 + Math.random() * 30, g: .06, drag: .97, c: Math.random() < .7 ? c : c2 }); }));
          sfxBoom(); return false;
        }
        x.fillStyle = '#fff'; x.beginPath(); x.arc(this.px, this.py, 3, 0, 7); x.fill(); return true;
      } };
    add(sh);
  }, k * 380 + Math.random() * 200);
}
/* Rakete fliegt quer über den Bildschirm und zieht einen Feuerschweif */
export function rocket() {
  if (calm()) return;
  canvas(); const fromLeft = Math.random() < .5, W = CV.width, H = CV.height;
  const r = { t: 0, step(x) {
    this.t += 1 / 90; if (this.t > 1) return false;
    const t = this.t, px = fromLeft ? -40 + (W + 80) * t : W + 40 - (W + 80) * t, py = H * (.85 - .75 * t) - Math.sin(t * Math.PI) * H * .12;
    for (let i = 0; i < 3; i++) add(piece(px + (fromLeft ? -18 : 18), py + 14, (fromLeft ? -1 : 1) * Math.random() * 2, Math.random() * 2, { kind: 'spark', s: 4, life: 30, g: .02, c: rand(['#ff7a1a', '#ffc61a', '#ff4d4d']) }));
    x.save(); x.translate(px, py); x.rotate(fromLeft ? Math.PI / 12 : -Math.PI / 2 - Math.PI / 12); x.font = '54px serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('🚀', 0, 0); x.restore();
    return true;
  } };
  add(r);
}
/* Emoji-Regen (z. B. Sterne, Münzen) */
export function emojiRain(e = '⭐', n = 40) {
  if (calm()) return;
  canvas();
  for (let i = 0; i < n; i++) setTimeout(() => add(piece(Math.random() * CV.width, -30, (Math.random() - .5) * 2, 2 + Math.random() * 3, { kind: 'emoji', txt: e, s: 22 + Math.random() * 18, g: .05, life: 220 })), i * 40);
}
/* Großes Einblend-Banner (Level-Aufstieg, Liga-Aufstieg) */
export function banner(e, title, sub = '') {
  if (animLevel() === 'off') { toast(e + ' ' + title + (sub ? ' – ' + sub : '')); return; }
  let b = $('#banner'); if (!b) { b = document.createElement('div'); b.id = 'banner'; document.body.appendChild(b); }
  b.innerHTML = `<div class="bn-e">${e}</div><div class="bn-t">${title}</div><div class="bn-s">${sub}</div>`;
  b.classList.remove('show'); void b.offsetWidth; b.classList.add('show'); sfx('win');
  clearTimeout(b._t); b._t = setTimeout(() => b.classList.remove('show'), 3200); b.onclick = () => b.classList.remove('show');
}
/* Zufällige Feier je nach Stärke: 1 = klein, 2 = groß, 3 = episch */
export function celebrate(lvl = 1) {
  if (animLevel() !== 'full') return confetti();
  if (lvl >= 3) { fireworks(6); setTimeout(rocket, 500); setTimeout(() => emojiRain('⭐', 30), 900); }
  else if (lvl === 2) rand([() => { fireworks(4); }, () => { rocket(); confetti(); }, () => { confetti(); emojiRain('🌟', 25); }])();
  else rand([confetti, rocket, () => emojiRain(rand(['⭐', '🎈', '💫', '🍀']), 25)])();
}
function sfxBoom() {
  if (!S.sound) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    const len = AC.sampleRate * .4, buf = AC.createBuffer(1, len, AC.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    const src = AC.createBufferSource(), g = AC.createGain(); src.buffer = buf; g.gain.value = .12; src.connect(g); g.connect(AC.destination); src.start();
  } catch (e) {}
}
export function ringSvg(val, max) {
  const r = 30, c = 2 * Math.PI * r, p = Math.min(1, val / max);
  return `<svg class="ring" viewBox="0 0 70 70"><circle cx="35" cy="35" r="${r}" fill="none" stroke="#ece8ff" stroke-width="8"/><circle cx="35" cy="35" r="${r}" fill="none" stroke="${p >= 1 ? '#1fbf6a' : '#5b3df5'}" stroke-width="8" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - p)}" transform="rotate(-90 35 35)"/><text x="35" y="40" text-anchor="middle" font-size="15" font-weight="800" fill="#1d1838">${p >= 1 ? '✓' : Math.round(p * 100) + '%'}</text></svg>`;
}
