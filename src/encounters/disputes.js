// Bellwake's artillery and the Glass Weir's floodgates. Both front lines run on the host, even when no player is there.
import { burst, emit, gameSfx, toast } from '../core/events.js';
import { alivePlayers, forEachHittable } from '../core/party.js';
import { asPlayer, lootState, player, state } from '../core/state.js';
import { battleCue, fronts, moveCompany, muster, sealCompany, sign } from '../enemies/companies.js';
import { grantCurrency } from '../items/loot.js';
import { receiveHealing } from '../player/healing.js';
import { hurtPlayer } from '../player/damage.js';
import { airborne } from '../player/flight.js';
import { killXp } from '../player/progress.js';
import { didService } from '../player/service.js';
import { didDeed } from '../quests/journey.js';
import {
  BURST,
  DEPARTS,
  ESCORT,
  FLIGHT,
  RALLY,
  bridgeOpen,
  captureRadius,
  disputeAt,
  disputeSolid,
  disputes,
  disputeState,
  highTide,
} from '../world/disputes.js';
import { setSupport } from '../world/elevation.js';
import { FACTIONS } from '../world/front.js';
import { needsShipment, routes, secureRoute, supplyDuration } from '../world/prosperity.js';
import { war } from './war.js';

const here = () => disputeAt(player.x, player.y);
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const wait = (at) => Math.max(0, Math.ceil(at - state.time));
const assistance = new WeakMap();
const frontList = [fronts.isle, fronts.weir];
const guarding = (s, id) => !airborne(s.avatar) && distance(s.avatar, disputes[id]) <= captureRadius;
// A line and a sound for everybody on this front, once.
function tell(front, text, sound) {
  const to = front.visitors.map((s) => s.id);
  emit({ type: 'toast', text, to });
  if (sound) emit({ type: 'sfx', name: sound, to });
}

// The news is for everybody, wherever they are. Whoever helped reads the same line with what they earned.
function delivery(id, side, paid = new Map()) {
  secureRoute(id, side);
  if (paid.size) disputeState[id].convoy = { side, at: state.time, defence: false };
  const notice = routes[id].name.toUpperCase() + ' · ' + routes[id].discount + '% OFF FOR ' + supplyDuration / 60 + ' MIN';
  emit({ type: 'toast', text: notice, pid: 0 });
  emit({ type: 'sfx', name: 'horn', pid: 0 });
  for (const [s, gold] of paid) asPlayer(s, () => toast(notice + ' · +' + gold + ' GOLD'));
}

// A party arriving after its army has taken the post can protect a shipment instead.
// No extra gold or capture credit for defending. One guard must stay until the convoy clears.
function escort(front) {
  const ds = disputeState[front.id];
  if (!ds.escortUntil) return;
  if (!ds.owner || ds.owner !== war.pledge || ds.planted !== ds.owner || !front.visitors.some((s) => guarding(s, front.id))) {
    ds.escortUntil = 0;
    ds.convoy = null;
    tell(front, 'CONVOY WITHDREW · RALLY AGAIN AT THE STANDARD');
  } else if (state.time >= ds.escortUntil) {
    ds.escortUntil = 0;
    delivery(front.id, ds.owner);
  }
}

function slain(e) {
  if (e.friend) return;
  const captain = e.role === 'captain';
  killXp(e, captain ? 16 : 4);
  grantCurrency('coin', captain ? 4 : 1);
  didService(captain ? 'captain' : 'kill');
  burst(e.x, e.y, FACTIONS[e.side].color, 10);
  gameSfx('kill');
}

function contribute(id) {
  assistance.set(player, { id, side: war.pledge, until: state.time + 23 });
}

