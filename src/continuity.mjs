import path from 'node:path';
import { ROOT, readJSON } from './core.mjs';
import { decode } from './images.mjs';

const dir = path.join(ROOT, 'characters/orc-archer');
const families = {
  skin: [0x1A2910,0x2A3F16,0x3A541E,0x4D6B26,0x5E7B2C,0x748B36],
  wine: [0x230E16,0x36171F,0x4B2226,0x63302E,0x7D403B],
  leather: [0x251916,0x3A2921,0x523B2B,0x6B4E36,0x866445],
  iron: [0x46494E,0x595B60,0x6F7175],
};

export function sampleMaterial(image, region, offset = 0) {
  const [x0,y0,x1,y1] = region.box.map(v => v - offset);
  let count = 0, sum = 0;
  for (let y=Math.max(0,y0); y<Math.min(y1,image.height); y++) {
    for (let x=Math.max(0,x0); x<Math.min(x1,image.width); x++) {
      const i = 4 * (y * image.width + x);
      const r=image.data[i], g=image.data[i+1], b=image.data[i+2];
      if (!image.data[i+3] || !families[region.family].includes((r<<16)|(g<<8)|b)) continue;
      count++;
      sum += 0.2126*r + 0.7152*g + 0.0722*b;
    }
  }
  return { count, luma: count ? +(sum/count).toFixed(2) : null };
}

// Calibrated only for the registered front_r shot. The string crosses both metal ROIs.
export function continuityChecks(clipKey, seq) {
  const key = path.basename(clipKey).toLowerCase();
  if (!key.startsWith('orc_archer_')) return [];
  const profile = readJSON(path.join(dir, 'continuity.json'));
  if (key.replace('_body_', '_') !== profile.clip) return [];
  const idle = decode(path.join(dir, profile.reference)).image;
  const kind = seq[0].result.kind;
  const composite = kind === 'characterArmed' && !key.includes('_body_');
  return profile.regions.map(region => {
    const reference = sampleMaterial(idle, region, (profile.canvas-idle.width)/2);
    const min = (composite ? region.minComposite : undefined) ?? region.minPixels ?? 0;
    const max = (composite ? region.maxComposite : undefined) ?? region.maxPixels ?? Infinity;
    const frames = seq.map(({frameIdx, result}) => {
      const sample = sampleMaterial(result.image, region);
      const badValue = region.maxDelta != null && (reference.luma == null || sample.luma == null ||
        Math.abs(sample.luma-reference.luma) > region.maxDelta);
      return { frameIdx, ...sample, drift: badValue || sample.count < min || sample.count > max };
    });
    const flagged = frames.filter(f=>f.drift).map(f=>'F'+String(f.frameIdx).padStart(2,'0'));
    return { file:clipKey, kind, check:region.maxDelta ? 'material-luma' : 'costume-continuity',
      status: flagged.length ? 'REQUIRES_ARTISTIC_REVIEW' : 'PASS',
      detail: region.id + ' • ' + (flagged.join(', ') || 'dentro da tolerância'), reference, frames };
  });
}
