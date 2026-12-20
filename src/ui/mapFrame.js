// The small map in its frame (drag its corner for another size, wheel to zoom, click to mark a place) and the atlas on G.
import { dial, phase, cycleLength } from '../world/day.js';
import { NET } from '../core/session.js';
import { showToast } from './hud.js';
import { personById } from '../quests/people.js';
import { prettyKey } from './bindings.js';
import { landName } from '../world/landforms.js';
import { westLanding } from '../render/skybreakChart.js';
import { mountTrails } from './itineraries.js';
import { look, focus, chartKey, survey } from '../core/scout.js';
import { records, showTarget } from './tracker.js';
import { closeFrontPanel, frontSettings, openFrontPanel, persistFrontSettings } from './frontierPanel.js';
import { queueAction } from '../core/actions.js';
import { OVERWORLD_WIDTH, world } from '../core/constants.js';
import { groundY, layerTop } from '../world/layers.js';
import { clamp } from '../core/math.js';
import { player, state } from '../core/state.js';
import { blood } from '../encounters/blood.js';
import { fitView, mapCentre, onMap, paintMap, pin } from '../render/minimap.js';

const frame = document.createElement('div');
let canvas,
  g,
  atlasButton,
  clock,
  far,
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
  const visible = state.started && blood.state !== 'summoning' && !state.dead;
  const display = visible ? 'block' : 'none';
  if (frame.style.display !== display) frame.style.display = display;
  if (!visible || beat++ % 2) return; // 30 times a second is plenty
  size();
  Object.assign(view, focus() || mapCentre(), { scale: ZOOMS[frontSettings.mapZoom ?? 1] });
  fitView(view, canvas.width, canvas.height);
  paintMap(g, canvas.width, canvas.height, view, { small: true });
  const tip='Atlas '+prettyKey('m')+(NET.role === 'solo' || NET.testing ? ' · '+prettyKey('reveal')+' reveal' : '')+' · Space return';
  if (atlasButton.title!==tip) atlasButton.title=tip;
  const time = dial();
  if (clock.textContent !== time) {
    clock.textContent = time;
    clock.title = phase() + ' · ' + cycleLength() + ' min per day';
  }
  // At an intermediate ferry the giver is still on the other shore.
  if (pin.at && !pin.at.task) {
    const goal = (pin.at.giver && personById(pin.at.giver)) || pin.at;
    if (Math.hypot(goal.x - player.x, goal.y - player.y) < 70) pin.at = null;
  }
  const pinned = pin.at && onMap();
  const label = pinned
    ? `◎ ${Math.round(Math.hypot(pin.at.x - player.x, pin.at.y - player.y) / 10)} m`
    : focus()
      ? ''
      : `▲ ${((player.z || 0) / 10).toFixed(1)} m`;
  const title = pinned ? 'Distance to pin' : landName(player.x, player.y) + ' · Ground elevation at your feet';
  if (far.textContent !== label) far.textContent = label;
  if (far.title !== title) {
    far.style.color = pinned ? '' : '#ffe4ac';
    far.title = title;
  }
}
const zoomBy = (n) => {
  frontSettings.mapZoom = clamp((frontSettings.mapZoom ?? 1) + n, 0, ZOOMS.length - 1);
  persistFrontSettings();
};
const placeAt = (e, el, v) => {
  const r = el.getBoundingClientRect();
  return {
    x: v.x + ((e.clientX - r.left) * (el.width / r.width) - el.width / 2) / v.scale,
    y: v.y + ((e.clientY - r.top) * (el.height / r.height) - el.height / 2) / v.scale,
  };
};

