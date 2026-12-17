// Atlas, journal, forge and settings panel (G Q F O), key bindings.
import { audio } from '../audio/audio.js';
import { clearInput, queueAction } from '../core/actions.js';
import {
  ABYSS_BORDER,
  OVERWORLD_WIDTH,
  glassBorder,
  shadowBorder,
  southBorder,
  sporeBorder,
  whiteBorder,
  world,
} from '../core/constants.js';
import { NET, manualMode } from '../core/session.js';
import { bag, gear, lootState, player, slots, state } from '../core/state.js';
import { blood } from '../encounters/blood.js';
import { dungeonEntrance, dungeonInside } from '../encounters/dungeon.js';
import { fights } from '../encounters/fights.js';
import { frontierEncounter, frontierSites } from '../encounters/frontier.js';
import { forgeCosts } from '../items/forge.js';
import { canPay } from '../items/loot.js';
import { costText } from '../items/shop.js';
import { frontQuests, progress } from '../player/progress.js';
import { renderQuality, resize, setRenderQuality } from '../render/canvas.js';
import { setShakeValue } from '../render/effects.js';
import { groundTextures, terrainCanvas } from '../render/ground.js';
import { campaignData, saveCampaign } from '../save/campaign.js';
import { activePanel, togglePanel } from './panels.js';
import { CITY } from '../world/city.js';
import { discovered, discoveries, discoveryNear } from '../world/discoveries.js';
import { groundY } from '../world/layers.js';
import { atForge, safeTravel, waypoints } from '../world/waypoints.js';

export function frontierHint() {
  const o = discoveryNear();
  if (o) return 'E · ' + (discovered().includes(o.id) ? 'READ ' : 'DISCOVER ') + o.name;
  const r = frontierEncounter.starfall;
  if (r?.fragments.some((f) => !f.got && Math.hypot(f.x - player.x, f.y - player.y) < 65)) return 'E · CLAIM STARFALL FRAGMENT';
  const w = waypoints.find((w) => Math.hypot(w.x - player.x, w.y - player.y) < 58);
  if (w) return progress().waypoints.includes(w.id) ? 'G · ATLAS / F · FORGE' : 'E · ATTUNE ' + w.name;
  const site = frontierSites.find((s) => Math.hypot(s.x - player.x, s.y - player.y) < 85);
  if (site && !frontierEncounter.active) return 'E · BEGIN ' + site.title.toUpperCase();
  return '';
}
// ---- Frontier client UI (host validates every mutation) ----
export let importedCampaignPending = false;
export let frontTab = null,
  frontSaveAt = 0,
  frontFrameTime = 0,
  frontFrames = 0;
