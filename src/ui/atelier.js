// Live character creation. The preview and ancestry portraits use the same rigs as the adventure.
import './atelier.css';
import './campChoice.css';
import { gear } from '../core/state.js';
import { CLASS_DEFS, RACE_DEFS, BODY_DEFS, validClass, validRace, validBody } from '../player/classes.js';
import { part, alter, hues, styleCount, swatches, validStyle } from '../player/appearance.js';
import { treesOf } from '../player/talentTrees.js';
import { paintHero } from '../render/hero.js';
import { bodies } from '../render/ancestry.js';
import { emblem, medallion } from './medallions.js';
import { statLine } from '../items/attributes.js';
const button = (attrs, content) => '<button type="button" ' + attrs + '>' + content + '</button>';
// '+5 Health · +2% Critical chance': what a race adds to every hero of it.
const gifts = (r) => statLine({ vitality: r.hp, attack: r.atk, defense: r.def, crit: r.crit });
const kin = (r) => r.desc + ' · ' + gifts(r) + ' · Home: ' + r.land;
const option = (key, list) =>
  Object.entries(list)
    .map(([id, d]) =>
      button(
        'data-' + key + '="' + id + '" title="' + (d.home ? kin(d) : d.desc || d.name) + '"',
        (key === 'body' ? '' : '<i aria-hidden="true"></i>') + '<span>' + d.name + '</span>',
      ),
    )
    .join('');
const arrow = (key, dir) =>
  button(
    'data-step="' + key + '" data-dir="' + dir + '" aria-label="' + (dir === 1 ? 'Next ' : 'Previous ') + key + '"',
    dir === 1 ? '›' : '‹',
  );
const cycle = (key, title) =>
  '<div class="loomCycle"><span>' +
  title +
  '</span><div>' +
  arrow(key, -1) +
  '<strong aria-live="polite" data-read="' +
  key +
  '"></strong>' +
  arrow(key, 1) +
  '</div></div>';
const swatch = (key, title) =>
  '<div class="loomPaint"><span>' +
  title +
  '</span><div role="group" aria-label="' +
  title +
  '">' +
  hues[key]
    .map((name, n) =>
      button('data-paint="' + key + '" data-tone="' + n + '" title="' + name + '" aria-label="' + title + ' ' + name + '"', ''),
    )
    .join('') +
  '</div></div>';
const markup = () => `
  <div class="loomPath" aria-label="Character creation steps">
    <span data-page="origin"><i>1</i>Origin</span>
    <span data-page="appearance"><i>2</i>Appearance</span>
  </div>
  <section class="loomSide lineage" aria-label="Choose a race and class">
    <h2>Race</h2>
    <div class="loomCards" role="group" aria-label="Race">${option('race', RACE_DEFS)}</div>
    <div class="raceGifts"></div>
    <h2>Class</h2>
    <div class="loomCards" role="group" aria-label="Class">${option('class', CLASS_DEFS)}</div>
    <div class="specialties"></div>
  </section>
  <section class="mannequin">
    <div class="loomHeadline"><div class="loomCalling"></div><strong aria-live="polite"></strong></div>
    <canvas class="turntable" width="840" height="708" aria-label="Drag to turn your hero"></canvas>
    <div class="orbit">
      ${button('data-turn="-1" aria-label="Turn left"', '↶')}
      ${button('data-walk aria-pressed="false"', 'Walk')}
      ${button('data-turn="1" aria-label="Turn right"', '↷')}
    </div>
    <div class="heroDetails">
      <div class="careerGifts"></div>
      <div class="where"></div>
      <div class="campChoice" role="group" aria-label="Starting camp" hidden>
        <button type="button" data-camp="party"><small>Host’s camp</small><b></b></button>
        <button type="button" data-camp="own"><small>My homeland</small><b></b></button>
      </div>
    </div>
    <button id="watchPrologue" type="button">▷ Prologue</button>
  </section>
  <section class="loomSide tailor" aria-label="Customise your appearance" hidden>
    <h2>Appearance</h2>
    <div class="silhouette" role="group" aria-label="Body">${option('body', BODY_DEFS)}</div>
    ${swatch('skin', 'Skin')}${cycle('cut', 'Hairstyle')}${swatch('hair', 'Hair')}${swatch('eye', 'Eyes')}${cycle('mark', 'Marking')}${swatch('dye', 'Tabard')}
    <div class="loomActions">${button('data-roll title="Randomise appearance"', 'Randomise')}${button('data-reset title="Restore original appearance"', 'Reset')}</div>
  </section>`;
