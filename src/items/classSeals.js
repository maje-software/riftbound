// A hero owns one seal, kept through refunds and reforged in place even when awaiting a free bag slot.
import { refreshAppearance } from '../player/origins.js';
import { bag, curSlot, gear, player, state } from '../core/state.js';
import { NET } from '../core/session.js';
import { progress } from '../core/record.js';
import { gameSfx, toast, uiChanged } from '../core/events.js';
import { grantPattern } from './gear.js';
import { sealItem, sealPlan } from './sealPlans.js';
import { cannotRefund } from '../player/talents.js';
export { sealItem, sealPlan } from './sealPlans.js';

const mine = (it) => it?.classSeal === player.classId;
export function wornSeal() {
  return [gear.trinket, gear.trinket2].find(mine);
}
export function ownedSeal() {
  return wornSeal() || bag.find(mine) || progress().pendingItems?.find(mine);
}
function changed() {
  curSlot.privDirty = true;
  uiChanged('talents');
  uiChanged('gear');
  uiChanged('bag');
}
export function learnSeal(stage) {
  if (NET.role === 'guest' || ![1, 2, 3].includes(stage) || !sealPlan(player.classId)) return;
  const p = progress();
  const old = p.classSeal;
  let item = ownedSeal();
  if (item && old?.stage >= stage) return item;
  stage = Math.max(stage, old?.stage || 0);
  const plan = sealItem(player.classId, stage);
  if (!item) item = grantPattern(plan, plan.rarity);
  else if (stage === 3 && item.rarity !== 'Epic') {
    // The final cut adds two primary points. Keep the serial, sockets, enchants and baked attack / HP untouched.
    item.stats[plan.primary] = (item.stats[plan.primary] || 0) + 2;
    item.name = plan.name;
    item.rarity = plan.rarity;
    if (item === wornSeal()) refreshAppearance();
  }
  p.classSeal = { stage, cut: old?.cut || 0 };
  changed();
  gameSfx('forgeHigh');
  return item;
}
// Only change an engraving after the same combat lockout as a talent refund. Setting the cut is idempotent.
export function chooseSeal(cut) {
  const s = progress().classSeal;
  if (NET.role === 'guest' || state.dead || state.downed || !s || !state.talentsPaused) return;
  if (cut !== 'recover' && (s.stage < 2 || (cut !== 0 && cut !== 1) || s.cut === cut)) return;
  const why = cannotRefund('RECARVE');
  if (why) return toast(why);
  if (cut === 'recover') {
    if (!ownedSeal()) learnSeal(s.stage);
    return;
  }
  s.cut = cut;
  changed();
  gameSfx(cut ? 'forgeLow' : 'forgeHigh');
}
