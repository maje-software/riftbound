// Repose the actual hero equipment on a neutral rig for bag tiles, merchants and dropped loot.
import { accessory, family, fitDrop } from '../items/loadout.js';
import { attire } from './livery.js';
import { brushes } from './hero.js';
import { helmet } from './ancestry.js';
import { weapon, offhand } from './heldWeapons.js';
import { gesture } from './gesture.js';
import { cloak, cloakMotif, cloakTint } from './cloaks.js';
import { outfit, pauldron } from './wardrobe.js';
import { boots, gauntlet } from './limbs.js';
import { ring, charm, locket } from './goldwork.js';
import { disk, path, star, ivory, white, ink } from './enamel.js';
import { linear } from './gradients.js';

// x,y are the centres of the painted parts in joint coordinates. Scale before caching so the
// largest silhouette also fits inside the 84 x 56 plate used for ground drops.
const framing = {
  sword: [29, -5, 1.22, -0.48],
  axe: [20, 0, 0.94, -0.78],
  hammer: [20, 0, 0.93, -0.78],
  knives: [27, -4, 1.11, -0.36],
  staff: [20, -5, 0.83, -0.42],
  skull: [20, -5, 0.82, -0.42],
  gun: [19, -2, 1.02, -0.71],
  crossbow: [21, -4, 0.93, -0.61],
  bow: [21, 0, 0.91, -0.78],
  galehook: [21, 1, 0.8, -0.75],
  chalice: [15, -9, 1.22, 0.12],
  shoulders: [0, -16, 0.95, 0],
  legs: [0, 7, 1.35, 0.06],
  head: [0, -8, 1.17, 0.04],
  chest: [0, -4, 1.32, -0.1],
  hands: [0, -4, 1.65, -0.18],
  cloak: [0, 0, 1.18, -0.15],
  neck: [0, 0, 1.19, 0.13],
  ring: [0, 0, 1.13, 0],
  trinket: [0, 0, 1.28, 0.16],
  offhand: [-3, 1, 1.8, -0.13],
  tome: [-4, -5, 2.75, -0.1],
  knife: [-12, -2, 1.12, -0.73],
  brace: [0, -3, 3.04, 0.16],
};
const arrangements = new Map();
function model(item, slot, id) {
  const look = { [slot]: item };
  const kit = attire(id, look),
    piece = slot === 'mainhand' ? kit.weapon : kit[slot];
  if (!piece || piece.design) return piece?.design;
  const a = { classId: id, look, face: 0, portraitStill: true };
  const rig = gesture(a, 1, 0, false);
  // Posing for the inventory must not force a Ranger's ready-to-fire animation onto stored weapons.
  rig.drawing = false;
  const v = {
    a,
    kit,
    rig,
    t: 1,
    turn: 0,
    side: 0,
    depth: 1,
    wrap: slot === 'cloak' ? 1 : 0,
    run: 0,
    swing: 0,
    breadth: 1,
    back: slot === 'cloak',
    race: 'human',
    c: piece.gem,
    trim: piece.rim,
    dye: piece.base,
    blade: piece.gem,
    light: piece.light,
    uniform: piece.shade,
    ranger: id === 'ranger',
    warrior: id === 'warrior',
    stalker: id === 'shadowstalker',
    mage: id === 'mage',
    necro: id === 'hemomancer' || id === 'necromancer',
    hemo: id === 'hemomancer',
  };
  let frame = slot;
  if (slot === 'mainhand') frame = piece.family === 'kestrel' && rig.form === 'bow' ? 'galehook' : rig.form;
  if (slot === 'offhand') frame = v.ranger ? 'brace' : v.stalker ? 'knife' : v.warrior ? 'offhand' : 'tome';
  const [x, y, zoom, angle] = framing[frame] || framing.sword;
  function paint(g) {
    const b = brushes(g);
    g.save();
    g.scale(zoom, zoom);
    g.rotate(angle);
    g.translate(-x, -y);
    if (slot === 'mainhand') weapon(g, b, v);
    if (slot === 'offhand') offhand(g, b, v, { x: 0, y: 0 }, 0, false, false);
    if (slot === 'cloak') cloak(g, b, v);
    if (slot === 'chest') outfit(g, b, v);
    if (slot === 'head') {
      path(
        g,
        'M-14 -5Q-12 -22 0 -22Q14 -22 14 -4L11 5L6 3L4 -2H-4L-7 3L-10 5Z',
        linear(-14, -5, 14, 0, piece.base, ink, piece.shade),
        1.6,
      );
      helmet(g, b, v);
    }
    if (slot === 'neck') locket(g, piece, v.t);
    if (slot === 'trinket') charm(g, piece, v.t);
    if (slot === 'ring') ring(g, piece);
    if (slot === 'legs') boots(g, b, v);
    if (slot === 'shoulders') for (const side of [-1, 1]) pauldron(g, b, v, side, side * 9);
    if (slot === 'hands')
      for (const side of [-1, 1]) {
        g.save();
        g.translate(side * 7, -side * 2);
        g.scale(side, 1);
        g.rotate(-0.2);
        gauntlet(g, b, v, side, 12);
        g.restore();
      }
    g.restore();
  }
  return {
    paint,
    x: 0,
    y: 0,
    angle: 0,
    scale: 1,
    light: slot === 'cloak' ? cloakTint(cloakMotif(item)) : piece.rank >= 3 ? piece.light : piece.base,
  };
}
export function equipmentModel(it, slot, id) {
  if (it?.name === 'Hemorrhage Scepter') {
    it = { name: it.name, weapon: 'staff', rarity: 'Epic' };
    slot = 'mainhand';
    id = 'hemomancer';
  }
  if (!it?.name || !slot) return;
  slot = family(slot);
  id = it.order || it.bound || id || 'warrior';
  // Ignore the rolled serial and stat rolls. Merchant previews have neither.
  const key = JSON.stringify([
    slot,
    id,
    it.set,
    it.name,
    it.rarity,
    it.weapon,
    it.twoHanded,
    it.material,
    it.gem,
    it.enchant,
    it.awakened,
  ]);
  if (arrangements.has(key)) return arrangements.get(key);
  const item = {
    set: it.set,
    name: it.name,
    rarity: it.rarity,
    weapon: it.weapon,
    twoHanded: it.twoHanded,
    material: it.material,
    gem: it.gem,
    enchant: it.enchant,
    awakened: it.awakened,
    equipSlot: slot,
  };
  fitDrop(item, id);
  // The icon follows the weapon even in the other hand.
  if (slot === 'offhand' && item.weapon) slot = 'mainhand';
  else if (slot === 'offhand') {
    const kind = accessory(item);
    if (kind === 'Quiver') id = 'ranger';
    else if (kind === 'Shield') id = 'warrior';
    else if (kind === 'Focus') id = 'mage';
    else if (id === 'shadowstalker') id = 'warrior';
  }
  const design = model(item, slot, id);
  if (arrangements.size >= 384) arrangements.delete(arrangements.keys().next().value);
  arrangements.set(key, design);
  return design;
}

