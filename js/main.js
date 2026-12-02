/* Einstiegspunkt: lädt alle Module, bindet die Navigation und startet die App. */
import { $$ } from './util.js';
import { loadVocab, S } from './store.js';
import { go } from './nav.js';
import './views/home.js';
import './views/stats.js';
import './views/settings.js';
import './views/rewards.js';
import './games.js';
import { applyFreeze } from './rewards.js';
import { toast, banner } from './fx.js';

$$('#nav button').forEach(b => b.onclick = () => go(b.dataset.nav));
document.body.dataset.anim = S.anim || 'full';
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
loadVocab().then(() => {
  const n = applyFreeze();
  go('home');
  if (n) setTimeout(() => banner('🧊', 'Streak gerettet!', n + (n === 1 ? ' Streak-Freezer hat' : ' Streak-Freezer haben') + ' deinen Streak eingefroren.'), 600);
});
