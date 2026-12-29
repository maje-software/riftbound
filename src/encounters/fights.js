// The list of all bosses and events. The rest of the game only knows them through this list.
import { helixFight } from './helix.js';
import { hemonFight } from './hemon.js';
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
import { navalFight, starlessFight, tideFight } from './tide.js';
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
import { mercyFight } from '../quests/shipwreck.js';
import { talkFight } from '../quests/talk.js';
import { exploringFight, gravemawFight } from '../world/exploring.js';
import { worksFight } from './works.js';

// Each fight is described at the end of its own file. Everything except id, busy and reset is optional:
//   id              unique name; also the key in render/encounterArt.js
//   busy()          true while it is going on (only one big fight at a time, see rules.js)
//   joins(slot)     does this player take part? Who hears its announcements and its music, and cannot mount or heal in town
//                   meanwhile. (inRoom() and around() in core/party.js; needed by every fight that can be busy)
//   loud()          is it at blows, or only waiting for somebody to go on? For the music (default: busy())
//   fallen()        the current player, one of those who take part, has just died
//   reset()         back to the start: everybody died. What it leaves stays on purpose (a captured settlement, the storm of the
//                   titan, the body beside which the Ancient One waits); all else is set again where the fight begins
//   keepsMobs       its enemies survive that (an enemy alone can say so with `survivesWipe`)
//   update(dt)      once per tick on the host; freezes() = true stops the rest of the world (summoning scenes)
//   owns(e)         is this enemy part of the fight? Such an enemy may be marked `restless`: it acts with nobody near
//   updateMob(e,dt) moves such an enemy; kill(e) runs when it dies (rewards)
//   returns(e)      seconds until a fallen one stands at its place again (default 0: it is gone for good)
//   state, syncSkip what guests receive, without these fields
//   hazards()       [[tag, list]] of things that can hit players (tags must be unique)
//   guestTick(dt)   the same hazards on a guest's machine
//   storm           its biome's weather turns into a storm during the fight (only snow has one: see render/weather.js)
//   cage()          { x, y, r } or null: whoever is inside this circle can't leave it (player/movement.js)
//   suspended()     true: the current player hangs in the air and cannot move (player/movement.js)
//   everywhere      guests always receive its enemies, however far away they are (true, or a function of the enemy)
//   hint(), start() text at the E key (empty = not here), and what E does
//   exit()          its entrance, for the current player inside: { x, y, leave } or nothing while it is shut. Whoever walks into
//                   it leaves without E (player/doorways.js; r: its size, half: how far a wide one goes on to both sides)
//   bar()           health bar: { title, status, share, angry, spirit, parts: [{ name, share, color }] } or null (angry, spirit: its colours)
//   status()        one line for the corner of the screen, or ''; journal(): { title, text } for the journal (Q)
//   names()         names on the atlas (G): [[x, y, text, colour]]
//   marks()         dots on the minimap and the atlas: [[x, y, colour, size, sign, label]] (sign: '!', '?'... instead of a dot)
// The order counts: a scene that stops the world, or the fall of the last player, ends the tick for the fights further down
// (core/update.js), and the first hint found is the one that E answers (player/interact.js).
let list = null; // filled on first use, because these modules also import each other
export function fights() {
  return (list ??= [
    helixFight,
    disputeFight,
    hemonFight,
    archiveFight,
    refugeFight,
    nocturneFight,
    musterFight,
    watchFight,
    tideFight,
    navalFight,
    starlessFight,
    worksFight,
    wyrmFight,
    belfryFight,
    warrenFight,
    mawFight,
    talkFight,
    mercyFight,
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
    gravemawFight,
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
