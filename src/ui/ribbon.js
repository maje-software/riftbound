// Character portrait, quick actions, world directions, cooldown feedback and equipment preview.
import { dispatch, fieldRadius } from '../encounters/dispatch.js';
import { dispatchSites } from '../world/dispatchSites.js';
import { chimeActive } from '../encounters/chime.js';
import { wingSigil } from '../player/appearance.js';
import { medallion, crest } from './medallions.js';
import { refreshMeter } from './meter.js';
import { keyHtml, prettyKey } from './bindings.js';
import { ULTIMATE_CD, ultimates } from '../player/ultimates.js';
import { learned } from '../player/training.js';
import { crimson, isHemo, mastered, team, allyName, healBlock } from '../player/abilities/hemomancer.js';
import { SIGNATURE, signature } from '../player/signatures.js';
import { ART_COST, weaponArt } from '../player/armory.js';
import { itemArt } from './icons.js';
import { tracking, showTarget, records, markGiver, chartTarget, roadDirection } from './tracker.js';
import { blessings, trial } from '../encounters/boons.js';
import { queueAction } from '../core/actions.js';
import { gear, bag, localSlot, player, state } from '../core/state.js';
import { unspent } from '../player/talents.js';
import { classOf } from '../player/origins.js';
import { progress, statTotals } from '../player/progress.js';
import { isActive, ready } from '../quests/journey.js';
import { personById } from '../quests/people.js';
import { bodies } from '../render/ancestry.js';
import { paintHero } from '../render/hero.js';
import { otherLayer } from '../world/layers.js';
import { pin, onMap } from '../render/minimap.js';
import { frontTab } from './frontierPanel.js';
import { waitingForMenu, activePanel, togglePanel } from './panels.js';
import { showToast } from './hud.js';
import { DASH } from '../player/movement.js';
import { frontSettings } from '../save/settings.js';

