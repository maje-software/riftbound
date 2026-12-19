// Atlas, journal, forge and settings panel (G Q F O), key bindings.
import { survey } from '../core/scout.js';
import { masterworks, lensCost } from '../items/reach.js';
import { spellbook } from './spellbook.js';
import { weapons, arts } from '../player/armory.js';
import { icon } from './icons.js';
import { clearInput, queueAction } from '../core/actions.js';
import { NET, manualMode } from '../core/session.js';
import { bag, gear, lootState, player, state } from '../core/state.js';
import { blood } from '../encounters/blood.js';
import { fights } from '../encounters/fights.js';
import { frontierEncounter, frontierSites } from '../encounters/frontier.js';
import { forgeCosts } from '../items/forge.js';
import { canPay } from '../items/loot.js';
import { costText } from '../items/shop.js';
import { statLine, frontQuests, milestoneXP, progress } from '../player/progress.js';
import { browseQuest, taskBook, records, showTarget } from './tracker.js';
import { pin } from '../render/minimap.js';
import { personById } from '../quests/people.js';
import { renderQuality, applyResolution } from '../render/canvas.js';
import { setShakeValue } from '../render/effects.js';
import { campaignData, saveCampaign } from '../save/campaign.js';
import { discovered, discoveries, discoveryNear } from '../world/discoveries.js';
import { atForge, waypoints } from '../world/waypoints.js';
import { guideHtml, setGuidePage } from './guide.js';
import { focusAtlas, mountAtlas } from './mapFrame.js';
import { waitingForMenu, activePanel, togglePanel } from './panels.js';

