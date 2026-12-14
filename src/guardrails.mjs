import fs from 'node:fs';
import path from 'node:path';
import { ROOT, DIRECTIONS, now, pngFiles, slash, readJSON, loadCharacter } from './core.mjs';
import { decode } from './images.mjs';
import { continuityChecks } from './continuity.mjs';

export const GUARDRAIL_PROFILES = {
  character: {
    maxColors: 48,
    requireBinaryAlpha: true,
    requireOpaque: false,
    requireDarkOutline: true,
    minDarkBorderPct: 95,
    maxBrightBorderPx: 0,
    checkLightTopLeft: true,
    lightDxTolerance: 1.5,
    checkSpeckles: true,
    checkFgRange: true,
    maxAvgSat: 0.45,
    maxP10Lum: 0.08,
    expectedGroundYByHeight: { 128: 126, 256: 190 },
  },
  characterArmed: {
    maxColors: 64,
    requireBinaryAlpha: true,
    requireOpaque: false,
    requireDarkOutline: true,
    minDarkBorderPct: 95,
    maxBrightBorderPx: 0,
    checkLightTopLeft: false,
    checkSpeckles: true,
    checkFgRange: false,
    expectedGroundYByHeight: { 256: 190 },
  },
  weapon: {
    maxColors: 28,
    requireBinaryAlpha: true,
    requireOpaque: false,
    requireDarkOutline: true,
    minDarkBorderPct: 95,
    maxBrightBorderPx: 0,
    checkLightTopLeft: false,
    checkSpeckles: true,
    checkFgRange: false,
  },
  prop: {
    maxColors: 28,
    requireBinaryAlpha: true,
    requireOpaque: false,
    requireDarkOutline: true,
    minDarkBorderPct: 95,
    maxBrightBorderPx: 0,
    checkLightTopLeft: true,
    lightDxTolerance: 2.0,
    checkSpeckles: true,
    checkFgRange: false,
  },
  tile: {
    maxColors: 24,
    requireBinaryAlpha: true,
    requireOpaque: true,
    requireDarkOutline: false,
    checkBgRange: true,
    bgAvgLumMin: 0.22,
    bgAvgLumMax: 0.48,
    bgP90LumMax: 0.58,
    bgAvgSatMax: 0.34,
    checkLightTopLeft: false,
    checkSpeckles: false,
  },
  icon: {
    maxColors: 16,
    allowedSizes: [[16, 16], [32, 32]],
    requireBinaryAlpha: true,
    requireOpaque: false,
    requireDarkOutline: true,
    minDarkBorderPct: 95,
    maxBrightBorderPx: 0,
    checkLightTopLeft: false,
    checkSpeckles: true,
    minMarginPx: 2,
  },
  vfx: {
    maxColors: 12,
    requireBinaryAlpha: true,
    requireOpaque: false,
    requireDarkOutline: false,
    checkLightTopLeft: false,
    checkSpeckles: false,
  },
  portrait: {
    maxColors: 40,
    allowedSizes: [[64, 64], [96, 96]],
    requireBinaryAlpha: true,
    requireOpaque: false,
    requireDarkOutline: false,
    checkLightTopLeft: true,
    lightDxTolerance: 2.0,
    checkSpeckles: true,
  },
};

function rgbToSat(r, g, b) {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  if (max <= 12) return 0;
  return (max - min) / max;
}

function rgbLum(r, g, b) {
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}

function quantile(sorted, q) {
  if (!sorted.length) return 0;
  return sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * q))];
}

function hexOf(r, g, b) {
  return '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('').toUpperCase();
}

export function classifyMaterialBucket(r, g, b) {
  const lum = rgbLum(r, g, b);
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const sat = rgbToSat(r, g, b);
  if (max <= 19 || lum <= 0.072) return 'ink';
  if (sat < 0.14 || (max - min) <= 12) return 'neutralIron';
  if (g >= r + 5 && g >= b + 8) return 'greenTone';
  if (b >= r + 10 && b >= g + 4) return b > g + 14 ? 'blueCloth' : 'coolSteel';
  if (b >= g + 14 && r >= g + 10 && Math.abs(r - b) <= 24) return 'purpleTone';
  if (r >= g + 5 && r >= b + 6) {
    const span = Math.max(1, r - b);
    const warmRatio = (g - b) / span;
    if (lum >= 0.48 && g >= b + 12 && warmRatio >= 0.35 && warmRatio <= 0.72) return 'warmSkinOrGold';
    if (g >= b + 4 && warmRatio >= 0.20) return 'leatherWood';
    return 'redCloth';
  }
  return 'other';
}

function extractColorProfile(image) {
  const { width, height, data } = image;
  const colorCounts = new Map();
  const bucketCounts = new Map();
  let nonInkPixels = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] === 0) continue;
    const r = data[i], g = data[i + 1], b = data[i + 2];
    const key = (r << 16) | (g << 8) | b;
    colorCounts.set(key, (colorCounts.get(key) ?? 0) + 1);
    const bucket = classifyMaterialBucket(r, g, b);
    bucketCounts.set(bucket, (bucketCounts.get(bucket) ?? 0) + 1);
    if (bucket !== 'ink') nonInkPixels++;
  }
  const paletteRgb = [...colorCounts.entries()].map(([key, count]) => ({
    r: (key >> 16) & 255,
    g: (key >> 8) & 255,
    b: key & 255,
    count,
    bucket: classifyMaterialBucket((key >> 16) & 255, (key >> 8) & 255, key & 255),
  }));
  const bucketShares = {};
  for (const [b, c] of bucketCounts.entries()) {
    if (b === 'ink') continue;
    bucketShares[b] = nonInkPixels ? +(c / nonInkPixels).toFixed(3) : 0;
  }
  return { paletteRgb, bucketShares, nonInkPixels };
}

