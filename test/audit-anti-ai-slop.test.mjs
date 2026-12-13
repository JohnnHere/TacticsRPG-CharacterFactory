import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { PNG } from 'pngjs';
import {
  ROOT, inside, write, json, readJSON, hash, charDir, loadCharacter,
  expectedSlots, digest, approval, canonicalPackageTreeSha256,
} from '../src/core.mjs';
import { savePNG, decode, validate } from '../src/images.mjs';
import { auditGuardrails } from '../src/guardrails.mjs';
import {
  checkAseprite, executeAseprite, verifyMasterRoundTrip, ARMED_REQUIRED_LAYERS,
} from '../src/aseprite.mjs';
import { buildGoldenLineup } from '../src/lineup.mjs';

function cli(...args) {
  return spawnSync(process.execPath, [path.join(ROOT, 'src/cli.mjs'), ...args], {
    cwd: ROOT, encoding: 'utf8', timeout: 60000,
  });
}
function ok(res, label = '') {
  assert.equal(res.status, 0, `${label} failed (exit ${res.status}):\nSTDOUT: ${res.stdout}\nSTDERR: ${res.stderr}`);
}

// Master palette colors (exact swatches from config/master-materials.gpl, muted saturation <= 0.40)
const C = {
  OUTLINE: [0x0C, 0x0F, 0x12, 255],
  SKIN_SHAD: [0x1A, 0x34, 0x1C, 255],
  SKIN_MID: [0x2E, 0x52, 0x2C, 255],
  SKIN_BASE: [0x48, 0x76, 0x3A, 255],
  SKIN_HI: [0x6A, 0x96, 0x48, 255],
  IRON_DARK: [0x14, 0x14, 0x1A, 255],
  IRON_SHAD: [0x28, 0x2C, 0x34, 255],
  IRON_MID: [0x40, 0x46, 0x52, 255],
  IRON_HI: [0x60, 0x6A, 0x78, 255],
  LEATHER_DARK: [0x3E, 0x30, 0x24, 255],
  LEATHER_MID: [0x5E, 0x4A, 0x36, 255],
  LEATHER_HI: [0x7E, 0x64, 0x4A, 255],
  TUNIC_DARK: [0x54, 0x28, 0x1E, 255],
  TUNIC_MID: [0x7C, 0x3A, 0x28, 255],
};

function setPx(img, x, y, rgba) {
  if (x < 0 || y < 0 || x >= img.width || y >= img.height) return;
  const i = (y * img.width + x) * 4;
  img.data[i] = rgba[0]; img.data[i + 1] = rgba[1]; img.data[i + 2] = rgba[2]; img.data[i + 3] = rgba[3];
}
function fillRect(img, x0, y0, w, h, rgba) {
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) setPx(img, x, y, rgba);
}
function applyClosedOutline(img) {
  const { width: w, height: h, data } = img;
  const mask = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) if (data[i * 4 + 3] > 0) mask[i] = 1;
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!mask[y * w + x]) continue;
      let edge = false;
      for (const [dx, dy] of dirs) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h || !mask[ny * w + nx]) { edge = true; break; }
      }
      if (edge) setPx(img, x, y, C.OUTLINE);
    }
  }
  return img;
}

/**
 * Draws a genuinely distinct, non-mirrored 128x128 or 256x256 body sprite grounded at groundY
 * matching heavy-armored-robust height (~118px, inside [116..122]), master-materials palette,
 * low-medium avg saturation (~0.25), top-left lighting, and 100% closed #0C0F12 outline.
 */
