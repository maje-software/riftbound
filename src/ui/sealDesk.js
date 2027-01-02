// Change the active engraving beside the talent trees. The host confirms every change and equipment swap.
import './sealDesk.css';
import { bag, gear, player } from '../core/state.js';
import { progress } from '../core/record.js';
import { queueAction } from '../core/actions.js';
import { ownedSeal, wornSeal } from '../items/classSeals.js';
import { sealItem, engraving, sealPlan } from '../items/sealPlans.js';
import { signature } from '../player/signatures.js';
import { itemArt } from './icons.js';
import { safe } from './html.js';
import { prettyKey } from './bindings.js';

function sockets(it) {
  if (!it) return '<button data-carve="recover">Recover seal</button>';
  if (it === wornSeal()) return '<small class="wornSeal">◆ Equipped</small>';
  if (!bag.includes(it)) return '<small>Held · Make room in your bag</small>';
  const slots = !gear.trinket ? ['trinket'] : !gear.trinket2 ? ['trinket2'] : ['trinket', 'trinket2'];
  return slots
    .map((key) => {
      const action = gear[key] ? 'Replace ' + gear[key].name : 'Equip seal';
      return '<button data-socket-seal="' + key + '">' + safe(action) + '</button>';
    })
    .join('');
}
export function sealDesk() {
  const record = progress().classSeal;
  const id = player.classId;
  if (!record || !sealPlan(id)) return '';
  const item = ownedSeal();
  const view = item || sealItem(id, record.stage);
  const sig = signature();
  const trigger = sig ? prettyKey('v') + ' · ' + sig.art.name : 'Learn a talent to unlock your signature';
  const cards = [0, 1]
    .map((i) => {
      const { title, text } = engraving(id, record.stage, i);
      const locked = i === 1 && record.stage < 2;
      const current = record.cut === i;
      const label = locked ? 'Trial II · Lv 20' : current ? '◆ Selected' : 'Select';
      return (
        '<button class="cutOption" data-carve="' +
        i +
        '" aria-pressed="' +
        current +
        '"' +
        (current || locked ? ' disabled' : '') +
        '><span><b>' +
        safe(title) +
        '</b><small>' +
        label +
        '</small></span>' +
        safe(text) +
        '</button>'
      );
    })
    .join('');
  return (
    '<section class="sealDesk" style="--cut:' +
    sealPlan(id).tint +
    '">' +
    '<div class="sealStamp">' +
    itemArt(view) +
    '<div><strong>' +
    safe(view.name) +
    '</strong>' +
    '<div>' +
    safe(trigger) +
    '</div><div class="sealSockets">' +
    sockets(item) +
    '</div></div></div>' +
    cards +
    '<small class="sealHelp">Equip in either trinket slot. Your signature triggers the selected cut. Change it freely outside combat.' +
    (record.stage === 3 ? ' Both cuts tempered.' : ' Trial III at level 27 strengthens both.') +
    '</small></section>'
  );
}
export function selectCut(button) {
  const slot = button.dataset.socketSeal;
  if (slot) {
    const item = ownedSeal();
    const index = bag.indexOf(item);
    if (index >= 0) queueAction({ type: 'equip', index, id: item.id, slot });
  } else {
    const choice = button.dataset.carve;
    queueAction({ type: 'chooseSeal', cut: choice === 'recover' ? choice : Number(choice) });
  }
}
