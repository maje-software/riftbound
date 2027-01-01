// First wave of the breach. Lay it over the finished world without consuming any of its placement or combat rolls.
import { OVERWORLD_WIDTH, world } from '../core/constants.js';
import { worldSeed } from '../core/seed.js';
import { NET } from '../core/session.js';
import { people } from '../quests/people.js';
import { createRng, deriveSeed } from '../rng.js';
import { state } from '../core/state.js';
import { helix } from '../world/helix.js';
import { anchors } from '../world/voidMarch.js';
import { isBreached } from '../world/breach.js';
import { collides, felled } from '../world/collision.js';
import { worldClear } from '../world/discoveries.js';
import { ledgeAt, setSupport } from '../world/elevation.js';
import { banditCamps } from '../world/emberwatch.js';
import { atGate } from '../world/expeditions.js';
import { camps } from '../world/homelands.js';
import { enemies, npcs, respawnPoint, traders, trees, wildGround } from '../world/map.js';
import { outposts } from '../world/outposts.js';
import { refugeAt } from '../world/refuges.js';
import { regionAt } from '../world/regions.js';
import { atSea } from '../world/relief.js';
import { arch, ruins, throne } from '../world/umbrage.js';
import { vortex } from '../world/vortex.js';
import { ROSTER } from './roster.js';
import { makeElite } from './elites.js';

const species = ['ravelWidow', 'choirOfTeeth', 'cradlebreaker', 'paleWitness'];
const populous = new Set(['forest', 'plains', 'shadow', 'glade', 'cairn', 'ashfall', 'claw', 'isle']);
const near = (x, y, o, r) => Math.abs(o.x - x) < r && (o.x - x) ** 2 + (o.y - y) ** 2 < r * r;

// A returning character loads the host's world. Guests receive only the living, nearby ones through the normal elite snapshots.
export function releaseHorrors() {
  if (NET.role === 'guest' || !isBreached() || enemies.some((e) => e.horror)) return;
  const roll = createRng(deriveSeed(worldSeed, 'first breach'));
  const safe = [...people, ...npcs, ...traders, ...outposts, ...banditCamps, ...ruins];
  // A tree cut before ORISON fell must still have room to grow back. The gates may be open in this campaign.
  const stumps = trees.filter((t) => felled.has(t));
  const lairs = [];
  function place(cx, cy, type) {
    const x = Math.round(cx),
      y = Math.round(cy);
    if (
      x < 165 ||
      x > OVERWORLD_WIDTH - 165 ||
      y < 165 ||
      y > world.h - 165 ||
      (vortex.ready && near(x, y, vortex, 950)) ||
      near(x, y, arch, 815) ||
      near(x, y, throne, 1070) ||
      near(x, y, respawnPoint, 850) ||
      camps.some((c) => near(x, y, c.fire, 840)) ||
      lairs.some((e) => near(x, y, e, 610)) ||
      safe.some((p) => near(x, y, p, 540)) ||
      refugeAt(x, y, 330) ||
      atSea(x, y, 86) ||
      atGate(x, y) ||
      ledgeAt(x, y) ||
      !worldClear(x, y, 335) ||
      !wildGround(x, y, 88) ||
      collides(x, y, 66) ||
      stumps.some((t) => near(x, y, t, 66 + t.r * 0.55))
    )
      return false;
    const e = makeElite(type, x, y, { horror: true, name: ROSTER[type].name }, roll);
    lairs.push(setSupport(e));
    return true;
  }
  // Four hunters at the rim, and a few visible from each homeland's outskirts.
  function surround(o, n, min, max) {
    const phase = roll() * Math.PI * 2;
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < 42; i++) {
        const a = phase + ((j + roll() * 0.87) * Math.PI * 2) / n;
        const d = min + (max - min) * roll();
        if (place(o.x + d * Math.cos(a), o.y + d * Math.sin(a), species[j % species.length])) break;
      }
    }
  }
  helix.voidSites = [];
  if (vortex.ready) {
    surround(vortex, 4, 1080, 1530);
    // Inventories, buildings and terrain differ between campaigns. Fill empty sectors
    // from a wider ring, still using the same exclusions as all other breach spawns.
    for (let j = 0; j < 320 && lairs.length < anchors.length; j++) {
      const angle = j * 2.39996,
        r = 1000 + roll() * 925;
      place(vortex.x + r * Math.cos(angle), vortex.y + r * Math.sin(angle), species[lairs.length]);
    }
    helix.voidSites = lairs.slice(0, anchors.length).map((e, i) => {
      const site = { x: e.x, y: e.y, until: 0 };
      // Keep the host's loot identity off the wire. Any one of the four bodies may guard this shard.
      Object.defineProperty(e, 'voidAnchor', { value: anchors[i] });
      e.name = 'Warden of ' + anchors[i];
      e.onDeath = () => {
        site.until = state.time + 55;
      };
      return site;
    });
  }
  surround(respawnPoint, 7, 1110, 2050);
  for (const camp of camps) surround(camp.fire, 5, 1080, 2180);
  // Stratify the rest so remote corners of a biome don't get skipped, with a denser wave in the old starting zones.
  const step = 1750;
  for (let x = 0; x < OVERWORLD_WIDTH; x += step)
    for (let y = 0; y < world.h; y += step) {
      const region = regionAt(x + step / 2, y + step / 2).id;
      if (roll() > (populous.has(region) ? 0.92 : 0.42)) continue;
      const type = species[Math.floor(roll() * species.length)];
      for (let i = 0; i < 5; i++) if (place(x + roll() * step, y + roll() * step, type)) break;
    }
  enemies.push(...lairs);
}