function capture(front, push, seconds) {
  const ds = disputeState[front.id];
  ds.meter = Math.max(-1, Math.min(1, ds.meter + push * seconds));
  if (ds.owner && sign(ds.owner) * ds.meter <= 0) ds.owner = null;
  if (ds.owner || Math.abs(ds.meter) < 1) return;
  ds.owner = ds.meter === 1 ? 'sun' : 'moon';
  const paid = new Map();
  for (const s of front.visitors)
    asPlayer(s, () => {
      const credit = assistance.get(player);
      const helped = credit?.id === front.id && credit.side === ds.owner && credit.until > state.time;
      if (ds.owner === war.pledge && (helped || guarding(s, front.id))) {
        const before = lootState.coins;
        grantCurrency('coin', 8);
        paid.set(s, lootState.coins - before);
        assistance.delete(player);
      }
    });
  if (!paid.size)
    return tell(front, FACTIONS[ds.owner].short + ' TOOK ' + disputes[front.id].sites[0].name.toUpperCase(), 'horn');
  delivery(front.id, ds.owner, paid);
  // Last, because only the latest line stays on screen: an order fulfilled, a new rank, the next step of a quest.
  for (const s of paid.keys())
    asPlayer(s, () => {
      didService('banner');
      didDeed('banner');
    });
}

// Hold the post with troops or a player, with command actions accelerating the capture.
// Off-screen the tide and the dry channel determine which supply column gets through.
function contest(front, advantage, seconds) {
  const f = disputes[front.id],
    ds = disputeState[front.id];
  const players = war.pledge ? front.visitors.filter((s) => guarding(s, front.id)) : [];
  let push = 0;
  for (const e of front.troops)
    if (e.hp > 0 && distance(e, f) <= captureRadius) push += sign(e.side) * (e.role === 'captain' ? 2 : 1);
  if (players.length) push += sign(war.pledge) * (2 + players.length);
  if (ds.planted) push += sign(ds.planted) * 3;
  capture(front, Math.max(-5, Math.min(5, push + sign(advantage) * 0.4)) / 29, seconds);
}

// A broadside has a visible flight and impact window. A commandeered battery fires two shells.
function broadside(side, manual = false) {
  const front = fronts.isle;
  const targets = front.troops.filter((e) => e.side !== side && e.hp > 0);
  if (!manual && war.pledge && side !== war.pledge)
    for (const s of front.visitors) if (distance(s.avatar, disputes.isle) < 370 && !airborne(s.avatar)) targets.push(s.avatar);
  targets.sort((a, b) => distance(disputes.isle, a) - distance(disputes.isle, b));
  for (let i = 0; i < (manual ? 2 : 1); i++) {
    const target = targets[Math.min(i * 2, targets.length - 1)] || disputes.isle;
    disputeState.isle.rounds.push({
      x: Math.round(target.x),
      y: Math.round(target.y),
      side,
      at: state.time + FLIGHT + i * 0.82,
      r: manual ? 174 : 144,
      from: side === 'sun' ? 1 : 2,
      manual,
    });
  }
}

// Only the authority for a given player tests their position. A guest may get repeated copies of a round.
let impactTime = -1;
function checkArtillery() {
  for (const q of disputeState.isle.rounds) {
    if (q.at > state.time || q.at <= impactTime) continue;
    forEachHittable(() => {
      if (war.pledge && war.pledge !== q.side && player.inv <= 0 && distance(player, q) < q.r)
        hurtPlayer(Math.ceil(player.max * 0.23), 0.66, 7, 'Broadside');
    });
  }
  impactTime = state.time;
}

function fireBatteries(front, advantage) {
  const ds = disputeState.isle;
  if (!front.volley || front.volley <= state.time) {
    const volley = (front.barrage = (front.barrage || 0) + 1);
    broadside(volley % 3 === 0 ? advantage : volley % 2 === 0 ? 'sun' : 'moon');
    front.volley = state.time + 5.6;
  }
  for (const q of ds.rounds) {
    if (q.hit || q.at > state.time) continue;
    q.hit = true;
    for (const e of front.troops) {
      if (e.side === q.side || e.hp <= 0 || distance(e, q) > q.r) continue;
      e.hp = Math.max(0, e.hp - e.max * (q.manual ? 0.62 : 0.32));
      e.hit = 0.16;
      burst(e.x, e.y, '#ffb364', 6);
    }
    battleCue(front, q, 'slam');
  }
  checkArtillery();
  for (let i = ds.rounds.length - 1; i >= 0; i--) if (state.time > ds.rounds[i].at + BURST) ds.rounds.splice(i, 1);
}

