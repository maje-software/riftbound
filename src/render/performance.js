// Per-avatar animation cues. A guest starts the animation when the confirmed cast arrives, never on a rejected input.
import { state, slotById } from '../core/state.js';

const acts = new WeakMap();
export function receiveCast(e) {
  if (!Number.isInteger(e.slot)) return;
  const a = slotById(e.pid)?.avatar;
  if (!a) return;
  if (e.name === 'release') {
    // A rider can move across the target during the draw. Turn the nocked bow
    // onto its final ray without restarting the animation or replacing a newer cast.
    const draw = acts.get(a);
    if (draw?.slot === 0 && draw.tp === a.tp) draw.aim = e.aim;
    return;
  }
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
