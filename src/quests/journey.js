// The quest engine: who is on which task, what counts for it, things to pick up, foes to call, rewards.
import { PATROL, patrolId } from './book/patrol.js';
import { patrolTask, tickWatch, useWatch, watchPrompt, watchTarget } from './patrol.js';
import { learned } from '../player/training.js';
import { affinity } from '../items/attributes.js';
import { grantPattern, addRelic, fitKeepsake } from '../items/gear.js';
import { closeEnough } from '../combat/altitude.js';
import { pocketAt } from '../core/constants.js';
import { CROSSROADS } from './book/crossroads.js';
import { LETTERS } from './book/vesperra.js';
import { goldPrice, grantCurrency } from '../items/loot.js';
// The tasks themselves are only data, in quests/book/. One task:
//   { id, title, giver (a person's id), side?, chapter?, prologue?, level?, needs? [ids], intro [pages], steps, outro [pages], reward }
//   prologue: a starting area's tasks; YOUR PURPOSE shows them before the choice of a side, those of one's own homeland.
//   homeland: the district id of that starting area (none: Emberwatch). opens: its talk opens the waystones of the capitals.
//   attune: [waypoint ids] whose waystones wake when the task is accepted (a far homeland's road to Hearthmere).
//   Chapters of one side follow each other by themselves.
// Steps, done one after the other:
//   { type: 'kill', match, count }        match: 'soldier', 'march', a region's or a district's id (any foe killed there)
//   { type: 'gather', at, spread, count, look }      { type: 'slay', foe (enemies/roster.js), at }
//   { type: 'timber' } a real Gather harvest    { type: 'repair' } a personal signal on the patrol cart
//   { type: 'talk', who, pages }          { type: 'deed', deed, count }  (see didDeed)          { type: 'boss', boss }
// reward: { xp, coin, marks, crystal, dust, mote, trophy, devotion, mount, title, relic: [slot, name, rarity], rep: [faction, n] }
import { addDamageNumber, burst, gameSfx, toast, uiChanged } from '../core/events.js';
import { asPlayer, curSlot, player, skills, slots, state } from '../core/state.js';
import { makeElite } from '../enemies/elites.js';
import { ROSTER } from '../enemies/roster.js';
import { addDevotion, pleases } from '../player/faith.js';
import { learnMount } from '../player/mounts.js';
import { gainXp, progress } from '../player/progress.js';
import { addMarks } from '../player/service.js';
import { DAWN } from './book/dawn.js';
import { ROADS } from './book/roads.js';
import { VEIL } from './book/veil.js';
import { people, personById } from './people.js';
import { signalCart } from '../world/emberwatch.js';
import { supplies, watchTree } from '../world/breakables.js';
import { collides, freeSpot } from '../world/collision.js';
import { campaignHome } from '../world/homelands.js';
import { onGround } from '../world/layers.js';
import { enemies, npcs, traders } from '../world/map.js';
import { regionAt } from '../world/regions.js';
import { districtAt } from '../world/relief.js';
import { EXPEDITIONS } from './book/expeditions.js';
import { HOMELAND_TASKS } from './book/homelands.js';
import { HOME_FACTIONS, addRep, repForKill } from '../player/standing.js';
import { inCity } from '../world/city.js';
import { palaceDoor } from '../world/states.js';

