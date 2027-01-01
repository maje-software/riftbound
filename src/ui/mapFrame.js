// The local minimap, scouting gestures, and atlas navigation across both continents.
import { belowDaylight } from '../world/air.js';
import { updateSignal } from './signal.js';
import { surfaceKey, projectCoast, unprojectCoast, fitSurface, worldChart } from '../render/worldChart.js';
import { statePlan } from '../render/stateCharts.js';
import { west, westChart } from '../world/tide.js';
import { dial } from '../world/day.js';
import { stillContext } from '../render/canvas.js';
import { NET } from '../core/session.js';
import { showToast } from './hud.js';
import { personById } from '../quests/people.js';
import { prettyKey } from './bindings.js';
import { landName } from '../world/landforms.js';
import { westLanding } from '../render/skybreakChart.js';
import { mountTrails } from './itineraries.js';
import { look, focus, chartKey, survey } from '../core/scout.js';
import { chartTarget, records, showTarget } from './tracker.js';
import { closeFrontPanel, openFrontPanel, renderFrontPanel } from './frontierPanel.js';
import { queueAction } from '../core/actions.js';
import { OVERWORLD_WIDTH, world } from '../core/constants.js';
import { groundY, layerTop } from '../world/layers.js';
import { clamp } from '../core/math.js';
import { player, state } from '../core/state.js';
import { blood } from '../encounters/blood.js';
import { fitView, mapCentre, onAtlas, onMap, paintMap, pin } from '../render/minimap.js';
import { chartWalk, saveWalk } from '../render/survey.js';
import { frontSettings, persistFrontSettings, persistSoon } from '../save/settings.js';

const frame = document.createElement('div');
let canvas,
  g,
  beat = 0;
const view = { x: 0, y: 0, scale: 0.05 };
const width = () => clamp(frontSettings.mapSize || 250, 150, Math.min(620, innerWidth * 0.6));
function size() {
  const w = Math.round(width()),
    h = Math.round(w * 0.68);
  if (canvas.width !== w) {
    canvas.width = w;
    canvas.height = h;
  }
}
// Steps of the zoom, from close by to the whole world.
const ZOOMS = [0.16, 0.1, 0.06, 0.035, 0.02, 0];
export function mapFrame() {
  updateSignal();
  frame.style.display = state.started && blood.state !== 'summoning' && !state.dead ? '' : 'none';
  if (frame.style.display === 'none') return;
  chartWalk();
  const chart = chartKey();
  if (view.chart === chart && beat++ % 2) return;
  if (view.chart !== chart) canvas.setAttribute('aria-label', chart === 'deep' ? 'Underroads minimap' : 'Minimap');
  view.chart = chart; // redraw immediately on a layer change, even while the rest of the HUD is throttled
  size();
  Object.assign(view, focus() || mapCentre(), { scale: ZOOMS[frontSettings.mapZoom ?? 1] });
  fitView(view, canvas.width, canvas.height);
  paintMap(g, canvas.width, canvas.height, view, { small: true });
  const atlasButton = frame.querySelector('[data-atlas]');
  const tip =
    'Atlas ' +
    prettyKey('m') +
    (NET.role === 'solo' || NET.testing ? ' · ' + prettyKey('reveal') + ' reveal' : '') +
    ' · ' +
    prettyKey(' ') +
    ' return';
  if (atlasButton.title !== tip) atlasButton.title = tip;
  const clock = frame.querySelector('.dial');
  const time = dial();
  if (clock.textContent !== time) clock.textContent = time;
  const far = frame.querySelector('.pinned');
  // At an intermediate ferry the giver is still on the other shore.
  if (pin.at && !pin.at.task && !pin.at.signal) {
    const goal = (pin.at.giver && personById(pin.at.giver)) || pin.at;
    if (Math.hypot(goal.x - player.x, goal.y - player.y) < 70) pin.at = null;
  }
  const cross = pin.at && surfaceKey(chart) && !onMap() && onAtlas(pin.at);
  const target = cross ? chartTarget(pin.at) : pin.at;
  const pinned = target && (cross || onMap());
  const reading = pinned
    ? `◎ ${Math.round(Math.hypot(target.x - player.x, target.y - player.y) / 10)} m`
    : focus()
      ? ''
      : chart === 'deep'
        ? `▼ ${(belowDaylight(player) / 10).toFixed(1)} m`
        : `▲ ${((player.z || 0) / 10).toFixed(1)} m`;
  if (far.textContent !== reading) {
    far.textContent = reading;
    far.style.color = pinned ? '' : '#ffe4ac';
  }
  pinTitle = pinned ? (cross ? target.name : 'Distance to pin') : '';
}
let pinTitle = ''; // what the distance is to, or empty while the height is shown
const zoomBy = (n) => {
  frontSettings.mapZoom = clamp((frontSettings.mapZoom ?? 1) + n, 0, ZOOMS.length - 1);
  persistSoon();
};
const placeAt = (e, el, v) => {
  const r = el.getBoundingClientRect();
  const at = {
    x: v.x + ((e.clientX - r.left) * (el.width / r.width) - el.width / 2) / v.scale,
    y: v.y + ((e.clientY - r.top) * (el.height / r.height) - el.height / 2) / v.scale,
  };
  return v.shores ? unprojectCoast(at) : at;
};