function reverseFlow() {
  const ds = disputeState.weir;
  ds.flow = 2 - ds.flow;
  ds.flowUntil = state.time + 36;
  tell(fronts.weir, (ds.flow === 0 ? 'NORTH' : 'SOUTH') + ' SPAN DRAINED · ACTIVATE ITS ESCORT SEAL', 'wave');
}

// The raised bridge is always safe. A flood carries stragglers back to dry land.
// Checking returning visitors too avoids stranding a player who saved on a span.
function washAshore(o, avatar = false) {
  const f = disputes.weir;
  const bridge = f.bridges[2 - disputeState.weir.flow];
  if (
    Math.abs(o.y - bridge.y) > bridge.h / 2 + 5 ||
    Math.abs(o.x - f.x) > bridge.w / 2 + 5 ||
    !disputeSolid('weir', o.x, o.y, o.r)
  )
    return;
  if (avatar && airborne(o)) return;
  o.x = f.x + Math.sign(o.x - f.x || 1) * 462;
  setSupport(o);
  if (avatar) {
    state.moveTarget = null;
    o.tp = (o.tp || 0) + 1;
    toast('THE CURRENT SWEPT YOU ASHORE');
  }
}

function updateDisputes(dt) {
  const ds = disputeState.weir;
  if (!ds.flowUntil) ds.flowUntil = state.time + 36;
  if (ds.flowUntil <= state.time) reverseFlow();
  const alive = alivePlayers();
  for (const front of frontList) {
    const id = front.id,
      isle = id === 'isle',
      own = disputeState[id];
    const advantage = (isle ? highTide(state.time) : ds.flow === 0) ? 'sun' : 'moon';
    const visitors = alive.filter((s) => disputeAt(s.avatar.x, s.avatar.y) === id);
    if (own.planted && own.plantUntil <= state.time) own.planted = null;
    if (!visitors.length || (own.convoy && state.time - own.convoy.at > DEPARTS)) own.convoy = null;
    if (!visitors.length) {
      own.escortUntil = 0;
      if (front.visitors.length) {
        muster(front, [], advantage);
        own.rounds.length = 0;
      }
      // Once per second, resolve the opposing troop columns without creating remote enemies.
      if (Math.floor(state.time) !== Math.floor(state.time - dt))
        capture(front, sign(advantage) * 0.064 + (own.planted ? sign(own.planted) * 0.07 : 0), 1);
      continue;
    }
    muster(front, visitors, advantage);
    if (isle) fireBatteries(front, advantage);
    else {
      for (const s of visitors) asPlayer(s, () => washAshore(player, true));
      for (const e of front.troops) washAshore(e);
    }
    contest(front, advantage, dt);
    escort(front);
  }
}

function atSite() {
  const field = disputes[here()];
  if (!field || airborne()) return -1;
  return field.sites.findIndex((p) => distance(player, p) < 96);
}

