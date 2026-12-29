// Build the portable Node server and an offline HTML file from the same compiled game.
import { rolldown } from 'rolldown';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { extname, parse } from 'node:path';
const read = (p) => readFileSync(p, 'utf8');
const lab = process.argv.includes('--lab');
const studio = process.argv.includes('--orison');
const folder = studio ? 'dist-orison/' : lab ? 'dist-lab/' : 'dist/';
if (!lab && !studio) {
  const server = await rolldown({ input: 'server/play.js', platform: 'node', external: ['bufferutil', 'utf-8-validate'] });
  await server.write({
    file: 'play.cjs',
    format: 'cjs',
    banner: '/* Includes ws under its MIT licence.\n' + read('node_modules/ws/LICENSE') + '\n*/',
  });
  await server.close();
}

const mime = {
  '.webm': 'video/webm',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.flac': 'audio/flac',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
};
function data(name) {
  return 'data:' + mime[extname(name)] + ';base64,' + readFileSync(folder + name).toString('base64');
}
// The opening film stays out of the menu's loading path and becomes a Blob only on first play.
const art = studio ? {} : { riftFilm: readFileSync(folder + 'assets/video/rift.webm').toString('base64') };
for (const f of ['grove.webp', 'realm.webp']) art[parse(f).name] = data('art/' + f);
for (const f of readdirSync(folder + 'assets')) if (mime[extname(f)]) art[parse(f).name] = data('assets/' + f);
for (const f of readdirSync(folder + 'assets/music')) {
  // The standalone listening room only visits the last tower.
  if (studio && !/^(orison-|helix-(ascent|fall)|first_light)/.test(f)) continue;
  if (mime[extname(f)]?.startsWith('audio/')) art['music-' + f] = data('assets/music/' + f);
}
for (const dir of ['voice', 'kiln'])
  for (const f of readdirSync(folder + 'assets/' + dir)) art[dir + '-' + parse(f).name] = data('assets/' + dir + '/' + f);
let html = read(folder + 'index.html');
// A build that looks different must not give a broken release without a word.
function put(what, by) {
  const next = html.replace(what, by);
  if (next === html) throw Error(`release: ${what} is not in ${folder}index.html`);
  html = next;
}
const js = read(folder + html.match(/src="\.\/(assets\/[^"]+\.js)"/)[1]);
const css = read(folder + html.match(/href="\.\/(assets\/[^"]+\.css)"/)[1]).replace(
  /url\(\.\.\/(art\/[^)]+)\)/g,
  (_, name) => 'url(' + data(name) + ')',
);
const notices = readdirSync(folder + 'art')
  .filter((f) => f.endsWith('LICENSE.txt'))
  .map((f) => read(folder + 'art/' + f))
  .join('\n');
put('./assets/video/riftbound_intro_3d_loop.webm', () => data('assets/video/riftbound_intro_3d_loop.webm'));
put('./art/rift.svg', data('art/rift.svg'));
put(/<link rel="stylesheet"[^>]*>/, () => '<style>/* ' + notices + ' */\n' + css + '</style>');
put(
  /<script type="module"[^>]*><\/script>/,
  () =>
    '<script>globalThis.__riftArt=' +
    JSON.stringify(art) +
    '</script>\n<script type="module">\n' +
    js.replace(/<\/script/gi, '<\\/script') +
    '\n</script>',
);
const filename = studio
  ? 'Riftbound-ORISON-Studio.html'
  : lab
    ? 'Riftbound-Living-World-Lab.html'
    : 'Riftbound-Living-World-Solo.html';
writeFileSync(filename, html);
console.log('Created ' + filename);
