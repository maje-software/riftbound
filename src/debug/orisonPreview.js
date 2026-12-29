// Development-only solo transport for the God Machine. All jumps run through the normal action queue.
import { previewOrison, NET } from '../core/session.js';
import { state } from '../core/state.js';
import { queueAction } from '../core/actions.js';
import { helix, addressEnd, annihilationLead } from '../world/helix.js';
import { audio, initAudio, audioMuted } from '../audio/audio.js';
import { frontSettings } from '../save/settings.js';
import { orisonTime } from '../audio/orisonScore.js';
import { frames, rate } from '../audio/orisonLibrary.js';

export function setupOrisonPreview() {
  if (!previewOrison || NET.role !== 'solo') return;
  const panel = document.createElement('details');
  panel.id = 'orisonPreview';
  panel.open = true;
  panel.style.cssText =
    'position:fixed;right:12px;top:142px;width:178px;max-height:calc(100vh - 180px);overflow:auto;padding:12px;background:#080c20e8;color:#ffd38c;border:1px solid #c18c57;border-radius:7px;font:600 12px system-ui;z-index:90;pointer-events:auto';
  panel.innerHTML =
    '<summary style="cursor:pointer">ORISON · STUDIO</summary><output style="display:block;margin:9px 0;color:#98e9fc"></output>';
  const output = panel.querySelector('output');
  for (const [label, at, final = false] of [
    ['Awakening', 0],
    ['Three knocks', 46],
    ['Final warning', 52],
    ['First drop', addressEnd - 3],
    ['Main combat', addressEnd + 32],
    ['Main loop seam', addressEnd + frames.calculation / rate - 4],
    ['Annihilation', 0, true],
    ['Second drop', annihilationLead - 1.65, true],
    ['Final loop seam', annihilationLead + frames.annihilation / rate - 4, true],
  ]) {
    const b = document.createElement('button');
    b.style.cssText =
      'display:block;width:100%;margin:3px 0;padding:5px;background:#1a263d;border:1px solid #485579;border-radius:3px;color:#f1edf3;cursor:pointer;font:600 12px system-ui';
    b.textContent = label;
    b.addEventListener('click', () => {
      initAudio();
      queueAction({ type: 'debugHelix', id: 'audition', at, final });
      b.blur();
      panel.open = false;
    });
    panel.append(b);
  }
  for (const type of ['pointerdown', 'pointerup', 'click']) panel.addEventListener(type, (e) => e.stopPropagation());
  document.body.append(panel);
  const buttons = panel.querySelectorAll('button');
  let lastMode;
  function status() {
    panel.hidden = !state.started || state.dead || state.talentsPaused;
    if (!panel.hidden && lastMode !== helix.mode) {
      if (!lastMode || helix.mode === 'cleared' || helix.mode === 'idle') queueAction({ type: 'debugHelix', id: 'throne' });
      lastMode = helix.mode;
    }
    const loading = !!audio && !audioMuted && frontSettings.music && frontSettings.master && !audio.orisonLibrary?.ready();
    for (const button of buttons)
      if (button.disabled !== !!loading) {
        button.disabled = !!loading;
        button.style.opacity = loading ? '0.45' : '1';
      }
    const name = helix.phase === 3 ? 'Annihilation' : 'Calculation';
    const t = orisonTime(helix, state.time);
    const text =
      audioMuted || !frontSettings.master || !frontSettings.music
        ? 'Enable sound & music'
        : !audio?.orisonLibrary?.ready()
          ? 'Loading score…'
          : helix.mode === 'ready'
            ? 'Ready · choose a cue'
            : name + ' · ' + t.toFixed(2) + ' s';
    if (output.value !== text) output.value = text;
    setTimeout(status, 100);
  }
  status();
}
