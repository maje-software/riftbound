// The conversation window: a portrait that talks, the text as it is spoken, SPACE for the next part, answers at the end.
import { actionKey } from './bindings.js';
// Also the lines that bosses say across the screen. What is said: quests/talk.js; voices: audio/voices.js.
import { greet, hush, murmur, speak, speaking } from '../audio/voices.js';
import { clearInput, queueAction } from '../core/actions.js';
import { state } from '../core/state.js';
import { paintPortrait } from '../render/people.js';

const LETTERS = 46, // per second
  FADE = 0.26;
let talk = null, // { who, pages, options, page, shown, left (fading out), at }
  waiting = 0, // an answer was sent: the window stays a moment for the reply
  last = 0;
const box = document.createElement('div'),
  line = document.createElement('div');
let face, text, name, title, more, choices;
export const talking = () => !!talk || waiting > 0;

export function openDialogue(e) {
  talk = { who: e.who, pages: e.pages.flat(), options: e.options || [], page: 0 };
  waiting = 0;
  box.style.display = 'flex';
  box.classList.remove('leaving');
  name.textContent = e.who.name;
  title.textContent = e.who.title || '';
  clearInput();
  queueAction({ type: 'menuPause', open: true });
  greet(e.who.voice, e.who.id || e.who.name);
  startPage();
}
function startPage() {
  const page = talk.pages[talk.page] || '…';
  Object.assign(talk, { full: page, shown: 0, left: 0, syllable: 0, heard: 0 });
  text.textContent = '';
  text.classList.remove('gone');
  // Notes in brackets are for the player, not spoken.
  text.classList.toggle('note', page.startsWith('('));
  choices.innerHTML = '';
  more.textContent = '';
  talk.voiced =
    !page.startsWith('(') &&
    speak(page, talk.who.voice, talk.who.id, {
      onWord: (i) => talk && (talk.heard = i),
    });
}
const finished = () => talk.shown >= talk.full.length;
// After a comma or a full stop the speaker takes a breath.
const breath = (ch) => (/[,;:—–]/.test(ch) ? 0.16 : /[.!?…]/.test(ch) ? 0.3 : 0);
const isLast = () => talk.page >= talk.pages.length - 1;
// SPACE: first shows the whole text, then goes on.
function next() {
  if (!talk || talk.left > 0) return;
  if (!finished()) {
    talk.shown = talk.full.length;
    return;
  }
  if (isLast()) {
    if (talk.options.length === 1) choose(0);
    return;
  }
  hush();
  talk.left = FADE;
  text.classList.add('gone');
}
function showChoices() {
  if (choices.childElementCount) return;
  talk.options.forEach((o, i) => {
    const b = document.createElement('button');
    b.className = 'answer ' + (o.tone || '');
    b.innerHTML = `<kbd>${i + 1}</kbd><span></span>`;
    b.lastChild.textContent = o.label;
    if (o.note) {
      const n = document.createElement('small');
      n.textContent = o.note;
      b.lastChild.append(n);
    }
    b.onclick = (e) => {
      e.stopPropagation();
      choose(i);
    };
    choices.append(b);
  });
}
function choose(i) {
  const o = talk?.options[i];
  if (!o) return;
  const npc = talk.who.id;
  close(o.op !== 'bye');
  if (o.op !== 'bye') queueAction({ type: 'talk', npc, op: o.op, id: o.id });
}
function close(reply = false) {
  if (!talk) return;
  talk = null;
  hush();
  queueAction({ type: 'menuPause', open: false });
  clearInput();
  waiting = reply ? 0.35 : 0;
  if (!reply) box.style.display = 'none';
}
export function closeDialogue() {
  close();
  waiting = 0;
  box.style.display = 'none';
}

// A line for everybody: { text, who, voice }.
let lineLeft = 0;
export function showSpeech(e) {
  line.innerHTML = '<b></b><span></span>';
  line.firstChild.textContent = e.who || '';
  line.lastChild.textContent = e.text;
  line.classList.add('show');
  lineLeft = 2.6 + e.text.length * 0.055;
  if (!talk) speak(e.text, e.voice, e.who || '');
}

// Every frame, whether the game is paused or not.
export function dialogueFrame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (lineLeft > 0 && (lineLeft -= dt) <= 0) line.classList.remove('show');
  if (waiting > 0 && (waiting -= dt) <= 0 && !talk) box.style.display = 'none';
  if (!talk) return;
  if (state.dead || state.shopOpen) return closeDialogue();
  if (talk.left > 0) {
    if ((talk.left -= dt) <= 0) {
      talk.page++;
      startPage();
    }
  } else if (!finished()) {
    talk.shown = Math.min(talk.full.length, talk.shown + LETTERS * dt);
    const n = Math.floor(talk.shown);
    if (n !== text.textContent.length) {
      for (let i = text.textContent.length; i < n; i++) talk.syllable = Math.max(talk.syllable, breath(talk.full[i]));
      text.textContent = talk.full.slice(0, n);
    }
    if (!talk.voiced && !talk.full.startsWith('(') && (talk.syllable -= dt) <= 0 && /[a-z]/i.test(talk.full[n] || '')) {
      // Syllables follow the text: a pause at commas and full stops, the pitch falls at a sentence's end.
      const rest = talk.full.slice(n),
        end = rest.search(/[.!?…]/),
        ask = end >= 0 && rest[end] === '?';
      talk.syllable = 0.1 + Math.random() * 0.04;
      murmur(talk.who.voice, { fall: end >= 0 && end < 10 ? 1 - end / 10 : 0, ask, stress: /[A-Z]/.test(talk.full[n]) });
    }
  } else {
    if (text.textContent !== talk.full) text.textContent = talk.full;
    if (!isLast()) more.textContent = 'SPACE ▸';
    else {
      more.textContent = talk.options.length === 1 ? 'SPACE · GOODBYE' : '';
      showChoices();
    }
  }
  const t = now / 1000,
    speaks = !talk.full.startsWith('(') && talk.left <= 0 && (talk.voiced ? speaking() : !finished()),
    mouth = speaks ? Math.max(0, 0.5 + 0.5 * Math.sin(t * 19) * Math.sin(t * 7.3 + 1) + 0.25 * Math.sin(t * 31)) : 0,
    g = face.getContext('2d');
  g.clearRect(0, 0, face.width, face.height);
  paintPortrait(g, talk.who, t, mouth, face.width, face.height);
}

// Runs once at startup, called by main.js.
export function setupDialogue() {
  box.id = 'dialogue';
  box.innerHTML =
    '<canvas width="260" height="300"></canvas><div class="words"><header><b></b><small></small></header><p></p><div class="more"></div><div class="answers"></div></div>';
  face = box.querySelector('canvas');
  [name, title, text] = ['b', 'small', 'p'].map((q) => box.querySelector(q));
  more = box.querySelector('.more');
  choices = box.querySelector('.answers');
  line.id = 'speechLine';
  document.body.append(box, line);
  box.addEventListener('click', next);
  addEventListener(
    'keydown',
    (e) => {
      if (!talk && waiting <= 0) return;
      const k = e.key === 'Escape' ? 'escape' : actionKey(e);
      if (k === 'm') return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (e.repeat || !talk) return;
      if (k === 'escape') closeDialogue();
      else if (k >= '1' && k <= '9' && finished() && isLast()) choose(Number(k) - 1);
      else if ([' ', 'e', 'enter'].includes(k)) next();
    },
    true,
  );
}
