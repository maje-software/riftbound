// window.__riftboundDebug: everything the tests use.
import { survey } from '../core/scout.js';
import { project, supportAt, worldToScreen } from '../core/projection.js';
import { setSupport, terrainState, MAX_STEP } from '../world/elevation.js';
import { hatch, works, floors, switches } from '../world/works.js';
import { belfry } from '../encounters/belfry.js';
import { warren } from '../encounters/warren.js';
import { halls as warrenHalls, burrowStairs, warrenGate } from '../world/warren.js';
import { bells, stairs } from '../world/belfry.js';
import { ferries } from '../world/homelands.js';
import { atSea, districtAt, districts, edges, peaks, belfryGate, onPeak } from '../world/relief.js';
import { spawnHazard } from '../combat/hazards.js';
import { shapes } from '../combat/shapes.js';
import { queueAction } from '../core/actions.js';
import { DEEP, MATRIARCH_DEN, OVERWORLD_WIDTH, SKY, far, world } from '../core/constants.js';
import { terrainSeed, worldSeed } from '../core/seed.js';
import { NET, manualMode } from '../core/session.js';
import {
  addPlayer,
  asPlayer,
  bag,
  damageNumbers,
  enemyShots,
  frostNovaFx,
  gear,
  input,
  localSlot,
  lootState,
  minions,
  mouseWorld,
  particles,
  pickups,
  player,
  projectiles,
  skills,
  slotById,
  slots,
  state,
  stormZones,
} from '../core/state.js';
import { update } from '../core/update.js';
import { ancient } from '../encounters/ancient.js';
import { blood } from '../encounters/blood.js';
import { dungeon, dungeonEntrance, dungeonMark, dungeonRooms } from '../encounters/dungeon.js';
import { frontierEncounter, frontierSites } from '../encounters/frontier.js';
import { matriarch } from '../encounters/matriarch.js';
import { maw } from '../encounters/maw.js';
import { voidEncounter } from '../encounters/null.js';
import { ritual } from '../encounters/ritual.js';
import { plan, war } from '../encounters/war.js';
import { rares } from '../enemies/rares.js';
import { VENDORS } from '../items/vendors.js';
import { worldRevision } from '../net/joinSeed.js';
import { frontQuests, statTotals } from '../player/progress.js';
import { curios } from '../quests/curios.js';
import { BOOK, gatherSpots, stepOf } from '../quests/journey.js';
import { people, secrets } from '../quests/people.js';
import { H, W, cam, canvas, ctx, zoom, setZoom, stillCanvas } from '../render/canvas.js';
import { updateEffects } from '../render/effects.js';
import { updateZoom } from '../render/flight.js';
import { draw } from '../render/scene.js';
import { talentGives } from '../player/talents.js';
import { cutSprites } from '../render/sprites.js';
import { weather } from '../render/weather.js';
import { hashString } from '../rng.js';
import { flushEvents } from '../ui/applyEvents.js';
import { start } from '../ui/controls.js';
import { closeDialogue } from '../ui/dialogue.js';
import { renderHud } from '../ui/hud.js';
import { chasms, halls, mouths, tunnels, veins } from '../world/caves.js';
import { chestOpened, chests } from '../world/chests.js';
import { CITY, inCity, landClear, roads } from '../world/city.js';
import { collides } from '../world/collision.js';
import { discoveries, wildDecor } from '../world/discoveries.js';
import { exploring } from '../world/exploring.js';
import { BANNERS } from '../world/front.js';
import { ledges } from '../world/ledges.js';
import { arena, cows, enemies, merchant, npcs, obstacles, sealSite, startingBloodAltar, traders, trees } from '../world/map.js';
import { regionAt, regionWeights } from '../world/regions.js';
import { bridges, inWater, rivers } from '../world/rivers.js';
import { aeris, islands, windRings } from '../world/sky.js';
import { strongholds } from '../world/strongholds.js';
import { waypoints } from '../world/waypoints.js';
import { songNow } from '../audio/tracks.js';
import { followedTheme, themeAt } from '../audio/music.js';
import { audio } from '../audio/audio.js';
import { paintHero } from '../render/hero.js';
import { hour, setHour } from '../world/day.js';
import { forceSnowstorm, readSnowstorm, snowstorm, tickSnowstorm, writeSnowstorm } from '../world/snowstorm.js';
import { refugeAt } from '../world/refuges.js';

