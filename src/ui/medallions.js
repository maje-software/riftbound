// Hand-drawn class glyphs and portraits. Paint the actual character on an enamel disc.
import { miniature } from './illuminations.js';
import { stillCanvas } from '../render/canvas.js';
import { bodies } from '../render/ancestry.js';
import { paintHero } from '../render/hero.js';
import { player } from '../core/state.js';
const seals = {
  warrior: '#d44620',
  necromancer: '#308959',
  mage: '#3265c9',
  shadowstalker: '#8742ba',
  hemomancer: '#bc174a',
  ranger: '#287b50',
};
const cache = new Map();
export function medallion(el, a, id) {
  if (!el) return;
  // The same named item can change finish on upgrade. The compact render look carries rarity,
  // weapon form and enchantment too. Never use bag stats or live pose in the portrait key.
  const key = JSON.stringify([id, a.raceId, a.bodyId, a.styleCode, a.look]);
  if (el.dataset.medal === key) return;
  el.dataset.medal = key;
  const canvas = stillCanvas(144, 144);
  const g = canvas.getContext('2d'),
    tint = seals[id] || '#986219';
  const bg = g.createRadialGradient(60, 47, 3, 72, 70, 98);
  bg.addColorStop(0, '#ffe7ac');
  bg.addColorStop(0.59, tint);
  bg.addColorStop(1, '#101128');
  g.fillStyle = bg;
  g.fillRect(0, 0, 144, 144);
  // Centre the face within the disc. Stonekin and Sylvan stand at different heights.
  const height = bodies[a.raceId]?.[1] || 1;
  const zoom = a.raceId === 'stonekin' ? 2.89 : 2.95;
  g.setTransform(zoom, 0, 0, zoom, 67, 147 + (height - 1) * 96);

  paintHero(
    g,
    {
      classId: id,
      raceId: a.raceId,
      bodyId: a.bodyId,
      styleCode: a.styleCode,
      portraitStill: true,
      face: 0.98,
      look: a.look || {},
    },
    1,
    0.98,
  );
  el.style.setProperty('background', 'url(' + canvas.toDataURL() + ') center/cover', 'important');
}
export function emblem(i, id = player.classId, gearColor, badge) {
  const c = gearColor || (typeof i === 'number' && i < 6 ? null : seals[id]),
    key = [id, i, c, badge, player.raceId, player.bodyId].join('.');
  if (cache.has(key)) return cache.get(key);
  const trim =
    { human: '#efc680', sylvan: '#72edb0', dreadborn: '#ff7454', stonekin: '#c2d0ed', tidekin: '#6ffaff' }[player.raceId] ||
    '#ffc96f';
  const svg = miniature(i, id, c, trim, player.bodyId, badge);
  const url = 'url(data:image/svg+xml,' + encodeURIComponent(svg).replaceAll('(', '%28').replaceAll(')', '%29') + ')';
  cache.set(key, url);
  return url;
}
export const crest = (i, c, badge) =>
  '<i class="treeSpell relicIcon" aria-hidden="true" style="background:' +
  emblem(i, player.classId, c, badge) +
  ' center/cover!important"></i>';
