// sheet.js — model sheet: hero poses, walk cycle, portrait, boss, appliances, palette, font (?sheet=1)
import { FB, C, LUT, NPAL, makeOut } from './px.js';
import { hero, portrait, boss, ICON, heroMini, moon, sun } from './sprites.js';
import { text } from './font.js';

const fb = new FB(), out = makeOut(document.getElementById('c'));
window.DUR = 1;
window.render = () => {
  fb.clear(C.fondo);
  text(fb, 'HÉROE', 4, 4, C.crema, C.ink);
  const poses = [{}, { legs: 'w0' }, { legs: 'w1' }, { legs: 'w2' }, { legs: 'hop' }, { arms: 'fwd' }, { arms: 'up', face: 'joy' }, { face: 'hurt' }, { arms: 'guard' }];
  poses.forEach((p, i) => hero(fb, 12 + (i % 5) * 34, 48 + Math.floor(i / 5) * 34, p));
  hero(fb, 148, 82, { arms: 'fwd' }, true);
  portrait(fb, 4, 92); heroMini(fb, 40, 112);
  boss(fb, 120, 190, 0.3);
  fb.blit(ICON.lavadora, 4, 124); fb.blit(ICON.horno, 24, 124); fb.blit(ICON.lavavajillas, 44, 124);
  moon(fb, 20, 160); sun(fb, 50, 160);
  for (let i = 0; i < NPAL; i++) fb.rect(4 + (i % 19) * 9, 200 + Math.floor(i / 19) * 9, 8, 8, i);
  text(fb, 'Hora más barata: 03:00', 4, 224, C.crema, C.ink);
  text(fb, '¡Pico! ¿Cuándo? 0,150 €/kWh', 4, 236, C.cian, C.ink);
  text(fb, 'ÁÉÍÓÚ Ñ ñ áéíóú PLAN DEL DÍA', 4, 250, C.ambar, C.ink);
  text(fb, 'LAVADORA LAVAVAJILLAS HORNO', 4, 262, C.mag, C.ink);
  out.present(fb, LUT.full); out.show();
};
window.READY = true;
