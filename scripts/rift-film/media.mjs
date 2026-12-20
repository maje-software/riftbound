// Keep the film in small Git objects and serve one seekable WebM for dev, Pages and offline builds.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const directory = new URL('./media/', import.meta.url);
const manifest = new URL('manifest.json', directory);
const movie = new URL('../../public/assets/video/rift.webm', import.meta.url);
const part = (i) => new URL(String(i + 1).padStart(2, '0') + '.part', directory);
const digest = (data) => createHash('sha256').update(data).digest('hex');

export function prepareFilm() {
  const { count, sha256 } = JSON.parse(readFileSync(manifest, 'utf8'));
  if (existsSync(movie) && digest(readFileSync(movie)) === sha256) return;
  const bytes = Buffer.concat(Array.from({ length: count }, (_, i) => readFileSync(part(i))));
  if (digest(bytes) !== sha256) throw new Error('The Rift film parts do not match the manifest. Restore scripts/rift-film/media.');
  const temp = fileURLToPath(movie) + '.' + process.pid + '.tmp';
  try {
    writeFileSync(temp, bytes);
    renameSync(temp, movie);
  } finally {
    rmSync(temp, { force: true });
  }
}

export function packageFilm(input) {
  const size = 10 * 1024 * 1024;
  const bytes = readFileSync(input);
  if (!bytes.length) throw new Error('Cannot package an empty film');
  const count = Math.ceil(bytes.length / size);
  const previous = existsSync(manifest) ? JSON.parse(readFileSync(manifest, 'utf8')).count : 0;
  for (let i = 0; i < count; i++) writeFileSync(part(i), bytes.subarray(i * size, (i + 1) * size));
  for (let i = count; i < previous; i++) rmSync(part(i), { force: true });
  writeFileSync(manifest, JSON.stringify({ count, sha256: digest(bytes) }, null, 2) + '\n');
  prepareFilm();
}
