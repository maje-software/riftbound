// Waypoints and safe fast travel rules.
import { player, state } from '../core/state.js';
import { dungeonInside } from '../encounters/dungeon.js';
import { frontierSites } from '../encounters/frontier.js';
import { encounterActive } from '../encounters/rules.js';
import { progress } from '../player/progress.js';
import { cityWaypoint } from './city.js';
import { collides } from './collision.js';
import { arena, enemies, respawnPoint } from './map.js';

export let waypoints;
export function safeTravel() {
  return (
    !dungeonInside(player.x, player.y) &&
    state.started &&
    !state.dead &&
    !encounterActive() &&
    !enemies.some((e) => e.hp > 0 && e.ai?.state === 'combat' && Math.hypot(e.x - player.x, e.y - player.y) < 500)
  );
}
export function atForge() {
  return (
    safeTravel() && waypoints.some((w) => progress().waypoints.includes(w.id) && Math.hypot(w.x - player.x, w.y - player.y) < 140)
  );
}

// Runs once at startup, called by main.js.
export function setupWaypoints() {
  waypoints = [
    { id: 'home', name: 'Starting clearing', x: respawnPoint.x, y: respawnPoint.y },
    { id: 'city', name: 'Hearthmere', x: cityWaypoint.x, y: cityWaypoint.y },
    { id: 'plains', name: 'Sunlit Plains', x: 700, y: 3000 },
    { id: 'forest', name: 'Drowned Hollow', x: 5400, y: 3900 },
    { id: 'abyss', name: 'Crimson-Frost Abyss', x: 3250, y: 650 },
    { id: 'shadow', name: 'Black Death Arena', x: arena.x - 650, y: arena.y },
    { id: 'pale', name: 'Pale Exile', x: 11050, y: 3540 },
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
