// npm test: starts its own Vite dev server, runs every test against it, then shuts it down.
import { createServer } from 'vite';
import { spawn } from 'node:child_process';

// Async on purpose: the Vite server runs in this process and must keep answering while a test runs.
const run = (file, url, extra = []) => new Promise(resolve => spawn(process.execPath, [file, url, ...extra], { stdio: 'inherit' }).on('exit', code => resolve(code)));
// A private relay for the network test, so npm test doesn't depend on `npm run relay`.
const RELAY_PORT = 8799;
const relay = spawn(process.execPath, ['server/relay.js'], { env: { ...process.env, PORT: String(RELAY_PORT) }, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 400));

const server = await createServer({ server: { port: 5199 }, logLevel: 'error' });
await server.listen();
const url = server.resolvedUrls.local[0];
console.log(`Test server: ${url}\n`);

const tests = [
  ['code structure and agent guide', 'tests/structure.mjs'],
  ['smoke test', 'tests/smoke.mjs'],
  ['same seed -> same world', 'tests/world-determinism.mjs'],
  ['Deep Wilds and guarded caches', 'tests/deep-wilds.mjs'],
  ['classes, guarded chests, dungeon, saving', 'tests/covenant.mjs', ['--relay', `ws://localhost:${RELAY_PORT}`]],
  ['golden replay', 'tests/replay.mjs'],
  ['co-op replay (2 players)', 'tests/coop-replay.mjs'],
  ['network: host + guest via relay', 'tests/net-test.mjs', ['--relay', `ws://localhost:${RELAY_PORT}`]],
  ['lobby: host and join from the title screen', 'tests/lobby-test.mjs', ['--relay', `ws://localhost:${RELAY_PORT}`]],
];
const failed = [];
for (const [name, file, extra] of tests) {
  console.log(`--- ${name} ---`);
  if (await run(file, url, extra) !== 0) failed.push(name);
  console.log('');
}
await server.close();
relay.kill();
console.log(failed.length ? `FAILED: ${failed.join(', ')}` : `All ${tests.length} test suites passed`);
process.exit(failed.length ? 1 : 0);
