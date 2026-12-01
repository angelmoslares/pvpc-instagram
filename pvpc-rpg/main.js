// main.js — director: shots, transitions, palette by hour, events (EV), subtitles (SUBS), on-screen texts (TEXTS)
import { W, H, FB, C, LUT, lutForHour, makeOut, mosaic, swirl, darken, whiten, bayer, hash, clamp, lerp, seg, eo, eio, mod } from './px.js';
import { hero, walkLegs, heroMini, boss, ICON, moon, sun } from './sprites.js';
import { win, dialog, DLG, topMsg, menu, bar, hand, SAFE } from './ui.js';
import { text, textW, textOutlined, wrap } from './font.js';

const q = new URLSearchParams(location.search);
const NOSUB = q.has('nosub');
const fb = new FB(), out = makeOut(document.getElementById('c'));
const TL = await (await fetch('./timeline.json')).json();
const D = await (await fetch('./' + (q.get('content') || 'content.json'))).json();
const HT = TL.hits;
const OPEN = TL.open || 0;           // the calendar landing before the body of the film
window.DUR = TL.dur + OPEN;

// —— Data helpers ——
const N = D.precios.length;
const eur = p => p.toFixed(3).replace('.', ',');
const hh = h => String(h).padStart(2, '0') + ':00';
const PMAX = Math.max(...D.precios);
const tierCol = i => D.tramo[i] === 'barato' ? C.pc : (D.tramo[i] === 'caro' ? C.mag : C.ambar);
const tierDark = i => D.tramo[i] === 'barato' ? C.pcD : (D.tramo[i] === 'caro' ? C.magD : C.ambarD);
const ratio = D.min.p / D.max.p;
const mitad = ratio > .45 && ratio < .55 ? 'Pagas la mitad.' : `Pagas un ${Math.round((1 - ratio) * 100)}% menos.`;
const doble = (D.max.p / D.min.p) >= 1.9 && (D.max.p / D.min.p) <= 2.1 ? 'El doble.' : `Un ${Math.round((D.max.p / D.min.p - 1) * 100)}% más.`;

// —— The four stops of the day, in hour order ——
const STOPS = [
  { i: D.min.i, kind: 'min', txt: `${hh(D.horas[D.min.i])} · ${eur(D.min.p)} €/kWh. ¡La hora más barata del día!` },
  { i: D.max.i, kind: 'max', txt: `${hh(D.horas[D.max.i])} · ${eur(D.max.p)} €/kWh. ¡La más cara! ${doble}` },
  { i: D.plan.horno.i, kind: 'dia', txt: `${hh(D.plan.horno.h)} · ${eur(D.plan.horno.p)} €/kWh. Lo más barato con luz de día.` },
  { i: D.plan.lavavajillas.i, kind: 'noche', txt: `${hh(D.plan.lavavajillas.h)} · ${eur(D.plan.lavavajillas.p)} €/kWh. De noche vuelve a bajar.` },
].sort((a, b) => a.i - b.i);

// —— Messages ——
const MSG = {
  ataca: `¡El PICO de las ${hh(D.max.h)} ataca!`,
  huyes: '¡Huyes!',
  vuelve: '¡El PICO vuelve!',
  usas: 'Usas el PLAN DEL DÍA.',
  afecta: `¡No te afecta! ${mitad}`,
  guardar: 'GUARDAR PARTIDA',
  manana: 'Mañana, nueva partida.',
};

// ———————————————— Events and subtitles ————————————————
const EV = [], SUBS = [];
const ev = (t, type, o = {}) => EV.push({ t: +t.toFixed(3), type, ...o });
function typing(t0, s, cps, type = 'blip', every = 2) { let k = 0; [...s].forEach((ch, i) => { if (ch === ' ') return; if (k++ % every === 0) ev(t0 + i / cps, type); }); }
const sub = (t0, t1, s) => { SUBS.push({ t0, t1, text: s }); ev(t0, 'sub', { t1, text: s }); };

