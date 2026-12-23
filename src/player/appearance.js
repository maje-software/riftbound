// Cosmetic-only choices. Palette indexes are packed into a single optional field for saves and the network.
const tones = {
  human: ['#f2b38a', '#ffdab3', '#d68d61', '#ae6746', '#79432f', '#512d29'],
  sylvan: ['#99ca96', '#c7df98', '#75ad81', '#77c7b0', '#67949a', '#b58abe'],
  dreadborn: ['#cf585f', '#e6856b', '#ad3146', '#833666', '#936797', '#665591'],
  stonekin: ['#a49cad', '#cec3ad', '#9a7156', '#6f7f8f', '#8f7992', '#565266'],
  tidekin: ['#58c7b6', '#86e6df', '#3aafc3', '#5495ce', '#8683d3', '#437382'],
};
const crests = {
  human: '#663424',
  sylvan: '#397340',
  dreadborn: '#3d1838',
  stonekin: '#605563',
  tidekin: '#07556f',
};
export const trims = ['#b48752', '#e04937', '#589b4a', '#39acb1', '#6557be', '#d65083'];
export const coiffures = ['Wind-swept', 'Long plait', 'Topknot', 'Ridge', 'Page cut'];
export const brands = ['Bare', 'Warpaint', 'Star dust', 'Moon seal', 'Hunt stripes'];
export const iris = ['#3bb3a0', '#7aacff', '#b3d758', '#ff9a34', '#df7aff', '#fa4859'];
// What the character creation calls the colours, in the order of the palettes.
export const hues = {
  skin: ['Sunlit', 'Ivory', 'Dusk', 'Ember', 'Smoke', 'Midnight'],
  hair: ['Ancestral', 'Raven', 'Chestnut', 'Honey', 'Moonlight', 'Violet'],
  eye: ['Jade', 'Sky', 'Leaf', 'Amber', 'Amethyst', 'Ruby'],
  dye: ['Hearth', 'Poppy', 'Sage', 'Lagoon', 'Iris', 'Mulberry'],
};
export function swatches(race) {
  return {
    skin: tones[race] || tones.human,
    hair: [crests[race] || crests.human, '#252136', '#932f27', '#df9a3e', '#ebdfc9', '#6c519d'],
    eye: iris,
    dye: trims,
    cut: coiffures,
    mark: brands,
  };
}
// A look is one number, in which each part is a digit with as many values as it has choices. Saves hold that number: neither
// the order nor a count may change.
const counts = { skin: 6, hair: 6, eye: 6, dye: 6, cut: 5, mark: 5 };
const factors = {};
let looks = 1;
for (const key in counts) {
  factors[key] = looks;
  looks *= counts[key];
}
export const styleCount = looks;
export const validStyle = (code) => (Number.isInteger(code) && code >= 0 && code < styleCount ? code : 0);
export function part(code, key) {
  return Math.floor(validStyle(code) / factors[key]) % counts[key];
}
export function alter(code, key, n) {
  return validStyle(code) + (n - part(code, key)) * factors[key];
}
export function appearance(a) {
  const style = validStyle(a.styleCode),
    palette = swatches(a.raceId);
  return {
    skin: palette.skin[part(style, 'skin')],
    hair: palette.hair[part(style, 'hair')],
    eye: iris[part(style, 'eye')],
    dye: trims[part(style, 'dye')],
    cut: part(style, 'cut'),
    mark: part(style, 'mark'),
  };
}

// Authoritative achievement flags for the Matriarch's gift and its two cosmetic trims.
export function wingSigil(p) {
  return (p.skyborne ? 1 : 0) | (p.relayBest ? 2 : 0) | (p.choir ? 4 : 0);
}
