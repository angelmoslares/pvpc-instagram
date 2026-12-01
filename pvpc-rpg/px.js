// px.js — indexed pixel engine (technique from the Lemo-Opuscar pixel-rpg engine), vertical 180×320 ×6 = 1080×1920.
// The framebuffer stores palette indices; time of day, flashes and fades are lookup-table swaps.
export const W = 180, H = 320, SCALE = 6;
export const T = 255;

// Master palette: the project's cozy-cyberpunk tokens (templates/carrusel.css) + ramps for sky, skin, hair, denim.
const HEX = [
  '#0f0b1d', '#1b1530', '#2a2145', '#3a2e5e', '#6b5a9e', '#a898cf', '#f3e9d2', '#ffffff',   // 0-7  ink … white
  '#5ee6eb', '#2a9db0', '#ffb454', '#c9742e', '#ff5fa2', '#b8336f', '#fcb672', '#c9824f',   // 8-15 cian, ámbar, magenta, piel
  '#1d141c', '#45313a', '#2b2533', '#4a4258', '#3b4a8c', '#5b70c0', '#232a55', '#120e24',   // 16-23 pelo, camiseta, vaquero, cielo noche
  '#4a2a5e', '#c25a7c', '#6f8fd6', '#b9cdf2', '#f0884a', '#a33a5a', '#ffe27a', '#ffd08a',   // 24-31 cielo alba / día / ocaso, sol, ventanas
  '#e0354f', '#7a1f3d', '#8a7fc0',                                                           // 32-34 golpe, sangre de pico, lila
  '#5ee6eb', '#2a9db0', '#d9fbfc',                                                           // 35-37 cian PROTEGIDO (hora barata)
];
export const C = {
  ink: 0, fondo: 1, panel: 2, alto: 3, linea: 4, suave: 5, crema: 6, white: 7,
  cian: 8, cianD: 9, ambar: 10, ambarD: 11, mag: 12, magD: 13, skin: 14, skinS: 15,
  hair: 16, hairL: 17, shirt: 18, shirtL: 19, jean: 20, jeanL: 21, jeanD: 22, skyN: 23,
  skyA: 24, skyP: 25, skyD: 26, skyL: 27, skyO: 28, skyR: 29, sun: 30, win: 31,
  hot: 32, wine: 33, lila: 34, pc: 35, pcD: 36, pcL: 37,
};
export const NPAL = HEX.length;
export const PROTECT = new Set([35, 36, 37]);
// Never tinted by the time of day: the sky is drawn per hour with its own indices, windows glow at night
const SELF_LIT = new Set([8, 10, 12, 23, 24, 25, 26, 27, 28, 29, 30, 31, 35, 36, 37]);
const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
export const RGB = HEX.map(rgb);
const pack = ([r, g, b]) => (255 << 24) | (b << 16) | (g << 8) | r;
function lutFrom(fn) { const L = new Uint32Array(256); for (let i = 0; i < NPAL; i++) L[i] = pack(fn(i)); return L; }
const tint = (m) => lutFrom(i => SELF_LIT.has(i) ? RGB[i] : RGB[i].map((v, k) => Math.min(255, Math.round(v * m[k]))));

export const LUT = {
  full: lutFrom(i => RGB[i]),
  night: tint([.52, .55, .9]),
  dawn: tint([.8, .66, .86]),
  dusk: tint([1.0, .78, .72]),
};
// Palette steps by hour: the clock of the film
export const lutForHour = h => (h <= 5 || h >= 21) ? LUT.night : (h <= 7 ? LUT.dawn : (h >= 18 ? LUT.dusk : LUT.full));

export function darken(L, f) { const q = Math.round(f * 4) / 4, O = new Uint32Array(256);
  for (let i = 0; i < 256; i++) { const v = L[i]; if (!v) continue; const r = v & 255, g = v >> 8 & 255, b = v >> 16 & 255; O[i] = pack([r * (1 - q) | 0, g * (1 - q) | 0, b * (1 - q) | 0]); } return O; }
export function whiten(L, f) { const q = Math.round(f * 4) / 4, O = new Uint32Array(256);
  for (let i = 0; i < 256; i++) { const v = L[i]; if (!v) continue; const r = v & 255, g = v >> 8 & 255, b = v >> 16 & 255; O[i] = pack([r + (255 - r) * q | 0, g + (255 - g) * q | 0, b + (255 - b) * q | 0]); } return O; }

const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export const bayer = (x, y) => (B4[(y & 3) * 4 + (x & 3)] + .5) / 16;
export function hash(x, y = 0, z = 0) { let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
export const eo = t => 1 - (1 - t) * (1 - t);
export const eio = t => t < .5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t);
export const mod = (n, m) => ((n % m) + m) % m;

