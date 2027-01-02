// The conversation window: a portrait that talks, the whole text at once with the voice walking through it, and the answers.
import './trade.css';
import { showWeapon } from './earnedWeapon.js';
import { roadPrize } from './postTrail.js';
import { statLine } from '../items/attributes.js';
import './helixRadio.css';
import { drawPostCrane } from '../render/postCrane.js';
import { seal } from '../render/heraldry.js';
import { greet, hush, murmur, talkingMouth } from '../audio/voices.js';
import { actionKey } from './bindings.js';
// Also the lines that bosses say across the screen. What is said: quests/talk.js.
import { crest } from './medallions.js';
import { itemArt } from './icons.js';
import { progress } from '../core/record.js';
import { ALLY_REP, firstWeapon, questById, questRelic, rewardText, trainingReward } from '../quests/journey.js';
import { clearInput, queueAction } from '../core/actions.js';
import { helix } from '../world/helix.js';
import { player, state, worldPaused } from '../core/state.js';
import { paintPortrait } from '../render/people.js';

const LETTERS = 46; // per second: the pace of the voice
let talk = null, // { who, options, full, said (how far the voice is), syllable (until the next blip), silent }
  waiting = 0, // an answer was sent: the window stays a moment for the reply
  last = 0;
const box = document.createElement('div'),
  line = document.createElement('div');
let face, text, name, title, choices;
export const talking = () => !!talk || waiting > 0;

