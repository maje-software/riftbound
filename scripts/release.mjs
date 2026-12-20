// Build the portable Node server and an offline HTML file from the same compiled game.
import { rolldown } from 'rolldown';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { extname, parse } from 'node:path';
const read = (p) => readFileSync(p, 'utf8');
const lab = process.argv.includes('--lab');
const folder = lab ? 'dist-lab/' : 'dist/';
if (!lab) {
  const server = await rolldown({
    input: 'server/play.js',
    platform: 'node',
    external: ['bufferutil', 'utf-8-validate'],
  });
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
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
};
function data(name) {
  return 'data:' + mime[extname(name)] + ';base64,' + readFileSync(folder + name).toString('base64');
}
const art = {};
for (const f of ['grove.webp', 'meadow.webp', 'realm.webp']) art[parse(f).name] = data('art/' + f);
for (const f of readdirSync(folder + 'assets'))
  if (mime[extname(f)] && (process.argv.includes('--east') || !/^east-(atlas|terrain|corruption)\.webp$/.test(f)))
    art[parse(f).name] = data('assets/' + f);
for (const f of readdirSync(folder + 'assets/music')) if (f.endsWith('.mp3')) art['music-' + f] = data('assets/music/' + f);
let html = read(folder + 'index.html');
// The field trial boots straight into the world. Skip the hidden title movie and its autoplay script.
if (process.argv.includes('--east'))
  html = html.replace(/<video id="titleVideo"[^>]*><\/video>\s*<script>[\s\S]*?<\/script>/, '');
const js = read(folder + html.match(/src="\.\/(assets\/[^"]+\.js)"/)[1]);
const css = read(folder + html.match(/href="\.\/(assets\/[^"]+\.css)"/)[1]).replace(
  /url\(\.\.\/(art\/[^)]+)\)/g,
  (_, name) => 'url(' + data(name) + ')',
);
const notices = readdirSync(folder + 'art')
  .filter((f) => f.endsWith('LICENSE.txt'))
  .map((f) => read(folder + 'art/' + f))
  .join('\n');
html = html
  .replace(/<link rel="preload"[^>]*>/, '')
  .replace('./assets/video/riftbound_intro_3d_loop.webm', () => data('assets/video/riftbound_intro_3d_loop.webm'))
  .replace('./art/rift.svg', data('art/rift.svg'))
  .replace(/<link rel="stylesheet"[^>]*>/, () => '<style>/* ' + notices + ' */\n' + css + '</style>')
  .replace(
    /<script type="module"[^>]*><\/script>/,
    () =>
      '<script>' +
      (process.argv.includes('--east') ? 'globalThis.__eastTest=true;' : '') +
      'globalThis.__riftArt=' +
      JSON.stringify(art) +
      '</script>\n<script type="module">\n' +
      js.replace(/<\/script/gi, '<\\/script') +
      '\n</script>',
  );
const filename = process.argv.includes('--east')
  ? 'Riftbound-Eastern-Marches-Optimised.html'
  : lab
    ? 'Riftbound-Living-World-Lab.html'
    : 'Riftbound-Ascendant.html';
writeFileSync(filename, html);
console.log('Created ' + filename);
