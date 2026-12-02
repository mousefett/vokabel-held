/* Navigation zwischen Hauptansichten; Views melden sich per register() an. */
import { $, $$ } from './util.js';

export const VIEWS = {};
export let VIEW = 'home';
export function register(name, fn) { VIEWS[name] = fn; }
export function go(v) { VIEW = v; $$('#nav button').forEach(b => b.classList.toggle('on', b.dataset.nav === v)); $('#nav').style.display = ''; window.scrollTo(0, 0); VIEWS[v](); }
