// Keeps the code easy to navigate (no browser needed): AGENTS.md lists every module, files stay small, and game
// logic stays independent of the page. The rules are explained in AGENTS.md.
import fs from 'node:fs';

const MAX_LINES = 900;
const LOGIC = /^(core|world|player|items|combat|enemies|encounters|quests)\//;
const files = fs.readdirSync('src', { recursive: true }).map(f => f.replace(/\\/g, '/')).filter(f => f.endsWith('.js'));
const guide = fs.readFileSync('AGENTS.md', 'utf8');
const problems = [];

for (const f of files) {
  const text = fs.readFileSync('src/' + f, 'utf8'), lines = text.split('\n').length;
  if (!guide.includes('`' + f + '`')) problems.push(`${f}: not listed in AGENTS.md`);
  if (!text.startsWith('//')) problems.push(`${f}: should start with a one-line comment saying what it is for`);
  if (lines > MAX_LINES) problems.push(`${f}: ${lines} lines (max ${MAX_LINES}): split it`);
  // In Firefox a canvas of one's own takes one of the 200 places on the graphics card (see render/canvas.js).
  if (f !== 'render/canvas.js' && /createElement\(\s*['"`]canvas['"`]|new OffscreenCanvas/.test(text.replace(/^\s*\/\/.*$/gm, '')))
    problems.push(`${f}: makes its own canvas (use stillCanvas() or liveCanvas() from render/canvas.js)`);
  if (!LOGIC.test(f) || f.endsWith('.draw.js') || f === 'core/loop.js') continue; // the loop connects logic and display
  const code = text.replace(/^\s*\/\/.*$/gm, '');
  const page = code.match(/\b(document|localStorage|ctx)\b/);
  if (page) problems.push(`${f}: game logic uses "${page[0]}" (use core/events.js instead)`);
  for (const [, from] of code.matchAll(/from '([^']+)'/g))
    if (/\/(ui|audio|render)\//.test(from) && !from.endsWith('render/canvas.js')) problems.push(`${f}: game logic imports ${from}`);
}
for (const [, f] of guide.matchAll(/`((?:core|world|player|items|combat|enemies|encounters|quests|render|ui|audio|save|net|debug)\/[\w./]+\.js)`/g))
  if (!files.includes(f)) problems.push(`AGENTS.md mentions ${f}, which does not exist`);

if (problems.length) { console.error('STRUCTURE TEST FAILED\n- ' + problems.join('\n- ')); process.exit(1); }
console.log(`Structure test passed (${files.length} modules)`);
