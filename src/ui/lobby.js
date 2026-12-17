// Title screen: name, colour, host/join, origin picker.
import { clamp } from '../core/math.js';
import { NET, NET_PARAMS } from '../core/session.js';
import { PLAYER_COLORS, localSlot, player, skills, slots } from '../core/state.js';
import { CLASS_DEFS, RACE_DEFS, classOf, validClass, validRace } from '../player/origins.js';
import { skillUI } from './hud.js';

function classPortrait(id) {
  const d = CLASS_DEFS[id],
    c = d.color,
    weapon =
      id === 'mage'
        ? '<path d="M47 64L61 21" stroke="#9c8b7b" stroke-width="4"/><circle cx="62" cy="20" r="7" fill="' + c + '"/>'
        : id === 'necromancer'
          ? '<path d="M47 64L61 20" stroke="#77695b" stroke-width="4"/><path d="M54 23L61 10L68 23L61 29Z" fill="' + c + '"/>'
          : '<path d="M47 62L69 19L65 14L43 54Z" fill="' +
            c +
            '" stroke="#f0eef2"/><path d="M40 51L52 58" stroke="#e0c49b" stroke-width="3"/>';
  return `<svg viewBox="0 0 80 82" class="originPortrait"><ellipse cx="39" cy="73" rx="23" ry="6" fill="#080d15"/><path d="M24 37L15 69L32 62L39 75L47 63L56 69L53 38Z" fill="#293041" stroke="${c}"/><path d="M26 34L14 42L24 54L39 59L54 54L64 42L52 34Z" fill="#283541" stroke="${c}" stroke-width="2"/><path d="M28 34L25 22L39 ${id === 'mage' ? 4 : id === 'necromancer' ? 12 : 16}L53 22L50 34L39 42Z" fill="#192330" stroke="${c}" stroke-width="2"/><path d="M31 29L36 31M42 31L47 29" stroke="${c}" stroke-width="3"/>${weapon}</svg>`;
}
export function syncClassHud() {
  const d = classOf();
  for (let i = 0; i < 5; i++) {
    const b = skillUI[i].b;
    if (b.dataset.origin === player.classId) continue;
    b.dataset.origin = player.classId || 'legacy';
    b.querySelector('b').textContent = i + 1 + ' · ' + d.names[i].toUpperCase();
    b.querySelector(':scope > span:not(.skill-art)').textContent = d.labels[i].split(' · ')[1];
    b.querySelector('.skill-art').style.setProperty('--spell-color', d.color);
    const sv = b.querySelector('svg'),
      mark = [
        { warrior: '⚔', necromancer: '☠', mage: '✦', shadowstalker: '✧' },
        { warrior: '◆', necromancer: '✝', mage: '❄', shadowstalker: '☁' },
        { warrior: '⚑', necromancer: '♟', mage: '☄', shadowstalker: '✺' },
        { warrior: '✚', necromancer: '♥', mage: '◎', shadowstalker: '♦' },
        { warrior: '➤', necromancer: '◈', mage: '◇', shadowstalker: '➟' },
      ][i][player.classId || 'warrior'];
    sv.innerHTML = `<circle cx="20" cy="20" r="15" fill="${d.color}22" stroke="${d.color}" stroke-opacity=".7"/><path d="M20 3L37 20L20 37L3 20Z" stroke="${d.color}55" fill="none"/><text x="20" y="22" dominant-baseline="middle" text-anchor="middle" font-size="27" fill="${d.color}">${mark}</text>`;
    b.title = d.labels[i].replace(' · ', ': ') + ' · ' + skills[i].cost + ' Ember';
  }
}
export function setupOrigins() {
  const root = document.getElementById('originPicker');
  if (!root) return;
  function render() {
    root.innerHTML = `<div class="originHeading">CHOOSE YOUR ORIGIN <small>CLASS & RACE</small></div><div class="originClasses">${Object.entries(
      CLASS_DEFS,
    )
      .map(
        ([id, d]) =>
          `<button type="button" class="originChoice ${profile.classId === id ? 'chosen' : ''}" data-class="${id}" style="--origin:${d.color}">${classPortrait(id)}<b>${d.name}</b><small>${d.desc}</small></button>`,
      )
      .join('')}</div><div class="originRaces">${Object.entries(RACE_DEFS)
      .map(
        ([id, d]) =>
          `<button type="button" class="raceChoice ${profile.raceId === id ? 'chosen' : ''}" data-race="${id}" title="${d.desc}"><i style="background:${d.skin}"></i>${d.name}</button>`,
      )
      .join('')}</div><p class="originDetail">${RACE_DEFS[profile.raceId].desc} · Left click basic attack, 1–5 class powers.</p>`;
  }
  root.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    e.stopPropagation();
    if (b.dataset.class) profile.classId = validClass(b.dataset.class);
    if (b.dataset.race) profile.raceId = validRace(b.dataset.race);
    saveProfile();
    render();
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
      JSON.stringify({ name: profile.name, color: profile.color, classId: profile.classId, raceId: profile.raceId }),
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
export function setupLobby() {
  const nameEl = document.getElementById('playerName'),
    pick = document.getElementById('colorPick'),
    err = document.getElementById('lobbyError');
  if (!nameEl) return;
  nameEl.value = profile.name;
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
    return;
  }
  lobbyStartButton(true, 'PLAY SOLO');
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
      name: String(n ?? p.name ?? '').slice(0, 16),
      color: clamp(Number(c ?? p.color ?? 0) | 0, 0, PLAYER_COLORS.length - 1),
    };
  })();
}
