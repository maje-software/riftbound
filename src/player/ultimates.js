// Each class has its own ultimate, and all share one recovery time. No cost in Ember.
import { rejectLocked } from './training.js';
import { elementHit } from '../combat/elements.js';
import { smashArea } from '../world/breakables.js';
import { cue } from './cues.js';
import { canReach, heightOf } from '../combat/altitude.js';
import { curSlot, state, player as a } from '../core/state.js';
import { burst, toast } from '../core/events.js';
import { protect } from './damage.js';
import { receiveHealing } from './healing.js';
import { mayCast } from './ready.js';
import { beginCast } from './mounts.js';
import { summon } from './minions.js';
import { aimPoint, foesNear, flashFx, slow, stun, poison } from './strike.js';
import { startEclipse } from './abilities/hemomancer.js';
// Seconds until it is ready again.
export const ULTIMATE_CD = 60;
export const ultimates = {
  warrior: { name: 'Earthbreaker', text: 'Shatter Rime, stun for 3s and gain a barrier worth 35% health.', color: '#ff9638' },
  necromancer: { name: 'The Unburied', text: 'Raise five skeletal champions for 15s and drain nearby souls.', color: '#43ffbd' },
  mage: {
    name: 'Astral Collapse',
    text: 'Detonate three expanding stars at your cursor. Each pulse slows, scorches and melts Rime.',
    color: '#81caff',
  },
  shadowstalker: {
    name: 'Midnight Requiem',
    text: 'Cut up to eight enemies, poison them for 6s and vanish for 4s.',
    color: '#cd8bff',
  },
  hemomancer: {
    name: 'Blood Eclipse',
    text: '9s of healing rain, 30% damage resistance, 45% stronger healing and a final wave. Drenches foes.',
    color: '#ff224f',
  },
  ranger: {
    name: 'Storm of Talons',
    text: 'Call five lightning volleys and a hunting wolf for 12s. Arcs between wet foes.',
    color: '#ccf99c',
  },
};

export function endField() {
  curSlot.ultimateField = null;
}
export function ultimate() {
  if (!mayCast() || rejectLocked({ type: 'ultimate' }) || a.ultReady > state.time) return;
  const id = a.classId || 'warrior',
    { name, color } = ultimates[id],
    d = a.shotDamage,
    spot = id === 'mage' || id === 'ranger' ? aimPoint(540) : null;
  if (spot && !canReach(a, spot)) return toast('TERRAIN BLOCKS THE CAST');
  a.ultReady = state.time + ULTIMATE_CD;
  a.foughtAt = state.time;
  beginCast();
  if (id === 'hemomancer') startEclipse();
  else if (spot) {
    curSlot.ultimateField = { ...spot, id, color, d, count: id === 'mage' ? 3 : 5, next: state.time };
    if (id === 'ranger') summon('wolf', 'talons', 1, 12, d * 0.38, 4);
  } else {
    const foes = foesNear(a.x, a.y, 370, false).slice(0, 8);
    if (id === 'warrior') {
      smashArea(a, 300, 5);
      a.barrier = a.max * 0.35;
      a.barrierUntil = state.time + 9;
    }
    if (id === 'necromancer') {
      summon('skeleton', 'unburied', 5, 15, d * 0.25, 9);
      receiveHealing(a.max * 0.055 * foes.length);
    }
    if (id === 'shadowstalker') {
      protect(1.4);
      a.stealthUntil = state.time + 4;
      a.opener = true;
    }
    const cast = {};
    for (const e of foes) {
      if (id === 'warrior') stun(e, 3);
      if (id === 'shadowstalker') poison(e, d * 0.46, 6);
      const look = id === 'shadowstalker' ? 'shade' : 'bolt';
      flashFx('fork', a.x, a.y, 450, 0.65, { color, look, dx: e.x - a.x, dy: e.y - a.y, endZ: heightOf(e) });
      const amount = d * (id === 'warrior' ? 4.8 : id === 'necromancer' ? 2.3 : 4);
      elementHit(e, amount, 0, id === 'warrior' ? 'impact' : null, 'ult', cast);
    }
  }
  flashFx('crest', a.x, a.y, 355, 1, { color, mark: id });
  burst(a.x, a.y, color, 56);
  cue(7);
  toast(name.toUpperCase());
}
export function tickUltimate() {
  const field = curSlot.ultimateField;
  if (!field || state.time < field.next) return;
  const { id, color, x, y, d, count } = field,
    r = id === 'mage' ? 315 - 45 * count : 220;
  smashArea(field, r, 2, id === 'mage');
  const cast = {};
  for (const e of foesNear(x, y, r, false, field)) {
    slow(e, 1.6);
    elementHit(e, d * (id === 'mage' ? 2.5 : 1.35), 0, id === 'mage' ? 'fire' : 'lightning', 'ult', cast);
  }
  flashFx('crest', x, y, r, 0.75, { mark: id, color, z: field.z });
  burst(x, y, color, 26);
  for (let i = -2; i <= 2; i++)
    flashFx('fork', x + i * 65, y - 330, 510, 0.37, {
      color,
      z: field.z,
      endZ: field.z,
      dx: id === 'mage' ? -i * 65 : -75,
      dy: 330,
    });
  field.next += 0.66;
  if (--field.count <= 0) endField();
}
