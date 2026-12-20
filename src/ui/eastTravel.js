// Eight camp stops for the isolated eastern field test. No campaign waypoints or gold are spent.
import { clearInput, queueAction } from '../core/actions.js';
import { state, player } from '../core/state.js';
import { pocketAt } from '../core/constants.js';
import { pin } from '../render/minimap.js';
import { easternPlaces, northRoad } from '../world/eastRoad.js';
import { smallImage } from '../render/easternCourt.js';
import { moveToEast } from './eastStart.js';
import { activePanel, waitingForMenu } from './panels.js';
import { frontTab } from './frontierPanel.js';
import { showToast } from './hud.js';
import './eastTravel.css';

export function mountEastTravel() {
  if (!globalThis.__eastTest || !state.started) return;
  pin.at = { ...northRoad };
  const button = document.createElement('button'),
    panel = document.createElement('dialog');
  button.id = 'eastRoutes';
  button.type = 'button';
  button.setAttribute('aria-haspopup', 'dialog');
  button.innerHTML =
    '<svg width="23" height="23" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="8" stroke="#ba995d"/><path d="M12 0L14 10L24 12L14 14L12 24L10 14L0 12L10 10Z" fill="#e8c57c"/><path d="M12 5L14 12L12 19L10 12Z" fill="#78ddcd"/></svg>Eastern routes <kbd>F2</kbd>';
  document.querySelector('#top').append(button);
  panel.id = 'eastTable';
  panel.setAttribute('aria-labelledby', 'eastTitle');
  panel.innerHTML =
    '<header><div><small>Field guide</small><h2 id="eastTitle">The Eastern Marches</h2></div><button type="button" data-close>Close · Esc</button></header><div id="eastList"></div><footer>Travel restores health and clears summons. Progress lasts until you close or reload the game.</footer>';
  const list = panel.querySelector('#eastList');
  for (const [idx, [name, subtitle, , , art]] of easternPlaces.entries()) {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.east = idx;
    b.innerHTML = '<img alt=""><span><b>' + name + '</b><small>' + subtitle + '</small></span>';
    b.firstElementChild.src = smallImage(art);
    list.append(b);
  }
  document.body.append(panel);
  function close() {
    if (!panel.open) return;
    panel.close();
    button.blur();
    clearInput();
    queueAction({ type: 'menuPause', open: false });
  }
  function toggle() {
    if (panel.open) return close();
    if (
      frontTab ||
      activePanel ||
      state.shopOpen ||
      state.dead ||
      state.won ||
      !state.started ||
      waitingForMenu() ||
      document.querySelector('#overlay').style.display !== 'none'
    )
      return;
    if (pocketAt(player.x, player.y)) {
      showToast('Leave the instance to travel');
      return;
    }
    clearInput();
    queueAction({ type: 'menuPause', open: true });
    panel.showModal();
  }
  button.onclick = toggle;
  for (const el of [button, panel])
    for (const ev of ['pointerdown', 'mousedown', 'pointerup', 'click', 'wheel'])
      el.addEventListener(ev, (e) => e.stopPropagation());
  panel.oncancel = (e) => {
    e.preventDefault();
    close();
  };
  panel.onclick = (e) => {
    if (e.target === panel || e.target.closest('[data-close]')) return close();
    const b = e.target.closest('[data-east]');
    if (!b) return;
    const [, , x, y] = easternPlaces[+b.dataset.east];
    close();
    if (!moveToEast(x, y)) showToast('Travel is unavailable during encounters');
    else if (pin.at?.x === northRoad.x && pin.at?.y === northRoad.y) pin.at = null;
  };
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'F2' && !e.altKey && !e.ctrlKey && !e.metaKey && e.target.tagName !== 'INPUT') {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (!e.repeat) toggle();
        return;
      }
      if (!panel.open) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        close();
      }
      e.stopImmediatePropagation();
    },
    true,
  );
}