function makeGuardrailSprite({ width = 128, height = 128, groundY = 126, dir = 'front_r', bobY = 0, attackPose = 0, withWeapon = false }) {
  const img = new PNG({ width, height });
  const cx = Math.floor(width / 2);
  const footY = groundY; // bottom-most opaque pixel lands at groundY

  // Distinct asymmetric silhouette per direction so front_r != mirror(front_l) and back_r != mirror(back_l)
  const dirConfig = {
    front_r: { headDx: 2, pauldronSide: -1, armLeftH: 26, armRightH: 38, capeDx: -14, capeW: 12, beltShift: 1 },
    front_l: { headDx: -5, pauldronSide: 1, armLeftH: 40, armRightH: 22, capeDx: 10, capeW: 16, beltShift: -3 },
    back_r: { headDx: 4, pauldronSide: -1, armLeftH: 30, armRightH: 24, capeDx: -18, capeW: 20, beltShift: 2 },
    back_l: { headDx: -3, pauldronSide: 1, armLeftH: 24, armRightH: 36, capeDx: 4, capeW: 22, beltShift: -2 },
  }[dir] ?? { headDx: 0, pauldronSide: -1, armLeftH: 30, armRightH: 30, capeDx: -10, capeW: 12, beltShift: 0 };

  const topHeadY = footY - 117 + bobY; // 118px tall when bobY=0, 119px when bobY=-1 (inside [116..122])

  // Legs (planted firmly at footY so foot contact stays rock-solid across frames)
  fillRect(img, cx - 15, footY - 38, 12, 39, C.LEATHER_MID);
  fillRect(img, cx - 15, footY - 38, 5, 39, C.LEATHER_HI); // top-left light
  fillRect(img, cx + 3, footY - 38, 12, 39, C.LEATHER_DARK);
  fillRect(img, cx + 3, footY - 38, 5, 22, C.LEATHER_MID);

  // Armored chest & tunic (heavy forged iron + dark tunic keeps avg saturation muted ~0.25)
  fillRect(img, cx - 18 + dirConfig.beltShift, topHeadY + 28, 36, 54, C.IRON_SHAD);
  fillRect(img, cx - 18 + dirConfig.beltShift, topHeadY + 28, 16, 30, C.IRON_MID);
  fillRect(img, cx - 16 + dirConfig.beltShift, topHeadY + 30, 8, 16, C.IRON_HI);
  fillRect(img, cx - 14 + dirConfig.beltShift, topHeadY + 60, 28, 22, C.TUNIC_DARK);
  fillRect(img, cx - 14 + dirConfig.beltShift, topHeadY + 60, 12, 14, C.TUNIC_MID);
  fillRect(img, cx + dirConfig.capeDx, topHeadY + 34, dirConfig.capeW, 46, C.IRON_DARK);

  // Asymmetric pauldron on one shoulder only (breaks horizontal silhouette symmetry)
  const pX = dirConfig.pauldronSide < 0 ? cx - 28 : cx + 12;
  fillRect(img, pX, topHeadY + 24, 16, 18, C.IRON_MID);
  fillRect(img, pX + 1, topHeadY + 25, 8, 9, C.IRON_HI);

  // Arms (distinct heights & reach per view)
  fillRect(img, cx - 26, topHeadY + 38, 10, dirConfig.armLeftH, C.SKIN_BASE);
  fillRect(img, cx - 26, topHeadY + 38, 4, Math.min(14, dirConfig.armLeftH), C.SKIN_HI);
  fillRect(img, cx + 16 + attackPose, topHeadY + 36, 10, dirConfig.armRightH, C.SKIN_MID);
  fillRect(img, cx + 20 + attackPose, topHeadY + 46, 6, Math.max(10, dirConfig.armRightH - 10), C.SKIN_SHAD);

  // Head
  const hx = cx - 11 + dirConfig.headDx;
  fillRect(img, hx, topHeadY, 22, 28, C.SKIN_BASE);
  fillRect(img, hx + 1, topHeadY + 1, 10, 12, C.SKIN_HI);
  fillRect(img, hx + 11, topHeadY + 12, 10, 14, C.SKIN_SHAD);
  if (dir.startsWith('back_')) {
    fillRect(img, hx + 1, topHeadY + 1, 20, 18, C.IRON_MID);
    fillRect(img, hx + 2, topHeadY + 2, 9, 9, C.IRON_HI);
  } else {
    fillRect(img, hx + 2, topHeadY + 1, 18, 7, C.IRON_DARK);
  }

  // Optional weapon attached cleanly to the right hand (used in 256x256 armed frames)
  if (withWeapon) {
    fillRect(img, cx + 22 + attackPose, topHeadY + 14, 8, 42, C.IRON_MID);
    fillRect(img, cx + 22 + attackPose, topHeadY + 14, 4, 34, C.IRON_HI);
    fillRect(img, cx + 18 + attackPose, topHeadY + 54, 16, 5, C.LEATHER_HI);
  }

  return applyClosedOutline(img);
}

function makeWeaponIcon96() {
  const img = new PNG({ width: 96, height: 96 });
  fillRect(img, 42, 16, 12, 50, C.IRON_MID);
  fillRect(img, 43, 17, 5, 44, C.IRON_HI);
  fillRect(img, 34, 62, 28, 7, C.LEATHER_HI);
  fillRect(img, 44, 69, 8, 14, C.LEATHER_DARK);
  return applyClosedOutline(img);
}

const asepriteCheck = checkAseprite();

// ---------------------------------------------------------------------------
// 1. Frozen anchor integrity & separated Style-Reference vs Gate 3 governance
// ---------------------------------------------------------------------------
test('ancora congelada orc-v1.guardrails-v11: hashes intactos, aprovacao de estilo separada do Gate 3 e historico preservado', () => {
  const frozen = readJSON(path.join(ROOT, 'config/frozen-anchors.json'));
  const golden = readJSON(path.join(ROOT, 'config/golden-lineup.json'));
  const anchor = frozen.anchors['orc-v1.guardrails-v11'];
  assert.ok(anchor, 'config/frozen-anchors.json deve declarar orc-v1.guardrails-v11');

  const distDir = path.join(ROOT, 'dist/orc-v1/guardrails-v11');
  const distContract = readJSON(path.join(distDir, 'unity-handoff-contract.json'));
  const distTree = canonicalPackageTreeSha256(path.join(distDir, 'Assets/Resources/Characters/OrcWarrior'));
  assert.equal(distTree.fileCount, 292);
  assert.equal(distTree.packageTreeSha256, anchor.packageTreeSha256);
  assert.equal(distContract.packageTreeSha256, anchor.packageTreeSha256);

  const unityOrcDir = path.resolve(ROOT, '../TacticsRPG/Assets/Resources/Characters/OrcWarrior');
  if (fs.existsSync(unityOrcDir)) {
    const unityTree = canonicalPackageTreeSha256(unityOrcDir);
    assert.equal(unityTree.fileCount, 292);
    assert.equal(unityTree.packageTreeSha256, anchor.packageTreeSha256, 'OrcWarrior instalado no Unity nao pode ser alterado');
  }

  const heavy = golden.triadSlots.find(t => t.slotId === 'heavy-armored-robust');
  assert.ok(heavy, 'Slot heavy-armored-robust obrigatorio em golden-lineup.json');
  assert.equal(heavy.styleReferenceApproval, 'CREATOR_APPROVED');
  assert.equal(heavy.gate3Status, 'PENDING_CREATOR');

  // Historical frozen states untouched
  assert.ok(fs.existsSync(path.join(ROOT, 'characters/orc-v1/source/complete-v1')));
  assert.ok(fs.existsSync(path.join(ROOT, 'characters/orc-v1/source/rear-recovery-v2')));
  assert.ok(fs.existsSync(path.join(ROOT, 'characters/orc-v1/source/final-candidate-v10/candidate28manifest.json')));
});

