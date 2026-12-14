import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { PNG } from 'pngjs';
import { ROOT, readJSON } from '../src/core.mjs';
import { savePNG } from '../src/images.mjs';
import { checkImageGuardrails, auditGuardrails } from '../src/guardrails.mjs';
import { buildGoldenLineup } from '../src/lineup.mjs';

function makeCharSprite({ width = 128, height = 128, outline = [12, 15, 18, 255], shadow = [18, 19, 24, 255], fill = [74, 76, 80, 255], highlight = [176, 178, 180, 255], lightRight = false, semiAlpha = false, speckle = false, extraColors = 0, bottomY = 126 } = {}) {
  const png = new PNG({ width, height });
  const x0 = 40, x1 = 87, y0 = 10, y1 = bottomY;
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const i = (y * width + x) * 4;
      const isBorder = x === x0 || x === x1 || y === y0 || y === y1;
      const isDeepShadow = !isBorder && (x >= 76 || y >= 106);
      const col = isBorder ? outline : isDeepShadow ? shadow : fill;
      png.data[i] = col[0]; png.data[i + 1] = col[1]; png.data[i + 2] = col[2]; png.data[i + 3] = col[3];
    }
  }
  // Place highlight patch in top-left (or top-right if lightRight=true)
  const hx0 = lightRight ? 66 : 44;
  const hx1 = lightRight ? 84 : 62;
  for (let y = 14; y <= 50; y++) {
    for (let x = hx0; x <= hx1; x++) {
      const i = (y * width + x) * 4;
      png.data[i] = highlight[0]; png.data[i + 1] = highlight[1]; png.data[i + 2] = highlight[2]; png.data[i + 3] = 255;
    }
  }
  if (semiAlpha) {
    const i = (20 * width + 39) * 4;
    png.data[i] = 120; png.data[i + 1] = 120; png.data[i + 2] = 120; png.data[i + 3] = 128;
  }
  if (speckle) {
    const i = (50 * width + 10) * 4;
    png.data[i] = 12; png.data[i + 1] = 15; png.data[i + 2] = 18; png.data[i + 3] = 255;
  }
  for (let c = 0; c < extraColors; c++) {
    const x = 44 + (c % 36);
    const y = 50 + Math.floor(c / 36);
    const i = (y * width + x) * 4;
    png.data[i] = 20 + (c * 3) % 180;
    png.data[i + 1] = 30 + (c * 5) % 180;
    png.data[i + 2] = 40 + (c * 7) % 180;
    png.data[i + 3] = 255;
  }
  return png;
}

function makeTile({ r = 90, g = 92, b = 82, width = 64, height = 64 } = {}) {
  const png = new PNG({ width, height });
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const jitter = ((x + y) % 2) ? 4 : -4;
      png.data[i] = Math.max(0, Math.min(255, r + jitter));
      png.data[i + 1] = Math.max(0, Math.min(255, g + jitter));
      png.data[i + 2] = Math.max(0, Math.min(255, b + jitter));
      png.data[i + 3] = 255;
    }
  }
  return png;
}

