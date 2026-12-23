// Waypoints and safe fast travel rules.
import { port } from './tide.js';
import { far, marchBorder, pocketAt } from '../core/constants.js';
import { player, state } from '../core/state.js';
import { frontierSites } from '../encounters/frontier.js';
import { encounterActive } from '../encounters/rules.js';
import { progress } from '../player/progress.js';
import { cityWaypoint } from './city.js';
import { collides } from './collision.js';
import { arena, enemies, respawnPoint } from './map.js';

export let waypoints;
export function safeTravel() {
  return (
    !pocketAt(player.x, player.y) &&
    state.started &&
    !state.dead &&
    !player.fallT &&
    !encounterActive() &&
    !enemies.some((e) => e.hp > 0 && e.ai?.state === 'combat' && Math.hypot(e.x - player.x, e.y - player.y) < 500)
  );
}
export function atForge() {
  if (!safeTravel()) return false;
  const known = progress().waypoints;
  return waypoints.some((w) => Math.hypot(w.x - player.x, w.y - player.y) < 140 && known.includes(w.id));
}

// Runs once at startup, called by main.js.
export function setupWaypoints() {
  waypoints = [
    { id: 'home', name: 'Emberwatch', x: respawnPoint.x, y: respawnPoint.y },
    { id: 'city', name: 'Hearthmere', x: cityWaypoint.x, y: cityWaypoint.y },
    { id: 'plains', name: 'Saltwind Quay', x: port.x + 362, y: port.y },
    { id: 'forest', name: 'Drowned Hollow', x: far(5400), y: far(3900) },
    { id: 'abyss', name: 'Crimson-Frost Abyss', x: far(3250), y: far(650) },
    { id: 'shadow', name: 'Black Death Arena', x: arena.x - 650, y: arena.y },
    { id: 'pale', name: 'Pale Exile', x: far(11400) - 500, y: far(3540) },
    { id: 'march', name: 'Gate of the Deathless March', x: marchBorder + 700, y: far(4330) },
    ...frontierSites.map((s) => ({ id: s.id, name: s.name, x: s.x - 150, y: s.y + 150 })),
  ];
  for (const w of waypoints) {
    const x = w.x,
      y = w.y;
    for (let i = 0; i < 50; i++) {
      const a = i * 2.39996,
        r = Math.sqrt(i) * 24,
        nx = x + Math.cos(a) * r,
        ny = y + Math.sin(a) * r;
      if (!collides(nx, ny, 35)) {
        w.x = nx;
        w.y = ny;
        break;
      }
    }
  }
}