export function frontierHint() {
  const o = discoveryNear();
  if (o) return 'E · ' + (discovered().includes(o.id) ? 'READ ' : 'DISCOVER ') + o.name;
  const r = frontierEncounter.starfall;
  if (r?.fragments.some((f) => !f.got && Math.hypot(f.x - player.x, f.y - player.y) < 65)) return 'E · CLAIM STARFALL FRAGMENT';
  const w = waypoints.find((w) => Math.hypot(w.x - player.x, w.y - player.y) < 58);
  if (w) return progress().waypoints.includes(w.id) ? 'M · ATLAS / F · FORGE' : 'E · ATTUNE ' + w.name;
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
import { bindingList, initBindings, defaults as defaultBindings, actionKey, prettyKey } from './bindings.js';
import { classOf } from '../player/origins.js';
export const frontSettings = {
  quality: 'auto',
  cameraZoom: 1.18,
  cycle: true,
  master: 1, // the sound channels (audio/audio.js)
  music: 0.38,
  fx: 0.56,
  voices: 0.8,
  ambience: 0.56,
  mapSize: 250,
  mapZoom: 1,
  shake: true,
  scenery: true,
  flashes: true,
  fps: false,
  meter: true,
  bindings: { ...defaultBindings },
};
export function persistFrontSettings() {
  try {
    localStorage.setItem('riftbound-firstlight-settings', JSON.stringify(frontSettings));
  } catch (_) {}
}
const frontPanel = document.createElement('div');
let pausedOptions = false;
export function openPausedOptions() {
  pausedOptions = true;
  frontPanel.classList.add('pausedPanel');
  frontTab = 'settings';
  frontPanel.style.display = 'grid';
  renderFrontPanel();
}
function optionsHtml() {
  const slider = (name, key, min, max, step) =>
    '<label>' +
    name +
    '<input data-setting="' +
    key +
    '" type="range" min="' +
    min +
    '" max="' +
    max +
    '" step="' +
    step +
    '" value="' +
    frontSettings[key] +
    '"><output>' +
    formatValue(key, frontSettings[key]) +
    '</output></label>';
  const toggle = (key, name) =>
    '<label><input type="checkbox" data-setting="' + key + '" ' + (frontSettings[key] ? 'checked' : '') + '>' + name + '</label>';
  return (
    '<div class="optionsGrid"><div><h3>Sound</h3>' +
    slider('Master', 'master', 0, 1, 0.02) +
    slider('Music', 'music', 0, 1, 0.02) +
    slider('Effects', 'fx', 0, 1, 0.02) +
    slider('Boss voices', 'voices', 0, 1, 0.02) +
    slider('Weather', 'ambience', 0, 1, 0.02) +
    '<p class="optionsNote">Effects: combat, spells and the interface. Voices affect boss scenes. Quest dialogue is silent. Weather: rain and thunder. N turns all sound off and on.</p>' +
    '<h3>Interface</h3>' +
    slider('Minimap', 'mapSize', 150, 620, 10) +
    slider('Zoom', 'cameraZoom', 0.8, 1.7, 0.02) +
    '</div><div><h3>Graphics</h3><label>Quality <select data-setting="quality">' +
    ['auto', 'low', 'high']
      .map((q) => '<option ' + (q === frontSettings.quality ? 'selected' : '') + '>' + q + '</option>')
      .join('') +
    '</select></label>' +
    toggle('cycle', 'Day and night') +
    toggle('shake', 'Screen shake') +
    toggle('flashes', 'Lightning flashes') +
    toggle('meter', 'Party damage meter') +
    toggle('fps', 'Frame rate') +
    toggle('scenery', 'Ambient wildlife') +
    '</div></div>'
  );
}
const formatValue = (k, v) => (k === 'mapSize' ? v + ' px' : Math.round(v * 100) + '%');
export function openFrontPanel(tab) {
  if (
    !state.started ||
    state.dead ||
    state.shopOpen ||
    activePanel ||
    blood.state === 'summoning' ||
    (!frontTab && waitingForMenu())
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
  if (pausedOptions) {
    pausedOptions = false;
    frontPanel.classList.remove('pausedPanel');
    clearInput();
    return;
  }
  if (send) queueAction({ type: 'menuPause', open: false });
  clearInput();
}
function safeText(v) {
  return String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}
export function renderFrontPanel() {
  if (!frontTab) return;
  for (const b of frontPanel.querySelectorAll('button[data-tab]')) b.classList.toggle('active', b.dataset.tab === frontTab);
  const el = document.getElementById('frontContent'),
    p = progress();
  document.getElementById('frontTitle').textContent = {
    map: 'World Atlas',
    quests: 'Quest Log',
    forge: 'The Ashen Forge',
    settings: 'Options',
    guide: 'Traveller’s Guide',
    spells: 'Spellbook',
  }[frontTab];
  const btn = (op, id, label, disabled = false) =>
    `<button data-op="${op}" data-id="${safeText(id)}" ${disabled ? 'disabled' : ''}>${safeText(label)}</button>`;
  if (frontTab === 'map')
    el.innerHTML =
      '<div id="atlas"><canvas></canvas><div class="mapTip"></div><button class="mapReset" title="Zoom out to the continent">Full map</button></div>' +
      `<p><b>Wheel</b> zooms, <b>drag</b> moves, <b>click</b> marks a place. <span style="color:#8dffe0">◆</span> a waypoint: click to travel when you are safe (attune them with E first) · <span style="color:#ffd23c">! ?</span> quests · numbered markers show your objectives. Click one to track it · <span style="color:#ffd477">◈</span> shops and <span style="color:#d8ccff">✦</span> priests when you zoom in · <span style="color:#ff9a3c">●</span> rare beasts you have heard of.</p>`;
  if (frontTab === 'map')
    el.innerHTML +=
      '<div class="atlasLog">' +
      records(true)
        .map((r) => '<button data-locate="' + r.q.id + '">' + r.num + ' · ' + safeText(r.q.title) + '</button>')
        .join('') +
      '</div>';
  if (frontTab === 'map')
    mountAtlas(document.getElementById('atlas'), (id) => queueAction({ type: 'frontAction', op: 'travel', id }));
  if (frontTab === 'spells') el.innerHTML = spellbook();
  if (frontTab === 'guide') el.innerHTML = guideHtml();
  if (frontTab === 'quests')
    el.innerHTML =
      taskBook(safeText) +
      `<h3>Encounter guide</h3><p>Ancient discoveries: ${discovered().length}/${discoveries.length} · Attune waypoints and survey each region for rewards.</p>` +
      fights()
        .map((f) => f.journal?.())
        .filter(Boolean)
        .map((j) => `<article><div><b>${safeText(j.title)}</b><p>${safeText(j.text)}</p></div></article>`)
        .join('') +
      '<h3>Exploration milestones</h3><p>Earn these bonuses automatically as you explore.</p>' +
      frontQuests
        .map(
          (q) =>
            `<article><div><b>${q.name}</b><p>${q.desc} · ${Math.min(q.goal, q.value())}/${q.goal} · ${milestoneXP(q)} XP / ${q.coins} gold</p></div>${p.claimed.includes(q.id) ? '✓ Earned' : ''}</article>`,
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
    el.innerHTML = `<p>${atForge() ? 'Forge available' : 'Stand near an attuned waypoint outside combat.'} · ${lootState.coins} gold</p><h3>Weapons · only Legendaries grant an attack</h3>${weapons
      .filter((w) => w.cost)
      .map(
        (w) =>
          '<article class="forgeItem">' +
          icon(w.art) +
          '<div><b>' +
          w.name +
          ' · ' +
          w.rarity +
          '</b><p>' +
          Object.entries(w.stats)
            .map(([k, v]) => '+' + v + ' ' + k)
            .join(' · ') +
          ' base' +
          '</p><small>' +
          costText(w.cost) +
          '</small></div>' +
          btn('weapon', w.id, 'Forge', !atForge() || !canPay(w.cost)) +
          '</article>',
      )
      .join(
        '',
      )}<h3>Moonwright masterworks</h3><p>${progress().story?.done?.secondmoon ? 'Patterns unlocked' : 'Finish The Second Moon for Tavi in Moonglass Reach to unlock the six patterns.'} Each requires ${costText(lensCost)}.</p>${masterworks.map((w) => `<article class="forgeItem">${icon(arts[w.weapon][2], 40)}<div><b style="color:#ffce62">${w.name} · ${w.weapon}</b><p>${statLine(w.stats)}</p><small>${prettyKey('x')} · ${arts[w.weapon][0]} · ${arts[w.weapon][1]}</small></div>${btn('masterwork', w.weapon, 'Forge', !progress().story?.done?.secondmoon || !atForge() || !canPay(lensCost))}</article>`).join('')}<h3>Random relics</h3>${forgeCosts.map((c, i) => `<article><div><b>${['Common', 'Rare', 'Epic'][i]} random equipment</b><p>${costText(c)}</p></div>${btn('craft', i, 'CRAFT', !atForge() || !canPay(c))}</article>`).join('')}<h3>Enchant equipped gear</h3>${Object.entries(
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
  for (const t of frontPanel.querySelectorAll('nav [data-tab]'))
    t.textContent =
      ({ settings: 'Options', map: 'Atlas' }[t.dataset.tab] || t.dataset.tab.toUpperCase()) +
      ' · ' +
      prettyKey({ map: 'm', quests: 'q', forge: 'f', guide: 'h', spells: 'p', settings: 'o' }[t.dataset.tab]);
  if (frontTab === 'settings')
    el.innerHTML =
      optionsHtml() +
      bindingList(classOf().names, safeText) +
      `<button data-resetbind="1">RESET KEYS</button><hr><p>Your adventure saves locally in this browser. Export a copy before switching files or machines.</p>${NET.role !== 'guest' ? '<button data-save="1">SAVE CAMPAIGN</button> <button data-resume="1">RELOAD SAVED CAMPAIGN</button> <button data-export="1">EXPORT SAVE</button> <label>IMPORT SAVE <input type="file" accept=".json,application/json" data-import="1"></label>' : ''}<p id="saveStatus"></p>`;
}
export function frontierFrame(elapsed) {
  if (state.started && NET.role !== 'guest' && !manualMode) {
    frontSaveAt += Math.min(elapsed, 250);
    if (frontSaveAt >= 15000) {
      frontSaveAt = 0;
      saveCampaign();
    }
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
  document.getElementById('openBook').onclick = () => openFrontPanel('spells');
  try {
    Object.assign(frontSettings, JSON.parse(localStorage.getItem('riftbound-firstlight-settings') || '{}'));
  } catch (_) {}
  frontSettings.bindings = { ...defaultBindings, ...frontSettings.bindings };
  initBindings(frontSettings, () => {
    clearInput();
    persistFrontSettings();
    for (const t of frontPanel.querySelectorAll('nav [data-tab]'))
      t.textContent =
        t.textContent.split(' · ')[0] +
        ' · ' +
        prettyKey({ map: 'm', quests: 'q', forge: 'f', guide: 'h', spells: 'p', settings: 'o' }[t.dataset.tab]);
  });
  applyResolution(frontSettings.quality);
  frontPanel.id = 'frontPanel';
  frontPanel.innerHTML =
    '<section class="panel"><header><div><div class="kicker">NIGHTGATE</div><h2 id="frontTitle"></h2></div><button data-close="1">CLOSE · ESC</button></header><nav><button data-tab="map">Atlas · M</button><button data-tab="quests">Quests · Q</button><button data-tab="forge">Forge · F</button><button data-tab="spells">Spells · P</button><button data-tab="guide">Guide · H</button><button data-tab="settings">Options · O</button></nav><div id="frontContent"></div></section>';
  document.body.append(frontPanel);
  frontPanel.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.close) {
      closeFrontPanel();
      return;
    }
    if (b.dataset.book) {
      const pos = frontPanel.querySelector('.entries').scrollTop;
      browseQuest(b.dataset.book);
      renderFrontPanel();
      frontPanel.querySelector('.entries').scrollTop = pos;
      return;
    }
    if (b.dataset.lead) {
      const { x, y, name } = personById(b.dataset.lead);
      showTarget(null, pin);
      pin.at = { x, y, name };
      focusAtlas(pin.at);
      openFrontPanel('map');
      return;
    }
    if (b.dataset.track || b.dataset.locate) {
      const r = records(true).find((t) => t.q.id === (b.dataset.track || b.dataset.locate));
      if (!r) return;
      showTarget(b.dataset.track && r.active ? null : r, pin);
      if (b.dataset.locate && r.target) {
        focusAtlas(r.target);
        openFrontPanel('map');
      } else renderFrontPanel();
      return;
    }
    if (b.dataset.tab) {
      openFrontPanel(b.dataset.tab);
      return;
    }
    if (b.dataset.guide) {
      setGuidePage(b.dataset.guide);
      renderFrontPanel();
      return;
    }
    if (b.dataset.mount) {
      queueAction({ type: 'chooseMount', id: b.dataset.mount });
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
    if (e.target.type === 'range') e.target.nextElementSibling.textContent = formatValue(k, frontSettings[k]);
    if (k === 'quality') {
      applyResolution(frontSettings.quality);
    }
    try {
      localStorage.setItem('riftbound-firstlight-settings', JSON.stringify(frontSettings));
    } catch (_) {}
  });
  frontPanel.addEventListener('change', async (e) => {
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
        localStorage.setItem('riftbound-firstlight-v1', JSON.stringify(d));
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
      if (state.started && e.code === 'KeyM' && e.shiftKey && e.target.tagName !== 'INPUT') {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (!e.repeat) survey.debug = !survey.debug;
        return;
      }
      const k = e.key === 'Escape' && (frontTab || pausedOptions || activePanel) ? 'escape' : actionKey(e),
        tab = { g: 'map', m: 'map', q: 'quests', f: 'forge', o: 'settings', h: 'guide', p: 'spells' }[k];
      if (k === 'y' && !e.repeat && state.started && !frontTab && !pausedOptions && e.target.tagName !== 'INPUT') {
        frontSettings.meter = !frontSettings.meter;
        persistFrontSettings();
        return;
      }
      if (pausedOptions) {
        if (k === 'escape') {
          e.preventDefault();
          if (!e.repeat) closeFrontPanel();
        }
        e.stopImmediatePropagation();
        return;
      }
      if (document.getElementById('overlay').style.display !== 'none') return;
      if (frontTab) {
        if (e.target.tagName === 'INPUT' && k !== 'escape') return;
        if (k === 'escape' || tab) {
          e.preventDefault();
          e.stopImmediatePropagation();
          if (!e.repeat) {
            if (k === 'escape' || tab === frontTab) closeFrontPanel();
            else openFrontPanel(tab);
          }
        } else {
          e.stopImmediatePropagation();
        }
        return;
      }
      if (e.target.tagName === 'INPUT' && k !== 'escape') return;
      if (activePanel && ['escape', 'b', 'c'].includes(k)) {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (!e.repeat) togglePanel(k === 'escape' ? activePanel : k === 'b' ? 'bagPanel' : 'characterPanel');
        return;
      }
      if (tab && !e.repeat && state.started && !state.dead && !activePanel && !waitingForMenu()) {
        e.preventDefault();
        e.stopImmediatePropagation();
        openFrontPanel(tab);
      }
    },
    true,
  );
}
