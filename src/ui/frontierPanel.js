// Atlas, journal, forge and settings panel (G Q F O), key bindings.
import { trailStone } from './expedition.js';
import { postLeads } from '../encounters/cranePost.js';
import { signalCart } from '../world/emberwatch.js';
import { showTreasures, refreshTreasures } from './treasureBook.js';
import { findButton, showFinds } from './huntBook.js';
import { refreshHall, orderFor, selectStation, stationTitle } from './townHall.js';
import { personById } from '../quests/people.js';
import { postJourney, callingStrip } from './postTrail.js';
import { homePoint } from '../world/waypoints.js';
import { playSfx } from '../audio/audio.js';
import { cycleLength, cycleLengths, phase, setCycle, setHour } from '../world/day.js';
import { saveProblem } from '../save/archive.js';
import { showToast as notifySave } from './hud.js';
import { loadCampaign, importFile } from './campaigns.js';
import { chartKey, survey } from '../core/scout.js';
import { statePlan } from '../render/stateCharts.js';
import { courtName } from '../world/states.js';
import { surfaceKey } from '../render/worldChart.js';
import { forgeInspection, forgeView, setShelf } from './armours.js';
import { showStable, stableFrame } from './stables.js';
import { spellbook } from './spellbook.js';
import { clearInput, queueAction } from '../core/actions.js';
import { heightOf } from '../combat/altitude.js';
import { NET } from '../core/session.js';
import { player, slots, state } from '../core/state.js';
import { sceneRunning } from '../encounters/rules.js';
import { fights } from '../encounters/fights.js';
import { frontQuests, milestoneXP, progress } from '../player/progress.js';
import { markGiver, browseQuest, taskBook, records, showTarget } from './tracker.js';
import { onAtlas, pin } from '../render/minimap.js';
import { renderQuality, applyResolution } from '../render/canvas.js';
import { resetQuality } from '../render/quality.js';
import { setShakeValue } from '../render/effects.js';
import { campaignData, saveCampaign } from '../save/campaign.js';
import { discovered, discoveries } from '../world/discoveries.js';
import { refreshDispatches } from './dispatches.js';
import { engraving } from './engraving.js';
import { showGuideMatch, searchGuide, guideHtml, setGuidePage } from './guide.js';
import { focusAtlas, mountAtlas } from './mapFrame.js';
import { hideTooltip, waitingForMenu, activePanel, togglePanel } from './panels.js';
import { debugLink, mountDebug, refreshDebug } from './debugMenu.js';
import { safe } from './html.js';

// ---- Frontier client UI (host validates every mutation) ----
export let frontTab = null;
let frontFrameTime = 0,
  frontFrames = 0;
import { bindingList, initBindings, cancelCapture, defaults as defaultBindings, actionKey, keyHtml, prettyKey } from './bindings.js';
import { classOf } from '../player/origins.js';
import { frontSettings, loadFrontSettings, persistFrontSettings, ZOOM } from '../save/settings.js';
const frontPanel = document.createElement('div');
const TABS = { map: 'm', quests: 'q', forge: 'f', guide: 'h', spells: 'p', settings: 'o' }, // tab -> the action that opens it
  tabOf = { g: 'map', ...Object.fromEntries(Object.entries(TABS).map(([tab, k]) => [k, tab])) },
  tabNames = { settings: 'Options', map: 'Atlas' };