const defaultBindings = { w: 'w', a: 'a', s: 's', d: 'd', 1: '1', 2: '2', 3: '3', 4: '4', 5: '5' };
export const frontSettings = {
  quality: 'auto',
  music: 0.38,
  fx: 0.56,
  shake: true,
  flashes: true,
  fps: false,
  bindings: { ...defaultBindings },
};
export function logicalKey(raw) {
  const k = raw.toLowerCase(),
    b = frontSettings.bindings;
  for (const [action, key] of Object.entries(b)) if (key === k) return action;
  return Object.hasOwn(defaultBindings, k) ? 'unbound' : k;
}
function persistFrontSettings() {
  try {
    localStorage.setItem('riftbound-mp-settings', JSON.stringify(frontSettings));
  } catch (_) {}
}
const frontPanel = document.createElement('div');
export function openFrontPanel(tab) {
  if (
    !state.started ||
    state.dead ||
    state.shopOpen ||
    activePanel ||
    blood.state === 'summoning' ||
    (!frontTab && state.talentsPaused)
  )
    return;
  if (!frontTab) {
    clearInput();
    queueAction({ type: 'menuPause', open: true });
  }
  frontTab = tab;
  frontPanel.style.display = 'grid';
  renderFrontPanel();
}
export function closeFrontPanel(send = true) {
  if (!frontTab) return;
  frontTab = null;
  frontPanel.style.display = 'none';
  if (send) queueAction({ type: 'menuPause', open: false });
  clearInput();
}
let atlasTexture = null;
function frontMap() {
  const sx = (x) => (x / OVERWORLD_WIDTH) * 740,
    sy = (y) => (groundY(y) / world.h) * 340;
  if (!atlasTexture) {
    const c = terrainCanvas(740, 340);
    c.getContext('2d').drawImage(groundTextures[0], 0, 0, 740, 340);
    atlasTexture = c.toDataURL();
  }
  const box = (x, y, w, h, c, t) =>
    `<rect x="${sx(x)}" y="${sy(y)}" width="${sx(w)}" height="${sy(h)}" fill="${c}" opacity=".10"/><text x="${sx(x + w / 2)}" y="${sy(y + h / 2)}" fill="#f2eaf6" font-size="10" text-anchor="middle">${t}</text>`;
  return `<svg viewBox="0 0 740 340"><image href="${atlasTexture}" width="740" height="340"/>${box(0, 0, shadowBorder, ABYSS_BORDER, '#61293c', 'Crimson-Frost')}${box(0, ABYSS_BORDER, 1700, southBorder - ABYSS_BORDER, '#687346', 'Plains')}${box(1700, ABYSS_BORDER, shadowBorder - 1700, southBorder - ABYSS_BORDER, '#244b56', 'Drowned Hollow')}${box(shadowBorder, 0, whiteBorder - shadowBorder, world.h, '#473065', 'Shadow Wastes')}${box(whiteBorder, 0, sporeBorder - whiteBorder, world.h, '#777783', 'Pale Exile')}${box(sporeBorder, 0, glassBorder - sporeBorder, world.h, '#17695c', 'Mycelium')}${box(glassBorder, 0, OVERWORLD_WIDTH - glassBorder, world.h, '#865b48', 'Meridian')}${box(0, southBorder, shadowBorder, world.h - southBorder, '#7a342b', 'Cinder Sea')}${waypoints.map((w) => `<circle cx="${sx(w.x)}" cy="${sy(w.y)}" r="5" fill="${progress().waypoints.includes(w.id) ? '#91ffdc' : '#999'}" stroke="#14121a"/>`).join('')}${frontierSites.map((s) => `<circle cx="${sx(s.x)}" cy="${sy(s.y)}" r="6" stroke="${s.color}" fill="none"/>`).join('')}${discoveries.map((o) => `<circle cx="${sx(o.x)}" cy="${sy(o.y)}" r="3" fill="${discovered().includes(o.id) ? '#e5dca0' : '#b6b1ce'}" opacity="${discovered().includes(o.id) ? 1 : 0.55}"/>`).join('')}<text x="${sx(CITY.x)}" y="${sy(CITY.y) + 22}" fill="#f5d492" font-size="9" font-weight="bold" text-anchor="middle">${CITY.name}</text>${fights()
    .flatMap((f) => f.marks?.() || [])
    .map(([x, y, c, r]) => `<circle cx="${sx(x)}" cy="${sy(y)}" r="${r}" fill="${c}" stroke="#14121a" stroke-width=".6"/>`)
    .join('')}${fights()
    .flatMap((f) => f.names?.() || [])
    .map(
      ([x, y, t, c]) =>
        `<text x="${sx(x)}" y="${sy(y) - 8}" fill="${c}" font-size="9" font-weight="bold" text-anchor="middle">${t}</text>`,
    )
    .join(
      '',
    )}<circle cx="${sx(dungeonEntrance.x)}" cy="${sy(dungeonEntrance.y)}" r="7" fill="none" stroke="#8df5ac" stroke-width="2"/>${slots
    .filter((s) => !dungeonInside(s.avatar.x, s.avatar.y))
    .map((s) => `<circle cx="${sx(s.avatar.x)}" cy="${sy(s.avatar.y)}" r="4" fill="${s.color}" stroke="white"/>`)
    .join('')}</svg>`;
}
function safeText(v) {
  return String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}
