// npm test: starts its own Vite dev server, runs every test against it, then shuts it down.
import { createServer } from 'vite';
import { spawn } from 'node:child_process';

// Async on purpose: the Vite server runs in this process and must keep answering while a test runs.
const run = (file, url) => new Promise(resolve => spawn(process.execPath, [file, url], { stdio: 'inherit' }).on('exit', code => resolve(code)));

const server = await createServer({ server: { port: 5199 }, logLevel: 'error' });
await server.listen();
const url = server.resolvedUrls.local[0];
console.log(`Test server: ${url}\n`);

const tests = [
  ['smoke test', 'tests/smoke.mjs'],
  ['same seed -> same world', 'tests/world-determinism.mjs'],
  ['golden replay', 'tests/replay.mjs'],
  ['co-op replay (2 players)', 'tests/coop-replay.mjs'],
];
const failed = [];
for (const [name, file] of tests) {
  console.log(`--- ${name} ---`);
  if (await run(file, url) !== 0) failed.push(name);
  console.log('');
}
await server.close();
console.log(failed.length ? `FAILED: ${failed.join(', ')}` : `All ${tests.length} test suites passed`);
process.exit(failed.length ? 1 : 0);
