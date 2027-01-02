// Personal log and map targets. Follow live enemies locally and use hunting grounds beyond replication range.
import { inCity } from '../world/city.js';
import { postName, postDirection } from '../world/postRoad.js';
import { ashDirection } from '../world/ashRoad.js';
import { roadPrize, isPostal, fieldHint, postSuggestions, postJourney } from './postTrail.js';
import { postalScene } from '../quests/postWork.js';
import { callingTarget } from '../quests/callings.js';
import { dispatchSites } from '../world/dispatchSites.js';
import { huntDirection, caravanDirection } from '../world/huntingRoad.js';
import { courtDirection } from '../world/courtRoad.js';
import { courtLead, expeditionLead, nearbyStone, passageHint, dungeonReward } from './expedition.js';
import { bellQuarry } from '../world/bellSite.js';
import { bellDestination, bellDirection } from '../world/kestrelRoad.js';
import { watchTarget } from '../quests/patrol.js';
import { safe } from './html.js';
import { campaignHome, ferries } from '../world/homelands.js';
import { onIsle, belfryGate, districtAt, districts } from '../world/relief.js';
import { bells, harbourTune } from '../world/coast.js';
import { pilotMark } from '../world/pilots.js';
import { dock, coast, wreck, decks, ship, landing, anchorage, port, gate, shrines } from '../world/tide.js';
import { spineRoute } from '../world/gloam.js';
import { arch, throne, watch } from '../world/umbrage.js';
import { halls as lower, mouths, veins } from '../world/caves.js';
import { icon, itemArt } from './icons.js';
import { warrenGate } from '../world/warren.js';
import { signalCart } from '../world/emberwatch.js';
import { hearthDirection, stableDirection } from '../world/hearthRoad.js';
import { dawnWard, insideWard, throughGate } from '../world/dawnGate.js';
import { watchTree } from '../world/breakables.js';
import { chartKey } from '../core/scout.js';
import { player } from '../core/state.js';
import { MAW_GATE, pocketAt, world, DUNGEON_GATE, MATRIARCH_DEN } from '../core/constants.js';
import {
  activeQuests,
  available,
  BOOK,
  huntTarget,
  questById,
  questRelic,
  ready,
  rewardText,
  stepOf,
  story,
  thingsHere,
} from '../quests/journey.js';
import { personById } from '../quests/people.js';
import { BANNERS } from '../world/front.js';
import { war } from '../encounters/war.js';
import { enemies, startingBloodAltar, sealSite } from '../world/map.js';
import { regionAt } from '../world/regions.js';
import { progress } from '../player/progress.js';
import { voidEncounter } from '../encounters/null.js';
import { frontierSites } from '../encounters/frontier.js';
import { grown } from '../world/exploring.js';
import { layerOf, otherLayer } from '../world/layers.js';
import { windRings } from '../world/sky.js';
import { hatch } from '../world/works.js';
import { palaceDoor, courtSide, courtName } from '../world/states.js';
import { palaces } from '../world/palaces.js';
import { disputes } from '../world/disputes.js';