export function compareMaterialPalettes(imgA, imgB, rgbTolerance = 26) {
  const profA = extractColorProfile(imgA);
  const profB = extractColorProfile(imgB);
  const tolSq = rgbTolerance * rgbTolerance * 3;

  const overlapRatio = (src, dst) => {
    const nonInkDst = dst.paletteRgb.filter(c => c.bucket !== 'ink');
    let matchedPx = 0, totalPx = 0;
    for (const c of src.paletteRgb) {
      if (c.bucket === 'ink') continue;
      totalPx += c.count;
      const close = nonInkDst.some(d => {
        const dr = c.r - d.r, dg = c.g - d.g, db = c.b - d.b;
        return (dr * dr + dg * dg + db * db) <= tolSq;
      });
      if (close) matchedPx += c.count;
    }
    return totalPx ? +((matchedPx / totalPx) * 100).toFixed(1) : 100;
  };

  const aInB = overlapRatio(profA, profB);
  const bInA = overlapRatio(profB, profA);
  const minOverlapPct = Math.min(aInB, bInA);

  // Detect foreign dominant material bucket appearing in one view but absent in the other
  const allBuckets = new Set([...Object.keys(profA.bucketShares), ...Object.keys(profB.bucketShares)]);
  const foreignMaterials = [];
  for (const b of allBuckets) {
    const sA = profA.bucketShares[b] ?? 0;
    const sB = profB.bucketShares[b] ?? 0;
    if ((sB >= 0.12 && sA <= 0.015) || (sA >= 0.12 && sB <= 0.015)) {
      foreignMaterials.push({ bucket: b, shareA: sA, shareB: sB });
    }
  }

  return { aInB, bInA, minOverlapPct, foreignMaterials, bucketsA: profA.bucketShares, bucketsB: profB.bucketShares };
}

function findIsolatedSpeckles(width, height, data) {
  const visited = new Uint8Array(width * height);
  const components = [];
  const queue = new Int32Array(width * height);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const startIdx = y * width + x;
      if (visited[startIdx] || data[startIdx * 4 + 3] === 0) continue;
      let head = 0, tail = 0;
      queue[tail++] = startIdx;
      visited[startIdx] = 1;
      const pixels = [];
      while (head < tail) {
        const cur = queue[head++];
        const cx = cur % width;
        const cy = (cur - cx) / width;
        pixels.push([cx, cy]);
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            if (dx === 0 && dy === 0) continue;
            const nx = cx + dx, ny = cy + dy;
            if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
            const nIdx = ny * width + nx;
            if (!visited[nIdx] && data[nIdx * 4 + 3] > 0) {
              visited[nIdx] = 1;
              queue[tail++] = nIdx;
            }
          }
        }
      }
      components.push(pixels);
    }
  }

  if (components.length <= 1) return [];
  components.sort((a, b) => b.length - a.length);
  const mainSet = components[0];
  const speckles = [];

  for (let i = 1; i < components.length; i++) {
    const comp = components[i];
    if (comp.length > 3) continue;
    let minDist = Infinity;
    for (const [sx, sy] of comp) {
      for (const [mx, my] of mainSet) {
        const d = Math.max(Math.abs(sx - mx), Math.abs(sy - my));
        if (d < minDist) {
          minDist = d;
          if (minDist <= 2) break;
        }
      }
      if (minDist <= 2) break;
    }
    if (minDist >= 3) {
      speckles.push({ size: comp.length, sample: comp[0], distFromMain: minDist });
    }
  }
  return speckles;
}

