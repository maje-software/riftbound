// Personal harvesting experience. Only the authority calls practise after consuming a natural resource.
import { progress } from '../core/record.js';
import { toast } from '../core/events.js';

const goals = [0, 6, 18, 40];
const names = ['Novice', 'Apprentice', 'Expert', 'Master'];

export function tradeSkill(op) {
  const timber = op === 'axe';
  const key = timber ? 'woodcutting' : 'miningSkill';
  const count = Math.min(40, Math.max(0, progress()[key] | 0));
  const rank = goals.findLastIndex((n) => count >= n);
  const name = timber ? 'Woodcutting' : 'Mining';
  const next = goals[rank + 1];
  const title = name + ' · ' + names[rank] + (next ? ' ' + count + '/' + next : '');
  return { key, count, rank, title, name };
}

export function yieldBonus(op, base) {
  const { rank } = tradeSkill(op);
  const extra = {};
  if (rank) {
    if (base.wood) extra.wood = rank;
    else if (base.stone) extra.stone = rank;
    if (base.crystal && rank >= 2) extra.crystal = 1;
    if (base.iron && rank === 3) extra.iron = 1;
  }
  return extra;
}

export function practise(op) {
  const { key, count, name } = tradeSkill(op);
  if (count >= 40) return '';
  progress()[key] = count + 1;
  if (goals.includes(count + 1)) {
    const { rank, title } = tradeSkill(op);
    toast(
      title +
        (op === 'axe'
          ? ' · +' + rank + ' wood' + (rank >= 2 ? ' · Stronger swings' : '')
          : ' · +' +
            rank +
            ' stone' +
            (rank === 1 ? ' · Ore survey' : '') +
            (rank >= 2 ? ' · +1 crystal' : '') +
            (rank === 3 ? ' · +1 iron' : '')),
    );
  }
  return '  ·  ' + name + ' +1';
}
