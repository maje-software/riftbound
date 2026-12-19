// Party damage including pets and periodic effects, measured between first and last successful hits.
import { localSlot, slots, state } from '../core/state.js';
import { prettyKey } from './bindings.js';
let lastKey = '';
export function refreshMeter(settings) {
  const box = document.getElementById('damageMeter');
  const roster = slots.filter((s) => s.avatar.combatTotal > 0);
  box.hidden = !settings.meter || !state.started;
  if (box.hidden) return;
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
  const key = [prettyKey('y'), finished, seconds, ...team.flatMap((s) => [s.name, s.avatar.combatTotal])].join('|');
  if (key === lastKey) return;
  lastKey = key;
  const title = document.createElement('header');
  title.textContent = (finished ? 'Last fight' : 'Damage') + '  ·  ' + seconds.toFixed(1) + 's  ·  ' + prettyKey('y');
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
}
