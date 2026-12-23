// Curiosities: things in the faction cities that answer to E. Wishing fountains, odd gravestones, a statue that moves.
import { closeEnough } from '../combat/altitude.js';
import { burst, gameSfx, toast } from '../core/events.js';
import { simRng } from '../core/seed.js';
import { player } from '../core/state.js';
import { grantCurrency, pay } from '../items/loot.js';
import { gainXp, progress } from '../player/progress.js';
import { onGround } from '../world/layers.js';
import { strongholds } from '../world/strongholds.js';

const GRAVES = {
  sun: [
    'HERE LIES ODRIC. HE SAID THE BRIDGE WOULD HOLD.',
    '“I TOLD YOU I WAS ILL.”',
    'CAPTAIN LIANNE VOSS. SHE HELD THE DOOR.',
    'UNKNOWN. BUT SOMEBODY BROUGHT FLOWERS.',
    'HE FOUGHT THE COW. THE COW WON.',
    'ROOM FOR ONE MORE. PLEASE DO NOT.',
  ],
  moon: [
    'NOT DEAD. ONLY VERY LATE.',
    'SHE ASKED THE MIRROR. THE MIRROR ANSWERED.',
    'HERE LIES NOBODY. WE CHECKED.',
    'BELOVED HUSBAND. EXCELLENT LIAR.',
    'KNOCK TWICE IF YOU WANT COMPANY.',
    'BORN. DIED. COMPLAINED IN BETWEEN.',
  ],
};
const KINDS = {
  fountain: { r: 96, hint: 'THROW IN ONE GOLD AND MAKE A WISH', price: 1 },
  statue: { r: 84, hint: 'LOOK THE STATUE IN THE EYE' },
  well: { r: 70, hint: 'SHOUT INTO THE WELL' },
  graves: { r: 110, hint: 'READ A GRAVESTONE' },
  pond: { r: 135, hint: 'FEED THE DUCKS' },
  paddock: { r: 90, hint: 'STROKE BISCUIT' },
  gallows: { r: 60, hint: 'RATTLE THE STOCKS' },
  garden: { r: 80, hint: 'SMELL THE ROSES' },
  wagon: { r: 66, hint: 'LOOK UNDER THE TARPAULIN' },
};
export const curios = strongholds.flatMap((s) =>
  s.sights.filter((o) => KINDS[o.kind]).map((o) => ({ ...o, side: s.side, hint: KINDS[o.kind].hint, reach: KINDS[o.kind].r })),
);
export const curioHere = () => onGround(player) && curios.find((o) => closeEnough(player, o, o.reach));

const ACTS = {
  fountain(o, n) {
    if (n === 12) {
      grantCurrency('coin', 100);
      return toast('THIRTEEN WISHES · THE FOUNTAIN SIGHS, AND GIVES THEM ALL BACK · +100 GOLD');
    }
    const luck = simRng();
    if (luck < 0.12) {
      grantCurrency('coin', 6);
      toast('SOMETHING DOWN THERE THROWS SIX GOLD BACK');
    } else if (luck < 0.3) {
      player.hp = player.max;
      toast('THE WATER IS WARM · YOU FEEL WHOLE AGAIN');
    } else toast(['PLOP.', 'A VERY GOOD PLOP.', 'THE COIN NEVER LANDS.', 'YOUR REFLECTION WISHES FOR SOMETHING ELSE.'][n % 4]);
  },
  statue: (o, n) =>
    toast(
      o.side === 'sun'
        ? [
            'THE FIRST MARSHAL. SHE LOOKS EAST.',
            'THE FIRST MARSHAL. SHE LOOKS… SOUTH?',
            'SHE IS LOOKING AT YOU.',
            'PIP WAS RIGHT.',
          ][n % 4]
        : [
            'THE WEEPING KING. HIS EYES ARE CLOSED.',
            'THE WEEPING KING. ONE EYE IS CLOSED.',
            'THE CHEEKS ARE WET. IT HAS NOT RAINED.',
            'HE WINKED.',
          ][n % 4],
    ),
  well: (o, n) =>
    toast(
      [
        'HELLO! … hello … hello …',
        'HELLO! … hello … who is this?',
        'HELLO! … you again …',
        'PLEASE STOP. SOME OF US ARE ASLEEP.',
      ][n % 4],
    ),
  graves: (o, n) => toast(GRAVES[o.side][n % 6]),
  pond(o, n) {
    burst(o.x, o.y, '#fff7d0', 8);
    toast(n === 9 ? 'THE DUCKS HAVE DISCUSSED IT. YOU ARE ONE OF THEM NOW · +30 XP' : ['QUACK.', 'QUACK?', 'QUACK!', '…'][n % 4]);
    if (n === 9) gainXp(30);
  },
  paddock: () => toast('BISCUIT BREATHES ON YOU. IT IS AN HONOUR.'),
  gallows: () => toast('“VERY FUNNY,” SAYS A VOICE FROM THE STOCKS.'),
  garden: (o) =>
    toast(o.side === 'sun' ? 'THEY SMELL OF SUMMER, AND FAINTLY OF SMOKE.' : 'THEY SMELL OF SOMEBODY THAT YOU USED TO KNOW.'),
  wagon(o, n) {
    if (n) return toast('ONLY TURNIPS.');
    grantCurrency('coin', 15);
    toast('TURNIPS. TURNIPS. FIFTEEN COINS. TURNIPS.');
  },
};
export function useCurio(o) {
  const seen = (progress().curios ??= {}),
    key = o.side + o.kind,
    n = seen[key] || 0,
    { price } = KINDS[o.kind];
  gameSfx('ui');
  if (price && !pay({ coin: price })) return toast('YOU WISH THAT YOU HAD ONE GOLD'); // and it does not count as a wish
  seen[key] = n + 1;
  if (!n) gainXp(5);
  ACTS[o.kind](o, n);
}
