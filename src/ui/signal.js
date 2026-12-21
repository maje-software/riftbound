// One optional, pinnable objective. Never take over a quest waypoint until the player chooses this signal.
import { player, state } from '../core/state.js';
import { breach as b, crises, onFront } from '../encounters/breach.js';
import { titan } from '../encounters/titan.js';
import { districtAt } from '../world/relief.js';
import { regionAt } from '../world/regions.js';
import { pin } from '../render/minimap.js';

const card = document.querySelector('#breachCard');
const [tag, timer, title, hint, route] = ['.signalTag', 'time', 'strong', '.signalHint', '.signalRoute'].map((s) =>
  card.querySelector(s),
);
const bars = card.querySelectorAll('.signalBar i');
const visible = () => onFront(player) && state.started && !state.dead && !state.won && b.mode !== 'idle';
const live = () => b.mode === 'active' || b.mode === 'warning';
const tracking = () => pin.at?.signal === b.serial;
const facing = ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'];
const write = (el, str) => {
  if (el.textContent !== str) el.textContent = str;
};
let refresh = -1,
  previous = '';
card.addEventListener('click', () => {
  if (!visible() || !live()) return;
  pin.at = tracking() ? null : { x: b.x, y: b.y, name: crises[b.type].name, signal: b.serial };
  refresh = -1;
  card.blur();
  updateSignal();
});
function objective() {
  if (b.mode === 'won')
    return b.type === 'fire' ? 'The last vent has cooled.' : b.type === 'storm' ? 'Orun has fallen.' : 'The breach has closed.';
  if (b.mode === 'lost')
    return b.type === 'fire'
      ? 'The fire swept through.'
      : b.type === 'storm'
        ? 'Orun has wandered away.'
        : 'The last seal broke.';
  if (b.type === 'fire') return 'Stand in each vent to cool it. Dodge the fire.';
  if (b.type === 'storm') return titan.open > 0 ? 'Core exposed! Strike now.' : 'Lure lightning onto Orun, then dodge.';
  return b.mode === 'warning' ? 'Protect at least one seal from the spirits.' : 'Stop the spirits before they reach the seals.';
}
export function updateSignal() {
  if (pin.at?.signal && (!tracking() || !live() || !onFront(player))) pin.at = null;
  if (!visible()) {
    if (!card.hidden) card.hidden = true;
    previous = '';
    return;
  }
  if (tracking()) Object.assign(pin.at, { x: b.x, y: b.y });
  const status = b.mode + b.serial;
  if (previous === status && state.time < refresh && refresh - state.time < 0.16) return;
  refresh = state.time + 0.12;
  if (previous !== status) {
    previous = status;
    card.hidden = false;
    card.disabled = !live();
    card.dataset.school = b.type;
    card.style.setProperty('--flare', crises[b.type].colour);
    card.querySelector('.signalBar').hidden = b.type === 'storm';
    write(title, crises[b.type].name);
  }
  const seconds = Math.ceil(b.remaining);
  const progress =
    b.type === 'rift'
      ? 'Wave ' + b.wave + '/' + b.waves
      : b.type === 'fire'
        ? b.nodes.filter((n) => n.sealed).length + '/3 cooled'
        : 'Storm titan';
  write(tag, b.mode === 'won' ? 'Victory' : b.mode === 'lost' ? 'Event ended' : b.mode === 'warning' ? 'World event' : progress);
  write(timer, live() ? (!seconds ? 'Overtime' : Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')) : '');
  write(hint, objective());
  const dx = b.x - player.x,
    dy = b.y - player.y,
    metres = Math.round(Math.hypot(dx, dy) / 10);
  const direction = facing[(Math.round((Math.atan2(dy, dx) * 4) / Math.PI) + 8) % 8];
  const place = districtAt(b.x, b.y)?.name || regionAt(b.x, b.y).name;
  write(
    route,
    live() ? (tracking() ? 'Unpin' : 'Pin') + ' · ' + (metres > 6 ? metres + ' m ' + direction + ' · ' : '') + place : place,
  );
  card.setAttribute('aria-pressed', String(tracking()));
  card.title = live() ? (tracking() ? 'Stop tracking' : 'Track this event') + ' · ' + place : objective();
  b.nodes.forEach((n, i) => bars[i].style.setProperty('--fill', Math.round(n.charge * 100) + '%'));
}
