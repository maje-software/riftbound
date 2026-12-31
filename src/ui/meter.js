// Party damage including pets and periodic effects, measured between first and last successful hits.
import { localSlot, slots, state } from '../core/state.js';
import { prettyKey } from './bindings.js';
let lastKey = '',
  details = false;
const labels = {
  pet: 'Companions',
  dot: 'Poison & bleed',
  ult: 'Ultimate',
  counter: 'Riposte',
  'Powder keg': 'Powder kegs',
  other: 'Other',
};
function toggle(event) {
  event.stopPropagation();
  details = !details;
  lastKey = '';
}
export function refreshMeter(settings) {
  const box = document.getElementById('damageMeter');
  const roster = slots.filter((s) => s.avatar.combatTotal > 0);
  box.toggleAttribute('hidden', !settings.meter || !state.started);
  if (box.hidden) return;
  if (!box.onclick) {
    box.title = 'Click for your damage by ability';
    box.setAttribute('role', 'button');
    box.tabIndex = 0;
    box.onclick = toggle;
    box.onpointerdown = (e) => e.stopPropagation();
    box.onkeydown = (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        toggle(e);
      }
    };
  }
  const expanded = String(details && roster.length > 0);
  if (box.getAttribute('aria-expanded') !== expanded) box.setAttribute('aria-expanded', expanded);
  if (!roster.length) {
    if (lastKey !== 'idle') {
      lastKey = 'idle';
      box.innerHTML = '<header>Damage · 0 DPS</header>';
    }
    return;
  }
  roster.sort((a, b) => b.avatar.combatTotal - a.avatar.combatTotal);
  const start = Math.max(...roster.map((s) => s.avatar.combatStart)),
    team = roster.filter((s) => s.avatar.combatStart === start);
  const end = Math.max(...team.map((s) => s.avatar.combatLast)),
    seconds = Math.max(1, end - start),
    finished = state.time - end > 7;
  // A guest hears its own list less often than the totals, so the list counts by itself.
  const listed = details ? Object.values(localSlot.breakdown || {}).reduce((sum, dmg) => sum + dmg, 0) : 0;
  const key = [prettyKey('y'), finished, seconds, listed, ...team.flatMap((s) => [s.name, s.avatar.combatTotal])].join('|');
  if (key === lastKey) return;
  lastKey = key;
  const title = document.createElement('header');
  title.textContent =
    (details ? '▾ ' : '▸ ') + (finished ? 'Last fight' : 'Damage') + '  ·  ' + seconds.toFixed(1) + 's  ·  ' + prettyKey('y');
  box.replaceChildren(title);
  for (const s of team) {
    const row = document.createElement('div'),
      name = document.createElement('span'),
      amount = document.createElement('b');
    name.textContent = s.name || s.avatar.classId;
    const total = s.avatar.combatTotal;
    amount.textContent = Math.round(total) + '  ·  ' + (total / seconds).toFixed(1) + ' DPS';
    row.style.setProperty('--share', (100 * total) / team[0].avatar.combatTotal + '%');
    row.classList.toggle('mine', s === localSlot);
    row.append(name, amount);
    box.append(row);
  }
  if (!details || !team.includes(localSlot)) return;
  const entries = Object.entries(localSlot.breakdown || {}).sort((a, b) => b[1] - a[1]);
  for (const [id, dmg] of entries) {
    const row = document.createElement('div'),
      name = document.createElement('span'),
      amount = document.createElement('b');
    row.className = 'skillDamage';
    const share = Math.round((dmg * 100) / localSlot.avatar.combatTotal);
    row.style.setProperty('--share', share + '%');
    name.textContent = labels[id] || localSlot.skills[id]?.name || 'Other';
    amount.textContent = Math.round(dmg) + ' · ' + share + '%';
    row.title = name.textContent + ' · ' + (dmg / seconds).toFixed(1) + ' DPS';
    row.append(name, amount);
    box.append(row);
  }
}
