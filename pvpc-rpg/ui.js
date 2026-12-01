// ui.js — RPG windows in the project's colours: window, dialog box (subtitle), top message, menu + hand cursor, bars
import { C, sprFromRows } from './px.js';
import { text, textW, wrap } from './font.js';

// Safe zones at 180×320 (templates/reel.css ÷ 6): header 38–58, stage 64–200, text strip 204–264 (x < 158)
export const SAFE = { headY: 38, textY: 204, textB: 264, textX0: 6, textX1: 158 };

export function win(fb, x, y, w, h) {
  fb.rect(x + 2, y, w - 4, h, C.ink); fb.rect(x, y + 2, w, h - 4, C.ink); fb.rect(x + 1, y + 1, w - 2, h - 2, C.ink);
  fb.rect(x + 2, y + 1, w - 4, h - 2, C.crema); fb.rect(x + 1, y + 2, w - 2, h - 4, C.crema);
  fb.rect(x + 2, y + 2, w - 4, h - 4, C.lila);
  fb.gradV(x + 3, y + 3, w - 6, h - 6, [C.alto, C.panel, C.panel, C.fondo]);
  fb.hline(x + 3, x + w - 4, y + 3, C.linea);
}

// Typed text in a box. Returns the wrapped lines. cps = characters per second.
export function typed(fb, s, x, y, maxW, t, cps = 38, col = C.crema, lh = 11) {
  const lines = wrap(s, maxW), n = Math.max(0, Math.floor(t * cps));
  let used = 0;
  lines.forEach((ln, i) => { const vis = [...ln].slice(0, Math.max(0, n - used)).join(''); used += [...ln].length + 1; text(fb, vis, x, y + i * lh, colorize(ln, col), C.ink); });
  return { lines, done: n >= [...s].length };
}
const colorize = (ln, col) => col;

export const DLG = { x: SAFE.textX0, y: SAFE.textY, w: SAFE.textX1 - SAFE.textX0, h: SAFE.textB - SAFE.textY };
// Dialog box = subtitle. o: { text, t, cps, accent }
export function dialog(fb, o) {
  const { x, y, w, h } = DLG;
  win(fb, x, y, w, h);
  const r = typed(fb, o.text, x + 9, y + 10, w - 18, o.t, o.cps || 38, o.col || C.crema, 12);
  if (r.done && Math.floor(o.t * 3) % 2 === 0) text(fb, '▼', x + w - 13, y + h - 11, C.crema);
  return r;
}
export const dialogBox = () => [DLG.x, DLG.y, DLG.x + DLG.w, DLG.y + DLG.h];

// Top message window (battle / system), in the header zone
export function topMsg(fb, s, t, col = C.crema) {
  const w = Math.min(168, Math.max(110, textW(s) + 20)), x = Math.round((180 - w) / 2), y = SAFE.headY - 2;
  win(fb, x, y, w, 19);
  const n = Math.floor(t * 45); text(fb, [...s].slice(0, n).join(''), x + Math.round((w - textW(s)) / 2), y + 6, col, C.ink);
  return [x, y, x + w, y + 19];
}

const HAND = sprFromRows([
  '.kk......',
  'kwwk.....',
  'kwwwkkkk.',
  'kwwwwwwwk',
  'kwwwwkkk.',
  'kwwwwk...',
  '.kkkk....',
], { k: C.ink, w: C.crema });
export function hand(fb, x, y, t, bob = true) { fb.blit(HAND, x + (bob && Math.floor(t * 4) % 2 ? 1 : 0), y); }

// Bar: f 0..1
export function bar(fb, x, y, w, f, c1, c2) {
  fb.rect(x - 1, y - 1, w + 2, 6, C.ink); fb.rect(x, y, w, 4, C.fondo);
  const fw = Math.round(w * Math.max(0, Math.min(1, f))); fb.rect(x, y, fw, 2, c1); fb.rect(x, y + 2, fw, 2, c2);
}

// Battle menu: options in a column, cursor index (fractional while moving)
export function menu(fb, x, y, opts, cursor, t, o = {}) {
  const w = o.w || 70, h = 10 + opts.length * 12;
  win(fb, x, y, w, h);
  opts.forEach((s, i) => text(fb, s, x + 18, y + 7 + i * 12, (o.sel === i) ? C.ambar : C.crema, C.ink));
  hand(fb, x + 5, Math.round(y + 7 + cursor * 12), t, o.bob ?? true);
  return [x, y, x + w, y + h];
}