// Battle 1
sub(0.0, 3.5, MSG.ataca); typing(0.0, MSG.ataca, 45, 'blipUI', 3);
ev(HT.charge, 'charge', { t1: HT.hit }); ev(HT.hit, 'blast'); for (let s = HT.hit + .1; s < HT.hit + .7; s += .06) ev(s, 'tick');
ev(HT.menu, 'slide'); ev(HT.cursor[0], 'cursor'); ev(HT.cursor[1], 'cursor'); ev(HT.flee, 'select');
sub(5.25, 7.2, MSG.huyes); typing(5.25, MSG.huyes, 45, 'blipUI', 2);
ev(HT.run, 'flee');
ev(7.3, 'swirl');
ev(8.0, 'titlehit');
// Day
ev(11.6, 'bed', { name: 'crickets', t1: 15.0, gain: .5 });
TL.hits.walk.forEach(([a, b]) => { for (let s = a; s < b; s += .25) ev(s, 'step'); });
STOPS.forEach((st, k) => {
  const [b0, b1] = HT.boxes[k]; sub(b0, b1, st.txt); typing(b0 + .1, st.txt, 38, 'blip', 2);
  const s0 = HT.stops[k][0];
  ev(s0, st.kind === 'min' ? 'fanfare' : st.kind === 'max' ? 'thud' : st.kind === 'dia' ? 'chirp' : 'chime');
});
ev(15.8, 'bird'); ev(16.4, 'bird');
ev(27.0, 'bed', { name: 'crickets', t1: 32.0, gain: .45 });
// Map + plan
ev(HT.mosaic1, 'mosaic', { up: 1 }); ev(32.9, 'sparkle');
ev(36.0, 'slide'); HT.plan_rows.forEach(s => ev(s, 'item'));
// Silence 42.0–42.5, then the rematch
ev(42.5, 'mosaic', { up: 0 });
sub(43.0, 45.5, MSG.vuelve); typing(43.0, MSG.vuelve, 45, 'blipUI', 3);
ev(HT.menu2, 'slide'); ev(HT.cursor2, 'cursor'); ev(HT.use, 'select');
sub(45.5, 48.15, MSG.usas); typing(45.5, MSG.usas, 45, 'blipUI', 3);
ev(45.0, 'shield'); ev(HT.attack2, 'charge', { t1: HT.block }); ev(HT.block, 'deflect');
sub(48.15, 51.4, MSG.afecta); typing(48.15, MSG.afecta, 45, 'blipUI', 3);
ev(47.0, 'draw'); [47.2, 47.4, 47.6].forEach(s => { ev(s, 'laser'); ev(s + .1, 'hitboss'); });
ev(47.75, 'explode'); for (let s = 47.8; s < 48.6; s += 1 / 6) ev(s, 'koblink'); ev(48.3, 'explode', { small: 1 });
ev(HT.victory, 'victory');
// Save
ev(HT.save, 'mosaic', { up: 1 });
for (let s = 52.1; s < HT.saved; s += .09) ev(s, 'savetick'); ev(HT.saved, 'saved');
sub(53.0, 56.4, MSG.manana); typing(53.0, MSG.manana, 38, 'blip', 2);
// Shift the body by the opening, then add the opening's own events
EV.forEach(e => { e.t = +(e.t + OPEN).toFixed(3); if (e.t1 !== undefined) e.t1 = +(e.t1 + OPEN).toFixed(3); });
SUBS.forEach(s => { s.t0 += OPEN; s.t1 += OPEN; });
const CAL = { fall: [0.0, 0.6], land: 0.6, look: 1.7, zap: 2.4, cut: 3.0 };
ev(CAL.fall[0], 'fall', { t1: CAL.fall[1] }); ev(CAL.land, 'land'); ev(CAL.land + .05, 'paper');
ev(CAL.look, 'cursor'); ev(CAL.zap, 'charge', { t1: CAL.cut }); ev(CAL.cut - .02, 'blast');
EV.sort((a, b) => a.t - b.t);
window.EV = EV; window.SUBS = SUBS;
window.TIMELINE = TL;

// ———————————————— Shared drawing ————————————————
let TX = [];   // texts on screen this frame (for readcheck)
const say = (id, s, box, pass = false) => TX.push({ id, text: s, x0: box[0] * 6, y0: box[1] * 6, x1: box[2] * 6, y1: box[3] * 6, pass });

function stars(fb, ox, y0, y1, n, seed) {
  for (let k = 0; k < n; k++) { const x = mod(Math.round(hash(k, seed) * 400 - ox), 400) - 110, y = y0 + Math.round(hash(seed, k) * (y1 - y0)); if (x >= 0 && x < W) fb.px(x, y, hash(k, 7) < .3 ? C.crema : C.linea); }
}
function farSkyline(fb, ox, base, col, seed, winCol = null) {
  for (let k = -2; k < 40; k++) {
    const bw = 10 + Math.round(hash(k, seed) * 10), x = Math.round(k * 14 - mod(ox, 14) - Math.floor(ox / 14) * 0) , h = 18 + Math.round(hash(seed, k) * 34);
    const X = x - (Math.floor(ox / 14) % 1);
    fb.rect(X, base - h, bw, h + 200, col);
    if (winCol !== null) for (let wy = base - h + 4; wy < base - 2; wy += 5) for (let wx = X + 2; wx < X + bw - 2; wx += 4) if (hash(wx + Math.floor(ox / 14) * 14, wy, seed) < .25) fb.px(wx, wy, winCol);
  }
}

// —— Battle stage ——
const BOSS = { x: 56, y: 146 }, HERO = { x: 132, y: 198 };
function battleBG(fb, t) {
  fb.gradV(0, 0, W, 150, [C.skyN, C.skyN, C.fondo, C.skyA]);
  stars(fb, 0, 4, 100, 40, 3);
  moon(fb, 146, 74);
  farSkyline(fb, 0, 146, C.panel, 11, C.win);
  // floor with perspective
  fb.rect(0, 146, W, H - 146, C.panel);
  for (let y = 146, k = 0; y < H; k++, y += 3 + k * 2) fb.hline(0, W - 1, y, C.alto);
  for (let k = -8; k <= 8; k++) fb.line(90 + k * 6, 146, 90 + k * 40, H, C.alto);
  // shadows
  fb.rect(BOSS.x - 18, BOSS.y - 1, 36, 3, C.fondo); fb.rect(HERO.x - 13, HERO.y - 1, 26, 3, C.fondo);
}
function bolt(fb, x0, y0, x1, y1, f, seed, col = C.sun) {
  const n = 7; let px0 = x0, py0 = y0;
  for (let k = 1; k <= n; k++) {
    const u = k / n; if (u > f) break;
    const x = lerp(x0, x1, u) + (k < n ? (hash(k, seed) - .5) * 14 : 0), y = lerp(y0, y1, u) + (k < n ? (hash(seed, k) - .5) * 8 : 0);
    fb.line(px0, py0, x, y, col); fb.line(px0 + 1, py0, x + 1, y, C.white); px0 = x; py0 = y;
  }
}
function statusWin(fb, wallet) {
  const x = 80, y = 210, w = 78, h = 28; win(fb, x, y, w, h);
  text(fb, 'TÚ', x + 7, y + 6, C.crema, C.ink);
  text(fb, 'CARTERA', x + 7, y + 16, C.suave, C.ink);
  bar(fb, x + 26, y + 7, 44, wallet, wallet < .5 ? C.mag : C.pc, wallet < .5 ? C.magD : C.pcD);
  return [x, y, x + w, y + h];
}
function bossPlate(fb) {
  const s1 = `PICO ${hh(D.max.h)}`, s2 = `${eur(D.max.p)} €/kWh`;
  const w = Math.max(textW(s1), textW(s2)) + 14, x = BOSS.x - Math.round(w / 2), y = 154;
  win(fb, x, y, w, 26);
  text(fb, s1, x + 7, y + 5, C.mag, C.ink); text(fb, s2, x + 7, y + 15, C.crema, C.ink);
  return [x, y, x + w, y + 26];
}