export function renderFrontPanel() {
  if (!frontTab) return;
  const el = document.getElementById('frontContent'),
    p = progress();
  document.getElementById('frontTitle').textContent = {
    map: 'World Atlas',
    quests: 'Expedition Journal',
    forge: 'The Ashen Forge',
    settings: 'Settings',
  }[frontTab];
  const btn = (op, id, label, disabled = false) =>
    `<button data-op="${op}" data-id="${safeText(id)}" ${disabled ? 'disabled' : ''}>${safeText(label)}</button>`;
  if (frontTab === 'map')
    el.innerHTML =
      frontMap() +
      `<p>Atlas: large dots are waypoints; small pale dots are undiscovered relics, gold dots are recorded relics. Attune with E; travel requires safety. Online menus never pause other players.</p><div class="frontGrid">${waypoints.map((w) => btn('travel', w.id, w.name + (p.waypoints.includes(w.id) ? '' : ' · LOCKED'), !p.waypoints.includes(w.id) || !safeTravel())).join('')}</div>`;
  if (frontTab === 'quests')
    el.innerHTML =
      `<p>Ancient discoveries: ${discovered().length}/${discoveries.length} · Attune waypoints and survey each region for rewards.</p>` +
      fights()
        .map((f) => f.journal?.())
        .filter(Boolean)
        .map((j) => `<article><div><b>${safeText(j.title)}</b><p>${safeText(j.text)}</p></div></article>`)
        .join('') +
      frontQuests
        .map(
          (q) =>
            `<article><div><b>${q.name}</b><p>${q.desc} · ${Math.min(q.goal, q.value())}/${q.goal} · ${q.xp} XP / ${q.coins} coins</p></div>${btn('claim', q.id, p.claimed.includes(q.id) ? 'CLAIMED' : 'CLAIM', p.claimed.includes(q.id) || q.value() < q.goal)}</article>`,
        )
        .join('') +
      `<h3>Field notes</h3>${
        discoveries
          .filter((o) => discovered().includes(o.id))
          .map(
            (o) => `<article><div><b style="color:${o.color}">${safeText(o.name)}</b><p>${safeText(o.lore)}</p></div></article>`,
          )
          .join('') || '<p>Discover ancient relics with E to record their stories here.</p>'
      }`;
  if (frontTab === 'forge')
    el.innerHTML = `<p>${atForge() ? 'Forge available' : 'Stand near an attuned waypoint outside combat.'} · ${lootState.coins} coins</p>${forgeCosts.map((c, i) => `<article><div><b>${['Rare', 'Epic', 'Legendary'][i]} random equipment</b><p>${costText(c)}</p></div>${btn('craft', i, 'CRAFT', !atForge() || !canPay(c))}</article>`).join('')}<h3>Enchant equipped gear</h3>${Object.entries(
      gear,
    )
      .filter(([k, it]) => it)
      .map(
        ([k, it]) =>
          `<article><div>${safeText(it.name)} · +${it.enchant || 0}/3</div>${btn('enchant', k, 'ENCHANT', !atForge() || (it.enchant || 0) >= 3 || !canPay({ coin: 6 + 3 * (it.enchant || 0), frostCrystal: 2 }))}</article>`,
      )
      .join('')}<h3>Salvage equipment</h3>${bag
      .filter((it) => it.equipSlot)
      .map((it) => `<article><div>${safeText(it.name)}</div>${btn('salvage', it.id, 'SALVAGE', !atForge())}</article>`)
      .join('')}`;
  if (frontTab === 'settings')
    el.innerHTML = `<p>Music <input data-setting="music" type="range" min="0" max="1" step=".02" value="${frontSettings.music}"></p><p>Effects <input data-setting="fx" type="range" min="0" max="1" step=".02" value="${frontSettings.fx}"></p><p>Graphics <select data-setting="quality">${['auto', 'low', 'high'].map((x) => `<option ${x === frontSettings.quality ? 'selected' : ''}>${x}</option>`).join('')}</select></p><label><input type="checkbox" data-setting="shake" ${frontSettings.shake ? 'checked' : ''}> Screen shake</label> <label><input type="checkbox" data-setting="flashes" ${frontSettings.flashes ? 'checked' : ''}> Lightning flashes</label> <label><input type="checkbox" data-setting="fps" ${frontSettings.fps ? 'checked' : ''}> FPS</label><hr><h3>Movement and spell keys</h3><div class="frontGrid">${Object.entries(
      frontSettings.bindings,
    )
      .map(
        ([k, v]) =>
          `<label>${{ w: 'Up', a: 'Left', s: 'Down', d: 'Right' }[k] || 'Spell ' + k} <input data-bind="${k}" maxlength="1" value="${safeText(v)}" style="width:42px;text-align:center"></label>`,
      )
      .join(
        '',
      )}</div><p id="bindStatus"></p><button data-resetbind="1">RESET KEYS</button><hr><p>Host campaign saves are local to this browser. Guests keep progression during the room session; reconnect persistence is not implemented.</p>${NET.role !== 'guest' ? '<button data-save="1">SAVE CAMPAIGN</button> <button data-resume="1">RELOAD SAVED CAMPAIGN</button> <button data-export="1">EXPORT SAVE</button> <label>IMPORT SAVE <input type="file" accept=".json,application/json" data-import="1"></label>' : ''}<p id="saveStatus"></p>`;
}
export function frontierFrame(elapsed) {
  if (state.started && NET.role !== 'guest' && !manualMode) {
    frontSaveAt += Math.min(elapsed, 250);
    if (frontSaveAt >= 15000) {
      frontSaveAt = 0;
      saveCampaign();
    }
  }
  if (audio) {
    audio.music.gain.value = frontSettings.music;
    audio.fx.gain.value = frontSettings.fx;
  }
  if (!frontSettings.shake) setShakeValue(0);
  frontFrameTime += elapsed;
  frontFrames++;
  if (frontFrameTime >= 900) {
    document.getElementById('frontFps').textContent = frontSettings.fps
      ? Math.round((frontFrames * 1000) / frontFrameTime) + ' FPS · ' + Math.round(renderQuality * 100) + '% render'
      : '';
    frontFrameTime = 0;
    frontFrames = 0;
  }
}

