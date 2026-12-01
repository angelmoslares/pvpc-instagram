// sprites.js — the hero (the account's avatar redrawn at 16-bit scale), the PICO boss, appliances, icons.
import { C, T, sprFromRows, hash } from './px.js';

const M = { k: C.ink, h: C.hair, H: C.hairL, s: C.skin, S: C.skinS, e: C.ink, t: C.shirt, T: C.shirtL,
  j: C.jean, J: C.jeanL, d: C.jeanD, w: C.crema, W: C.white, m: C.wine };

// —— Hero, facing right. 16 × 28: head rows 0–11, torso 12–19, legs 20–27 ——
const HEAD = [
  '....kkk.kkk.....',
  '...khHhkhHhk....',
  '..khhhhhhhhHk...',
  '.khHhhhHhhhhhk..',
  '.khhhhhhhhhhhk..',
  '.khhhhhhhhhhhhk.',
  '.khhhhhhkkhhhk..',
  '.khhhhksssssssk.',
  '..khhksSesssesk.',
  '..khhsSSssssssk.',
  '..khhhhsshhhsk..',
  '...khhhhhhhhk...',
];
const HEAD_HURT = HEAD.slice(); HEAD_HURT[8] = '..khhksSkssskk..'; HEAD_HURT[10] = '..khhhhshkhhsk..';
const HEAD_JOY = HEAD.slice(); HEAD_JOY[8] = '..khhksSkssskk..'; HEAD_JOY[10] = '..khhhhsmmmhsk..';
const TORSO = {   // arms included
  down: [
    '....kkhhhhkk....',
    '...ktttTttttk...',
    '..kttttTtttttk..',
    '..ksktttTtttksk.',
    '..ksktttTtttksk.',
    '..kSktttTtttkSk.',
    '...kkttttttkkk..',
    '....kjjjjjjk....',
  ],
  up: [            // victory: both fists up
    '.kSk.khhhhk.kSk.',
    '.ksk.ktTtttkksk.',
    '..kskttTttttsk..',
    '...ktttTttttk...',
    '...ktttTttttk...',
    '...ktttTttttk...',
    '...kkttttttkk...',
    '....kjjjjjjk....',
  ],
  fwd: [           // arm forward (acting, pointing)
    '....kkhhhhkk....',
    '...ktttTttttkkk.',
    '..kttttTttttssSk',
    '..ksktttTtttkkk.',
    '..ksktttTtttk...',
    '..kSktttTtttk...',
    '...kkttttttkk...',
    '....kjjjjjjk....',
  ],
  guard: [         // arms crossed in front (shield)
    '....kkhhhhkk....',
    '...ktttTttttk...',
    '..kttttTtttttk..',
    '..ktttssssssk...',
    '..ktkSSSSSSk....',
    '..kttttTtttk....',
    '...kkttttttkk...',
    '....kjjjjjjk....',
  ],
};
const LEGS = {
  stand: [
    '....kjjJjjjk....',
    '....kjjkjjJk....',
    '....kjjkjjJk....',
    '....kjdkjjdk....',
    '....kjdkkjdk....',
    '...kwwwkkwwwk...',
    '...kWWWkkWWWWk..',
    '....kkk..kkkk...',
  ],
  w0: [
    '....kjjJjjjk....',
    '...kjjjkkjjJk...',
    '...kjjk..kjjk...',
    '..kjdk....kjdk..',
    '..kjdk....kjdk..',
    '.kwwwk....kwwwk.',
    '.kWWWk....kWWWWk',
    '..kkk......kkkk.',
  ],
  w1: [
    '....kjjJjjjk....',
    '....kjjkjjJk....',
    '....kjjkjjJk....',
    '...kjdk.kjdk....',
    '...kjdk.kjdk....',
    '..kwwwk.kwwwk...',
    '..kWWWkkkWWWWk..',
    '...kkk...kkkk...',
  ],
  w2: [
    '....kjjJjjjk....',
    '...kJjjkkjjjk...',
    '...kjjk..kjjk...',
    '..kjdk....kjdk..',
    '..kjdk....kjdk..',
    '.kwwwk....kwwwk.',
    '.kWWWWk...kWWWk.',
    '..kkkk.....kkk..',
  ],
  hop: [
    '....kjjJjjjk....',
    '...kjjjkkjjjk...',
    '..kjjdk..kjjdk..',
    '.kwwwk....kwwwk.',
    '.kWWWk....kWWWk.',
    '..kkk......kkk..',
    '................',
    '................',
  ],
};
const part = rows => sprFromRows(rows, M);
const HEADS = { n: part(HEAD), hurt: part(HEAD_HURT), joy: part(HEAD_JOY) };
const TORS = Object.fromEntries(Object.entries(TORSO).map(([k, v]) => [k, part(v)]));
const LEGZ = Object.fromEntries(Object.entries(LEGS).map(([k, v]) => [k, part(v)]));