// ---------------------------------------------------------------------------
// 2. Real Aseprite round-trip: Idle 128x128 + Armed 256x256 4-layer + negative flattened & wrong timing
// ---------------------------------------------------------------------------
test('Aseprite round-trip real: Idle + AttackSwordA 4 camadas passam; mestre achatado e timing divergente falham', {
  skip: asepriteCheck.status !== 'AVAILABLE' ? 'Aseprite indisponivel' : false,
}, () => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'factory-ase-roundtrip-'));
  try {
    const idleAse = path.join(temp, 'idle_front_r.aseprite');
    const armedAse = path.join(temp, 'sword_a_front_r.aseprite');
    const flatArmedAse = path.join(temp, 'sword_a_flat.aseprite');
    const badTimingAse = path.join(temp, 'idle_bad_timing.aseprite');

    const lua = `
local outDir = app.params["out"]
local function makeColor(r,g,b,a) return Color{r=r,g=g,b=b,a=a} end
local cOut = makeColor(12,15,18,255)
local cSkin = makeColor(72,118,58,255)
local cIron = makeColor(96,106,120,255)
local cHand = makeColor(106,150,72,255)
local function paintRect(img, x0, y0, w, h, col)
  for y = y0, y0+h-1 do for x = x0, x0+w-1 do img:drawPixel(x, y, col) end end
end

-- 1) Idle 128x128 5f [400,450,500,450,400]
do
  local durs = {0.400, 0.450, 0.500, 0.450, 0.400}
  local spr = Sprite(128, 128, ColorMode.RGB)
  spr.layers[1].name = "body"
  for i = 2, #durs do spr:newEmptyFrame() end
  for i = 1, #durs do
    spr.frames[i].duration = durs[i]
    local img = Image(128, 128, ColorMode.RGB)
    local bob = (i == 3) and -1 or 0
    paintRect(img, 54, 60 + bob, 20, 67 - bob, cOut)
    paintRect(img, 55, 61 + bob, 18, 65 - bob, cSkin)
    spr:newCel(spr.layers[1], spr.frames[i], img, Point(0, 0))
  end
  spr:saveAs(outDir .. "/idle_front_r.aseprite")
  spr:close()
end

-- 2) Armed Attack 256x256 14f 4 layers [weaponBack, body, weaponFront, handFront] visibleInterval [2,11]
do
  local durs = {0.030,0.065,0.035,0.050,0.045,0.035,0.030,0.035,0.035,0.100,0.055,0.080,0.045,0.090}
  local spr = Sprite(256, 256, ColorMode.RGB)
  local lBack = spr.layers[1]; lBack.name = "weaponBack"
  local lBody = spr:newLayer(); lBody.name = "body"
  local lFront = spr:newLayer(); lFront.name = "weaponFront"
  local lHand = spr:newLayer(); lHand.name = "handFront"
  for i = 2, #durs do spr:newEmptyFrame() end
  for i = 1, #durs do
    local idx0 = i - 1
    spr.frames[i].duration = durs[i]
    local bodyImg = Image(256, 256, ColorMode.RGB)
    paintRect(bodyImg, 118, 124, 20, 67, cOut)
    paintRect(bodyImg, 119, 125, 18, 65, cSkin)
    spr:newCel(lBody, spr.frames[i], bodyImg, Point(0, 0))
    if idx0 >= 2 and idx0 <= 11 then
      local backImg = Image(256, 256, ColorMode.RGB)
      paintRect(backImg, 108, 140, 8, 10, cIron)
      spr:newCel(lBack, spr.frames[i], backImg, Point(0, 0))
      local wImg = Image(256, 256, ColorMode.RGB)
      paintRect(wImg, 140 + idx0, 130, 8, 28, cIron)
      spr:newCel(lFront, spr.frames[i], wImg, Point(0, 0))
      local hImg = Image(256, 256, ColorMode.RGB)
      paintRect(hImg, 136, 146, 6, 6, cHand)
      spr:newCel(lHand, spr.frames[i], hImg, Point(0, 0))
    end
  end
  spr:saveAs(outDir .. "/sword_a_front_r.aseprite")
  spr:close()
end

-- 3) Flattened single-layer armed master (negative fixture)
do
  local durs = {0.030,0.065,0.035,0.050,0.045,0.035,0.030,0.035,0.035,0.100,0.055,0.080,0.045,0.090}
  local spr = Sprite(256, 256, ColorMode.RGB)
  spr.layers[1].name = "Layer 1"
  for i = 2, #durs do spr:newEmptyFrame() end
  for i = 1, #durs do
    spr.frames[i].duration = durs[i]
    local img = Image(256, 256, ColorMode.RGB)
    paintRect(img, 118, 124, 20, 67, cSkin)
    spr:newCel(spr.layers[1], spr.frames[i], img, Point(0, 0))
  end
  spr:saveAs(outDir .. "/sword_a_flat.aseprite")
  spr:close()
end

-- 4) Bad timing uniform 100ms Idle (negative fixture)
do
  local spr = Sprite(128, 128, ColorMode.RGB)
  spr.layers[1].name = "body"
  for i = 2, 5 do spr:newEmptyFrame() end
  for i = 1, 5 do
    spr.frames[i].duration = 0.100
    local img = Image(128, 128, ColorMode.RGB)
    paintRect(img, 54, 60, 20, 67, cSkin)
    spr:newCel(spr.layers[1], spr.frames[i], img, Point(0, 0))
  end
  spr:saveAs(outDir .. "/idle_bad_timing.aseprite")
  spr:close()
end
`;
    const scriptPath = path.join(temp, 'build_fixtures.lua');
    write(scriptPath, lua);
    executeAseprite(asepriteCheck.executable, ['--script-param', `out=${temp}`, '--script', scriptPath]);

    // Positive: Idle round-trip
    const idleRT = verifyMasterRoundTrip({
      sourcePath: idleAse,
      expectedDurationsMs: [400, 450, 500, 450, 400],
      expectedGroundY: 126,
      expectedLayers: ['body'],
    });
    assert.equal(idleRT.status, 'PASS', JSON.stringify(idleRT, null, 2));
    assert.deepEqual(idleRT.durationsMs, [400, 450, 500, 450, 400]);

    // Positive: Armed 4-layer round-trip (exact layer order, durations, visibleInterval [2,11], layers-off body)
    const armedRT = verifyMasterRoundTrip({
      sourcePath: armedAse,
      expectedLayers: ARMED_REQUIRED_LAYERS,
      expectedDurationsMs: [30, 65, 35, 50, 45, 35, 30, 35, 35, 100, 55, 80, 45, 90],
      expectedGroundY: 190,
      visibleInterval: [2, 11],
      verifyLayersOff: true,
    });
    assert.equal(armedRT.status, 'PASS', JSON.stringify(armedRT, null, 2));
    assert.deepEqual(armedRT.layers, ARMED_REQUIRED_LAYERS);
    assert.equal(armedRT.checks.find(c => c.check === 'layers-off-body')?.status, 'PASS');
    assert.equal(armedRT.checks.find(c => c.check === 'visible-interval')?.status, 'PASS');

    // Negative A: Flattened single-layer armed master FAILS
    const flatRT = verifyMasterRoundTrip({
      sourcePath: flatArmedAse,
      expectedLayers: ARMED_REQUIRED_LAYERS,
      expectedDurationsMs: [30, 65, 35, 50, 45, 35, 30, 35, 35, 100, 55, 80, 45, 90],
      expectedGroundY: 190,
      visibleInterval: [2, 11],
      verifyLayersOff: true,
    });
    assert.equal(flatRT.status, 'FAIL');
    assert.ok(flatRT.checks.some(c => c.check === 'layer-order' && c.status === 'FAIL'));

    // Negative B: Divergent timing (uniform 100ms vs idle-balanced-v1) FAILS
    const badTimingRT = verifyMasterRoundTrip({
      sourcePath: badTimingAse,
      expectedDurationsMs: [400, 450, 500, 450, 400],
      expectedGroundY: 126,
    });
    assert.equal(badTimingRT.status, 'FAIL');
    assert.ok(badTimingRT.checks.some(c => c.check === 'manifest-durations-match' && c.status === 'FAIL'));
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
  }
});

