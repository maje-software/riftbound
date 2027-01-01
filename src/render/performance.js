// Per-avatar animation cues. A guest starts the animation when the confirmed cast arrives, never on a rejected input.
import { state, slotById } from '../core/state.js';
import { wakeDuration } from './afterglow.js';

const acts = new WeakMap();
export function receiveCast(e) {
  if (!Number.isInteger(e.slot)) return;
  const a = slotById(e.pid)?.avatar;
  if (!a) return;
  const previous = acts.get(a);
  if (e.name === 'release') {
    // A rider can move across the target during the draw. Turn the nocked bow
    // onto its final ray without restarting the animation or replacing a newer cast.
    const draw = previous?.current;
    if (draw?.slot === 0 && draw.tp === a.tp) draw.aim = e.aim;
    return;
  }
  const current = {
    at: state.time,
    slot: e.slot,
    aim: e.aim,
    impact: e.impact,
    weapon: e.weapon,
    finisher: e.finisher,
    close: e.close,
    tp: a.tp,
  };
  // A held attack can land in the very same tick as a skill. Keep both clocks
  // advancing from their confirmations. A new skill always takes priority.
  const skill = e.slot === 0 ? previous?.skill : current;
  acts.set(a, { current, skill: skill?.tp === a.tp && skill?.at <= current.at ? skill : null });
}
export function castPose(actor, t) {
  const act = acts.get(actor);
  if (!act) return null;
  const { current, skill } = act;
  const age = t - current.at;
  if (actor.tp !== current.tp || actor.hp <= 0 || age > 1.05 || age < -0.2) {
    acts.delete(actor);
    return null;
  }
  const pose = { ...current, age: Math.max(0, age) };
  if (skill && skill !== current && t - skill.at < wakeDuration(actor.classId, skill.slot)) {
    pose.skill = { ...skill, age: Math.max(0, t - skill.at) };
  }
  return pose;
}