import { postId, postName } from '../world/postRoad.js';
import { deadLetters } from './book/deadLetters.js';
import { postHunts } from './book/postHunts.js';
import { callings } from './book/callings.js';
import { learnSeal } from '../items/classSeals.js';
import { sealName } from '../items/sealPlans.js';
import { CIVIL_TASKS } from './book/provinces.js';
import { FINDS } from './book/finds.js';
import { classOf } from '../player/origins.js';
export const BOOK = [
  ...FINDS,
  ...DAWN,
  ...VEIL,
  ...HOMELAND_TASKS,
  ...ROADS,
  ...PATROL,
  ...EXPEDITIONS,
  ...LETTERS,
  ...CROSSROADS,
  ...CIVIL_TASKS,
  ...callings,
  ...deadLetters,
  ...postHunts,
];
const byId = new Map(BOOK.map((q) => [q.id, q]));
export const questById = (id) => byId.get(id);
// A player's part: done { id: 1 }, on { id: { step, have, got } } (got: which things on the ground are already taken).
export const story = () => (progress().story ??= { done: {}, on: {} });
export const stepOf = (q) => {
  const at = story().on[q.id];
  return at ? q.steps[at.step] || null : null; // null: everything done, report back
};
// The departure hands off the home campaign to Sorrel. Other homelands still have their original quest chains.
function homeRoad(q) {
  return q.prologue && q.opens && progress().firstFlight?.left && (q.homeland || 'ember') === campaignHome();
}
export function available(q) {
  const s = story();
  if (s.done[q.id] || s.on[q.id] || (q.find && !s.finds?.[q.id])) return false;
  if (q.calling && (player.classId !== q.calling || player.level < q.level)) return false;
  if (q.job && (player.classId !== q.job || !learned(3))) return false;
  if (q.side && progress().war?.side !== q.side) return false;
  if (q.chapter > 1 && !s.done[q.id.slice(0, -1) + (q.chapter - 1)]) return false;
  if (homeRoad(q)) return true;
  return (q.needs || []).every((id) => s.done[id]);
}
export const activeQuests = () => Object.keys(story().on).map(questById).filter(Boolean);
export const isActive = (q) => !!story().on[q.id];
export const ready = (q) => isActive(q) && story().on[q.id].step >= q.steps.length;

// ---- Things on the ground ------------------------------------------------------------------------------------------------
const spots = new Map(); // 'quest step' -> places that can be reached
export function gatherSpots(q, n) {
  const key = q.id + ' ' + n;
  if (!spots.has(key)) {
    const step = q.steps[n],
      [x, y] = step.at,
      list = [];
    for (let i = 0; i < step.count; i++) {
      const a = i * (6.283 / step.count) + q.id.length,
        r = step.spread ? step.spread * (0.55 + 0.45 * ((i * 0.618) % 1)) : 0;
      list.push(freeSpot(x + Math.cos(a) * r, y + Math.sin(a) * r));
    }
    spots.set(key, list);
  }
  return spots.get(key);
}
// What lies there for the current player: [{ q, i, x, y, look }]
export function thingsHere() {
  const list = [];
  const { on } = story();
  for (const id in on) {
    const q = questById(id),
      step = q && stepOf(q);
    if (step?.type !== 'gather') continue;
    const { step: n, got } = on[id];
    gatherSpots(q, n).forEach(({ x, y }, i) => {
      if (!got?.includes(i)) list.push({ q, i, x, y, look: step.look });
    });
  }
  return list;
}
export const nearThing = () => onGround(player) && thingsHere().find((o) => closeEnough(player, o, 62));
export function pickThing(o) {
  const at = story().on[o.q.id];
  (at.got ??= []).push(o.i);
  burst(o.x, o.y, '#ffe9a0', 14);
  gameSfx('loot');
  count(o.q);
}