export function analyzeImagePixels(image) {
  const { width, height, data } = image;
  let minX = width, maxX = -1, minY = height, maxY = -1;
  let opaque = 0, semiAlpha = 0, transparent = 0;
  const colors = new Set();
  const lums = [], sats = [];
  let sumX = 0, sumY = 0;
  let borderTotal = 0, borderDark = 0, borderBright = 0;

  const alphaAt = (x, y) => {
    if (x < 0 || y < 0 || x >= width || y >= height) return 0;
    return data[(y * width + x) * 4 + 3];
  };

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const r = data[i], g = data[i + 1], b = data[i + 2], a = data[i + 3];
      if (a === 0) { transparent++; continue; }
      if (a < 255) semiAlpha++; else opaque++;
      if (x < minX) minX = x; if (x > maxX) maxX = x;
      if (y < minY) minY = y; if (y > maxY) maxY = y;
      colors.add((r << 16) | (g << 8) | b);
      const lum = rgbLum(r, g, b);
      lums.push(lum);
      sats.push(rgbToSat(r, g, b));
      sumX += x; sumY += y;

      if (alphaAt(x - 1, y) === 0 || alphaAt(x + 1, y) === 0 || alphaAt(x, y - 1) === 0 || alphaAt(x, y + 1) === 0) {
        borderTotal++;
        if (lum <= 0.10) borderDark++;
        if (Math.min(r, g, b) >= 200) borderBright++;
      }
    }
  }

  const n = opaque + semiAlpha;
  const sortedLums = [...lums].sort((a, b) => a - b);
  const sortedSats = [...sats].sort((a, b) => a - b);
  const p50Lum = quantile(sortedLums, 0.5);
  const lumTopThresh = quantile(sortedLums, 0.85);
  const strictAbove = lumTopThresh <= p50Lum + 1e-6;
  let brightSumX = 0, brightSumY = 0, brightCount = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      if (data[i + 3] === 0) continue;
      const lum = rgbLum(data[i], data[i + 1], data[i + 2]);
      if (strictAbove ? lum > lumTopThresh + 1e-6 : lum >= lumTopThresh) {
        brightSumX += x; brightSumY += y; brightCount++;
      }
    }
  }

  // Foot-contact band centroid (bottom 5 rows of opaque bbox)
  let footSumX = 0, footCount = 0;
  if (maxY >= 0) {
    const fy0 = Math.max(0, maxY - 4);
    for (let y = fy0; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        if (data[(y * width + x) * 4 + 3] > 0) { footSumX += x; footCount++; }
      }
    }
  }

  const cx = n ? sumX / n : 0;
  const cy = n ? sumY / n : 0;
  const lightDx = brightCount ? +(brightSumX / brightCount - cx).toFixed(2) : 0;
  const lightDy = brightCount ? +(brightSumY / brightCount - cy).toFixed(2) : 0;
  const avgLum = n ? +(lums.reduce((a, b) => a + b, 0) / n).toFixed(3) : 0;
  const avgSat = n ? +(sats.reduce((a, b) => a + b, 0) / n).toFixed(3) : 0;
  const darkBorderPct = borderTotal ? +((borderDark / borderTotal) * 100).toFixed(1) : 100;
  const speckles = findIsolatedSpeckles(width, height, data);
  const colorProfile = extractColorProfile(image);

  return {
    width,
    height,
    opaque,
    semiAlpha,
    transparent,
    uniqueColors: colors.size,
    bbox: maxX >= 0 ? { minX, maxX, minY, maxY, w: maxX - minX + 1, h: maxY - minY + 1 } : null,
    footBand: { centroidX: footCount ? +(footSumX / footCount).toFixed(2) : 0, pixels: footCount },
    lum: {
      p10: +quantile(sortedLums, 0.1).toFixed(3),
      p50: +quantile(sortedLums, 0.5).toFixed(3),
      p90: +quantile(sortedLums, 0.9).toFixed(3),
      avg: avgLum,
    },
    sat: {
      p50: +quantile(sortedSats, 0.5).toFixed(3),
      p90: +quantile(sortedSats, 0.9).toFixed(3),
      avg: avgSat,
    },
    border: { total: borderTotal, dark: borderDark, darkPct: darkBorderPct, brightPx: borderBright },
    lightDelta: { dx: lightDx, dy: lightDy },
    materialBuckets: colorProfile.bucketShares,
    speckles,
  };
}

export function inferAssetKind(filePath, image) {
  const norm = slash(filePath).toLowerCase();
  const base = path.basename(norm);
  if (base.startsWith('tile_')) return 'tile';
  if (base.startsWith('prop_')) return 'prop';
  if (norm.includes('/weapons/') || base.includes('sword') || base.includes('axe')) {
    if (image && image.width === 256 && image.height === 256) return 'characterArmed';
    if (norm.includes('/weapons/')) return 'weapon';
  }
  if (norm.includes('/icons/') || base.startsWith('icon_')) return 'icon';
  if (norm.includes('/vfx/') || base.startsWith('vfx_')) return 'vfx';
  if (norm.includes('/portraits/') || base.startsWith('portrait_')) return 'portrait';
  if (image && image.width === 256 && image.height === 256) return 'characterArmed';
  return 'character';
}

// A flat neutral island can be trapped matte OR intentional metal. Never erase it here.
export function enclosedMatteCandidates({ width, height, data }) {
  const state = new Uint8Array(width * height);
  for (let p = 0; p < state.length; p++) {
    const i = 4 * p, r = data[i], g = data[i+1], b = data[i+2];
    const lo = Math.min(r,g,b);
    if (data[i+3] === 255 && lo >= 100 && Math.max(r,g,b) - lo <= 12) state[p] = 1;
  }
  const found = [];
  for (let p = 0; p < state.length; p++) {
    if (state[p] !== 1) continue;
    const queue = [p];
    state[p] = 2;
    let x0 = width, x1 = 0, y0 = height, y1 = 0, open = false;
    let low = 255, high = 0, border = 0, dark = 0;
    for (let k = 0; k < queue.length; k++) {
      const q = queue[k], x = q % width, y = Math.floor(q / width);
      x0 = Math.min(x0,x); x1 = Math.max(x1,x);
      y0 = Math.min(y0,y); y1 = Math.max(y1,y);
      low = Math.min(low,data[q*4+1]); high = Math.max(high,data[q*4+1]);
      if (!x || !y || x === width-1 || y === height-1) open = true;
      for (const n of [x ? q-1 : -1, x < width-1 ? q+1 : -1, q-width, q+width]) {
        if (n < 0 || n >= state.length || state[n] === 2) continue;
        if (state[n] === 1) { state[n] = 2; queue.push(n); continue; }
        if (data[n*4+3] !== 255) open = true;
        border++;
        if (Math.max(data[n*4],data[n*4+1],data[n*4+2]) <= 64) dark++;
      }
    }
    // Smaller compact highlights are common on the Warrior's plates.
    if (!open && queue.length >= 24 && high-low <= 32 && dark >= border*0.75)
      found.push({ x0, y0, x1, y1, pixels: queue.length });
  }
  return found;
}

