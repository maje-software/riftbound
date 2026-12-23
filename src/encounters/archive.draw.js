// Cathedral door, illuminated books and the attack geometry of the Last Witness.
import {beam} from '../render/spellfront.js';
import {forecourt} from '../render/doorways.js';
import { terrainZ } from '../world/elevation.js';
import { player, state } from '../core/state.js';
import { archive as a, archiveDoor, archiveExit, archivePoint, archiveSeals, archiveHall as room } from '../world/archive.js';
import { FALL, FAN, HUB, TOLL, TURN, sheltered, strokeAngle, tileDelay, tileHeight, tilePitch } from './archive.js';
import { ctx as g, inView } from '../render/canvas.js';
import { openView } from '../render/effects.js';
import { at, art, line, circle, shine, box, fade, plate, pearl, dusk, sat, still, tau } from '../render/battlePaint.js';
import { drawLocalDepth } from '../render/depth.js';
import { drawCombat, drawParty } from '../render/actors.js';
import { drawArchiveFloor, archiveObjects } from '../render/archiveHall.js';
import { drawWitness } from '../render/witness.js';

const { sin, cos, PI, hypot, atan2, asin } = Math;
const mint = '#6afee6',
  gold = '#f6bd64',
  danger = '#ff5e63',
  bone = '#ffe5ae',
  sky = '#b3a4ff';
function volume(p, title, ready, scale = 1) {
  if (!inView(p.x, p.y, 180)) return;
  const t = state.time,
    c = ready ? mint : gold;
  at(p.x, p.y, scale, 0, () => {
    circle(0, 4, 45, 20, '#111323aa', 0, c, 1.5);
    art(
      'M-25 0L-26 -8L-13 -14L-11 -42L-21 -48L21 -48L11 -42L13 -14L26 -8L25 0L0 8Z',
      fade(-26, 0, 26, 2, dusk, '#99704d', dusk),
      bone,
    );
    line(gold, 2, -24, -6, 0, 1, 24, -6);
    shine(0, -60, 77, c + '70');
    at(0, -55 + sin(t * 2.5 + p.x) * 4, 1, 0, () => {
      for (const i of [-1, 1]) {
        g.save();
        g.scale(i, 1);
        art('M0 -8L27 -13L35 10L0 18Z', '#812d3a', gold, 3);
        art('M0 -7Q8 -16 25 -16L32 7Q11 6 0 15Z', fade(0, 0, 27, 0, '#b0764d', pearl, '#fff6ce'), bronze);
        for (let j = 0; j < 5; j++) line('#925748', 1.2, 5, -7 + j * 4, 20 + j * 1.4, -10 + j * 4);
        g.restore();
      }
      art('M0 -44L9 -28L0 -14L-9 -28Z', dusk, c, 2);
      art('M0 -39L5 -28L0 -20L-5 -28Z', c);
    });
    for (let j = 0; j < 14; j++) {
      const u = (t * 0.44 + j * 0.173) % 1;
      circle(sin(j * 42) * 37, -33 - u * 82, 1, 3, c, u);
    }
  });
  plate(title, p.x, p.y - 126 * scale, ready ? mint : pearl);
}
const bronze = '#865132';
function doorway(p, caption, k = 1) {
  if (!inView(p.x, p.y, 265)) return;
  const t = state.time;
  at(p.x, p.y, k, 0, () => {
    circle(0, 1, 99, 34, '#0d111fcc', 0, gold, 3);
    art(
      'M-75 1L-75 -109Q-71 -156 0 -211Q71 -156 75 -109L75 1Q0 -19 -75 1Z',
      fade(-62, 0, 59, 0, '#42637b', '#0f172c', '#305273'),
      dusk,
      5,
    );
    art(
      'M-60 0L-60 -98Q-59 -148 0 -193Q59 -148 60 -98V0Q0 -22 -60 0Z',
      fade(0, -161, 0, 0, dusk, '#0e4d5c', '#32b0b0', mint),
      gold,
      3,
    );
    for (const s of [-1, 1]) {
      g.save();
      g.scale(s, 1);
      art(
        'M57 1L52 -11L62 -28L60 -120L52 -135L78 -179L92 -129L82 -113L84 -32L95 -11L96 6Z',
        fade(52, 0, 91, 0, dusk, '#768899', '#1d2843', dusk),
        bone,
      );
      art('M56 -130L77 -170L90 -133L75 -110Z', dusk, gold, 2);
      art('M64 -132L77 -158L82 -132L75 -119Z', mint);
      line(gold, 3, 60, -32, 83, -36, 91, -20, 54, -16);
      line(bone, 2, 74, -100, 73, -39);
      art('M0 -216Q70 -177 72 -154Q44 -170 0 -184Z', dusk, gold);
      g.restore();
    }
    for (let i = 0; i < 33; i++) {
      const u = (t * 0.3 + i * 0.173) % 1;
      circle(47 * sin(i * 34.4) * (1 - u * 0.68), -u * 150 - 7, 1.4, 6, mint);
    }
    circle(0, -187, 24, 24, dusk, 0, bone, 2);
    art('M-11 -200L11 -200L-11 -174L11 -174Z', mint, bone);
    shine(0, -35, 88, '#6afee68b');
    circle(0, 0, 52, 17, null, 0, mint, 2);
  });
  plate(caption, p.x, p.y - 239 * k, pearl);
}
export function drawArchiveDoor(){
  const point={x:archiveDoor.x,y:archiveDoor.y-terrainZ(archiveDoor.x,archiveDoor.y)};
  if(!inView(point.x,point.y,580))return;
  at(point.x,point.y,1,0,()=>forecourt('archive',420,mint));
  doorway(point,'HOLLOW ARCHIVE · MYTHIC',1.45);
}