// ---- Progress ----------------------------------------------------------------------------------------------------------------
// Each field action is a permanent, personal quest step. Repeating a fight cannot repay it.
const lessonXP = [0, 85, 145, 198];
const fieldXP = (amount, share = 0.33) => Math.min(amount, Math.round(player.nextXp * share));
function stampXP(label, amount, share) {
  const xp = fieldXP(amount, share);
  gainXp(xp);
  addDamageNumber({
    x: player.x,
    y: player.y - 86,
    personal: true,
    text: label + ' · +' + xp + ' XP',
    life: 1.5,
    max: 1.5,
    vy: -29,
    flash: 0,
    color: '#ffdf98',
  });
}
export function stampLetter(q) {
  const step = stepOf(q);
  if (step?.type !== 'fieldwork') return;
  count(q);
  stampXP('Postage', step.xp);
}
function count(q, n = 1) {
  const at = story().on[q.id],
    step = q.steps[at.step],
    goal = step.count || 1;
  at.have = Math.min(goal, (at.have || 0) + n);
  if (at.have < goal) return toast(`${step.text.toUpperCase()} · ${at.have}/${goal}`);
  if (step.localHunt) stampXP('Bounty', q.level * 13);
  at.step++;
  at.have = 0;
  at.got = [];
  const next = q.steps[at.step];
  if (!next && homeRoad(q)) return finish(q);
  toast(
    next
      ? next.notice || `NEXT · ${next.text.toUpperCase()}`
      : q.discovery || `${q.title.toUpperCase()} · RETURN TO ${personById(q.giver).name.toUpperCase()}`,
  );
  gameSfx(next ? 'ui' : 'heal');
  uiChanged('frontRefresh');
}
// Advance only the active hero’s own field lesson.
export function countCalling(q) {
  if (!q?.calling || q.calling !== player.classId || stepOf(q)?.type !== 'calling') return;
  // Pay for each resolved skill, independently of how many casts a trial took.
  const step = stepOf(q);
  count(q);
  if (!['open', 'collect', 'send'].includes(step.art)) {
    stampXP('Impression', lessonXP[q.rank], 0.25);
  }
}
const each = (type, test) => {
  for (const q of activeQuests()) {
    const step = stepOf(q);
    if (step?.type === type && test(step)) count(q);
  }
};
// Dungeons and Vesperra lie beside the map, where a region still answers: what dies there helps no hunter.
const inTheOpen = (e) => onGround(e) && !pocketAt(e.x, e.y);
// In which region and district a creature stands, remembered until it moves: the quest tracker asks for every one of them
// several times a second, and most of them rest.
const lands = new WeakMap();
function landOf(e) {
  let land = lands.get(e);
  if (land?.x !== e.x || land.y !== e.y)
    lands.set(e, (land = { x: e.x, y: e.y, region: regionAt(e.x, e.y).id, district: districtAt(e.x, e.y)?.id }));
  return land;
}
// The Saltwind boundary can cut through the western pack. Beasts close to Hale
// count on either side of that border, both for quest markers and for credit.
export function huntTarget(match, e) {
  if (!match || e.kind === 'soldier' || !inTheOpen(e)) return false;
  if (match === 'ember') {
    const hale = personById('hale');
    if (hale && Math.hypot(e.x - hale.x, e.y - hale.y) <= 840) return true;
  }
  const { region, district } = landOf(e);
  return region === match || district === match;
}
// A tree yields normal shared timber plus enough dry offcuts for this hero's beacon.
// Crates, wildfire, incidental weapon damage and another player's final swing never count.
export function cutKindling() {
  const at = progress().story?.on.ember2;
  if (at?.step !== 0) return;
  count(questById('ember2'));
}
export function repairSite() {
  if (progress().story?.on.ember2?.step !== 1 || !onGround(player) || player.alt || player.jumpT || player.flying) return;
  const site = signalCart();
  if (site && closeEnough(player, site, 88)) return site;
}
export function lightSignal() {
  const site = repairSite();
  if (!site) return;
  player.face = Math.atan2(site.y - player.y, site.x - player.x);
  player.swordSwing = 0.24;
  count(questById('ember2'));
  burst(site.x, site.y - 42, '#ffbb4b', 25);
  gameSfx('spiritRise');
}
// The lantern at the repaired cart stores stages, never a second copy of its combat actors.
function countPatrol() {
  count(questById(patrolId(player.classId)));
}
export function patrolPrompt() {
  const at = patrolTask();
  return at && watchPrompt(at, signalCart());
}
function survey(cart) {
  return [...people, ...npcs, ...traders, ...supplies, ...enemies].filter(
    (o) => Math.abs(o.x - cart.x) < 360 && Math.abs(o.y - cart.y) < 360,
  );
}
export function usePatrol() {
  useWatch(patrolTask(), signalCart(), collides, survey, countPatrol);
}
export function updatePatrol() {
  if (curSlot.patrol) tickWatch(curSlot.patrol, patrolTask(), signalCart(), countPatrol);
}
// The current player took part in killing e.
export function killCounts(e) {
  pleases('kill');
  // A homeland's faction thanks its hunters anywhere in its region of the Southern Reaches, not only near the camp.
  if (inTheOpen(e)) repForKill(districtAt(e.x, e.y)?.id || regionAt(e.x, e.y).id);
  each('kill', (s) => (s.match === 'soldier' ? e.kind === 'soldier' : huntTarget(s.match, e)));
  if (e.kind === 'elite') each('slay', (s) => s.foe === e.type && (!s.localHunt || e.quest === s.localHunt));
}
// The current player did something notable: banner, rare, boss names...
export function didDeed(deed) {
  each('deed', (s) => s.deed === deed);
  each('boss', (s) => s.boss === deed);
}
// Talking to somebody who is part of a step: returns its pages, and counts it when they have been read.
export const talkStep = (id) => activeQuests().find((q) => stepOf(q)?.type === 'talk' && stepOf(q).who === id);
export function talked(q, route = 0) {
  const answer = stepOf(q)?.routes?.[route];
  if (answer) (story().choices ??= {})[q.id] = answer[1];
  if (q.opens)
    for (const id of ['city', 'hold-sun', 'hold-moon']) if (!progress().waypoints.includes(id)) progress().waypoints.push(id);
  count(q);
}