function shotBattle1(t) {
  const shake = t >= HT.hit && t < HT.hit + 8 / 24 ? [3, -3, 2, -2, 1, -1, 1, 0][Math.floor((t - HT.hit) * 24)] : 0;
  battleBG(fb, t);
  // boss: hop forward to charge
  const hop = t >= HT.charge && t < HT.hit + .2 ? -Math.round(Math.sin(seg(t, HT.charge, HT.hit + .2) * Math.PI) * 4) : 0;
  boss(fb, BOSS.x + shake + (t > HT.charge && t < HT.hit + .3 ? 3 : 0), BOSS.y + hop, t);
  if (t >= HT.charge && t < HT.hit + .15) bolt(fb, BOSS.x + 16, BOSS.y - 50, HERO.x - 8, HERO.y - 32, seg(t, HT.charge, HT.hit), Math.floor(t * 12));
  // hero
  let hx = HERO.x, pose = { breath: Math.floor(t * 1.6) % 2 }, flip = true;
  if (t >= HT.hit && t < HT.hit + 1.1) { pose = { face: 'hurt', legs: 'stand' }; hx += Math.round(8 * (1 - seg(t, HT.hit + .5, HT.hit + 1.1))); }
  if (t >= HT.run) { flip = false; pose = { legs: walkLegs(t, 12) }; hx += Math.round((t - HT.run) * 70); }
  if (!(t >= HT.hit && t < HT.hit + .6 && Math.floor(t * 12) % 2)) hero(fb, hx + shake, HERO.y, pose, flip);
  bossPlate(fb);
  const wallet = t < HT.hit + .1 ? 1 : lerp(1, .4, seg(t, HT.hit + .1, HT.hit + .7));
  const sb = statusWin(fb, Math.round(wallet * 20) / 20);
  say('status', 'TÚ CARTERA', sb, true);
  if (t >= HT.menu && t < HT.flee + .4) {
    const sl = Math.round(-80 * (1 - eo(seg(t, HT.menu, HT.menu + .3))));
    const cur = t < HT.cursor[0] ? 0 : t < HT.cursor[0] + .1 ? seg(t, HT.cursor[0], HT.cursor[0] + .1) : t < HT.cursor[1] ? 1 : t < HT.cursor[1] + .1 ? 1 + seg(t, HT.cursor[1], HT.cursor[1] + .1) : 2;
    const mb = menu(fb, 6 + sl, 210, ['LUCHAR', 'OBJETO', 'HUIR'], cur, t, { sel: t >= HT.flee ? 2 : -1, bob: t < HT.flee });
    say('menu1', 'LUCHAR OBJETO HUIR', mb, true);
  }
  if (!NOSUB && t < 3.5) say('m1', MSG.ataca, topMsg(fb, MSG.ataca, t));
  if (!NOSUB && t >= 5.25) say('m2', MSG.huyes, topMsg(fb, MSG.huyes, t - 5.25));
  return { flash: t >= HT.hit && t < HT.hit + .16 ? 1 - seg(t, HT.hit, HT.hit + .16) : 0 };
}

// —— Title ——
function shotTitle(t) {
  fb.gradV(0, 0, W, H, [C.skyN, C.fondo, C.panel, C.fondo]);
  stars(fb, (t - 8) * 3, 10, 300, 70, 5);
  // mini skyline of the day as the title's base (its silhouette = the price curve)
  for (let i = 0; i < N; i++) { const h = Math.round(D.precios[i] / PMAX * 60), x = 18 + i * 6; fb.rect(x, 250 - h, 5, h, C.alto); fb.rect(x, 250 - h, 5, 1, tierCol(i)); }
  fb.rect(0, 250, W, 70, C.fondo);
  const grad = (y) => y < 2 ? C.white : y < 5 ? C.crema : C.ambar;
  const s1 = 'PVPC', s2 = D.dia;
  const x1 = Math.round((W - textW(s1, 4)) / 2), x2 = Math.round((W - textW(s2, 2)) / 2);
  textOutlined(fb, s1, x1, 80, grad, C.ink, 4);
  textOutlined(fb, s2, x2, 124, (y) => y < 3 ? C.white : C.pc, C.ink, 2);
  const s3 = 'la luz, hora a hora';
  text(fb, s3, Math.round((W - textW(s3)) / 2), 152, C.suave, C.ink);
  say('title', `${s1} ${s2} ${s3}`, [x1, 76, x1 + textW(s1, 4), 160]);
}

