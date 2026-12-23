// The player's options, remembered in this browser. It imports nothing, because sound, drawing and menus all read it.
const KEY = 'riftbound-firstlight-settings';
export const frontSettings = {
  quality: 'auto',
  cameraZoom: 1.18,
  edgeScroll: true,
  panSpeed: 760,
  crossings: true,
  cycle: true,
  master: 1, // the sound channels (audio/audio.js)
  music: 0.38,
  fx: 0.56,
  voices: 0.8,
  ambience: 0.56,
  mapSize: 250,
  mapZoom: 1,
  shake: true,
  scenery: true,
  wings: true,
  flashes: true,
  gore: true,
  fps: false,
  position: false,
  meter: true,
  bindings: {}, // action -> key, completed at the start with the defaults of ui/bindings.js
};
export function loadFrontSettings() {
  try {
    Object.assign(frontSettings, JSON.parse(localStorage.getItem(KEY) || '{}'));
  } catch (_) {}
}
export function persistFrontSettings() {
  try {
    localStorage.setItem(KEY, JSON.stringify(frontSettings));
  } catch (_) {}
}
// For what changes many times a second, like a zoom with the wheel: written once it has come to rest.
let resting = 0;
export function persistSoon() {
  clearTimeout(resting);
  resting = setTimeout(persistFrontSettings, 300);
}
// How near the camera may stand: the slider, the keys, the wheel and the view itself (render/flight.js).
export const ZOOM = { least: 0.8, most: 1.7 };
export const withinZoom = (v) => Math.min(ZOOM.most, Math.max(ZOOM.least, Number(v) || 1));
export function zoomBy(steps) {
  frontSettings.cameraZoom = withinZoom(Math.round((frontSettings.cameraZoom + 0.08 * steps) * 100) / 100);
  persistSoon();
}
