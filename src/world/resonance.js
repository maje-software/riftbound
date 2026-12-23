// Personal exploration challenges. Only the host runs the clock, checks pickups and awards gear.
import { brandHint, watchBrands, takeBrand } from './brands.js';
import { state, player } from '../core/state.js';
import { gameSfx, toast, burst } from '../core/events.js';
import { progress } from '../player/progress.js';
import { grantCurrency } from '../items/loot.js';
import { addRelic } from '../items/gear.js';
import { enemies } from './map.js';
import { belfries, pitches, tune, noteColors } from './caves.js';
import { guardMob, launchPad, sailCourse, islands, raceSeconds } from './sky.js';
import { layerOf } from './layers.js';

const near = (h, r) => Math.hypot(player.x - h.x, player.y - h.y) < r;
const touched = () => belfries.find((b) => near(b, 87));
const meadow = () => islands.find((o) => o.kind === 'meadow' && near(o, 82));
const flowerId = (o) => islands.indexOf(o);
export const picked = (o) => progress().nectar?.includes(flowerId(o));
const onPad = () => near(launchPad, 80);
const words = () =>
  tune
    .map((k) => pitches[k])
    .join(' · ')
    .toUpperCase();
export function signalHint() {
  if (layerOf(player.y) === 'deep') {
    const signal = brandHint();
    if (signal) return signal;
    const b = touched();
    if (b) return 'E · ' + (b.play ? 'PLAY ' : 'WAKE ') + pitches[b.note].toUpperCase() + ' BELL';
  } else if (layerOf(player.y) === 'sky') {
    if (onPad()) return 'E · ' + (player.sailUntil ? 'RESTART' : 'START') + ' SKY RELAY · ' + raceSeconds + 's';
    const q = meadow();
    if (q && !picked(q)) return 'E · GATHER A STAR LILY';
  }
  return '';
}
// Whether one of its guards still lives: then it cannot be woken.
export const warded = (b) => !b.play && enemies.some((e) => e.bellNote === b.note && e.hp > 0);
function bell(b) {
  const p = progress(),
    keys = (p.resonators ??= []);
  const n = b.note;
  if (warded(b)) return toast('BREAK THE WARD · DEFEAT THE BELL GUARDS');
  gameSfx('bell' + n);
  burst(b.x, b.y - 30, noteColors[n], 14);
  if (!b.play) {
    if (!keys.includes(n)) {
      keys.push(n);
      grantCurrency('coin', 16);
    }
    return toast(
      keys.length === 3 ? 'SUNKEN CHOIR · ' + words() : pitches[n].toUpperCase() + ' AWAKES · ' + keys.length + ' / 3 BELLS',
    );
  }
  if (p.choir) return toast('THE SUNKEN CHOIR SINGS AGAIN');
  if (keys.length < 3)
    return toast(
      'SILENT · WAKE THE BELLS OF ' +
        belfries
          .slice(0, 3)
          .filter((h) => !keys.includes(h.note))
          .map((h) => h.name.toUpperCase())
          .join(' · '),
    );
  let step = p.melody || 0;
  if (tune[step] !== n) {
    p.melody = 0;
    return toast('THE CHOIR FALLS SILENT · ' + words());
  }
  p.melody = ++step;
  if (step < tune.length) return toast('HARMONY · ' + step + ' / ' + tune.length);
  p.choir = true;
  addRelic(
    {
      name: 'Canticle of Glass',
      equipSlot: 'trinket',
      icon: '♫',
      stats: { leech: 2, healing: 4, reduction: 2 },
      lore: 'Held to the ear, it still rings four times.',
    },
    'Rare',
  );
  grantCurrency('coin', 60);
  gameSfx('victory');
  toast('SUNKEN CHOIR · CANTICLE OF GLASS · +60 GOLD');
}
export function playSignal() {
  if (brandHint()) return takeBrand();
  const b = touched();
  if (b) return bell(b);
  if (onPad()) {
    player.sailUntil = state.time + raceSeconds;
    player.sailLeg = 0;
    gameSfx('horn');
    return toast('SKY RELAY · HOLD FLIGHT · FOLLOW THE GOLDEN GATES');
  }
  const q = meadow();
  if (!q || picked(q)) return;
  const samples = (progress().nectar ??= []);
  samples.push(flowerId(q));
  gameSfx('heal');
  burst(q.x, q.y, '#fff0b4', 13);
  grantCurrency('coin', 5);
  if (samples.length === 3) {
    addRelic(
      {
        name: 'Star Lily Crown',
        equipSlot: 'head',
        icon: '✿',
        stats: { healing: 4, haste: 3, vitality: 6 },
        lore: 'A circlet of three dawns, plucked above the rain.',
      },
      'Rare',
    );
    return toast('BLOOM COMPLETE · STAR LILY CROWN');
  }
  toast(samples.length > 3 ? 'STAR LILY · +5 GOLD' : 'STAR LILIES · ' + samples.length + ' / 3 MEADOWS');
}
// The first visitor wakes each pack for the whole room. Once a ward is broken
// everyone can touch that bell. A solo save carries each acquired tone forward.
const awake = new Set();
export function trackSignals() {
  if (layerOf(player.y) === 'deep') {
    watchBrands();
    for (const b of belfries) {
      if (b.play || awake.has(b.note) || !near(b, 690) || progress().resonators?.includes(b.note)) continue;
      awake.add(b.note);
      for (const i of [-1, 0, 1]) {
        const ranged = i === 0;
        enemies.push(
          guardMob(ranged ? 'gloomSeer' : 'caveCrawler', b.x + 152 * i, b.y + (ranged ? -154 : 80), ranged ? 360 : 485, {
            bellNote: b.note,
            respawnDelay: -1,
            damage: ranged ? 17 : 20,
            ...(ranged ? { range: 245, shotCd: 1.1 } : {}),
          }),
        );
      }
    }
  }
  if (!player.sailUntil) return;
  if (layerOf(player.y) !== 'sky' || state.time > player.sailUntil) {
    player.sailUntil = 0;
    return toast('RELAY ENDED · RETRY AT THE SANCTUM');
  }
  const gate = sailCourse[player.sailLeg];
  if (!player.alt || !gate || !near(gate, 137)) return;
  burst(gate.x, gate.y, '#ffd46d', 12);
  gameSfx('bell' + (player.sailLeg % 3));
  if (++player.sailLeg < sailCourse.length) return;
  const time = +(raceSeconds - (player.sailUntil - state.time)).toFixed(2);
  player.sailUntil = 0;
  const p = progress(),
    first = p.relayBest === undefined;
  if (first) {
    addRelic(
      {
        name: 'Kestrel Band',
        equipSlot: 'ring',
        icon: '◌',
        stats: { crit: 3, haste: 4, damage: 2 },
        lore: 'Eight crossings, one unbroken breath.',
      },
      'Rare',
    );
    grantCurrency('coin', 45);
  }
  p.relayBest = Math.min(p.relayBest ?? Infinity, time);
  toast('RELAY · ' + time + 's · ' + (first ? 'KESTREL BAND + 45 GOLD' : 'BEST ' + p.relayBest + 's'));
  gameSfx('victory');
}
