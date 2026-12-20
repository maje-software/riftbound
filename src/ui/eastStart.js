// An isolated, disposable Eastern March field test. The campaign still uses its normal title and character creator.
import { clearInput } from '../core/actions.js';
import { pocketAt, OVERWORLD_WIDTH, world } from '../core/constants.js';
import { uiChanged } from '../core/events.js';
import { survey } from '../core/scout.js';
import { NET } from '../core/session.js';
import { gear, input, mouseWorld, player, state, minions } from '../core/state.js';
import { dungeonTeleport } from '../encounters/dungeon.js';
import { encounterActive } from '../encounters/rules.js';
import { pattern, patternSlots } from '../items/regalia.js';
import { affinity } from '../items/attributes.js';
import { equipmentBases } from '../items/gear.js';
import { chooseOrigin, refreshAppearance } from '../player/origins.js';
import { progress, xpToNext } from '../player/progress.js';
import { applyTalents } from '../player/talents.js';
import { endField } from '../player/ultimates.js';
import { applyResolution, cam, setZoom } from '../render/canvas.js';
import { collides } from '../world/collision.js';
import { waypoints } from '../world/waypoints.js';
import { frontSettings } from './frontierPanel.js';
import { initAudio } from '../audio/audio.js';

function equip(item) {
  const prev = gear[item.equipSlot]?.stats;
  player.max += (item.stats.vitality || 0) - (prev?.vitality || 0);
  player.shotDamage += (item.stats.attack || 0) - (prev?.attack || 0);
  gear[item.equipSlot] = { id: 'east_' + item.equipSlot, ...item };
}

function prepareNecromancer() {
  chooseOrigin('necromancer', 'human', true, 'male');
  const levels = 50 - player.level;
  player.level = 50;
  player.nextXp = xpToNext(50);
  player.max += 8 * levels;
  player.shotDamage += 4 * levels;
  for (const slot of patternSlots) equip(pattern('necromancer', slot));
  for (const base of equipmentBases) {
    if (patternSlots.includes(base.equipSlot) || base.equipSlot === 'mainhand') continue;
    const item = { ...base, stats: { ...base.stats }, rarity: 'Rare' };
    affinity(item, 'necromancer');
    equip(item);
  }
  equip({
    name: 'Cantor’s Crook',
    equipSlot: 'mainhand',
    bound: 'necromancer',
    weapon: 'skull',
    rarity: 'Rare',
    lore: 'A bell tolls for each soul called back to the March.',
    icon: '☠',
    stats: { attack: 23, intellect: 6, spirit: 3, haste: 5 },
  });
  applyTalents();
  refreshAppearance();
  for (const key of ['skills', 'gear', 'bag', 'talents']) uiChanged(key);
  progress().waypoints.push('march');
  progress().visited.push('march', 'glass');
}

// Preserve a local return location when the trial hero falls, using normal respawn rules.
export function moveToEast(x, y) {
  if (
    !globalThis.__eastTest ||
    NET.role !== 'solo' ||
    !state.started ||
    state.dead ||
    state.won ||
    pocketAt(player.x, player.y) ||
    encounterActive() ||
    !Number.isFinite(x) ||
    !Number.isFinite(y)
  )
    return false;
  const radius = Math.max(16, player.r || 0) + 4;
  for (let distance = 0; distance <= 560; distance += 16) {
    const n = distance ? Math.ceil(distance * 0.38) : 1;
    for (let i = 0; i < n; i++) {
      const a = (i * Math.PI * 2) / n,
        u = x + Math.cos(a) * distance,
        v = y + Math.sin(a) * distance;
      if (u < radius || u > OVERWORLD_WIDTH - radius || v < radius || v > world.h - radius || collides(u, v, radius))
        continue;
      Object.assign(player, {
        flying: false,
        mount: null,
        mounting: 0,
        alt: 0,
        boost: 0,
        holdFly: 0,
        landing: null,
        fallT: 0,
        edgeT: 0,
        airVX: 0,
        airVY: 0,
        bank: 0,
        face: 0.85,
        dash: 0,
        dashCd: 0,
        walkBlend: 0,
        swordSwing: 0,
        hp: player.max,
        energy: 100,
        ultReady: 0,
        inv: 3,
        foughtAt: -99,
      });
      endField();
      minions.length = 0;
      state.skillCooldowns.fill(0);
      state.rockHop = 0;
      survey.focus = null;
      clearInput();
      dungeonTeleport(u, v);
      const aimX = u + 100,
        aimY = v + 114;
      Object.assign(mouseWorld, { x: aimX, y: aimY, known: false });
      input.aimX = aimX - cam.x;
      input.aimY = aimY - cam.y;
      player.eastCamp = { x: u, y: v, name: 'Eastern camp' };
      return true;
    }
  }
  return false;
}

export function startEastTest() {
  if (!globalThis.__eastTest || NET.role !== 'solo' || state.started) return;
  prepareNecromancer();
  document.querySelector('#quest .kicker').textContent = 'Eastern playtest';
  state.started = true;
  survey.debug = true;
  // Keep the tops of the gates in frame on short laptop screens.
  frontSettings.cameraZoom = Math.max(1, Math.min(1.66, Math.round(innerHeight / 11.25) / 50));
  frontSettings.quality = 'auto';
  frontSettings.fps = true;
  applyResolution(frontSettings.quality);
  setZoom(frontSettings.cameraZoom);
  const gate = waypoints.find((w) => w.id === 'march');
  if (!moveToEast(gate.x, gate.y + 68)) moveToEast(gate.x, gate.y);
  const overlay = document.getElementById('overlay');
  overlay.style.display = 'none';
  overlay.setAttribute('aria-hidden', 'true');
  // Browsers require a user gesture for audio following an automatic start.
  const wake = () => {
    initAudio();
    removeEventListener('pointerdown', wake, true);
    removeEventListener('keydown', wake, true);
  };
  addEventListener('pointerdown', wake, true);
  addEventListener('keydown', wake, true);
}