export class FB {
  constructor(w = W, h = H) { this.w = w; this.h = h; this.d = new Uint8Array(w * h); this.clip = [0, 0, w, h]; }
  clear(c = 0) { this.d.fill(c); }
  px(x, y, c) { x |= 0; y |= 0; const [cx, cy, cw, ch] = this.clip; if (x < cx || y < cy || x >= cw || y >= ch || c === T) return; this.d[y * this.w + x] = c; }
  get(x, y) { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= this.w || y >= this.h) return T; return this.d[y * this.w + x]; }
  rect(x, y, w, h, c) { x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.px(x + i, y + j, c); }
  hline(x0, x1, y, c) { for (let x = Math.round(x0); x <= Math.round(x1); x++) this.px(x, y, c); }
  vline(x, y0, y1, c) { for (let y = Math.round(y0); y <= Math.round(y1); y++) this.px(x, y, c); }
  line(x0, y0, x1, y1, c) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy;
    for (;;) { this.px(x0, y0, c); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
  }
  disc(cx, cy, r, c) { for (let y = Math.floor(-r); y <= r; y++) for (let x = Math.floor(-r); x <= r; x++) if (x * x + y * y <= r * r + r * .8) this.px(cx + x, cy + y, c); }
  gradV(x0, y0, w, h, cols) {
    const n = cols.length - 1;
    for (let y = 0; y < h; y++) {
      const v = y / Math.max(1, h - 1) * n, b = Math.min(n - 1, Math.floor(v)), f = v - b;
      for (let x = 0; x < w; x++) this.px(x0 + x, y0 + y, cols[bayer(x0 + x, y0 + y) < f ? b + 1 : b]);
    }
  }
  blitS(src, dx, dy, flip = false, k = 1) {   // nearest-neighbour scaled blit (whole pixels)
    dx = Math.round(dx); dy = Math.round(dy);
    for (let y = 0; y < src.h; y++) for (let x = 0; x < src.w; x++) {
      const c = src.d[y * src.w + (flip ? src.w - 1 - x : x)]; if (c === T) continue;
      this.rect(dx + x * k, dy + y * k, k, k, c);
    }
  }
  blit(src, dx, dy, flip = false, map = null) {
    dx = Math.round(dx); dy = Math.round(dy);
    for (let y = 0; y < src.h; y++) for (let x = 0; x < src.w; x++) {
      let c = src.d[y * src.w + (flip ? src.w - 1 - x : x)]; if (c === T) continue;
      if (map) { c = map[c]; if (c === undefined || c === T) continue; }
      this.px(dx + x, dy + y, c);
    }
  }
}
export function sprFromRows(rows, map) {
  const h = rows.length, w = Math.max(...rows.map(r => r.length)), d = new Uint8Array(w * h).fill(T);
  rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) { const ch = r[x]; if (ch === '.' || ch === ' ') continue; const c = map[ch]; if (c === undefined) throw new Error('sprite char ' + ch); d[y * w + x] = c; } });
  return { w, h, d };
}

export function makeOut(canvas) {
  const lo = document.createElement('canvas'); lo.width = W; lo.height = H;
  const g = lo.getContext('2d'); const img = g.createImageData(W, H); const u32 = new Uint32Array(img.data.buffer);
  const o = canvas.getContext('2d'); o.imageSmoothingEnabled = false;
  window.__lo = lo;   // the 180×320 frame, read directly by src/render_rpg.py
  return {
    u32,
    present(fb, lut, lutB = null, pick = null) {
      const d = fb.d;
      if (!lutB) for (let i = 0; i < d.length; i++) u32[i] = lut[d[i]];
      else for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) u32[i] = (pick(x, y) ? lutB : lut)[d[i]];
    },
    show() { g.putImageData(img, 0, 0); o.drawImage(lo, 0, 0, W * SCALE, H * SCALE); },
  };
}
export function mosaic(u32, n) {
  n = Math.round(n); if (n <= 1) return; const src = u32.slice();
  const ox = (W / 2) % n, oy = (H / 2) % n;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const bx = Math.max(0, Math.floor((x - ox) / n) * n + ox), by = Math.max(0, Math.floor((y - oy) / n) * n + oy);
    u32[y * W + x] = src[Math.min(H - 1, by) * W + Math.min(W - 1, bx)];
  }
}
// Encounter swirl: polar twist around the centre, growing with s
export function swirl(u32, s) {
  if (s <= 0) return; const src = u32.slice(), cx = W / 2, cy = H / 2, R = Math.hypot(cx, cy);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const dx = x - cx, dy = y - cy, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx) + s * 6 * (1 - r / R);
    const sx = Math.round(cx + r * Math.cos(a)), sy = Math.round(cy + r * Math.sin(a));
    u32[y * W + x] = (sx >= 0 && sy >= 0 && sx < W && sy < H) ? src[sy * W + sx] : src[0];
  }
}