// Visual-only data excluded from snapshots: it uses Math.random and never affects gameplay.
const SNAPSHOT_SKIP = new Set([
  'particles',
  'bloodArcFx',
  'boltSeed',
  'boltPulse',
  'jitter',
  'damageNumbers',
  'hid',
  'born',
  'pid',
  'eid',
  'tp',
]);
function simSnapshot() {
  const seen = new WeakSet();
  const ser = (v) => {
    if (typeof v === 'number') return Number.isFinite(v) ? Math.round(v * 1000) / 1000 : String(v);
    if (v === null || typeof v !== 'object') return v;
    if (v instanceof HTMLElement || v instanceof HTMLCanvasElement || v instanceof Image) return undefined;
    if (seen.has(v)) return '<ref>';
    seen.add(v);
    if (Array.isArray(v)) return v.map(ser);
    const o = {};
    for (const k of Object.keys(v)) {
      if (SNAPSHOT_SKIP.has(k) || typeof v[k] === 'function') continue;
      const s = ser(v[k]);
      if (s !== undefined) o[k] = s;
    }
    return o;
  };
  const party =
    slots.length > 1
      ? slots.map((p) => ({
          id: p.id,
          avatar: p.avatar,
          skills: p.skills,
          gear: p.gear,
          bagSize: p.bag.length,
          loot: p.lootState,
          dead: p.sim.dead,
          downed: p.sim.downed,
          cooldowns: p.sim.skillCooldowns,
        }))
      : undefined;
  return ser({
    party,
    progress: slots.map((s) => s.progress),
    dungeon,
    frontierEncounter,
    time: state.time,
    dead: state.dead,
    won: state.won,
    started: state.started,
    deathAge: state.deathAge,
    deathSequence: state.deathSequence,
    talentsPaused: state.talentsPaused,
    shopOpen: state.shopOpen,
    selectedSkill: state.selectedSkill,
    skillCooldowns: state.skillCooldowns,
    dogmonkeyWaveIn: state.dogmonkeyWaveIn,
    ritualRetryAt: state.ritualRetryAt,
    nextLootItemId: state.nextLootItemId,
    expansionItemId: state.expansionItemId,
    moveTarget: state.moveTarget,
    player,
    skills,
    gear,
    bag,
    lootState,
    enemies,
    cows,
    projectiles,
    enemyShots,
    pickups,
    frostNovaFx,
    stormZones,
    minions,
    ritual,
    blood,
    arena,
    voidEncounter,
    matriarch,
    chests: chests.map((c) => [chestOpened(c), c.rarity]),
  });
}
let dbgSlot = null;
const dbgS = () => dbgSlot || localSlot;

