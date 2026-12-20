// Per-avatar animation cues. A guest starts the animation when the confirmed cast arrives, never on a rejected input.
import { state, slotById } from '../core/state.js';

const acts = new WeakMap();
export function receiveCast(e) {
  if (!Number.isInteger(e.slot) || e.name === 'release') return;
  const a = slotById(e.pid)?.avatar;
  if (!a) return;
  acts.set(a, {
    at: state.time,
    slot: e.slot,
    aim: e.aim,
    impact: e.impact,
    weapon: e.weapon,
    finisher: e.finisher,
    close: e.close,
    tp: a.tp,
  });
}
export function castPose(actor, t) {
  const p = acts.get(actor);
  if (!p || actor.tp !== p.tp || actor.hp <= 0) return null;
  const age = t - p.at;
  if (age > 1.05 || age < -0.2) return null;
  return { ...p, age: Math.max(0, age) };
}