export function accept(q) {
  if (!available(q)) return false;
  story().on[q.id] = { step: 0, have: 0 };
  if (q.id === 'ember2') story().on.ember2.beacon = true;
  const first = q.steps[0],
    p = progress();
  for (const id of q.attune || []) if (!p.waypoints.includes(id)) p.waypoints.push(id);
  // What was done before counts. Whoever knows three wind rings may find no three new ones, so that is enough.
  if (first.deed === 'hollowChime' && p.ringer?.wins) count(q);
  else if (first.deed === 'ring' && (p.rings || []).length >= 3) count(q, 3);
  else if ((first.type === 'boss' && p.bosses.includes(first.boss)) || (first.type === 'deed' && p.events?.[first.deed] > 0))
    count(q);
  toast('NEW TASK · ' + q.title.toUpperCase());
  gameSfx('ui');
  uiChanged('frontRefresh');
  return true;
}
export const ALLY_REP = 175; // the standing with the community that was chosen in a task
export function finish(q, receipt) {
  if (!ready(q) || (q.job && q.job !== player.classId) || (q.calling && q.calling !== player.classId)) return false;
  delete story().on[q.id];
  story().done[q.id] = 1;
  if (trainingSlot(q.id) && progress().training) uiChanged('skills');
  const r = { ...q.reward, xp: effectiveXP(q.reward) };
  const tool = r.firstWeapon && !progress().firstWeapon ? firstWeapon() : null;
  if (tool) {
    const item = grantPattern(tool, 'Common');
    if (receipt) receipt.weapon = { id: item.id, stats: item.stats, held: !!progress().pendingItems?.includes(item) };
    progress().firstWeapon = true;
  }
  const nextPost = onward(q);
  if (nextPost && !progress().waypoints.includes(postId(nextPost))) {
    progress().waypoints.push(postId(nextPost));
    if (receipt) receipt.post = postName(nextPost);
  }
  if (q.calling) {
    const seal = learnSeal(q.rank);
    if (receipt && seal) receipt.seal = progress().pendingItems?.includes(seal) ? 'held' : 'ready';
  }
  if (r.relic) grantQuestRelic(q);
  for (const [key, item] of Object.entries({
    coin: 'coin',
    crystal: 'frostCrystal',
    dust: 'graveDust',
    mote: 'lightMote',
    trophy: 'trophy',
  }))
    if (r[key]) grantCurrency(item, r[key]);
  if (r.marks) addMarks(r.marks);
  if (r.rep) addRep(...r.rep);
  const ally = story().choices?.[q.id];
  if (ally && HOME_FACTIONS[ally]) addRep(ally, ALLY_REP);
  // The townsfolk of Hearthmere hear about everything done for anyone in their city.
  const giver = personById(q.giver);
  if (giver && inCity(giver.x, giver.y, 100)) addRep('hearth', 120);
  if (r.devotion) addDevotion(r.devotion);
  pleases('quest');
  if (r.title) (progress().titles ??= []).push(r.title);
  if (r.mount) learnMount(r.mount);
  const gold = rewardGold(r);
  toast(`${q.title.toUpperCase()} COMPLETE · +${r.xp} XP${gold ? ` · +${gold} GOLD` : ''}`);
  gainXp(r.xp);
  if (tool && !receipt?.weapon) toast('NEW WEAPON · ' + tool.name.toUpperCase());
  gameSfx('victory');
  burst(player.x, player.y, '#ffe08a', 40);
  uiChanged('bag');
  return true;
}
const RELIC_STATS = {
  ring: { crit: 3, haste: 3 },
  trinket: { reduction: 3, haste: 4 },
  neck: { damage: 3, healing: 4 },
  head: { vitality: 10, attack: 5, crit: 3 },
  chest: { vitality: 18, attack: 4, defense: 4 },
  hands: { vitality: 5, attack: 8, haste: 2 },
  legs: { vitality: 12, attack: 4, haste: 3 },
  offhand: { vitality: 12, attack: 6, defense: 3 },
  mainhand: { vitality: 6, attack: 17, crit: 3 },
};
const effectiveXP = (r) => Math.min(r.xp || 0, Math.round(player.nextXp * 0.25));
const rewardGold = (r) =>
  goldPrice({
    coin: r.coin || 0,
    marks: r.marks || 0,
    lightMote: r.mote || 0,
    graveDust: r.dust || 0,
    trophy: r.trophy || 0,
    frostCrystal: r.crystal || 0,
  });
