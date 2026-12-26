// Gemeinsamer Zustand aller Teile und ein paar kleine Helfer.
import { zahl } from './regeln.js';

export const $ = i => document.getElementById(i);
export const arg = new URLSearchParams(location.search), PRUEF = arg.has('pruefen');
export const A = {
  S: null, W: 0, H: 0, P: 1, feld: { x: 0, y: 0, w: 1, h: 1 }, quer: false,
  modus: 'start', // start, tisch, auf, nacht, morgen, umzug
  werk: 'falten', verlauf: [], zeig: null, N: null, dreck: true, versatz: 0,
  blick: { x: 0, y: 0, s: 100 }, ziel: { x: 0, y: 0, s: 100 },
  ruhe: matchMedia('(prefers-reduced-motion:reduce)').matches
};
export const T = () => A.S.tisch;
export const falzeJetzt = () => T().falze.slice(0, T().tiefe);
export const jetzt = () => Date.now() + A.versatz;
export const esc = t => String(t).replace(/[&<>"]/g, x => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[x]));
export const komma = (n, stellen = 1) => n.toFixed(stellen).replace('.', ',');
export const GROB = matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 0; // Finger oder Maus
export const klemme = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export { zahl };
