// The campaign sun clock. Hosts advance only during live simulation ticks, guests sample it from each snapshot.
export const cycleLengths = [15, 30, 60, 90, 120];
let h = 9,
  minutes = 60;
export const hour = () => h;
export const cycleLength = () => minutes;
export const isNight = () => h < 6 || h >= 19.5;
export function setHour(value) {
  if (Number.isFinite(value)) h = ((value % 24) + 24) % 24;
}
export function setCycle(value) {
  if (cycleLengths.includes(value)) minutes = value;
}
export function tickDay(dt) {
  h = (h + (24 * dt) / (60 * minutes)) % 24;
}
// A pair of numbers so both the campaign and the wire can use the same safe reader.
export const writeDay = () => [Math.floor(h * 100000), minutes];
export function readDay(data) {
  if (!Array.isArray(data)) return;
  if (Number.isInteger(data[0]) && data[0] >= 0 && data[0] < 2400000) h = data[0] / 100000;
  setCycle(data[1]);
}
export function dial() {
  const m = Math.floor(h * 60);
  return (isNight() ? '☾ ' : '☀ ') + String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
}
const smooth = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
export function sunlight(at = h) {
  return smooth((at - 4.7) / 3.4) * smooth((20.8 - at) / 3.8);
}
export function phase(at = h) {
  return at < 4.7
    ? 'Midnight'
    : at < 6.4
      ? 'Dawn'
      : at < 11
        ? 'Morning'
        : at < 13.7
          ? 'Midday'
          : at < 16.8
            ? 'Afternoon'
            : at < 18.5
              ? 'Golden hour'
              : at < 19.5
                ? 'Sunset'
                : at < 20.8
                  ? 'Twilight'
                  : 'Moonrise';
}
