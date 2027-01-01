// Personal class progression. Only new origins opt in. Never infer lost skills from a veteran's level.
import { curSlot, player } from '../core/state.js';
import { toast, uiChanged } from '../core/events.js';

// The two returns may happen before this player lands a hit in a shared hunt. Keep
// their credit, then reveal consecutive actions together once the lesson is earned.
function count() {
  const p = curSlot?.progress;
  if (!p?.training) return 6;
  const level = player.level;
  if (!p.training.hit && level < 2) return 1;
  if (level < 3 && !p.story?.done?.ember1) return 2;
  if (level < 4 && !p.story?.done?.ember2) return 3;
  if (level < 6) return 4;
  return level < 8 ? 5 : 6;
}
export function learned(i) {
  return Number.isInteger(i) && i >= 0 && i < count();
}
export function nextSkill() {
  const n = count();
  return n === 6 ? -1 : n;
}
export function recordHit() {
  const training = curSlot.progress.training;
  if (!training || training.hit) return;
  training.hit = true;
  uiChanged('skills');
}
export function requirement(i) {
  switch (i) {
    case 1:
      return player.classId === 'hemomancer' ? 'Hit or heal with Orb or reach Lv 2' : 'Land a basic hit or reach level 2';
    case 2:
      return curSlot?.progress?.story?.done?.ember1 && !learned(1) ? requirement(1) : 'Finish Hale’s hunt or reach Lv 3';
    case 3:
      return curSlot?.progress?.story?.done?.ember2 && !learned(2) ? requirement(2) : 'Turn in Dry Wood or reach level 4';
    case 4:
      return 'Reach level 6';
    case 5:
      return 'Reach level 8';
    default:
      return '';
  }
}
export function canPerform(a) {
  if (a.type === 'cast') return a.slot === 0 || (learned(a.slot) && a.slot < 5);
  return a.type !== 'ultimate' || learned(5);
}
export function rejectLocked(a) {
  if (canPerform(a)) return false;
  if (a.moved && curSlot?.remote) player.tp = (player.tp || 0) + 1;
  const i = a.type === 'ultimate' ? 5 : a.slot;
  if (Number.isInteger(i) && i > 0 && (i < 5 || a.type === 'ultimate')) toast(requirement(i));
  return true;
}