// pose: { legs: 'stand'|'w0'..'w3'|'hop', arms: 'down'|'up'|'fwd'|'guard', face: 'n'|'hurt'|'joy', breath: 0|1 }
// x, y = feet centre (bottom of the soles). flip = facing left.
export const HERO_K = 2;   // drawn at double scale so the hero reads on a phone
export function hero(fb, x, y, pose = {}, flip = false, k = HERO_K) {
  const legs = pose.legs === 'w3' ? 'w1' : (pose.legs || 'stand');
  const ox = Math.round(x) - 8 * k, oy = Math.round(y) - 28 * k, b = pose.breath ? -k : 0;
  fb.blitS(LEGZ[legs], ox, oy + 20 * k, flip, k);
  fb.blitS(TORS[pose.arms || 'down'], ox, oy + 12 * k + b, flip, k);
  fb.blitS(HEADS[pose.face || 'n'], ox, oy + b, flip, k);
}
export const walkLegs = (t, fps = 8) => ['w0', 'w1', 'w2', 'w1'][((Math.floor(t * fps) % 4) + 4) % 4];

// —— Mini hero for the day map (7 × 9) ——
const MINI = part([
  '.khhk..',
  'khhhsk.',
  'khhssk.',
  '.ktttk.',
  'kstttsk',
  '.kjjjk.',
  '.kjkjk.',
  '.kwkwk.',
  '.......',
]);
export const heroMini = (fb, x, y) => fb.blit(MINI, Math.round(x) - 3, Math.round(y) - 8);

// —— Portrait 24 × 24 for the dialog box ——
export function portrait(fb, x, y, face = 'n') {
  fb.rect(x, y, 24, 24, C.alto);
  for (let j = 0; j < 24; j++) for (let i = 0; i < 24; i++) if ((i + j) % 4 === 0 && j > 14) fb.px(x + i, y + j, C.panel);
  const P = part([
    '......kkkk.kkk..........',
    '....kkhhHhkhHhkk........',
    '...khhhhhhhhhhHhk.......',
    '..khHhhhhHhhhhhhhk......',
    '..khhhhhhhhhhhhhhhk.....',
    '.khhhhhhhhhhhhhhhhk.....',
    '.khhhhhhhhkkkhhhhhhk....',
    '.khhhhhhkssssssskhhk....',
    '.khhhhhkssssssssssk.....',
    '.khhhhksSkkssskkssk.....',
    '.khhhhsSSekssseksssk....',
    '..khhhsSSssssssssssk....',
    '..khhhhSSssssSssssk.....',
    '..khhhhhhssssssshhk.....',
    '..khhhhhhhssmmshhhk.....',
    '...khhhhhhhhhhhhhk......',
    '....khhhhhhhhhhhk.......',
    '.....kkhhhhhhhkk........',
    '......kkSSSSkk..........',
    '....kkttttttttkk........',
    '..kktttTtttttttTkk......',
    '.ktttttTttttttttTtk.....',
    'kttttttTtttttttttttk....',
    'kttttttTttttttttttttk...',
  ]);
  fb.blit(P, x + 2, y);
}