// —— The day: rooftops of the prices ——
const COLW = 16, X0 = 40, ROOFK = 250 / PMAX;
const roofH = i => Math.round(D.precios[clamp(i, 0, N - 1)] * ROOFK);
const WORLD_W = X0 * 2 + N * COLW;
function hourPos(t) {   // fractional column the hero stands on
  const pts = [[TL.sections[3].t, 0]];
  HT.walk.forEach(([a, b], k) => { pts.push([a, k === 0 ? 0 : STOPS[k - 1].i + .5]); pts.push([b, STOPS[k].i + .5]); });
  if (t <= pts[0][0]) return 0;
  for (let k = 1; k < pts.length; k++) if (t <= pts[k][0]) { const [ta, ha] = pts[k - 1], [tb, hb] = pts[k]; return lerp(ha, hb, tb > ta ? seg(t, ta, tb) : 1); }
  return pts[pts.length - 1][1];
}
const walking = t => HT.walk.some(([a, b]) => t >= a && t < b);
function feetH(hp) {   // world height of the feet (above ground), with a hop across column edges
  const i = Math.floor(hp), f = hp - i;
  const a = roofH(i), b = roofH(i + 1);
  if (f < .78 || i >= N - 1) return { h: a, air: 0 };
  const u = (f - .78) / .22, up = Math.max(a, b) + 6;
  const hgt = u < .5 ? lerp(a, up, eo(u * 2)) : lerp(up, b, (u - .5) * 2 * (u - .5) * 2);
  return { h: Math.round(hgt), air: 1 };
}
function camAt(t) {   // smoothed camera (deterministic: averaged over a window)
  let sx = 0, sy = 0, n = 0;
  for (let k = -6; k <= 6; k++) { const hp = hourPos(t + k * .05); sx += X0 + hp * COLW; sy += feetH(hp).h; n++; }
  return { x: clamp(Math.round(sx / n - 80), 0, WORLD_W - W), feet: Math.round(sy / n) };
}
const FEET_Y = 170;
function skyFor(h) {
  if (h <= 5 || h >= 21) return { cols: [C.skyN, C.skyN, C.fondo, C.skyA], night: 1 };
  if (h <= 7) return { cols: [C.skyA, C.skyP, C.skyO, C.sun], night: 0 };
  if (h >= 18) return { cols: [C.skyA, C.skyR, C.skyO, C.sun], night: 0 };
  return { cols: [C.skyD, C.skyD, C.skyL, C.skyL], night: 0 };
}
function building(fb, i, sx, groundY, hourNow) {
  const top = groundY - roofH(i), night = skyFor(hourNow).night;
  fb.rect(sx, top, COLW - 1, groundY - top + 400, C.alto);
  fb.rect(sx + COLW - 4, top, 3, groundY - top + 400, C.panel);
  fb.vline(sx - 1, top, H, C.ink);
  for (let wy = top + 14; wy < H; wy += 6) for (let wx = sx + 2; wx < sx + COLW - 5; wx += 4) {
    const lit = hash(i * 31 + wx, wy) < (night ? .45 : .12);
    fb.rect(wx, wy, 2, 3, lit ? C.win : C.panel);
  }
  // neon roof trim in the tier colour + hour on the facade
  fb.rect(sx - 1, top - 1, COLW + 1, 1, C.ink); fb.rect(sx, top, COLW - 1, 2, tierCol(i)); fb.rect(sx, top + 2, COLW - 1, 1, tierDark(i));
  text(fb, String(D.horas[i]).padStart(2, '0'), sx + 2, top + 5, C.crema, C.ink);
}
function shotDay(t) {
  const hp = hourPos(t), cam = camAt(t), hNow = D.horas[clamp(Math.floor(hp), 0, N - 1)];
  const groundY = FEET_Y + cam.feet;
  const sky = skyFor(hNow);
  fb.gradV(0, 0, W, H, sky.cols);
  if (sky.night) { stars(fb, cam.x * .1, 4, 160, 60, 9); moon(fb, 140 - Math.round(cam.x * .05), 80); }
  else { const u = clamp((hNow - 6) / 14, 0, 1); sun(fb, Math.round(20 + u * 140 - cam.x * .05), Math.round(150 - Math.sin(u * Math.PI) * 80)); }
  farSkyline(fb, cam.x * .4, Math.round(groundY * .3 + 150 * .7) - 10, sky.night ? C.fondo : C.lila, 21, sky.night ? C.win : null);
  // rooftops
  for (let i = 0; i < N; i++) { const sx = X0 + i * COLW - cam.x; if (sx > -COLW && sx < W + COLW) building(fb, i, sx, groundY, hNow); }
  // start / end ledges
  fb.rect(-cam.x, groundY - roofH(0), X0 - 1, 400, C.panel); fb.rect(X0 + N * COLW - cam.x, groundY - roofH(N - 1), X0, 400, C.panel);
  // hero
  const fh = feetH(hp), hx = X0 + hp * COLW - cam.x, hy = groundY - fh.h;
  const k = HT.stops.findIndex(([a, b]) => t >= a && t < b), st = k >= 0 ? STOPS[k] : null;
  let pose = { legs: walking(t) ? walkLegs(t) : 'stand', breath: walking(t) ? 0 : Math.floor(t * 1.6) % 2 };
  if (fh.air) pose.legs = 'hop';
  if (st && st.kind === 'min') pose = { arms: 'up', face: 'joy' };
  if (st && st.kind === 'max') pose = { face: 'hurt' };
  if (st && st.kind === 'dia') pose = { arms: 'fwd' };
  hero(fb, hx, hy, pose);
  // item sparkle over the cheapest hour
  if (st && st.kind === 'min') { const u = t - HT.stops[k][0]; for (let s = 0; s < 4; s++) { const a = u * 5 + s * Math.PI / 2, r = 18 + u * 8; fb.px(hx + Math.cos(a) * r, hy - 64 + Math.sin(a) * r * .6, C.pcL); fb.px(hx + Math.cos(a) * r + 1, hy - 64 + Math.sin(a) * r * .6, C.pc); } }
  // HUD: clock and price (a running readout)
  const s = `${D.dia}  ${hh(hNow)}  ${eur(D.precios[clamp(Math.floor(hp), 0, N - 1)])} €/kWh`;
  const hb = topMsg(fb, s, 9);
  // recolour the price in the tier colour
  say('hud', s, hb, true);
  // dialog boxes
  HT.boxes.forEach(([b0, b1], k2) => {
    if (NOSUB || t < b0 || t >= b1) return;
    dialog(fb, { text: STOPS[k2].txt, t: t - b0 - .1 });
    say('box' + k2, STOPS[k2].txt, [DLG.x, DLG.y, DLG.x + DLG.w, DLG.y + DLG.h]);
  });
  return { lut: lutForHour(hNow) };
}

