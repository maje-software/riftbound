// Check module reachability and presentation boundaries without starting the game.
import { parseSync } from 'vite';
import { posix as path } from 'node:path';
import fs from 'node:fs';
import { CLASS_DEFS, RACE_DEFS } from '../src/player/classes.js';

const MAX_LINES = 900;
const LOGIC = /^(core|world|player|items|combat|enemies|encounters|quests)\//;
// What game logic may not import, and the three places where it has to.
const OUTSIDE = /^(ui|audio|render|net|save)\//;
const ALLOWED = ['render/canvas.js', 'core/seed.js net/joinSeed.js', 'core/update.js net/guest.js'];
// The largest group of modules that import each other in circles. It works as long as none of them reads another one while it
// loads. Lower this number whenever the group gets smaller.
const MAX_KNOT = 111;
const files = fs
  .readdirSync('src', { recursive: true })
  .map((f) => f.replace(/\\/g, '/'))
  .filter((f) => f.endsWith('.js'));
const guide = fs.readFileSync('AGENTS.md', 'utf8');
const problems = [];
const graph = new Map();

for (const f of files) {
  const text = fs.readFileSync('src/' + f, 'utf8'),
    lines = text.split('\n').length;
  if (process.argv.includes('--list')) console.log(f, text.split('\n', 1)[0].slice(2).trim());
  const { module: mod, errors } = parseSync(f, text);
  for (const error of errors) problems.push(f + ' ' + error.message);
  const requests = [
    ...mod.staticImports.map((i) => i.moduleRequest.value),
    ...mod.staticExports.flatMap((e) => e.entries.map((i) => i.moduleRequest?.value)),
    ...mod.dynamicImports.map(({ moduleRequest: { start, end } }) => text.slice(start, end).match(/^(['"`])([^'"`]+)\1$/)?.[2]),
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
  if (
    f !== 'render/canvas.js' &&
    /createElement\(\s*['"`]canvas['"`]|new OffscreenCanvas/.test(text.replace(/^\s*\/\/.*$/gm, ''))
  )
    problems.push(`${f}: makes its own canvas (use stillCanvas() or liveCanvas() from render/canvas.js)`);
  if (!LOGIC.test(f) || f.endsWith('.draw.js') || f === 'core/loop.js') continue; // the loop connects logic and display
  const code = text.replace(/^\s*\/\/.*$/gm, '');
  const page = code.match(/\b(document|localStorage|ctx)\b/);
  if (page) problems.push(`${f}: game logic uses "${page[0]}" (use core/events.js instead)`);
  for (const target of deps)
    if (OUTSIDE.test(target) && !ALLOWED.includes(target) && !ALLOWED.includes(f + ' ' + target))
      problems.push(`${f}: game logic imports ${target}`);
}
// Player slots must be constructible without loading the game, saves or world generation.
const stateDeps = new Set(['core/state.js']);
for (const f of stateDeps) {
  for (const dep of graph.get(f) || []) {
    if (dep === 'core/state.js') problems.push(f + ': circular import back to core/state.js');
    stateDeps.add(dep);
  }
}
const importsOf = (start) => {
  const seen = new Set(graph.get(start));
  for (const f of seen) for (const dep of graph.get(f) || []) seen.add(dep);
  return seen;
};
for (const [f, deps] of graph) for (const dep of deps) if (!graph.has(dep)) problems.push(`${f}: missing module ${dep}`);
const all = new Map(files.map((f) => [f, importsOf(f)]));
const reachable = all.get('main.js').add('main.js');
const knot = files.map((f) => [...all.get(f)].filter((g) => all.get(g)?.has(f))).sort((a, b) => b.length - a.length)[0];
if (knot.length > MAX_KNOT)
  problems.push(`${knot.length} modules import each other in circles (max ${MAX_KNOT}). See what the newest import pulls in`);
// A new class or race has to answer every question that the others answer.
for (const table of [CLASS_DEFS, RACE_DEFS]) {
  const fields = new Set(Object.values(table).flatMap((d) => Object.keys(d)));
  for (const [id, d] of Object.entries(table))
    for (const field of fields) if (d[field] === undefined) problems.push(`player/classes.js: ${id} has no "${field}"`);
}
for (const f of files) if (!reachable.has(f)) problems.push(`${f}: unreachable from src/main.js`);
for (const [, f] of guide.matchAll(
  /`((?:core|world|player|items|combat|enemies|encounters|quests|render|ui|audio|save|net|debug)\/[\w./]+\.js)`/g,
))
  if (!files.includes(f)) problems.push(`AGENTS.md mentions ${f}, which does not exist`);

if (problems.length) {
  console.error('STRUCTURE TEST FAILED\n- ' + problems.join('\n- '));
  process.exit(1);
}
console.log(`Structure test passed (${files.length} modules, ${knot.length} of them in one circle)`);