function jumpTo(at) {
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
  Object.assign(atlas, { x: p.x, y: groundY(p.y), scale: 0.15, zoom: null, chart: chartKey() });
}
export function mountAtlas(el, travel) {
  if (el.querySelector('.mapReset'))
    el.querySelector('.mapReset').onclick = () => {
      Object.assign(atlas, mapCentre(), { scale: 0, zoom: null });
      moved = true;
    };
  const c = el.querySelector('canvas'),
    tip = el.querySelector('.mapTip'),
    gg = c.getContext('2d');
  // As tall as the map's own shape asks, as long as the window has the room.
  c.width = Math.round(c.clientWidth || 840);
  c.height = Math.round(Math.min(c.width * (world.h / OVERWORLD_WIDTH), Math.max(330, innerHeight - 370)));
  if (!atlas.scale || (atlas.chart && atlas.chart !== chartKey())) Object.assign(atlas, mapCentre(), { scale: 0.113 });
  if (atlas.chart !== chartKey()) delete atlas.previous;
  if (globalThis.__eastTest && !atlas.chart && chartKey() === 'ground' && player.x > 48000) {
    // Start at the eastern coast, preserving pan, zoom, the fog toggle and Full Map thereafter.
    atlas.previous = { ...mapCentre(), scale: 0.113 };
    Object.assign(atlas, { x: 63100, y: 16300, scale: c.height / 30300 });
  }
  atlas.chart = chartKey();
  atlas.zoom = null;
  // Every frame while it moves, otherwise a few times a second (the pin and the people on it are alive).
  let moved = true,
    paintedAt = 0;
  const paint = (now) => {
    if (!c.isConnected) return;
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
    if (!moved && !atlas.zoom && now - paintedAt < 120) return;
    moved = false;
    paintedAt = now;
    if (atlas.zoom) glide();
    fitView(atlas, c.width, c.height);
    atlas.shown = paintMap(gg, c.width, c.height, atlas, { names: true });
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
  let drag = null;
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
    return atlas.shown.filter((s) => Math.hypot(s.x - x, s.y - y) < 13).sort((a, b) => !!b.waypoint - !!a.waypoint)[0];
  };
  c.onwheel = (e) => {
    e.preventDefault();
    const r = c.getBoundingClientRect(),
      wanted = { x: atlas.x, y: atlas.y, scale: (atlas.zoom?.scale ?? atlas.scale) * (e.deltaY < 0 ? 1.25 : 0.8) };
    atlas.zoom = {
      scale: fitView(wanted, c.width, c.height).scale,
      px: (e.clientX - r.left) * (c.width / r.width) - c.width / 2,
      py: (e.clientY - r.top) * (c.height / r.height) - c.height / 2,
    };
  };
  c.onpointerdown = (e) => {
    if (e.button !== 0) return;
    drag = { x: e.clientX, y: e.clientY, moved: false, jump: e.shiftKey };
    c.setPointerCapture(e.pointerId);
  };
  c.onpointermove = (e) => {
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
    c.style.cursor = e.shiftKey ? 'crosshair' : s?.waypoint || s?.task ? 'pointer' : 'grab';
    if (s || e.shiftKey) {
      const r = el.getBoundingClientRect();
      const to = placeAt(e, c, atlas);
      tip.textContent = e.shiftKey
        ? NET.role !== 'solo' && !NET.testing ? 'Room testing is off' : 'Jump · ' + Math.round(to.x) + ' / ' + Math.round(to.y)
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
    if (!d || d.moved || e.button !== 0) return;
    if (d.jump && atlas.scale > 0) return jumpTo(placeAt(e, c, atlas));
    const s = under(e);
    if (s?.task)
      showTarget(
        records().find((r) => r.q.id === s.task),
        pin,
      );
    else if (s?.waypoint) travel(s.waypoint);
    else
      pin.at =
        pin.at && Math.hypot(pin.at.x - placeAt(e, c, atlas).x, groundY(pin.at.y) - placeAt(e, c, atlas).y) < 400
          ? null
          : { ...placeAt(e, c, atlas), y: placeAt(e, c, atlas).y + layerTop(player.y) };
  };
}
// Runs once at startup, called by main.js.
export function setupMapFrame() {
  frame.id = 'mapFrame';
  frame.innerHTML =
    '<canvas></canvas><i class="grip" title="Drag for another size"></i><div class="mapButtons"><button data-z="-1" title="Closer">＋</button><button data-z="1" title="Further away">－</button><button data-atlas="1" title="Atlas M · Shift+M reveal · Space return">◱</button></div><span class="pinned"></span><time class="dial"></time>';
  document.getElementById('hud').append(frame);
  frame.append(document.getElementById('damageMeter'));
  canvas = frame.querySelector('canvas');
  atlasButton = frame.querySelector('[data-atlas]');
  clock = frame.querySelector('.dial');
  far = frame.querySelector('.pinned');
  g = canvas.getContext('2d');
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
    const at = placeAt(e, canvas, view);
    if (e.shiftKey && e.button === 0) {
      e.preventDefault();
      e.stopPropagation();
      return jumpTo(at);
    }
    if (!['ground', 'sky', 'deep', 'tide'].includes(chartKey())) return;
    if (e.button === 2) queueAction({ type: 'moveTo', x: at.x, y: at.y + layerTop(player.y) });
    else if (e.button === 0) {
      look(at);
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
    grip.onpointerup = () => {
      grip.onpointermove = null;
      persistFrontSettings();
    };
  });
}
