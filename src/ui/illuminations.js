// Hand-drawn miniatures shared by class seals, specialisations, gear, and character creation.
const ink = '#120f20',
  light = '#fff8d6',
  pale = '#c4fbff',
  gold = '#ffc363',
  white = '#fff';
const p = (d, c = 'url(#lit)', edge = ink, w = 2.1) =>
  '<path d="' + d + '" fill="' + c + '" fill-rule="evenodd" stroke="' + edge + '" stroke-width="' + w + '"/>';
const shade = (d, c) => p(d, c, 'none', 0);
const line = (d, c = light, w = 2) => p(d, 'none', c, w);
const orb = (x, y, r, c = 'url(#lit)', edge = 'none', w = 2) =>
  '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + c + '" stroke="' + edge + '" stroke-width="' + w + '"/>';
const at = (x, y, k, art, angle = 0) =>
  '<g transform="translate(' + x + ' ' + y + ') rotate(' + angle + ') scale(' + k + ') translate(-32 -32)">' + art + '</g>';
const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
const pair = (art) => art + '<g transform="translate(64 0) scale(-1 1)">' + art + '</g>';
const stars = shade('M16 11L18 17L23 19L18 21L16 26L14 21L9 19L14 17ZM43 45L44 49L48 50L44 52L43 55L41 52L38 50L41 49Z', light);
const spark = shade('M32 4L38 24L59 32L38 38L32 58L26 39L5 32L26 26Z', light);
const jewel =
  p('M32 9L50 30L32 57L14 30Z') +
  shade('M32 10L27 30L32 55L15 30Z', pale) +
  shade('M49 30L28 30L32 55Z', '#30165480') +
  line('M20 29L31 16M29 30H39');
const drop =
  p('M34 5C29 19 11 31 13 43C18 68 55 60 52 37C50 27 37 18 34 5Z') +
  shade('M19 44C38 59 49 37 39 22C65 51 26 69 19 44Z', '#870b45') +
  line('M21 39Q21 33 29 26', white, 4);
const heart =
  p('M32 57Q2 36 6 22C10 8 23 6 32 20C44 4 61 13 58 27Q54 43 32 57Z') +
  shade('M32 54Q46 34 53 19Q61 31 32 54Z', '#790d44') +
  line('M13 25Q15 15 22 18', light, 4);
const blade =
  p('M5 55L22 37L27 42L10 60Z', '#774038') +
  p('M20 36L44 8L59 5L57 20L29 45Z', 'url(#steel)') +
  shade('M58 7L26 39L29 44L56 19Z', '#65769f') +
  p('M10 32L19 33L32 45L33 55L24 49L14 42Z', gold) +
  orb(22, 42, 4, 'url(#lit)', ink, 1.4) +
  line('M28 34L49 12');
const shield =
  p('M32 5L56 13Q58 43 32 59Q6 43 8 13Z', gold) +
  p('M32 12L50 18Q50 40 32 51Q14 39 14 18Z') +
  shade('M32 13L49 18Q49 37 32 50Z', '#180d4266') +
  line('M19 25L19 20L29 16');
const skull =
  p('M15 41C-10 -4 74 -7 49 41L43 45L41 56L23 56L21 45Z', '#f3e3bd') +
  shade('M12 25L25 35L22 44L17 39ZM52 20L39 35L44 44L48 40Z', '#afa788') +
  pair(p('M12 25L28 32Q23 45 13 36Z', ink) + orb(20, 33, 3, 'url(#lit)')) +
  shade('M28 43L32 35L36 43ZM26 56L28 46L29 56ZM34 56L36 46L38 56Z', ink) +
  line('M17 20Q21 13 30 13', white, 4);
const bolt = p('M40 3L12 34L27 34L20 60L53 24L37 24Z') + shade('M38 6L18 31L31 31L25 50L39 26L31 26Z', light);
const arrow =
  p('M4 60L9 46L18 42L48 12L52 16L21 46L17 56Z', gold) +
  p('M57 6L52 31L43 21L32 14Z', 'url(#steel)') +
  shade('M55 8L43 21L51 28Z', '#64799c') +
  p('M9 42L21 38L23 47L17 57L15 49L4 50Z') +
  line('M18 46L44 20', light, 2.4);
