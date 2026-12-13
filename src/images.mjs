import fs from 'node:fs';
import path from 'node:path';
import { PNG } from 'pngjs';
import {
  DIRECTIONS, ALLOWED_WEAPON_FAMILIES, BODY_ONLY_STATES, IDLE_STANDARD_DURATIONS_MS,
  write, pngFiles, slash, expectedSlots, slotSpecFor, isActiveProductionProfile, hash, now,
} from './core.mjs';

export function decode(p) {
  const buffer = fs.readFileSync(p);
  if (buffer.length < 33 || !buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) throw Error('Assinatura PNG invalida.');
  const width = buffer.readUInt32BE(16), height = buffer.readUInt32BE(20);
  if (width < 1 || height < 1 || width * height > 16_777_216) throw Error('PNG muito grande ou dimensoes invalidas (limite 16M pixels).');
  return { image: PNG.sync.read(buffer), colorType: buffer[25], sha256: hash(buffer) };
}

export function measure(image) {
  const { width, height, data } = image;
  let left = width, right = -1, top = height, bottom = -1, transparent = 0, partial = 0;
  const colors = new Set();
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const i = (y * width + x) * 4, a = data[i + 3];
    if (a === 0) { transparent++; continue; }
    left = Math.min(left, x); right = Math.max(right, x); top = Math.min(top, y); bottom = Math.max(bottom, y);
    if (a < 255) partial++;
    colors.add(`${data[i]},${data[i + 1]},${data[i + 2]}`);
  }
  return { width, height, left, right, top, bottom, contentHeight: bottom < 0 ? 0 : bottom - top + 1, transparent, partial, colorCount: colors.size };
}

function validateActiveProfileContract(spec, add) {
  const p = spec.profile;
  add('character.json', 'profile-ppu', p.ppu === 100 ? 'PASS' : 'FAIL', `ppu=${p.ppu} (esperado 100)`);
  add('character.json', 'profile-mesh-type', p.meshType === 'FullRect' ? 'PASS' : 'FAIL', `meshType=${p.meshType} (esperado FullRect)`);
  add('character.json', 'profile-visibility-policy', p.visibilityPolicy === 'attack-only-v1' ? 'PASS' : 'FAIL', `visibilityPolicy=${p.visibilityPolicy}`);

  const clips = p.clips ?? {};
  // 1. Validate idle-balanced-v1
  const idle = clips.Idle;
  if (!idle) {
    add('Idle', 'idle-balanced-v1', 'FAIL', 'Clipe Idle ausente no perfil ativo.');
  } else {
    for (const d of DIRECTIONS) {
      const durs = idle.durationsByDirection?.[d];
      const matchesStd = Array.isArray(durs) && JSON.stringify(durs) === JSON.stringify(IDLE_STANDARD_DURATIONS_MS);
      const okIdle = matchesStd || Boolean(p.idleExceptionApprovedByCreator);
      add(`Idle/${d}`, 'idle-balanced-v1', okIdle ? 'PASS' : 'FAIL', `durationsMs=${JSON.stringify(durs)} (padrao ${JSON.stringify(IDLE_STANDARD_DURATIONS_MS)})`);
    }
  }

  // 2. Validate every declared clip: 4 views, canvas, groundY, pivot, per-view durations, attack-only-v1, weapon families
  const expectedWeaponIcons = new Set();
  for (const [clipName, c] of Object.entries(clips)) {
    const isBodyState = BODY_ONLY_STATES.includes(clipName);
    const isArmed = Boolean(c.weaponFamily && c.weaponFamily !== 'Unarmed');

    for (const d of DIRECTIONS) {
      const arr = c.durationsByDirection?.[d];
      const okDurs = Array.isArray(arr) && arr.length > 0 && arr.every(v => Number.isInteger(v) && v >= 1 && v <= 65535);
      add(`${clipName}/${d}`, 'durations-by-view', okDurs ? 'PASS' : 'FAIL', okDurs ? `${arr.length}f (${arr.reduce((a, b) => a + b, 0)}ms)` : 'durationsMs ausente ou invalido');
    }

    if (isBodyState) {
      const okWeaponless = (clipName === 'AttackUnarmed' ? (c.weaponFamily === 'Unarmed' || c.weaponFamily == null) : c.weaponFamily == null) && !c.weaponId;
      add(clipName, 'attack-only-v1', okWeaponless ? 'PASS' : 'FAIL', okWeaponless ? 'corpo sem arma conforme attack-only-v1' : `clipe corporal nao pode carregar arma (${c.weaponFamily}/${c.weaponId})`);
      add(clipName, 'clip-geometry', c.canvas?.[0] === 128 && c.canvas?.[1] === 128 && c.groundY === 126 && Math.abs((c.unityPivotNormalized?.[1] ?? -1) - 2 / 128) < 1e-6 ? 'PASS' : 'FAIL', `canvas=${JSON.stringify(c.canvas)} groundY=${c.groundY} pivot=${JSON.stringify(c.unityPivotNormalized)}`);
    } else if (isArmed) {
      const validFamily = ALLOWED_WEAPON_FAMILIES.includes(c.weaponFamily) && c.weaponFamily !== 'Unarmed';
      add(clipName, 'weapon-family', validFamily && Boolean(c.weaponId) ? 'PASS' : 'FAIL', `weaponFamily=${c.weaponFamily}, weaponId=${c.weaponId}`);
      const okGeom = c.canvas?.[0] === 256 && c.canvas?.[1] === 256 && c.groundY === 190 &&
        c.bodyOffset?.[0] === 64 && c.bodyOffset?.[1] === 64 &&
        Math.abs((c.unityPivotNormalized?.[1] ?? -1) - 66 / 256) < 1e-6;
      add(clipName, 'clip-geometry', okGeom ? 'PASS' : 'FAIL', `canvas=${JSON.stringify(c.canvas)} bodyOffset=${JSON.stringify(c.bodyOffset)} groundY=${c.groundY} pivot=${JSON.stringify(c.unityPivotNormalized)}`);
      const minFrames = Math.min(...DIRECTIONS.map(d => c.durationsByDirection?.[d]?.length ?? 0));
      const vi = c.visibleInterval;
      const okVi = Array.isArray(vi) && vi.length === 2 && Number.isInteger(vi[0]) && Number.isInteger(vi[1]) && vi[0] >= 0 && vi[1] < minFrames && vi[0] <= vi[1];
      add(clipName, 'visible-interval', okVi ? 'PASS' : 'FAIL', `visibleInterval=${JSON.stringify(vi)} (frames=${minFrames})`);
      if (c.weaponId) expectedWeaponIcons.add(c.weaponId);
    } else {
      add(clipName, 'weapon-family', 'FAIL', `clipe ${clipName} fora dos estados corporais sem weaponFamily valida.`);
    }
  }

  for (const wid of expectedWeaponIcons) {
    const declared = (p.weaponIcons ?? []).includes(wid);
    add(`Weapons/${wid}.png`, 'weapon-icon-declared', declared ? 'PASS' : 'FAIL', declared ? 'icone 96x96 declarado' : 'icone da arma ausente em profile.weaponIcons');
  }
}