// Projected contact envelope for the terminal 128px Defeat pose. An equal
// bounding box does not guarantee the same direction or hand placement.
export function defeatEnvelope({width, height, data}) {
  if (width !== 128 || height !== 128) return null;
  const bands = Array.from({length: 16}, () => [128, -1]);
  for (let y=0; y<128; y++) for (let x=0; x<128; x++) {
    if (data[(128*y+x)*4+3] < 128) continue;
    const band = bands[x >> 3];
    band[0] = Math.min(band[0], y);
    band[1] = Math.max(band[1], y);
  }
  return bands.map(([top,bottom]) => bottom < 0 ? null : [top,bottom]);
}

export function compareDefeatPose(image, direction) {
  const profile = readJSON(path.join(ROOT,'config/defeat-projection-v1.json'));
  const reference = profile.views[direction];
  const actual = defeatEnvelope(image);
  if (!reference || !actual) throw Error('Defeat exige vista conhecida e canvas 128×128.');
  const offsets = reference.map(([top,bottom], i) => actual[i]
    ? Math.max(Math.abs(top-actual[i][0]),Math.abs(bottom-actual[i][1])) : 128);
  const outside = offsets.flatMap((v,i) => v > profile.tolerancePx ? [i] : []);
  return {
    status: outside.length >= profile.reviewBands ? 'REQUIRES_ARTISTIC_REVIEW' : 'PASS',
    detail: `Defeat F04 ${direction} vs ${profile.anchor}, faixas de 8 px fora da tolerância de ${profile.tolerancePx} px: [${outside.join(',')}]. Conferir botas, cabeça e mãos.`,
    outside, offsets,
  };
}

export function checkImageGuardrails(filePath, kind = 'auto', options = {}) {
  const decoded = decode(filePath);
  const resolvedKind = kind === 'auto' ? inferAssetKind(filePath, decoded.image) : kind;
  const profile = GUARDRAIL_PROFILES[resolvedKind];
  if (!profile) throw Error(`Tipo de guardrail desconhecido: ${resolvedKind}. Use: ${Object.keys(GUARDRAIL_PROFILES).join(', ')}`);

  const m = analyzeImagePixels(decoded.image);
  const checks = [];
  const add = (check, status, detail) => checks.push({ file: options.label ?? path.basename(filePath), kind: resolvedKind, check, status, detail });

  add('rgba8', decoded.colorType === 6 && decoded.image.depth === 8 ? 'PASS' : 'FAIL', `colorType=${decoded.colorType}, depth=${decoded.image.depth}`);
  add('non-empty', m.opaque + m.semiAlpha > 0 ? 'PASS' : 'FAIL', `visiblePx=${m.opaque + m.semiAlpha}`);

  if (profile.allowedSizes) {
    const okSize = profile.allowedSizes.some(([w, h]) => m.width === w && m.height === h);
    add('canvas-size', okSize ? 'PASS' : 'FAIL', `${m.width}x${m.height}; permitido: ${profile.allowedSizes.map(s => s.join('x')).join(', ')}`);
  }
  if (profile.requireBinaryAlpha) {
    add('binary-alpha', m.semiAlpha === 0 ? 'PASS' : 'FAIL', `semiAlphaPx=${m.semiAlpha} (requer 0)`);
  }
  if (resolvedKind === 'character' || resolvedKind === 'characterArmed') {
    const terminal = path.basename(filePath).match(/(?:^|_)defeat_(front_r|front_l|back_r|back_l)_04\.png$/i);
    if (terminal && m.width === 128 && m.height === 128) {
      const pose = compareDefeatPose(decoded.image,terminal[1].toLowerCase());
      add('defeat-projection',pose.status,pose.detail);
    }
    const islands = enclosedMatteCandidates(decoded.image);
    add('enclosed-matte', islands.length ? 'REQUIRES_ARTISTIC_REVIEW' : 'PASS',
      islands.length ? 'Possível fundo preso ou metal. Conferir sobre pisos contrastantes. ' + JSON.stringify(islands)
        : 'Nenhuma ilha neutra suspeita detectada.');
  }
  if (profile.requireOpaque) {
    add('opaque-tile', m.transparent === 0 ? 'PASS' : 'FAIL', `transparentPx=${m.transparent} (tile deve ser 100% opaco)`);
  }
  if (profile.maxColors) {
    add('palette-budget', m.uniqueColors <= profile.maxColors ? 'PASS' : 'FAIL', `colors=${m.uniqueColors} (max ${profile.maxColors})`);
  }
  if (profile.requireDarkOutline) {
    add('outer-outline-dark', m.border.darkPct >= profile.minDarkBorderPct ? 'PASS' : 'FAIL', `darkBorder=${m.border.darkPct}% (min ${profile.minDarkBorderPct}%)`);
    add('outer-outline-no-bright', m.border.brightPx <= profile.maxBrightBorderPx ? 'PASS' : 'FAIL', `brightBorderPx=${m.border.brightPx} (max ${profile.maxBrightBorderPx})`);
  }
  if (profile.checkLightTopLeft) {
    const okLight = m.lightDelta.dy < 0 && m.lightDelta.dx <= profile.lightDxTolerance;
    add('lighting-top-left', okLight ? 'PASS' : 'FAIL', `lightDelta=(dx:${m.lightDelta.dx}, dy:${m.lightDelta.dy}); esperado dy<0 e dx<=${profile.lightDxTolerance}`);
  }
  if (profile.checkSpeckles) {
    add('speckle-islands', m.speckles.length === 0 ? 'PASS' : 'FAIL', m.speckles.length ? `${m.speckles.length} ilha(s) isolada(s): ${m.speckles.map(s => `${s.size}px@${s.sample.join(',')}`).join('; ')}` : '0 pixels soltos');
  }
  if (profile.checkBgRange) {
    const okLum = m.lum.avg >= profile.bgAvgLumMin && m.lum.avg <= profile.bgAvgLumMax && m.lum.p90 <= profile.bgP90LumMax;
    add('bg-luminance-range', okLum ? 'PASS' : 'FAIL', `avgLum=${m.lum.avg} [${profile.bgAvgLumMin}..${profile.bgAvgLumMax}], p90=${m.lum.p90} (max ${profile.bgP90LumMax})`);
    add('bg-saturation-cap', m.sat.avg <= profile.bgAvgSatMax ? 'PASS' : 'FAIL', `avgSat=${m.sat.avg} (max ${profile.bgAvgSatMax})`);
  }
  if (profile.checkFgRange) {
    add('fg-contrast-anchor', m.lum.p10 <= profile.maxP10Lum ? 'PASS' : 'FAIL', `p10Lum=${m.lum.p10} (max ${profile.maxP10Lum})`);
    add('fg-saturation-cap', m.sat.avg <= profile.maxAvgSat ? 'PASS' : 'FAIL', `avgSat=${m.sat.avg} (max ${profile.maxAvgSat})`);
  }
  if (profile.minMarginPx && m.bbox) {
    const okMargin = m.bbox.minX >= profile.minMarginPx && m.bbox.minY >= profile.minMarginPx && (m.width - 1 - m.bbox.maxX) >= profile.minMarginPx && (m.height - 1 - m.bbox.maxY) >= profile.minMarginPx;
    add('safe-margin', okMargin ? 'PASS' : 'FAIL', `bbox=x:${m.bbox.minX}..${m.bbox.maxX}, y:${m.bbox.minY}..${m.bbox.maxY} (margem min ${profile.minMarginPx}px)`);
  }
  if (!options.skipGround && profile.expectedGroundYByHeight && m.bbox && Object.hasOwn(profile.expectedGroundYByHeight, m.height)) {
    const targetGround = profile.expectedGroundYByHeight[m.height];
    add('ground-pin', m.bbox.maxY === targetGround ? 'PASS' : 'FAIL', `bottom=${m.bbox.maxY} (alvo ${targetGround})`);
  }

  return { file: options.label ?? filePath, sha256: decoded.sha256, kind: resolvedKind, metrics: m, checks, image: decoded.image };
}