function action(i, id, side) {
  const ds = disputeState[id],
    isle = id === 'isle';
  if (!side) return { message: 'Pledge to a ruler to fight here' };
  if (i === 0) {
    const defend = ds.owner === side && needsShipment(id, side);
    if (ds.escortUntil) return { message: 'Guard the convoy · Stay here for ' + wait(ds.escortUntil) + 's' };
    return {
      label: defend
        ? 'Rally and guard a convoy · ' + ESCORT + 's'
        : isle
          ? 'Ring the Storm Bell · Rally marines'
          : 'Prime the Regulator · Rally guards',
      delay: wait(ds.plantUntil),
      perform() {
        ds.planted = side;
        ds.plantUntil = state.time + RALLY;
        contribute(id);
        gameSfx('horn');
        if (defend) {
          ds.escortUntil = state.time + ESCORT;
          ds.convoy = { side, at: ds.escortUntil, defence: true };
        }
        toast(defend ? 'GUARD THE CONVOY · STAY BY THE STANDARD' : 'HOLD THE STANDARD · REINFORCED FOR ' + RALLY + 's');
      },
    };
  }
  if (i >= 5) {
    const n = i - 5;
    if (!bridgeOpen(n * 2)) return { message: 'Seal submerged' };
    return {
      label: 'Summon a flanking captain and two guards',
      delay: wait(ds.seals[n]),
      perform() {
        sealCompany(side, n * 2);
        ds.seals[n] = state.time + 44;
        contribute(id);
        gameSfx('horn');
        toast('ESCORT DEPLOYED · FOLLOW THEM TO THE REGULATOR');
      },
    };
  }
  const index = (i - 1) % 2;
  const from = index === 0 ? 'sun' : 'moon';
  if (from !== side) return { message: FACTIONS[from].short + ' personnel only' };
  if (i >= 3)
    return {
      label: 'Bind wounds · Restore 50% health',
      delay: wait(player.aidReadyAt || 0),
      perform() {
        if (player.hp >= player.max) return toast('ALREADY AT FULL HEALTH');
        receiveHealing(player.max * 0.5);
        player.aidReadyAt = state.time + 24;
        gameSfx('heal');
      },
    };
  return {
    label: isle
      ? 'Fire a double broadside at the enemy'
      : 'Divert current · Drain the ' + (ds.flow === 0 ? 'south' : 'north') + ' span',
    delay: wait(ds.guns[index]),
    perform() {
      ds.guns[index] = state.time + (ds.owner === side ? 10 : 18);
      if (isle) {
        broadside(side, true);
        gameSfx('slam');
        toast('BATTERY FIRED · PRESS THE ATTACK');
      } else reverseFlow();
      contribute(id);
    },
  };
}

function hint() {
  const i = atSite();
  if (i < 0) return '';
  const a = action(i, here(), war.pledge);
  return a.message || 'E · ' + a.label + (a.delay ? ' · ' + a.delay + 's' : '');
}
function start() {
  const i = atSite();
  if (i < 0) return;
  const a = action(i, here(), war.pledge);
  if (a.message || a.delay) return toast(a.message || 'READY IN ' + a.delay + 's');
  a.perform();
}
function status() {
  const id = here();
  if (!id) return '';
  const ds = disputeState[id],
    side = ds.meter >= 0 ? 'sun' : 'moon';
  const holding = ds.owner ? FACTIONS[ds.owner].short : 'CONTESTED';
  const progress = ds.meter === 0 ? '' : FACTIONS[side].sign + ' ' + Math.round(Math.abs(ds.meter) * 100) + '%';
  const score = holding + (progress ? ' ' + progress : '');
  if (!war.pledge) return score + ' · Observer · Pledge at court to fight';
  const clock = (ds.flow === 0 ? 'North' : 'South') + ' seal dry · ' + wait(ds.flowUntil) + 's';
  return score + ' · ' + (id === 'isle' ? 'Hold the Storm Bell' : 'Hold Regulator · ' + clock);
}

export const disputeFight = {
  id: 'disputes',
  busy: () => false,
  joins: (s) => !!disputeAt(s.avatar.x, s.avatar.y),
  reset() {},
  state: disputeState,
  owns: (e) => e.kind === 'company',
  update: updateDisputes,
  updateMob: moveCompany,
  kill: slain,
  hint,
  start,
  status,
  guestTick: checkArtillery,
};
