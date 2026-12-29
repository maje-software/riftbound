// Title and Options share one import, recovery and reload flow.
import {
  decodeCampaign,
  titleHeroes,
  newSlot,
  observeSlot,
  readSlot,
  protectSlot,
  slotId,
  writeSlot,
  saveProblem,
} from '../save/archive.js';
import { CLASS_DEFS, RACE_DEFS } from '../player/classes.js';
import { NET, NET_PARAMS, terrainLab } from '../core/session.js';
import { worldSeed } from '../core/seed.js';
import { waypoints } from '../world/waypoints.js';
import { player } from '../core/state.js';
import { beginElsewhere, beginning, restoreSavedCampaign, titleSeed } from '../save/campaign.js';
import { applyProfile, welcomeBack } from './lobby.js';

function heroLabel(d) {
  const a = d.avatar;
  return 'Lv ' + a.level + ' ' + (a.classId === 'lightwarden' ? 'Hemomancer' : CLASS_DEFS[a.classId]?.name || 'Wanderer');
}
function resumeQuery() {
  const q = new URLSearchParams(location.search);
  q.set('resume', '1');
  q.set('hero', slotId);
  q.delete('seed');
  return q.toString();
}
// Carry a single Continue click across world generation. A later reload still opens the appearance screen.
const QUICK_PLAY = 'riftbound.continue';
export function quickPlayRequested() {
  try {
    const id = sessionStorage.getItem(QUICK_PLAY);
    sessionStorage.removeItem(QUICK_PLAY);
    return !!id && id === slotId && NET_PARAMS.has('resume') && !NET_PARAMS.has('mp');
  } catch {
    return false;
  }
}
export function loadCampaign(play = false) {
  if (!readSlot() || NET.role === 'guest') return false;
  if (play) {
    try {
      sessionStorage.setItem(QUICK_PLAY, slotId);
    } catch {
      // With session storage blocked, the usual Continue adventure button remains available.
    }
  }
  protectSlot('Loading campaign…');
  location.search = resumeQuery();
  return true;
}
// Continue in place only when the selected character belongs to the world already built behind the title.
function continueCampaign(play) {
  const d = readSlot();
  if (!d) {
    document.getElementById('sub').textContent = 'Character unavailable. Reload the title or recover a backup.';
    return;
  }
  if (d.seed !== worldSeed) return loadCampaign(!!play);
  history.replaceState(null, '', '?' + resumeQuery());
  welcomeBack(d);
  applyProfile();
  if (restoreSavedCampaign(true) && player.originLocked) play?.();
}
// PLAY SOLO beside a save. True: the page is on its way to a world of its own.
export const startsElsewhere = () =>
  NET.role === 'solo' &&
  !player.originLocked &&
  !NET_PARAMS.has('seed') &&
  !terrainLab &&
  !beginning &&
  titleSeed !== null &&
  beginElsewhere();
function replace(d, status, recover) {
  if (!d) throw Error('Invalid or incomplete campaign. Your local save is unchanged.');
  const adding = !recover && !player.originLocked;
  const current = !adding && readSlot();
  if (
    current &&
    !confirm(
      (recover ? 'Recover ' : 'Import ') +
        heroLabel(d) +
        '? The current local save (' +
        heroLabel(current) +
        ') will become this character’s backup. Unsaved changes will be lost.',
    )
  ) {
    status.textContent = 'Cancelled. Local save unchanged.';
    return;
  }
  const before = slotId;
  if (adding) newSlot();
  if (!writeSlot(JSON.stringify({ ...d, savedAt: Date.now() }), !adding)) {
    if (adding) observeSlot(before);
    throw Error(saveProblem);
  }
  status.textContent = 'Loading campaign…';
  loadCampaign();
}
export async function importFile(input, status) {
  const file = input.files?.[0];
  if (!file || NET.role === 'guest') return;
  try {
    if (file.size > 6000000) throw Error('Save exceeds 6 MB. Local save unchanged.');
    const d = decodeCampaign(await file.text());
    if (!input.isConnected) return;
    replace(d, status, false);
  } catch (e) {
    status.textContent = e.message;
  } finally {
    input.value = '';
  }
}
const ports = {
  'cutlass-cay': 'Cutlass Cay',
  'saltwind-dock': 'Saltwind',
  'bellhaven-dock': 'Bellhaven',
  homestead: 'Home camp',
};
export function titleSaves(play) {
  if (NET_PARAMS.has('mp') || NET_PARAMS.has('resume')) return;
  const box = document.createElement('div'),
    status = document.getElementById('sub');
  box.className = 'titleSaves';
  box.innerHTML =
    '<button type="button" id="openSave">Import save</button><input type="file" id="titleFile" hidden accept=".json,application/json">';
  const input = box.querySelector('input');
  box.querySelector('button').onclick = () => input.click();
  input.onchange = () => importFile(input, status);
  if (titleHeroes.length) {
    const row = document.createElement('div');
    row.id = 'savedHeroes';
    row.innerHTML =
      '<label for="heroRoster">Saved heroes <span id="savedPlace"></span></label><select id="heroRoster"></select>' +
      '<button type="button" id="continueGame" class="secondary">Restyle</button>' +
      '<button type="button" id="playSavedHero">Continue</button>';
    const select = row.querySelector('select');
    const labels = titleHeroes.map((hero) =>
      [hero.heroName || 'Wanderer', heroLabel(hero), RACE_DEFS[hero.avatar.raceId]?.name].filter(Boolean).join(' · '),
    );
    for (const [i, hero] of titleHeroes.entries()) {
      const label = labels[i];
      const duplicate = labels.indexOf(label) !== labels.lastIndexOf(label);
      const suffix = duplicate ? ' · ' + (hero.at ? new Date(hero.at).toLocaleString() : 'Original') : '';
      select.add(new Option((hero.recovery ? 'Backup · ' : '') + label + suffix, hero.id));
    }
    select.value = slotId;
    select.onchange = () => {
      observeSlot(select.value);
      recovery();
    };
    row.querySelector('#continueGame').onclick = () => continueCampaign();
    row.querySelector('#playSavedHero').onclick = () => continueCampaign(play);
    document.getElementById('originPicker').before(row);
  }
  function recovery() {
    box.querySelector('#recoverSave')?.remove();
    const resume = document.getElementById('playSavedHero');
    if (resume) {
      const d = readSlot();
      resume.disabled = document.getElementById('continueGame').disabled = !d;
      const key = d?.checkpoint;
      const place = waypoints.find((w) => w.id === key)?.name || (Object.hasOwn(ports, key) && ports[key]);
      document.getElementById('savedPlace').textContent = d ? place || '' : 'Backup only';
      const select = document.getElementById('heroRoster');
      select.title = select.selectedOptions[0]?.textContent || '';
    }
    const backup = readSlot(true);
    if (!backup) return;
    const recover = document.createElement('button');
    recover.id = 'recoverSave';
    recover.textContent = 'Recover · ' + heroLabel(backup);
    recover.onclick = () => {
      try {
        replace(backup, status, true);
      } catch (e) {
        status.textContent = e.message;
      }
    };
    box.append(recover);
  }
  recovery();
  document.getElementById('lobby').append(box);
}