// ---------------------------------------------------------------------------
// 3. Guardrails detector regressions: mirrored-mask+relight, same-count different palette,
//    missing directional view, ambiguous REQUIRES_ARTISTIC_REVIEW
// ---------------------------------------------------------------------------
test('guardrails-check: reprova mascara espelhada relight, paleta diferente com mesma contagem e vista faltante; emite REQUIRES_ARTISTIC_REVIEW', () => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'factory-guardrails-neg-'));
  try {
    // A) Mirrored silhouette mask with fresh top-left lighting (maskMirrorIoU = 100%, rgbMatch < 50%) -> FAIL!
    const mirrorDir = path.join(temp, 'mirror-relight', 'Idle');
    fs.mkdirSync(mirrorDir, { recursive: true });
    const fr = makeGuardrailSprite({ dir: 'front_r' });
    const flRelit = new PNG({ width: 128, height: 128 });
    for (let y = 0; y < 128; y++) {
      for (let x = 0; x < 128; x++) {
        const srcX = 127 - x;
        const si = (y * 128 + srcX) * 4;
        if (fr.data[si + 3] === 0) continue;
        const col = (x < 64 && y < 70) ? C.IRON_HI : (x >= 64 && y >= 70 ? C.IRON_DARK : C.IRON_MID);
        setPx(flRelit, x, y, col);
      }
    }
    applyClosedOutline(flRelit);
    savePNG(path.join(mirrorDir, 'test_idle_front_r_00.png'), fr);
    savePNG(path.join(mirrorDir, 'test_idle_front_l_00.png'), flRelit);
    savePNG(path.join(mirrorDir, 'test_idle_back_r_00.png'), makeGuardrailSprite({ dir: 'back_r' }));
    savePNG(path.join(mirrorDir, 'test_idle_back_l_00.png'), makeGuardrailSprite({ dir: 'back_l' }));

    const mirrorRep = auditGuardrails({ dir: path.join(temp, 'mirror-relight'), kind: 'character', allowFrozenAnchorExceptions: false });
    assert.ok(mirrorRep.failures.some(f => f.check === 'no-mirror-flip'),
      'Mascara espelhada com nova iluminacao deve falhar no-mirror-flip: ' + JSON.stringify(mirrorRep.failures));

    // B) Distinct palettes with IDENTICAL color count (14 vs 14 colors, totally different hues!) -> FAIL cross-view-material-palette!
    const palDir = path.join(temp, 'diff-palette', 'Idle');
    fs.mkdirSync(palDir, { recursive: true });
    const cleanA = makeGuardrailSprite({ dir: 'front_r' });
    const foreignB = makeGuardrailSprite({ dir: 'front_l' });
    const colorMap = new Map();
    const foreignSwatches = [
      [50, 120, 180], [70, 140, 200], [40, 90, 150], [110, 60, 140], [130, 80, 160],
      [90, 50, 120], [50, 130, 130], [70, 150, 150], [40, 100, 110], [150, 90, 130],
      [120, 70, 150], [60, 110, 170], [80, 130, 190], [100, 65, 135],
    ];
    let nextIdx = 0;
    for (let i = 0; i < foreignB.data.length; i += 4) {
      if (foreignB.data[i + 3] === 0) continue;
      const key = `${foreignB.data[i]},${foreignB.data[i + 1]},${foreignB.data[i + 2]}`;
      if (key === '12,15,18') continue;
      if (!colorMap.has(key)) colorMap.set(key, foreignSwatches[nextIdx++ % foreignSwatches.length]);
      const rep = colorMap.get(key);
      foreignB.data[i] = rep[0]; foreignB.data[i + 1] = rep[1]; foreignB.data[i + 2] = rep[2];
    }
    savePNG(path.join(palDir, 'test_idle_front_r_00.png'), cleanA);
    savePNG(path.join(palDir, 'test_idle_front_l_00.png'), foreignB);
    savePNG(path.join(palDir, 'test_idle_back_r_00.png'), makeGuardrailSprite({ dir: 'back_r' }));
    savePNG(path.join(palDir, 'test_idle_back_l_00.png'), makeGuardrailSprite({ dir: 'back_l' }));

    const palRep = auditGuardrails({ dir: path.join(temp, 'diff-palette'), kind: 'character', allowFrozenAnchorExceptions: false });
    assert.ok(palRep.failures.some(f => f.check === 'cross-view-material-palette'),
      'Paleta distinta com mesma contagem deve falhar cross-view-material-palette: ' + JSON.stringify(palRep.failures));

    // C) Missing directional view (3 of 4 views) -> FAIL four-views-complete!
    const missDir = path.join(temp, 'missing-view', 'Idle');
    fs.mkdirSync(missDir, { recursive: true });
    savePNG(path.join(missDir, 'test_idle_front_r_00.png'), makeGuardrailSprite({ dir: 'front_r' }));
    savePNG(path.join(missDir, 'test_idle_front_l_00.png'), makeGuardrailSprite({ dir: 'front_l' }));
    savePNG(path.join(missDir, 'test_idle_back_r_00.png'), makeGuardrailSprite({ dir: 'back_r' }));
    const missRep = auditGuardrails({ dir: path.join(temp, 'missing-view'), kind: 'character', requireFourViews: true });
    assert.ok(missRep.failures.some(f => f.check === 'four-views-complete'),
      'Conjunto com 3 de 4 vistas deve falhar four-views-complete');

    // D) Ambiguous diagnostic (90-96.5% mask IoU band) emits REQUIRES_ARTISTIC_REVIEW
    const ambDir = path.join(temp, 'ambiguous-mirror', 'Idle');
    fs.mkdirSync(ambDir, { recursive: true });
    const baseFr = makeGuardrailSprite({ dir: 'front_r' });
    const nearMirror = new PNG({ width: 128, height: 128 });
    for (let y = 0; y < 128; y++) {
      for (let x = 0; x < 128; x++) {
        const si = (y * 128 + (127 - x)) * 4;
        if (baseFr.data[si + 3] === 0) continue;
        setPx(nearMirror, x, y, [baseFr.data[si], baseFr.data[si + 1], baseFr.data[si + 2], 255]);
      }
    }
    // Add ~6% asymmetric accessory mass so maskMirrorIoU lands in [90%, 97%)
    fillRect(nearMirror, 86, 54, 10, 34, C.IRON_MID);
    applyClosedOutline(nearMirror);
    savePNG(path.join(ambDir, 'test_idle_front_r_00.png'), baseFr);
    savePNG(path.join(ambDir, 'test_idle_front_l_00.png'), nearMirror);
    savePNG(path.join(ambDir, 'test_idle_back_r_00.png'), makeGuardrailSprite({ dir: 'back_r' }));
    savePNG(path.join(ambDir, 'test_idle_back_l_00.png'), makeGuardrailSprite({ dir: 'back_l' }));
    const ambRep = auditGuardrails({ dir: path.join(temp, 'ambiguous-mirror'), kind: 'character', allowFrozenAnchorExceptions: false });
    assert.ok(ambRep.summary.REQUIRES_ARTISTIC_REVIEW > 0,
      'Faixa ambigua deve emitir REQUIRES_ARTISTIC_REVIEW: ' + JSON.stringify(ambRep.summary));
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
  }
});