// —— Boss: PICO, a crackling transformer-tower creature (drawn in code) ——
export function boss(fb, x, y, t, o = {}) {
  // x,y = centre-bottom. ~44 wide × 70 tall
  const bob = Math.floor(t * 4) % 2, hit = o.hit || 0, cx = Math.round(x), by = Math.round(y) - bob;
  const body = hit ? C.white : C.mag, dark = hit ? C.suave : C.magD, deep = hit ? C.alto : C.wine;
  // legs: lattice tower
  for (let j = 0; j < 22; j++) { const w = 12 + Math.round(j * .45); fb.px(cx - w, by - j, C.ink); fb.px(cx + w, by - j, C.ink); fb.px(cx - w + 1, by - j, dark); fb.px(cx + w - 1, by - j, dark); }
  for (let j = 2; j < 22; j += 5) { const w = 12 + Math.round(j * .45); fb.line(cx - w + 1, by - j, cx + w - 1, by - j - 4, dark); fb.line(cx + w - 1, by - j, cx - w + 1, by - j - 4, dark); }
  // body block
  const top = by - 64;
  fb.rect(cx - 17, top + 10, 34, 34, C.ink);
  fb.rect(cx - 16, top + 11, 32, 32, body);
  for (let j = 0; j < 32; j++) for (let i = 0; i < 32; i++) { const X = cx - 16 + i, Y = top + 11 + j; if (i > 24 && (X + Y) % 2 === 0) fb.px(X, Y, dark); if (i > 28) fb.px(X, Y, dark); if (j < 2) fb.px(X, Y, hit ? C.white : C.crema); }
  // horns / insulators
  for (const s of [-1, 1]) { const hx = cx + s * 12; for (let k = 0; k < 4; k++) { fb.rect(hx - 2, top + 9 - k * 3, 5, 2, C.ink); fb.rect(hx - 1, top + 9 - k * 3, 3, 1, k % 2 ? C.suave : C.crema); } fb.vline(hx, top - 3, top + 9, C.ink); }
  // eyes (angry)
  const blink = Math.floor(t * 3) % 9 === 8;
  for (const s of [-1, 1]) {
    const ex = cx + s * 7 - 3, ey = top + 19;
    fb.rect(ex, ey, 7, blink ? 1 : 6, C.ink);
    if (!blink) { fb.rect(ex + 1, ey + 1, 5, 4, C.sun); fb.rect(ex + (s < 0 ? 4 : 1), ey + 2, 2, 2, C.ink); }
    if (s < 0) { fb.line(ex - 1, ey - 5, ex + 7, ey - 1, C.ink); fb.line(ex - 1, ey - 4, ex + 7, ey, C.ink); }
    else { fb.line(ex - 1, ey - 1, ex + 7, ey - 5, C.ink); fb.line(ex - 1, ey, ex + 7, ey - 4, C.ink); }
  }
  // mouth with teeth
  fb.rect(cx - 9, top + 31, 18, 7, C.ink);
  for (let i = 0; i < 16; i += 3) { fb.rect(cx - 8 + i, top + 32, 2, 2, C.crema); fb.rect(cx - 7 + i, top + 36, 2, 1, C.crema); }
  fb.rect(cx - 8, top + 34, 16, 2, deep);
  // sparks between the insulators
  if (!o.calm) for (let k = 0; k < 6; k++) {
    const ph = Math.floor(t * 12) + k * 7, a = hash(ph, k) * Math.PI * 2, r = 6 + hash(k, ph) * 14;
    const sx = cx + Math.round(Math.cos(a) * r * 1.6), sy = top + 2 + Math.round(Math.sin(a) * r * .6);
    if (hash(ph, k, 3) < .6) { fb.px(sx, sy, C.sun); fb.px(sx + 1, sy, C.white); fb.px(sx, sy + 1, C.sun); }
  }
}

// —— Appliances 16 × 16 (redrawn from assets/objetos) ——
const AM = { k: C.ink, w: C.crema, W: C.white, g: C.suave, G: C.linea, c: C.pc, C: C.pcD, a: C.ambar, A: C.ambarD, m: C.mag, d: C.alto, s: C.lila };
export const ICON = {
  lavadora: sprFromRows([
    '.kkkkkkkkkkkkkk.',
    'kwwwwwwwwwwwwwgk',
    'kwkkkwwwwwwcwagk',
    'kwwwwwwwwwwwwwgk',
    'kGGGGGGGGGGGGGGk',
    'kwwwwkkkkkkwwwgk',
    'kwwwkddddddkwwgk',
    'kwwkdCcccccdkwgk',
    'kwwkdcCccCcdkwgk',
    'kwwkdccCccCdkwgk',
    'kwwkdCcccccdkwgk',
    'kwwwkddddddkwwgk',
    'kwwwwkkkkkkwwwgk',
    'kwwwwwwwwwwwwwgk',
    'kgggggggggggggGk',
    '.kk..........kk.',
  ], AM),
  horno: sprFromRows([
    '.kkkkkkkkkkkkkk.',
    'kGGGGGGGGGGGGGGk',
    'kGkaGkaGkaGGGmGk',
    'kGGGGGGGGGGGGGGk',
    'kkkkkkkkkkkkkkkk',
    'kwkkkkkkkkkkkkwk',
    'kwkddddddddddkwk',
    'kwkdAaaaaaaAdkwk',
    'kwkdaaAaaAaadkwk',
    'kwkdAaaaaaaAdkwk',
    'kwkddddddddddkwk',
    'kwkkkkkkkkkkkkwk',
    'kwwwwwwwwwwwwwwk',
    'kggggggggggggggk',
    'kggggggggggggggk',
    '.kk..........kk.',
  ], AM),
  lavavajillas: sprFromRows([
    '.kkkkkkkkkkkkkk.',
    'kGGGGGGGGGGGGGGk',
    'kGkcGkcGGGGGmGGk',
    'kkkkkkkkkkkkkkkk',
    'kwwwwkkkkkkwwwwk',
    'kwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwgk',
    'kwgwwwgwwwgwwwgk',
    'kwgwwwgwwwgwwwgk',
    'kwwwwwwwwwwwwwgk',
    'kwwwwwwwwwwwwwgk',
    'kwwwwwwwwwwwwwgk',
    'kwwwwwwwwwwwwwgk',
    'kgggggggggggggGk',
    'kggggggggggggggk',
    '.kk..........kk.',
  ], AM),
};
// Moon and sun
export function moon(fb, x, y) { fb.disc(x, y, 6, C.crema); fb.disc(x + 3, y - 2, 5, C.skyN); fb.px(x - 3, y + 1, C.suave); fb.px(x - 2, y + 3, C.suave); }
export function sun(fb, x, y) { fb.disc(x, y, 7, C.sun); fb.disc(x - 2, y - 2, 3, C.white); }
