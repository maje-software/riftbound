// Personal roadside challenges. Only the successful action and the number of stamps survive a save or reconnect.
import { closeEnough, groundPoint } from '../combat/altitude.js';
import { burst, gameSfx, toast } from '../core/events.js';
import { NET } from '../core/session.js';
import { curSlot, player, state } from '../core/state.js';
import { freeSpot } from '../world/collision.js';
import { deadLetters } from './book/deadLetters.js';
import { stampLetter } from './journey.js';

const stations = deadLetters.filter((q) => q.steps[0].type === 'fieldwork');
const charts = {
  lens: { names: ['Sun', 'Star', 'Moon'], order: [1, 0, 2, 0, 2, 1] },
  brew: { names: ['Bellcap', 'Morel', 'Cup'], order: [2, 1, 0, 1, 0, 2] },
  press: { names: ['Quill', 'Star', 'Heart'], order: [2, 0, 1] },
};
const colors = ['#ffb653', '#84efff', '#ff8fba'];
const places = ['Left', 'Middle', 'Right'];
const send = ['Emberwatch Wardens', 'Thornglade Circle'];
const mapPoint = (x, y, r = 26) => {
  const p = freeSpot(x, y, r);
  return groundPoint(p.x, p.y);
};
function board(work, x, y, i) {
  const { names, order } = charts[work];
  const end = i === order.length;
  const marks = (end ? send : names).map((name, j) => ({
    ...mapPoint(x + (j - (end ? 0.5 : 1)) * 176, y),
    name,
    j,
    color: colors[j],
    side: end ? ['wardens', 'circle'][j] : '',
  }));
  const start = 3 * Math.floor(i / 3);
  const row = order.slice(start, start + 3);
  return {
    marks,
    row,
    index: i - start,
    work,
    end,
    hint: end
      ? 'West · Wardens or east · Thornglade. Choose a courier for +175 standing.'
      : places[order[i]] + ' · ' + names[order[i]] + '  /  ' + row.map((n) => names[n]).join(' › '),
    // Point to the board. The player identifies each ingredient by shape and name.
    aim: marks[end ? 0 : 1],
  };
}
export function postalScene(q) {
  const step = q.steps[0],
    {
      work,
      count,
      at: [x, y],
    } = step;
  const i = curSlot.progress.story?.on[q.id]?.have || 0;
  if (charts[work]) return board(work, x, y, i);
  const t = state.time + i * 1.913;
  const speed = work === 'temper' ? 2.14 : work === 'shadow' ? 1.87 : 1.58;
  const phase = (1 - Math.cos(t * speed)) * 0.5;
  let name,
    hint,
    ready = true,
    color = '#ffdf80';
  if (work === 'catch') {
    ready = phase < 0.56;
    name = 'Catch the crane';
    hint = 'Stand under the folded crane. Catch it when the gold ring closes.';
  } else if (work === 'temper') {
    const last = i === count - 1;
    ready = last || phase > 0.59;
    name = last ? 'Quench the wire' : 'Strike the anvil';
    hint = last ? 'Cool the coil in the trough.' : 'Let the anvil heat up. Strike on gold.';
    if (last) color = '#87efff';
  } else if (work === 'shadow') {
    ready = phase < 0.45;
    color = '#83dcff';
    name = 'Cover the receiver';
    hint = 'Cover the receiver in the blue shadow. Wait for the glare to pass.';
  } else if (work === 'moth') {
    ready = (player.walkBlend || 0) < 0.12;
    color = '#f1abff';
    name = 'Lift the moth';
    hint = 'Stop within the circle and lift the moth once its wings fold.';
  }
  // All four stretches are on public ground beside the road. Keep the last anvil on the east bank.
  const dx = work === 'temper' ? -102 : work === 'shadow' ? -155 : 153;
  const base = mapPoint(x + dx * i, y + (i % 2 ? 46 : -18));
  const p = work === 'catch' ? mapPoint(base.x + 45 * Math.sin(t * speed), base.y + 33 * Math.sin(t * 0.79)) : base;
  const aim = { ...p, name, color, j: i };
  return { work, phase, ready, hint, marks: [aim], aim, index: i, last: work === 'temper' && i === count - 1 };
}
export function nearbyWork(range = 1100) {
  const on = curSlot?.progress?.story?.on;
  if (!on) return;
  for (const quest of stations) {
    if (on[quest.id]?.step !== 0) continue;
    const step = quest.steps[0];
    if (Math.abs(step.at[0] - player.x) > range + 760 || Math.abs(step.at[1] - player.y) > range + 120) continue;
    return quest;
  }
}
function match() {
  if (state.dead || state.downed || player.hp <= 0 || player.alt || player.fallT || player.flying || player.voyage) return;
  const q = nearbyWork(95);
  if (!q) return;
  const scene = postalScene(q);
  const mark = scene.marks.find((m) => closeEnough(player, m, 72));
  if (mark) return { q, scene, mark };
}
export function postPrompt() {
  const m = match();
  if (!m) return;
  const { scene, mark } = m;
  if (scene.ready === false)
    return { temper: 'WAIT FOR GOLD', shadow: 'WAIT FOR SHADE', catch: 'WAIT FOR THE CRANE', moth: 'STAND STILL' }[scene.work];
  return (mark.side ? 'SEND TO ' : '') + mark.name.toUpperCase();
}
export function usePostWork() {
  if (NET.role === 'guest') return;
  const m = match();
  if (!m) return;
  const { scene, mark, q } = m;
  if (scene.ready === false || (scene.row && !scene.end && scene.row[scene.index] !== mark.j)) {
    gameSfx('callingMiss');
    return toast(scene.hint);
  }
  if (mark.side) (curSlot.progress.story.choices ??= {})[q.id] = mark.side;
  burst(mark.x, mark.y - 24, mark.color, 13);
  gameSfx(scene.work === 'temper' ? (scene.last ? 'inkWash' : 'forgeHigh') : 'callingStep');
  stampLetter(q);
}
