// Quests → Rare Finds. Read rates, rolls, attribution and rewards from the same tables the host uses.
import { hunts } from '../items/hunts.js';
import { drawHeirloom } from '../render/heirlooms.js';
import { keyHtml } from './bindings.js';
import './huntBook.css';

export function findButton(h) {
  const n = Object.keys(h?.found || {}).length;
  return '<button data-hunt-book>Rare finds' + (n ? ' · ' + n + '/' + Object.keys(hunts).length : '') + '</button>';
}

function result(hunt, h) {
  if (hunt.item === 'whistle')
    return '<p>Call three spirits for six seconds on land. They run with you and never attack.</p><button data-heirloom="whistle">Call the pack</button>';
  if (h.paid)
    return (
      '<p class="recovered">Recovered · ' +
      hunt.gold +
      ' gold · Title · ' +
      hunt.title +
      '</p><p>Someone pencilled your name on the last line. “For whoever lights the road again.”</p>'
    );
  return (
    '<p>Search the signal cart in Emberwatch with ' +
    keyHtml('e') +
    ' to claim ' +
    hunt.gold +
    ' gold and the title ' +
    hunt.title +
    '.</p><button data-heirloom="payroll">Mark cart on atlas</button>'
  );
}
function card([source, hunt], h) {
  const earned = h?.found[hunt.item];
  const count = h?.counts[source] || 0;
  const payoff = hunt.item === 'whistle' ? 'Summon a ghost pack' : 'Find a hidden purse';
  return `<div class="huntCard ${hunt.item}" data-earned="${!!earned}">
    <div class="huntName"><canvas width="192" height="192" data-relic-art="${hunt.item}" aria-hidden="true"></canvas>
    <div><small>${earned ? 'Recovered' : 'Rumoured'} · ${hunt.odds * 100}%</small><h3>${hunt.name}</h3></div></div>
    <div class="huntTrail"><strong>${hunt.family}</strong><span>${count.toLocaleString('en-US')} ${count === 1 ? 'kill or assist' : 'kills &amp; assists'}</span></div>
    <p>${hunt.trail}</p>
    <blockquote>${hunt.lore}</blockquote>
    <div class="huntUse">${earned ? '<small>Found on hunt ' + earned.at.toLocaleString('en-US') + '</small>' + result(hunt, h) : '<strong>' + payoff + '</strong><p>Still missing from your journal.</p>'}</div>
  </div>`;
}
export function showFinds(el, h) {
  el.innerHTML = `<section class="huntShelf">
    <div class="huntIntro"><button data-back-hunts>Back to quests</button><p>A kill gives each living hunter a separate chance. Nearby allies who fought or helped a fighter in the last ten seconds qualify too.</p></div>
    <div class="huntCards">${Object.entries(hunts)
      .map((pair) => card(pair, h))
      .join('')}</div>
    <p class="huntRules">Each find goes straight into this hero’s journal, even with a full bag. The odds stay the same until you find it. Past kills don’t count.</p></section>`;
  for (const c of el.querySelectorAll('canvas[data-relic-art]')) {
    const g = c.getContext('2d');
    g.translate(96, 96);
    g.scale(3, 3);
    drawHeirloom(g, c.dataset.relicArt, 1);
  }
}
