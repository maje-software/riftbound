// Title screen: name, colour, host/join, origin picker.
import { readSlot } from '../save/archive.js';
import { loadCampaign, heroLabel, titleSaves } from './campaigns.js';
import { emblem } from './medallions.js';
import { mastered } from '../player/abilities/hemomancer.js';
import { recoveryTime, statTotals } from '../player/progress.js';
import { notes } from './spellbook.js';
import { validStyle } from '../player/appearance.js';
import { costFactor, pathTalent, spentTotal } from '../player/talents.js';
import { clamp } from '../core/math.js';
import { terrainLab, NET, NET_PARAMS } from '../core/session.js';
import { PLAYER_COLORS, localSlot, player, skills, slots, state } from '../core/state.js';
import { CLASS_DEFS, classOf, validBody, validClass, validRace } from '../player/origins.js';
import { skillUI } from './hud.js';
import { setupAtelier } from './atelier.js';

const traits = {
  warrior: 'Cleave through packs, charge into battle and fight under your War Banner.',
  necromancer: 'Command a skeletal army, trap your enemies in bone and harvest their souls.',
  mage: 'Freeze a crowd, call down meteors and blink out of danger.',
  shadowstalker: 'Build Edges with knives, drain poisoned foes and spend your Edges to execute and vanish.',
  hemomancer: 'Heal your party, or Rook and Linnet when solo. Link wounds and call a Blood Eclipse.',
  ranger: 'Loose arrows from afar, rain them on packs and hunt beside your loyal wolf.',
};
export function syncClassHud() {
  const d = classOf();
  const haste = 1 + statTotals().haste / 100;
  const build = [player.raceId, player.bodyId, spentTotal(), haste, mastered()].join(':');
  const primary = player.level + ':' + (player.frenzyUntil > state.time);
  for (let i = 0; i < 5; i++) {
    const b = skillUI[i].b;
    const path = skills[i].path || 0,
      key = build + ':' + path + (i === 0 ? ':' + primary : '');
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
      Math.round(recoveryTime(i, haste) * 100) / 100 +
      's' +
      (path ? ' · ' + pathTalent(i).name + ' · ' + pathTalent(i).text : '');
  }
}
export function setupOrigins() {
  const root = document.getElementById('originPicker');
  if (!root) return;
  setupAtelier(root, profile, saveProfile, traits);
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
  if (globalThis.__eastTest) return;
  try {
    localStorage.setItem(
      PROFILE_KEY,
      JSON.stringify({
        name: profile.name,
        color: profile.color,
        classId: profile.classId,
        raceId: profile.raceId,
        bodyId: profile.bodyId,
        styleCode: profile.styleCode,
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
    if (
      overlay.style.display === 'none' ||
      overlay.classList.contains('paused') ||
      overlay.classList.contains('watchingPrologue')
    )
      video.pause();
    // A start cut short by a pause is no failure; a refused or impossible one is.
    else if (video.paused) video.play()?.catch((e) => ['NotAllowedError', 'NotSupportedError'].includes(e.name) && poster());
  };
  new MutationObserver(sync).observe(overlay, { attributes: true, attributeFilter: ['style', 'class'] });
  sync();
}
// The title menu must fit a maximized window without a scroll bar. Its spacing already follows the window's height
// (atelier.css); a window shorter still shrinks the whole menu (CSS zoom keeps its proportions), down to FIT_MIN, below
// which it scrolls. Narrow screens get a one-column menu made to scroll, and the pause menu reuses the card: neither shrinks.
const FIT_MIN = 0.7;
function fitTitle() {
  const overlay = document.getElementById('overlay'),
    card = document.getElementById('card'),
    wide = matchMedia('(min-width: 841px), (min-width: 731px) and (orientation: landscape)');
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
  nameEl.placeholder = 'Hero name';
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
    back.textContent = NET_PARAMS.get('mp') === 'new' ? 'Close room' : 'Leave room';
    back.className = 'secondary';
    back.id = 'leaveRoom';
    back.onclick = () => (location.href = location.pathname);
    document.getElementById('start').after(back);
    return;
  }
  lobbyStartButton(true, terrainLab ? 'TEST LIVING WORLD' : 'PLAY SOLO');
  const d = readSlot();
  if (d && !NET_PARAMS.has('resume')) {
    const resume = document.createElement('button');
    resume.id = 'continueGame';
    resume.className = 'secondary';
    resume.textContent = 'Continue  ·  ' + heroLabel(d);
    resume.onclick = loadCampaign;
    document.getElementById('start').before(resume);
    document.getElementById('sub').textContent = 'A new campaign keeps your current save as a backup.';
  }
  if (NET_PARAMS.has('resume') && d) {
    lobbyStartButton(true, 'CONTINUE ADVENTURE');
    if (typeof d.heroName === 'string' && !NET_PARAMS.get('name')) nameEl.value = profile.name = d.heroName.slice(0, 16);
  }
  if (!globalThis.__eastTest) titleSaves();
  if (globalThis.__riftArt) {
    document.getElementById('onlineMenu').style.display = 'none';
    const note = document.createElement('small');
    note.className = 'offlineNote';
    note.textContent = terrainLab
      ? 'F6 targets  ·  F7 tour  ·  F8 survey  ·  F9 duel  ·  F10 wings  ·  Separate save'
      : 'Single player  ·  Each race has its own homeland';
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
    if (e.key === 'Enter' && !e.repeat && !e.isComposing) join();
    if (e.key === 'Escape') {
      const back = document.getElementById('backOrigin');
      if (back && !back.hidden) back.click();
      else code.blur();
    }
  });
}

// Runs once at startup, called by main.js.
export function setupProfile() {
  profile = (() => {
    let p = {};
    try {
      if (!globalThis.__eastTest) p = JSON.parse(localStorage.getItem(PROFILE_KEY)) || {};
    } catch (_) {}
    const n = NET_PARAMS.get('name'),
      c = NET_PARAMS.get('color');
    return {
      // Feature the Necromancer on first launch of the standalone solo preview only.
      classId: !p.classId && globalThis.__riftArt && !terrainLab && !NET_PARAMS.has('mp') ? 'necromancer' : validClass(p.classId),
      raceId: validRace(p.raceId),
      bodyId: validBody(p.bodyId),
      styleCode: validStyle(p.styleCode),
      name: String(n ?? p.name ?? '').slice(0, 16),
      color: clamp(Number(c ?? p.color ?? 0) | 0, 0, PLAYER_COLORS.length - 1),
    };
  })();
}
