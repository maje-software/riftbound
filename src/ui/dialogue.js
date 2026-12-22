// The conversation window: a portrait that talks, the text as it is spoken, SPACE for the next part, answers at the end.
import { seal } from '../render/heraldry.js';
import { greet, hush, murmur, talkingMouth } from '../audio/voices.js';
import { actionKey } from './bindings.js';
// Also the lines that bosses say across the screen. What is said: quests/talk.js.
import { questById, rewardText } from '../quests/journey.js';
import { clearInput, queueAction } from '../core/actions.js';
import { state } from '../core/state.js';
import { paintPortrait } from '../render/people.js';

const LETTERS = 46, // per second: the pace of the voice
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
  const offer = talk.options.find((o) => o.op === 'accept');
  const q = offer && questById(offer.id);
  const details = box.querySelector('.parchment');
  details.replaceChildren();
  details.hidden = !q;
  box.classList.toggle('contract', !!q);
  if (q) {
    name.textContent = q.title;
    title.textContent = e.who.name + ' · Recommended ' + (q.level || 1);
    const head = document.createElement('h3');
    head.textContent = 'Objectives';
    details.append(head);
    for (const s of q.steps) {
      const li = document.createElement('div');
      li.className = 'questStep';
      li.textContent = (s.routes ? '◆  ' : '◇  ') + s.text + (s.routes ? ' · Choose a community for +175 standing' : '');
      details.append(li);
    }
    const reward = document.createElement('h3');
    reward.textContent = 'Rewards';
    details.append(reward);
    const pay = document.createElement('div');
    pay.textContent = rewardText(q.reward);
    details.append(pay);
    offer.note = '';
    offer.label = 'Accept quest';
    talk.options.at(-1).label = 'Decline';
  }
  talk.pages = [talk.pages.join('\n\n')];
  box.scrollTop = 0;
  if (!e.who.inscription && !talk.pages[0].startsWith('(')) greet(e.who.voice);
  startPage();
}
function startPage() {
  const page = talk.pages[talk.page] || '…';
  Object.assign(talk, { full: page, shown: 0, left: 0, said: 0, syllable: 0.25 });
  text.textContent = '';
  text.classList.remove('gone');
  // The full quest is readable at once; the voice walks through it at its own pace (voiceOn).
  // Notes in brackets and inscriptions are read in silence.
  const note = page.startsWith('(');
  text.classList.toggle('note', note);
  talk.silent = note || !!talk.who.inscription;
  if (talk.silent) hush();
  choices.innerHTML = '';
  more.textContent = '';
  talk.shown = page.length;
  text.textContent = page;
  showChoices();
}
const finished = () => talk.shown >= talk.full.length;
const isLast = () => talk.page >= talk.pages.length - 1;
// After a comma or a full stop the speaker takes a breath.
const breath = (ch) => (/[,;:—–]/.test(ch) ? 0.16 : /[.!?…\n]/.test(ch) ? 0.3 : 0);
// One blip per syllable, following the text: a pause at commas and full stops, the pitch falls at a sentence's end
// and rises on a question.
function voiceOn(dt) {
  if (talk.silent || talk.said >= talk.full.length) return;
  const from = Math.floor(talk.said);
  talk.said = Math.min(talk.full.length, talk.said + LETTERS * dt);
  const n = Math.floor(talk.said);
  for (let i = from; i < n; i++) talk.syllable = Math.max(talk.syllable, breath(talk.full[i]));
  if ((talk.syllable -= dt) > 0 || !/[a-z]/i.test(talk.full[n] || '')) return;
  const rest = talk.full.slice(n),
    end = rest.search(/[.!?…]/),
    ask = end >= 0 && rest[end] === '?';
  talk.syllable = 0.1 + Math.random() * 0.04;
  murmur(talk.who.voice, { fall: end >= 0 && end < 10 ? 1 - end / 10 : 0, ask, stress: /[A-Z]/.test(talk.full[n]) });
}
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
  hush();
  talk = null;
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
  lineLeft = e.clip ? 3 + e.text.length * 0.09 : 2.6 + e.text.length * 0.055; // a recorded line is spoken slowly
}

// Every frame, whether the game is paused or not.
// A treasury label is read in silence. The side's stamped brass or silver seal replaces the speaker.
function paintTablet(g,side,t){
  const west=side==='sun',ink=west?'#e5b66c':'#b3e3e9';
  g.save();
  g.translate(face.width/2,face.height/2);
  const field=g.createRadialGradient(-23,-39,3,0,0,101);
  field.addColorStop(0,west?'#a83237':'#1e707f');
  field.addColorStop(1,west?'#46121b':'#10223d');
  g.fillStyle=field; g.strokeStyle=ink;
  g.beginPath();g.arc(0,0,97,0,Math.PI*2);g.fill();g.stroke();
  for(let i=0;i<48;i++){
    g.rotate(Math.PI/24);g.lineWidth=i%4?1.5:3;
    g.beginPath();g.moveTo(0,93);g.lineTo(0,i%4?89:81);g.stroke();
  }
  g.shadowColor=ink;g.shadowBlur=2+1.5*Math.cos(2*t);
  seal(g,side,0,0,130,ink);
  g.restore();
}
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
  } else {
    showChoices();
    voiceOn(dt);
  }
  const t = now / 1000,
    mouth = talkingMouth(),
    g = face.getContext('2d');
  g.clearRect(0, 0, face.width, face.height);
  if(talk.who.inscription)paintTablet(g,talk.who.inscription,t);
  else paintPortrait(g, talk.who, t, mouth, face.width, face.height);
}

// Runs once at startup, called by main.js.
export function setupDialogue() {
  box.id = 'dialogue';
  box.innerHTML =
    '<canvas width="260" height="300"></canvas><div class="words"><header><b></b><small></small></header><p></p><section class="parchment"></section><div class="more"></div><div class="answers"></div></div>';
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
