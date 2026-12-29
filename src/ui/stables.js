// The character's stable. Each small portrait uses the same model as the field, with one active animated preview.
import './stables.css';
import { MOUNTS, stable } from '../player/mounts.js';
import { player } from '../core/state.js';
import { faithGives } from '../player/faith.js';
import { VENDORS } from '../items/vendors.js';
import { goldPrice } from '../items/loot.js';
import { keyHtml } from './bindings.js';
import { trappings } from '../render/mountTurns.js';
import { paintHorse } from '../render/horses.js';
import { onSurface } from '../render/canvas.js';
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const source = (id, m) => {
  const w = VENDORS.stable.wares.find((w) => w.art === id);
  return m.from + (w ? ' · ' + goldPrice(w.cost) + ' gold' : '');
};
function portrait(el, t, moving) {
  const g = el.getContext('2d'),
    id = el.dataset.breed;
  const scale = id === 'eclipse' ? 2.05 : ['glasswing', 'lynx', 'veil'].includes(id) ? 2.37 : 2.53;
  g.clearRect(0, 0, el.width, el.height);
  g.save();
  g.lineCap = g.lineJoin = 'round';
  g.translate(id === 'eclipse' ? 179 : 153, id === 'veil' ? 174 : 154);
  g.scale(scale, scale);
  g.beginPath();
  g.ellipse(0, 19, 33, 5.2, 0, 0, 6.283);
  g.fillStyle = '#01071499';
  g.fill();
  const kind = MOUNTS[id].look;
  const gait = moving ? 0.74 : 0;
  onSurface(g, () => {
    paintHorse(kind, t, gait, false);
    trappings(kind, t, gait, t * 12);
  });
  g.restore();
}
let next = 0;
export function stableFrame() {
  const t = performance.now();
  if (t < next) return;
  next = t + 50;
  const image = document.querySelector('#stableList .chosen canvas');
  if (image && !reducedMotion.matches) portrait(image, t * 0.001, true);
}
export function showStable(el) {
  const s = stable();
  const extra = 4 * (s.shoes || 0) + faithGives('ride');
  const rank = ([id]) => (s.have.includes(id) ? 0 : 1);
  const entries = Object.entries(MOUNTS).sort((a, b) => rank(a) - rank(b));
  const cards = entries
    .map(([id, m]) => {
      const chosen = s.use === id,
        owned = s.have.includes(id);
      const status = owned ? (chosen ? (player.mount === id ? 'Riding' : 'Selected') : 'Select') : 'Locked';
      return `<article class="${chosen ? 'chosen' : ''} ${owned ? 'owned' : ''} ${id === 'eclipse' ? 'legendary' : ''}">
 <canvas aria-hidden="true" width="320" height="244" data-breed="${id}"></canvas>
 <div><strong>${m.name}</strong>
 <span>${id === 'eclipse' ? 'Legendary · ' : ''}+${m.speed + extra}% speed</span>
 <p>${source(id, m)}</p></div>
 <button data-mount="${id}" ${!owned || chosen ? 'disabled' : ''} aria-pressed="${chosen}" aria-label="${status} · ${m.name}">${status}</button>
 </article>`;
    })
    .join('');
  el.innerHTML = `<div class="stableBar"><div><b>${entries.filter((e) => rank(e) === 0).length} / ${entries.length} collected</b>
 <span>${s.shoes || 0} / 5 horseshoes · +${extra}% bonus speed included</span></div>
 <button data-whistle ${!s.use ? 'disabled' : ''}>${player.mount ? 'Dismount' : player.mounting ? 'Cancel whistle' : 'Summon'} · ${keyHtml('z')}</button></div>
 <p>Choose your mount, then summon it on open ground outside combat. Switch mounts in the saddle. A dash dismounts you.</p>
 <div id="stableList">${cards}</div>
 <p>The Eclipse Strider spreads its wings when you hold ${keyHtml(' ')} to fly with your own wings unlocked.</p>`;
  for (const image of el.querySelectorAll('canvas[data-breed]')) portrait(image, 1.42, false);
}