// —— Map of the day + plan ——
const MAP = { x0: 6, cw: Math.min(7, Math.floor(168 / N)), base: 176, hmax: 96 };   // 23/25 h days still fit
function shotMap(t) {
  fb.gradV(0, 0, W, H, [C.skyN, C.fondo, C.fondo, C.panel]);
  stars(fb, 0, 4, 60, 25, 13);
  const title = `${D.dia} · €/kWh por hora`;
  text(fb, title, Math.round((W - textW(title)) / 2), 44, C.crema, C.ink);
  say('maptitle', title, [0, 42, W, 52]);
  const grow = eo(seg(t, 32.6, 33.4));
  for (let i = 0; i < N; i++) {
    const h = Math.round(D.precios[i] / PMAX * MAP.hmax * grow), x = MAP.x0 + i * MAP.cw;
    fb.rect(x, MAP.base - h, MAP.cw - 1, h, C.alto); fb.rect(x + MAP.cw - 3, MAP.base - h, 2, h, C.panel);
    fb.rect(x, MAP.base - h, MAP.cw - 1, 2, tierCol(i));
    if (i === D.min.i && t > 32.9) { const pulse = Math.floor(t * 4) % 2; fb.rect(x, MAP.base - h, MAP.cw - 1, h, pulse ? C.pcD : C.pc); fb.rect(x, MAP.base - h, MAP.cw - 1, 2, C.pcL); }
  }
  fb.hline(MAP.x0 - 2, MAP.x0 + N * MAP.cw, MAP.base, C.linea);
  for (const h of [0, 6, 12, 18, N - 1]) text(fb, String(D.horas[h]).padStart(2, '0'), MAP.x0 + h * MAP.cw - 2, MAP.base + 3, C.suave, C.ink);
  if (t > 33.2) {
    const lx = clamp(MAP.x0 + D.min.i * MAP.cw - 10, 2, 150), ly = MAP.base - Math.round(D.min.p / PMAX * MAP.hmax) - 11;
    text(fb, eur(D.min.p), lx, ly, C.pc, C.ink);
    const mx = clamp(MAP.x0 + D.max.i * MAP.cw - 10, 2, 150), my = MAP.base - MAP.hmax - 11;
    text(fb, eur(D.max.p), mx, my, C.mag, C.ink);
    say('maplab', `${eur(D.min.p)} ${eur(D.max.p)}`, [Math.min(lx, mx), my, Math.max(lx, mx) + 24, ly + 8]);
  }
  heroMini(fb, MAP.x0 + (N - 1) * MAP.cw + 3, MAP.base - Math.round(D.precios[N - 1] / PMAX * MAP.hmax));
  // plan window
  if (t >= 36.0) {
    const sl = Math.round(80 * (1 - eo(seg(t, 36.0, 36.3))));
    const x = DLG.x, y = 190 + sl, w = DLG.w, h = 74;
    win(fb, x, y, w, h);
    text(fb, 'PLAN DEL DÍA', x + 9, y + 7, C.ambar, C.ink);
    const rows = [['lavadora', 'LAVADORA'], ['lavavajillas', 'LAVAVAJILLAS'], ['horno', 'HORNO']]
      .map(([k, n]) => ({ k, n, p: D.plan[k] })).sort((a, b) => a.p.i === D.min.i ? -1 : b.p.i === D.min.i ? 1 : 0);
    rows.forEach((r, k) => {
      const t0 = HT.plan_rows[k]; if (t < t0) return;
      const ry = y + 19 + k * 18, cheap = r.p.i === D.min.i;
      fb.blit(ICON[r.k], x + 8, ry - 3);
      text(fb, r.n, x + 28, ry + 2, C.crema, C.ink);
      const hs = hh(r.p.h); text(fb, hs, x + w - 10 - textW(hs), ry + 2, cheap ? C.pc : tierCol(r.p.i), C.ink);
      // marker over the chart column
      const mx = MAP.x0 + r.p.i * MAP.cw + 3, my = MAP.base - Math.round(r.p.p / PMAX * MAP.hmax) - 4 - (Math.floor(t * 3) % 2);
      if (!(r.p.i === D.min.i || r.p.i === D.max.i)) text(fb, '▼', mx - 2, my - 6, cheap ? C.pc : C.crema, C.ink);
      say('row' + k, `${r.n} ${hs}`, [x, ry - 3, x + w, ry + 14]);
    });
    if (t > 36.3) say('plantitle', 'PLAN DEL DÍA', [x, y, x + w, y + 14]);
  }
}

