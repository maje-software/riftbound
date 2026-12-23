// The effects a hero carries for a while. The rules read the numbers here, the strip of icons prints them (ui/effects.js) and a
// death ends all of them (player/death.js): a new effect needs a line in TIMED.
export const RATES = {
  parry: 0.35, // what is left of a parried blow
  finisher: 1.74, // every third Cleave
  riposte: 1.68, // and on top of that after a parry
  opener: 1.2, // a strike out of stealth while the next ambush is not ready
  guard: 0.78, // damage taken
  bannerDeals: 1.2,
  bannerTakes: 0.8,
  frenzy: 0.7, // time between basic attacks
  leech: 0.09, // of the damage dealt, at most leechMost for one hit
  leechMost: 10,
  smokeRush: 1.32, // walking speed
  instinct: 1.25,
  circulation: 1.16,
  surge: 0.2, // extra Ember regeneration
  eclipseTakes: 0.7,
  eclipseHeals: 1.45,
  eclipseReach: 430,
  sanctuary: 0.04, // of the health bar per second within Hearthmere's walls
};
// How long the flash of a worn piece lasts when it answers a blow. Its end is the field hullUntil, coralUntil ... of whoever
// wears it; render/actors.js draws it.
export const FLASH = { hull: 1.3, coral: 1, pearl: 0.92, gyre: 0.78 };
export const HOURGLASS = 13; // seconds between two strikes of the hourglass; its clock turns in the first of them
const R = RATES;
export const percent = (factor) => Math.round(Math.abs(factor) * 100) + '%';
const more = (factor) => percent(factor - 1),
  less = (factor) => percent(1 - factor);
// field: when it ends, on the world clock (seconds: how long it still lasts). steady: shown without a countdown.
export const TIMED = [
  {
    field: 'parryUntil',
    name: 'Parry',
    info: () => `First hit deals ${less(R.parry)} less and readies Riposte.`,
    art: 'guardian',
    tint: '#fed28e',
  },
  {
    field: 'riposteUntil',
    name: 'Riposte',
    info: () => `Land Cleave for a ${percent(R.finisher * R.riposte)} circular counter.`,
    art: 'fury',
    tint: '#ffce46',
  },
  {
    field: 'ambushRest',
    name: 'Ambush recovery',
    info: () => `Repeated stealth openers deal ${percent(R.opener)} until ready.`,
    art: 'subtlety',
    tint: '#b093ee',
  },
  { field: 'guardUntil', name: 'Guard', info: () => `Take ${less(R.guard)} less damage.`, art: 'guardian', tint: '#68b4f7' },
  {
    field: 'bannerUntil',
    name: 'War Banner',
    info: () => `Deal ${more(R.bannerDeals)} more damage and take ${less(R.bannerTakes)} less while under the banner.`,
    art: 'warrior/2',
    steady: true,
  },
  {
    field: 'frenzyUntil',
    name: 'Frenzy',
    info: () => `Basic attacks have a ${less(R.frenzy)} shorter swing timer.`,
    art: 'fury',
    tint: '#f6692e',
  },
  {
    field: 'leechUntil',
    name: 'Life drain',
    info: () => `Recover ${percent(R.leech)} of damage dealt, up to ${R.leechMost} health per hit.`,
    art: 'blood',
    tint: '#cb3857',
  },
  {
    field: 'stealthUntil',
    name: 'Stealth',
    info: (a) => (a.opener ? 'Harder to detect. Your ambush is ready.' : 'Harder for enemies to detect.'),
    art: 'shadowstalker/1',
  },
  { field: 'smokeRush', name: 'Smoke rush', info: () => `Move ${more(R.smokeRush)} faster.`, art: 'move', tint: '#b55af1' },
  { field: 'instinctUntil', name: 'Survival Instinct', info: () => `Move ${more(R.instinct)} faster.`, art: 'ranger/3' },
  { field: 'circulation', name: 'Circulation', info: () => `Move ${more(R.circulation)} faster.`, art: 'hemomancer/0' },
  {
    field: 'emberRegenBuff',
    seconds: true,
    name: 'Ember surge',
    info: () => `Regenerate Ember ${percent(R.surge)} faster.`,
    art: 'regen',
    tint: '#fec444',
  },
];
// Everything of a hero that ends with a death: the timed effects, shields, stances and combos.
export function endBuffs(a) {
  for (const field of [...TIMED.map((b) => b.field), ...ENDS]) if (a[field]) a[field] = 0;
  a.opener = false;
  delete a.bloodDaze;
}
const ENDS = [
  'barrier',
  'shell',
  'memory',
  'slowFor',
  'combo',
  'comboUntil',
  'edges',
  'edgeUntil',
  'bladeDrill',
  'bladeTick',
  'swordSwing',
];
