import { readFileSync, writeFileSync } from 'node:fs';
import { rolldown } from 'rolldown';
const read = (p) => readFileSync(p, 'utf8');
const inline = (uri, mime) => 'data:' + mime + ';base64,' + readFileSync(uri).toString('base64');
const files = { chapel: inline('chapel.jpg', 'image/jpeg'), sky: inline('arenaSky.jpg', 'image/jpeg') };
const painter = await rolldown({ input: 'relicThread.js', platform: 'browser' });
files.painter = (await painter.generate({ format: 'iife', minify: true })).output[0].code;
await painter.close();
const notices = [];
for (const font of ['cinzel', 'barlow-condensed']) {
  files[font] = inline('public/art/' + font + '.woff2', 'font/woff2');
  notices.push(read('public/art/' + font + '-LICENSE.txt'));
}
const bundle = await rolldown({ input: 'altar.js', platform: 'browser' });
const {
  output: [{ code }],
} = await bundle.generate({ format: 'es', minify: true });
await bundle.close();
const doc = read('trial.html').replace(
  '<script type="module" src="./altar.js"></script>',
  () =>
    '<script>/* ' +
    notices.join('\n') +
    ' */\nglobalThis.assets=' +
    JSON.stringify(files).replace(/<\/script/gi, '<\\/script') +
    '</script><script type="module">' +
    code.replace(/<\/script/gi, '<\\/script') +
    '</script>',
);
writeFileSync(process.argv[2] || 'Riftbound-Duel.html', doc);
