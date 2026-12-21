// The list of all bosses and events. The rest of the game only knows them through this list.
import {hemonFight} from './hemon.js';
import { musterFight } from './muster.js';
import { breachFight } from './breach.js';
import { titanFight } from './titan.js';
import { archiveFight } from './archive.js';
import { refugeFight } from './refuges.js';
import { nocturneFight } from './nocturne.js';
import { watchFight } from './watch.js';
import { disputeFight } from './disputes.js';
import { wyrmFight } from './wyrm.js';
import { roadFight } from './roadwatch.js';
import { tideFight } from './tide.js';
import { belfryFight } from './belfry.js';
import { warrenFight } from './warren.js';
import { ancientFight } from './ancient.js';
import { arenaFight } from './arena.js';
import { bloodFight } from './blood.js';
import { dungeonFight } from './dungeon.js';
import { frontierFight } from './frontier.js';
import { matriarchFight } from './matriarch.js';
import { mawFight } from './maw.js';
import { voidFight } from './null.js';
import { ritualFight } from './ritual.js';
import { warFight } from './war.js';
import { eliteFight } from '../enemies/elites.js';
import { rareFight } from '../enemies/rares.js';
import { talkFight } from '../quests/talk.js';
import { exploringFight } from '../world/exploring.js';
import { worksFight } from './works.js';

// Each fight is described at the end of its own file. Everything except id, busy and reset is optional:
//   id              unique name; also the key in render/encounterArt.js
//   busy()          true while it is going on (only one big fight at a time, see rules.js)
//   reset()         back to the start: everybody died
//   update(dt)      once per tick on the host; freezes() = true stops the rest of the world (summoning scenes)
//   owns(e)         is this enemy part of the fight?
//   updateMob(e,dt) moves such an enemy; kill(e) runs when it dies (rewards)
//   state, syncSkip what guests receive, without these fields
//   hazards()       [[tag, list]] of things that can hit players (tags must be unique)
//   guestTick(dt)   the same hazards on a guest's machine
//   storm           its biome's weather turns into a storm during the fight (only snow has one: see render/weather.js)
//   cage()          { x, y, r } or null: whoever is inside this circle can't leave it (player/movement.js)
//   everywhere      guests always receive its enemies, however far away they are
//   hint(), start() text at the E key (empty = not here), and what E does
//   bar()           health bar: { title, status, share, angry, spirit, parts: [{ name, share, color }] } or null (angry, spirit: its colours)
//   status()        one line for the corner of the screen, or ''; journal(): { title, text } for the journal (Q)
//   marks may have a fifth entry: a sign to draw ('!' '?')
//   names()         names on the atlas (G): [[x, y, text, colour]]
//   marks()         dots on the minimap and the atlas: [[x, y, colour, size]]
let list = null; // filled on first use, because these modules also import each other
export function fights() {
  return (list ??= [
    disputeFight,
    hemonFight,
    archiveFight,
    refugeFight,
    nocturneFight,
    musterFight,
    watchFight,
    tideFight,
    worksFight,
    wyrmFight,
    belfryFight,
    warrenFight,
    mawFight,
    talkFight,
    roadFight,
    bloodFight,
    ritualFight,
    arenaFight,
    frontierFight,
    dungeonFight,
    voidFight,
    matriarchFight,
    ancientFight,
    exploringFight,
    warFight,
    eliteFight,
    rareFight,
    titanFight,
    breachFight,
  ]);
}
// Which fight owns an enemy never changes while its kind stays the same (every owns() looks at fields set when it is made),
// so the answer is remembered: this is asked for every enemy every tick and every frame.
const owner = new WeakMap();
export function fightOf(e) {
  const known = owner.get(e);
  if (known && known.kind === e.kind) return known.fight;
  const fight = fights().find((f) => f.owns?.(e));
  owner.set(e, { kind: e.kind, fight });
  return fight;
}