export function maskMirrorIoU(imgA, imgB) {
  if (imgA.width !== imgB.width || imgA.height !== imgB.height) return 0;
  const { width, height } = imgA;
  let union = 0, inter = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const aA = imgA.data[(y * width + x) * 4 + 3] > 0;
      const aB = imgB.data[(y * width + (width - 1 - x)) * 4 + 3] > 0;
      if (!aA && !aB) continue;
      union++;
      if (aA && aB) inter++;
    }
  }
  return union ? +((inter / union) * 100).toFixed(2) : 0;
}

export function mirrorAgreementPct(imgA, imgB) {
  if (imgA.width !== imgB.width || imgA.height !== imgB.height) return 0;
  const { width, height } = imgA;
  let union = 0, match = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const ia = (y * width + x) * 4;
      const ib = (y * width + (width - 1 - x)) * 4;
      const aA = imgA.data[ia + 3] > 0;
      const aB = imgB.data[ib + 3] > 0;
      if (!aA && !aB) continue;
      union++;
      if (aA && aB &&
          Math.abs(imgA.data[ia] - imgB.data[ib]) <= 8 &&
          Math.abs(imgA.data[ia + 1] - imgB.data[ib + 1]) <= 8 &&
          Math.abs(imgA.data[ia + 2] - imgB.data[ib + 2]) <= 8) {
        match++;
      }
    }
  }
  return union ? +((match / union) * 100).toFixed(2) : 0;
}

function groupDirectionalViews(results) {
  const groups = new Map();
  const dirRegex = /(front_r|front_l|back_r|back_l)/i;
  for (const r of results) {
    const m = r.file.match(dirRegex);
    if (!m) continue;
    const dir = m[1].toLowerCase();
    const key = r.file.replace(dirRegex, '<DIR>');
    if (!groups.has(key)) groups.set(key, {});
    groups.get(key)[dir] = r;
  }
  return groups;
}

function groupSequentialClips(results) {
  const clips = new Map();
  const frameRegex = /^(.*?)_(\d{2})\.png$/i;
  for (const r of results) {
    const m = r.file.match(frameRegex);
    if (!m) continue;
    const clipKey = m[1];
    const frameIdx = Number(m[2]);
    if (!clips.has(clipKey)) clips.set(clipKey, []);
    clips.get(clipKey).push({ frameIdx, result: r });
  }
  for (const list of clips.values()) list.sort((a, b) => a.frameIdx - b.frameIdx);
  return clips;
}