export const tracking = { id: '', next: 0, records: [] };
const distance = (o) => Math.hypot(o.x - player.x, o.y - player.y);
// Where a hunt is good in a region too large for its centre to help.
const grounds = { march: [68960, 15040], cinder: [9860, 26600], pale: [38240, 14560] };
// The HUD, journal and starter pin agree on which campaign chapter matters here.
export function campaignLead() {
  const side = progress().war?.side,
    home = campaignHome(),
    departed = progress().firstFlight?.left;
  return BOOK.find(
    (q) =>
      (side ? q.side === side && q.chapter : q.prologue && (!departed || q.opens) && (q.homeland || 'ember') === home) &&
      !story().done[q.id],
  );
}
// The atlas still marks the quest giver. The compass and its dashed line use the same road ahead.
export function roadDirection(at) {
  if (!at || layerOf(player.y) !== 'ground' || pocketAt(player.x, player.y)) return;
  const tip = nearbyStone(at);
  if (tip) return tip;
  if (at.giver === 'tavi') return caravanDirection(player, at);
  if (at.task === 'horse2' || at.task === 'secondmoon') return huntDirection(player, at);
  if (at.task === 'dawn1' || at.task === 'veil1') return courtDirection(player, at);
  if (at.bell) return bellDirection(player, at, false, progress().ringer);
  if (at.task === 'kestrel') return bellDirection(player, at, ready(questById('kestrel')), progress().ringer, bellQuarry());
  if (at.task === 'ember3') return hearthDirection(player, at, dawnWard('ember')?.gate);
  if (at.giver === 'dunstan' || at.task === 'horse1') return stableDirection(player, at);
  if (['strand', 'toll', 'briar', 'warren', 'foundry'].includes(at.task) || at.giver === 'nels') {
    const aim = throughGate(player, at);
    if (aim !== at)
      return {
        aim,
        points: [aim],
        start: 0,
        stride: 1,
        name: 'Dawn Gate',
        metres: Math.round(distance(aim) / 10),
        leg: 'ferryGate',
      };
  }
  const ash = ashDirection(player, at);
  if (ash) return ash;
  const task = at.task && questById(at.task);
  const gate = postDirection(player, at, at.giver || (isPostal(task) ? task.giver : null));
  if (gate) return gate;
  if (!at.post) return;
  const points = spineRoute(player, at, !watch.open);
  if (!points.length) return;
  const aim = points[0];
  return {
    points, start: 0, stride: 1, aim,
    name: aim.name || (points.length > 1 ? regionAt(aim.x, aim.y).name : 'Nightgate'),
    metres: Math.round(Math.hypot(aim.x - player.x, aim.y - player.y) / 10),
  };
}
export function chartTarget(o) {
  const zoneId = pocketAt(player.x, player.y),
    court = courtSide(zoneId);
  if (o && pocketAt(o.x, o.y) !== zoneId) {
    if (court) return { ...palaces[court].exit, name: 'Palace doors' };
    if (disputes[zoneId])
      return { ...disputes[zoneId].exits[progress().arrival || progress().war?.side || 'sun'], name: 'Return to the capital' };
    if (o.job === 'commander') o = palaceDoor(o.side);
  }
  if (!o || layerOf(o.y) !== layerOf(player.y)) return o;
  const away = pocketAt(o.x, o.y) === 'tide',
    here = pocketAt(player.x, player.y) === 'tide';
  if (wreck(player) && !wreck(o)) return { ...landing, name: 'Skiff to Bellhaven' };
  if (here && !away) return { ...dock, name: 'Sunfin to Saltwind' };
  if (!here && !pocketAt(player.x, player.y) && layerOf(player.y) === 'ground' && ferries.length >= 2) {
    const island = (a) => onIsle(a.x, a.y)?.id === 'isle';
    if (island(player) && !island(o)) return { x: ferries[0].x, y: ferries[0].y, name: 'Ferry to the mainland' };
    if (!island(player) && island(o)) return { x: ferries[1].x, y: ferries[1].y, name: 'Ferry to Gullrest' };
  }
  if (!here && away) return { ...port, name: 'Sunfin to Vesperra' };
  if (here && !wreck(player) && wreck(o)) return anchorage;
  return o;
}
// The n nearest that fit, in one pass: some of these lists have thousands of entries.
function nearest(list, n, fits) {
  const best = [];
  for (const o of list) {
    const d = (o.x - player.x) ** 2 + (o.y - player.y) ** 2;
    if ((best.length === n && d >= best[n - 1].d) || !fits(o)) continue;
    let i = best.length;
    while (i && best[i - 1].d > d) i--;
    best.splice(i, 0, { o, d });
    if (best.length > n) best.pop();
  }
  return best.map((b) => b.o);
}
const seal = (id) => () => frontierSites.filter((o) => o.id === id);
// Where a boss waits or a deed is done, by the id in the quest. An id that is missing here has no marker.
const PLACES = {
  blood: () => [startingBloodAltar],
  horror: () => [sealSite],
  verdant: () => [DUNGEON_GATE],
  void: () => [voidEncounter],
  matriarch: () => [MATRIARCH_DEN],
  mine: () => [hatch],
  belfry: () => [belfryGate],
  warren: () => [warrenGate],
  maw: () => [MAW_GATE],
  nhal: () => [watch.open ? throne : arch],
  mercy: () => [wreck(player) ? decks[ship.deck] : anchorage],
  threebells: () => [bells[harbourTune[progress().chime || 0]]],
  pearlVault() {
    if (pocketAt(player.x, player.y) !== 'tide') return [port];
    const unlit = shrines.filter((_, j) => !progress().bosses.includes('beacon' + j));
    return unlit.length ? unlit : [gate];
  },
  cathedral() {
    if (layerOf(player.y) !== 'deep') return mouths.filter((m) => m.name === 'Hollowroot Descent');
    const h = lower.find((a) => a.name === 'Salt Cathedral');
    return veins.filter((v) => grown(v) && Math.hypot(h.x - v.x, h.y - v.y) < h.r + 50);
  },
  vein: () => (layerOf(player.y) === 'deep' ? veins.filter(grown) : mouths),
  ring() {
    const taken = new Set(progress().rings);
    return nearest(windRings, 3, (o) => !taken.has(o.id));
  },
  banner: () => BANNERS.filter((b, i) => war.banners[i]?.owner !== progress().war?.side),
  spore: seal('spore'),
  glass: seal('glass'),
  cinder: seal('cinder'),
  rare: () => preyNear((e) => e.rare),
};
const preyNear = (fits) => nearest(enemies, 10, (e) => e.hp > 0 && !e.friend && e.y <= world.h && !pocketAt(e.x, e.y) && fits(e));
// The living ones the player knows of, or else the ground where they are found. (A guest knows only those near by.)
function huntingGround({ match, at }) {
  if (match === 'soldier') {
    const live = preyNear((e) => e.kind === 'soldier' && e.side !== progress().war?.side);
    if (live.length) return live;
    const side = progress().war?.side;
    const targets = PLACES.banner();
    // A guest may see only nearby actors. Follow their army's advance to the first contested flag.
    return [side === 'moon' ? targets.at(-1) || BANNERS[0] : targets[0] || BANNERS.at(-1)];
  }
  const live = preyNear((e) => huntTarget(match, e));
  if (live.length) return live;
  if (match === 'ember') return [personById('hale')];
  const home = districts.find((d) => d.id === match),
    [x, y] = at || grounds[match] || (home ? [home.x, home.y] : []);
  return x === undefined ? [] : [{ x, y }];
}
// The places of the step s of a quest, or of its giver once everything is done.
function locate(q, s, items) {
  if (q.id === 'kestrel') return [bellDestination(player, progress().ringer, !s, personById(q.giver))];
  if (!s || s.type === 'talk') return [personById(s?.who || q.giver)];
  if (s.type === 'fieldwork') return [postalScene(q).aim];
  if (s.type === 'calling') return [callingTarget(q)];
  if (s.type === 'boss' && dispatchSites[s.boss]) return [dispatchSites[s.boss]];
  if (s.type === 'watch') return [watchTarget(signalCart())];
  if (s.type === 'timber') return [watchTree()];
  if (s.type === 'repair') return [signalCart()];
  if (s.type === 'gather') return items.filter((o) => o.q === q);
  if (s.type === 'kill') {
    // The opening hunt and Lark must agree on a living target inside the ward.
    // A depleted pack should never send someone back to Hale for missing kills.
    if (q.id === 'ember1' && progress().firstFlight && !progress().firstFlight.left) {
      const w = dawnWard('ember');
      if (w && insideWard(w, player)) return preyNear((e) => insideWard(w, e) && huntTarget(s.match, e));
    }
    return huntingGround(s);
  }
  if (s.type === 'slay') {
    const match = (e) => e.type === s.foe && e.hp > 0 && (!s.localHunt || e.quest === s.localHunt);
    return [nearest(enemies, 1, match)[0] || { x: s.at[0], y: s.at[1] }];
  }
  const line = pilotMark(s.boss);
  if (line) return [line.points[line.order[story().on[q.id]?.pulled || 0]]];
  return PLACES[s.boss || s.deed]?.() || [];
}
// Movement may wait for the next survey. A kill, harvest or step change cannot:
// a cached corpse used to make Lark announce an empty clearing mid-fight.
function currentObjectives() {
  const active = story().on;
  let i = 0;
  for (const id in active) {
    const q = questById(id);
    if (!q) continue;
    const r = tracking.records[i++], a = active[id];
    if (r?.q !== q || r.s !== (q.steps[a.step] || null) || r.have !== a.have) return false;
    if (r.target?.hp <= 0 && (r.s?.type === 'kill' || r.s?.type === 'slay' || r.s?.type === 'timber')) return false;
  }
  return i === tracking.records.length;
}
export function records(force = false) {
  const chart = chartKey();
  if (!force && tracking.chart === chart && performance.now() < tracking.next && currentObjectives()) return tracking.records;
  tracking.chart = chart;
  tracking.next = performance.now() + 200;
  const items = thingsHere();
  tracking.records = activeQuests().map((q, i) => {
    const s = stepOf(q),
      a = story().on[q.id],
      room = passageHint(q),
      points = room
        ? [room.target]
        : Array.from(
            new Map(
              locate(q, s, items)
                .filter(Boolean)
                .map(chartTarget)
                .map((o) => [o.x + '-' + o.y, o]),
            ).values(),
          ).sort((a, b) => distance(a) - distance(b));
    const text =
      fieldHint(q) ||
      (room
        ? room.text
        : q.id === 'kestrel' && layerOf(player.y) === 'deep'
          ? 'Reach the Feather Forge and climb the ladder to the bell.'
          : s
            ? s.text + (s.count > 1 ? ' · ' + (a.have || 0) + '/' + s.count : '')
            : 'Return to ' + personById(q.giver).name);
    return { q, s, points, text, have: a.have, num: i + 1, target: points[0], active: tracking.id === q.id };
  });
  if (tracking.id && !tracking.records.some((r) => r.active)) tracking.id = '';
  return tracking.records;
}
export function showTarget(r, pin) {
  tracking.id = r?.q.id || '';
  tracking.next = 0;
  if (r?.target) pin.at = { x: r.target.x, y: r.target.y, name: r.q.title, task: tracking.id };
  else if (pin.at?.task) pin.at = null;
}
export function markGiver(id, pin) {
  showTarget(null, pin);
  const { x, y, name } = chartTarget(personById(id));
  pin.at = { x, y, name, giver: id };
}
export function follow(pin) {
  if (pin.at?.bell) {
    const target = bellDestination(player, progress().ringer, false);
    Object.assign(pin.at, { x: target.x, y: target.y });
  }
  if (pin.at?.payroll) {
    const target = signalCart();
    if (!target || progress().hunts?.paid) pin.at = null;
    else Object.assign(pin.at, { x: target.x, y: target.y });
  }
  if (pin.at?.giver) {
    const target = chartTarget(personById(pin.at.giver));
    if (target) Object.assign(pin.at, { x: target.x, y: target.y, name: target.name });
  }
  const log = records();
  let r = log.find((r) => r.active);
  if (!r && pin.at?.giver && distance(pin.at) < 145) {
    // A journal pin on this quest giver can follow the work you just accepted.
    const start = log.find((r) => r.s && isPostal(r.q) && r.q.giver === pin.at.giver);
    if (start?.target) {
      showTarget(start, pin);
      r = start;
    }
  }
  if (pin.at?.task && !r) pin.at = null;
  if (r?.target && (!pin.at || pin.at.task))
    Object.assign((pin.at ??= {}), { x: r.target.x, y: r.target.y, name: r.q.title, task: r.q.id });
  else if (r && !r.target && pin.at?.task) pin.at = null;
  return r;
}
let selected = '';
export function browseQuest(id) {
  selected = id;
}
function zone(o) {
  const court = courtSide(pocketAt(o.x, o.y));
  if (court) return courtName[court];
  if (wreck(o)) return 'The Stranded Mercy';
  if (pocketAt(o.x, o.y) === 'tide') return coast(o.x, o.y)?.name || 'Vesperra';
  if (layerOf(o.y) === 'deep') return 'Underroads';
  if (layerOf(o.y) === 'sky') return 'Skyreach';
  if (o.provinceId) return postName(o.provinceId) || regionAt(o.x, o.y).name;
  if (inCity(o.x, o.y)) return 'Hearthmere';
  return (districtAt(o.x, o.y) || regionAt(o.x, o.y)).name;
}
export function taskBook() {
  const list = records(true),
    done = BOOK.filter((q) => story().done[q.id]);
  const offered = BOOK.filter((q) => available(q) && !personById(q.giver)?.secret).sort(
    (a, b) => distance(personById(a.giver)) - distance(personById(b.giver)),
  );
  const lead = campaignLead();
  // Keep every unlocked lead accessible, even when the suggested route is much shorter.
  const here = pocketAt(player.x, player.y);
  const campaign = offered.includes(lead) ? [lead] : [];
  const trail = [...new Set([...postSuggestions(), expeditionLead(), courtLead()])].filter((q) => q && offered.includes(q));
  const local = offered
    .filter((q) => {
      const giver = personById(q.giver);
      return (
        q !== lead &&
        !trail.includes(q) &&
        !q.prologue &&
        (q.level || 1) <= player.level + 2 &&
        !otherLayer(player, giver) &&
        pocketAt(giver.x, giver.y) === here &&
        distance(giver) <= 3000
      );
    })
    .slice(0, 3);
  // Tavi also offers a level 60 contract. Proximity alone makes it the default after the Glasswing.
  if (!list.length && !campaign.length && !trail.length && !local.length && story().done.ember3) {
    const choices = offered.filter((q) => !q.prologue && q.level <= player.level + 2);
    const current = choices.filter((q) => q.level >= player.level - 3);
    trail.push(...(current.length ? current : choices).slice(0, 2));
  }
  const more = offered.filter((q) => q !== lead && !trail.includes(q) && !local.includes(q));
  const open = [...list.map((r) => r.q), ...campaign, ...trail, ...local, ...more];
  const recommended = postJourney();
  const q =
    open.find((q) => q.id === selected) || list.find((r) => r.active)?.q || open.find((q) => q === recommended) || open[0];
  const button = (choice, mark, detail) =>
    '<button data-book="' +
    choice.id +
    '" class="' +
    (choice === q ? 'selected' : '') +
    '"><i>' +
    mark +
    '</i><span>' +
    safe(choice.title) +
    '<small>' +
    (choice === lead ? 'Campaign · ' : choice.calling ? 'Class · ' : choice.steps[0]?.localHunt ? 'Hunt · ' : '') +
    safe(detail) +
    '</small></span></button>';
  const offer = (quest) => {
    const giver = personById(quest.giver);
    const at = local.includes(quest) ? Math.round(distance(giver) / 10) + ' m' : zone(giver);
    return button(quest, '!', at + ' · Lv ' + (quest.level || 1));
  };
  const left =
    '<div class="entries">' +
    (list.length ? '<h4>Active · ' + list.length + '</h4>' : '') +
    list
      .map((r) => button(r.q, r.num, r.active ? 'Tracking' : r.s ? (r.target ? zone(r.target) : 'Hunting') : 'Ready to return'))
      .join('') +
    (campaign.length ? '<h4>Next chapter</h4>' + offer(lead) : '') +
    (trail.length ? '<h4>Expeditions</h4>' + trail.map(offer).join('') : '') +
    (local.length ? '<h4>Nearby</h4>' + local.map(offer).join('') : '') +
    (more.length
      ? '<details class="worldLeads"' +
        (more.includes(q) ? ' open' : '') +
        '><summary>Wider world · ' +
        more.length +
        '</summary>' +
        more.map(offer).join('') +
        '</details>'
      : '') +
    (!open.length ? '<p>All known quests complete.</p>' : '') +
    '</div>';
  let sheet = '<div class="parchment">No active leads. Explore the towns and the two faction capitals to find more work.</div>';
  if (q) {
    const rec = list.find((o) => o.q === q),
      giver = personById(q.giver),
      place = rec ? rec.target : chartTarget(giver);
    const destination = place
      ? otherLayer(player, place) || zone(place) + ' · ' + Math.round(distance(place) / 10) + ' m'
      : 'Waiting for targets';
    const body =
      (place?.name?.startsWith('Ferry to ') ? place.name + ' · ' : '') +
      (rec ? rec.text : 'Speak to ' + giver.name + ' to take this quest.');
    const stage = rec && rec.s ? story().on[q.id].step + 1 : null;
    const special = roadPrize(q);
    const prize = special || (q.reward.relic && questRelic(q));
    const actions = rec
      ? '<button data-track="' +
        q.id +
        '">' +
        (rec.active ? 'Untrack' : 'Track quest') +
        '</button>' +
        (place ? '<button data-locate="' + q.id + '">Show on map</button>' : '')
      : '<button data-lead="' + q.giver + '">Find giver</button>';
    sheet =
      '<div class="parchment"><span class="inkKicker">' +
      safe(destination) +
      '</span><h3>' +
      safe(q.title) +
      '</h3><b>' +
      safe(giver.name) +
      ' · Suggested level ' +
      (q.level || 1) +
      '</b>' +
      '<p class="questStory">' +
      safe(rec ? (rec.s ? rec.s.journal : q.report) || q.intro.at(-1) : q.intro[0]) +
      '</p><h5>' +
      (stage ? 'Objective ' + stage + ' of ' + q.steps.length : rec ? 'Complete' : 'New lead') +
      '</h5><p class="taskText">' +
      safe(body) +
      '</p>' +
      '<h5>Rewards</h5><div class="rewards">' +
      icon(14) +
      (prize ? itemArt(prize) : '') +
      '<b>' +
      safe(rewardText(q.reward, q.id) + dungeonReward(q) + (special && !q.calling ? ' · First clear · ' + special.name : '')) +
      '</b></div><div class="questActions">' +
      actions +
      '</div></div>';
  }
  return (
    '<div class="bookSpread">' +
    left +
    sheet +
    '</div>' +
    (done.length
      ? '<details class="leads"><summary>Completed · ' +
        done.length +
        '</summary><p>' +
        done.map((q) => '✓ ' + safe(q.title)).join('<br>') +
        '</p></details>'
      : '')
  );
}
