import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { PNG } from 'pngjs';
import { checkAseprite, executeAseprite } from '../src/aseprite.mjs';
import { ROOT, BODY_ONLY_STATES, hash, json, readJSON, write } from '../src/core.mjs';
import { run } from '../src/cli.mjs';
import { clipContract, preparePlaytest, verifyBuild } from '../tools/import-orc-brawler-playtest.mjs';

const prefix = 'Assets/Resources/Characters/OrcBrawler/';
const directions = ['front_r', 'front_l', 'back_r', 'back_l'];

function scratch() {
  fs.mkdirSync(path.join(ROOT, 'tmp'), { recursive: true });
  return fs.mkdtempSync(path.join(ROOT, 'tmp', 'fixture-brawler-'));
}

test('subconjunto desarmado V11 preserva tempos, nomes e vistas', () => {
  const { clips } = clipContract();
  assert.equal(Object.keys(clips).length, 20);
  assert.equal(Object.values(clips).flatMap(c => c.frames).length, 128);
  for (const dir of directions) {
    const attack = clips[dir + '/AttackUnarmed'];
    assert.equal(attack.state, 'Attack');
    assert.equal(attack.weaponFamily, 'Unarmed');
    assert.equal(attack.frames[0].file, prefix + 'AttackUnarmed/orc_unarmed_' + dir + '_00.png');
    assert.deepEqual(clips[dir + '/Idle'].durationsMs, [400, 450, 500, 450, 400]);
    assert.equal(clips[dir + '/Walk'].frames.length, dir.startsWith('front') ? 16 : 8);
  }
});

test('não aceita .meta no pacote nem escreve no destino final durante validação', () => {
  const input = scratch();
  write(path.join(input, 'package/foo.meta'), 'fixture');
  assert.throws(() => preparePlaytest(input), /extras \[foo.meta\]/);
});

// Retângulos sintéticos com luz e assimetria. Nenhum pixel de personagem real é usado.
function sprite(size, x, frame) {
  const image = new PNG({ width: size, height: size });
  for (let y = 20; y < size - 1; y++) for (let i = 0; i < 40; i++) {
    const edge = i < 2 || i > 37 || y === 20 || y === size - 2;
    const value = edge ? 12 : (i < 20 && y < 40 ? 180 : 48 + (y % 19));
    image.data.set([value, value + 3, value + 6, 255], (y * size + x + i) * 4);
  }
  image.data.set([170, 174, 176, 255], ((50 + frame) * size + x + 5) * 4);
  return PNG.sync.write(image);
}

function fixture(editor) {
  const dir = scratch(), jobs = [];
  fs.mkdirSync(path.join(dir, 'masters'));
  write(path.join(dir, 'evidence/nested/qa.json'), '{}');
  const { clips } = clipContract();
  for (const state of BODY_ONLY_STATES) {
    const frames = [];
    for (const [i, direction] of directions.entries()) {
      for (const frame of clips[direction + '/' + state].frames) {
        const file = path.join(dir, 'package', frame.file.slice(prefix.length));
        write(file, sprite(128, 30 + i * 3, frame.index));
        frames.push({ file, direction, duration: frame.durationMs });
      }
    }
    jobs.push({ name: state, frames, size: 128 });
  }
  const portrait = path.join(dir, 'package/portrait.png');
  write(portrait, sprite(96, 28, 0));
  jobs.push({ name: 'Portrait', frames: [{ file: portrait, duration: 100 }], size: 96 });
  const script = path.join(dir, 'fixture.lua');
  json(path.join(dir, 'jobs.json'), jobs);
  write(script, `
local root = app.params.root
local f = assert(io.open(app.fs.joinPath(root, "jobs.json"), "r"))
local jobs = json.decode(f:read("*a"))
f:close()
for _, job in ipairs(jobs) do
  local s = Sprite(job.size, job.size, ColorMode.RGB)
  s.layers[1].name = "body"
  local first = 1
  for i, entry in ipairs(job.frames) do
    if i > 1 then s:newEmptyFrame() end
    s.frames[i].duration = entry.duration / 1000
    s:newCel(s.layers[1], s.frames[i], Image{ fromFile=entry.file })
  end
  for i, entry in ipairs(job.frames) do
    local nextFrame = job.frames[i + 1]
    if entry.direction and (not nextFrame or nextFrame.direction ~= entry.direction) then
      s:newTag(first, i).name = entry.direction
      first = i + 1
    end
  end
  s:saveAs(app.fs.joinPath(root, "masters", job.name .. ".aseprite"))
  s:close()
end`);
  executeAseprite(editor.executable, ['--script-param', 'root=' + dir, '--script', script]);
  return dir;
}

