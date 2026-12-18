// Inventory art and talent branches. Each tree shares the spell used on the action bar.
import { arts, eligible, paths, spent, weaponType } from '../player/armory.js';
import { player, skills } from '../core/state.js';
import { classOf } from '../player/origins.js';
export const icon = (n, hue = 0) =>
  '<i aria-hidden="true" class="relicIcon" style="background-position:' +
  (n % 5) * 25 +
  '% ' +
  Math.floor(n / 5) * 25 +
  '%;filter:hue-rotate(' +
  hue +
  'deg)"></i>';
export function itemArt(it, slot = it.equipSlot) {
  const n =
    slot === 'mainhand'
      ? arts[weaponType(it)][2]
      : ({ head: 0, chest: 1, hands: 2, legs: 3, offhand: 4 }[slot] ??
        (it.tonic || it.id === 'item_potion_001' ? 12 : it.type === 'Currency' ? 14 : 13));
  const hue =
    it.equipSlot && it.rarity && it.rarity !== 'Common' && !it.weapon
      ? ({ Rare: 10, Epic: 68, Legendary: 159 }[it.rarity] || 0) + ((it.name?.length || 0) % 17)
      : n === 13 || it.tonic
        ? ((it.name?.length || 0) * 27) % 360
        : 0;
  return icon(n, hue);
}
const nodes = [
  [15, 17, 20],
  [16, 22, 21],
  [24, 23, 16],
  [18, 20, 21],
  [19, 21, 15],
];
export function talentRows() {
  const row = ['warrior', 'necromancer', 'mage', 'shadowstalker'].indexOf(player.classId);
  return skills
    .map((sk, i) => {
      const def = classOf(),
        pt = sk.points,
        paid = spent(sk);
      const main = def.talents[i]
        .map((label, j) => {
          const level = sk.talents[j];
          return (
            '<button data-talent="' +
            i +
            '" data-node="' +
            j +
            '" class="' +
            (level ? 'lit' : '') +
            '" ' +
            (pt <= 0 || level >= 3 ? 'disabled' : '') +
            '>' +
            icon(nodes[i][j]) +
            '<span>' +
            label +
            '<small>' +
            level +
            ' / 3</small></span></button>'
          );
        })
        .join('');
      const finals = paths[i]
        .map(([name, desc, n], k) => {
          const have = sk.path === k + 1,
            ok = eligible(sk, k + 1);
          return (
            '<button class="cap ' +
            (have ? 'lit' : '') +
            '" data-tree="' +
            i +
            '" data-path="' +
            (k + 1) +
            '" ' +
            (pt <= 0 || !ok ? 'disabled' : '') +
            ' title="' +
            (have ? 'Learned' : ok ? 'Costs one point' : 'Spend four points including both linked talents') +
            '">' +
            icon(n) +
            '<span>' +
            (have ? '✓ ' : '') +
            name +
            '<small>' +
            desc +
            '</small></span></button>'
          );
        })
        .join('');
      return (
        '<section class="branch"><header><i class="treeSpell" style="background-position:' +
        i * 25 +
        '% ' +
        (Math.max(0, row) * 100) / 3 +
        '%"></i><div><h3>' +
        sk.name +
        '</h3><small>Lv ' +
        sk.level +
        ' · ' +
        sk.xp +
        '/' +
        sk.next +
        ' XP</small><progress value="' +
        sk.xp +
        '" max="' +
        sk.next +
        '"></progress></div><b>' +
        pt +
        ' pt</b></header><div class="growth"><p>' +
        def.labels[i] +
        ' · ' +
        sk.cost +
        ' Ember · ' +
        sk.cd +
        's</p><div class="fork">' +
        main +
        '</div><div class="links"><i></i><i></i></div><div class="finals">' +
        finals +
        '</div></div><button class="refund" data-tree="' +
        i +
        '" data-path="0" ' +
        (!paid ? 'disabled' : '') +
        '>Reset</button></section>'
      );
    })
    .join('');
}