test('guardrails-check: sprite limpo passa e cada defeito de AI slop falha objetivamente', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'guardrails-test-'));
  try {
    // 1. Clean character passes 100%
    const cleanPath = path.join(tmp, 'clean_front_r.png');
    savePNG(cleanPath, makeCharSprite());
    const cleanRes = checkImageGuardrails(cleanPath, 'character');
    assert.equal(cleanRes.checks.filter(c => c.status === 'FAIL').length, 0, JSON.stringify(cleanRes.checks));

    // 2. Partial alpha fails
    const semiPath = path.join(tmp, 'semi.png');
    savePNG(semiPath, makeCharSprite({ semiAlpha: true }));
    const semiRes = checkImageGuardrails(semiPath, 'character');
    assert.ok(semiRes.checks.some(c => c.check === 'binary-alpha' && c.status === 'FAIL'));

    // 3. Bright outer border fails both outline checks
    const brightPath = path.join(tmp, 'bright_border.png');
    savePNG(brightPath, makeCharSprite({ outline: [220, 225, 230, 255] }));
    const brightRes = checkImageGuardrails(brightPath, 'character');
    assert.ok(brightRes.checks.some(c => c.check === 'outer-outline-dark' && c.status === 'FAIL'));
    assert.ok(brightRes.checks.some(c => c.check === 'outer-outline-no-bright' && c.status === 'FAIL'));

    // 4. Right-side lighting fails top-left check
    const rightLightPath = path.join(tmp, 'right_light.png');
    savePNG(rightLightPath, makeCharSprite({ lightRight: true }));
    const rightLightRes = checkImageGuardrails(rightLightPath, 'character');
    assert.ok(rightLightRes.checks.some(c => c.check === 'lighting-top-left' && c.status === 'FAIL'));

    // 5. Floating isolated pixel fails speckle-islands
    const specklePath = path.join(tmp, 'speckle.png');
    savePNG(specklePath, makeCharSprite({ speckle: true }));
    const speckleRes = checkImageGuardrails(specklePath, 'character');
    assert.ok(speckleRes.checks.some(c => c.check === 'speckle-islands' && c.status === 'FAIL'));

    // 6. Palette overflow (>48 colors) fails palette-budget
    const bloatedPath = path.join(tmp, 'bloated.png');
    savePNG(bloatedPath, makeCharSprite({ extraColors: 60 }));
    const bloatedRes = checkImageGuardrails(bloatedPath, 'character');
    assert.ok(bloatedRes.checks.some(c => c.check === 'palette-budget' && c.status === 'FAIL'));

    // 7. Tile within BG band passes; blown-out ice tile and oversaturated tile fail
    const okTilePath = path.join(tmp, 'tile_stone.png');
    savePNG(okTilePath, makeTile({ r: 95, g: 93, b: 86 }));
    assert.equal(checkImageGuardrails(okTilePath, 'tile').checks.filter(c => c.status === 'FAIL').length, 0);

    const brightTilePath = path.join(tmp, 'tile_ice_bright.png');
    savePNG(brightTilePath, makeTile({ r: 215, g: 235, b: 245 }));
    assert.ok(checkImageGuardrails(brightTilePath, 'tile').checks.some(c => c.check === 'bg-luminance-range' && c.status === 'FAIL'));

    const neonTilePath = path.join(tmp, 'tile_neon.png');
    savePNG(neonTilePath, makeTile({ r: 40, g: 160, b: 30 }));
    assert.ok(checkImageGuardrails(neonTilePath, 'tile').checks.some(c => c.check === 'bg-saturation-cap' && c.status === 'FAIL'));

    // 8. Mirror detection catches flipped front_r -> front_l (>97%)
    const mirrorDir = path.join(tmp, 'mirror-set');
    fs.mkdirSync(mirrorDir);
    const src = makeCharSprite();
    const flipped = new PNG({ width: src.width, height: src.height });
    for (let y = 0; y < src.height; y++) {
      for (let x = 0; x < src.width; x++) {
        const si = (y * src.width + x) * 4;
        const di = (y * src.width + (src.width - 1 - x)) * 4;
        flipped.data[di] = src.data[si]; flipped.data[di + 1] = src.data[si + 1];
        flipped.data[di + 2] = src.data[si + 2]; flipped.data[di + 3] = src.data[si + 3];
      }
    }
    savePNG(path.join(mirrorDir, 'hero_idle_front_r_00.png'), src);
    savePNG(path.join(mirrorDir, 'hero_idle_front_l_00.png'), flipped);
    const mirrorAudit = auditGuardrails({ dir: mirrorDir, kind: 'character' });
    assert.ok(mirrorAudit.failures.some(f => f.check === 'no-mirror-flip'));

    // 9. Icon extended domain rejects wrong size (64x64) and accepts clean 32x32
    const badIcon = path.join(tmp, 'icon_bad.png');
    savePNG(badIcon, makeTile({ width: 64, height: 64 }));
    assert.ok(checkImageGuardrails(badIcon, 'icon').checks.some(c => c.check === 'canvas-size' && c.status === 'FAIL'));

    const goodIconPng = new PNG({ width: 32, height: 32 });
    for (let y = 6; y <= 25; y++) for (let x = 6; x <= 25; x++) {
      const i = (y * 32 + x) * 4;
      const bdr = x === 6 || x === 25 || y === 6 || y === 25;
      const col = bdr ? [12, 15, 18, 255] : [117, 118, 120, 255];
      goodIconPng.data[i] = col[0]; goodIconPng.data[i + 1] = col[1]; goodIconPng.data[i + 2] = col[2]; goodIconPng.data[i + 3] = col[3];
    }
    const goodIcon = path.join(tmp, 'icon_sword.png');
    savePNG(goodIcon, goodIconPng);
    assert.equal(checkImageGuardrails(goodIcon, 'icon').checks.filter(c => c.status === 'FAIL').length, 0);

    // 10. CLI strict mode returns exit 1 on failure and exit 0 on clean
    const cliFail = spawnSync(process.execPath, [path.join(ROOT, 'src/cli.mjs'), 'guardrails-check', '--input', semiPath, '--kind', 'character'], { cwd: ROOT, encoding: 'utf8' });
    assert.equal(cliFail.status, 1, 'Strict mode deve retornar exit 1 quando houver FAIL.');

    const cliOk = spawnSync(process.execPath, [path.join(ROOT, 'src/cli.mjs'), 'guardrails-check', '--input', cleanPath, '--kind', 'character'], { cwd: ROOT, encoding: 'utf8' });
    assert.equal(cliOk.status, 0, cliOk.stderr || cliOk.stdout);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('config master-materials, golden-lineup e comando lineup geram prancha em contexto real', () => {
  const mat = readJSON(path.join(ROOT, 'config/master-materials.json'));
  assert.equal(mat.rules.canonicalOutlineInk, '#0C0F12');
  assert.ok(fs.existsSync(path.join(ROOT, mat.gplFile)));
  assert.ok(fs.readFileSync(path.join(ROOT, mat.gplFile), 'utf8').startsWith('GIMP Palette'));

  const lineupCfg = readJSON(path.join(ROOT, 'config/golden-lineup.json'));
  assert.equal(lineupCfg.triadSlots.length, 3);
  assert.equal(lineupCfg.environmentBackdrops.length, 4);
  for (const b of lineupCfg.environmentBackdrops) {
    assert.ok(fs.existsSync(path.join(ROOT, b.tilePath)), `Backdrop ausente no snapshot: ${b.tilePath}`);
  }

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'lineup-test-'));
  try {
    const sample = path.join(tmp, 'candidate_front_r.png');
    savePNG(sample, makeCharSprite());
    const outDir = path.join(tmp, 'out');
    const res = buildGoldenLineup({ input: sample, outDir, kind: 'character' });
    assert.ok(fs.existsSync(res.sheetPng));
    assert.ok(fs.existsSync(res.html));
    assert.ok(fs.existsSync(res.reportJson));
    const html = fs.readFileSync(res.html, 'utf8');
    assert.match(html, /Gate Binário 6\/6/);
    assert.match(html, /Lama \(escuro\)/);
    assert.match(html, /Gelo \(claro\)/);
    assert.equal(res.guardrailsSummary.FAIL, 0);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('enclosed-matte sinaliza cinza e branco fechados sem apagar metal ou transparência', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'matte-'));
  try {
    const file = path.join(tmp, 'idle.png');
    const png = makeCharSprite({fill:[24,26,32,255],highlight:[72,74,79,255]});
    function check(value, alpha, width) {
      for (let y=58; y<=77; y++) for (let x=60; x<65; x++) {
        const c = x<60+width ? value : 24;
        png.data.set([c,c,c,x<60+width ? alpha : 255],(128*y+x)*4);
      }
      savePNG(file,png);
      const before = fs.readFileSync(file);
      const result = checkImageGuardrails(file,'character').checks.find(c=>c.check==='enclosed-matte');
      assert.deepEqual(fs.readFileSync(file),before);
      return result;
    }
    for (const v of [127,255]) {
      const result = check(v,255,4);
      assert.equal(result.status,'REQUIRES_ARTISTIC_REVIEW');
      assert.match(result.detail,/"pixels":80/);
    }
    assert.equal(check(127,0,4).status,'PASS');
    png.data[(128*57+60)*4+3]=0;
    assert.equal(check(127,255,4).status,'PASS');
    png.data[(128*57+60)*4+3]=255;
    assert.equal(check(127,255,1).status,'PASS');
    assert.equal(check(127,255,2).status,'REQUIRES_ARTISTIC_REVIEW');
    for(let y=58;y<75;y++) png.data.set([24,26,32,255],(128*y+60)*4);
    savePNG(file,png);
    assert.equal(checkImageGuardrails(file,'characterArmed').checks.find(c=>c.check==='enclosed-matte').status,'PASS');
  } finally { fs.rmSync(tmp,{recursive:true,force:true}); }
});