export function validate(spec, dir, stage = 'full', { stateFilter = null } = {}) {
  const checks = [], measurements = [];
  const activeMode = isActiveProductionProfile(spec.profile);
  const expected = expectedSlots(spec, stage, stateFilter);
  const all = expectedSlots(spec, 'full');
  const root = path.join(dir, 'sprites');
  const add = (file, check, status, detail) => checks.push({ file, check, status, detail });

  if (activeMode) {
    validateActiveProfileContract(spec, add);
  }

  for (const slot of expected) {
    if (!fs.existsSync(path.join(root, slot))) add(slot, 'required', 'FAIL', `Arquivo ausente para estagio '${stage}'.`);
  }

  // Explicitly verify 4-view completeness for stages >= directions
  if (stage !== 'base') {
    const dirSlots = expectedSlots(spec, 'directions');
    const missingDirs = dirSlots.filter(s => !fs.existsSync(path.join(root, s)));
    add('.', 'four-views-complete', missingDirs.length === 0 ? 'PASS' : 'FAIL', missingDirs.length ? `Vistas ausentes: ${missingDirs.join(', ')}` : '4 vistas presentes');
  }

  const pixels = new Map();
  for (const p of pngFiles(root)) {
    const rel = slash(path.relative(root, p));
    try {
      const { image, colorType, sha256 } = decode(p), m = measure(image);
      const slotInfo = slotSpecFor(spec, rel);
      measurements.push({ file: rel, sha256, ...m, clipName: slotInfo?.clipName ?? null, direction: slotInfo?.direction ?? null, durationMs: slotInfo?.durationMs ?? null });
      const check = (name, valid, detail) => add(rel, name, valid ? 'PASS' : 'FAIL', detail);
      check('naming', all.includes(rel), 'Nome e inventario conforme ficha.');
      const expW = slotInfo?.width ?? spec.profile.width;
      const expH = slotInfo?.height ?? spec.profile.height;
      check('canvas', m.width === expW && m.height === expH, `${m.width}x${m.height} (esperado ${expW}x${expH})`);
      check('rgba', colorType === 6 && image.depth === 8, `PNG tipo=${colorType}; profundidade=${image.depth}; requerido RGBA 8-bit.`);
      check('content', m.contentHeight > 0 && m.transparent > 0, `altura=${m.contentHeight}, transparentes=${m.transparent}`);
      const expGround = slotInfo ? slotInfo.groundY : spec.profile.groundY;
      if (expGround !== null && expGround !== undefined) {
        check('ground', m.bottom === expGround, `bottom=${m.bottom}; alvo=${expGround}; origem no topo.`);
      } else {
        add(rel, 'ground', 'NOT_RUN', 'Slot/icone sem linha de chao.');
      }
      if (m.partial > 0) add(rel, 'alpha', 'FAIL', `${m.partial} pixels com alfa parcial; alfa estritamente binario (0/255) obrigatorio.`);
      if (m.left === 0 || m.right === m.width - 1 || m.top === 0 || m.bottom === m.height - 1) add(rel, 'clipping', 'WARNING', 'Pixels tocam a borda.');
      const pixelHash = hash(Buffer.concat([Buffer.from(`${image.width}x${image.height}:`), image.data]));
      if (pixels.has(pixelHash)) add(rel, 'duplicate', 'WARNING', `Pixels identicos a ${pixels.get(pixelHash)}.`);
      pixels.set(pixelHash, rel);

      // Standing body-profile height diagnostic on Idle frames (active profile)
      if (activeMode && slotInfo?.clipName === 'Idle' && spec.profile.minHeight && spec.profile.maxHeight) {
        const inRange = m.contentHeight >= spec.profile.minHeight && m.contentHeight <= spec.profile.maxHeight;
        if (!inRange) {
          const severelyOut = m.contentHeight < 70 || m.contentHeight > 127;
          add(rel, 'body-profile-height', severelyOut ? 'FAIL' : 'REQUIRES_HUMAN_REVIEW', `height=${m.contentHeight}px; perfil '${spec.profile.bodyCategory}' espera ${spec.profile.minHeight}..${spec.profile.maxHeight}px`);
        } else {
          add(rel, 'body-profile-height', 'PASS', `height=${m.contentHeight}px dentro de ${spec.profile.minHeight}..${spec.profile.maxHeight}px`);
        }
      }
    } catch (error) { add(rel, 'decode', 'FAIL', error.message); }
  }

  for (const d of DIRECTIONS) {
    const idle = activeMode
      ? measurements.filter(x => x.clipName === 'Idle' && x.direction === d)
      : measurements.filter(x => x.file.startsWith(`Animations/Idle/idle_${d}_`));
    if (idle.length > 1) {
      add(`Idle/${d}`, 'bob', Math.max(...idle.map(x => x.top)) - Math.min(...idle.map(x => x.top)) <= 2 ? 'PASS' : 'FAIL', 'Amplitude do topo <=2px; contatos ainda exigem revisao.');
    }
  }

  add('.', 'art', 'REQUIRES_HUMAN_REVIEW', 'Identidade entre vistas, anatomia, silhueta, clusters, luz, mao dominante e loop.');
  add('.', 'unity', 'NOT_RUN', 'Import/Resources.Load/PlayMode nao executados.');
  const summary = Object.fromEntries(['PASS', 'FAIL', 'WARNING', 'NOT_RUN', 'REQUIRES_HUMAN_REVIEW'].map(s => [s, checks.filter(c => c.status === s).length]));
  return { schemaVersion: 1, characterId: spec.id, profileSchema: spec.profile.schema ?? 'legacy-97-v1', stage, createdAt: now(), summary, measurements, checks };
}