const el = (id) => document.getElementById(id);
const write = (id, value) => {
  const o = el(id);
  if (o.textContent !== String(value)) o.textContent = value;
};
const potion = (it) => it.id === 'item_potion_001';
// Keep each numbered key on its original button while the hero learns the kit.
export function revealSkill(button, i) {
  const available = learned(i);
  if (button.hidden === available) {
    button.hidden = !available;
    button.classList.toggle('justLearned', available && state.started);
  }
  return available;
}
export function quickHeal() {
  if (!state.started || state.dead || state.talentsPaused || state.shopOpen) return;
  const index = bag.findIndex(potion);
  if (index < 0) return showToast('No healing potions left');
  if (player.hp >= player.max) return showToast('Already at full vitality');
  queueAction({ type: 'quickHeal' });
}
let lastKeys = '';
export function refreshKeys(icons, building) {
  const keys = icons.map((_, i) => prettyKey(i + 1));
  const stamp = JSON.stringify(frontSettings.bindings) + building;
  if (lastKeys === stamp) return;
  lastKeys = stamp;
  const fly = el('flyHint'),
    tips = document.querySelector('#bottom .tips');
  tips.innerHTML = building
    ? '<kbd></kbd> move &nbsp; <kbd></kbd> return to combat<br>Hold <kbd></kbd> to work &nbsp; <kbd></kbd> interact<br>Drag to build · Salvage to recover materials'
    : '<kbd></kbd> or <kbd></kbd> to move<br>Hold <kbd></kbd> to attack &nbsp; <kbd></kbd> interact<br><kbd></kbd> mount &nbsp; <kbd></kbd> jump &nbsp; <kbd></kbd> dash ';
  tips.append(fly);
  el('openBook').querySelector('kbd').textContent = prettyKey('p');
  const names = [['w', 'a', 's', 'd'].map(prettyKey).join(' '), ...['mouse2', 'mouse0', 'e', 'z', ' ', 'shift'].map(prettyKey)];
  tips.querySelectorAll('kbd').forEach((k, i) => (k.textContent = names[i]));
  el('soundToggle').textContent = el('soundToggle').textContent.split(' · ')[0] + ' · ' + prettyKey('n');
  icons.forEach(({ b }, i) => (b.querySelector('kbd').textContent = keys[i]));
  for (const [id, key] of Object.entries({ quickHeal: 'r', quickDash: 'shift', weaponArt: 'x', signature: 'v', ultimate: 'u' })) {
    const k = el(id).querySelector('kbd');
    if (k) k.textContent = prettyKey(key);
  }
  for (const [id, key] of Object.entries({ characterPanel: 'c', bagPanel: 'b', talents: 't' }))
    document.querySelector('[data-ui="' + id + '"] kbd').textContent = prettyKey(key);
}
let previous = '';
function destinationLabel(q) {
  if (!isActive(q)) return 'Find ' + personById(q.giver).name;
  if (ready(q)) return 'Return to ' + personById(q.giver).name;
  if (q.id === 'ember2') return progress().story.on.ember2.step === 0 ? 'Track a tree' : 'Find the cart';
  return q.id === 'ember1' ? 'Track the hunt' : 'Track objective';
}
export function destinations(lead, outing) {
  const box = el('destinations');
  const localLabel =
    outing &&
    (ready(outing)
      ? 'Return to ' + personById(outing.giver).name
      : isActive(outing)
        ? outing.id === 'horse1'
          ? 'Track apples'
          : outing.id === 'kestrel'
            ? 'Track the bell'
            : 'Track objective'
        : outing.id === 'horse1'
          ? 'Stables'
          : outing.id === 'kestrel'
            ? 'Dunstan · Kestrel Bell'
            : personById(outing.giver).name);
  // Leave a deliberately selected side quest alone. Never offer the capitals during
  // an introduction or while the HUD is explaining a local traversal challenge.
  const options =
    tracking.id || lead === null
      ? []
      : lead
        ? [[lead.giver, destinationLabel(lead)]]
        : !progress().war?.side
          ? [...(outing ? [[outing.giver, localLabel]] : []), ['edda', 'Highcrown'], ['ysolde', 'Lumenfall']]
          : outing
            ? [[outing.giver, localLabel]]
            : [];
  const key = JSON.stringify([lead?.id, outing?.id, options]);
  if (previous !== key) {
    previous = key;
    box.replaceChildren(
      ...options.map(([id, name]) => {
        const button = document.createElement('button');
        button.textContent = name;
        button.title = 'Mark ' + name.replace(/^Find /, '') + ' on the atlas';
        button.dataset.giver = id;
        button.onclick = () => {
          const task = id === outing?.giver ? outing : lead;
          if (task && isActive(task)) {
            const r = records(true).find((r) => r.q === task);
            if (!r) return;
            showTarget(r, pin);
            showToast(r.target ? 'Tracking · ' + task.title : 'Tracking · Waiting for targets');
          } else {
            markGiver(id, pin);
            showToast(pin.at.name + ' marked on the atlas');
          }
          button.blur();
        };
        return button;
      }),
    );
  }
  if (lead && options.length) {
    const target = isActive(lead) ? records().find((r) => r.q === lead)?.target : chartTarget(personById(lead.giver));
    const button = box.firstElementChild;
    const d =
      target && (otherLayer(player, target) || Math.round(Math.hypot(player.x - target.x, player.y - target.y) / 10) + ' m');
    const marked = target && !isActive(lead) && pin.at?.giver === lead.giver;
    const title =
      !target && lead.id === 'ember1' && isActive(lead)
        ? 'Track when they return'
        : target?.name?.startsWith('Ferry to')
          ? target.name
          : options[0][1];
    const road = lead.id === 'ember3' && target && roadDirection({ x: target.x, y: target.y, task: lead.id });
    const label = (marked ? '✓  ' + target.name + ' marked' : '◇  ' + (road ? 'Show road' : title)) + (d ? ' · ' + d : '');
    if (button.textContent !== label) button.textContent = label;
  }
}
let draftKey = '';
function updateBoonPanel() {
  const t = trial(),
    panel = el('boonPanel'),
    active = !!t?.offer.length && !state.dead;
  panel.toggleAttribute('hidden', !active);
  const ranks =
    t &&
    Object.keys(t.ranks)
      .map((k) => blessings[k].name + ' ×' + t.ranks[k])
      .join(' · ');
  write('trialBuild', ranks || '');
  const key = active ? [t.run, t.wave, ...t.offer].join('-') : '';
  if (draftKey === key) return;
  draftKey = key;
  if (!active) return;
  panel.replaceChildren(
    ...t.offer.map((pick) => {
      const { name, text, icon } = blessings[pick],
        b = document.createElement('button');
      b.type = 'button';
      b.dataset.boon = pick;
      b.innerHTML =
        '<i style="background-position:' +
        (icon % 5) * 25 +
        '% ' +
        (Math.floor(icon / 5) * 100) / 5 +
        '%"></i><strong>' +
        name +
        '</strong><small>' +
        text +
        '</small>';
      b.onclick = () => {
        queueAction({ type: 'boon', run: t.run, wave: t.wave, pick });
        b.blur();
      };
      return b;
    }),
  );
}
export function updateRibbon() {
  refreshMeter(frontSettings);
  updateBoonPanel();
  const portrait = el('heroPortrait').firstElementChild;
  medallion(portrait, player, player.classId || 'warrior');
  write('heroName', localSlot.name);
  write('heroClass', classOf().name);
  write('potionCount', bag.filter(potion).length);
  updateCrimsonPanel();
  const haste = 1 + statTotals().haste / 100;
  const seconds = (n) => Math.round((n * 100) / haste) / 100;
  const remaining = (ready) => ((ready || 0) - state.time) / haste;
  const stamp = [player.classId, player.raceId, player.bodyId, haste].join(':');
  const ult = el('ultimate'),
    { name, text, color } = ultimates[player.classId] || ultimates.warrior,
    rem = remaining(player.ultReady);
  revealSkill(ult, 5);
  if (ult.dataset.stamp !== stamp) {
    ult.dataset.stamp = stamp;
    ult.dataset.name = name;
    ult.dataset.tip = name + ' · Ultimate · ' + seconds(ULTIMATE_CD) + 's · ' + text;
    ult.setAttribute('aria-label', ult.dataset.tip);
    ult.innerHTML = crest(5) + '<em id="ultCount"></em><kbd>' + keyHtml('u') + '</kbd>';
    ult.style.setProperty('--tone', color);
  }
  ult.classList.toggle('spent', rem > 0);
  write('ultCount', rem > 0 ? Math.ceil(rem) : '');
  const focus = signature(),
    slot = el('signature'),
    wait = remaining(player.sigReady);
  const id = stamp + (focus ? focus.id + focus.cd : 'blank') + prettyKey('t') + prettyKey('v');
  if (slot.dataset.name !== id) {
    slot.dataset.name = id;
    slot.innerHTML = (focus ? crest(focus.id, focus.color) : crest(6)) + '<em id="sigCount"></em><kbd>' + keyHtml('v') + '</kbd>';
    slot.dataset.tip = focus
      ? `${focus.art.name} · ${focus.name} · ${SIGNATURE.cost} Ember · ${seconds(focus.cd)}s · ${focus.art.text}`
      : 'Open talents with ' + prettyKey('t') + ' and spend a point to unlock your ' + prettyKey('v') + ' ability.';
    slot.style.setProperty('--tone', focus?.color || '#82745a');
    slot.setAttribute('aria-label', slot.dataset.tip);
  }
  slot.classList.toggle('spent', !focus || wait > 0 || player.energy < SIGNATURE.cost);
  write('sigCount', !focus ? prettyKey('t') : wait > 0 ? wait.toFixed(1) : '');
  const b = el('weaponArt'),
    artInfo = weaponArt();
  b.toggleAttribute('hidden', !artInfo);
  if (artInfo) {
    const { name: art, text: desc, cd } = artInfo;
    const itemKey = gear.mainhand.id + '/' + gear.mainhand.name;
    if (b.dataset.name !== art || b.dataset.stamp !== stamp || b.dataset.itemKey !== itemKey) {
      b.dataset.itemKey = itemKey;
      b.dataset.stamp = stamp;
      b.dataset.name = art;
      b.innerHTML = itemArt(gear.mainhand, 'mainhand') + '<em id="artCount"></em><kbd>' + keyHtml('x') + '</kbd>';
      b.dataset.tip = `${art} · ${ART_COST} Ember · ${seconds(cd)}s · ${desc}`;
      b.setAttribute('aria-label', b.dataset.tip);
    }
    const left = remaining(player.artReady);
    b.classList.toggle('spent', left > 0 || player.energy < ART_COST);
    write('artCount', left > 0 ? left.toFixed(1) : '');
  }
  const points = unspent();
  write('unspent', points > 0 ? points : '');
  el('quickHeal').classList.toggle('spent', !bag.some(potion));
  el('quickDash').classList.toggle('spent', player.dashCd > 0 || player.alt > 0 || player.energy < DASH.cost);
  write('dashCount', player.dashCd > 0 ? player.dashCd.toFixed(1) : '');
  el('top').classList.toggle('danger', player.hp < player.max * 0.28 && !state.dead);
  const bearing = el('bearing');
  const atBell = chimeActive() && (pin.at?.task === 'kestrel' || pin.at?.bell) && Math.abs(player.y - pin.at.y) < 850;
  const site = dispatchSites[dispatch.id];
  const atHunt = site && Math.hypot(player.x - site.x, player.y - site.y) < fieldRadius;
  bearing.toggleAttribute('hidden', !pin.at || !onMap() || !state.started || atBell || !!atHunt);
  if (!bearing.hidden) {
    const route = roadDirection(pin.at);
    const aim = route?.aim || pin.at;
    const dx = aim.x - player.x,
      dy = aim.y - player.y;
    bearing.firstElementChild.style.transform = 'rotate(' + Math.atan2(dy, dx) + 'rad)';
    bearing.querySelector('b').textContent =
      (route?.name || pin.at.name || 'Map pin') + '   ·   ' + (route?.metres ?? Math.round(Math.hypot(dx, dy) / 10)) + ' m';
  }
}
function setupPaperDoll() {
  const canvas = el('paperDoll'),
    g = canvas.getContext('2d'),
    turn = el('turnHero'),
    inspect = document.createElement('button'),
    controls = document.createElement('div'),
    reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let frame,
    back = false,
    close = false,
    turnAt = -Infinity,
    from = 0,
    angle = 0;
  controls.className = 'kit-views';
  inspect.id = 'inspectHero';
  inspect.type = 'button';
  turn.before(controls);
  controls.append(turn, inspect);
  function label() {
    turn.textContent = back ? '↻ Front' : '↻ Back';
    turn.setAttribute('aria-pressed', String(back));
    turn.setAttribute('aria-label', back ? 'Show front of hero' : 'Show back of hero');
    inspect.textContent = close ? '− Full view' : '+ Inspect';
    inspect.setAttribute('aria-pressed', String(close));
    inspect.title = close ? 'Show full equipment' : 'Inspect armour without wings or main weapon';
    canvas.classList.toggle('armour-detail', close);
    canvas.setAttribute('aria-label', (close ? 'Armour detail' : 'Equipped hero') + (back ? ', rear view' : ', front view'));
  }
  turn.onclick = () => {
    from = angle;
    turnAt = performance.now();
    back = !back;
    label();
  };
  canvas.onclick = () => turn.click();
  inspect.onclick = () => {
    close = !close;
    label();
  };
  label();
  // Match the available stage, including tall phones. The two controls occupy their own row below the feet.
  new ResizeObserver(([entry]) => {
    const { width, height } = entry.contentRect;
    if (!width || !height) return;
    canvas.width = Math.round(width * 2);
    canvas.height = Math.round(height * 2);
  }).observe(canvas);
  function draw(ms) {
    if (activePanel !== 'characterPanel') return;
    frame = requestAnimationFrame(draw);
    const { width, height } = canvas;
    const { classId, raceId, bodyId, styleCode, look, bloodWeapon } = player;
    const t = reduce.matches ? 1 : ms / 1000,
      award = !close && frontSettings.wings ? wingSigil(progress()) : 0,
      wings = award & 1,
      ranger = classId === 'ranger',
      stature = bodies[raceId]?.[1] || 1;
    // Centre the rig at its feet (local y = 18), leaving room for tall crests, bows and the wingspan.
    const stalker = classId === 'shadowstalker';
    const w = close ? 82 : wings ? 127 : stalker ? 115 : 108;
    const h = close ? 69 : 94;
    const scale = Math.min(width / w, height / (h * stature));
    const u = reduce.matches ? 1 : Math.max(0, Math.min(1, (ms - turnAt) / 240));
    angle = from + (Number(back) - from) * u * u * (3 - 2 * u);
    // The off-hand dagger extends left, while a drawn bow and axe extend right.
    const offset = close || wings ? 0 : stalker ? -8 : (ranger ? 6 : 3) * (1 - angle);
    const center = width * 0.5 - offset * scale;
    const foot = height * 0.5 + scale * (close ? 53 : 40) * stature;
    g.resetTransform();
    g.clearRect(0, 0, width, height);
    g.translate(center, foot - 18 * scale);
    g.scale(scale, scale);
    // Use the same equipped look as the world, without copying mount, hit, dash or spell state.
    const hero = {
      classId,
      raceId,
      bodyId,
      styleCode,
      look,
      bloodWeapon,
      face: (0.5 - angle) * Math.PI,
      posedForPortrait: true,
      portraitStill: close,
      walkCycle: 0,
      walkBlend: 0,
    };
    const aim = ranger ? -0.08 : classId === 'hemomancer' ? 0.26 : -0.52;
    paintHero(g, hero, t, aim * (1 - angle) - 0.83 * angle + 0.035 * Math.sin(t * 3), false, null, award);
  }
  new MutationObserver(() => {
    cancelAnimationFrame(frame);
    if (activePanel === 'characterPanel') frame = requestAnimationFrame(draw);
  }).observe(el('characterPanel'), { attributes: true, attributeFilter: ['style'] });
}
export function setupRibbon() {
  setupPaperDoll();
  el('skillbar').addEventListener('animationend', (e) => {
    if (e.animationName === 'skill-earned') e.target.closest('button')?.classList.remove('justLearned');
  });
  el('bearing').lastElementChild.onclick = () => {
    showTarget(null, pin);
    pin.at = null;
  };
  el('ultimate').onclick = () => queueAction({ type: 'ultimate' });
  el('sworn').onclick = (e) => {
    const b = e.target.closest('button');
    if (b) queueAction({ type: 'focus', index: Number(b.dataset.ally) });
  };
  el('signature').onclick = () => queueAction({ type: signature() ? 'signature' : 'openTalents' });
  el('weaponArt').onclick = () => queueAction({ type: 'weapon' });
  el('quickHeal').onclick = quickHeal;
  el('quickDash').dataset.tip = `Dash · ${DASH.cost} Ember · ${DASH.wait}s`;
  el('quickDash').onclick = () => queueAction({ type: 'dash' });
  el('interactMobile').onclick = () => queueAction({ type: 'interact' });
  el('heroPortrait').dataset.ui = 'characterPanel';
  el('hud').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    b.blur();
    const ui = b.dataset.ui;
    if (!ui || state.dead || state.shopOpen || frontTab || waitingForMenu() || !state.started) return;
    if (ui === 'talents') queueAction({ type: 'openTalents' });
    else togglePanel(ui);
  });
}

