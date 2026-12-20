// Run a prebuilt copy and its room relay on a trusted local network. No source, saves or directory browsing are served.
import './relay.js';
import { createServer } from 'node:http';
import { join, extname } from 'node:path';
import { readFileSync, readdirSync } from 'node:fs';
import { networkInterfaces } from 'node:os';

const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.webm': 'video/webm',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.mp3': 'audio/mpeg',
  '.txt': 'text/plain; charset=utf-8',
};
const files = new Map();
function asset(name) {
  const type = types[extname(name)];
  if (type) files.set('/' + name, { type, data: readFileSync(join('dist', name)) });
}
asset('index.html');
for (const folder of ['assets', 'assets/music', 'assets/video', 'art']) {
  for (const file of readdirSync(join('dist', folder), { withFileTypes: true }))
    if (file.isFile()) asset(folder + '/' + file.name);
}
files.set('/', files.get('/index.html'));
const port = Number(process.env.GAME_PORT) || 5173;
const server = createServer((req, res) => {
  const item = files.get(req.url.split('?')[0]);
  if (!item || !['GET', 'HEAD'].includes(req.method)) {
    res.writeHead(404);
    res.end();
    return;
  }
  let data = item.data, status = 200;
  if (item.type === 'video/webm') {
    // Browsers jump to WebM cue points before the entire movie has arrived.
    res.setHeader('Accept-Ranges', 'bytes');
    const range = req.method === 'GET' && /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
    if (range && (range[1] || range[2])) {
      const total = data.length;
      const start = range[1] ? Number(range[1]) : Math.max(0, total - Number(range[2]));
      const end = range[1] && range[2] ? Math.min(total - 1, Number(range[2])) : total - 1;
      if (start > end) {
        res.writeHead(416, { 'Content-Range': 'bytes */' + total });
        res.end();
        return;
      }
      res.setHeader('Content-Range', 'bytes ' + start + '-' + end + '/' + total);
      data = data.subarray(start, end + 1);
      status = 206;
    }
  }
  res.writeHead(status, {
    'Content-Type': item.type,
    'Content-Length': data.length,
    'Cache-Control': 'no-cache',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
  });
  res.end(req.method === 'GET' ? data : undefined);
});
server.listen(port, '0.0.0.0', () => {
  console.log('\nRIFTBOUND  /  SOVEREIGNS\n');
  console.log('On this computer, open http://localhost:' + port + '/');
  console.log('For other players on this network, use the address of this computer on your shared Wi-Fi or Ethernet.');
  try {
    for (const a of Object.values(networkInterfaces()).flat())
      if (a.family === 'IPv4' && !a.internal) console.log('    http://' + a.address + ':' + port + '/');
  } catch {
    console.log('No adapter list available. Find your LAN address in your network settings.');
  }
  console.log(
    'Choose Host game. Share the five letters with friends who opened the same server.\nLeave this terminal open while playing. Press Ctrl+C to stop.\n',
  );
});