export function questRelic(q) {
  const [equipSlot, name, rarity] = q.reward.relic;
  const icon = {
    ring: '◌',
    cloak: '◒',
    trinket: '◆',
    neck: '◇',
    head: '♜',
    chest: '⬟',
    hands: '✊',
    legs: '♟',
    offhand: '◆',
    mainhand: '⚔',
  }[equipSlot];
  const base = {
    equipSlot,
    name,
    rarity,
    icon,
    stats: { ...(q.stats || RELIC_STATS[equipSlot]) },
    lore: q.lore || `For “${q.title}”.`,
  };
  if (q.job) affinity(base, q.job);
  else if (q.steps[0]?.localHunt) affinity(base, player.classId);
  return fitKeepsake(base, q.carry);
}
export function grantQuestRelic(q) {
  const base = questRelic(q);
  if (q.job || q.steps[0]?.localHunt) return grantPattern(base, base.rarity);
  addRelic(base, base.rarity).name = base.name;
}
export function firstWeapon(origin = classOf()) {
  const { name, weapon, icon, bonus } = origin.earned,
    lore = 'The first weapon you earned. Six notches are cut into the grip.';
  return { name, weapon, icon, equipSlot: 'mainhand', stats: { attack: 4, ...bonus }, lore };
}
const trainingSlot = (id) => (id === 'ember1' ? 2 : id === 'ember2' ? 3 : 0);
export function trainingReward(id) {
  const slot = trainingSlot(id);
  if (!slot || learned(slot)) return null;
  return { slot, label: 'Learn ' + skills[slot].name, needs: learned(1) ? '' : 'Requires a basic hit or level 2' };
}
export const onward = (q) => (q?.calling && q.rank === 1 ? 'toll' : q?.nextPost);
function fieldReward(q) {
  if (!q || ready(q)) return;
  const first = q.steps[0];
  if (first?.type === 'fieldwork') return fieldXP(first.xp) + ' XP per stamp';
  if (first?.localHunt) return fieldXP(q.level * 13) + ' XP bounty';
  if (q.calling) return fieldXP(lessonXP[q.rank], 0.25) + ' XP per skill';
}
export function rewardText(r, id) {
  const skill = trainingReward(id);
  const q = id && questById(id);
  const slot = q?.carry && questRelic(q).equipSlot;
  const n = (v, word) => v && `${v} ${word}`;
  return [
    n(effectiveXP(r), 'XP'),
    fieldReward(q),
    n(rewardGold(r), 'gold'),
    onward(q) && 'Travel to ' + postName(onward(q)),
    q?.calling && (q.rank === 2 ? 'Reverse cut · Talents' : sealName(q.calling, q.rank)),
    r.firstWeapon && !progress().firstWeapon && firstWeapon().name,
    r.relic && (slot ? r.relic[1] + ' (' + (slot === 'offhand' ? 'off hand' : slot) + ')' : r.relic[1]),
    skill && skill.label + (skill.needs ? ' (' + skill.needs + ')' : ''),
    r.mount && 'a mount',
    r.title && `the title “${r.title}”`,
    r.rep &&
      (r.rep[0] === 'wardens' ? `${r.rep[1]} Warden reputation` : `${r.rep[1]} reputation with ${HOME_FACTIONS[r.rep[0]].name}`),
  ]
    .filter(Boolean)
    .join(' · ');
}

