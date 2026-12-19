// Hand-drawn class glyphs and portraits. Paint the actual character on an enamel disc.
import { paintHero } from '../render/hero.js';
import { player } from '../core/state.js';
const seals = {
  warrior: ['#d44620', 'blade break flag heart rush crown guard'],
  necromancer: ['#308959', 'skull bone claw wave chain moon eye'],
  mage: ['#3265c9', 'flare ice star guard comet sun book'],
  shadowstalker: ['#8742ba', 'blade claw chain moon eye star skull'],
  hemomancer: ['#bc174a', 'drop wave guard chain heart moon drop'],
  ranger: ['#287b50', 'arrow rain wolf leaf fan sun claw'],
};
const cache = new Map();
export function medallion(el, a, id) {
  const key = [id, a.raceId, a.bodyId, a.look?.head?.name].join('.');
  if (!el || el.dataset.medal === key) return;
  el.dataset.medal = key;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 144;
  const g = canvas.getContext('2d'),
    tint = seals[id]?.[0] || '#986219';
  const bg = g.createRadialGradient(60, 47, 3, 72, 70, 98);
  bg.addColorStop(0, '#ffe7ac');
  bg.addColorStop(0.59, tint);
  bg.addColorStop(1, '#101128');
  g.fillStyle = bg;
  g.fillRect(0, 0, 144, 144);
  g.setTransform(2.72, 0, 0, 2.72, 70, 135);
  paintHero(g, { classId: id, raceId: a.raceId, bodyId: a.bodyId, face: 0.98, look: a.look || {} }, 1, 0.98);
  el.style.setProperty('background', 'url(' + canvas.toDataURL() + ') center/cover', 'important');
}
const drawings = {
  blade: 'M9 54L23 34 17 25 25 26 48 4 59 5 58 17 35 38 38 47 29 42Z',
  break: 'M6 14L17 4 41 25 31 36ZM38 33L58 41 39 43 47 59 26 46 8 54 17 39Z',
  flag: 'M8 59L19 6Q32 15 58 11L53 30Q44 41 23 31L16 59Z',
  heart: 'M32 58C-22 24 19 -6 32 17C45 -6 86 24 32 58Z',
  rush: 'M5 16L29 32 5 48 14 32ZM27 8L59 32 27 56 40 32Z',
  crown: 'M6 16L22 28 32 6 42 28 58 16 51 49 14 49ZM12 53H52V59H12Z',
  guard: 'M32 5L57 15 53 39 32 59 11 39 7 15ZM30 15V45L18 32V20Z',
  skull: 'M15 45C-19 3 83 -7 49 45L45 57H18ZM16 26L28 32 24 39 15 36ZM48 26L36 32 40 39 49 36Z',
  bone: 'M13 44L39 17Q32 1 47 6L50 12Q67 11 57 25L47 24 22 50Q25 67 10 57L9 51Q-1 44 8 39Z',
  claw: 'M5 49L16 10 26 4 12 55ZM21 55L34 13 43 7 31 57ZM38 60L51 17 59 13 47 57Z',
  wave: 'M4 45Q19 0 50 14Q65 19 55 34Q41 12 32 35C30 49 54 54 60 36Q44 73 4 45Z',
  chain: 'M4 47L23 27 31 35 15 50 23 51 35 39 43 44 27 60 9 58ZM25 23L44 5 59 12 58 26 44 41 38 34 50 21 45 16 33 29Z',
  moon: 'M44 4A28 28 0 1 0 59 40Q19 60 44 4Z',
  eye: 'M3 32Q31 -6 61 32Q31 70 3 32ZM32 19A13 13 0 1 0 33 19Z',
  flare: 'M31 3Q20 26 41 30L47 12C84 73 -5 74 12 31L22 37Q13 12 31 3Z',
  ice: 'M34 4L42 20 57 16 48 31 59 45 41 43 31 60 25 43 7 47 16 31 6 17 24 21ZM32 18L23 32 32 44 41 32Z',
  star: 'M32 4L39 24 61 32 39 39 32 60 24 40 4 32 24 24Z',
  comet: 'M5 49L9 31 36 11 27 24 60 4 46 28 57 22 36 55 18 59Z',
  sun: 'M32 4L40 18 57 11 50 29 61 42 42 42 32 59 24 44 6 48 15 30 9 12 23 18Z',
  book: 'M7 14L28 19V55L7 49ZM57 14L35 19V55L57 49Z',
  drop: 'M32 3C28 14 9 28 11 41C14 66 51 66 53 41C55 28 37 14 32 3ZM23 26Q14 46 30 48Q21 37 23 26Z',
  arrow: 'M5 55L38 19 29 13 59 4 51 35 44 26 12 60Z',
  rain: 'M6 26L24 39 22 26 36 43 36 22 55 37 59 54 22 56ZM9 7L20 10 32 31ZM32 5L43 8 51 25Z',
  wolf: 'M7 7L21 18 32 13 44 18 58 6 52 34 32 59 12 34ZM15 24L29 29 26 36ZM49 24L35 29 38 36Z',
  leaf: 'M5 56L18 32Q24 8 58 6Q55 47 25 47L42 21 10 60Z',
  fan: 'M31 57L6 29 15 22ZM31 51L22 8 42 8ZM34 57L50 18 60 28Z',
  ring: 'M33 10A24 24 0 1 1 31 10Z M33 20A15 15 0 1 0 34 20Z M19 12L32 2 45 12 32 24Z',
  neck: 'M4 6L30 27 34 27 60 6 58 15 39 31 49 40 32 62 15 40 25 31 6 15Z M32 33L39 40 32 51 25 40Z',
  shoulders: 'M4 38L11 20 23 12H41L54 21 61 38 39 32 32 40 25 32Z M5 43L25 37 32 46 39 37 59 43 54 55 41 49 32 58 22 49 10 55Z',
  trinket:
    'M32 2L41 17 58 12 53 32 59 48 41 46 32 62 23 46 5 48 11 32 6 12 23 17Z M32 16L46 32 32 48 18 32Z M32 23L40 32 32 41 24 32Z',
  chest: 'M20 9L9 15 2 29 15 35 18 28 15 55 48 55 45 28 49 35 61 29 54 15 43 9Q32 27 20 9Z M22 33H32V43H22Z',
  legs: 'M15 8H49L54 55H37L32 27 27 55H10Z M16 14H48V18H16Z M19 26H26V35H19Z',
};
export function emblem(i, id = player.classId, gearColor) {
  const [base, list] = seals[id] || seals.warrior,
    c = gearColor || base,
    key = [id, i, c, player.raceId, player.bodyId].join('.');
  if (cache.has(key)) return cache.get(key);
  const trim =
    { human: '#efc680', sylvan: '#72edb0', dreadborn: '#ff7454', stonekin: '#c2d0ed', tidekin: '#6ffaff', vulpin: '#ffb45e' }[
      player.raceId
    ] || '#ffc96f';
  const knot = player.bodyId === 'female' ? 'M8 2Q19 12 8 21Q-3 12 8 2Z' : 'M1 4H15L13 15L8 20L3 15Z';
  const d = drawings[i] || drawings[list.split(' ')[i % 7]],
    svg =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><radialGradient id="r"><stop stop-color="' +
      c +
      '"/><stop offset="1" stop-color="#121228"/></radialGradient><linearGradient x2=".3" y2="1" id="v"><stop stop-color="#fffce5"/><stop offset=".52" stop-color="' +
      (gearColor || '#ffdf88') +
      '"/><stop offset="1" stop-color="' +
      c +
      '"/></linearGradient></defs><rect width="64" height="64" fill="url(#r)"/><circle cx="32" cy="32" r="26" fill="none" stroke="' +
      c +
      '" stroke-width="3"/><path d="' +
      d +
      '" stroke="#140d22" stroke-width="6" paint-order="stroke" stroke-linejoin="round" fill-rule="evenodd" fill="url(#v)"/><path d="' +
      knot +
      '" fill="' +
      trim +
      '" stroke="#241b37" stroke-width="2"/><path d="M8 6L11 11L8 15L5 11Z" fill="white"/></svg>';
  const url = 'url(data:image/svg+xml,' + encodeURIComponent(svg).replaceAll('(', '%28').replaceAll(')', '%29') + ')';
  cache.set(key, url);
  return url;
}
export const crest = (i, c) =>
  '<i class="treeSpell relicIcon" style="background:' + emblem(i, player.classId, c) + ' center/cover!important"></i>';