const knives = pair(at(31, 32, 0.83, blade, 8));
const wolf =
  pair(p('M32 17L21 18L7 5L10 33L6 40L15 40L32 59Z')) +
  shade('M32 19L38 40L32 53L26 39Z', '#eaf7d9') +
  pair(p('M13 25L29 32L25 39L17 36Z', ink) + line('M17 30L23 33', '#e7ffa3', 2.7)) +
  p('M24 45H40L32 53Z', ink);
const leaf =
  p('M10 52Q5 18 33 15L55 5Q62 51 19 52L6 60Z') +
  shade('M15 48L52 11Q58 43 15 48Z', '#13575a') +
  line('M10 54L46 18M22 42V31M30 34L44 32', light, 2.8);
const blast =
  shade('M3 53L17 33L8 20L25 27L32 6L38 27L55 16L47 35L62 53L33 46Z', 'url(#lit)') +
  shade('M14 49L24 37L18 29L28 34L34 18L36 34L49 29L41 37L51 48L32 43Z', white);
const flames =
  p('M34 3Q34 21 46 25L47 13C75 54 29 69 15 51Q5 39 13 26L21 34Q19 19 34 3Z') +
  shade('M30 55Q14 50 26 35L28 41L35 24Q53 53 30 55Z', light);
const wave =
  p('M2 40Q21 5 41 9Q62 12 56 35Q50 20 38 27Q25 40 45 44L60 40Q46 67 9 50L34 52Z') +
  line('M15 34Q35 6 50 20M18 42Q25 33 26 32', light, 3);
const scroll =
  p('M11 14L17 5H56L50 14L46 51L40 59H6L12 47Z', '#f1d7a0') + line('M12 14H50M12 47H45', '#713d21', 3) + at(30, 30, 0.55, bolt);
const hammer =
  p('M6 55L34 24L41 30L12 61Z', '#89472a') +
  p('M13 19L27 4L58 32L45 47Z', 'url(#steel)') +
  p('M14 11L20 5L49 31L43 37Z', gold) +
  at(36, 24, 0.52, jewel);
const boltOrb =
  orb(38, 25, 21, 'url(#lit)', ink) +
  orb(39, 24, 11, white) +
  line('M19 24Q-3 53 26 47Q53 40 59 18', pale, 3) +
  line('M28 29L5 56M35 32L16 59', light, 3) +
  at(54, 10, 0.28, spark);
const snowflake =
  repeat(3, (i) =>
    at(
      32,
      32,
      1,
      p('M32 3L37 18L36 44L32 61L27 44L27 19Z') + line('M32 9V55M22 14L32 22L42 14M22 50L32 42L42 50', pale, 2.6),
      60 * i,
    ),
  ) + at(32, 32, 0.6, jewel);
const comet =
  shade('M4 36L49 4L39 20L62 6L35 52L14 58Z', 'url(#lit)') +
  orb(21, 42, 17, 'url(#lit)', ink) +
  shade('M8 40L16 30L33 35L28 48L18 53Z', '#7c3424') +
  line('M9 42L17 35L28 39L39 27M18 45L14 51', gold, 3) +
  at(43, 16, 0.3, spark);
const moon =
  p('M42 4Q23 23 39 36Q48 44 60 35Q42 71 14 49Q-5 17 42 4Z') + line('M25 15Q10 30 23 42', white, 3) + at(45, 21, 0.45, spark);
const eye =
  p('M3 31Q30 0 61 31Q32 65 3 31Z', '#ebe8e1') +
  orb(32, 31, 15, 'url(#lit)', ink) +
  p('M32 18L37 32L32 44L27 32Z', ink) +
  orb(25, 26, 3, white);
const claws = repeat(3, (i) =>
  at(
    15 + i * 16,
    i === 1 ? 32 : 30,
    i === 1 ? 1 : 0.8,
    p('M19 60Q29 35 31 13L45 3Q39 41 19 60Z') + line('M23 54Q33 32 35 16', light),
  ),
);
const cross = shade('M26 15H38V26H49V38H38V49H26V38H15V26H26Z', light);
const chain =
  repeat(2, (i) =>
    at(24 + 17 * i, 40 - i * 17, 0.95, p('M15 29L30 14Q50 7 50 32L33 49Q9 55 15 29ZM23 31L34 21Q45 18 41 29L30 41Q18 45 23 31Z')),
  ) + line('M25 39L40 24', white, 3);
