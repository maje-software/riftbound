// Check module reachability and presentation boundaries without starting the game.
import { parseSync } from 'vite';
import { posix as path } from 'node:path';
import fs from 'node:fs';

const MAX_LINES = 900;
const LOGIC = /^(core|world|player|items|combat|enemies|encounters|quests)\//;
const files = fs.readdirSync('src', { recursive: true }).map(f => f.replace(/\\/g, '/')).filter(f => f.endsWith('.js'));
const guide = fs.readFileSync('AGENTS.md', 'utf8');
const problems = [];
const graph = new Map();

for (const f of files) {
  const text = fs.readFileSync('src/' + f, 'utf8'), lines = text.split('\n').length;
  if (process.argv.includes('--list')) console.log(f, text.split('\n',1)[0].slice(2).trim());
  const { module: mod, errors } = parseSync(f, text);
  for (const error of errors) problems.push(f + ' ' + error.message);
  const requests = [
    ...mod.staticImports.map(i => i.moduleRequest.value),
    ...mod.staticExports.flatMap(e => e.entries.map(i => i.moduleRequest?.value)),
    ...mod.dynamicImports.map(({ moduleRequest: {start, end} }) => text.slice(start, end).match(/^(['"`])([^'"`]+)\1$/)?.[2]),
  ];
  const deps = new Set();
  for (const request of requests) {
    if (!request?.startsWith('.') && !request?.startsWith('/src/')) continue;
    const name = request.split(/[?#]/)[0];
    const target = name.startsWith('/src/') ? name.slice(5) : path.join(path.dirname(f), name);
    if (target.endsWith('.js')) deps.add(target);
  }
  graph.set(f, deps);
  if (!text.startsWith('//')) problems.push(`${f}: should start with a one-line comment saying what it is for`);
  if (lines > MAX_LINES) problems.push(`${f}: ${lines} lines (max ${MAX_LINES}): split it`);
  // In Firefox a canvas of one's own takes one of the 200 places on the graphics card (see render/canvas.js).
  if (f !== 'render/canvas.js' && /createElement\(\s*['"`]canvas['"`]|new OffscreenCanvas/.test(text.replace(/^\s*\/\/.*$/gm, '')))
    problems.push(`${f}: makes its own canvas (use stillCanvas() or liveCanvas() from render/canvas.js)`);
  if (!LOGIC.test(f) || f.endsWith('.draw.js') || f === 'core/loop.js') continue; // the loop connects logic and display
  const code = text.replace(/^\s*\/\/.*$/gm, '');
  const page = code.match(/\b(document|localStorage|ctx)\b/);
  if (page) problems.push(`${f}: game logic uses "${page[0]}" (use core/events.js instead)`);
  for (const target of deps)
    if (/^(ui|audio|render)\//.test(target) && target !== 'render/canvas.js') problems.push(`${f}: game logic imports ${target}`);
}
// Player slots must be constructible without loading the game, saves or world generation.
const stateDeps = new Set(['core/state.js']);
for (const f of stateDeps) {
  for (const dep of graph.get(f) || []) {
    if (dep === 'core/state.js') problems.push(f + ': circular import back to core/state.js');
    stateDeps.add(dep);
  }
}
const reachable = new Set(['main.js']);
for (const f of reachable) {
  for (const dep of graph.get(f) || []) {
    if (!graph.has(dep)) problems.push(`${f}: missing module ${dep}`);
    reachable.add(dep);
  }
}
for (const f of files) if (!reachable.has(f)) problems.push(`${f}: unreachable from src/main.js`);
for (const [, f] of guide.matchAll(/`((?:core|world|player|items|combat|enemies|encounters|quests|render|ui|audio|save|net|debug)\/[\w./]+\.js)`/g))
  if (!files.includes(f)) problems.push(`AGENTS.md mentions ${f}, which does not exist`);

if (problems.length) { console.error('STRUCTURE TEST FAILED\n- ' + problems.join('\n- ')); process.exit(1); }
console.log(`Structure test passed (${files.length} modules)`);
