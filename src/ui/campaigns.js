// Title and Options share one import, recovery and reload flow.
import { decodeCampaign, readSlot, protectSlot, writeSlot, saveProblem } from '../save/archive.js';
import { CLASS_DEFS } from '../player/origins.js';
import { NET, NET_PARAMS } from '../core/session.js';

export function heroLabel(d) {
  const a = d.avatar;
  return 'Lv ' + a.level + ' ' + (a.classId === 'lightwarden' ? 'Hemomancer' : CLASS_DEFS[a.classId]?.name || 'Wanderer');
}
export function loadCampaign() {
  if (!readSlot() || NET.role === 'guest') return false;
  const q = new URLSearchParams(location.search);
  q.set('resume', '1');
  q.delete('seed');
  protectSlot('Loading campaign…');
  location.search = q.toString();
  return true;
}
function replace(d, status, recover) {
  if (!d) throw Error('Invalid or incomplete campaign. Your local save is unchanged.');
  const current = readSlot();
  if (
    current &&
    !confirm(
      (recover ? 'Recover ' : 'Import ') +
        heroLabel(d) +
        '? The current local save (' +
        heroLabel(current) +
        ') will become your one backup. Unsaved changes will be lost.',
    )
  ) {
    status.textContent = 'Cancelled. Local save unchanged.';
    return;
  }
  if (!writeSlot(JSON.stringify(d), true)) throw Error(saveProblem);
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
export function titleSaves() {
  if (NET_PARAMS.has('mp') || NET_PARAMS.has('resume')) return;
  const box = document.createElement('div'),
    status = document.getElementById('sub');
  box.className = 'titleSaves';
  box.innerHTML =
    '<button type="button" id="openSave">Import save</button><input type="file" id="titleFile" hidden accept=".json,application/json">';
  const input = box.querySelector('input');
  box.querySelector('button').onclick = () => input.click();
  input.onchange = () => importFile(input, status);
  const backup = readSlot(true);
  if (backup) {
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
  document.getElementById('lobby').append(box);
}