function pathOfRoom() {
  g.beginPath();
  for (const [x, y] of room.outline) g.lineTo(x + room.x, y + room.y);
  g.closePath();
  g.clip();
  g.beginPath();
  g.rect(room.x - 1200, room.y - 820, 2400, 820 + room.seal);
  g.clip();
}
function redLine(angle,h,t) {
  at(0,0,1,angle,()=>beam('archive',-2320,4640,h.r,sat(h.age/h.wait),t>=0));
}
function eye(h, live) {
  box(-2048, -1690, 4096, 3400, live ? '#ff947885' : '#bf194239');
  for (const [x, y] of room.pillars) {
    const u = x + room.x - h.x,
      v = y + room.y - h.y,
      d = hypot(u, v),
      theta = atan2(v, u);
    const half = asin(room.pillarR / d),
      l = d * cos(half);
    const startX = l * cos(half),
      startY = l * sin(half),
      w = 1800 * sin(half);
    at(0, 0, 1, theta, () => {
      g.beginPath();
      g.moveTo(startX, -startY);
      g.lineTo(1800 * cos(half), -w);
      g.lineTo(1800 * cos(half), w);
      g.lineTo(startX, startY);
      g.fillStyle = '#0c7768c9';
      g.fill();
      g.strokeStyle = mint;
      g.lineWidth = 3;
      g.stroke();
      for (let i = d + 80; i < d + 375; i += 32) line(mint, 2, i - 10, -10, i, 0, i - 10, 10);
    });
  }
  for (let j = 0; j < 52; j++) {
    const angle = (tau * j) / 52;
    const r = (state.time * 374 + j * 136) % 1120;
    const p = { x: h.x + cos(angle) * r, y: h.y + sin(angle) * r };
    if (!sheltered(h, p))
      line(
        live ? '#fff3bc' : '#ff765eaa',
        live ? 6 : 2,
        cos(angle) * r,
        sin(angle) * r,
        cos(angle) * (r + 55),
        sin(angle) * (r + 55),
      );
  }
}
// A slab of the floor that turns, painted once: warned, or burning (its spines and arrow then move).
const SLAB = [120, 80, 40]; // the size of its picture
function slab(k, fill, heart) {
  art('M-55 -27 L-47 -36 H47 L55 -27 V27 L47 36 H-47 L-55 27Z', fill, k, 1.8);
  for (const side of [-1, 1]) line(gold, 1, side * 19, -25, side * 19, 25);
  art('M0 -20L10 -1L0 18L-10 -1Z', heart, gold, 2);
}
// Brass spines unlace and expose the script underneath the slab.
function spines(k, step) {
  for (const side of [-1, 1]) {
    const v = side * (26 + step);
    line(k, 2, v, -22, v + 9 * side, -22, v + 15 * side, -16, v + 15 * side, 16, v + 9 * side, 22, v, 22);
  }
  artJump(-step * 0.66);
}
function turning(h) {
  for(let i=-10;i<10;i++){
    const dt=h.age-tileDelay(h,i);
    if(dt< -1.24||dt>.54)continue;
    const live=dt>=0&&dt<.34;
    for(let j=-11;j<10;j++){
      const x=(i+.5)*tilePitch,y=(j+.5)*tileHeight;
      if((i+j+h.parity)%2!==0||!inView(x+h.x,y+h.y,96))continue;
      at(x,y,1,0,()=>{
        const f=dt<0?sat(1+dt/1.24):sat((.54-dt)*5);
        g.globalAlpha*=f;
        if (live) {
          still('archive slab lit', ...SLAB, () => slab(bone, '#ea8132dc', bone));
          spines(bone, sin((PI * dt) / 0.34) * 14);
        } else
          still('archive slab', ...SLAB, () => {
            slab(danger, '#cc295048', '#301832');
            spines(danger, 0);
          });
      });
    }
  }
}
function redact(h,t){
  at(0,0,1,h.vertical?0:PI/2,()=>{
    const reach=h.r+Math.max(0,-t)*206;
    for(const sign of [-1,1]){
      g.save();g.scale(sign,1);
      box(h.r,-1780,2420,3560,t>=0?'#ff584a80':'#9c184632');
      box(reach,-1780,83,3560,fade(reach,0,reach+83,0,t>=0?'#fffad0':'#ff9351','#ef394268','#44092900'));
      line(mint,3,h.r,-1780,h.r,1780);
      for(let i=-15;i<=15;i++){
        const y=i*96;
        line(gold,2,reach+14,y-13,reach+4,y,reach+14,y+13);
        line(mint,2,h.r-12,y,h.r,y-7,h.r,y+7,h.r-12,y);
      }
      g.restore();
    }
  });
}
function artJump(y) {
  line(bone, 3, -7, y + 3, 0, y - 5, 7, y + 3);
}
function hazard(h, first) {
  const t = h.age - h.wait,
    live = t >= 0,
    core = live ? '#fffed6' : '#ffcede',
    c = live ? '#ffeb89' : danger;
  const fill = live ? '#ff8043c9' : '#f3274c48';
  if (['stroke', 'blades', 'wave'].includes(h.type) && t < -0.74 && h !== first) return;
  at(h.x, h.y, 1, 0, () => {
    if (live) g.globalAlpha *= sat((h.life - t) * 9);
    else if (h !== first && h.type !== 'ward') g.globalAlpha *= 0.54;
    switch (h.type) {
      case 'margin':
        if (t>=-1.62) redact(h,t);
        return;
      case 'tiles':
        return turning(h);
      case 'erase':
        box(-2200, -1850, 4400, 3700, live ? '#fffad6aa' : '#ff3c3366');
        break;
      case 'eye':
        return eye(h, live);
      case 'impact':
      case 'ink':
        circle(0, 0, h.r, h.r, fill, 0, c, 3);
        circle(0, 0, h.r * sat(1 + t / h.wait), h.r * sat(1 + t / h.wait), fill, 0, core, 2);
        for (let i = 0; i < 8; i++) at(0, 0, 1, (PI / 4) * i, () => line(core, 2, -10, -h.r, 0, -h.r + 14, 10, -h.r));
        if (live) shine(0, 0, h.r * 1.4, '#fffecab1');
        break;
      case 'stroke':
        return redLine(h.angle, h, t);
      case 'hands':
        for (let i = 0; i < 2; i++) redLine(strokeAngle(h, t) + (PI / 2) * i, h, t);
        circle(0, 0, HUB, HUB, '#32185040', 0, gold, 1);
        break;
      case 'blades': {
        const w = (2 * asin(FAN.edge)) / h.count;
        for (let i = 0; i < h.count; i++) {
          const ang = h.angle + (i * tau) / h.count;
          g.beginPath();
          g.arc(0, 0, 1890, ang - w, ang + w);
          g.arc(0, 0, FAN.inner, ang + w, ang - w, true);
          g.closePath();
          g.fillStyle = fill;
          g.fill();
          g.strokeStyle = c;
          g.lineWidth = live ? 5 : 2;
          g.stroke();
        }
        circle(0, 0, FAN.inner, FAN.inner, null, 0, mint, 2);
        break;
      }
      case 'wave': {
        const r = live ? t * h.speed : 40 + 50 * sat(-t);
        circle(0, 0, r, r, null, 0, '#ffa32681', live ? TOLL * 2 : 6);
        circle(0, 0, r, r, null, 0, '#fff6b2', 3);
        for (let j = 0; j < 24; j++) at(0, 0, 1, (j * tau) / 24, () => artJump(-r));
        break;
      }
      case 'ward': {
        const colour = h === first ? mint : sky;
        circle(0, 0, h.r, h.r, h === first ? '#19c5a69e' : '#6943a937', 0, colour, h === first ? 5 : 2);
        circle(0, 0, h.r * sat(1 + t / h.wait), h.r * sat(1 + t / h.wait), null, 0, pearl, 2);
        plate('WARD ' + h.index, 0, -40, colour);
        break;
      }
    }
  });
}
function guide(p, caption, c) {
  const dx = p.x - player.x,
    dy = p.y - player.y;
  if (hypot(dx, dy) > 65) {
    at(player.x, player.y, 1, atan2(dy, dx), () => {
      art('M55 -11L79 0L55 11L61 0Z', c, dusk, 2);
      art('M46 -7L53 0L46 7', null, c, 2);
    });
  }
  plate(caption, player.x, player.y + 57, c);
}
function advice(first) {
  if (!first) {
    if (a.mode === 'ready') {
      const left = archiveSeals.filter((_, i) => !(a.seals & (1 << i)));
      const p = left.length ? closest(left) : room;
      if (hypot(p.x - player.x, p.y - player.y) > 145)
        guide(p, p === room ? 'Central lectern' : p.x < room.x ? 'West volume' : 'East volume', bone);
    }
    return;
  }
  const seconds = (first.wait - first.age).toFixed(1);
  if (first.type === 'eye') {
    if (sheltered(first, player)) plate('IN COVER · ' + seconds, player.x, player.y + 56, mint);
    else
      guide(closest(room.pillars.map(([x, y]) => archivePoint(x * 1.18, y * 1.18 + 20))), 'BEHIND A PILLAR · ' + seconds, mint);
  } else if (first.type === 'ward') {
    const safe = hypot(player.x - first.x, player.y - first.y) <= first.r;
    if (safe) plate('HOLD · ' + seconds, player.x, player.y + 56, mint);
    else guide(first, 'WARD ' + first.index + ' · ' + seconds, mint);
  }
}
const closest = (points) =>
  points.reduce((a, b) => (hypot(b.x - player.x, b.y - player.y) < hypot(a.x - player.x, a.y - player.y) ? b : a));