test('Defeat F04 compara a projeção da vista mesmo com altura e chão idênticos', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'defeat-projection-'));
  try {
    const profile = readJSON(path.join(ROOT, 'config/defeat-projection-v1.json'));
    const anchor = readJSON(path.join(ROOT,'config/frozen-anchors.json')).anchors[profile.anchor];
    const folder = path.join(ROOT,anchor.stagingRoot,path.dirname(anchor.manifestPath),'Defeat');
    for (const dir of ['front_r','front_l','back_r','back_l']) {
      const src = path.join(folder,'orc_defeat_'+dir+'_04.png');
      const result = checkImageGuardrails(src);
      const check = result.checks.find(c=>c.check==='defeat-projection');
      assert.equal(check.status,'PASS');
      assert.match(check.detail,/\[\]/);
    }
    const flat = new PNG({width:128,height:128});
    for (let y=85; y<=126; ++y) for (let x=3;x<=124;++x)
      flat.data.set([12,15,18,255],4*(y*128+x));
    for(const index of ['03','04']) {
      const file = path.join(tmp,'orc_defeat_front_r_'+index+'.png');
      savePNG(file,flat);
      const check=checkImageGuardrails(file).checks.find(c=>c.check==='defeat-projection');
      if(index==='03') assert.equal(check,undefined);
      else assert.equal(check.status,'REQUIRES_ARTISTIC_REVIEW');
    }
  } finally { fs.rmSync(tmp,{recursive:true,force:true}); }
});
