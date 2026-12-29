// Returning guests choose a saved hero before customisation. The host only receives the chosen ID and cosmetics.
import { NET } from '../core/session.js';
import { CLASS_DEFS, RACE_DEFS } from '../player/classes.js';

export function offerCamp(camp) {
  if (NET.returnHero) return;
  document.getElementById('originPicker')?.dispatchEvent(new CustomEvent('partyCamp', { detail: camp }));
}

export function offerVisitors(heroes) {
  document.getElementById('visitorRoster')?.remove();
  const root = document.getElementById('originPicker');
  const parent = root?.querySelector('.lineage');
  if (!parent || !Array.isArray(heroes) || !heroes.length || NET.returnHero) return;
  const select = document.createElement('select');
  select.id = 'visitorRoster';
  select.setAttribute('aria-label', 'Heroes saved with this host');
  select.add(new Option('Continue a hero with this host…', ''));
  for (const h of heroes) {
    const label = [h.name || 'Traveller', 'Lv ' + h.level, RACE_DEFS[h.raceId]?.name, CLASS_DEFS[h.classId]?.name].join(' · ');
    select.add(new Option(label, h.id));
  }
  parent.prepend(select);
  select.onchange = () => {
    const h = heroes.find((o) => o.id === select.value);
    if (!h) return;
    NET.returnHero = h.id;
    const name = document.getElementById('playerName');
    name.value = h.name || name.value;
    name.dispatchEvent(new Event('input', { bubbles: true }));
    root.dispatchEvent(new CustomEvent('campaignRestored', { detail: { ...h, visitor: true } }));
    document.getElementById('start').textContent = 'CONTINUE · LEVEL ' + h.level;
  };
}