// Runs once at startup, called by main.js.
export function setupTestHook() {
  // Register the shared game objects in `state`, so the complete simulation state is reachable from one object.
  // (Code still uses the direct names; these are the same objects, always mutated in place, never reassigned.)
  Object.assign(state, {
    player,
    skills,
    gear,
    bag,
    lootState,
    enemies,
    cows,
    projectiles,
    enemyShots,
    pickups,
    frostNovaFx,
    stormZones,
    minions,
    ritual,
    blood,
    arena,
    voidEncounter,
    chests,
  });
  window.__riftboundDebug = {
    ...(import.meta.env.DEV
      ? {
          elevationProbe: {
            terrainState,
            MAX_STEP,
            worldToScreen,
            canvas,
            ctx,
            cam,
            get zoom() {
              return zoom;
            },
            setZoom,
          },
        }
      : {}),
    worldSeed,
    // Sound: the recorded song playing (audio/tracks.js), the theme of the place you stand in and the one the music
    // follows (they differ a short way over a border: musicTheme() in audio/music.js), and each channel's volume right now.
    sound: () =>
      audio && {
        song: songNow(),
        place: themeAt(player.x, player.y, false),
        theme: followedTheme(),
        state: audio.ac.state,
        ...Object.fromEntries(['master', 'music', 'fx', 'voice', 'ambience'].map((k) => [k, audio[k].gain.value])),
      },
    revision: worldRevision(),
    dungeonDetails: () => ({
      entrance: { ...dungeonEntrance },
      rooms: dungeonRooms.map((r) => ({ ...r })),
      state: { ...dungeon },
      chests: chests.length,
    }),
    worldDetails: () => ({
      width: OVERWORLD_WIDTH,
      height: world.h,
      discoveries: discoveries.map((o) => ({ id: o.id, x: o.x, y: o.y, kind: o.kind, region: o.region })),
      waypoints: waypoints.length,
      quests: frontQuests.length,
      props: wildDecor.length,
      weights: regionWeights(10000, 3500),
    }),
    worldHash() {
      const r = (v) => Math.round(v * 100) / 100;
      return hashString(
        JSON.stringify([
          terrainSeed,
          obstacles.map((o) => [r(o.x), r(o.y), r(o.r)]),
          trees.map((t) => [r(t.x), r(t.y), r(t.r)]),
          chests.map((c) => [r(c.x), r(c.y), c.rarity]),
          discoveries.map((o) => [o.id, r(o.x), r(o.y)]),
          waypoints.map((o) => [o.id, r(o.x), r(o.y)]),
        ]),
      ).toString(16);
    },
    counts: () => ({ rocks: obstacles.length, trees: trees.length, chests: chests.length }),
    trees: () => trees.map((t) => ({ x: t.x, y: t.y, r: t.r })),
    // A hero painted alone (class, race, body, facing angle), as a data URL: for looking at the models side by side.
    heroPicture(look, face = 0.6, time = 1) {
      const c = stillCanvas(160, 160);
      const g = c.getContext('2d');
      g.setTransform(2, 0, 0, 2, 80, 110);
      paintHero(g, { walkBlend: 0, walkCycle: 0, look: {}, face, ...look }, time, face);
      return c.toDataURL();
    },
    onPeak: (x, y, pad = 0) => onPeak(x, y, pad),
    manual: manualMode,
    start() {
      start();
    },
    step(dt, n = 1) {
      for (let k = 0; k < n; k++) {
        update(dt);
        flushEvents();
        updateEffects(dt);
      }
      renderHud();
    },
    render() {
      draw();
    },
    // use(id): later calls drive that player (default: the local player). addPlayer(name) adds one and returns its id.
    use(id) {
      dbgSlot = id == null ? null : slotById(id);
    },
    addPlayer(name) {
      return addPlayer(name).id;
    },
    keys(obj) {
      dbgS().live.keys = { ...obj };
    },
    moveTo(x, y) {
      queueAction({ type: 'moveTo', x, y }, dbgS());
    },
    aim(x, y) {
      const s = dbgS();
      if (s !== localSlot) {
        s.live.aimWorld = { x, y };
        s.avatar.face = Math.atan2(y - s.avatar.y, x - s.avatar.x);
        return;
      }
      input.aimX = x - cam.x;
      input.aimY = project(x, y, supportAt(x, y, player)).y - cam.y;
      mouseWorld.x = x;
      mouseWorld.y = y;
      mouseWorld.known = true;
      player.face = Math.atan2(y - player.y, x - player.x);
    },
    hold(on) {
      dbgS().live.holdAttack = !!on;
    },
    closeTalk: closeDialogue,
    act(a) {
      queueAction(a, dbgS());
    },
    cast(i) {
      queueAction({ type: 'cast', slot: i }, dbgS());
    },
    dash() {
      queueAction({ type: 'dash' }, dbgS());
    },
    interact() {
      queueAction({ type: 'interact' }, dbgS());
    },
    closeShop() {
      queueAction({ type: 'closeShop' }, dbgS());
    },
    teleport(x, y) {
      const s = dbgS();
      asPlayer(s, () => {
        player.x = x;
        player.y = y;
        setSupport(player);
        state.moveTarget = null;
      });
      survey.focus = null; // a camera left scouting elsewhere (the pointer at the screen's edge) would stay there
    },
    collides,
    far,
    SKY,
    DEEP,
    den: MATRIARCH_DEN,
    banners: BANNERS,
    regionAt,
    // The zoom glides there over time; the tests want it now.
    zoomNow: () => updateZoom(9),
    peek() {
      return {
        slots,
        player,
        enemies,
        cows,
        chests,
        arena,
        merchant,
        voidEncounter,
        matriarch,
        belfry,
        warren,
        warrenHalls,
        burrowStairs,
        warrenGate,
        bells,
        stairs,
        peaks,
        belfryGate,
        ancient,
        islands,
        windRings,
        aeris,
        mouths,
        halls,
        tunnels,
        chasms,
        veins,
        ledges,
        exploring,
        war,
        fallen: plan.fallen,
        people,
        maw,
        rares,
        strongholds,
        quests: { BOOK, gatherSpots, stepOf, secrets },
        VENDORS,
        curios,
        blood,
        ritual,
        hatch,
        works,
        floors,
        switches,
        sealSite,
        startingBloodAltar,
        projectiles,
        enemyShots,
        pickups,
        stormZones,
        minions,
        frostNovaFx,
        bag,
        particles,
        damageNumbers,
        get progress() {
          return slots[0].progress;
        },
        shapes,
        get dead() {
          return state.dead;
        },
        get won() {
          return state.won;
        },
        get time() {
          return state.time;
        },
      };
    },
    // Sets the clock (for pictures at night: the day is eight minutes, midnight at 302 s).
    setTime: (t) => (state.time = t),
    // The campaign's hour of the day, 0 to 24 (world/day.js): 23 for pictures at night.
    setHour,
    hour,
    // The Pale Exile's snowstorms (world/snowstorm.js): one at once or its end, how hard it blows, and the clock itself.
    snowstorm: { force: forceSnowstorm, strength: snowstorm, tick: tickSnowstorm, write: writeSnowstorm, read: readSnowstorm },
    // The town, city or camp that keeps wild creatures out at (x, y), if any (world/refuges.js).
    refugeAt: (x, y, pad = 0) => !!refugeAt(x, y, pad),
    net: () => ({
      role: NET.role,
      status: NET.status,
      lost: NET.lost,
      room: NET.room,
      myId: NET.myId,
      players: slots.map((s) => ({
        id: s.id,
        name: s.name,
        remote: !!s.remote,
        x: s.avatar.x,
        y: s.avatar.y,
        hp: s.avatar.hp,
        dead: s.sim.dead,
        downed: s.sim.downed,
        level: s.avatar.level,
      })),
      sent: NET.conn?.sentBytes || 0,
      received: NET.conn?.receivedBytes || 0,
      rtt: NET.conn?.rtt,
    }),
    weather: () => ({ ...weather }),
    // Rivers, bridges, roads and the city, for tests/land.mjs.
    land: () => ({
      ...{ bridges, rivers, roads, CITY, inWater, inCity, collides, landClear, cutSprites },
      ...{ waypoints, discoveries, npcs, traders, sites: frontierSites, trees, wildDecor, ferries },
    }),
    // Trees, rocks and scenery within r of a point, relative to it.
    sceneryNear(x, y, r) {
      const near = (list) =>
        list
          .filter((o) => Math.hypot(o.x - x, o.y - y) < r)
          .map((o) => [Math.round(o.x - x), Math.round(o.y - y)])
          .sort();
      return { trees: near(trees), rocks: near(obstacles), random: near([...wildDecor, ...chests, ...discoveries]) };
    },
    // Test helper: a stationary enemy bullet at (x,y) that lives 1 s.
    spawnShot(x, y, damage = 20) {
      enemyShots.push(spawnHazard({ x, y, vx: 0, vy: 0, life: 1, r: 9, damage }));
    },
    // Test helper: a dungeon warning circle at (x,y).
    spawnDungeonMark(x, y, r = 60, damage = 300) {
      dungeonMark(x, y, r, damage, 'root');
    },
    cam: () => ({ x: cam.x, y: cam.y }),
    // What the camera shows, in world units, and the zoom (below 1 while flying).
    view: () => ({ x: cam.x, y: cam.y, w: W, h: H, zoom }),
    // The current player's stats with everything counted (gear, gods, talents), and what talents give for one key.
    stats: () => statTotals(),
    // The sea: is (x, y) water, and how deep the coast reaches in from each edge (north, south, west, east).
    atSea: (x, y) => atSea(x, y),
    districtAt: (x, y) => districtAt(x, y),
    // A district's middle (its camp, if it has one), for tests that bring creatures into it.
    districtCenter: (id) => {
      const d = districts.find((o) => o.id === id);
      return d && { x: d.camp?.[0] ?? d.x, y: d.camp?.[1] ?? d.y };
    },
    coastDepth: (edge, at) => edges[edge]?.[Math.round(at / 55)],
    talentGives: (key) => talentGives(key),
    snapshot: simSnapshot,
  };
}