function updateCrimsonPanel() {
  const view = el('sworn'),
    c = isHemo() ? crimson() : null;
  view.toggleAttribute('hidden', !isHemo() || !state.started || state.dead);
  if (view.hidden) return;
  const group = team();
  if (!view.firstChild || view.querySelectorAll('button').length !== group.length + 1)
    view.innerHTML =
      '<strong>Blood Energy</strong><small></small>' +
      ['Smart', ...group.map(() => '')]
        .map((n, i) => '<button data-ally="' + (i - 1) + '"><b>' + n + '</b><span></span></button>')
        .join('') +
      '<small></small>';
  const rows = view.querySelectorAll('button'),
    status = view.querySelectorAll('small');
  view.querySelector('strong').textContent = 'Blood Energy · ' + Math.floor(c.affinity) + ' / 100';
  status[0].textContent = mastered() ? 'Mastery ready · Half cost' : 'Mastery · ' + c.casts + ' / 4';
  rows.forEach((btn, i) => {
    const ally = group[i - 1];
    btn.classList.toggle('focus', i - 1 === c.focus);
    const span = btn.querySelector('span');
    if (!i) {
      span.textContent = prettyKey('tab') + ' · cycle';
      return;
    }
    if (!ally) return;
    btn.querySelector('b').textContent = allyName(ally).slice(0, 16);
    btn.title = allyName(ally);
    const blocked = healBlock(ally);
    if (blocked) {
      span.textContent = blocked;
      btn.style.setProperty('--life', '0%');
      return;
    }
    span.textContent =
      ally.hp > 0
        ? Math.ceil(ally.hp) + ' / ' + Math.ceil(ally.max) + (ally.shell ? ' +' + Math.ceil(ally.shell) : '')
        : ally.backAt
          ? 'Down · ' + Math.ceil(ally.backAt - state.time)
          : 'Down';
    btn.style.setProperty('--life', (100 * ally.hp) / ally.max + '%');
  });
  const secs = (n) => Math.ceil(n - state.time) + 's';
  status[1].textContent =
    [
      c.stream && 'Stream ' + secs(c.stream.end),
      c.bond && 'Bond ' + secs(c.bond.end),
      c.bank && 'Stored ' + Math.floor(c.bank.stored) + ' · ' + prettyKey('5') + ' to burst',
      c.eclipse > state.time && 'Eclipse ' + secs(c.eclipse),
    ]
      .filter(Boolean)
      .join(' · ') || 'Aim or select an ally';
}
