// Surface entrances, interior layer order and the two keepers' telegraphs.
import { beam } from '../render/spellfront.js';
import { forecourt } from '../render/doorways.js';
import { state } from '../core/state.js';
import { terrainZ } from '../world/elevation.js';
import { wayhouseList } from '../world/wayhouses.js';
import { ctx as g, inView } from '../render/canvas.js';
import { art, at, circle, plate, line, tau, sat } from '../render/battlePaint.js';
import { drawCombat, drawParty } from '../render/actors.js';
import { openView } from '../render/effects.js';
import { wayhouseFloor, outsideMouth, outsideLantern } from '../render/wayhouseArt.js';
import { AFTERGLOW, runMarks, excursion } from './refuges.js';
export { refugeKeeper } from '../render/waykeepers.js';

export function refugeGates() {
  for (const { gate, colour } of wayhouseList) {
    if (!inView(gate.x, gate.y, 220)) continue;
    at(gate.x, gate.y - terrainZ(gate.x, gate.y), 1, 0, () => {
      circle(0, 0, 50, 22, colour + '34', 0, colour, 1.8);
      circle(0, 0, 43, 18, null, 0, colour + '9f', 1.4);
      for (let i = 0; i < 8; i++) {
        const a = (i * tau) / 8 + state.time * 0.55;
        circle(Math.cos(a) * 50, Math.sin(a) * 22, 2.5, 2.5, '#fff6d9');
      }
    });
  }
}
export function outsideWayhouses() {
  for (const { gate, name, tower, colour } of wayhouseList) {
    if (!inView(gate.x, gate.y, 430)) continue;
    at(0, -terrainZ(gate.x, gate.y), 1, 0, () => {
      at(gate.x, gate.y, 1, 0, () => forecourt(tower ? 'beacon' : 'briar', 294, colour));
      if (tower) outsideLantern(gate, state.time);
      else outsideMouth(gate, state.time);
      plate(name, gate.x, gate.y + (tower ? 52 : -175), colour);
    });
  }
}
function telegraph(h) {
  const f = sat(h.age / h.wait),
    hot = h.age >= h.wait,
    star = h.site === 'beacon',
    c = hot ? (star ? '#acffff' : '#dbff83') : '#ffa258',
    r = h.r,
    s = h.span;
  at(h.x, h.y, 1, h.angle, () => {
    if (hot) g.globalAlpha *= sat(1 - (h.age - h.wait) / AFTERGLOW);
    if (s) {
      beam(star ? 'tide' : 'thorn', -s, 2 * s, r, f, hot);
    } else {
      circle(0, 0, r, r, hot ? '#fbffbe8a' : '#ff532345', 0, c, 3);
      circle(0, 0, Math.max(2, r * (1 - f)), Math.max(2, r * (1 - f)), null, 0, '#fff4c7', 2);
      if (hot)
        for (let j = 0; j < 14; j++) {
          g.rotate(tau / 14);
          at(0, -r * 0.41, 1, 0.19, () => art('M-12 23L-7 -3L-12 -57L9 -33L12 11Z', c, '#ffffd6', 2));
        }
      if (star) {
        circle(0, -24, 7, 7, null, 0, c, 4);
        line(c, 4, 0, -17, 0, 21);
        line(c, 4, -13, -11, 13, -11);
        line(c, 4, -22, 4, -17, 14, 0, 21, 17, 14, 22, 4);
      } else
        for (let j = 0; j < 5; j++) {
          g.rotate(tau / 5);
          art('M0 -4Q-12 -12 0 -28Q10 -13 0 -4Z', c);
        }
    }
  });
}
export function drawRefuge(site) {
  openView(g);
  g.lineCap = g.lineJoin = 'round';
  wayhouseFloor(site, excursion);
  for (const h of runMarks) if (h.site === site.id) telegraph(h);
  drawCombat(inView);
  drawParty();
  g.restore();
}
