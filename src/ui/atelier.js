// Live character creation. The preview and ancestry portraits use the same rigs as the adventure.
import './atelier.css';
import { audio, audioMuted, initAudio, playSfx, updateAudio } from '../audio/audio.js';
import { playDuel } from '../audio/duelSounds.js';
import { prepareSummons } from '../render/retinue.js';
import { drawCampaignHero } from '../render/cantor.js';
import { soulbolt } from '../render/bolts.js';
import { trialEnabled, trialHero, toggleTrial } from './modelTrial.js';
import { prettyKey } from './bindings.js';
import { CLASS_DEFS, RACE_DEFS, BODY_DEFS, validClass, validRace, validBody } from '../player/origins.js';
import { part, alter, styleCount, swatches, validStyle } from '../player/appearance.js';
import { treesOf } from '../player/talentTrees.js';
import { paintHero } from '../render/hero.js';
import { emblem, medallion } from './medallions.js';
const hues = {
  skin: ['Sunlit', 'Ivory', 'Dusk', 'Ember', 'Smoke', 'Midnight'],
  hair: ['Ancestral', 'Raven', 'Chestnut', 'Honey', 'Moonlight', 'Violet'],
  eye: ['Jade', 'Sky', 'Leaf', 'Amber', 'Amethyst', 'Ruby'],
  dye: ['Hearth', 'Poppy', 'Sage', 'Lagoon', 'Iris', 'Mulberry'],
};
const roles = {
  warrior: 'Vanguard',
  mage: 'Spellcaster',
  shadowstalker: 'Assassin',
  ranger: 'Marksman',
  hemomancer: 'Healer',
  necromancer: 'Summoner',
};
const roots = {
  human: 'Emberwatch',
  sylvan: 'Thornglade',
  stonekin: 'Cairnmoor',
  dreadborn: 'Ashfall Vale',
  vulpin: 'The Crooked Claw',
  tidekin: 'Gullrest Isle',
};
const button = (attrs, content) => '<button type="button" ' + attrs + '>' + content + '</button>';
const option = (key, list) =>
  Object.entries(list)
    .map(([id, d]) =>
      button(
        'data-' + key + '="' + id + '" title="' + (d.desc || d.name) + '"',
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
      ${button('data-strike hidden', 'Attack')}
      ${button('data-turn="1" aria-label="Turn right"', '↷')}
    </div>
    <div class="heroDetails">
      <button id="trialModels" type="button" aria-describedby="trialNote"></button>
      <div id="trialNote"></div>
      <div class="careerGifts"></div>
      <div class="where"></div>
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
export function setupAtelier(root, profile, save, traits) {
  const overlay = document.getElementById('overlay');
  overlay.classList.add('atForge');
  root.innerHTML = markup();
  const query = (s) => root.querySelector(s);
  const start = document.getElementById('start'),
    resume = document.getElementById('continueGame'),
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
  const stage = query('.turntable'),
    g = stage.getContext('2d');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let facing = 0.94,
    strikeAt = -Infinity,
    soulboltPending = false,
    resumed = null,
    walking = false,
    grabbed = null,
    idle = 0;
  const model = { walkBlend: 0, walkCycle: 0, look: {}, posedForPortrait: true };
  function trialLabel() {
    strikeAt = -Infinity;
    soulboltPending = false;
    query('[data-strike]').hidden = !trialHero(profile.classId);
    query('.loomCalling').textContent = resumed ? 'Resuming · Level ' + resumed.level : roles[profile.classId];
    const control = query('#trialModels');
    const key = prettyKey('models');
    control.setAttribute('aria-pressed', String(trialEnabled));
    control.textContent = (trialEnabled ? 'Show classic' : 'Show 3D') + (key ? '  ·  ' + key : '');
    query('#trialNote').textContent = !trialEnabled
      ? 'Classic models and sounds are active.'
      : overlay.dataset.creation === 'appearance'
        ? 'Drag to inspect your hero from every angle.'
        : 'Drag to turn your hero. Try a walk or an attack.';
  }
  // Keep one model and one profile while moving between panels. Hidden controls also leave the tab order.
  function showPage(editing, focus = false) {
    const page = editing ? 'appearance' : 'origin';
    overlay.dataset.creation = page;
    if (editing && profile.classId === 'necromancer') prepareSummons();
    trialLabel();
    query('.lineage').hidden = editing;
    query('.tailor').hidden = !editing;
    for (const step of root.querySelectorAll('[data-page]'))
      step.setAttribute('aria-current', step.dataset.page === page ? 'step' : 'false');
    accept.hidden = editing;
    back.hidden = start.hidden = !editing;
    if (resume) resume.hidden = editing;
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
  back.onclick = () => {
    if (resumed) location.href = resumed.visitor ? location.href : location.pathname;
    else showPage(false, true);
  };
  name.addEventListener('keydown', (e) => {
    if (e.repeat || e.isComposing) return;
    if (e.key === 'Enter') (accept.hidden ? start : accept).click();
    if (e.key === 'Escape' && !back.hidden) back.click();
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
    query('.where').innerHTML = '<span>Starting lands</span>' + roots[race];
    query('.loomHeadline strong').textContent = ancestry.name + ' ' + job.name;
    query('.loomCalling').textContent = resumed ? 'Resuming · Level ' + resumed.level : roles[id];
    query('.raceGifts').textContent = ancestry.desc.split(' · ')[1];
    query('.careerGifts').textContent = traits[id];
    query('.specialties').textContent = treesOf(id)
      .map((tree) => tree.name)
      .join(' · ');
    query('.mannequin').style.setProperty('--tint', job.color);
    Object.assign(model, { classId: id, raceId: race, styleCode, bodyId });
    trialLabel();
  }
  let stride = 0,
    motion = 0;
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
    const dt = Math.min(0.08, (ms - idle) / 1000);
    idle = ms;
    motion += (Number(walking) - motion) * (1 - Math.exp(-dt * 13));
    stride += dt * 19 * Math.sqrt(motion);
    const t = !walking && reduced && ms - strikeAt > 900 ? 1 : ms / 1000,
      accent = CLASS_DEFS[model.classId].color;
    g.setTransform(2, 0, 0, 2, 420, 354);
    g.clearRect(-210, -177, 420, 354);
    pedestal(g, t, accent);
    model.face = facing;
    model.walkCycle = stride;
    model.walkBlend = motion * 0.88;
    if (trialHero(model.classId)) {
      const elapsed = (ms - strikeAt) / 1000;
      const striking = elapsed >= 0 && elapsed < 0.9;
      const archer = model.classId === 'ranger';
      const attack = !striking ? -1 : archer ? (elapsed < 0.3 ? elapsed * 0.4 : elapsed - 0.18) : elapsed;
      g.translate(0, 108);
      const size = 3.43 - (striking ? 0.55 * Math.min(1, elapsed * 12, (0.9 - elapsed) * 5) : 0);
      g.scale(size, size);
      const cast = { warrior: 'cleave', ranger: 'nock', shadowstalker: 'throw' }[model.classId] || 'bolt';
      const { palm } = drawCampaignHero(g, model, {
        time: t,
        face: facing,
        phase: stride * 0.52,
        run: model.walkBlend,
        attack,
        guard: 0,
        hit: 0,
        down: 0,
        slot: 0,
        cast,
        elev: 0.22,
        ground: 0,
      });
      if (model.classId === 'necromancer') {
        // Cast from the projected palm, even when the player turns the model.
        if (palm && attack > 0.09 && attack < 0.57) {
          const distance = Math.max(0, attack - 0.3) * 133;
          const strength = Math.min(1, (attack - 0.09) * 5, (0.57 - attack) * 7);
          g.save();
          g.translate(palm[0] + Math.cos(facing) * distance, palm[1] + Math.sin(facing) * distance * 0.27 - 6);
          g.rotate(Math.atan2(0.27 * Math.sin(facing), Math.cos(facing)));
          g.scale(0.7 * strength, 0.7 * strength);
          g.globalAlpha *= strength;
          soulbolt(g, t + attack, 1, false, 4 + distance);
          g.restore();
        }
        if (soulboltPending && elapsed >= 0.3) {
          soulboltPending = false;
          if (striking) playSfx('cast', { classId: model.classId, slot: 0, weapon: 'skull' });
        }
      }
      return;
    }
    // Leave clearance for a staff or a backswing on both sides of the dais.
    const left = Math.cos(facing) < 0;
    const scale = 3.72;
    const angle = model.classId === 'ranger' ? 0.4 : -0.05;
    g.translate(left ? 10 : -10, 108 - scale * 18);
    g.scale(scale, scale);
    paintHero(g, model, t, left ? Math.PI - angle : angle);
  }
  root.addEventListener('campaignRestored', ({ detail: hero }) => {
    resumed = hero;
    profile.classId = validClass(hero.classId);
    profile.raceId = validRace(hero.raceId);
    profile.bodyId = validBody(hero.bodyId);
    profile.styleCode = validStyle(hero.styleCode);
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
    if (b.id === 'trialModels') {
      toggleTrial();
      trialLabel();
      return;
    }
    const d = b.dataset;
    if (d.strike !== undefined && trialHero(model.classId)) {
      if (performance.now() - strikeAt < 560) return;
      initAudio();
      strikeAt = performance.now();
      if (audio && !audioMuted) {
        updateAudio();
        const { ac, fx } = audio;
        const now = ac.currentTime;
        if (model.classId === 'ranger') {
          playDuel(ac, fx, 'draw', now, 0.82, 0.7);
          playDuel(ac, fx, 'loose', now + 0.3);
          playDuel(ac, fx, 'fly', now + 0.33, 0.67);
        } else if (model.classId === 'necromancer') soulboltPending = true;
        else if (model.classId === 'warrior') playDuel(ac, fx, 'swing', now + 0.08);
        else
          playSfx('cast', {
            classId: model.classId,
            slot: 0,
            weapon: { mage: 'staff', hemomancer: 'chalice', shadowstalker: 'knives' }[model.classId],
          });
      }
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
    if (d.step) profile.styleCode = alter(profile.styleCode, d.step, (part(profile.styleCode, d.step) + Number(d.dir) + 5) % 5);
    if (d.roll !== undefined) profile.styleCode = Math.floor(Math.random() * styleCount);
    if (d.reset !== undefined) {
      profile.styleCode = 0;
      profile.bodyId = 'male';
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