const crown = p('M8 14L23 26L32 7L41 26L56 14L50 47H14Z', gold) + p('M14 44L50 44V53H14Z', '#f8d984') + at(32, 36, 0.58, jewel);
const flag =
  p('M10 60L16 6L22 7L17 60Z', gold) +
  p('M20 9Q37 18 58 9L51 22L55 36Q41 45 18 36Z') +
  line('M23 33Q35 39 49 34', gold) +
  at(35, 25, 0.44, spark) +
  orb(19, 6, 4, white, ink, 1);
const vortex = repeat(3, (i) => at(32, 32, 0.99, p('M32 32Q9 11 55 11Q18 -6 23 27Z'), i * 120)) + orb(32, 32, 10, white, ink);
const daggerStar =
  repeat(5, (i) => at(32 + 14 * Math.cos(i * 1.2566), 32 + 14 * Math.sin(i * 1.2566), 0.45, blade, 45 + i * 72)) +
  orb(32, 32, 6, gold, ink);
const tomb = p('M9 56L12 19Q30 -1 50 19L54 56Z', 'url(#steel)') + p('M5 50H58V58H5Z', '#696f8a') + at(30, 30, 0.69, skull);
const hood =
  p('M5 56Q6 12 32 5Q54 13 59 56L43 48L32 57L20 48Z') +
  p('M14 35L31 18L50 35L32 53Z', ink) +
  pair(line('M20 34L27 37', white, 3));
const wings = pair(p('M32 52L15 45L23 44L6 33L16 32L3 11L23 22L32 36Z', 'url(#steel)') + line('M7 15L26 34', white, 2));
const eclipse =
  pair(p('M16 9L22 20L7 15L12 34L4 47L25 45Z')) +
  orb(32, 32, 26, 'url(#lit)', ink) +
  orb(34, 28, 20, ink) +
  line('M12 41Q24 62 47 49', white, 3) +
  at(19, 15, 0.41, spark);
const tornado = repeat(3, (i) =>
  at(32, 17 + i * 14, 1 - i * 0.19, p('M4 18Q17 37 60 18L45 36Q13 47 4 18Z') + line('M10 25Q23 36 50 26', light, 2)),
);
const rain = repeat(3, (i) => at(14 + i * 17, 29 + 5 * (i % 2), 0.59, arrow, 163));
const fan = repeat(3, (i) => at(32 + (i - 1) * 12, 32, 0.74, arrow, (i - 1) * 34 - 45));
const chalice =
  p('M10 8H54Q51 33 37 37V47L49 54V58H15V54L27 47V37Q13 34 10 8Z', gold) +
  p('M15 16H49Q44 33 32 33Q18 30 15 16Z') +
  line('M12 10H51', light, 2);
const explosion = blast + at(34, 28, 0.8, hammer, 156);
const gate = pair(at(14, 32, 0.65, tomb)) + at(32, 35, 0.78, skull) + at(32, 10, 0.38, crown);
const starburst = repeat(3, (i) => at(32, 32, 0.94, line('M9 49Q-4 34 40 17Q68 13 49 40Q22 64 9 49', pale, 2), 60 * i)) + spark;
const plague = at(22, 18, 0.56, skull) + at(41, 42, 0.87, wave);
const soul =
  shade('M3 60L10 29L16 37L22 8L32 18L54 3L60 38Z', 'url(#lit)') +
  at(36, 26, 0.73, skull) +
  line('M28 44L7 56M25 52L15 59', light);