test('mestres reais, pacote reproduzível, quarentena simulada e adulteração', t => {
  const editor = checkAseprite();
  if (editor.status !== 'AVAILABLE') return t.skip(editor.error);
  const input = fixture(editor);
  const { archive, dist, handoff, history } = preparePlaytest(input);
  assert.deepEqual(verifyBuild(archive, dist), handoff);
  assert.equal(handoff.fileCount, 130);
  assert.equal(handoff.pngCount, 129);
  assert.equal(handoff.guardrailsSummary.filesAudited, 129);
  assert.equal(handoff.status.unityAuthorized, false);
  assert.equal(handoff.promotionBlocked, true);
  assert.equal(history.inventory['evidence/nested/qa.json'], hash('{}'));
  const replay = preparePlaytest(archive);
  assert.deepEqual(replay.handoff, handoff);
  const isolated = path.join(input, 'Quarantine/OrcBrawler');
  run(['stage-quarantine', '--build', dist, '--target', isolated]);
  assert.equal(hash(fs.readFileSync(path.join(isolated, 'hashes.json'))), handoff.quarantineHashesSha256);
  assert.equal(fs.existsSync(path.join(isolated, 'masters')), false);
  const manifest = readJSON(path.join(isolated, 'factory-manifest.json'));
  assert.equal(manifest.runtimeVisualId, 'OrcBrawler');
  assert.equal(manifest.portrait.file, prefix + 'portrait.png');
  assert.deepEqual(manifest.weaponIcons, []);
  assert.equal(manifest.creatorApproval, 'PENDING_CREATOR');
  write(path.join(dist, prefix, 'portrait.png'), 'alterado');
  assert.throws(() => verifyBuild(archive, dist), /árvore/);
  write(path.join(archive, 'evidence/nested/qa.json'), 'alterado');
  assert.throws(() => verifyBuild(archive, dist), /fontes/);
  write(path.join(input, 'package/Idle/orc_idle_front_r_00.png'), sprite(128, 30, 9));
  assert.throws(() => preparePlaytest(input), /rgba-equality/);
});

test('acervo V3 íntegro, paleta exata do Idle V11 e 129 imagens nativas', () => {
  const archive = path.join(ROOT, 'characters/orc-brawler/playtest-v3');
  const history = readJSON(path.join(archive, 'history.json'));
  assert.equal(history.packageTreeSha256, '7268f86928f7fbb6745c6be371c53d5abe9667baea4167f7d7dce2cefe3b82f9');
  assert.equal(hash(JSON.stringify(history.inventory)), history.provenance.sourceDigest);
  const observed = new Set();
  let count = 0;
  for (const [rel, sha] of Object.entries(history.inventory)) {
    const bytes = fs.readFileSync(path.join(archive, rel));
    assert.equal(hash(bytes), sha, rel);
    if (!rel.startsWith('package/')) continue;
    count++;
    const { width, height, data } = PNG.sync.read(bytes);
    assert.equal(width, rel === 'package/portrait.png' ? 96 : 128);
    assert.equal(height, width);
    let ground = -1;
    for (let j = 0; j < data.length; j += 4) {
      if (!data[j + 3]) continue;
      assert.equal(data[j + 3], 255, rel);
      observed.add(data.readUIntBE(j, 3));
      ground = Math.floor(j / (4 * width));
    }
    if (width === 128) assert.equal(ground, 126, rel);
  }
  assert.equal(count, 129);
  const proof = readJSON(path.join(archive, 'evidence/qa/pixel-here.json'));
  assert.deepEqual(proof.summary.counts, { PASS: 129 });
  assert.equal(observed.size, 27);
  assert.deepEqual(observed, new Set(proof.summary.paletteRGB.map(rgb => Buffer.from(rgb).readUIntBE(0, 3))));
  const installed = path.resolve(ROOT, '../TacticsRPG/Assets/Resources/Characters/OrcWarrior/Idle');
  const anchor = path.join(ROOT, 'dist/orc-v1/guardrails-v11/Assets/Resources/Characters/OrcWarrior/Idle');
  const idle = fs.existsSync(installed) ? installed : anchor;
  if (fs.existsSync(idle)) {
    const palette = new Set();
    for (const dir of directions) for (let i = 0; i < 5; i++) {
      const { data } = PNG.sync.read(fs.readFileSync(path.join(idle, 'orc_idle_' + dir + '_0' + i + '.png')));
      for (let j = 0; j < data.length; j += 4) if (data[j + 3] === 255) palette.add(data.readUIntBE(j, 3));
    }
    assert.deepEqual(observed, palette);
  }
});
