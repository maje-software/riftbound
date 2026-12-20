// The live trade report in the guide. Battlefield ownership and stock already in town are independent.
import { disputeState } from '../world/disputes.js';
import { FACTIONS } from '../world/front.js';
import { marketDiscount, prosperityLevel, prosperityNames, routeClock, routeSeconds, routes } from '../world/prosperity.js';
import './dispatches.css';

const engravings = {
  isle: '<path fill="#9b5430" d="M3 29l10 2h24l7-3-6 10-9 3H11Z"/><path d="M6 35h32M23 4v27M9 10h27M23 4l10 2-10 2"/><path fill="#dfc687" d="M12 12h9v15H7q7-6 5-15Zm13 0h8l8 14H25Z"/><path stroke="#78c4cd" d="M2 41q5-4 11 0t11 0t11 0t11 0"/>',
  weir: '<g fill="#bb7832"><path d="M15 44 30 8m-5 9q-3-9 8-14 2 9-8 14Zm-2 5q-11-3-5-14 7 6 5 14Zm0 1q5-10 15-7-5 9-15 7Zm-3 7Q9 27 12 15q8 4 8 15Zm-1 1q9-11 18-6-6 9-18 6Zm-3 7Q4 33 7 22q9 6 9 16Zm0 1q8-9 17-5-5 9-17 5Z"/></g>',
};

function shipment(id, side) {
  const { cargo, name, discount } = routes[id];
  const active = routeSeconds(id, side) > 0;
  const owner = disputeState[id].owner;
  return `<div class="consignment${active ? ' stocked' : ''}">
    <svg viewBox="0 0 48 48" aria-hidden="true" stroke="#ffda8f" stroke-width="1.5" stroke-linejoin="round" fill="none">${engravings[id]}</svg>
    <div><strong>${name}</strong><small>${owner ? FACTIONS[owner].short + ' holds' : 'Contested'}</small></div>
    <div class="goods"><strong>${cargo} · ${discount}%</strong><small>${active ? routeClock(id, side) + ' left' : 'No delivery'}</small></div>
  </div>`;
}

function dispatch(side, pledge) {
  const f = FACTIONS[side],
    level = prosperityLevel(side);
  const watch = ['Standard watch', '1 extra archer per settlement', '2 extra archers per settlement · Hot meals'][level];
  return `<section class="tradeReport" style="--dye:${f.cloth};--crest:${f.color}" data-realm="${side}">
    <div class="reportHead"><span>${f.sign} ${f.hold.name}${pledge === side ? ' · YOUR CAPITAL' : ''}</span>
    <strong>${level ? marketDiscount(side) + '% off' : 'Regular prices'}</strong></div>
    ${shipment('isle', side)}${shipment('weir', side)}
    <div class="watchNote"><b>${prosperityNames[level]}</b> · ${watch}</div>
  </section>`;
}

export function dispatchBoard(side) {
  return (side === 'moon' ? ['moon', 'sun'] : ['sun', 'moon']).map((s) => dispatch(s, side)).join('');
}

// Repaint only the ledger, leaving scroll position, navigation and text selection elsewhere intact.
export function refreshDispatches(side) {
  const el = document.getElementById('dispatchBoard');
  if (!el) return;
  const next = dispatchBoard(side);
  if (next === el.lastDispatch) return;
  el.lastDispatch = next;
  el.innerHTML = next;
}