const shell = shield + at(32, 30, 0.54, drop);
const reservoir = pair(at(16, 20, 0.48, drop)) + at(32, 36, 0.85, chalice);
const stream = wave + at(15, 22, 0.48, drop) + at(49, 48, 0.35, drop);
const bond = chain + pair(at(11, 11, 0.35, drop));
const arc = at(32, 33, 1, wave, 25) + at(34, 30, 0.76, blade);
const frenzy = heart + at(33, 32, 0.89, bolt);
const giant = pair(at(17, 29, 0.63, skull)) + at(32, 36, 0.78, hood);
const mark = at(32, 32, 0.98, skull) + line('M14 14L50 50M50 14L14 50', '#f24765', 5);
const vanish = at(29, 32, 0.85, hood) + at(42, 39, 0.81, wave);
const nest = pair(at(17, 30, 0.63, wolf)) + at(32, 37, 0.72, wolf);
const briar = pair(at(19, 33, 0.72, leaf, -34)) + at(32, 25, 0.75, arrow, -45);
const rush = pair(at(14, 21, 0.43, bolt)) + at(32, 34, 0.8, shield);
const talons = at(31, 31, 1.04, wings) + at(32, 26, 0.67, claws, 20) + at(32, 13, 0.58, bolt);
const set = {
  warrior: [blade, explosion, flag, wings + at(32, 34, 0.69, heart), rush, blast + at(32, 22, 0.76, blade, 135), shield],
  ranger: [arrow, rain, wolf, leaf, fan, talons, eye],
  shadowstalker: [knives, vanish, daggerStar, frenzy, mark, moon + at(37, 32, 0.7, knives), hood],
  mage: [boltOrb, snowflake, comet, shield + at(32, 30, 0.65, spark), vortex, starburst, scroll],
  necromancer: [soul, tomb, giant, plague, chain + at(30, 30, 0.56, skull), gate, skull],
  hemomancer: [drop, stream, shell, bond, reservoir, eclipse, heart],
};
const special = {
  arms: arc,
  fury: flames,
  guardian: shield + at(32, 30, 0.45, crown),
  death: plague,
  legion: pair(at(18, 32, 0.68, hood)),
  blood: at(31, 33, 0.87, drop) + at(48, 16, 0.43, skull),
  arcane: chain + at(30, 34, 0.66, spark),
  fire: comet + at(33, 33, 0.44, spark),
  frost: at(32, 32, 1.04, jewel) + at(32, 34, 0.65, snowflake),
  assassination: at(32, 32, 0.87, blade) + at(22, 20, 0.51, drop),
  subtlety: moon + at(37, 30, 0.6, eye),
  duelist: knives + at(32, 14, 0.5, spark),
  pulse: heart + cross,
  aegis: wings + at(32, 30, 0.7, shield),
  covenant: heart + at(32, 31, 0.57, jewel),
  marksmanship: orb(32, 32, 21, 'none', light, 3) + arrow,
  beastmastery: nest,
  survival: briar,
  crit: eye,
  critDmg: daggerStar,
  haste: bolt,
  defense: shield,
  hp: heart,
  dmg: blade,
  leech: drop,
  bleed: claws,
  heal: heart + cross,
  taken: shield + cross,
  lowTaken: shield + at(32, 32, 0.42, heart),
  move: wings,
  regen: tornado,
  minion: skull,
  poison: at(32, 32, 0.7, drop) + at(36, 38, 0.39, skull),
  cdAll: vortex,
  costAll: scroll,
  stunned: spark,
  sword: blade,
  hammer,
  knives,
  bow: arrow,
  staff: at(32, 36, 0.74, blade) + at(46, 18, 0.61, jewel),
  skull,
  chalice,
  axe:
    p('M5 55L47 10L53 17L12 59Z', gold) +
    p('M14 14L30 6L36 15L52 28L59 32L50 49L32 45L35 34L26 23L18 29Z', 'url(#steel)') +
    at(36, 23, 0.38, jewel),
  head:
    p('M7 50L11 17L33 6L54 18L57 50L42 56L45 39L36 35L32 55L27 35L20 39L22 56Z', 'url(#steel)') +
    p('M11 19L31 24L52 19L36 33L26 33Z') +
    line('M15 29L23 32M41 32L49 29', ink, 4),
  hands:
    p('M22 10L16 23Q5 14 8 30L17 42L15 56L45 58L49 43L57 19L48 17L46 11L38 12L33 7L27 10Z', 'url(#steel)') +
    p('M14 44L51 40L46 58L12 56Z') +
    line('M26 11L25 25M38 13L35 26M47 19L44 29', ink),
  offhand: shield,
  neck: line('M6 9L32 33L58 9', gold, 5) + at(32, 40, 0.79, jewel),
  ring: orb(32, 36, 19, 'none', gold, 9) + orb(32, 36, 17, 'none', light, 2) + at(32, 16, 0.63, jewel),
  shoulders: pair(p('M8 42L4 23L12 29L22 11L29 22L32 41L22 38L20 48Z') + p('M6 38L24 43L26 51L10 48Z', gold)),
  trinket: crown + at(32, 35, 0.62, jewel),
  chest:
    p('M20 9L8 14L2 31L14 35L18 29L15 55H48L46 29L50 36L62 29L54 15L43 9Q32 28 20 9Z') +
    p('M17 33Q32 40 47 33L48 44H16Z', gold) +
    at(32, 32, 0.52, jewel),
  legs: p('M14 8H50L55 55H37L32 29L26 55H9Z') + p('M12 8H52V18H12Z', gold) + pair(p('M10 35L28 40L25 55H8Z', 'url(#steel)')),
  tonic:
    p('M24 7H40V22Q64 39 48 53Q32 63 15 53Q-1 39 24 22Z', 'url(#steel)') +
    p('M14 35H50Q55 56 32 56Q9 56 14 35Z') +
    p('M21 7H43V15H21Z', gold) +
    at(32, 45, 0.42, cross),
};
const accents = {
  mage: ['#a464ff', '#31d3ff', '#ff6435', '#3187ff', '#904cff', '#fcd466'],
  warrior: ['#ff6b38', '#ff922e', '#f63437', '#3fdb78', '#489dda', '#ff5b19'],
  shadowstalker: ['#aa58ff', '#735fe0', '#7ce867', '#ee2460', '#e7963d', '#993fff'],
  ranger: ['#73ca51', '#2abfb4', '#dc9446', '#28d168', '#a4dc33', '#6bb1fc'],
  necromancer: ['#4cd68c', '#867cf7', '#41b5a4', '#aec937', '#9b5ce1', '#5fda59'],
  hemomancer: ['#e92954', '#ff6876', '#ed4960', '#c853ce', '#e7853d', '#b62864'],
};
export function miniature(i, id, tint, trim, body, badge) {
  const art = special[i] || set[id]?.[i] || shield;
  const c = tint || accents[id]?.[i] || '#b686dd';
  const gem = body === 'female' ? 'M7 2L13 8L7 16L2 8Z' : 'M1 2H14L13 11L7 15L2 11Z';
  const shine = repeat(7, (j) => shade('M0 50L' + (j * 10 - 1) + ' 0H' + (j * 10 + 6) + 'Z', j % 2 ? '#fff9ed17' : '#180f271f'));
  const trimMark = badge
    ? orb(11, 12, 10, trim, ink) + at(11, 12, 0.31, badge === 'faction' ? cross : set[badge]?.[0] || spark)
    : p(gem, trim, ink, 1.4) + shade('M4 7L8 4L6 9Z', white);
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" stroke-linecap="round" stroke-linejoin="round"><defs><radialGradient id="rim" cx=".57" cy=".37" r=".7"><stop stop-color="' +
    c +
    '"/><stop offset="1" stop-color="#0e0c1a"/></radialGradient><linearGradient id="lit" x1=".1" x2=".86" y2=".89"><stop stop-color="' +
    light +
    '"/><stop offset=".52" stop-color="' +
    c +
    '"/><stop offset="1" stop-color="#5c2444"/></linearGradient><linearGradient id="steel" x2=".21" y2="1"><stop stop-color="' +
    white +
    '"/><stop offset=".55" stop-color="' +
    pale +
    '"/><stop offset="1" stop-color="#445278"/></linearGradient></defs><rect width="64" height="64" fill="url(#rim)"/>' +
    shine +
    stars +
    at(32, 32, 0.94, art) +
    line('M1 61V2H61', '#fff8d25c', 1.5) +
    line('M1 63H63V1', '#110d2090', 2) +
    trimMark +
    '</svg>'
  );
}