export function drawArchiveScene() {
  openView(g);
  drawArchiveFloor(room, a.phase);
  doorway(archiveExit, 'SALT CATHEDRAL', 0.66);
  const first = a.marks.find((h) => h.wait > h.age);
  if (a.mode === 'ready') archiveSeals.forEach((p, i) => volume(p, i ? 'THE LAST HOUR' : 'THE FIRST HOUR', a.seals & (1 << i)));
  if (a.mode === 'ready' || a.mode === 'cleared')
    volume(archivePoint(0, 20), a.mode === 'cleared' ? 'RETURN TO SALT CATHEDRAL' : 'THE LAST WITNESS', a.seals === 3, 1.16);
  if (a.mode === 'fight' || a.mode === 'turn') {
    const y = room.y + room.seal;
    box(room.x - 304, y - 10, 608, 20, '#89113ac7');
    for (let j = 0; j < 35; j++)
      line(danger, 3, room.x - 298 + 17 * j, y, room.x - 298 + 17 * j, y - 30 - 21 * sin(state.time * 4 + j));
  }
  g.save();
  pathOfRoom();
  for (const h of a.marks) hazard(h, first);
  g.restore();
  drawLocalDepth((enqueue) => archiveObjects(room, a.phase, enqueue));
  if (a.mode === 'turn' || a.mode === 'fall') {
    const gone = sat(1 - a.clock / (a.mode === 'turn' ? TURN : FALL));
    drawWitness({ x: a.deathX, y: a.deathY, phase: a.phase, wind: 0, pace: 1 }, gone);
  }
  drawCombat(inView);
  drawParty();
  advice(first);
  g.restore();
}
