// The road after Tavi. Suggest a personal chapter and independent work nearby without ever moving a manual pin.
import { safe } from './html.js';
import { worldTreasures } from '../items/worldTreasures.js';
import { itemArt } from './icons.js';
import { callingHint } from '../quests/callings.js';
import { postalScene } from '../quests/postWork.js';
import { sealItem } from '../items/sealPlans.js';
import { progress } from '../core/record.js';
import { player } from '../core/state.js';
import { callingId } from '../quests/book/callings.js';
import { available, isActive, ready, questById, story, stepOf } from '../quests/journey.js';
import { personById } from '../quests/people.js';
import { postName, postId } from '../world/postRoad.js';
import { prettyKey } from './bindings.js';

const chapters = [
  1,
  'tollRun',
  'wireCoat',
  'wireThief',
  'whiteSignal',
  2,
  'walkingLight',
  'lostMinute',
  'looseEnds',
  'sapInk',
  3,
  'inkScribe',
  'blankLetter',
];
// Both follow-up expeditions remain open. The courier decides whose reply we read first.
const replyIds = () => (story().choices?.blankLetter === 'circle' ? ['reedbed', 'rite'] : ['rite', 'reedbed']);
export const isReply = (q) => (q?.id === 'rite' || q?.id === 'reedbed') && !!story().done.blankLetter;
const hunts = ['huntToll', 'huntAsh', 'huntRime', 'huntSilk'];
const find = (id) => questById(typeof id === 'number' ? callingId(player.classId, id) : id);
const actionable = (q) => q && (isActive(q) || available(q));
export function postJourney() {
  if (player.level < 13) return;
  const done = story().done;
  // An unfinished opening can still lead a returning player to their profession.
  if (!done.secondmoon && !done.ember3 && !progress().war?.side && !progress().firstFlight?.left) return;
  let first, active;
  for (const id of chapters) {
    const q = find(id);
    if (!q || done[q.id]) continue;
    if (isActive(q)) {
      if (ready(q)) return q;
      active ??= q;
    } else if (!first && available(q)) first = q;
  }
  for (const id of hunts) {
    const q = find(id);
    if (ready(q)) return q;
    if (!active && isActive(q)) active = q;
  }
  if (active) return active;
  if (!first) {
    if (!done.blankLetter) return;
    const replies = replyIds().map(find);
    return replies.find(isActive) || replies.find(available);
  }
  // Bounties at the current stop make up small discovery gaps before a harder stretch.
  if (first.level > player.level + 1) {
    const work = hunts
      .map(find)
      .find((q) => actionable(q) && q.level <= player.level + 1 && progress().waypoints.includes(postId(q.giver.split('-')[0])));
    if (work) return work;
  }
  return first;
}
export function postSuggestions() {
  const lead = postJourney();
  if (!lead) return [];
  if (isReply(lead)) return replyIds().map(find).filter(actionable);
  const road = chapters.map(find).filter(actionable);
  const here = personById(lead.giver);
  const next = road.find((q) => q !== lead);
  const help = hunts
    .map(find)
    .filter((q) => actionable(q) && q.level <= player.level + 2)
    .sort((a, b) => Math.abs(a.level - player.level) - Math.abs(b.level - player.level));
  return [...new Set([lead, ...road.filter((q) => personById(q.giver).provinceId === here.provinceId), next, ...help])]
    .filter(Boolean)
    .slice(0, 4);
}
export const isPostal = (q) => q && (q.calling || q.postRoad || q.steps[0]?.localHunt);
export function postAdvice(q) {
  const giver = personById(q.giver);
  const title = q.title;
  const stop = giver.provinceId;
  if (isActive(q) && !ready(q)) return [title, fieldHint(q) || stepOf(q).text];
  const far = Math.hypot(player.x - giver.x, player.y - giver.y) > 1850;
  const reply = isReply(q);
  const travel = far && progress().waypoints.includes(reply ? 'city' : stop ? postId(stop) : 'reach');
  const target = reply ? 'Hearthmere' : stop ? postName(stop) : 'Moonglass Reach';
  const action = ready(q) ? 'Return to ' : 'Meet ';
  return [
    title,
    travel
      ? prettyKey('m') + ' · Travel to ' + target + ' for ' + giver.name + '.'
      : action + giver.name + ' in ' + target + '. ' + (q.calling ? 'Class story · ' : '') + 'Lv ' + q.level + '.',
  ];
}

export function fieldHint(q) {
  const step = stepOf(q);
  if (step?.type === 'calling') return callingHint(q) || step.text;
  if (step?.type === 'fieldwork') return postalScene(q).hint + ' · ' + (story().on[q.id].have || 0) + '/' + step.count;
}

// Keep the two future chapters visible even while their givers are waiting for the next impression.
export function callingStrip() {
  if (player.level < 13) return '';
  const record = progress().classSeal;
  const level = record?.stage || 0;
  const item = sealItem(player.classId, level || 1);
  if (!item) return '';
  const lessons = [1, 2, 3].map(find);
  const steps = lessons.map((q, i) => {
    const earned = !!story().done[q.id];
    const label = ['Earn seal', 'Choose cut', 'Temper seal'][i];
    const state = earned ? 'earned' : actionable(q) ? 'current' : 'later';
    const attr = state === 'current' ? 'data-book="' + q.id + '"' : 'disabled';
    return (
      '<button class="' +
      state +
      '" ' +
      attr +
      '><b>' +
      (earned ? '✓ ' : '') +
      'Lv ' +
      q.level +
      ' · ' +
      label +
      '</b><small>' +
      safe(q.title) +
      '</small></button>'
    );
  });
  const next = lessons[level];
  const line = next
    ? personById(next.giver).name + ' · ' + ['Moonglass Reach', 'Sleetwatch', 'Mosslight'][level]
    : 'Change cuts in Talents · ' + prettyKey('t');
  return (
    '<section class="callingPath" aria-label="Class story"><div>' +
    itemArt(item) +
    '<span><b>' +
    safe(item.name) +
    '</b><small>' +
    safe(line) +
    '</small></span></div>' +
    steps.join('') +
    '</section>'
  );
}

export function roadPrize(q) {
  if (q.calling) return sealItem(q.calling, q.rank);
  const id = q.postRoad && q.steps[0].boss;
  if (id && !progress().bosses.includes(id)) return worldTreasures[id].item;
}