function validAtlasPoint(at) {
  return (
    at.x >= 0 &&
    at.y >= 0 &&
    ((at.x < OVERWORLD_WIDTH && at.y <= world.h) ||
      (at.x >= westChart.left && at.x <= westChart.right && at.y <= westChart.bottom))
  );
}
function jumpTo(at) {
  if (surfaceKey(chartKey()) && !validAtlasPoint(at)) return showToast('NO SAFE LANDING IN OPEN WATER');
  if (NET.role !== 'solo' && !NET.testing) return showToast('ROOM TESTING IS OFF');
  closeFrontPanel();
  survey.focus = null;
  queueAction({ type: 'mapJump', chart: chartKey(), x: at.x, y: at.y });
  atlas.scale = 0;
  atlas.zoom = null;
  delete atlas.previous;
}
// ---- The atlas: the same map, large. Drag to move, wheel to zoom, click a diamond to travel --------------------------------
const atlas = { x: 0, y: 0, scale: 0, shown: [], zoom: null }; // zoom: where the wheel is taking us { scale, px, py }
export function focusAtlas(p) {
  if (!onAtlas(p)) {
    showToast('OBJECTIVE ON ANOTHER MAP');
    p = player;
  }
  const chart = chartKey(),
    shores = surfaceKey(chart);
  // A previous reveal remembers the old projection. An explicit quest or
  // landmark focus must never restore its coordinates on a different chart.
  if (!survey.debug || atlas.chart !== chart) delete atlas.previous;
  const at = shores ? projectCoast(p) : { x: p.x, y: groundY(p.y) };
  Object.assign(atlas, at, { scale: 0.15, zoom: null, chart, shores });
}
export function mountAtlas(el, travel) {
  if (el.querySelector('.mapReset'))
    el.querySelector('.mapReset').onclick = () => {
      Object.assign(atlas, mapCentre(), { scale: 0, zoom: null });
      moved = true;
    };
  const c = el.querySelector('canvas'),
    tip = el.querySelector('.mapTip'),
    gg = stillContext(c);
  // As tall as the map's own shape asks, as long as the window has the room.
  c.width = Math.round(c.clientWidth || 840);
  // In short landscape the book has one row of tabs. Fit the chart and its shore controls below them.
  const room =
    innerHeight <= 480 && innerWidth >= 530 ? Math.max(132, innerHeight * 0.88 - 118) : Math.max(330, innerHeight - 370);
  c.height = Math.round(Math.min(c.width * (world.h / OVERWORLD_WIDTH), room));
  atlas.shown = [];
  atlas.shores = surfaceKey(chartKey());
  const plan = statePlan(chartKey());
  const fit = atlas.shores ? fitSurface : fitView;
  // Several decks and their districts share the same pocket. Refit after a lift or district door opens.
  const floorChanged = plan?.id === 'helix' && atlas.floor !== plan.key;
  if (!atlas.scale || floorChanged || (atlas.chart && atlas.chart !== chartKey()))
    Object.assign(atlas, mapCentre(), { scale: atlas.shores || plan || chartKey() === 'aerie' ? 0 : 0.113 });
  if (floorChanged || atlas.chart !== chartKey()) delete atlas.previous;
  atlas.floor = plan?.key;
  atlas.chart = chartKey();
  atlas.zoom = null;
  // Every frame while it moves, otherwise a few times a second (the pin and the people on it are alive).
  let moved = true,
    paintedAt = 0,
    lastTime = 0,
    edge = null,
    drag = null;
  const reset = el.querySelector('.mapReset');
  reset.title = atlas.shores ? 'Show both continents' : 'Show full map';
  if (atlas.shores) {
    const nav = document.createElement('div');
    nav.className = 'chartShores';
    const add = (title, action) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = title;
      b.onclick = () => {
        edge = null;
        tip.style.display = 'none';
        action();
        moved = true;
        b.blur();
      };
      nav.appendChild(b);
    };
    add('Here', () => focusAtlas(player));
    add('Vesperra', () =>
      Object.assign(atlas, projectCoast({ x: west + 9300, y: 12800 }), {
        scale: Math.min(c.width / 23100, c.height / 16100),
        zoom: null,
      }),
    );
    add('Mainland', () =>
      Object.assign(atlas, {
        x: OVERWORLD_WIDTH * 0.5,
        y: world.h * 0.5,
        scale: Math.min(c.width / OVERWORLD_WIDTH, c.height / world.h) * 0.96,
        zoom: null,
      }),
    );
    reset.before(nav);
    nav.append(reset);
  }
  let notice;
  if (atlas.shores) {
    notice = document.createElement('div');
    notice.className = 'chartNotice';
    el.append(notice);
    const flip = () => {
      const label =
        NET.role !== 'solo' && !NET.testing
          ? 'Room testing is off'
          : prettyKey('reveal') + (survey.debug ? ' · Full reveal on' : ' · Reveal map');
      if (notice.textContent !== label) notice.textContent = label;
    };
    flip();
    notice.sync = flip;
  }
  const pan = (now) => {
    const elapsed = Math.min(0.042, (now - lastTime) / 1000);
    lastTime = now;
    if (
      !edge ||
      !atlas.scale || // a reveal that begins or ends now: fit() is about to choose the scale
      drag ||
      atlas.zoom ||
      !document.hasFocus() ||
      document.hidden ||
      now < edge.start ||
      frontSettings.edgeScroll === false
    )
      return;
    const distance = (elapsed * Math.min(c.width * 0.64, 610) * (frontSettings.panSpeed || 760)) / 760 / atlas.scale;
    atlas.x += edge.x * distance;
    atlas.y += edge.y * distance;
    moved = true;
    tip.style.display = 'none';
  };
  const paint = (now) => {
    if (!c.isConnected || !c.getClientRects().length) return;
    // Online play continues with the map open. Replace the projection and its
    // controls in one pass when a transfer arrives from the host.
    if (atlas.chart !== chartKey() || (atlas.chart === 'helix' && statePlan('helix').key !== atlas.floor))
      return renderFrontPanel();
    requestAnimationFrame(paint);
    if (survey.debug && !atlas.previous) {
      atlas.previous = { x: atlas.x, y: atlas.y, scale: atlas.scale };
      Object.assign(atlas, mapCentre(), { scale: 0, zoom: null });
      moved = true;
    } else if (!survey.debug && atlas.previous) {
      Object.assign(atlas, atlas.previous, { zoom: null });
      delete atlas.previous;
      moved = true;
    }
    pan(now);
    if (!moved && !atlas.zoom && now - paintedAt < 120) return;
    moved = false;
    paintedAt = now;
    if (atlas.zoom) glide();
    fit(atlas, c.width, c.height);
    notice?.sync();
    atlas.shown = atlas.shores
      ? worldChart(gg, c.width, c.height, atlas, paintMap)
      : paintMap(gg, c.width, c.height, atlas, { names: true });
  };
  // One step towards the zoom that the wheel asked for; the place under the pointer stays where it is.
  const glide = () => {
    const z = atlas.zoom,
      near = Math.abs(z.scale / atlas.scale - 1) < 0.01,
      before = atlas.scale;
    atlas.scale = near ? z.scale : before + (z.scale - before) * 0.3;
    atlas.x += z.px * (1 / before - 1 / atlas.scale);
    atlas.y += z.py * (1 / before - 1 / atlas.scale);
    if (near) atlas.zoom = null;
  };
  requestAnimationFrame(paint);
  mountTrails(el, chartKey(), (target) => {
    showTarget(null, pin);
    pin.at = target;
    focusAtlas(target);
    // Keep the landing centred even when the map's east edge would clamp the camera to the causeway.
    if (target.x === westLanding.x && target.y === westLanding.y)
      atlas.scale = Math.max(atlas.scale, c.width / (2 * (OVERWORLD_WIDTH - target.x - 40)));
    moved = true;
  });
  const under = (e) => {
    const r = c.getBoundingClientRect(),
      x = (e.clientX - r.left) * (c.width / r.width),
      y = (e.clientY - r.top) * (c.height / r.height);
    return atlas.shown
      .filter((s) => Math.hypot(s.x - x, s.y - y) < 13)
      .sort(
        (a, b) =>
          Number((b.expedition && Math.hypot(b.x - x, b.y - y) < 9) || false) -
            Number((a.expedition && Math.hypot(a.x - x, a.y - y) < 9) || false) ||
          !!b.ferry - !!a.ferry ||
          !!b.waypoint - !!a.waypoint ||
          !!b.task - !!a.task ||
          Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y),
      )[0];
  };
  c.onwheel = (e) => {
    e.preventDefault();
    edge = null;
    tip.style.display = 'none';
    const r = c.getBoundingClientRect(),
      wanted = { x: atlas.x, y: atlas.y, scale: (atlas.zoom?.scale ?? atlas.scale) * (e.deltaY < 0 ? 1.25 : 0.8) };
    atlas.zoom = {
      scale: fit(wanted, c.width, c.height).scale,
      px: (e.clientX - r.left) * (c.width / r.width) - c.width / 2,
      py: (e.clientY - r.top) * (c.height / r.height) - c.height / 2,
    };
  };
  c.onpointerdown = (e) => {
    if (e.button !== 0) return;
    edge = null;
    atlas.zoom = null;
    drag = { x: e.clientX, y: e.clientY, moved: false, jump: e.shiftKey };
    c.setPointerCapture(e.pointerId);
  };
  c.onpointerleave = () => {
    edge = null;
    tip.style.display = 'none';
  };
  c.onpointermove = (e) => {
    if (!drag && e.pointerType === 'mouse' && !e.shiftKey) {
      const r = c.getBoundingClientRect();
      const speed = (v, l) => (v < 24 ? -(((24 - v) / 24) ** 2) : v > l - 24 ? ((v - l + 24) / 24) ** 2 : 0);
      const x = speed(e.clientX - r.left, r.width),
        y = speed(e.clientY - r.top, r.height);
      edge = x || y ? { x, y, start: edge?.start ?? performance.now() + 180 } : null;
    } else edge = null;
    if (drag) {
      const dx = e.clientX - drag.x,
        dy = e.clientY - drag.y;
      if (Math.abs(dx) + Math.abs(dy) > 4) drag.moved = true;
      if (drag.moved) {
        const k = c.width / c.getBoundingClientRect().width / atlas.scale;
        atlas.x -= dx * k;
        atlas.y -= dy * k;
        Object.assign(drag, { x: e.clientX, y: e.clientY });
        moved = true;
      }
    }
    const s = under(e);
    tip.style.display = e.shiftKey || s ? 'block' : 'none';
    c.style.cursor = e.shiftKey ? 'crosshair' : s?.waypoint || s?.task || s?.ferry || s?.camp || s?.landmark ? 'pointer' : 'grab';
    if (s || e.shiftKey) {
      const r = el.getBoundingClientRect();
      const to = placeAt(e, c, atlas);
      tip.textContent = e.shiftKey
        ? NET.role !== 'solo' && !NET.testing
          ? 'Room testing is off'
          : 'Jump · ' + Math.round(to.x) + ' / ' + Math.round(to.y)
        : s.name + (s.waypoint ? ' · click to travel' : '');
      tip.style.left = Math.max(0, Math.min(e.clientX - r.left + 14, r.width - tip.offsetWidth - 9)) + 'px';
      tip.style.top = Math.max(0, Math.min(e.clientY - r.top + 12, r.height - tip.offsetHeight - 9)) + 'px';
    }
  };
  c.onpointercancel = () => {
    drag = null;
  };
  c.onpointerup = (e) => {
    const d = drag;
    drag = null;
    if (!d || d.moved || e.button !== 0 || atlas.chart !== chartKey()) return;
    if (d.jump && atlas.scale > 0) return jumpTo(placeAt(e, c, atlas));
    const s = under(e);
    if (s?.ferry) {
      showTarget(null, pin);
      pin.at = s.ferry;
      moved = true;
    } else if (s?.camp || s?.landmark) {
      showTarget(null, pin);
      const { x, y } = s.camp || s.landmark;
      pin.at = pin.at?.x === x && pin.at?.y === y ? null : { x, y, name: s.name };
      moved = true;
    } else if (s?.task)
      showTarget(
        records().find((r) => r.q.id === s.task),
        pin,
      );
    else if (s?.waypoint) travel(s.waypoint);
    else if (plan && !onAtlas(placeAt(e, c, atlas))) return;
    else if (!atlas.shores || validAtlasPoint(placeAt(e, c, atlas)))
      pin.at =
        pin.at &&
        onAtlas(pin.at) &&
        Math.hypot(pin.at.x - placeAt(e, c, atlas).x, groundY(pin.at.y) - placeAt(e, c, atlas).y) < 400
          ? null
          : { ...placeAt(e, c, atlas), y: placeAt(e, c, atlas).y + layerTop(player.y) };
  };
}
// Runs once at startup, called by main.js.
export function setupMapFrame() {
  frame.id = 'mapFrame';
  frame.innerHTML =
    '<canvas></canvas><i class="grip" title="Drag for another size"></i><div class="mapButtons"><button data-z="-1" title="Closer">＋</button><button data-z="1" title="Further away">－</button><button data-atlas="1" title="Atlas">◱</button></div><span class="pinned"></span><time class="dial"></time>';
  document.getElementById('hud').append(frame);
  frame.append(document.getElementById('damageMeter'));
  canvas = frame.querySelector('canvas');
  g = stillContext(canvas);
  frame.querySelector('.pinned').addEventListener('pointerenter', (e) => {
    e.target.title = pinTitle || landName(player.x, player.y) + ' · Ground elevation at your feet';
  });
  addEventListener('pagehide', saveWalk);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) saveWalk();
  });
  frame.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b?.dataset.z) zoomBy(Number(b.dataset.z));
    if (b?.dataset.atlas) openFrontPanel('map');
    b?.blur();
  });
  frame.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      zoomBy(Math.sign(e.deltaY));
    },
    { passive: false },
  );
  frame.addEventListener('contextmenu', (e) => e.preventDefault());
  // Left click scouts; right click walks there, as on the field.
  canvas.addEventListener('pointerdown', (e) => {
    if (view.chart !== chartKey()) return;
    const at = placeAt(e, canvas, view);
    if (e.shiftKey && e.button === 0) {
      e.preventDefault();
      e.stopPropagation();
      return jumpTo(at);
    }
    const plan = statePlan(chartKey());
    if (!plan && !['ground', 'sky', 'deep', 'tide'].includes(chartKey())) return;
    if (e.button === 2) queueAction({ type: 'moveTo', x: at.x, y: at.y + layerTop(player.y) });
    else if (e.button === 0) {
      look(at, plan?.bounds);
      e.preventDefault();
      e.stopPropagation();
    }
  });
  const grip = frame.querySelector('.grip');
  grip.addEventListener('pointerdown', (e) => {
    const from = { x: e.clientX, y: e.clientY, w: width() };
    grip.setPointerCapture(e.pointerId);
    grip.onpointermove = (m) =>
      (frontSettings.mapSize = clamp(from.w + Math.max(from.x - m.clientX, (from.y - m.clientY) / 0.68), 150, 620));
    // Also after a cancelled drag, or when another window took the pointer.
    grip.onlostpointercapture = () => {
      grip.onpointermove = null;
      persistFrontSettings();
    };
  });
}