export function analyzeClipMotion(frames) {
  if (!frames || frames.length < 2) return null;
  const sorted = [...frames].sort((a, b) => a.frameIdx - b.frameIdx);
  const footXSeries = sorted.map(f => f.result.metrics.footBand.centroidX);
  const bottomYSeries = sorted.map(f => f.result.metrics.bbox?.maxY ?? -1);
  let maxFootJumpX = 0;
  for (let i = 1; i < footXSeries.length; i++) {
    maxFootJumpX = Math.max(maxFootJumpX, Math.abs(footXSeries[i] - footXSeries[i - 1]));
  }
  maxFootJumpX = +maxFootJumpX.toFixed(2);

  // Inter-frame 3-frame oscillation flicker (A -> B -> A with |A-B|>24 and |A-C|<=8)
  // Excludes coherent 1-pixel translational breathing/bob motion (where cur(x,y) matches a 1px neighbor in prev).
  let maxFlickerPct = 0;
  let worstFlickerFrame = -1;
  for (let i = 1; i < sorted.length - 1; i++) {
    const prev = sorted[i - 1].result.image;
    const cur = sorted[i].result.image;
    const next = sorted[i + 1].result.image;
    if (prev.width !== cur.width || prev.height !== cur.height || next.width !== cur.width || next.height !== cur.height) continue;
    const w = cur.width, h = cur.height;
    let union = 0, flick = 0;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const p = (y * w + x) * 4;
        const a0 = prev.data[p + 3] > 0, a1 = cur.data[p + 3] > 0, a2 = next.data[p + 3] > 0;
        if (!a0 && !a1 && !a2) continue;
        union++;
        if (a0 && a1 && a2) {
          const r1 = cur.data[p], g1 = cur.data[p + 1], b1 = cur.data[p + 2];
          const d01 = Math.max(Math.abs(prev.data[p] - r1), Math.abs(prev.data[p + 1] - g1), Math.abs(prev.data[p + 2] - b1));
          const d02 = Math.max(Math.abs(prev.data[p] - next.data[p]), Math.abs(prev.data[p + 1] - next.data[p + 1]), Math.abs(prev.data[p + 2] - next.data[p + 2]));
          if (d01 > 24 && d02 <= 8) {
            // Check if this color came from a coherent 1-px vertical/horizontal shift from prev (e.g. Idle bob)
            let explainedByShift = false;
            for (let dy = -1; dy <= 1 && !explainedByShift; dy++) {
              const ny = y + dy;
              if (ny < 0 || ny >= h) continue;
              for (let dx = -1; dx <= 1; dx++) {
                if (dx === 0 && dy === 0) continue;
                const nx = x + dx;
                if (nx < 0 || nx >= w) continue;
                const np = (ny * w + nx) * 4;
                if (prev.data[np + 3] > 0 &&
                    Math.abs(prev.data[np] - r1) <= 16 &&
                    Math.abs(prev.data[np + 1] - g1) <= 16 &&
                    Math.abs(prev.data[np + 2] - b1) <= 16) {
                  explainedByShift = true;
                  break;
                }
              }
            }
            if (!explainedByShift) flick++;
          }
        }
      }
    }
    const pct = union ? +((flick / union) * 100).toFixed(2) : 0;
    if (pct > maxFlickerPct) { maxFlickerPct = pct; worstFlickerFrame = sorted[i].frameIdx; }
  }

  // Frame-to-frame palette drift relative to frame 0
  let minFramePaletteOverlap = 100;
  let worstPaletteFrame = -1;
  const f0 = sorted[0].result.image;
  for (let i = 1; i < sorted.length; i++) {
    const cmp = compareMaterialPalettes(f0, sorted[i].result.image, 26);
    if (cmp.bInA < minFramePaletteOverlap) {
      minFramePaletteOverlap = cmp.bInA;
      worstPaletteFrame = sorted[i].frameIdx;
    }
  }

  return {
    frameCount: sorted.length,
    bottomYSeries,
    footXSeries,
    maxFootJumpX,
    maxFlickerPct,
    worstFlickerFrame,
    minFramePaletteOverlap,
    worstPaletteFrame,
  };
}

function isFrozenOrcV11Package(baseRoot) {
  try {
    const mPath = path.join(baseRoot, 'factory-manifest.json');
    if (!fs.existsSync(mPath)) return false;
    const m = readJSON(mPath);
    return m.packageId === 'orc-v1.guardrails-v11';
  } catch { return false; }
}

