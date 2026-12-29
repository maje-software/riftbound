// Rebuild the four ORISON masters and prove every 24-bit stereo sample survived the cuts.
import { strict as assert } from 'node:assert';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { readFileSync } from 'node:fs';

const folder = process.argv[2];
if (!folder) throw Error('Usage: node scripts/orison-audio.mjs <folder containing both original WAVs>');
const movements = [
  [
    'The-Last-Calculation',
    'e959e7da9c0a4acf73703124e56349cf6c151d22c0ba6b93a2b41895304f31c9',
    'awakening',
    3100800,
    'calculation',
    17280000,
  ],
  [
    'Annihilation-Mode',
    '06f6b56b882de3338599028fcb6c6a5a71c8b07bb91fb3b10f089b7d542a170e',
    'warning',
    208800,
    'annihilation',
    8320000,
  ],
];
const pcm = (file) => execFileSync('ffmpeg', ['-v', 'error', '-i', file, '-f', 's24le', '-'], { maxBuffer: 128 * 1024 ** 2 });
for (const [name, hash, lead, cut, loop, frames] of movements) {
  const wav = join(folder, 'ORISON-' + name + '.wav');
  assert.equal(createHash('sha256').update(readFileSync(wav)).digest('hex'), hash, wav);
  const original = pcm(wav);
  assert.equal(original.length, (cut + frames) * 6);
  for (const [piece, start, end] of [
    [lead, 0, cut],
    [loop, cut, cut + frames],
  ]) {
    const flac = 'public/assets/music/orison-' + piece + '.flac';
    const input = original.subarray(start * 6, end * 6);
    execFileSync(
      'ffmpeg',
      [
        '-v',
        'error',
        '-y',
        '-f',
        's24le',
        '-ar',
        '48000',
        '-ac',
        '2',
        '-i',
        '-',
        '-c:a',
        'flac',
        '-compression_level',
        '8',
        flac,
      ],
      { input },
    );
    assert.ok(input.equals(pcm(flac)), flac);
    console.log(flac, end - start, 'frames, identical PCM');
  }
}
