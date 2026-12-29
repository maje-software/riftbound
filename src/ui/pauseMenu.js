// The pause menu: the title card with other buttons. In a game for one the world stops behind it, in co-op it goes on.
import { addRecapButton } from './recap.js';
import { openPausedOptions } from './frontierPanel.js';
import { initAudio, playSfx } from '../audio/audio.js';
import { safe } from './html.js';
import { classOf } from '../player/origins.js';
import { NET } from '../core/session.js';
import { localSlot, player, lootState, slots, state } from '../core/state.js';
import { saveProblem } from '../save/archive.js';
import { saveCampaign } from '../save/campaign.js';

// The title and the pause menu share one card. While it is closed the page is marked as "playing" (for tapestry.css).
export function showCard(on) {
  const overlay = document.getElementById('overlay');
  overlay.style.display = on ? 'grid' : 'none';
  if (on) overlay.removeAttribute('aria-hidden');
  else overlay.setAttribute('aria-hidden', 'true');
  document.body.classList.toggle('playing', !on);
}
export function openPauseMenu() {
  if (!state.started) return;
  if (NET.role === 'solo' && slots.length === 1) {
    state.menuPaused = true; // The simulation clock must also stop while the card is up.
    state.started = false;
  }
  const overlay = document.getElementById('overlay'),
    runs = state.started;
  overlay.classList.add('paused');
  showCard(true);
  playSfx('clasp');
  document.getElementById('card').innerHTML =
    `<div class="eyebrow">${runs ? 'IN GAME' : 'PAUSED'}</div><h1>RIFT<span>BOUND</span></h1><div class="saveHero"><b>${safe(localSlot.name)}</b><small>Level ${player.level} ${classOf().name} &nbsp; · &nbsp; ${lootState.coins} gold</small></div>` +
    `<p>${runs ? 'Your party is still in the world.' : 'Autosave every 15 seconds · Export in Options'}</p>` +
    '<button id="resume">RESUME ADVENTURE</button><button id="pauseOptions">OPTIONS</button>' +
    (NET.role !== 'guest' ? '<button id="quickSave">SAVE CAMPAIGN</button>' : '') +
    (NET.role !== 'solo'
      ? '<div style="margin-top:12px"><button id="leaveGame" class="secondary" type="button">LEAVE GAME</button></div>'
      : '<button id="switchHero" type="button" class="secondary">SAVE &amp; SWITCH CHARACTER</button><p id="switchStatus" role="status"></p>');
  const on = (id, run) => document.getElementById(id)?.addEventListener('click', run);
  on('resume', () => {
    state.menuPaused = false;
    state.started = true;
    overlay.classList.remove('paused');
    showCard(false);
    initAudio();
    playSfx('folio');
  });
  on('pauseOptions', openPausedOptions);
  on('quickSave', ({ currentTarget: save }) => {
    save.textContent = saveCampaign() ? 'Campaign saved' : 'Could not save';
    save.blur();
  });
  on('switchHero', () => {
    if (saveCampaign()) location.href = location.pathname;
    else document.getElementById('switchStatus').textContent = saveProblem || 'Could not save. Export a copy in Options.';
  });
  on('leaveGame', () => (location.href = location.pathname));
  addRecapButton();
}
