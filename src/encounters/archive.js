// Orryx, the last witness. The host writes each chapter. Each peer reads its own feet against the same score.
import { player, slots, asPlayer, state, curSlot } from '../core/state.js';
import { forEachHittable } from '../core/party.js';
import { bossSay, gameSfx, burst, shakeAtLeast, toast, uiChanged } from '../core/events.js';
import { advanceMark, spawnHazard } from '../combat/hazards.js';
import { enemies } from '../world/map.js';
import {
  archive as a,
  archiveDoor,
  archiveExit,
  archivePoint,
  archiveSeals,
  inArchive,
  archiveHall as room,
} from '../world/archive.js';
import { jumpHeight } from '../world/air.js';
import { airborne } from '../player/flight.js';
import { dismount } from '../player/mounts.js';
import { hurtPlayer } from '../player/damage.js';
import { progress, gainXp } from '../player/progress.js';
import { dropPattern } from '../items/gear.js';
import { grantCurrency } from '../items/loot.js';
import { dungeonTeleport } from './dungeon.js';
import { encounterActive, fightBusyToast } from './rules.js';
import { watchPlayers, ahead } from './predict.js';

const { cos, sin, PI, hypot, min, max, abs } = Math;
const distance = (a, b = player) => hypot(a.x - b.x, a.y - b.y);
const owns = (e) => e.kind === 'orryx';
const participants = () => slots.filter((s) => inArchive(s.avatar) && !s.sim.dead);
const present = () => slots.filter((s) => inArchive(s.avatar));
const each = (fn) => {
  for (const s of present()) asPlayer(s, fn);
};
const boss = () => enemies.find((e) => owns(e) && e.hp > 0);
const initial = () => ({
  mode: 'empty',
  seals: 0,
  phase: 0,
  cycle: 0,
  clock: 0,
  elapsed: 0,
  cast: '',
  text: '',
  marks: [],
  partySize: 0,
  deadline: 210,
});
Object.assign(a, initial());
export { a as archive };
const title = 'Orryx, the Last Witness';
export const titleParts = ['', 'The Scribe', 'The Many-Eyed', 'The Last Second'];
const altar = archivePoint(0, 20);
const down = archivePoint(0, 1450);
const stage = () => a.mode === 'fight' || a.mode === 'turn';
// Orryx's recorded lines (assets/voice/orryx-*.mp3), for everybody in the hall, alive or not.
let standing = 0; // fighters alive a tick ago
const say = (clip, text) => each(() => bossSay('ORRYX', text, 'orryx-' + clip));
function reset() {
  Object.assign(a, initial());
  for (let i = enemies.length - 1; i >= 0; i--) if (owns(enemies[i])) enemies.splice(i, 1);
}
function hint() {
  if (airborne() || player.jumpT) return '';
  if (distance(archiveDoor) < 96) return 'E · THE HOLLOW ARCHIVE · MYTHIC ENDGAME';
  if (!inArchive(player)) return '';
  if (distance(archiveExit) < 106) return stage() ? 'THE ARCHIVE IS SEALED' : 'E · RETURN TO SALT CATHEDRAL';
  if (a.mode === 'cleared' && distance(room) < 144) return 'E · LEAVE THE ARCHIVE';
  if (a.mode !== 'ready') return '';
  for (const [i, p] of archiveSeals.entries())
    if (distance(p) < 106 && !(a.seals & (1 << i))) return i ? 'E · READ THE LAST HOUR' : 'E · READ THE FIRST HOUR';
  if (distance(altar) < 126) return a.seals === 3 ? 'E · SUMMON ORRYX · MYTHIC' : 'BREAK THE WEST AND EAST SEALS';
  return '';
}
function travel(p) {
  dismount();
  Object.assign(player, { alt: 0, flying: false, holdFly: 0, jumpT: 0, flipAt: 0, landT: 0 });
  dungeonTeleport(p.x, p.y);
  gameSfx('archiveDoor');
}
function start() {
  if (!hint()) return;
  if (!inArchive(player)) {
    if (encounterActive('archive') || stage()) return fightBusyToast();
    if (a.mode === 'empty') {
      const learned = progress().archiveOpened;
      Object.assign(a, {
        mode: 'ready',
        seals: learned ? 3 : 0,
        text: learned ? 'Return to the central lectern' : 'Read both volumes in the west and east alcoves',
      });
    }
    travel(down);
    return;
  }
  if (stage()) return toast('NO EXIT UNTIL THE LAST PAGE');
  if (distance(archiveExit) < 106 || a.mode === 'cleared') return travel({ ...archiveDoor, y: archiveDoor.y + 74 });
  if (a.mode !== 'ready') return;
  const i = archiveSeals.findIndex((p) => distance(p) < 106);
  if (i >= 0) {
    a.seals |= 1 << i;
    if (a.seals === 3)
      each(() => {
        progress().archiveOpened = true;
      });
    a.text =
      a.seals === 3
        ? 'Both volumes open · Summon Orryx at the central lectern'
        : i
          ? 'Read the west volume'
          : 'Read the east volume';
    gameSfx(i ? 'bell2' : 'bell0');
    burst(player.x, player.y, '#94f8ce', 18);
    each(() => toast(i ? 'THE LAST HOUR · SHELTER BEHIND A PILLAR WHEN THE EYE OPENS' : 'THE FIRST HOUR · JUMP THE AMBER RINGS'));
    return;
  }
  if (a.seals !== 3) return toast('OPEN THE TWO VOLUMES FIRST');
  const team = participants();
  a.mode = 'fight';
  a.phase = 1;
  a.elapsed = 0;
  a.partySize = team.length;
  for (const s of team)
    asPlayer(s, () => {
      dismount();
      if (distance(room) > 560 || player.y > room.y + 430)
        travel(archivePoint((team.indexOf(s) - (team.length - 1) / 2) * 85, 325));
    });
  awaken(team);
}
function awaken(team) {
  const level = max(55, ...team.map((s) => s.avatar.level));
  // At the pull account for time a warrior spends running back from shelter and a healer's lower damage.
  // Freeze the average for all three chapters. Downing a party member must never soften the armour.
  if (a.phase === 1) {
    const scale = { warrior: 0.6, hemomancer: 0.26 };
    a.resistance = team.reduce((sum, s) => sum + (scale[s.avatar.classId] ?? 0.84), 0) / team.length;
    a.level = level;
  }
  const hp = Math.round((29200 + min(30, a.level - 55) * 474) * (1 + 0.78 * (a.partySize - 1)));
  const armour = 1 / (1 + Math.sqrt(min(69, a.level - 10)) * a.resistance);
  const e = {
    kind: 'orryx',
    name: title,
    x: room.x,
    y: room.y - 112,
    r: 62,
    hp,
    max: hp,
    boss: true,
    dungeonBoss: true,
    ai: { state: 'combat' },
    face: PI / 2,
    hit: 0,
    slow: 0,
    armour,
    takes: armour,
    anim: 0,
    phase: a.phase,
    cast: '',
    wind: 0,
    pace: 1,
    clock: 0,
  };
  enemies.push(e);
  a.cycle = 0;
  if (a.phase === 1) {
    tell(e, 'wake', 'The book opens · Jump amber, dodge crimson', 2.8, 0.35);
    gameSfx('archiveDoor');
    say('greet', 'Do not be afraid. I am not here to hurt you. I am only here... to walk with you.');
  } else {
    // An unobstructed centre and four pillars. The boundary of each shadow uses the same two tangents as the art.
    tell(e, 'eye', 'The eye opens · Hide behind a pillar', 5.65, 1);
    mark('eye', e, 5.65, 215, { life: 0.75 });
    each(() => toast('CHAPTER ' + (a.phase === 2 ? 'II' : 'III') + ' · BREAK LINE OF SIGHT'));
    if (a.phase === 2) say('stern', 'No. No bargains. No games. I have heard them all, and I have never lost.');
    else say('angry', 'You cannot cheat me! Every door you run through... leads to me!');
  }
}
function kill(e) {
  if (!stage()) return;
  a.marks.length = 0;
  a.deathX = e.x;
  a.deathY = e.y;
  a.collapse = state.time;
  a.mode = a.phase < 3 ? 'turn' : 'fall';
  a.clock = a.phase < 3 ? 1.35 : 3.2;
  a.text = a.phase < 3 ? 'The page turns · Find a pillar' : 'The final name is restored';
  each(() => {
    gameSfx('archiveBreak');
    shakeAtLeast(8);
  });
  if (a.phase < 3) return;
  for (const s of present())
    asPlayer(s, () => {
      const p = progress();
      grantCurrency('coin', 160);
      if (!p.bosses.includes('orryx')) {
        p.bosses.push('orryx');
        (p.titles ??= []).push('Keeper of the Last Hour');
        dropPattern(e,
          {
            equipSlot: 'trinket',
            name: 'The Thirteenth Hour',
            icon: '✧',
            stats: { vitality: 45, haste: 12, crit: 8, damage: 10, reduction: 5 },
            effect: 'hourglass',
            lore: 'Every thirteenth hit restores 1.3 seconds of signature cooldown and shields 10% of maximum health for 3 seconds. Once every 13 seconds.',
          },
          'Legendary',
        );
        gainXp(960);
        toast('LEGENDARY · THE THIRTEENTH HOUR');
      } else toast('THE LAST WITNESS FALLS · +160 GOLD');
      uiChanged('bag');
      uiChanged('frontRefresh');
    });
}
function mark(type, p, wait, damage, extra = {}) {
  a.marks.push(spawnHazard({ type, x: p.x, y: p.y, wait, damage, life: 0.35, r: 0, age: 0, ...extra }));
}
function tell(e, cast, text, duration, recover) {
  a.cast = cast;
  a.text = text;
  Object.assign(e, { cast, wind: duration, pace: duration, recover, clock: duration + recover });
  if (cast !== 'wake') each(() => gameSfx(cast === 'eye' ? 'archiveEye' : cast === 'rewrite' ? 'timeStops' : 'warning'));
}