// ---------------------------------------------------------------------------
// 4. Level-3 historical reference blocking, calibration pilot policy, stop-on-first-break,
//    legacy compose blocking on active profile
// ---------------------------------------------------------------------------
test('governanca: bloqueia Nivel 3, piloto unico em categoria pendente, stop-on-first-break e compose legado em perfil ativo', () => {
  const id1 = 'test-cal-' + crypto.randomBytes(4).toString('hex');
  const id2 = 'test-cal2-' + crypto.randomBytes(4).toString('hex');
  const idNoFlag = 'test-noflag-' + crypto.randomBytes(4).toString('hex');
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'factory-gov-'));
  try {
    // Level-3 historical references (01, 02, 06, 08, 09) blocked in outfit --from
    assert.notEqual(cli('outfit', '--from', 'orc-pixellab-08', '--id', 'test-bad-l3', '--job', 'Warrior').status, 0);
    assert.notEqual(cli('outfit', '--from', 'orc-pixellab-01', '--id', 'test-bad-l3b', '--job', 'Warrior').status, 0);

    // Pending category ("Humanoide médio" -> Humano):
    // Without --calibration-pilot -> BLOCKED immediately at new
    const noFlagRes = cli('new', '--id', idNoFlag, '--race', 'Humano', '--job', 'Warrior');
    assert.notEqual(noFlagRes.status, 0, 'Personagem sem --calibration-pilot em categoria pendente deve ser bloqueado');
    assert.match(noFlagRes.stderr, /PENDING_CALIBRATION|calibration-pilot/i);

    // 1st pilot WITH --calibration-pilot -> AUTHORIZED!
    ok(cli('new', '--id', id1, '--race', 'Humano', '--job', 'Warrior', '--calibration-pilot'), '1st calibration pilot');

    // 2nd character (batch expansion) in same pending category -> BLOCKED!
    const batchRes = cli('new', '--id', id2, '--race', 'Humano', '--job', 'Archer', '--calibration-pilot');
    assert.notEqual(batchRes.status, 0, '2o personagem em categoria pendente deve ser bloqueado');
    assert.match(batchRes.stderr, /lote|piloto|calibracao/i);

    // Legacy compose is BLOCKED on active production profile
    const lm = path.join(temp, 'layers.json');
    json(lm, { schemaVersion: 1, frames: [] });
    const compRes = cli('compose', '--id', id1, '--manifest', lm);
    assert.notEqual(compRes.status, 0);
    assert.match(compRes.stderr, /proibido|legad/i);

    // Level-3 reference blocked on import --ref
    const pngPath = path.join(temp, 'c.png');
    savePNG(pngPath, makeGuardrailSprite({ dir: 'front_r' }));
    const refRes = cli('import', '--id', id1, '--kind', 'concept', '--input', pngPath, '--name', 'c1', '--ref', 'ideas/unique-characters-or-npcs/orc-pixellab-08');
    assert.notEqual(refRes.status, 0);
    assert.match(refRes.stderr, /Nivel 3/i);

    // Stop-on-first-break: changes_requested blocks advancing stages
    ok(cli('import', '--id', id1, '--kind', 'concept', '--input', pngPath, '--name', 'c1', '--route', 'aseprite-only'));
    ok(cli('review', '--id', id1, '--gate', 'concept', '--decision', 'changes_requested', '--reviewer', 'SYNTHETIC TEST', '--evidence', 'Falha proposital de silhueta.'));
    const blockedPrep = cli('prepare', '--id', id1, '--purpose', 'base');
    assert.notEqual(blockedPrep.status, 0);
  } finally {
    for (const cid of [id1, id2, idNoFlag]) {
      const d = charDir(cid);
      if (fs.existsSync(d)) fs.rmSync(d, { recursive: true, force: true });
    }
    fs.rmSync(temp, { recursive: true, force: true });
  }
});

