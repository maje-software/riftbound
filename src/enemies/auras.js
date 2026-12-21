// Only active enemies project these curses. Each pulse locks onto the ground so it can be outrun.
import { NET } from '../core/session.js';
import { spawnHazard } from '../combat/hazards.js';
import { closeEnough } from '../combat/altitude.js';
import { forEachHittable } from '../core/party.js';
import { player, state } from '../core/state.js';
import { burst, gameSfx } from '../core/events.js';
import { jumpHeight } from '../world/air.js';
export const afflictions = {
  whiteout: {
    name: 'Hoarfrost',
    art: 'mage/1',
    colour: '#66dcff',
    radius: 148,
    duration: 2.8,
    info: 'Movement slowed by 20%. Jump the blue pulse or leave the circle.',
  },
  sunder: {
    name: 'Splintered Guard',
    art: 'defense',
    colour: '#ffb65d',
    radius: 101,
    duration: 4,
    info: 'You take 10% more damage. Step away from the broken shields before they close.',
  },
  blight: {
    name: 'Spore Fever',
    art: 'bleed',
    colour: '#b1eb58',
    radius: 141,
    duration: 4,
    info: 'Ember regenerates 35% slower. Jump the pulse or leave the spores.',
  },
  scorch: {
    name: 'Cinderbrand',
    art: 'dmg',
    colour: '#ff7861',
    radius: 123,
    duration: 3.5,
    info: 'Skills 2–5 cost 25% more Ember. Your basic attack costs the usual amount.',
  },
};
const schools = {
  snowblind: 'whiteout',
  thornstag: 'whiteout',
  goldhorn: 'sunder',
  boneguard: 'sunder',
  oldspore: 'blight',
  bogmother: 'blight',
  demonArcher: 'scorch',
  cinderking: 'scorch',
};
const telegraph = 1.24;
export const auraPulses = [];
export function clearPulses(enemies) {
  auraPulses.length = 0;
  for (const e of enemies)
    if (e.pulse || e.nextPulse) {
      e.pulse = null;
      e.nextPulse = 0;
    }
}
function cancel(e) {
  const i = auraPulses.indexOf(e.pulse);
  if (i >= 0) auraPulses.splice(i, 1);
  e.pulse = null;
}
export function auraStep(e) {
  const id = schools[e.kind === 'elite' ? e.type : e.kind];
  if (!id) return;
  const now = state.time;
  if (e.hp <= 0 || e.ai?.state !== 'combat' || e.friend || e.stun > 0) {
    if (e.pulse) cancel(e);
    if (e.nextPulse) e.nextPulse = 0;
    return;
  }
  if (!e.nextPulse) e.nextPulse = now + 0.65 + ((e.seed || 0) % 1.4);
  if (e.pulse && now >= e.pulse.at) {
    e.pulse = null;
    e.nextPulse = now + 5.25;
  }
  if (!e.pulse && now >= e.nextPulse) {
    e.pulse = spawnHazard({ id, x: e.x, y: e.y, z: e.z, surfaceId: e.surfaceId, at: now + telegraph });
    auraPulses.push(e.pulse);
  }
}
function applyPulse(q) {
  const a = afflictions[q.id],
    end = q.at + a.duration;
  if (player[q.id] >= end) return;
  if (!(player[q.id] > state.time)) gameSfx('cursePulse');
  player[q.id] = end;
  burst(player.x, player.y, a.colour, 8);
}
// As with damaging marks, guests judge the dodge on their own screen.
// Reports identify a recent host pulse. Only the host sets its strength and duration.
export function confirmPulse(hid) {
  const q = auraPulses.find((h) => h.hid === hid);
  if (!q || state.dead || player.godMode || Math.abs(q.at - state.time) > 0.75) return;
  if (Math.hypot(q.x - player.x, q.y - player.y) > afflictions[q.id].radius + 300) return;
  applyPulse(q);
}
const resolved = new WeakSet();
export function tickPulses() {
  for (let i = auraPulses.length - 1; i >= 0; i--) {
    const q = auraPulses[i],
      age = state.time - q.at;
    if (age > 0.75) {
      auraPulses.splice(i, 1);
      continue;
    }
    if (age < 0 || resolved.has(q)) continue;
    resolved.add(q);
    if (age > 0.16) continue;
    const a = afflictions[q.id];
    burst(q.x, q.y, a.colour, 11);
    forEachHittable(() => {
      if (
        player.inv > 0 ||
        player.godMode ||
        player.stealthUntil > state.time ||
        player.fallT ||
        player.alt > 0 ||
        jumpHeight(player) > 10 ||
        !closeEnough(q, player, a.radius, 'area')
      )
        return;
      if (NET.role === 'guest') NET.conn.send({ k: 'aura', hid: q.hid }, 'host');
      applyPulse(q);
    });
  }
}
export const emberRate = (p, t) => (p.blight > t ? 0.65 : 1);
export const brandCost = (p, t) => (p.scorch > t ? 1.25 : 1);
export const frostRate = (p, t) => Math.min(p.slowFor > 0 ? p.slowTo : 1, p.whiteout > t ? 0.8 : 1);
export const vulnerability = (p, t) => (p.sunder > t ? 1.1 : 1);
export const pulseRatio = (at) => Math.max(0, Math.min(1, 1 - (at - state.time) / telegraph));
