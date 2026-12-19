// Build the portable Node server and an offline HTML file from the same compiled game.
import { rolldown } from 'rolldown';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { extname, parse } from 'node:path';
const read = (p) => readFileSync(p, 'utf8');
const server = await rolldown({ input: 'server/play.js', platform: 'node', external: ['bufferutil', 'utf-8-validate'] });
await server.write({
  file: 'play.cjs',
  format: 'cjs',
  banner: '/* Includes ws under its MIT licence.\n' + read('node_modules/ws/LICENSE') + '\n*/',
});
await server.close();

const mime = {
  '.webm': 'video/webm',
  '.mp3': 'audio/mpeg',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
};
function data(name) {
  return 'data:' + mime[extname(name)] + ';base64,' + readFileSync('dist/' + name).toString('base64');
}
const art = {};
for (const f of ['grove.webp', 'meadow.webp', 'realm.webp']) art[parse(f).name] = data('art/' + f);
for (const f of readdirSync('dist/assets')) if (mime[extname(f)]) art[parse(f).name] = data('assets/' + f);
for (const f of readdirSync('dist/assets/music')) if (f.endsWith('.mp3')) art['music-' + f] = data('assets/music/' + f);
let html = read('dist/index.html');
const js = read('dist/' + html.match(/src="\.\/(assets\/[^"]+\.js)"/)[1]);
const css = read('dist/' + html.match(/href="\.\/(assets\/[^"]+\.css)"/)[1]).replace(
  /url\(\.\.\/(art\/[^)]+)\)/g,
  (_, name) => 'url(' + data(name) + ')',
);
const notices = readdirSync('dist/art')
  .filter((f) => f.endsWith('LICENSE.txt'))
  .map((f) => read('dist/art/' + f))
  .join('\n');
html = html
  .replace(/<link rel="preload"[^>]*>/, '')
  .replace('./assets/video/riftbound_portal_3d_loop.webm', () => data('assets/video/riftbound_portal_3d_loop.webm'))
  .replace('./art/rift.svg', data('art/rift.svg'))
  .replace(/<link rel="stylesheet"[^>]*>/, () => '<style>/* ' + notices + ' */\n' + css + '</style>')
  .replace(
    /<script type="module"[^>]*><\/script>/,
    () =>
      '<script>globalThis.__riftArt=' +
      JSON.stringify(art) +
      '</script>\n<script type="module">\n' +
      js.replace(/<\/script/gi, '<\\/script') +
      '\n</script>',
  );
writeFileSync('Riftbound-Nightgate-Solo.html', html);
console.log('Created Riftbound-Nightgate-Solo.html');