export function sheltered(h, p) {
  const dx = p.x - h.x,
    dy = p.y - h.y,
    d2 = dx * dx + dy * dy;
  if (d2 < 1) return false;
  return room.pillars.some(([x, y]) => {
    const u = room.x + x - h.x,
      v = room.y + y - h.y,
      t = (u * dx + v * dy) / d2;
    return t > 0 && t < 1 && (u - dx * t) ** 2 + (v - dy * t) ** 2 < 62 ** 2;
  });
}
// The joints on the actual paving run through the room's origin.
export const tilePitch = 120, tileHeight = 80;
export const tileDelay = (h, col) => h.wait + (10 + h.dir * col) * 0.102;
export const strokeAngle = (h, t) => h.angle + h.spin * max(0, t);
export function strikes(h, p, t) {
  const x = p.x - h.x,
    y = p.y - h.y,
    r = hypot(x, y),
    angle = Math.atan2(y, x);
  switch (h.type) {
    case 'eye':
      return !sheltered(h, p);
    case 'erase':
      return true;
    case 'impact':
      return r < h.r;
    case 'ink':
      return r < h.r;
    case 'ward':
      return r > h.r;
    case 'wave':
      return abs(r - t * h.speed) < 24 && jumpHeight(p) < 19;
    case 'blades':
      return r > 86 && abs(sin((angle - h.angle) * h.count * 0.5)) < 0.56;
    case 'stroke':
      return abs(x * sin(h.angle) - y * cos(h.angle)) < h.r;
    case 'hands': {
      const theta = angle - strokeAngle(h, t);
      return r > 68 && min(abs(sin(theta) * r), abs(cos(theta) * r)) < h.r;
    }
    case 'margin':
      return abs(h.vertical ? x : y) > h.r;
    case 'tiles': {
      const col = Math.floor(x / tilePitch),
        row = Math.floor(y / tileHeight);
      const dt = h.age - tileDelay(h, col);
      return dt >= 0 && dt < 0.34 && (col + row + h.parity) % 2 === 0 && jumpHeight(p) < 19;
    }
  }
  return false;
}
const labels = {
  eye: 'THE OPEN EYE',
  erase: 'THE LAST SECOND',
  impact: 'FALLING CROWN',
  ink: 'INK ECHO',
  ward: 'UNWRITTEN',
  wave: 'TOLL OF HOURS',
  blades: 'BLADE CHOIR',
  stroke: 'RED LETTER',
  hands: 'MINUTE HANDS',
  tiles: 'THE FLOOR TURNS',
  margin: 'REDACTED',
};
function hazards(step, guest = false) {
  for (let i = a.marks.length - 1; i >= 0; i--) {
    const h = a.marks[i];
    const dt = advanceMark(h, step, guest);
    const t = h.age - h.wait;
    if (t > h.life) {
      a.marks.splice(i, 1);
      continue;
    }
    if (t < 0) continue;
    if (t < dt && inArchive(player)) {
      gameSfx(h.type === 'wave' ? 'bell1' : h.type === 'eye' ? 'archiveBreak' : h.type === 'tiles' ? 'iceSlide' : 'slam');
      if (['eye', 'impact', 'erase'].includes(h.type)) shakeAtLeast(7);
    }
    forEachHittable(() => {
      if (!inArchive(player) || h['struck' + curSlot.id]) return;
      const judgement = ['eye', 'ward', 'erase'].includes(h.type);
      // A successful cover check is final, even while the flare fades out.
      if (judgement) h['struck' + curSlot.id] = true;
      if (!strikes(h, player, t) || (!judgement && player.inv > 0)) return;
      h['struck' + curSlot.id] = true;
      hurtPlayer(Math.ceil((player.max * h.damage) / 100), 0.43, 5, labels[h.type]);
    });
  }
}

