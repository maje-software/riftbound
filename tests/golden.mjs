// The recorded side of both replays (replay.mjs, coop-replay.mjs): fingerprints of the checkpoints, the comparison with the
// recording in tests/golden, and which fields changed.
import crypto from 'node:crypto';
import fs from 'node:fs';

const at = (name) => new URL('./golden/' + name, import.meta.url);
const sha = (text) => crypto.createHash('sha1').update(text).digest('hex').slice(0, 16);
// checkpoints: [{ label, t, s: the snapshot as text }]
const fingerprints = (checkpoints) => checkpoints.map(({ label, t, s }) => ({ label, t, hash: sha(s) }));
// The full snapshots behind the recording, only on this machine (ignored by git): they are what a difference is explained with.
const fullFile = (name) => at(name.replace('replay', 'replay.full'));
const keepFull = (name, checkpoints) =>
  fs.writeFileSync(fullFile(name), JSON.stringify(checkpoints.map(({ label, t, s }) => ({ label, t, s: JSON.parse(s) }))));

export function record(name, head, checkpoints) {
  fs.writeFileSync(at(name), JSON.stringify({ ...head, checkpoints: fingerprints(checkpoints) }, null, 1) + '\n');
  keepFull(name, checkpoints);
  console.log('Recorded tests/golden/' + name);
}

// '' when everything is as recorded. Otherwise what differs, in words.
export function compare(name, checkpoints) {
  const golden = JSON.parse(fs.readFileSync(at(name), 'utf8')).checkpoints,
    current = fingerprints(checkpoints),
    bad = golden.findIndex((g, i) => current[i]?.hash !== g.hash);
  if (bad < 0 && current.length === golden.length) {
    keepFull(name, checkpoints);
    return '';
  }
  if (bad < 0) return `the replay goes on after the ${golden.length} recorded checkpoints (${current.length} now)`;
  const { label, t } = golden[bad];
  if (!current[bad]) return `the replay ends before checkpoint ${bad} (${label}, t=${t}s)`;
  return `the replay differs from checkpoint ${bad} on (${label}, t=${t}s)${changes(name, bad, checkpoints[bad])}`;
}
function changes(name, i, { s }) {
  if (!fs.existsSync(fullFile(name))) return '. No full snapshots of an earlier run on this machine to compare with';
  const was = JSON.parse(fs.readFileSync(fullFile(name), 'utf8'))[i]?.s,
    list = [];
  const walk = (a, b, path) => {
    if (list.length >= 15) return;
    if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) {
      if (a !== b) list.push(`${path}: ${JSON.stringify(a)?.slice(0, 90)} -> ${JSON.stringify(b)?.slice(0, 90)}`);
      return;
    }
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) walk(a[k], b[k], path + '.' + k);
  };
  walk(was, JSON.parse(s), 'state');
  return list.length
    ? '. First differences to the last run that matched (then -> now):\n  ' + list.join('\n  ')
    : '. The last full snapshots on this machine are the same: the recording is older than them';
}
