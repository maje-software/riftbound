// Run a prebuilt copy and its room relay on a trusted local network. No source, saves or directory browsing are served.
import './relay.js';
import { createServer } from 'node:http';
import { join, extname } from 'node:path';
import { createReadStream, statSync, readdirSync } from 'node:fs';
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
  '.wav': 'audio/wav',
  '.flac': 'audio/flac',
  '.txt': 'text/plain; charset=utf-8',
};
const STREAMED = new Set(['video/webm', 'audio/mpeg', 'audio/wav', 'audio/flac']); // may be asked for in parts: Safari insists on it for sound
// The build names its scripts and styles after what is in them: a changed one has another name, so the old may be kept for ever.
const NAMED_BY_CONTENT = /-[\w-]{8}\.(js|css)$/;
// Everything the build has put into dist, however deep: address -> what to answer.
const files = new Map();
function collect(folder = '') {
  for (const entry of readdirSync(join('dist', folder), { withFileTypes: true })) {
    const name = folder + entry.name,
      type = types[extname(name)];
    if (entry.isDirectory()) collect(name + '/');
    if (!entry.isFile() || !type) continue;
    const file = join('dist', name),
      { size, mtimeMs } = statSync(file);
    files.set('/' + name, { type, file, size, changed: Math.floor(mtimeMs / 1000) * 1000, fixed: NAMED_BY_CONTENT.test(name) });
  }
}
collect();
files.set('/', files.get('/index.html'));
const port = Number(process.env.GAME_PORT) || 5173;
const server = createServer((req, res) => {
  const item = files.get(req.url.split('?')[0]);
  if (!item || !['GET', 'HEAD'].includes(req.method)) {
    res.writeHead(404);
    res.end();
    return;
  }
  const headers = {
    'Cache-Control': item.fixed ? 'public, max-age=31536000, immutable' : 'no-cache', // no-cache: ask first whether it changed
    'Last-Modified': new Date(item.changed).toUTCString(),
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
  };
  if (Date.parse(req.headers['if-modified-since']) >= item.changed) {
    res.writeHead(304, headers);
    res.end();
    return;
  }
  let size = item.size,
    status = 200,
    rangeOptions;
  if (STREAMED.has(item.type)) {
    // Browsers jump to WebM cue points before the entire movie has arrived.
    res.setHeader('Accept-Ranges', 'bytes');
    const range = req.method === 'GET' && /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
    if (range && (range[1] || range[2])) {
      const total = item.size;
      const start = range[1] ? Number(range[1]) : Math.max(0, total - Number(range[2]));
      const end = range[1] && range[2] ? Math.min(total - 1, Number(range[2])) : total - 1;
      if (start > end || end >= total) {
        res.writeHead(416, { 'Content-Range': 'bytes */' + total });
        res.end();
        return;
      }
      res.setHeader('Content-Range', 'bytes ' + start + '-' + end + '/' + total);
      rangeOptions = { start, end };
      size = end - start + 1;
      status = 206;
    }
  }
  res.writeHead(status, { ...headers, 'Content-Type': item.type, 'Content-Length': size });
  if (req.method === 'HEAD') return res.end();
  const stream = createReadStream(item.file, rangeOptions);
  stream.on('error', () => res.destroy());
  res.on('close', () => stream.destroy());
  stream.pipe(res);
});
server.on('error', (e) => {
  console.error(
    e.code === 'EADDRINUSE'
      ? `Port ${port} is taken: Riftbound (or another program) is already running on it.`
      : `The game server stops: ${e.message}`,
  );
  process.exit(1);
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