function labelTabs() {
  for (const t of frontPanel.querySelectorAll('nav [data-tab]')) {
    const { tab } = t.dataset;
    t.innerHTML = engraving(tab) + (tabNames[tab] || tab.toUpperCase()) + (TABS[tab] ? '<kbd>' + keyHtml(TABS[tab]) + '</kbd>' : '');
    if (tab === frontTab) t.setAttribute('aria-current', 'page');
    else t.removeAttribute('aria-current');
  }
}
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
    slider('Voices', 'voices', 0, 1, 0.02) +
    slider('Weather', 'ambience', 0, 1, 0.02) +
    '<p class="optionsNote">Effects include footsteps, combat and menus. Voices control questgiver chatter and boss scenes. Weather controls rain, thunder and wildlife. ' +
    keyHtml('n') +
    ' toggles all sound.</p>' +
    '<h3>Interface</h3>' +
    slider('Minimap', 'mapSize', 150, 620, 10) +
    slider('Zoom', 'cameraZoom', ZOOM.least, ZOOM.most, 0.02) +
    toggle('edgeScroll', 'Pan at screen edges') +
    toggle('crossings', 'Sunfin bell') +
    slider('Pan speed', 'panSpeed', 300, 1600, 20) +
    '</div><div><h3>Graphics</h3><label>Quality <select data-setting="quality">' +
    ['auto', 'low', 'high']
      .map((q) => '<option ' + (q === frontSettings.quality ? 'selected' : '') + '>' + q + '</option>')
      .join('') +
    '</select></label>' +
    toggle('cycle', 'Full night contrast') +
    (NET.role === 'guest'
      ? '<p class="optionsNote">World clock · ' + cycleLength() + ' min per day, set by the host</p>'
      : '<label>Day length<select data-day>' +
        cycleLengths.map(n => '<option value="' + n + '"' + (cycleLength() === n ? ' selected' : '') + '>' + n + ' min</option>').join('') +
        '</select></label>' + (import.meta.env.MODE === 'skybreak' || import.meta.env.DEV
          ? '<label>Lab time<select data-hour><option value="">Jump to…</option>' +
            [0, 5.5, 6.5, 9, 12, 15, 17.5, 18.9, 20, 22].map(h => '<option value="' + h + '">' + phase(h) + '</option>').join('') +
            '</select></label>' : '')) +
    toggle('shake', 'Screen shake') +
    toggle('flashes', 'Lightning flashes') +
    toggle('gore', 'Blood and gore') +
    toggle('meter', 'Party damage meter') +
    (NET.role === 'host' ? '<label><input type="checkbox" data-room-testing ' + (NET.testing ? 'checked' : '') + '>Room testing · reveal, teleport, invincibility, debug hits and saved grants for everyone</label>' : '') +
    toggle('fps', 'Frame rate') +
    toggle('position', 'Position (x y z)') +
    toggle('scenery', 'Ambient wildlife') +
    toggle('wings', 'Show Matriarch wings') +
    '</div></div>'
  );
}
const formatValue = (k, v) => (k === 'mapSize' ? v + ' px' : k === 'panSpeed' ? v + ' px/s' : Math.round(v * 100) + '%');
export function openTown(e) {
  selectStation(e);
  openFrontPanel('town');
}
export function openFrontPanel(tab) {
  if (
    !state.started ||
    state.dead ||
    state.shopOpen ||
    activePanel ||
    sceneRunning() ||
    (!frontTab && waitingForMenu())
  )
    return;
  if (!frontTab) {
    clearInput();
    queueAction({ type: 'menuPause', open: true });
  } else if (frontTab === 'town' && tab !== 'town') {
    // Switching tabs keeps the book open but ends the visit and its private chest feed.
    queueAction({ type: 'menuPause', open: true, leaveTown: true });
  }
  if (tab !== frontTab) {
    playSfx('folio');
    frontPanel.querySelector('section').scrollTop = 0;
  }
  frontTab = tab;
  frontPanel.style.display = 'grid';
  renderFrontPanel();
}
export function closeFrontPanel(send = true) {
  if (!frontTab) return;
  hideTooltip();
  playSfx('clasp');
  frontTab = null;
  cancelCapture();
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
function postCard() {
  const lead = postLeads();
  if (!lead) return '';
  const pins = lead.pins
    .filter(onAtlas)
    .map((p) => '<button data-post="' + p.post + '">Pin ' + safe(p.name) + '</button>')
    .join('');
  return (
    '<article class="campEntry postEntry"><div><b>' +
    safe(lead.title) +
    ' · Optional · Suggested level 13</b><p>' +
    safe(lead.text) +
    '</p></div>' +
    pins +
    '</article>'
  );
}
export function renderFrontPanel() {
  if (!frontTab) return;
  hideTooltip();
  frontPanel.dataset.view = frontTab;
  for (const b of frontPanel.querySelectorAll('button[data-tab]')) b.classList.toggle('active', b.dataset.tab === frontTab);
  const el = document.getElementById('frontContent'),
    p = progress(),
    chart = frontTab === 'map' ? chartKey() : '',
    plan = statePlan(chart);
  document.getElementById('frontTitle').textContent = {
    map: plan
      ? plan.side
        ? courtName[plan.side]
        : plan.name
      : chart === 'sky'
        ? 'Skyreach'
        : chart === 'deep'
          ? 'Underroads'
          : 'World Atlas',
    quests: 'Quest Log',
    hunts: 'Rare Finds',
    treasures: 'Equipment Drops',
    forge: 'The Ashen Forge',
    settings: 'Options',
    town: stationTitle(),
    debug: 'Debug menu',
    guide: 'Traveller’s Guide',
    spells: 'Spellbook',
    mounts: 'Mounts',
  }[frontTab];
  const btn = (op, id, label, disabled = false) =>
    `<button data-op="${op}" data-id="${safe(id)}" ${disabled ? 'disabled' : ''}>${safe(label)}</button>`;
  if (frontTab === 'map') {
    const legend =
        plan?.legend ||
        (plan?.side
          ? 'Follow the carpet to the crown for a royal audience. Stars mark exhibits. The arrow leads back to the city.'
          : plan
            ? 'Crossed swords mark the objective. Crosses mark infirmaries and arrows lead back to the capitals.' +
              (chart === 'weir' ? ' Only dry bridges can be crossed.' : '')
            : surfaceKey(chart)
              ? '<b style="color:#ffdb88">● Valedorn</b> · <b style="color:#aef2ef">● Caelune</b> · Zoom into either capital for the palace and the two war routes. ' +
                '<span style="color:#8dffe0">◆</span> Attuned waypoints allow safe travel. <span style="color:#ffd23c">! ?</span> Quests · <span style="color:#ffd477">◈</span> Shops · <span style="color:#d8ccff">✦</span> Priests · <span style="color:#ff9a3c">●</span> Rare beasts.'
              : chart === 'sky'
                ? '◆ Sanctum waypoint · ✦ Aeris · ⚑ Sky Relay. Follow the floating islands to find star lilies.'
                : chart === 'deep'
                  ? 'Follow the tunnels between halls. Up arrows mark lifts back to the surface.'
                  : 'Explore this area to find passages and exits.'),
      tasks = records(true).filter((r) => r.target && onAtlas(r.target)),
      road = !pin.at && postJourney(),
      goal = pin.at || (road && { ...personById(road.giver), giver: road.giver }),
      stone = !plan && surfaceKey(chart) && trailStone(goal),
      travel =
        (homePoint() ? btn('travel', 'homestead', '⚑ Return to home camp') : '') +
        (stone
          ? btn(
              'travel',
              stone.id,
              '◆ Travel to ' +
                stone.name +
                (goal.giver === 'tavi' && stone.id === 'fen'
                  ? ' · toward Tavi'
                  : pin.at
                    ? ' · near marker'
                    : ' · ' + personById(road.giver).name),
            )
          : '');
    el.innerHTML =
      (travel ? '<div class="homeRoute">' + travel + '</div>' : '') +
      '<div id="atlas"><canvas></canvas><div class="mapTip"></div><button class="mapReset">Full map</button></div>' +
      '<p><b>Wheel</b> zooms. Drag or hover at an edge to pan. ' +
      (plan || surfaceKey(chart) || chart === 'sky' || chart === 'deep' ? 'Click to pin. ' : '') +
      legend +
      (tasks.length ? ' Click a numbered objective to track it.' : '') +
      '</p><div class="atlasLog">' +
      tasks.map((r) => '<button data-locate="' + r.q.id + '">' + r.num + ' · ' + safe(r.q.title) + '</button>').join('') +
      '</div>';
    mountAtlas(document.getElementById('atlas'), (id) => queueAction({ type: 'frontAction', op: 'travel', id }));
  }
  frontPanel.querySelector('.findButton').innerHTML =
    frontTab === 'quests' ? '<button data-treasure-book>Equipment drops</button>' + findButton(p.hunts) : '';
  if (frontTab === 'treasures') showTreasures(el);
  if (frontTab === 'hunts') showFinds(el, p.hunts);
  if (frontTab === 'town') refreshHall(el, hideTooltip, true);
  if (frontTab === 'mounts') showStable(el);
  if (frontTab === 'spells') el.innerHTML = spellbook();
  if (frontTab === 'guide') el.innerHTML = guideHtml();
  if (frontTab === 'quests')
    el.innerHTML =
      callingStrip() +
      (postJourney() ? taskBook() + postCard() : postCard() + taskBook()) +
      (homePoint()
        ? '<article class="campEntry"><div><b>⚑ Home camp</b><p>Your banner is attuned. Return here when safe.</p></div>' +
          btn('travel', 'homestead', 'Return to camp') +
          '</article>'
        : '<article class="campEntry"><div><b>⚑ Build a home camp</b><p>Open Build with ' +
          keyHtml('7') +
          ' and place a banner, hearth and workbench together. Press ' +
          keyHtml('e') +
          ' by the banner to unlock fast travel.</p></div></article>') +
      '<details class="leads"><summary>Encounter guide</summary>' +
      fights()
        .map((f) => f.journal?.())
        .filter(Boolean)
        .map((j) => `<article><div><b>${safe(j.title)}</b><p>${safe(j.text)}</p></div></article>`)
        .join('') +
      '</details><details class="leads"><summary>Exploration milestones · ' +
      frontQuests.filter((q) => p.claimed.includes(q.id)).length +
      '/' +
      frontQuests.length +
      '</summary><p>Earn these bonuses automatically as you explore.</p>' +
      frontQuests
        .map(
          (q) =>
            `<article><div><b>${q.name}</b><p>${q.desc} · ${Math.min(q.goal, q.value())}/${q.goal} · ${milestoneXP(q)} XP / ${q.coins} gold</p></div>${p.claimed.includes(q.id) ? '✓ Earned' : ''}</article>`,
        )
        .join('') +
      `</details><details class="leads"><summary>Field notes · ${discovered().length}/${discoveries.length}</summary>${
        discoveries
          .filter((o) => discovered().includes(o.id))
          .map((o) => `<article><div><b style="color:${o.color}">${safe(o.name)}</b><p>${safe(o.lore)}</p></div></article>`)
          .join('') || `<p>Discover ancient relics with ${keyHtml('e')} to record their stories here.</p>`
      }</details>`;
  if (frontTab === 'forge') el.innerHTML = forgeView(btn);
  if (frontTab === 'debug') mountDebug(el);
  labelTabs();
  if (frontTab === 'settings')
    el.innerHTML =
      '<div class="optionJump"><button data-jump=".optionsGrid">Sound &amp; display</button><button data-jump="#keyChoices">Controls</button><button data-jump="#saveChoices">Campaign saves</button></div>' +
      (pausedOptions ? '' : debugLink()) +
      optionsHtml() +
      '<div id="keyChoices">' +
      bindingList(classOf().names) +
      `<button data-resetbind="1">RESET KEYS</button></div><h3 id="saveChoices">Campaign saves</h3><p>${NET.role === 'guest' ? (NET.visitorState === 'saved' ? 'Your host saves this hero separately. Rejoin the same host using these browsers, or export to play solo.' : 'Guest save unavailable or pending. Export a copy to keep this hero for solo play.') : 'Autosave every 15 seconds in this browser. Resume at a nearby attuned waystone, home camp or safe shore. Export to move your hero and explored map to another file. Import here to replace this character. Import on the title screen to add a separate character.'}</p>${NET.role !== 'guest' ? '<button data-save="1">SAVE CAMPAIGN</button> <button data-resume="1">RELOAD SAVED CAMPAIGN</button> <button data-export="1">EXPORT SAVE</button> <label>IMPORT SAVE <input type="file" accept=".json,application/json" data-import="1"></label>' : '<button data-export="1">EXPORT SOLO COPY</button>'}<p id="saveStatus"></p>`;
}
export function frontierFrame(elapsed) {
  if (frontTab === 'town') refreshHall(document.getElementById('frontContent'), hideTooltip);
  if (frontTab === 'debug') refreshDebug();
  if (frontTab === 'mounts') stableFrame();
  if (!frontSettings.shake) setShakeValue(0);
  frontFrameTime += elapsed;
  frontFrames++;
  if (frontFrameTime >= 900) {
    if (frontTab === 'treasures') refreshTreasures();
    if (frontTab === 'guide') refreshDispatches(progress().war?.side);
    fpsText = frontSettings.fps
      ? Math.round((frontFrames * 1000) / frontFrameTime) + ' FPS · ' + Math.round(renderQuality * 100) + '% render'
      : '';
    frontFrameTime = 0;
    frontFrames = 0;
  }
  // The hero's place (Options → Position), for saying where a picture was taken: x and y on the map, z the height.
  const place = frontSettings.position
    ? 'x ' + Math.round(player.x) + ' · y ' + Math.round(player.y) + ' · z ' + Math.round(heightOf(player))
    : '';
  const text = fpsText && place ? fpsText + ' · ' + place : fpsText || place;
  if (text !== shownText) document.getElementById('frontFps').textContent = shownText = text;
}
let fpsText = '',
  shownText = '';

// Runs once at startup, called by main.js.
export function setupFrontierPanel() {
  document.getElementById('openBook').onclick = () => openFrontPanel('spells');
  loadFrontSettings();
  // Keep a custom Shift+M from an older profile. A new key must not steal a spell.
  const legacy = frontSettings.bindings;
  if (legacy && !legacy.reveal && Object.values(legacy).includes('shift+m')) {
    legacy.reveal = ['ctrl+shift+m','alt+shift+m','ctrl+alt+m'].find(k => !Object.values(legacy).includes(k)) || '';
  }
  frontSettings.bindings = { ...defaultBindings, ...legacy };
  for (const [id,key] of Object.entries(defaultBindings)) if (typeof frontSettings.bindings[id] !== 'string') frontSettings.bindings[id]=key;
  initBindings(frontSettings, () => {
    clearInput();
    persistFrontSettings();
    labelTabs();
  });
  applyResolution(frontSettings.quality);
  frontPanel.id = 'frontPanel';
  frontPanel.innerHTML =
    '<section class="panel" role="dialog" aria-labelledby="frontTitle"><header><div><div class="kicker">RIFTBOUND</div><h2 id="frontTitle"></h2></div><div class="findButton"></div><button data-close="1">CLOSE · ESC</button></header><nav><button data-tab="map">Atlas · M</button><button data-tab="quests">Quests · Q</button><button data-tab="forge">Forge · F</button><button data-tab="spells">Spells · P</button><button data-tab="mounts">Mounts</button><button data-tab="guide">Guide · H</button><button data-tab="settings">Options · O</button></nav><div id="frontContent"></div></section>';
  document.body.append(frontPanel);
  frontPanel.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (frontTab === 'town' && b.dataset.town !== undefined) {
      const order = orderFor(b, e.shiftKey);
      if (order) queueAction(order);
      else renderFrontPanel();
      b.blur();
      return;
    }
    if (b.hasAttribute('data-treasure-book')) {
      openFrontPanel('treasures');
      frontPanel.querySelector('[data-back-hunts]')?.focus({ preventScroll: true });
      return;
    }
    if (b.hasAttribute('data-hunt-book') || b.hasAttribute('data-back-hunts')) {
      const open = b.hasAttribute('data-hunt-book');
      openFrontPanel(open ? 'hunts' : 'quests');
      frontPanel.querySelector(open ? '[data-back-hunts]' : '[data-hunt-book]')?.focus({ preventScroll: true });
      return;
    }
    if (frontTab === 'hunts' && b.dataset.heirloom) {
      const id = b.dataset.heirloom;
      if (!progress().hunts?.found[id]) return;
      if (id === 'whistle') {
        closeFrontPanel();
        queueAction({ type: 'heirloom', id });
      } else if (id === 'payroll' && !progress().hunts.paid) {
        const cart = signalCart();
        if (!cart) return;
        pin.at = { x: cart.x, y: cart.y, name: 'Widow’s payroll', payroll: true };
        focusAtlas(pin.at);
        openFrontPanel('map');
      }
      return;
    }
    if (b.hasAttribute('data-debug-open')) {
      openFrontPanel('debug');
      frontPanel.querySelector('section').scrollTop = 0;
      return;
    }
    if (b.dataset.jump) {
      frontPanel.querySelector(b.dataset.jump)?.scrollIntoView({ block: 'start' });
      return;
    }
    if (b.dataset.close) {
      closeFrontPanel();
      return;
    }
    if (b.dataset.book) {
      const pos = frontPanel.querySelector('.entries').scrollTop;
      browseQuest(b.dataset.book);
      renderFrontPanel();
      frontPanel.querySelector('.entries').scrollTop = pos;
      frontPanel.querySelector('.entries .selected')?.focus({ preventScroll: true });
      return;
    }
    if (b.dataset.post) {
      const destination = postLeads()?.pins.find((o) => o.post === b.dataset.post);
      if (!destination || !onAtlas(destination)) return renderFrontPanel();
      showTarget(null, pin);
      pin.at = destination;
      focusAtlas(destination);
      openFrontPanel('map');
      return;
    }
    if (b.dataset.lead) {
      markGiver(b.dataset.lead,pin);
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
      frontPanel.querySelector('section').scrollTop = 0;
      renderFrontPanel();
      showGuideMatch(b.dataset.match);
      return;
    }
    if (b.hasAttribute('data-whistle')) {
      closeFrontPanel();
      queueAction({ type: 'mount' });
      return;
    }
    if (b.dataset.mount) {
      queueAction({ type: 'chooseMount', id: b.dataset.mount });
      return;
    }
    if (b.dataset.shelf) {
      frontPanel.querySelector('section').scrollTop = 0;
      setShelf(b.dataset.shelf);
      renderFrontPanel();
      return;
    }
    if (b.dataset.op) {
      const { op, id } = b.dataset;
      const sale = op === 'salvage' ? forgeInspection(Number(b.closest('[data-forge-item]')?.dataset.forgeItem))?.sale : null;
      queueAction({ type: 'frontAction', op, id, tier: Number(id), ...sale });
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
      document.getElementById('saveStatus').textContent = ok ? 'Saved locally' : saveProblem || 'Could not save';
    }
    if (b.dataset.export) {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(campaignData(), null, 2)], { type: 'application/json' }));
      a.download = 'riftbound-campaign.json';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    }
    if (b.dataset.resume && !loadCampaign()) document.getElementById('saveStatus').textContent='No valid local save yet.';
  });
  frontPanel.addEventListener('input', (e) => {
    if (e.target.id === 'guideSearch') return searchGuide(e.target);
    if (e.target.hasAttribute('data-room-testing') && NET.role === 'host') {
      NET.testing = e.target.checked;
      if (!NET.testing) {
        survey.debug = false;
        for (const s of [...slots,...NET.away.values()]) s.avatar.godMode = false;
      }
      return;
    }
    if (NET.role !== 'guest') {
      if (e.target.matches('[data-day]')) return setCycle(Number(e.target.value));
      if ((import.meta.env.MODE === 'skybreak' || import.meta.env.DEV) && e.target.matches('[data-hour]') && e.target.value !== '')
        return setHour(Number(e.target.value));
    }
    const k = e.target.dataset.setting;
    if (!k) return;
    frontSettings[k] =
      e.target.type === 'checkbox' ? e.target.checked : e.target.type === 'range' ? Number(e.target.value) : e.target.value;
    if (e.target.type === 'range') e.target.nextElementSibling.textContent = formatValue(k, frontSettings[k]);
    if (k === 'quality') {
      resetQuality();
      applyResolution(frontSettings.quality);
    }
    persistFrontSettings();
  });
  frontPanel.addEventListener('change', async (e) => {
    if (e.target.dataset.import) await importFile(e.target, document.getElementById('saveStatus'));
  });
  addEventListener(
    'keydown',
    (e) => {
      const k = e.key === 'Escape' && (frontTab || pausedOptions || activePanel) ? 'escape' : actionKey(e);
      if (
        (frontTab === 'debug' || frontTab === 'guide' || frontTab === 'treasures') &&
        e.target.matches?.('input,select') &&
        k !== 'escape'
      ) {
        e.stopImmediatePropagation();
        return;
      }
      if (state.started && k === 'reveal' && e.target.tagName !== 'INPUT') {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (NET.role !== 'solo' && !NET.testing) return notifySave('ROOM TESTING IS OFF');
        if (!e.repeat) survey.debug = !survey.debug;
        return;
      }
      const tab = tabOf[k];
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
        if (frontTab === 'mounts' && k === 'z') {
          e.preventDefault();
          e.stopImmediatePropagation();
          if (!e.repeat) frontPanel.querySelector('[data-whistle]')?.click();
          return;
        }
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