// —— Rematch ——
function shotRematch(t) {
  const shake = t >= HT.block && t < HT.block + 8 / 24 ? [2, -2, 1, -1, 1, 0, 0, 0][Math.floor((t - HT.block) * 24)] : 0;
  battleBG(fb, t);
  const SHOTS = [47.2, 47.4, 47.6], ko = t >= 47.8, gone = t >= 48.6;
  const shotHit = SHOTS.some(s => t >= s + .1 && t < s + .18);
  const hop = t >= HT.attack2 && t < HT.block + .2 ? -Math.round(Math.sin(seg(t, HT.attack2, HT.block + .2) * Math.PI) * 4) : 0;
  if (!gone && !(ko && Math.floor(t * 12) % 2)) boss(fb, BOSS.x + shake, BOSS.y + hop, t, { hit: (t >= HT.block && t < HT.block + .15) || shotHit, calm: ko });
  // shield: protected cyan, never touched by palette effects
  const shieldOn = t >= HT.use + .2;
  let pose = { breath: Math.floor(t * 1.6) % 2 };
  if (shieldOn && t < 47.0) pose = { arms: 'guard' };
  const aiming = t >= 47.0 && t < 48.15;
  if (aiming) pose = { arms: 'fwd' };
  if (t >= 48.15) pose = { arms: 'up', face: 'joy' };
  const recoil = SHOTS.some(s => t >= s && t < s + .08) ? 2 : 0;
  hero(fb, HERO.x + recoil, HERO.y, pose, true);
  if (aiming) {   // laser pistol in the forward hand (hand at x−14, y−28 when facing left)
    const gx = HERO.x + recoil - 26, gy = HERO.y - 31;
    fb.rect(gx, gy, 12, 5, C.ink); fb.rect(gx + 1, gy + 1, 10, 3, C.lila); fb.rect(gx + 1, gy + 1, 3, 2, C.pc);
    fb.rect(gx + 6, gy + 4, 4, 5, C.ink); fb.rect(gx + 7, gy + 4, 2, 4, C.alto);
    fb.rect(gx - 2, gy + 1, 2, 3, C.ink); fb.px(gx - 1, gy + 2, C.pcL);
    SHOTS.forEach(s0 => {
      if (t < s0 || t >= s0 + .14) return;
      const u = seg(t, s0, s0 + .1), x0 = gx - 2, y0 = gy + 2, x1 = BOSS.x + 6, y1 = BOSS.y - 42, xe = Math.round(lerp(x0, x1, u)), ye = Math.round(lerp(y0, y1, u));
      fb.line(x0, y0, xe, ye, C.pcL); fb.line(x0, y0 - 1, xe, ye - 1, C.pc); fb.line(x0, y0 + 1, xe, ye + 1, C.pcD);
      fb.disc(x0, y0, 3, C.pcL);
      if (u >= 1) { fb.disc(x1, y1, 6, C.pcL); fb.disc(x1, y1, 3, C.white); }
    });
  }
  // the boss blows up: bursts in the protected cyan and sun yellow
  if (t >= 47.75 && t < 48.7) for (let k = 0; k < 7; k++) {
    const t0 = 47.75 + k * .11; if (t < t0 || t > t0 + .3) continue;
    const u = seg(t, t0, t0 + .3), bx = BOSS.x - 14 + hash(k, 4) * 28, by = BOSS.y - 60 + hash(4, k) * 50, r = 3 + u * 15;
    for (let a = 0; a < 12; a++) { const an = a / 12 * Math.PI * 2; fb.rect(bx + Math.cos(an) * r, by + Math.sin(an) * r, 3, 3, u < .5 ? C.white : (a % 2 ? C.sun : C.pc)); }
    if (u < .5) fb.disc(bx, by, 7 - u * 10, C.white);
  }
  if (shieldOn && t < 47.0) {
    const r = 34 + (t >= HT.block && t < HT.block + .2 ? 3 : 0), cx = HERO.x - 2, cy = HERO.y - 28;
    for (let a = 0; a < 128; a++) { const an = a / 128 * Math.PI * 2, x = cx + Math.cos(an) * r * .8, y = cy + Math.sin(an) * r; if ((a + Math.floor(t * 8)) % 3) fb.px(x, y, a % 2 ? C.pc : C.pcL); }
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if ((x * x) / (r * r * .64) + (y * y) / (r * r) < 1 && bayer(cx + x, cy + y) < .12) fb.px(cx + x, cy + y, C.pcD);
  }
  if (t >= HT.attack2 && t < HT.block + .25) {
    const f = seg(t, HT.attack2, HT.block);
    bolt(fb, BOSS.x + 16, BOSS.y - 50, HERO.x - 30, HERO.y - 30, f, Math.floor(t * 12));
    if (t >= HT.block) bolt(fb, HERO.x - 30, HERO.y - 30, HERO.x - 56, HERO.y - 100, seg(t, HT.block, HT.block + .25), 5, C.pcL);
  }
  if (!gone) bossPlate(fb);
  const sb = statusWin(fb, 1);
  say('status2', 'TÚ CARTERA', sb, true);
  if (t >= HT.menu2 && t < HT.use + .5) {
    const sl = Math.round(-80 * (1 - eo(seg(t, HT.menu2, HT.menu2 + .3))));
    const cur = t < HT.cursor2 ? 0 : t < HT.cursor2 + .1 ? seg(t, HT.cursor2, HT.cursor2 + .1) : 1;
    const hes = t >= HT.hesitate[0] && t < HT.hesitate[1];
    const mb = menu(fb, 6 + sl, 210, ['LUCHAR', 'OBJETO', 'HUIR'], cur, t, { sel: t >= HT.use ? 1 : -1, bob: !hes && t < HT.use });
    say('menu2', 'LUCHAR OBJETO HUIR', mb, true);
  }
  if (!NOSUB) {
    if (t >= 43.0 && t < 45.5) say('r1', MSG.vuelve, topMsg(fb, MSG.vuelve, t - 43.0));
    if (t >= 45.5 && t < 48.15) say('r2', MSG.usas, topMsg(fb, MSG.usas, t - 45.5));
    if (t >= 48.15) say('r3', MSG.afecta, topMsg(fb, MSG.afecta, t - 48.15, C.pc));
  }
  if (t >= 48.6) for (let k = 0; k < 10; k++) { const u = (t - 48.6) * 1.3 + k * .1, x = HERO.x - 30 + hash(k, 2) * 60, y = HERO.y - 56 - (u % 1) * 50; if (Math.floor(t * 8 + k) % 3) fb.px(x, y, k % 2 ? C.sun : C.pcL); }
  return { flash: t >= HT.block && t < HT.block + .12 ? .5 : 0 };
}

