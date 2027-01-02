// Load encounters at startup so that registering a new boss never makes its own rules import it.
import { postFight } from './cranePost.js';
import { flourFight } from './flour.js';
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
import { chimeFight } from './chime.js';
import { dispatchFight } from './dispatch.js';
import { nightKiteFight } from './nightKite.js';
import { roadFight } from './roadwatch.js';
import { navalFight, starlessFight, tideFight } from './tide.js';
import { boardingFight } from './boarding.js';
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

// The order counts: a scene that stops the world, or the fall of the last player, ends the tick for the fights further down
// (core/update.js), and the first hint found is the one that E answers (player/interact.js).
export const lineup = [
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
  boardingFight,
  starlessFight,
  worksFight,
  wyrmFight,
  belfryFight,
  warrenFight,
  mawFight,
  talkFight,
  flourFight,
  postFight,
  mercyFight,
  nightKiteFight,
  chimeFight,
  dispatchFight,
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
];