// Runs once at startup, called by main.js.
export function setupFrontierPanel() {
  try {
    Object.assign(frontSettings, JSON.parse(localStorage.getItem('riftbound-mp-settings') || '{}'));
  } catch (_) {}
  frontSettings.bindings = { ...defaultBindings, ...frontSettings.bindings };
  if (frontSettings.quality === 'low') {
    setRenderQuality(0.58);
    resize();
  }
  frontPanel.id = 'frontPanel';
  frontPanel.innerHTML =
    '<section class="panel"><header><div><div class="kicker">SHATTERED FRONTIERS</div><h2 id="frontTitle"></h2></div><button data-close="1">CLOSE · ESC</button></header><nav><button data-tab="map">Atlas · G</button><button data-tab="quests">Journal · Q</button><button data-tab="forge">Forge · F</button><button data-tab="settings">Settings · O</button></nav><div id="frontContent"></div></section>';
  document.body.append(frontPanel);
  frontPanel.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.close) {
      closeFrontPanel();
      return;
    }
    if (b.dataset.tab) {
      openFrontPanel(b.dataset.tab);
      return;
    }
    if (b.dataset.op) {
      queueAction({ type: 'frontAction', op: b.dataset.op, id: b.dataset.id, tier: Number(b.dataset.id) });
      return;
    }
    if (b.dataset.resetbind) {
      frontSettings.bindings = { ...defaultBindings };
      persistFrontSettings();
      clearInput();
      renderFrontPanel();
      return;
    }
    if (b.dataset.save) {
      const ok = saveCampaign();
      document.getElementById('saveStatus').textContent = ok ? 'Saved locally' : 'Storage unavailable';
    }
    if (b.dataset.export) {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(campaignData(), null, 2)], { type: 'application/json' }));
      a.download = 'riftbound-campaign.json';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    }
    if (b.dataset.resume) {
      const q = new URLSearchParams(location.search);
      q.set('resume', '1');
      q.delete('seed');
      location.search = q.toString();
    }
  });
  frontPanel.addEventListener('input', (e) => {
    const k = e.target.dataset.setting;
    if (!k) return;
    frontSettings[k] =
      e.target.type === 'checkbox' ? e.target.checked : e.target.type === 'range' ? Number(e.target.value) : e.target.value;
    if (k === 'quality') {
      setRenderQuality(frontSettings.quality === 'low' ? 0.58 : 1);
      resize();
    }
    try {
      localStorage.setItem('riftbound-mp-settings', JSON.stringify(frontSettings));
    } catch (_) {}
  });
  frontPanel.addEventListener('change', async (e) => {
    const k = e.target.dataset.bind;
    if (k) {
      const v = e.target.value.trim().toLowerCase(),
        old = frontSettings.bindings[k];
      if (
        !/^[a-z0-9]$/.test(v) ||
        'mtecbgfqojk'.includes(v) ||
        Object.entries(frontSettings.bindings).some(([a, x]) => a !== k && x === v)
      ) {
        e.target.value = old;
        document.getElementById('bindStatus').textContent = 'Choose an unused letter or digit (not a reserved menu key).';
        return;
      }
      frontSettings.bindings[k] = v;
      clearInput();
      persistFrontSettings();
      document.getElementById('bindStatus').textContent = 'Key saved';
      return;
    }
    if (e.target.dataset.import && NET.role !== 'guest') {
      const el = document.getElementById('saveStatus');
      try {
        const file = e.target.files[0];
        if (!file || file.size > 2000000) throw Error('Invalid file size');
        const d = JSON.parse(await file.text());
        if (
          d.version !== 1 ||
          !Number.isInteger(d.seed) ||
          !d.avatar ||
          !Number.isFinite(d.avatar.level) ||
          !Number.isFinite(d.avatar.max) ||
          !Array.isArray(d.bag) ||
          d.bag.length > 10000 ||
          !Array.isArray(d.skills) ||
          d.skills.length !== 5 ||
          !d.gear ||
          !d.progress ||
          !Array.isArray(d.progress.waypoints) ||
          !Array.isArray(d.progress.bosses)
        )
          throw Error('Invalid campaign');
        localStorage.setItem('riftbound-mp-campaign-v1', JSON.stringify(d));
        importedCampaignPending = true;
        el.textContent = 'Imported. Choose Reload Saved Campaign to resume it.';
      } catch (err) {
        el.textContent = 'Import failed: ' + err.message;
      }
    }
  });
  addEventListener(
    'keydown',
    (e) => {
      const k = e.key.toLowerCase(),
        tab = { g: 'map', q: 'quests', f: 'forge', o: 'settings' }[k];
      if (frontTab) {
        if (e.target.tagName === 'INPUT' && k !== 'escape') return;
        if (k === 'escape' || tab) {
          e.preventDefault();
          e.stopImmediatePropagation();
          if (!e.repeat) {
            if (k === 'escape' || tab === frontTab) closeFrontPanel();
            else openFrontPanel(tab);
          }
        } else if (!['INPUT', 'SELECT', 'BUTTON'].includes(e.target.tagName)) {
          e.stopImmediatePropagation();
        }
        return;
      }
      if (activePanel && ['escape', 'b', 'c'].includes(k)) {
        e.preventDefault();
        e.stopImmediatePropagation();
        togglePanel(activePanel);
        return;
      }
      if (tab && !e.repeat && state.started && !state.dead && !activePanel && !state.talentsPaused) {
        e.preventDefault();
        e.stopImmediatePropagation();
        openFrontPanel(tab);
      }
    },
    true,
  );
}