// —— Save ——
function shotSave(t) {
  // night rooftops behind, dimmed
  fb.gradV(0, 0, W, H, [C.skyN, C.skyN, C.fondo, C.skyA]);
  stars(fb, (t - 51) * 2, 4, 200, 60, 17); moon(fb, 140, 70);
  for (let i = 0; i < N; i++) { const h = Math.round(D.precios[i] / PMAX * 90), x = i * 8 - 6; fb.rect(x, 300 - h, 7, h + 20, C.panel); fb.rect(x, 300 - h, 7, 1, tierCol(i)); }
  const x = 12, y = 92, w = 156, h = 88;
  win(fb, x, y, w, h);
  text(fb, MSG.guardar, x + 10, y + 8, C.ambar, C.ink);
  say('g1', MSG.guardar, [x, y, x + w, y + 18]);
  // slot
  fb.rect(x + 8, y + 22, w - 16, 30, C.fondo); fb.rect(x + 8, y + 22, w - 16, 1, C.linea);
  heroMini(fb, x + 18, y + 44);
  const slot = `${D.dia} ${D.anio}`, sub2 = 'PVPC · 24 horas';
  text(fb, slot, x + 30, y + 27, C.crema, C.ink); text(fb, sub2.replace('24', String(N)), x + 30, y + 38, C.suave, C.ink);
  say('g2', `${slot} ${sub2}`, [x + 8, y + 22, x + w - 8, y + 52]);
  // saving bar → saved
  const f = seg(t, 52.1, HT.saved);
  if (t < HT.saved) { text(fb, 'Guardando' + '...'.slice(0, 1 + Math.floor(t * 4) % 3), x + 10, y + 60, C.crema, C.ink); bar(fb, x + 10, y + 72, w - 20, f, C.pc, C.pcD); }
  else { const s = '¡GUARDADO!'; text(fb, s, x + Math.round((w - textW(s)) / 2), y + 64, Math.floor((t - HT.saved) * 6) % 4 === 0 && t < HT.saved + .7 ? C.white : C.pc, C.ink); say('g3', s, [x, y + 60, x + w, y + 74]); }
  if (!NOSUB && t >= 53.0) { dialog(fb, { text: MSG.manana, t: t - 53.0 }); say('g4', MSG.manana, [DLG.x, DLG.y, DLG.x + DLG.w, DLG.y + DLG.h]); }
  if (t >= 53.8 && Math.floor(t * 2) % 2 === 0) text(fb, '▶ CONTINUAR', x + 10, y + h + 4, C.crema, C.ink);
}

// ———————————————— Director ————————————————
function renderBody(t) {
  TX = [];
  fb.clear(C.fondo);
  let lut = LUT.full, fx = {}, mos = 0, sw = 0, wh = 0, dk = 0;
  if (t < 8.0) {
    fx = shotBattle1(Math.min(t, 7.3));
    if (t >= 7.3) { const s = seg(t, 7.3, 8.0); sw = Math.pow(s, 1.6); mos = 1 + s * 10; wh = s > .6 ? (s - .6) / .4 : 0; TX = []; }
    if (fx.flash) wh = Math.max(wh, fx.flash);
    if (OPEN && t < .2) wh = Math.max(wh, 1 - seg(t, 0, .2));   // out of the opening's white flash
  } else if (t < 12.0) {
    shotTitle(t);
    if (t < 8.4) wh = 1 - seg(t, 8.0, 8.4);
    if (t >= 11.6) dk = .75 * seg(t, 11.6, 12.0);
  } else if (t < 32.0 + .4) {
    const r = shotDay(Math.min(t, 32.0)); lut = r.lut;
    if (t < 12.4) dk = .75 * (1 - seg(t, 12.0, 12.4));
    if (t >= 32.0) { mos = 1 + 15 * seg(t, 32.0, 32.4); TX = []; }
  } else if (t < 42.5) {
    shotMap(Math.min(t, 42.0));
    if (t < 32.8) { mos = 1 + 15 * (1 - seg(t, 32.4, 32.8)); }
    if (t >= 42.0) dk = .5;      // the silence: the frame holds, two palette steps down
  } else if (t < 51.4 + .3) {
    fx = shotRematch(Math.min(t, 51.4));
    if (t < 43.0) { mos = 1 + 15 * (1 - seg(t, 42.5, 43.0)); TX = []; }
    if (t >= 51.4) { mos = 1 + 15 * seg(t, 51.4, 51.7); TX = []; }
    if (fx.flash) wh = fx.flash;
  } else {
    shotSave(t);
    if (t < 52.0) mos = 1 + 15 * (1 - seg(t, 51.7, 52.0));
  }
  if (wh > 0) lut = whiten(lut, wh);
  if (dk > 0) lut = darken(lut, dk);
  out.present(fb, lut);
  if (sw > 0) swirl(out.u32, sw);
  if (mos > 1.5) mosaic(out.u32, mos);
  out.show();
  window._tx = TX;
}