function pedestal(g, time, accent) {
  // Inlaid stone disc, brass bindings and a chain of glass lights.
  g.save();
  g.translate(0, 108);
  g.scale(1, 0.25);
  const halo = g.createRadialGradient(0, 0, 74, 0, 0, 191);
  halo.addColorStop(0, accent + 'b8');
  halo.addColorStop(1, accent + '00');
  g.fillStyle = halo;
  g.fillRect(-200, -200, 400, 400);
  const disc = (y, r, color) => {
    g.beginPath();
    g.arc(0, y, r, 0, Math.PI * 2);
    g.fillStyle = color;
    g.fill();
  };
  disc(34, 150, '#070c15');
  disc(29, 149, '#c28f42');
  disc(25, 149, '#151d2d');
  disc(14, 148, '#0e1620');
  disc(5, 151, '#110e16');
  disc(0, 150, '#f9dba5');
  disc(0, 146, '#573422');
  disc(0, 143, '#263345');
  disc(0, 132, '#091828');
  disc(0, 127, '#c28d47');
  disc(0, 123, '#1a2534');
  g.save();
  for (let n = 0; n < 16; n++) {
    g.rotate(Math.PI / 8);
    g.fillStyle = n % 4 === 0 ? '#ffedb7' : '#e5bb7566';
    g.beginPath();
    g.moveTo(-12, 134);
    g.lineTo(0, 143);
    g.lineTo(12, 134);
    g.lineTo(0, 137);
    g.fill();
    g.fillStyle = accent;
    g.fillRect(-2.2, 111, 4.4, 8);
  }
  g.restore();
  const floor = g.createRadialGradient(-10, -25, 0, 0, 0, 122);
  floor.addColorStop(0, '#6c7b88');
  floor.addColorStop(0.74, '#36455b');
  floor.addColorStop(1, accent + '48');
  disc(0, 108, accent + 'dd');
  disc(0, 104, floor);
  g.beginPath();
  g.ellipse(0, 0, 78, 44, 0, 0, Math.PI * 2);
  g.fillStyle = '#03061299';
  g.fill();
  g.restore();
  // A few rising sparks tie the 2D figure to the portal looping in the distance.
  for (let i = 0; i < 22; i++) {
    const age = (i * 0.702 + time * 0.17) % 1;
    g.globalAlpha = 0.72 * Math.sin(Math.PI * age);
    g.fillStyle = i % 2 ? accent : '#ffeaae';
    g.fillRect((i % 2 ? 1 : -1) * (53 + i * 4 + Math.sin(i * 57 + time) * 9), 88 - age * 210, (i % 3) + 1, (i % 3) + 2);
  }
  g.globalAlpha = 1;
}
export function setupAtelier(root, profile, save) {
  const overlay = document.getElementById('overlay');
  overlay.classList.add('atForge');
  root.innerHTML = markup();
  const query = (s) => root.querySelector(s);
  const start = document.getElementById('start'),
    resume = document.getElementById('savedHeroes'),
    name = document.getElementById('playerName');
  // Move the existing Play button, keeping the lobby's network state and event handlers intact.
  const actions = document.createElement('div');
  actions.className = 'heroActions';
  actions.innerHTML =
    button('id="acceptOrigin" aria-label="Accept race and class"', 'Accept') +
    button('id="backOrigin" class="secondary"', 'Back');
  start.before(actions);
  actions.append(start);
  const accept = actions.querySelector('#acceptOrigin'),
    back = actions.querySelector('#backOrigin');
  if (resume) {
    accept.textContent = 'Create new hero';
    accept.classList.add('secondary');
    accept.setAttribute('aria-label', 'Create new hero');
  }
  const stage = query('.turntable'),
    g = stage.getContext('2d');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let facing = 1.15,
    resumed = null,
    savedLook = null, // { bodyId, styleCode } of a resumed hero, for Reset
    walking = false,
    grabbed = null,
    idle = 0;
  const model = { walkBlend: 0, walkCycle: 0, look: { cloak: gear.cloak }, posedForPortrait: true };
  // Keep one model and one profile while moving between panels. Hidden controls also leave the tab order.
  function showPage(editing, focus = false) {
    const page = editing ? 'appearance' : 'origin';
    overlay.dataset.creation = page;
    query('.lineage').hidden = editing;
    query('.tailor').hidden = !editing;
    for (const step of root.querySelectorAll('[data-page]'))
      step.setAttribute('aria-current', step.dataset.page === page ? 'step' : 'false');
    accept.hidden = editing;
    back.hidden = start.hidden = !editing;
    if (resume) {
      resume.hidden = editing;
      document.getElementById('hostBtn').textContent = !editing ? 'Host saved hero' : resumed ? 'Host this hero' : 'Host new hero';
    }
    const saves = document.querySelector('.titleSaves');
    if (saves) saves.hidden = editing;
    if (focus) {
      const heading = query(editing ? '.tailor h2' : '.lineage h2');
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
      overlay.scrollTop = 0;
    }
  }
  accept.onclick = () => showPage(true, true);
  function cancelWait() {
    if (!profile.waitingForCamp) return;
    profile.waitingForCamp = false;
    start.textContent = 'ENTER THE HOLLOW';
  }
  back.onclick = () => {
    cancelWait();
    if (resumed) location.href = resumed.visitor ? location.href : location.pathname;
    else showPage(false, true);
  };
  name.addEventListener('keydown', (e) => {
    if (e.repeat || e.isComposing) return;
    if (e.key === 'Enter') (accept.hidden ? start : accept).click();
    if (e.key === 'Escape' && !back.hidden) back.click();
  });
  let partyHome;
  let together = true;
  function showCamp(ancestry) {
    const choice = query('.campChoice');
    const canJoin = partyHome && !resumed;
    profile.camp = canJoin && together ? partyHome.home : undefined;
    const different = canJoin && partyHome.home !== ancestry.home;
    choice.hidden = !different;
    const label = resumed ? 'Homeland' : different ? 'Choose a starting camp' : canJoin ? 'Host’s camp' : 'Starting lands';
    query('.where').innerHTML = '<span>' + label + '</span>' + (different ? '' : ancestry.land);
    if (!different) return;
    for (const b of choice.querySelectorAll('button')) {
      const host = b.dataset.camp === 'party';
      b.querySelector('b').textContent = host ? partyHome.land : ancestry.land;
      b.setAttribute('aria-pressed', host === together);
    }
  }
  root.addEventListener('partyCamp', ({ detail }) => {
    partyHome = detail === 'pending' ? { home: detail, land: 'Choosing…' } : Object.values(RACE_DEFS).find((r) => r.home === detail);
    showCamp(RACE_DEFS[profile.raceId]);
    if (profile.waitingForCamp && profile.camp !== 'pending') {
      cancelWait();
      // Finish the snapshot before sending the guest's confirmed character choice.
      queueMicrotask(() => start.click());
    }
  });
  function refresh() {
    const { classId: id, raceId: race, styleCode, bodyId } = profile;
    const job = CLASS_DEFS[id],
      ancestry = RACE_DEFS[race],
      palette = swatches(race);
    for (const b of root.querySelectorAll('[data-race]')) {
      medallion(b.querySelector('i'), { ...profile, raceId: b.dataset.race }, id);
      b.setAttribute('aria-pressed', b.dataset.race === race);
    }
    for (const b of root.querySelectorAll('[data-class]')) {
      b.querySelector('i').style.background = emblem(0, b.dataset.class) + ' center/cover';
      b.setAttribute('aria-pressed', b.dataset.class === id);
    }
    for (const b of root.querySelectorAll('[data-body]')) b.setAttribute('aria-pressed', b.dataset.body === bodyId);
    for (const b of root.querySelectorAll('[data-paint]')) {
      const { paint: key, tone } = b.dataset;
      b.style.setProperty('--dye', palette[key][+tone]);
      b.setAttribute('aria-pressed', part(styleCode, key) === +tone);
    }
    for (const b of root.querySelectorAll('[data-read]'))
      b.textContent = palette[b.dataset.read][part(styleCode, b.dataset.read)];
    showCamp(ancestry);
    query('.loomHeadline strong').textContent = ancestry.name + ' ' + job.name;
    query('.loomCalling').textContent = resumed ? 'Resuming · Level ' + resumed.level : job.role;
    query('.raceGifts').textContent = gifts(ancestry);
    query('.careerGifts').textContent = job.trait;
    query('.specialties').textContent = treesOf(id)
      .map((tree) => tree.name)
      .join(' · ');
    Object.assign(model, { classId: id, raceId: race, styleCode, bodyId });
  }
  function draw(ms) {
    if (!stage.isConnected || overlay.style.display === 'none' || overlay.classList.contains('paused')) return;
    requestAnimationFrame(draw);
    if (
      !stage.offsetParent ||
      document.hidden ||
      overlay.classList.contains('watchingPrologue') ||
      ms - idle < (globalThis.__fastGround ? 140 : 32)
    )
      return;
    idle = ms;
    const t = !walking && reduced ? 1 : ms / 1000,
      accent = CLASS_DEFS[model.classId].color;
    g.setTransform(2, 0, 0, 2, 420, 354);
    g.clearRect(-210, -177, 420, 354);
    pedestal(g, t, accent);
    model.face = facing;
    model.walkCycle = walking ? t * 19 : 0;
    model.walkBlend = walking ? 0.88 : 0;
    // Leave clearance for a staff or a backswing on both sides of the dais.
    const left = Math.cos(facing) < 0;
    // The dais sits 285 units below the canvas top. Keep tall horns and saved helms
    // in frame through a stride, while preserving the stockier silhouettes.
    const stature = bodies[model.raceId]?.[1] || 1;
    const clearance = model.look?.head || model.raceId === 'dreadborn' ? 86 : 78;
    const wideGrip = model.raceId === 'stonekin' && model.classId === 'shadowstalker';
    const scale = Math.min(wideGrip ? 3.05 : 3.43, 272 / (clearance * stature));
    const angle = model.classId === 'ranger' ? 0.4 : -0.05;
    g.translate(left ? 10 : -10, 108 - scale * 18);
    g.scale(scale, scale);
    paintHero(g, model, t, left ? Math.PI - angle : angle);
  }
  // The choice `dir` further on, round and round.
  const turned = (key, dir) => {
    const n = swatches(profile.raceId)[key].length;
    return (part(profile.styleCode, key) + dir + n) % n;
  };
  root.addEventListener('campaignRestored', ({ detail: hero }) => {
    resumed = hero;
    // Restored campaigns have an equipped render look. Never dress a returning guest
    // in the local hero's equipment when the host sent only a profile.
    model.look = hero.visitor ? hero.look || {} : hero.look && Object.keys(hero.look).length ? hero.look : gear;
    profile.classId = validClass(hero.classId);
    profile.raceId = validRace(hero.raceId);
    profile.bodyId = validBody(hero.bodyId);
    profile.styleCode = validStyle(hero.styleCode);
    savedLook = { bodyId: profile.bodyId, styleCode: profile.styleCode };
    for (const b of root.querySelectorAll('[data-race],[data-class]')) b.disabled = true;
    query('.loomPath').hidden = true;
    query('.tailor h2').textContent = 'Restyle your hero';
    back.textContent = 'Title';
    showPage(true);
    refresh();
  });
  stage.addEventListener('pointerdown', (e) => {
    stage.setPointerCapture(e.pointerId);
    grabbed = { x: e.clientX, facing };
  });
  stage.addEventListener('pointermove', (e) => {
    if (grabbed) facing = grabbed.facing + ((grabbed.x - e.clientX) / stage.clientWidth) * 6.28;
  });
  stage.addEventListener('lostpointercapture', () => {
    grabbed = null;
  });
  root.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || b.disabled || b.id === 'watchPrologue') return;
    e.stopPropagation();
    const d = b.dataset;
    if (d.camp) {
      cancelWait();
      together = d.camp === 'party';
      showCamp(RACE_DEFS[profile.raceId]);
      return;
    }
    if (d.turn) {
      facing += (Number(d.turn) * Math.PI) / 4;
      return;
    }
    if (d.walk !== undefined) {
      walking = !walking;
      b.textContent = walking ? 'Stand' : 'Walk';
      b.setAttribute('aria-pressed', walking);
      return;
    }
    if (d.class) profile.classId = validClass(d.class);
    if (d.race) profile.raceId = validRace(d.race);
    if (d.body) profile.bodyId = validBody(d.body);
    if (d.paint) profile.styleCode = alter(profile.styleCode, d.paint, +d.tone);
    if (d.step) profile.styleCode = alter(profile.styleCode, d.step, turned(d.step, Number(d.dir)));
    if (d.roll !== undefined) profile.styleCode = Math.floor(Math.random() * styleCount);
    if (d.reset !== undefined) {
      Object.assign(profile, savedLook || { bodyId: 'male', styleCode: 0 });
      facing = 1.15;
    }
    if (resumed) {
      resumed.bodyId = profile.bodyId;
      resumed.styleCode = profile.styleCode;
    }
    save();
    refresh();
  });
  refresh();
  showPage(false);
  requestAnimationFrame(draw);
}
