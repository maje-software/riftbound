// Small engraved menu signs shared by the command buttons and field book tabs.
const signs = {
  spells: 'M4 31L7 13L24 5L40 13L44 31L25 42Z M8 29L23 22L38 29L25 36Z M24 5V22 M12 16L19 13 M30 14L36 17',
  characterPanel:
    'M9 18Q9 6 24 5Q39 6 39 18L42 36L32 42L31 26L36 22L26 24L24 39L22 24L12 21L17 26L16 42L6 36Z M24 5V17 M14 12L24 17L34 12',
  bagPanel: 'M8 21Q8 12 18 11V7H30V11Q40 12 40 21L43 39L36 43H12L5 39Z M8 19L24 29L40 19 M13 25V38H35V25 M21 24H27V31H21Z',
  talents:
    'M24 44V14 M24 35L10 27V18 M24 35L38 27V18 M24 4L29 10L24 16L19 10Z M5 14L10 9L15 14L10 19Z M33 14L38 9L43 14L38 19Z M19 43H29',
  map: 'M4 11L17 6L31 12L44 6V37L31 42L17 36L4 42Z M17 6V36M31 12V42 M8 33L22 17L37 29 M34 23L42 31M42 23L34 31',
  quests:
    'M10 5H38Q45 5 42 15H34L32 37Q32 43 26 43H9Q3 43 5 33H14L16 11Q16 5 10 5Q5 5 6 14H15 M24 14V23M24 28V29 M14 33H25Q23 41 29 42',
  forge: 'M4 16L15 16L17 11H43V21Q32 21 32 29L39 36V40H13V36L21 30V25Q8 25 4 16Z M17 17H39 M18 6L13 2M10 10L4 8',
  mounts: 'M8 41L11 29L17 21L14 24L6 26L12 15L8 15L18 7L26 8L34 4L33 14L42 28L37 34L26 27L23 34L26 41Z M23 14L27 17L23 18Z M31 28L38 23',
  guide: 'M24 12Q15 4 4 8V37Q13 33 24 41Q34 33 44 37V8Q33 5 24 12V41 M10 16L18 19M10 22L18 25M30 19L38 16M30 25L38 22',
  settings:
    'M20 4H28L30 10L35 12L41 10L45 18L39 23V27L44 32L40 39L33 37L29 39L27 44H20L18 38L13 36L7 38L3 30L9 26V21L4 16L8 9L15 11L18 9Z M31 24A7 7 0 1 0 17 24A7 7 0 1 0 31 24',
};
export function engraving(id) {
  return (
    '<svg class="engraving" viewBox="0 0 48 48" aria-hidden="true"><path d="' +
    signs[id] +
    '" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/></svg>'
  );
}
export function decorateMenu() {
  for (const b of document.querySelectorAll('#actions button,#systemMenu [data-tab]')) {
    const id = b.dataset.ui || b.dataset.tab || 'spells';
    b.insertAdjacentHTML('afterbegin', engraving(id));
  }
}