const cycles = [
  ['blades', 'ink', 'wave', 'stroke', 'tiles', 'margins', 'rush', 'ink', 'eye'],
  ['tiles', 'wave', 'rush', 'hands', 'ink', 'margins', 'stroke', 'blades', 'rewrite', 'eye'],
  ['hands', 'tiles', 'blades', 'wave', 'rush', 'rewrite', 'ink', 'margins', 'stroke', 'eye'],
];
const lead = (p, dt) => ahead(p, dt, { x: room.x, y: room.y, r: 1000 });
function plan(e, party) {
  const phase = a.phase,
    extra = phase - 1,
    last = phase === 3;
  const list = cycles[extra],
    cast = list[a.cycle++ % list.length];
  const target = party[(a.cycle - 1) % party.length].avatar;
  const predicted = lead(target, 0.23),
    dir = a.cycle % 2 ? 1 : -1;
  const angle = Math.atan2(predicted.y - e.y, predicted.x - e.x);
  const rest = last ? 0.28 : extra ? 0.42 : 0.64;
  if (a.elapsed >= a.deadline) {
    if (e.cast !== 'erase') say('time', 'It is time. It is always time, in the end. Even for kings.');
    tell(e, 'erase', 'Midnight · The Archive closes', 1.4, 0.1);
    mark('erase', e, 1.4, 900);
    return;
  }
  // Two opposing pages fold over a very narrow strip. Alternate the crease, then
  // send a toll down it. Keep both folds reachable from the target's last position.
  if(cast==='margins'){
    const fold=last?1.19:1.46;
    tell(e,cast,'Redaction · Stay between the mint lines, jump the toll',fold,1.39+rest);
    const x=target.x-room.x,y=target.y-room.y;
    for(let j=0;j<2;j++){
      const vertical=(dir===1)===(j===0);
      const shift=(vertical?x:y)*.68+(j?-dir:dir)*96;
      const hinge=vertical?archivePoint(max(-665,min(665,shift)),0):archivePoint(0,max(-504,min(510,shift)));
      mark('margin',hinge,fold+j*1.32,116,{r:106-12*extra,vertical,life:.24});
    }
    mark('wave',e,fold-.12,78,{speed:390+extra*35,life:4.5});
  } else if (cast === 'blades') {
    const count = 6 + extra;
    tell(e, cast, 'Blade choir · Step between the red fans or close in', 1.19, rest + extra * 0.57);
    for (let j = 0; j < phase; j++) mark(cast, e, 1.19 + j * 0.57, 78, { angle: angle + (j * PI) / count, count });
  } else if (cast === 'wave') {
    tell(e, cast, extra?'Split toll · Dodge the line and jump':'Toll of hours · Jump the amber rings', 1.06, rest + phase * 1.04);
    if(extra)mark('stroke',e,1.64,76,{r:44,angle});
    for (let j = 0; j <= extra; j++) mark('wave', e, 1.06 + j * 1.04, 94, { speed: 400 + extra * 46, life: 4.5 });
  } else if (cast === 'ink') {
    tell(e, cast, 'Ink echoes · Keep moving, leave your trail behind', 1.04, rest + 1.25 + 0.36 * extra);
    // Leave old footprints in the book, then burst each of them in the order written.
    for (const s of party) {
      for (let i = 0; i < phase + 1; i++) mark('ink', lead(s.avatar, i * 0.31), .89 + i * 0.36, 66, { r: 84 + i * 7 });
    }
  } else if (cast === 'stroke') {
    tell(e, cast, 'Red letter · Cross the space between strokes', 1.2, rest + 1.65);
    for (let j = 0; j < 3 + extra; j++)
      mark('stroke', e, 1.08 + j * 0.34, 83, { r: 43, angle: angle + (j * dir * PI) / (3 + extra) });
  } else if (cast === 'tiles') {
    tell(e, cast, 'Turning pages · Jump or step onto unmarked marble', 1.23, rest + 2.4);
    mark('tiles', room, 1.23, 96, { dir, parity: (a.cycle+phase) % 2, life: 2.55 });
    if(extra)mark('ink',predicted,2.12,83,{r:124});
    if(last)mark('wave',e,1.47,82,{speed:438,life:4.45});
  } else if (cast === 'hands') {
    tell(e, cast, 'Broken clock · Leave the centre and follow the hands', 1.43, 3.8 + rest);
    mark('hands', e, 1.43, 104, { angle: angle - 0.48 * dir, r: 36, spin: dir * (last ? 1.16 : .93), life: 3.8 });
    mark('ink',e,2.22,126,{r:154,life:2.92});
    if(last)mark('wave',e,3.04,83,{speed:430,life:4.4});
  } else if (cast === 'rush') {
    const land = lead(target, 0.52);
    e.fromX = e.x;
    e.fromY = e.y;
    e.toX = room.x + max(-524, min(524, land.x - room.x));
    e.toY = room.y + max(-534, min(505, land.y - room.y));
    const at = { x: e.toX, y: e.toY };
    tell(e, cast, 'Falling crown · Clear the landing, then jump', 1.72, rest + 1.18);
    mark('impact', at, 1.72, 122, { r: 196 });
    mark('wave', at, 2.1, 86, { speed: 442, life: 4.4 });
    if(extra)mark('ink',{x:e.fromX,y:e.fromY},2.48,92,{r:171});
  } else if (cast === 'rewrite') {
    // Every hero gets the same ordered sequence. The next safe ring shows while the previous one closes.
    const positions = last
      ? [
          [0, -94],
          [277, 124],
          [-52, 242],
        ]
      : [
          [0, -94],
          [-249, 108],
        ];
    tell(e, cast, 'Unwritten · Enter the numbered mint wards in order', 5.1, rest + 2.12 * (positions.length - 1));
    positions.forEach(([x, y], i) =>
      mark('ward', archivePoint(dir * x, y), 5.1 + i * 2.12, 220, { r: last ? 88 : 103, index: i + 1, life: 0.24 }),
    );
  } else {
    // Return to the centre for a predictable sightline to all four pillars.
    e.x = room.x;
    e.y = room.y - 112;
    tell(e, 'eye', 'The open eye · Hide behind a pillar', last ? 4.92 : 5.5, rest + 0.45);
    mark('eye', e, e.wind, 226, { life: 0.65 });
  }
}
function act(e, dt) {
  e.hit = max(0, e.hit - dt);
  e.anim += dt;
  e.clock -= dt;
  e.wind = max(0, e.wind - dt);
  const team = participants();
  if (!team.length) return;
  const near = team.reduce((p, s) => (distance(s.avatar, e) < distance(p, e) ? s.avatar : p), team[0].avatar);
  e.face = Math.atan2(near.y - e.y, near.x - e.x);
  if (e.cast === 'rush') {
    const p = min(1, max(0, (1 - e.wind / e.pace - 0.34) / 0.66));
    e.x = e.fromX + (e.toX - e.fromX) * p;
    e.y = e.fromY + (e.toY - e.fromY) * p;
  }
  if (a.elapsed >= a.deadline && e.cast !== 'erase') {
    a.marks.length = 0;
    plan(e, team);
  } else if (e.clock <= 0) plan(e, team);
}
function update(dt) {
  if (a.mode === 'empty') return;
  const party = participants();
  // A fighter died in the hall: the last one, or one of several.
  if (stage() && party.length < standing && present().some((s) => s.sim.dead)) {
    if (party.length) say('kind', 'You were brave. Braver than you know. Come. The hard part is over.');
    else say('farewell', 'Rest now. I will take it from here.');
  }
  standing = party.length;
  if (!party.length) return reset();
  if (stage()) {
    a.elapsed += dt;
    watchPlayers(dt);
    if (a.mode === 'turn' && (a.clock -= dt) <= 0) {
      a.mode = 'fight';
      a.phase++;
      awaken(party);
    }
  } else if (a.mode === 'fall' && (a.clock -= dt) <= 0) {
    a.mode = 'cleared';
    a.phase = 4;
    a.text = 'The names are free · Leave by the central book or south gate';
    each(() => gameSfx('victory'));
  }
  hazards(dt);
}
export const archiveFight = {
  id: 'archive',
  state: a,
  busy: () => a.mode !== 'empty',
  owns,
  reset,
  kill,
  updateMob: act,
  update,
  hint,
  start,
  hazards: () => [['Ink', a.marks]],
  syncSkip: ['marks'],
  guestTick: (dt) => hazards(dt, true),
  everywhere: true,
  bar() {
    if (!inArchive(player) || !stage()) return null;
    const e = boss(),
      frac = e ? e.hp / e.max : 0;
    return {
      title: title.toUpperCase() + ' · ' + titleParts[a.phase].toUpperCase(),
      status: a.text + ' · ' + (a.elapsed >= a.deadline ? 'MIDNIGHT' : Math.ceil(a.deadline - a.elapsed) + 's'),
      share: (3 - a.phase + frac) / 3,
      angry: a.phase === 3,
      spirit: a.phase === 2,
    };
  },
  status: () => (inArchive(player) ? a.text : ''),
  marks: () => [[archiveDoor.x, archiveDoor.y, '#94f6dc', 6, '✦', 'Hollow Archive · Mythic']],
  journal: () => ({
    title: 'The Hollow Archive · Mythic',
    text: 'Descend Widow’s Well and follow the Underroads to Salt Cathedral. Enter the north arch. Read the west and east books, then open the central volume. The Last Witness records every movement. Hide from his eye, jump amber rings and follow the numbered wards. Midnight falls in 210 seconds.',
  }),
};