// —— Opening: the hero lands on the day's calendar page ——
function shotCalendar(t) {
  const shake = t >= CAL.land && t < CAL.land + 8 / 24 ? [3, -3, 2, -2, 1, -1, 1, 0][Math.floor((t - CAL.land) * 24)] : 0;
  fb.gradV(0, 0, W, H, [C.skyN, C.skyN, C.fondo, C.skyA]);
  stars(fb, t * 4, 4, 300, 80, 23); moon(fb, 146, 74);
  farSkyline(fb, 0, 300, C.panel, 11, C.win);
  // calendar block (tear-off pad): bounce one pixel on the landing
  const bounce = t >= CAL.land && t < CAL.land + .15 ? 2 : 0;
  const x = 30 + shake, y = 112 + bounce, w = 120, h = 104;
  for (let k = 4; k >= 1; k--) { fb.rect(x + k, y + h - 6 + k * 2, w, 6, C.ink); fb.rect(x + k + 1, y + h - 6 + k * 2, w - 2, 5, k % 2 ? C.suave : C.crema); }
  fb.rect(x - 1, y - 1, w + 2, h + 2, C.ink);
  fb.rect(x, y, w, h, C.crema); fb.rect(x + w - 4, y, 4, h, C.suave);
  fb.rect(x, y, w, 22, C.mag); fb.rect(x, y + 20, w, 2, C.magD);
  for (let k = 0; k < 6; k++) { const rx = x + 12 + k * 19; fb.rect(rx, y - 5, 4, 9, C.ink); fb.rect(rx + 1, y - 4, 2, 7, C.lila); }
  const mes = D.mes, num = String(D.num), sem = D.semana;
  text(fb, mes, x + Math.round((w - textW(mes)) / 2), y + 8, C.crema, C.magD);
  text(fb, num, x + Math.round((w - textW(num, 6)) / 2), y + 32, C.fondo, null, 6);
  text(fb, sem, x + Math.round((w - textW(sem)) / 2), y + 84, C.alto, null);
  say('cal', `${mes} ${num} ${sem}`, [x, y, x + w, y + h]);
  // the page corner lifts with the impact
  if (t >= CAL.land && t < CAL.land + .5) { const u = Math.round(6 * (1 - seg(t, CAL.land, CAL.land + .5))); for (let k = 0; k < u; k++) fb.hline(x + w - u + k, x + w - 1, y + h - 1 - k, C.lila); }
  // hero: falls, lands with the knees bent, looks around
  const feetY = y - 4, hx = 90 + shake;
  if (t < CAL.land) {
    const u = seg(t, CAL.fall[0], CAL.fall[1]);
    hero(fb, hx, Math.round(lerp(-20, feetY, u * u)), { legs: 'hop', arms: 'up' });
    for (let k = 0; k < 3; k++) fb.vline(hx - 10 + k * 10, Math.round(lerp(-20, feetY, u * u)) - 70 - k * 6, Math.round(lerp(-20, feetY, u * u)) - 58, C.linea);
  } else {
    const crouch = t < CAL.land + .2;
    hero(fb, hx, feetY + (crouch ? 2 : 0), crouch ? { legs: 'hop', arms: 'down' } : { breath: Math.floor(t * 1.6) % 2 }, t >= CAL.look && t < CAL.zap);
    // dust puffs
    if (t < CAL.land + .45) { const u = seg(t, CAL.land, CAL.land + .45); for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const px = hx + s * (10 + u * 22 + k * 4), py = feetY - 2 - k * 2 - Math.round(u * 4); if (Math.floor(t * 12 + k) % 3) fb.rect(px, py, 2, 2, k ? C.suave : C.crema); } }
  }
  // the PICO's lightning cracks the sky before the cut into the battle
  if (t >= CAL.zap) bolt(fb, 20, 0, hx - 30, feetY - 20, seg(t, CAL.zap, CAL.cut - .2), Math.floor(t * 12));
  return { flash: t >= CAL.cut - .3 ? seg(t, CAL.cut - .3, CAL.cut) : 0 };
}
window.render = (t) => {
  if (t >= OPEN) { renderBody(t - OPEN); return; }
  TX = []; fb.clear(C.fondo);
  const r = shotCalendar(t);
  let lut = LUT.full; if (r.flash) lut = whiten(lut, r.flash);
  out.present(fb, lut); out.show(); window._tx = TX;
};
window.TEXTS = (t) => { window.render(t); return window._tx; };
window.READY = true;