// ---------------------------------------------------------------------------
// 5. FULL END-TO-END ACTIVE PRODUCTION FLOW (factory-manifest-v1 default) +
//    real Aseprite master + 1x Identity Proof + strict guardrails + export +
//    isolated Quarantine handoff + tamper detection + stale approval detection
// ---------------------------------------------------------------------------
test('fluxo completo no perfil ativo padrao (factory-manifest-v1) -> lineup 1x -> export estrito -> stage-quarantine isolado -> adulteracao/stale falham', {
  skip: asepriteCheck.status !== 'AVAILABLE' ? 'Aseprite indisponivel' : false,
}, () => {
  const charId = 'test-act-' + crypto.randomBytes(4).toString('hex');
  const runtimeId = 'TestActiveOrcFixture';
  const dir = charDir(charId);
  const distDir = inside(path.join(ROOT, 'dist'), charId);
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'factory-active-e2e-'));
  const isolatedQuarantine = path.join(temp, 'Quarantine', runtimeId);
  const lineupOut = path.join(temp, 'lineup-out');

  try {
    // 1. Create on DEFAULT active profile (NO --profile legacy!) in calibrated category (Orc -> heavy-armored-robust)
    ok(cli('new', '--id', charId, '--race', 'Orc', '--job', 'Warrior', '--weapons', 'SwordA', '--runtime-id', runtimeId), 'new active');
    const specPath = path.join(dir, 'character.json');
    let spec = readJSON(specPath);
    assert.equal(spec.profile.schema, 'factory-manifest-v1');
    assert.equal(spec.profile.visibilityPolicy, 'attack-only-v1');
    assert.equal(spec.profile.idleStandard, 'idle-balanced-v1');
    assert.equal(spec.profile.ppu, 100);
    assert.equal(spec.profile.meshType, 'FullRect');
    assert.ok(spec.profile.clips.AttackSwordA, 'AttackSwordA deve estar configurado');

    // 2. Identity Proof 1x incomplete blocks production advance even with approved concept
    const conceptPng = path.join(temp, 'concept.png');
    savePNG(conceptPng, makeGuardrailSprite({ dir: 'front_r' }));
    ok(cli('import', '--id', charId, '--kind', 'concept', '--input', conceptPng, '--name', 'base-concept', '--route', 'aseprite-only'), 'import concept');
    ok(cli('review', '--id', charId, '--gate', 'concept', '--decision', 'approved', '--reviewer', 'SYNTHETIC TEST', '--evidence', 'Fixture conceito inicial'), 'approve concept initial');
    assert.notEqual(cli('prepare', '--id', charId, '--purpose', 'base').status, 0, 'identityProof1x com TBD deve bloquear prepare --purpose base');

    // Fill complete identityProof1x (updating character.json invalidates prior concept digest -> re-approve concept!)
    spec = readJSON(specPath);
    spec.identityProof1x = {
      ...spec.identityProof1x,
      belongsToIndividual: 'Orc veterano de fronteira com ombro esquerdo assimetrico e manto de ferro escuro',
      belongsToJob: 'Guerreiro de vanguarda com peitoral forjado e tunica curta legivel sem arma a 1x',
      dominantHand: 'right',
      localizedAsymmetries: ['Ombreira unica no ombro esquerdo', 'Manto lateral assimetrico no flanco esquerdo'],
      unarmedDistinguishingSignals: [
        'Silhueta de ombreira unilateral legivel sem cor e sem arma a 1x',
        'Recorte de manto lateral escuro contrastando com peitoral forjado',
      ],
      closestLibraryCandidate: {
        id: 'orc-v1',
        reason: 'Mesma categoria corporal robusta (Orc Guerreiro)',
        differentiationAt1x: 'Ombreira unica no ombro esquerdo e manto assimetrico quebram a silhueta em 1x',
      },
    };
    json(specPath, spec);
    // Changing character.json MUST invalidate the old concept approval (hash-bound approval!)
    assert.equal(approval(spec, dir, 'concept'), null, 'Editar character.json deve invalidar aprovacao anterior do conceito');
    ok(cli('review', '--id', charId, '--gate', 'concept', '--decision', 'approved', '--reviewer', 'SYNTHETIC TEST', '--evidence', 'Conceito aprovado com identityProof1x completo'), 're-approve concept');
    ok(cli('prepare', '--id', charId, '--purpose', 'base'), 'prepare base after identityProof1x');

    // 3. Create real .aseprite master in source/aseprite/ so provenance & digest bind to editable master
    const masterDir = path.join(dir, 'source', 'aseprite');
    fs.mkdirSync(masterDir, { recursive: true });
    const masterIdleAse = path.join(masterDir, 'idle_front_r.aseprite');
    savePNG(path.join(temp, 'seed_front_r.png'), makeGuardrailSprite({ dir: 'front_r' }));
    executeAseprite(asepriteCheck.executable, [path.join(temp, 'seed_front_r.png'), '--save-as', masterIdleAse]);

    // Importing active sprite WITHOUT --master is BLOCKED!
    const baseSlot = expectedSlots(spec, 'base')[0];
    assert.notEqual(cli('import', '--id', charId, '--kind', 'sprite', '--input', path.join(temp, 'seed_front_r.png'), '--slot', baseSlot).status, 0,
      'import sprite no perfil ativo sem --master .aseprite deve falhar');

    // Single native image SUFFICES to explore stage=base!
    ok(cli('import', '--id', charId, '--kind', 'sprite', '--input', path.join(temp, 'seed_front_r.png'), '--slot', baseSlot,
      '--master', 'source/aseprite/idle_front_r.aseprite', '--route', 'aseprite-only'), 'import single base');
    ok(cli('validate', '--id', charId, '--stage', 'base'), 'single image validates stage=base');

    // Advancing to directions with only 1 view MUST FAIL!
    assert.notEqual(cli('validate', '--id', charId, '--stage', 'directions').status, 0, 'stage=directions com 1 vista deve falhar');
    assert.notEqual(cli('prepare', '--id', charId, '--purpose', 'representative').status, 0, 'avancar para representative sem 4 vistas aprovadas deve falhar');

    // Verify route provenance recorded literal UNAVAILABLE for unexposed fields
    const assetsLog = readJSON(path.join(dir, 'assets.json'));
    const spriteRecord = assetsLog.find(a => a.file === `sprites/${baseSlot}`);
    assert.equal(spriteRecord.route, 'aseprite-only');
    assert.equal(spriteRecord.seed, 'UNAVAILABLE');
    assert.equal(spriteRecord.jobId, 'UNAVAILABLE');
    assert.ok(/^[0-9a-f]{64}$/.test(spriteRecord.masterSha256));

    // 4. Populate remaining 3 directional views -> validate directions -> approve base -> prepare representative
    for (const d of ['front_l', 'back_r', 'back_l']) {
      const p = path.join(temp, `seed_${d}.png`);
      savePNG(p, makeGuardrailSprite({ dir: d }));
      const slot = `Idle/${spec.profile.clips.Idle.filePrefix}_${d}_00.png`;
      ok(cli('import', '--id', charId, '--kind', 'sprite', '--input', p, '--slot', slot,
        '--master', 'source/aseprite/idle_front_r.aseprite', '--route', 'aseprite-only'), `import ${d}`);
    }
    ok(cli('validate', '--id', charId, '--stage', 'directions'), 'validate 4 directions');
    ok(cli('review', '--id', charId, '--gate', 'base', '--decision', 'approved', '--reviewer', 'SYNTHETIC TEST', '--evidence', '4 vistas distintas aprovadas'), 'approve base');
    ok(cli('prepare', '--id', charId, '--purpose', 'representative'), 'prepare representative');

    // 5. Complete representative 1x clip (Idle 5f x 4 dirs) -> validate representative -> approve representative
    for (const d of ['back_l', 'back_r', 'front_r', 'front_l']) {
      for (let f = 1; f < 5; f++) {
        const bob = f === 2 ? -1 : 0;
        savePNG(path.join(dir, 'sprites', `Idle/${spec.profile.clips.Idle.filePrefix}_${d}_0${f}.png`),
          makeGuardrailSprite({ dir: d, bobY: bob }));
      }
    }
    ok(cli('validate', '--id', charId, '--stage', 'representative'), 'validate representative');
    ok(cli('review', '--id', charId, '--gate', 'representative', '--decision', 'approved', '--reviewer', 'SYNTHETIC TEST', '--evidence', 'Clipe representativo 1x aprovado'), 'approve representative');
    ok(cli('prepare', '--id', charId, '--purpose', 'animation'), 'prepare full animation');

    // 6. Populate all remaining slots in active profile (Walk, AttackUnarmed, Hit, Defeat, AttackSwordA 256x256, Weapons/recruit-sword.png 96x96)
    for (const slot of expectedSlots(spec, 'full')) {
      const target = path.join(dir, 'sprites', slot);
      if (fs.existsSync(target)) continue;
      if (slot.startsWith('Weapons/')) {
        savePNG(target, makeWeaponIcon96());
        continue;
      }
      const m = slot.match(/^([^/]+)\/.*_(back_l|back_r|front_r|front_l)_(\d+)\.png$/);
      assert.ok(m, `Unexpected slot format: ${slot}`);
      const [, clipName, dirName, idxStr] = m;
      const idx = Number(idxStr);
      const isArmed = clipName === 'AttackSwordA';
      const bobY = (idx % 2 === 1 && clipName !== 'Defeat') ? -1 : 0;
      const withWeapon = isArmed && idx >= 2 && idx <= 11;
      savePNG(target, makeGuardrailSprite({
        width: isArmed ? 256 : 128,
        height: isArmed ? 256 : 128,
        groundY: isArmed ? 190 : 126,
        dir: dirName,
        bobY,
        attackPose: isArmed ? Math.min(4, idx % 5) : 0,
        withWeapon,
      }));
    }

    ok(cli('validate', '--id', charId, '--stage', 'full'), 'validate full');
    ok(cli('review', '--id', charId, '--gate', 'consistency', '--decision', 'approved', '--reviewer', 'SYNTHETIC TEST', '--evidence', 'Inventario ativo completo aprovado', '--gate-6of6', 'YES,YES,YES,YES,YES,YES'), 'approve consistency');

    // 7. Build 1x Identity Proof lineup sheet + HTML
    const lineupRes = buildGoldenLineup({ characterId: charId, outDir: lineupOut, kind: 'character' });
    assert.ok(fs.existsSync(lineupRes.sheetPng));
    assert.ok(fs.existsSync(lineupRes.html));
    const htmlText = fs.readFileSync(lineupRes.html, 'utf8');
    assert.match(htmlText, /Silhueta/i);
    assert.match(htmlText, /Escala de Cinza|Valores/i);
    assert.match(htmlText, /Prova de Identidade/i);
    assert.match(htmlText, /Ombreira unica no ombro esquerdo/);

    // 8. Export on active profile (runs STRICT guardrails-check on the delivered package!)
    ok(cli('export', '--id', charId), 'export active profile');
    const builds = fs.readdirSync(distDir);
    assert.equal(builds.length, 1);
    const buildPath = path.join(distDir, builds[0]);
    const contract = readJSON(path.join(buildPath, 'unity-handoff-contract.json'));
    const hashesDoc = readJSON(path.join(buildPath, 'hashes.json'));
    const manifest = readJSON(path.join(buildPath, 'Assets/Resources/Characters', runtimeId, 'factory-manifest.json'));
    assert.equal(contract.guardrailsSummary.FAIL, 0);
    assert.equal(contract.quarantineEntryRequired, true);
    assert.equal(contract.status.creatorApproval, 'PENDING_CREATOR');
    assert.equal(contract.status.unityAuthorized, false);
    assert.equal(Object.keys(manifest.clips).length, 24);
    assert.equal(Object.keys(hashesDoc.hashes).length, contract.fileCount);

    // 9. Stage to isolated Quarantine directory (demo of Factory -> Quarantine handoff)
    ok(cli('stage-quarantine', '--build', buildPath, '--target', isolatedQuarantine), 'stage-quarantine');
    assert.ok(fs.existsSync(path.join(isolatedQuarantine, 'factory-manifest.json')));
    assert.ok(fs.existsSync(path.join(isolatedQuarantine, 'hashes.json')));
    assert.ok(fs.existsSync(path.join(isolatedQuarantine, 'unity-handoff-contract.json')));
    assert.equal(canonicalPackageTreeSha256(isolatedQuarantine).packageTreeSha256, contract.packageTreeSha256);

    // 10. Negative: Tampered package (1 byte changed after export) FAILS stage-quarantine!
    const exportedPng = path.join(buildPath, 'Assets/Resources/Characters', runtimeId, 'Idle', `${spec.profile.clips.Idle.filePrefix}_front_r_00.png`);
    const origBytes = fs.readFileSync(exportedPng);
    const tamperedBytes = Buffer.from(origBytes);
    tamperedBytes[tamperedBytes.length - 1] ^= 0xFF;
    fs.writeFileSync(exportedPng, tamperedBytes);
    const tamperRes = cli('stage-quarantine', '--build', buildPath, '--target', path.join(temp, 'QuarantineTampered'));
    assert.notEqual(tamperRes.status, 0, 'Pacote adulterado deve falhar stage-quarantine');
    assert.match(tamperRes.stderr, /adulterado/i);
    fs.writeFileSync(exportedPng, origBytes);

    // 11. Negative: Stale approval — modifying the editable .aseprite master invalidates digest & blocks export!
    assert.ok(approval(spec, dir, 'consistency'));
    fs.appendFileSync(masterIdleAse, Buffer.from([0x00]));
    assert.equal(approval(spec, dir, 'consistency'), null, 'Alterar mestre .aseprite deve invalidar aprovacao consistency');
    assert.notEqual(cli('export', '--id', charId).status, 0, 'Aprovacao obsoleta apos edicao do mestre deve bloquear export');
  } finally {
    if (fs.existsSync(dir)) fs.rmSync(dir, { recursive: true, force: true });
    if (fs.existsSync(distDir)) fs.rmSync(distDir, { recursive: true, force: true });
    fs.rmSync(temp, { recursive: true, force: true });
  }
});