export function auditGuardrails({ input, dir, characterId, kind = 'auto', skipGround = false, requireFourViews = false, spec = null, allowFrozenAnchorExceptions = true }) {
  let targets = [];
  let baseRoot = ROOT;
  let charSpec = spec;

  if (characterId) {
    const loaded = loadCharacter(characterId);
    charSpec = loaded.spec;
    baseRoot = loaded.dir;
    const spritesDir = path.join(loaded.dir, 'sprites');
    targets = pngFiles(spritesDir);
    if (!targets.length) targets = pngFiles(path.join(loaded.dir, 'concepts'));
  } else if (dir) {
    baseRoot = path.resolve(dir);
    targets = pngFiles(baseRoot);
  } else if (input) {
    const abs = path.resolve(input);
    baseRoot = path.dirname(abs);
    targets = [abs];
  } else {
    throw Error('Informe --id, --dir ou --input para guardrails-check.');
  }

  if (!targets.length) throw Error('Nenhum arquivo PNG encontrado para auditoria.');

  const isFrozenOrc = allowFrozenAnchorExceptions && !input && isFrozenOrcV11Package(baseRoot);
  const hasSymmetricJustification = Boolean(charSpec?.identityProof1x?.symmetricPoseJustification) || isFrozenOrc;
  const symmetricReason = charSpec?.identityProof1x?.symmetricPoseJustification
    ?? (isFrozenOrc ? 'Ancora congelada orc-v1.guardrails-v11 (excecao historica documentada no Audit #3; proibido em personagens novos).' : null);

  const fileResults = [];
  const allChecks = [];
  const motionChecks = [];

  for (const file of targets) {
    const rel = slash(path.relative(baseRoot, file));
    const lower = rel.toLowerCase();
    const isDynamicClip = lower.includes('defeat') || lower.includes('hit') || lower.includes('attack') || lower.includes('walk');
    const res = checkImageGuardrails(file, kind, { label: rel, skipGround: skipGround || lower.includes('concept') });
    if (isDynamicClip) {
      for (const c of res.checks) {
        if (c.check === 'lighting-top-left' && c.status === 'FAIL') {
          c.status = 'WARNING';
          c.detail += ' (pose dinamica; validar luz na base estatica/Idle)';
        }
      }
    }
    fileResults.push(res);
    allChecks.push(...res.checks);
  }

  // Cross-view checks (4-view completeness + mask/RGB mirror detector + real material-palette overlap)
  const groups = groupDirectionalViews(fileResults);
  for (const [groupKey, byDir] of groups.entries()) {
    const presentDirs = DIRECTIONS.filter(d => Boolean(byDir[d]));
    if (requireFourViews && presentDirs.length < 4) {
      // Allow asymmetric Walk (16f front / 8f back): frames 08..15 only exist on front_r/front_l
      const isWalkExtraFrame = /walk/i.test(groupKey) && /_(0[89]|1\d)\.png$/i.test(groupKey) && byDir.front_r && byDir.front_l;
      if (!isWalkExtraFrame) {
        const missing = DIRECTIONS.filter(d => !byDir[d]);
        allChecks.push({
          file: groupKey,
          kind: byDir[presentDirs[0]].kind,
          check: 'four-views-complete',
          status: 'FAIL',
          detail: `Vistas faltantes: [${missing.join(', ')}] (presentes: [${presentDirs.join(', ')}])`,
        });
      }
    }

    for (const [dA, dB] of [['front_r', 'front_l'], ['back_r', 'back_l']]) {
      if (byDir[dA] && byDir[dB]) {
        const rgbPct = mirrorAgreementPct(byDir[dA].image, byDir[dB].image);
        const maskIoU = maskMirrorIoU(byDir[dA].image, byDir[dB].image);
        let status = 'PASS';
        let detail = `maskMirrorIoU=${maskIoU}%, rgbAgreement=${rgbPct}%`;
        if (rgbPct > 97) {
          status = 'FAIL';
          detail += ' (espelho literal pixel-a-pixel; max 97%)';
        } else if (maskIoU >= 97) {
          if (hasSymmetricJustification) {
            status = 'REQUIRES_ARTISTIC_REVIEW';
            detail += ` (mascara espelhada sob excecao documentada: ${symmetricReason})`;
          } else {
            status = 'FAIL';
            detail += ' (mascara espelhada com nova luz; reconstruir vista ou justificar pose simetrica)';
          }
        } else if (maskIoU >= 90) {
          status = 'REQUIRES_ARTISTIC_REVIEW';
          detail += ' (silhueta muito proxima de espelho [90-97%]; exige revisao artistica fundamentada)';
        }
        allChecks.push({
          file: `${groupKey} (${dA} vs flip ${dB})`,
          kind: byDir[dA].kind,
          check: 'no-mirror-flip',
          status,
          detail,
        });
      }
    }

    // Real material-palette verification across directional views (replaces count-only loophole!)
    const present = presentDirs.map(d => ({ dir: d, res: byDir[d] }));
    if (present.length >= 2) {
      const refEntry = present.find(x => x.dir === 'front_r') ?? present[0];
      let worstOverlap = 100;
      let worstPair = '';
      const allForeign = [];
      for (const other of present) {
        if (other.dir === refEntry.dir) continue;
        const cmp = compareMaterialPalettes(refEntry.res.image, other.res.image, 26);
        if (cmp.minOverlapPct < worstOverlap) {
          worstOverlap = cmp.minOverlapPct;
          worstPair = `${refEntry.dir}↔${other.dir}`;
        }
        for (const fm of cmp.foreignMaterials) {
          allForeign.push(`${other.dir}:${fm.bucket}(ref=${(fm.shareA * 100).toFixed(0)}%,other=${(fm.shareB * 100).toFixed(0)}%)`);
        }
      }
      let pStatus = 'PASS';
      let pDetail = `paletteOverlapMin=${worstOverlap}% (${worstPair || 'ok'}), counts=[${present.map(x => `${x.dir}:${x.res.metrics.uniqueColors}`).join(', ')}]`;
      if (worstOverlap < 55 || (worstOverlap < 80 && allForeign.length > 0)) {
        pStatus = 'FAIL';
        if (allForeign.length) pDetail += `; materialDivergente=[${allForeign.join(', ')}]`;
      } else if (worstOverlap < 72) {
        pStatus = 'REQUIRES_ARTISTIC_REVIEW';
        pDetail += ' (sobreposicao intermediaria [55-72%]; exige revisao artistica fundamentada para confirmar capa/costas)';
      } else if (allForeign.length > 0 && worstOverlap < 92) {
        pStatus = 'REQUIRES_ARTISTIC_REVIEW';
        pDetail += `; destaqueDeMaterialPorAngulo=[${allForeign.join(', ')}] (revisar consistencia por vista)`;
      }
      allChecks.push({
        file: groupKey,
        kind: present[0].res.kind,
        check: 'cross-view-material-palette',
        status: pStatus,
        detail: pDetail,
      });
    }
  }

  // Motion review checks (foot contact + inter-frame flicker + temporal palette drift)
  const clips = groupSequentialClips(fileResults);
  for (const [clipKey, seq] of clips.entries()) {
    if (seq.length < 2) continue;
    const continuity = continuityChecks(clipKey, seq);
    motionChecks.push(...continuity);
    allChecks.push(...continuity);
    const m = analyzeClipMotion(seq);
    if (!m) continue;
    const isIdle = /idle/i.test(clipKey);
    const isWalk = /walk/i.test(clipKey);
    const isArmed = seq[0].result.kind === 'characterArmed';
    const expectedGround = seq[0].result.metrics.height === 256 ? 190 : 126;
    const unpinned = m.bottomYSeries.filter(y => y !== expectedGround);
    let footStatus = 'PASS';
    let footDetail = `groundY=${expectedGround}, maxFootJumpX=${m.maxFootJumpX}px`;
    if (!skipGround && unpinned.length > 0) {
      footStatus = 'FAIL';
      footDetail += `; quadros fora do chao: ${unpinned.length}`;
    } else if (isIdle && m.maxFootJumpX > 3.0) {
      footStatus = 'REQUIRES_ARTISTIC_REVIEW';
      footDetail += ' (deslocamento lateral dos pes em Idle >3px; revisar deslizamento)';
    }
    const footCheck = { file: clipKey, kind: seq[0].result.kind, check: 'motion-foot-contact', status: footStatus, detail: footDetail };
    motionChecks.push(footCheck);
    allChecks.push(footCheck);

    if (seq.length >= 3) {
      let flickStatus = 'PASS';
      let flickDetail = `maxFlicker=${m.maxFlickerPct}%` + (m.worstFlickerFrame >= 0 ? ` @F${String(m.worstFlickerFrame).padStart(2, '0')}` : '');
      if (isIdle && m.maxFlickerPct > 12) {
        flickStatus = 'FAIL';
        flickDetail += ' (cintilacao severa em Idle >12%)';
      } else if ((isIdle && m.maxFlickerPct > 4) || (!isIdle && m.maxFlickerPct > 18)) {
        flickStatus = 'REQUIRES_ARTISTIC_REVIEW';
        flickDetail += ' (cintilacao entre quadros exige revisao em 1x)';
      }
      const flickCheck = { file: clipKey, kind: seq[0].result.kind, check: 'motion-interframe-flicker', status: flickStatus, detail: flickDetail };
      motionChecks.push(flickCheck);
      allChecks.push(flickCheck);
    }

    // Temporal palette drift check across frames of the same clip (armed clips allow weapon ramp introduction)
    if (!isArmed) {
      let tStatus = 'PASS';
      let tDetail = `minFramePaletteOverlap=${m.minFramePaletteOverlap}%` + (m.worstPaletteFrame >= 0 ? ` @F${String(m.worstPaletteFrame).padStart(2, '0')}` : '');
      if (m.minFramePaletteOverlap < 65) {
        tStatus = 'FAIL';
        tDetail += ' (deriva severa de paleta entre quadros do mesmo clipe)';
      } else if (m.minFramePaletteOverlap < 78 && !isWalk) {
        tStatus = 'REQUIRES_ARTISTIC_REVIEW';
        tDetail += ' (variacao de paleta entre quadros exige revisao em movimento)';
      }
      const palCheck = { file: clipKey, kind: seq[0].result.kind, check: 'motion-palette-stability', status: tStatus, detail: tDetail };
      motionChecks.push(palCheck);
      allChecks.push(palCheck);
    }
  }

  const summary = {
    filesAudited: fileResults.length,
    PASS: allChecks.filter(c => c.status === 'PASS').length,
    FAIL: allChecks.filter(c => c.status === 'FAIL').length,
    WARNING: allChecks.filter(c => c.status === 'WARNING').length,
    REQUIRES_ARTISTIC_REVIEW: allChecks.filter(c => c.status === 'REQUIRES_ARTISTIC_REVIEW').length,
  };

  return {
    schemaVersion: 2,
    contract: 'Docs/Art/VISUAL_GUARDRAILS.md',
    createdAt: now(),
    summary,
    failures: allChecks.filter(c => c.status === 'FAIL'),
    artisticReviewsRequired: allChecks.filter(c => c.status === 'REQUIRES_ARTISTIC_REVIEW'),
    warnings: allChecks.filter(c => c.status === 'WARNING'),
    motionChecks,
    files: fileResults.map(({ image, ...rest }) => rest),
  };
}