// ---- Foes of a step appear when somebody on that task comes close ------------------------------------------------------------
// Check arrival immediately. Only repeat the enemy search for a nearby objective every quarter second, across the party.
const checked = new Set();
const missedHunt = new WeakMap();
let untilLook = 0;
function checkObjectives() {
  const { on } = story();
  for (const id in on) {
    const step = questById(id)?.steps[on[id].step];
    if (step?.type !== 'slay' || checked.has(step)) continue;
    const [x, y] = step.at;
    if (Math.hypot(x - player.x, y - player.y) > (step.localHunt ? 600 : 900)) continue;
    if (step.localHunt) {
      const missed = missedHunt.get(on[id]);
      if (missed && (missed.until > state.time || Math.hypot(player.x - missed.x, player.y - missed.y) < 80)) continue;
    }
    checked.add(step);
    if (
      enemies.some(
        (e) =>
          e.kind === 'elite' &&
          e.type === step.foe &&
          e.hp > 0 &&
          (step.localHunt ? e.quest === id : Math.hypot(e.x - x, e.y - y) < 2400),
      )
    )
      continue;
    const at = freeSpot(x, y, ROSTER[step.foe].r + 8);
    const foe = makeElite(step.foe, at.x, at.y, { quest: id });
    // Normally the kill advances every nearby hunter. If the party lured the beast away from
    // a waiting hunter, give them time to regroup instead of continually replacing it at their feet.
    if (step.localHunt)
      foe.onDeath = () => {
        for (const slot of slots) {
          const at = slot.progress.story?.on[id];
          if (at?.step !== 0 || Math.hypot(slot.avatar.x - x, slot.avatar.y - y) > 900) continue;
          missedHunt.set(at, { x: slot.avatar.x, y: slot.avatar.y, until: state.time + 30 });
          asPlayer(slot, () => toast('OUT OF RANGE · MOVE A FEW PACES TO RETRY IN 30s'));
        }
      };
    enemies.push(foe);
    toast(ROSTER[step.foe].name.toUpperCase() + ' IS NEAR');
    gameSfx('horn');
  }
}
export function updateJourneys(dt) {
  if ((untilLook -= dt) <= 0) {
    checked.clear();
    untilLook = 0.25;
  }
  for (const s of slots) if (!s.sim.dead && onGround(s.avatar)) asPlayer(s, checkObjectives);
}
// Where to go next: [x, y, quest] for the map.
function destination(id) {
  const p = personById(id);
  return p.job === 'commander' && pocketAt(player.x, player.y) !== pocketAt(p.x, p.y) ? palaceDoor(p.side) : p;
}
export function questPlaces() {
  const list = [];
  for (const q of activeQuests()) {
    const step = stepOf(q);
    if (!step) {
      const p = destination(q.giver);
      list.push([p.x, p.y, q, true]);
    } else if (step.who) {
      const p = destination(step.who);
      list.push([p.x, p.y, q, true]);
    } else if (step.type === 'watch') {
      const site = watchTarget(signalCart());
      if (site) list.push([site.x, site.y, q, false]);
    } else if (step.type === 'timber' || step.type === 'repair') {
      const site = step.type === 'timber' ? watchTree() : signalCart();
      if (site) list.push([site.x, site.y, q, false]);
    } else if (step.at) list.push([step.at[0], step.at[1], q, false]);
  }
  return list;
}