export function openDialogue(e) {
  const full = e.pages.flat().join('\n\n') || '…',
    note = full.startsWith('('); // notes in brackets and inscriptions are read in silence
  talk = { who: e.who, options: e.options || [], full, said: 0, syllable: 0.25, silent: note || !!e.who.inscription };
  waiting = 0;
  box.style.display = 'flex';
  name.textContent = e.who.name;
  title.textContent = e.who.title || '';
  clearInput();
  queueAction({ type: 'menuPause', open: true });
  const offer = talk.options.find((o) => o.op === 'accept');
  const claim = talk.options.find((o) => o.op === 'finish' && (o.id === 'ember1' || o.id === 'ember2' || questById(o.id)?.job));
  const contract = offer || claim;
  const q = contract && questById(contract.id);
  const details = box.querySelector('.parchment');
  details.replaceChildren();
  const reward = !q && e.weapon?.id && e.weapon;
  details.hidden = !q && !reward;
  box.classList.toggle('contract', !!q || !!reward);
  if (reward) talk.refresh = showWeapon(details, reward);
  if (q) {
    name.textContent = q.title;
    title.textContent = claim
      ? `${e.who.name} · Quest complete`
      : player.level < q.level
        ? `${e.who.name} · Suggested level ${q.level}`
        : `${e.who.name} · Level ${q.level || 1} quest`;
    const head = document.createElement('h3');
    head.textContent = claim
      ? 'Completed'
      : q.job || q.calling
        ? 'Class story · First step'
        : q.steps.length === 1
          ? 'Objective'
          : 'Objectives';
    details.append(head);
    for (const s of q.job || q.calling ? (claim ? q.steps.slice(-1) : q.steps.slice(0, 1)) : q.steps) {
      const li = document.createElement('div');
      li.className = 'questStep';
      li.textContent =
        (claim ? '✓  ' : s.routes ? '◆  ' : '◇  ') + s.text + (s.routes ? ` · Choose a community for +${ALLY_REP} standing` : '');
      details.append(li);
    }
    const reward = document.createElement('h3');
    reward.textContent = 'Rewards';
    details.append(reward);
    const pay = document.createElement('div');
    // Preview the actual class pattern without rolling an item or allocating a loot ID.
    const weapon = q.reward.firstWeapon && !progress().firstWeapon && firstWeapon();
    const special = roadPrize(q);
    const prize = weapon || special || ((q.id === 'ember2' || q.job || q.carry || q.steps[0]?.localHunt) && questRelic(q));
    if (prize) {
      const row = document.createElement('div');
      row.className = 'questWeapon';
      const art = document.createElement('span');
      art.innerHTML = itemArt({ rarity: 'Common', ...prize });
      const label = document.createElement('strong');
      label.textContent = prize.name;
      const slot = document.createElement('small');
      slot.textContent =
        special && !q.calling
          ? 'First clear · Epic'
          : q.steps[0]?.localHunt
            ? prize.rarity + ' · ' + prize.equipSlot
            : q.carry
              ? prize.rarity + ' · ' + { offhand: 'Off hand', trinket: 'Trinket', neck: 'Neck' }[prize.equipSlot]
              : weapon
                ? 'Main hand'
                : q.job
                  ? 'Rare ring'
                  : 'Trinket';
      if (q.job || q.calling || q.steps[0]?.localHunt) {
        const stats = document.createElement('span');
        stats.className = 'ringStats';
        stats.textContent = statLine(prize.stats);
        label.append(stats);
      }
      row.append(art, label, slot);
      details.append(row);
    }
    const skill = trainingReward(q.id);
    if (skill) {
      const row = document.createElement('div');
      row.className = 'questSkill';
      row.innerHTML = crest(skill.slot);
      const label = document.createElement('strong');
      label.textContent = skill.label;
      row.append(label);
      if (skill.needs) {
        const need = document.createElement('small');
        need.textContent = skill.needs;
        row.append(need);
      }
      details.append(row);
    }
    pay.className = 'questPay';
    const otherRewards = { ...q.reward };
    if (weapon) delete otherRewards.firstWeapon;
    else if (prize) delete otherRewards.relic;
    pay.textContent = rewardText(otherRewards, q.id);
    details.append(pay);
    if (claim) {
      if (q.job !== 'necromancer') claim.label = 'Claim rewards';
    } else {
      offer.note = '';
      offer.label = 'Accept quest';
      talk.options.at(-1).label = 'Not now';
    }
  }
  box.scrollTop = 0;
  text.textContent = full;
  text.classList.toggle('note', note);
  if (talk.silent) hush();
  else greet(e.who.voice, e.opening && e.who.id);
  showChoices();
  box.focus({ preventScroll: true });
}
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
// SPACE or a click answers when there is only one thing to say.
function next() {
  if (talk?.options.length === 1) choose(0);
}
function showChoices() {
  choices.innerHTML = '';
  talk.options.forEach((o, i) => {
    const b = document.createElement('button');
    b.className = 'answer ' + (o.tone || '');
    b.dataset.op = o.op;
    if (o.id) b.dataset.quest = o.id;
    b.innerHTML = `<kbd>${i + 1}</kbd><span></span>`;
    b.lastChild.textContent = o.label;
    if (o.note) {
      const n = document.createElement('small');
      n.textContent = o.note;
      b.lastChild.append(n);
    }
    // An offer's recommended level should be visible before opening its contract.
    const quest = o.op === 'hear' && questById(o.id);
    if (quest?.level && !quest.prologue && !quest.job) {
      const level = document.createElement('span');
      level.className = 'questLevel' + (quest.level > player.level + 2 ? ' distant' : '');
      level.textContent = 'Lv ' + quest.level;
      level.title = 'Suggested level ' + quest.level + ' · Your level ' + player.level;
      level.setAttribute('aria-label', level.title);
      b.append(level);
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
  // Keep a slow host's previous strike from looking like a fresh pair of options.
  if (o.op === 'kestrel' && ['tip', 'heel', 'temper'].includes(o.id)) {
    for (const b of choices.children) b.disabled = true;
    const pressed = choices.children[i];
    pressed.querySelector('span').textContent = 'Listening for the echo…';
  }
  close(o.op !== 'bye');
  if (o.op !== 'bye') queueAction({ type: o.op === 'kestrel' ? 'kestrel' : 'talk', npc, op: o.op, id: o.id });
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
let lineLeft = 0,
  scored = false;
export function showSpeech(e) {
  scored = e.scored && e.clip;
  line.innerHTML = '<b></b><span></span>';
  const radio = e.clip?.startsWith('helix-');
  line.classList.toggle('sami', e.who === 'SAMI');
  line.classList.toggle('helix', !!radio);
  line.classList.toggle('fractured', !!radio && /phase|critical/.test(e.clip));
  line.firstChild.textContent = e.who || '';
  line.lastChild.textContent = e.text;
  line.classList.add('show');
  // Radio cuts last 2–4.1 s. Keep the longest calls readable without obscuring the next mechanic.
  if (radio) lineLeft = Math.max(3.9, 2.25 + e.text.length * 0.056);
  else lineLeft = e.clip ? 3 + e.text.length * 0.09 : 2.6 + e.text.length * 0.055;
}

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
  if (side === 'kestrel') {
    g.rotate(0.13 * Math.sin(t * 3));
    g.lineWidth = 5;
    g.strokeStyle = '#ffdd8a';
    g.fillStyle = '#e39a45';
    g.beginPath();
    g.moveTo(-56, 32);
    g.bezierCurveTo(-27, 12, -51, -44, 0, -50);
    g.bezierCurveTo(51, -44, 27, 12, 56, 32);
    g.closePath();
    g.fill();
    g.stroke();
    g.beginPath();
    g.arc(0, 42, 11, 0, Math.PI * 2);
    g.arc(0, -59, 8, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#6b342e';
    g.beginPath();
    g.moveTo(-30, 12);
    g.lineTo(0, 1);
    g.lineTo(30, 12);
    g.moveTo(-42, 22);
    g.lineTo(42, 22);
    g.stroke();
  } else if (side === 'crane') {
    g.shadowBlur = 0;
    g.translate(0, 58);
    g.scale(1.62, 1.62);
    drawPostCrane(g, t, { snow: true, bend: 0.2 + 0.17 * Math.cos(1.6 * t) });
  } else seal(g, side, 0, 0, 130, ink);
  g.restore();
}
// Every frame, whether the game is paused or not.
export function dialogueFrame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (scored && (state.dead || scored !== 'helix-' + helix.radio)) {
    lineLeft = 0;
    scored = false;
    line.classList.remove('show');
  }
  if (lineLeft > 0 && (!scored || !worldPaused()) && (lineLeft -= dt) <= 0) line.classList.remove('show');
  if (waiting > 0 && (waiting -= dt) <= 0 && !talk) box.style.display = 'none';
  if (!talk) return;
  if (state.dead || state.shopOpen) return closeDialogue();
  talk.refresh?.(now);
  voiceOn(dt);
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
  box.tabIndex = -1;
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-labelledby', 'speaker');
  box.setAttribute('aria-describedby', 'spokenLine');
  box.innerHTML = `<div class="words">
    <header><canvas width="260" height="300" aria-hidden="true"></canvas>
      <div><b id="speaker"></b><small></small></div>
      <button class="leave" aria-label="End conversation (Escape)">Esc</button>
    </header>
    <p id="spokenLine"></p><section class="parchment"></section><div class="answers"></div>
  </div>`;
  box.querySelector('.leave').onclick = (e) => {
    e.stopPropagation();
    closeDialogue();
  };
  face = box.querySelector('canvas');
  [name, title, text] = ['b', 'small', 'p'].map((q) => box.querySelector(q));
  choices = box.querySelector('.answers');
  line.id = 'speechLine';
  document.body.append(box, line);
  box.addEventListener('click', next);
  addEventListener(
    'keydown',
    (e) => {
      if (!talk && waiting <= 0) return;
      // The digit printed on the answer, on either block of digits, whatever the player has put on that key.
      const digit = /^(?:Digit|Numpad)([1-9])$/.exec(e.code || '')?.[1],
        k = e.key === 'Escape' ? 'escape' : digit || actionKey(e);
      if (k === 'n') return; // mute works here too
      e.preventDefault();
      e.stopImmediatePropagation();
      if (!talk) return;
      if (e.key === 'Tab' || e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        const options = [
          ...box.querySelectorAll('[data-equip-reward]:not(:disabled)'),
          ...choices.children,
          box.querySelector('.leave'),
        ];
        const at = options.indexOf(document.activeElement);
        const back = e.key === 'ArrowUp' || (e.key === 'Tab' && e.shiftKey);
        const index = at < 0 ? (back ? options.length - 1 : 0) : (at + (back ? -1 : 1) + options.length) % options.length;
        options[index].focus();
        return;
      }
      if (e.repeat) return;
      if (k === 'escape') closeDialogue();
      else if (k >= '1' && k <= '9') choose(Number(k) - 1);
      else if ([' ', 'Enter'].includes(e.key) && box.contains(e.target) && e.target.tagName === 'BUTTON') e.target.click();
      else if ([' ', 'e', 'enter'].includes(k)) next();
    },
    true,
  );
}