// Legacy source-over compositing in the authored pixel grid (kept strictly for legacy fixture regression tests).
export function composite(images, width, height) {
  const out = new PNG({ width, height });
  for (const img of images) {
    if (img.width !== width || img.height !== height) throw Error('Camada com canvas diferente; nenhuma reescala automatica.');
    for (let i = 0; i < out.data.length; i += 4) {
      const sa = img.data[i + 3] / 255, da = out.data[i + 3] / 255, a = sa + da * (1 - sa);
      if (!a) continue;
      for (let c = 0; c < 3; c++) out.data[i + c] = Math.round((img.data[i + c] * sa + out.data[i + c] * da * (1 - sa)) / a);
      out.data[i + 3] = Math.round(a * 255);
    }
  }
  return out;
}

export function savePNG(p, img) { write(p, PNG.sync.write(img, { colorType: 6, inputColorType: 6, bitDepth: 8 })); }

export function contactSheet(paths, dest, tile = 256, columns = 4) {
  if (!paths.length) throw Error('Nenhuma imagem para preview.');
  const out = new PNG({ width: tile * columns, height: tile * Math.ceil(paths.length / columns) });
  for (let y = 0; y < out.height; y++) for (let x = 0; x < out.width; x++) {
    const i = (y * out.width + x) * 4, color = (Math.floor(x / 8) + Math.floor(y / 8)) % 2 ? 65 : 45;
    out.data[i] = out.data[i + 1] = out.data[i + 2] = color; out.data[i + 3] = 255;
  }
  paths.forEach((p, index) => {
    const src = decode(p).image, scale = Math.min(tile / src.width, tile / src.height);
    const w = Math.max(1, Math.floor(src.width * scale)), h = Math.max(1, Math.floor(src.height * scale));
    const ox = index % columns * tile + Math.floor((tile - w) / 2), oy = Math.floor(index / columns) * tile + Math.floor((tile - h) / 2);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const si = (Math.min(src.height - 1, Math.floor(y / scale)) * src.width + Math.min(src.width - 1, Math.floor(x / scale))) * 4;
      const di = ((y + oy) * out.width + x + ox) * 4, a = src.data[si + 3] / 255;
      for (let c = 0; c < 3; c++) out.data[di + c] = Math.round(src.data[si + c] * a + out.data[di + c] * (1 - a));
    }
  });
  savePNG(dest, out);
}
