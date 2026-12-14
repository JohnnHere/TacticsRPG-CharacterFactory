const fs = require('fs');
const path = require('path');
const assert = require('assert/strict');
const { PNG } = require('pngjs');

const d = __dirname + '/';
const img = (p) => PNG.sync.read(fs.readFileSync(d + p + '.png')).data;
const a = img('old');
const b = img('new');
const frame = 'orc_defeat_front_r_04';
const size = 128 * 128 * 4;

assert.equal(a.length, 20 * size);
assert.equal(b.length, a.length);

// Verify frame 4 (0-based) in both vertical sheets matches individual PNGs bit-for-bit
assert(a.subarray(size * 4, size * 5).equals(img('../playtest-v4-matte/package/Defeat/' + frame)));
assert(b.subarray(size * 4, size * 5).equals(img(frame)));

// Verify layers, frameTags, and durations in reopened Aseprite master
const l = require('./old.json');
const r = require('./new.json');
assert.deepEqual(l.meta.layers, r.meta.layers);
assert.deepEqual(l.meta.frameTags, r.meta.frameTags);
assert.deepEqual(l.frames.map((f) => f.duration), r.frames.map((f) => f.duration));

// Load official 27-color OrcWarrior_v11.gpl palette
const gplText = fs.readFileSync(path.join(d, '../playtest-v3/evidence/OrcWarrior_v11.gpl'), 'utf8');
const validHex = new Set();
for (const line of gplText.split(/\r?\n/)) {
  const m = line.trim().match(/^(\d+)\s+(\d+)\s+(\d+)\b/);
  if (m) {
    const hex = [Number(m[1]), Number(m[2]), Number(m[3])].map((v) => v.toString(16).padStart(2, '0')).join('');
    validHex.add(hex);
  }
}
assert.equal(validHex.size, 27);

const changes = [];
let alphaToZero = 0;
let zeroToAlpha = 0;
for (let j = 0; j < a.length; j += 4) {
  const fIdx = Math.floor(j / size);
  if (fIdx === 4 && b[j + 3] !== 0) {
    assert.equal(b[j + 3], 255, 'Binary alpha required');
    const hex = b.toString('hex', j, j + 3);
    assert(validHex.has(hex), 'Foreign color outside V11 GPL: #' + hex);
  }
  if (a.readUInt32BE(j) !== b.readUInt32BE(j)) {
    const px = (j / 4) % 128;
    const py = Math.floor((j % size) / 512);
    assert.equal(fIdx, 4, 'Only frame 4 (front_r F04) may change; changed frame ' + fIdx);
    assert(px >= 80 && px <= 101 && py >= 92 && py <= 116, `Out-of-bounds edit at (${px},${py})`);
    if (a[j + 3] === 255 && b[j + 3] === 0) alphaToZero++;
    if (a[j + 3] === 0 && b[j + 3] === 255) zeroToAlpha++;
    changes.push([
      px,
      py,
      a[j + 3] ? a.toString('hex', j, j + 3) : 'transparent',
      b[j + 3] ? b.toString('hex', j, j + 3) : 'transparent',
    ]);
  }
}

assert(changes.length > 0);
const report = {
  frame,
  changedPixels: changes.length,
  trimmedTopknotSilhouettePixels: alphaToZero,
  addedSilhouettePixels: zeroToAlpha,
  unchangedFrames: 19,
  paletteForeignColors: 0,
  editBounds: { xMin: 80, xMax: 100, yMin: 92, yMax: 116 },
  durationsMs: r.frames.slice(0, 5).map((f) => f.duration),
  changes,
};
fs.writeFileSync(d + 'diff.json', JSON.stringify(report, null, 2));
console.log(JSON.stringify({ ...report, changes: undefined }, null, 2));
