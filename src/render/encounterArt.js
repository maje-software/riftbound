// How every boss and event is drawn: one line per fight, by the id used in encounters/fights.js.
import { drawWildling } from './wildlings.js';
import { drawGravemaw, drawBells } from '../encounters/gravemaw.draw.js';
import { drawMech } from './helixMechs.js';
import {drawCourtFoe} from '../encounters/hemon.draw.js';
import { drawTitan, drawTitanGround, drawTitanHazards } from '../encounters/titan.draw.js';
import { drawBreachGround, drawBreachHazards, drawInvader, drawBreachSky } from '../encounters/breach.draw.js';
import { drawWitness } from './witness.js';
import { refugeKeeper, refugeGates } from '../encounters/refuges.draw.js';
import { drawNightCreature, drawBurrows } from '../encounters/nocturne.draw.js';
import { disputeSoldier } from './disputes.js';
import { dragon, drawDens } from '../encounters/wyrm.draw.js';
import { drawDispatchBoss, drawDispatchSites } from '../encounters/dispatch.draw.js';
import { drawDispatchWarnings, drawDispatchFront } from '../encounters/dispatchWarnings.draw.js';
import { drawChime, drawChimeMarks } from '../encounters/chime.draw.js';
import { drawRoadFoe } from '../encounters/roadwatch.draw.js';
import { tideMob } from '../encounters/tide.draw.js';
import { drawBelfryGate, drawBellGuard } from '../encounters/belfry.draw.js';
import { drawNatureMob } from '../encounters/wardens.draw.js';
import { drawLanternling, drawWarrenGate } from '../encounters/warren.draw.js';
import { drawAncientGround, drawAncientHazards, drawAncientMob } from '../encounters/ancient.draw.js';
import { drawArenaMob, drawShadowFog, drawShadowLand } from '../encounters/arena.draw.js';
import { drawBloodEntity, drawBloodGround, drawBloodMechanics, drawBloodScreen } from '../encounters/blood.draw.js';
import { drawFrontierHazards, drawFrontierLand, drawFrontierMob } from '../encounters/frontier.draw.js';
import { drawMatriarchFront, drawMatriarchGround, drawMatriarchHazards, drawMatriarchMob } from '../encounters/matriarch.draw.js';
import { drawMawGate, drawMawMob } from '../encounters/maw.draw.js';
import { drawPaleLand, drawVoidEntity, drawVoidHazards, drawVoidScreen } from '../encounters/null.draw.js';
import { drawHorror, drawRitualGround, drawRitualScreen } from '../encounters/ritual.draw.js';
import { inView } from './canvas.js';
import { residentArt } from './muster.js';
import { drawElite } from './elites.js';
import { drawShapes } from './shapes.js';
import { drawFront, drawSoldier } from './war.js';
import { clockmaker, foundryGate } from '../encounters/works.draw.js';

// ground: the floor of the fight · above: its warnings and blows, over the ground of every fight. Both lie under everyone and
//   are laid over the hills with the ground; those of a rigid fight are drawn after that and raise themselves.
// mob(e): its enemies (reach: how far they stick out) · front: over everyone; it raises itself · screen: over the view
import { navalView } from './naval.js';
import { oceanCombat } from './abyssFauna.js';
let art = null; // filled on first use, because the drawing modules also import each other
export function encounterArt() {
  return (art ??= {
    cranePost: { mob: drawWildling, reach: 108 },
    flour: { mob: drawWildling, reach: 108 },
    gravemaw: { section: drawGravemaw, ledges: drawBells },
    muster:residentArt,
    titan: { rigid:true, mob: drawTitan, ground: drawTitanGround, above: drawTitanHazards, reach: 520 },
    breach: { rigid:true, ground: drawBreachGround, above: drawBreachHazards, mob: drawInvader, screen: drawBreachSky, reach: 132 },
    helix: { mob: drawMech, reach: 720 },
    hemon:{mob:drawCourtFoe,reach:470},
    archive: { mob: drawWitness, reach: 540 },
    nocturne: { rigid:true, ground: drawBurrows, mob: drawNightCreature, reach: 135 },
    refuges: { rigid:true, ground: refugeGates, mob: refugeKeeper, reach: 280 },
    disputes: { mob: disputeSoldier, reach: 145 },
    privateers: { sailing: navalView },
    starless: { submerged: oceanCombat },
    tide: { mob: tideMob, reach: 200 },
    wyrm: { ground: drawDens, mob: dragon, reach: 540 },
    mine: { ground: foundryGate, mob: clockmaker, reach: 230 },
    dungeon: { mob: drawNatureMob, reach: 310 },
    belfry: { ground: drawBelfryGate, mob: drawBellGuard, reach: 230 },
    warren: { ground: drawWarrenGate, mob: drawLanternling, reach: 230 },
    war: { ground: drawFront, mob: drawSoldier },
    maw: { rigid:true, ground: drawMawGate, mob: drawMawMob, reach: 330 },
    // The arena paving must go underneath the shared telegraphs.
    arena: { ground: drawShadowLand, mob: drawArenaMob, above: drawShadowFog, reach: 148 },
    chime: { front: drawChimeMarks, mob: drawChime, reach: 275 },
    dispatch: {
      mob: drawDispatchBoss,
      above: drawDispatchWarnings,
      front: () => {
        drawDispatchSites();
        drawDispatchFront();
      },
      reach: 260,
    },
    nightKite: { mob: drawElite, reach: 300 },
    roadwatch: { mob: drawRoadFoe, reach: 198 },
    elites: { ground: () => drawShapes(inView), mob: drawElite, reach: 170 },
    void: { ground: drawPaleLand, mob: drawVoidEntity, above: drawVoidHazards, screen: drawVoidScreen, reach: 380 },
    matriarch: {
      ground: drawMatriarchGround,
      mob: drawMatriarchMob,
      above: drawMatriarchHazards,
      front: drawMatriarchFront,
      reach: 90,
    },
    ancient: { ground: drawAncientGround, mob: drawAncientMob, above: drawAncientHazards, reach: 170 },
    frontier: { rigid:true, ground: drawFrontierLand, mob: drawFrontierMob, above: drawFrontierHazards, reach: 236 },
    ritual: { rigid:true, ground: drawRitualGround, mob: drawHorror, screen: drawRitualScreen, reach: 248 },
    blood: { rigid:true, ground: drawBloodGround, mob: drawBloodEntity, above: drawBloodMechanics, screen: drawBloodScreen, reach: 380 },
  });
}
