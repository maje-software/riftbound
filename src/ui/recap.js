// Private death recap. The most recent fall stays readable through the pause menu after a revive.
import { localSlot, state } from '../core/state.js';
import { DOWNED_DURATION } from '../core/constants.js';

let shown,
  closed,
  until = 0,
  panel;
function line(parent, tag, content) {
  const el = document.createElement(tag);
  el.textContent = content;
  parent.append(el);
  return el;
}
function present(r) {
  if (!panel) {
    panel = document.createElement('aside');
    panel.id = 'deathRecap';
    panel.setAttribute('aria-label', 'Death recap');
    panel.onpointerdown = (e) => e.stopPropagation();
    document.body.append(panel);
  }
  shown = r.at;
  closed = false;
  panel.replaceChildren();
  const exit = line(panel, 'button', '×');
  exit.setAttribute('aria-label', 'Dismiss death recap');
  exit.onclick = () => {
    closed = true;
    panel.hidden = true;
  };
  line(panel, 'small', 'LAST STAND  /  DEATH RECAP');
  line(panel, 'h3', r.hits.at(-1)?.name || 'Fallen in battle');
  for (const h of r.hits) {
    const row = line(panel, 'div', '');
    line(row, 'time', (h.at - r.at).toFixed(1) + 's');
    line(row, 'span', h.name);
    line(row, 'strong', '−' + Math.ceil(h.loss) + ' HP');
    line(row, 'b', Math.round(h.blocked) + ' saved');
  }
  if (r.cast) line(panel, 'p', 'Blocked cast · ' + r.cast);
  line(panel, 'footer', '');
}
export function renderRecap() {
  const r = localSlot.recap;
  if (!r) {
    if (panel) panel.hidden = true;
    return;
  }
  if (r.at !== shown) {
    present(r);
    until = r.at + 12;
  }
  if (state.dead) until = state.time + 9;
  panel.hidden = closed || state.time > until || (!state.started && !state.dead);
  if (panel.hidden) return;
  const status = state.downed ? 'Revive · ' + Math.max(0, Math.ceil(DOWNED_DURATION - state.downedAge)) + 's' : 'Return point';
  const text = status + '  /  ' + r.home;
  if (panel.lastChild.textContent !== text) panel.lastChild.textContent = text;
}
export function addRecapButton() {
  if (!localSlot.recap) return;
  const button = line(document.getElementById('card'), 'button', 'LAST DEATH RECAP');
  button.onclick = () => {
    document.getElementById('resume').click();
    closed = false;
    until = state.time + 15;
    renderRecap();
  };
}