const elixirs = {
  minor: '#ff3659',
  heal: '#eb295b',
  bigheal: '#fb1442',
  fury: '#ff650a',
  stone: '#7e94b6',
  swift: '#15e9cb',
  wisdom: '#af54fc',
  milk: '#dfedff',
  apple: '#f42e42',
};
const goods = new Map();
export function consumable(it) {
  const kind = it.id === 'item_potion_001' ? 'minor' : it.tonic;
  if (!Object.hasOwn(elixirs, kind)) return;
  if (goods.has(kind)) return goods.get(kind);
  const light = elixirs[kind];
  function paint(g) {
    if (kind === 'apple') {
      path(
        g,
        'M0 -6Q-20 -19 -19 0Q-12 24 0 18Q15 25 20 1Q22 -18 0 -6Z',
        linear(-16, -7, 10, 18, '#ffca76', light, '#8b1648', '#480c28'),
        3,
      );
      path(g, 'M-1 -3Q-1 -18 10 -22L12 -19Q1 -13 2 -2Z', '#814028', 2);
      path(g, 'M0 -11Q-16 -7 -19 -21Q-4 -23 0 -11Z', linear(-18, -23, 0, -12, '#e9ff80', '#4eb04e', '#135343'), 2);
      path(g, 'M-13 5Q-16 -7 -6 -6L-11 -2Z', ivory);
      return;
    }
    const square = kind === 'stone' || kind === 'bigheal',
      slim = kind === 'swift' || kind === 'fury' || kind === 'milk';
    const shape = square
      ? 'M-7 -14H7V-9L18 -1L15 18L10 21H-10L-15 18L-18 -1L-7 -9Z'
      : slim
        ? 'M-6 -18H6L7 -6L13 2V14L7 21H-7L-13 14V2L-7 -6Z'
        : 'M-7 -15H7V-9C27 -1 21 22 0 22C-21 22 -27 -1 -7 -9Z';
    path(g, shape, linear(-15, -11, 11, 15, '#edfaff', '#436883', '#12102b', '#7d889e'), 3.5);
    g.save();
    g.clip(new Path2D(shape));
    path(g, 'M-20 2Q-8 -3 2 1T20 -2V23H-20Z', linear(-11, 0, 6, 23, white, light, light, '#38142e'));
    path(g, 'M-21 2Q-11 -4 1 0T21 -5L21 -2Q6 6 -2 2T-21 4Z', ivory);
    g.restore();
    const brass = linear(-8, -20, 7, -13, '#9f5231', ivory, '#ec922f', '#712e24');
    path(g, 'M-6 -23H6V-16H-6Z', '#a05435', 2);
    path(g, 'M-9 -18H9V-13H-9Z M-9 -11L0 -9L9 -11V-8L0 -5L-9 -8Z', brass, 2);
    const sign = {
      minor: 'M-2 2H2V6H6V10H2V14H-2V10H-6V6H-2Z',
      swift: 'M3 0L-5 9H0L-2 16L6 6H1Z',
      fury: 'M-5 6L-2 8L2 0L6 10L2 15L-4 13Z',
      stone: 'M-7 3L0 1L7 3L6 10L0 16L-6 10Z',
      wisdom: 'M0 0L7 8L0 16L-7 8Z',
    };
    if (kind !== 'milk') path(g, sign[kind] || sign.minor, ivory, 1.6);
    if (square) path(g, 'M-16 13L-8 19H8L16 13L14 20L9 23H-9L-14 20Z', brass, 1.5);
    if (kind === 'bigheal') star(g, 13, -8, 6, white);
    disk(g, slim ? -8 : -12, 4, 2.25, white);
    disk(g, slim ? -8 : -13, 9, 1.15, ivory);
  }
  const piece = { paint, x: 0, y: 0, angle: kind === 'heal' ? 0.24 : -0.16, scale: kind === 'minor' ? 0.93 : 1.13, light };
  goods.set(kind, piece);
  return piece;
}
