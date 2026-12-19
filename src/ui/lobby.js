// Title screen: name, colour, host/join, origin picker.
import { emblem, medallion } from './medallions.js';
import { mastered } from '../player/abilities/hemomancer.js';
import { statTotals } from '../player/progress.js';
import { notes } from './spellbook.js';
import { treesOf } from '../player/talentTrees.js';
import { cooldownFactor, costFactor, pathTalent, spentTotal } from '../player/talents.js';
import { clamp } from '../core/math.js';
import { NET, NET_PARAMS } from '../core/session.js';
import { PLAYER_COLORS, localSlot, player, skills, slots } from '../core/state.js';
import { BODY_DEFS, CLASS_DEFS, RACE_DEFS, classOf, validBody, validClass, validRace } from '../player/origins.js';
import { skillUI } from './hud.js';
import { paintHero } from '../render/hero.js';

const traits = {
  warrior: 'Cleave through packs, charge into battle and fight under your War Banner.',
  necromancer: 'Command a skeletal army, trap your enemies in bone and harvest their souls.',
  mage: 'Freeze a crowd, call down meteors and blink out of danger.',
  shadowstalker: 'Slip into smoke, strike from behind and poison whole groups with a fan of knives.',
  hemomancer: 'Heal your party, or Rook and Linnet when solo. Link wounds and call a Blood Eclipse.',
  ranger: 'Loose arrows from afar, rain them on packs and hunt beside your loyal wolf.',
};
export function syncClassHud() {
  const d = classOf();
  const haste = 1 + statTotals().haste / 100;
  for (let i = 0; i < 5; i++) {
    const b = skillUI[i].b;
    const path = skills[i].path || 0,
      key = player.raceId + ':' + player.bodyId + ':' + path + ':' + spentTotal() + ':' + haste + ':' + mastered();
    if (b.dataset.origin === player.classId && b.dataset.pathId === key) continue;
    b.dataset.pathId = key;
    b.classList.toggle('specialised', !!path);
    b.dataset.origin = player.classId || 'legacy';
    b.querySelector('b').textContent = d.names[i];
    b.querySelector(':scope > span:not(.skill-art)').textContent = d.labels[i].split(' · ')[1];
    b.querySelector('.skill-art').style.setProperty('--spell-color', d.color);
    const row = Object.keys(CLASS_DEFS).indexOf(player.classId);
    b.style.setProperty('--row', Math.max(0, row));
    b.style.setProperty('--column', i);
    b.querySelector('.skill-art').style.setProperty('background', emblem(i) + ' center/cover', 'important');
    b.setAttribute('aria-label', d.labels[i]);
    b.dataset.tip =
      d.names[i] +
      ' · ' +
      (notes[player.classId]?.[i] || d.labels[i]) +
      '  •  ' +
      Math.round(skills[i].cost * costFactor(i) * (mastered() ? 5 : 10)) / 10 +
      ' Ember  •  ' +
      Math.round((skills[i].cd * cooldownFactor(i) * 100) / haste) / 100 +
      's' +
      (path ? ' · ' + pathTalent(i).name + ' · ' + pathTalent(i).text : '');
  }
}
export function setupOrigins() {
  const root = document.getElementById('originPicker');
  if (!root) return;
  // Every class's text is on the page, stacked in one place with only the chosen one visible: the space always fits the
  // longest one at this width, so picking another class never moves (or, on a short window, rescales) the menu.
  const details = () =>
    `<div class="classDetails">${Object.keys(CLASS_DEFS)
      .map((id) => {
        const on = id === profile.classId,
          paths = treesOf(id)
            .map((o) => o.name)
            .join('  ·  ');
        return `<p class="classDetail${on ? ' shown' : ''}" ${on ? 'aria-live="polite"' : 'aria-hidden="true"'}>${traits[id]}<span class="paths">${paths}</span></p>`;
      })
      .join('')}</div>`;
  function render() {
    root.innerHTML = `<div class="originHeading">Choose your class</div><div class="originClasses">${Object.entries(CLASS_DEFS)
      .map(
        ([id, d]) =>
          `<button type="button" class="originChoice ${profile.classId === id ? 'chosen' : ''}" data-class="${id}" aria-pressed="${profile.classId === id}" title="${d.desc}" style="--origin:${d.color}"><span class="face" data-hero="${id}"></span><b>${d.name}</b></button>`,
      )
      .join('')}</div>${details()}<div class="originHeading">Ancestry</div><div class="originRaces">${Object.entries(RACE_DEFS)
      .map(
        ([id, d]) =>
          `<button type="button" class="raceChoice ${profile.raceId === id ? 'chosen' : ''}" data-race="${id}" title="${d.desc}" aria-pressed="${profile.raceId === id}">${d.name}</button>`,
      )
      .join(
        '',
      )}</div><p class="originDetail">${RACE_DEFS[profile.raceId].desc}</p><div class="originLook"><canvas class="originPreview" width="200" height="200" aria-label="How your hero looks"></canvas><div><div class="originHeading">Body</div><div class="originBodies">${Object.entries(
      BODY_DEFS,
    )
      .map(
        ([id, d]) =>
          `<button type="button" class="raceChoice ${profile.bodyId === id ? 'chosen' : ''}" data-body="${id}" aria-pressed="${profile.bodyId === id}">${d.name}</button>`,
      )
      .join(
        '',
      )}</div><p class="originDetail">Your hero turns slowly: this is exactly how you will look in the world.</p></div></div>`;
    for (const el of root.querySelectorAll('[data-hero]')) medallion(el, profile, el.dataset.hero);
    preview = root.querySelector('.originPreview');
  }
  // The preview paints the same model the game uses, turning slowly, while the title screen is open.
  let preview = null;
  const model = { face: 0, walkBlend: 0, walkCycle: 0, look: {} };
  function turn(now) {
    if (preview?.isConnected && preview.offsetParent) {
      const g = preview.getContext('2d'),
        t = now / 1000;
      Object.assign(model, { classId: profile.classId, raceId: profile.raceId, bodyId: profile.bodyId, face: 0.6 + t * 0.7 });
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, preview.width, preview.height);
      g.fillStyle = '#0003';
      g.beginPath();
      g.ellipse(100, 166, 46, 12, 0, 0, 6.283);
      g.fill();
      g.setTransform(2.6, 0, 0, 2.6, 100, 140);
      paintHero(g, model, t, model.face);
    }
    requestAnimationFrame(turn);
  }
  requestAnimationFrame(turn);
  root.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    e.stopPropagation();
    if (b.dataset.class) profile.classId = validClass(b.dataset.class);
    if (b.dataset.race) profile.raceId = validRace(b.dataset.race);
    if (b.dataset.body) profile.bodyId = validBody(b.dataset.body);
    saveProfile();
    render();
    if (e.detail === 0)
      root
        .querySelector(b.dataset.class ? '.originChoice.chosen' : b.dataset.body ? '[data-body].chosen' : '[data-race].chosen')
        .focus();
  });
  render();
}
// ---- Lobby (Phase 5): name, colour, solo / host / join --------------------------------------------------
// The profile is remembered in this browser. Host and Join navigate to ?mp=new or ?mp=CODE (the game has to
// load fresh for those, because a guest must know the host's map seed before the world is built).
const PROFILE_KEY = 'riftbound.profile';
export let profile;
export function profileName() {
  return profile.name.trim() || (NET.role === 'host' ? 'Host' : NET.role === 'guest' ? 'Guest' : 'Wanderer');
}
function saveProfile() {
  try {
    localStorage.setItem(
      PROFILE_KEY,
      JSON.stringify({
        name: profile.name,
        color: profile.color,
        classId: profile.classId,
        raceId: profile.raceId,
        bodyId: profile.bodyId,
      }),
    );
  } catch (_) {}
}
// First free colour, preferring the wanted one (players in one game never share a colour).
export function freeColor(wanted, self) {
  const used = new Set(slots.filter((s) => s !== self).map((s) => PLAYER_COLORS.indexOf(s.color)));
  const w = Number(wanted) | 0;
  if (w >= 0 && w < PLAYER_COLORS.length && !used.has(w)) return w;
  for (let i = 0; i < PLAYER_COLORS.length; i++) if (!used.has(i)) return i;
  return 0;
}
export function applyProfile() {
  localSlot.name = profileName();
  if (NET.role === 'guest') {
    if (NET.myId != null) NET.conn.send({ k: 'profile', name: localSlot.name, color: profile.color }, 'host');
  } else localSlot.color = PLAYER_COLORS[NET.role === 'host' ? freeColor(profile.color, localSlot) : profile.color];
}
export function lobbyStartButton(enabled, text) {
  const b = document.getElementById('start');
  if (!b) return;
  b.disabled = !enabled;
  b.style.opacity = enabled ? '' : '.7';
  b.textContent = text;
}
export function showRoomInfo() {
  const el = document.getElementById('roomInfo');
  if (!el || !NET.room) return;
  el.classList.add('show');
  if (NET.role === 'host') {
    const link = location.origin + location.pathname + '?mp=' + NET.room;
    el.innerHTML = `<small>YOUR ROOM CODE</small><div class="code">${NET.room}</div><small>Friends enter this code under "Join", or open your invite link.</small><button type="button" class="secondary" id="copyInvite">COPY INVITE LINK</button>`;
    document.getElementById('copyInvite').onclick = async (e) => {
      e.stopPropagation();
      try {
        await navigator.clipboard.writeText(link);
        e.target.textContent = 'INVITE LINK COPIED';
      } catch (_) {
        prompt('Copy this invite link:', link);
      }
    };
  } else el.innerHTML = `<small>YOU JOINED ROOM</small><div class="code">${NET.room}</div>`;
}
// The title's moving backdrop (index.html #titleVideo, started by a line there as the page loads): it plays only while the
// title shows, never behind the pause menu or the game. Where it can't (the browser refuses to start it, the player asked
// for less motion) the painted poster shows instead (.noVideo in tapestry.css). Test pages (__fastGround, tests/browser.mjs)
// show the poster and never load the video: decoding it in every test browser starved GitHub's test machine.
function titleVideo() {
  const overlay = document.getElementById('overlay'),
    video = document.getElementById('titleVideo');
  if (!overlay || !video) return;
  const poster = () => {
    overlay.classList.add('noVideo');
    video.pause();
    video.removeAttribute('src');
    video.load(); // lets go of the file
  };
  if (video.error || globalThis.__fastGround || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    poster();
    return;
  }
  video.addEventListener('error', poster, { once: true });
  const sync = () => {
    if (overlay.classList.contains('noVideo')) return;
    if (overlay.style.display === 'none' || overlay.classList.contains('paused')) video.pause();
    // A start cut short by a pause is no failure; a refused or impossible one is.
    else if (video.paused) video.play()?.catch((e) => ['NotAllowedError', 'NotSupportedError'].includes(e.name) && poster());
  };
  new MutationObserver(sync).observe(overlay, { attributes: true, attributeFilter: ['style', 'class'] });
  sync();
}
// The title menu must fit a maximized window without a scroll bar. Its spacing already follows the window's height
// (tapestry.css); a window shorter still shrinks the whole menu (CSS zoom keeps its proportions), down to FIT_MIN, below
// which it scrolls. Narrow screens get a one-column menu made to scroll, and the pause menu reuses the card: neither shrinks.
const FIT_MIN = 0.7;
function fitTitle() {
  const overlay = document.getElementById('overlay'),
    card = document.getElementById('card'),
    wide = matchMedia('(min-width: 731px)');
  if (!overlay || !card) return;
  const fit = () => {
    card.style.zoom = '';
    if (!wide.matches || overlay.style.display === 'none' || overlay.classList.contains('paused')) return;
    for (let zoom = 1, i = 0; i < 3 && zoom > FIT_MIN && overlay.scrollHeight > overlay.clientHeight; i++) {
      const tall = card.getBoundingClientRect().height,
        room = overlay.clientHeight - (overlay.scrollHeight - tall);
      zoom = Math.max(FIT_MIN, Math.floor((zoom * room * 1000) / tall) / 1000);
      card.style.zoom = String(zoom);
    }
  };
  // Once per frame at most, after whatever changed the menu (a longer class text, the room code, fonts arriving).
  let queued = 0;
  const later = () => {
    queued ||= requestAnimationFrame(() => {
      queued = 0;
      fit();
    });
  };
  addEventListener('resize', later);
  new ResizeObserver(later).observe(card);
  new MutationObserver(later).observe(overlay, { attributes: true, attributeFilter: ['style', 'class'] });
  fit();
}
export function setupLobby() {
  titleVideo();
  fitTitle();
  const nameEl = document.getElementById('playerName'),
    pick = document.getElementById('colorPick'),
    err = document.getElementById('lobbyError');
  if (!nameEl) return;
  nameEl.value = profile.name;
  document.getElementById('sub').textContent = '';
  const sparks = document.querySelector('.sparks');
  for (let i = 0; i < 32; i++) {
    const ember = document.createElement('i');
    ember.style.cssText = `left:${44 + Math.random() * 56}%;bottom:${Math.random() * 51}%;animation-delay:-${i * 1.71}s;animation-duration:${4 + (i % 6)}s`;
    sparks.append(ember);
  }
  const swatches = () => {
    pick.innerHTML = PLAYER_COLORS.map(
      (c, i) =>
        `<button type="button" class="swatch${i === profile.color ? ' on' : ''}" data-color="${i}" style="background:${c}" aria-label="Colour ${i + 1}"></button>`,
    ).join('');
  };
  swatches();
  const changed = () => {
    profile.name = nameEl.value.trim().slice(0, 16);
    saveProfile();
    applyProfile();
  };
  nameEl.addEventListener('input', changed);
  pick.addEventListener('click', (e) => {
    const b = e.target.closest('[data-color]');
    if (!b) return;
    e.stopPropagation();
    profile.color = +b.dataset.color;
    swatches();
    changed();
  });
  for (const el of [nameEl, pick]) el.addEventListener('click', (e) => e.stopPropagation());
  if (NET_PARAMS.get('mp')) {
    document.getElementById('onlineMenu').style.display = 'none';
    const back = document.createElement('button');
    back.textContent = 'Back to title';
    back.className = 'secondary';
    back.onclick = () => (location.href = location.pathname);
    document.getElementById('start').after(back);
    return;
  }
  lobbyStartButton(true, 'PLAY SOLO');
  try {
    const d = JSON.parse(localStorage.getItem('riftbound-firstlight-v1'));
    if (d?.version === 1 && d.avatar && !NET_PARAMS.has('resume')) {
      const resume = document.createElement('button');
      resume.id = 'continueGame';
      resume.className = 'secondary';
      resume.textContent =
        'Continue  ·  Lv ' +
        d.avatar.level +
        ' ' +
        (d.avatar.classId === 'lightwarden' ? 'Hemomancer' : CLASS_DEFS[d.avatar.classId]?.name || 'Wanderer');
      resume.onclick = () => {
        location.search = '?resume=1';
      };
      document.getElementById('start').before(resume);
      document.getElementById('sub').textContent = 'Starting a new adventure replaces your local campaign.';
    }
    if (NET_PARAMS.has('resume') && d?.avatar) lobbyStartButton(true, 'CONTINUE ADVENTURE');
  } catch (_) {}
  if (globalThis.__riftArt) {
    document.getElementById('onlineMenu').style.display = 'none';
    const note = document.createElement('small');
    note.className = 'offlineNote';
    note.textContent = 'Single player  ·  Each race has its own homeland';
    document.getElementById('start').after(note);
    return;
  }
  // Testing settings in the address (relay, lag, jitter) are carried over.
  const go = (q) => {
    saveProfile();
    const keep = {};
    for (const k of ['relay', 'lag', 'jitter']) if (NET_PARAMS.get(k)) keep[k] = NET_PARAMS.get(k);
    location.href = location.pathname + '?' + new URLSearchParams({ ...q, name: profileName(), color: profile.color, ...keep });
  };
  const code = document.getElementById('joinCode');
  const join = () => {
    const c = code.value.trim().toUpperCase();
    if (!/^[A-Z]{5}$/.test(c)) {
      err.textContent = 'A room code is 5 letters, for example KPYLC.';
      code.focus();
      return;
    }
    go({ mp: c });
  };
  document.getElementById('hostBtn').onclick = (e) => {
    e.stopPropagation();
    go({ mp: 'new' });
  };
  document.getElementById('joinBtn').onclick = (e) => {
    e.stopPropagation();
    join();
  };
  code.addEventListener('click', (e) => e.stopPropagation());
  code.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') join();
  });
}

// Runs once at startup, called by main.js.
export function setupProfile() {
  profile = (() => {
    let p = {};
    try {
      p = JSON.parse(localStorage.getItem(PROFILE_KEY)) || {};
    } catch (_) {}
    const n = NET_PARAMS.get('name'),
      c = NET_PARAMS.get('color');
    return {
      classId: validClass(p.classId),
      raceId: validRace(p.raceId),
      bodyId: validBody(p.bodyId),
      name: String(n ?? p.name ?? '').slice(0, 16),
      color: clamp(Number(c ?? p.color ?? 0) | 0, 0, PLAYER_COLORS.length - 1),
    };
  })();
}
