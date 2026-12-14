const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { PNG } = require('pngjs');

const dir = __dirname;
const root = path.resolve(dir, '../../../..');
const sha = (rel) => crypto.createHash('sha256').update(fs.readFileSync(path.join(root, rel))).digest('hex');
const b64 = (rel) => 'data:image/png;base64,' + fs.readFileSync(path.join(root, rel)).toString('base64');

// 1) Update equipment manifest with 96x96 icons + original studies
const eqDir = 'library/equipment/trail-v1';
const eqManifest = {
  schemaVersion: 1,
  status: 'VISUAL_REVIEW_REQUIRED',
  policy: 'attack-only-v1',
  assets: [
    {
      id: 'trail-bow',
      png: 'trail-bow.png',
      master: 'trail-bow.aseprite',
      canvas: [40, 96],
      sha256: sha(eqDir + '/trail-bow.png').toUpperCase(),
      masterSha256: sha(eqDir + '/trail-bow.aseprite').toUpperCase(),
    },
    {
      id: 'trail-arrow',
      png: 'trail-arrow.png',
      master: 'trail-arrow.aseprite',
      canvas: [64, 16],
      sha256: sha(eqDir + '/trail-arrow.png').toUpperCase(),
      masterSha256: sha(eqDir + '/trail-arrow.aseprite').toUpperCase(),
    },
    {
      id: 'trail-bow-icon',
      png: 'trail-bow-icon.png',
      master: 'trail-bow-icon.aseprite',
      canvas: [96, 96],
      sha256: sha(eqDir + '/trail-bow-icon.png').toUpperCase(),
      masterSha256: sha(eqDir + '/trail-bow-icon.aseprite').toUpperCase(),
    },
    {
      id: 'trail-arrow-icon',
      png: 'trail-arrow-icon.png',
      master: 'trail-arrow-icon.aseprite',
      canvas: [96, 96],
      sha256: sha(eqDir + '/trail-arrow-icon.png').toUpperCase(),
      masterSha256: sha(eqDir + '/trail-arrow-icon.aseprite').toUpperCase(),
    },
  ],
  binding: 'READY_FOR_REPRESENTATIVE_CLIP',
  runtimeImplemented: false,
  note: 'Assets de arco e flecha independentes de raça e Job (estudos modulares + ícones oficiais 96x96 auditados em modo estrito com 0 FAIL).',
};
fs.writeFileSync(path.join(root, eqDir, 'manifest.json'), JSON.stringify(eqManifest, null, 2) + '\n', 'utf8');

// 2) Update training-pairs.json preserving previous entries
const tpPath = path.join(root, 'characters/orc-archer/source/training-pairs.json');
const tp = JSON.parse(fs.readFileSync(tpPath, 'utf8'));
const kept = tp.frames.filter((f) => !f.provenance?.shotId?.startsWith('directions-v1-'));
for (const v of ['front_l', 'back_r', 'back_l']) {
  const g = 'characters/orc-archer/v1/directions-v1/';
  kept.push({
    character: 'orc-archer',
    race: 'Orc',
    job: 'Archer',
    version: 'v1',
    direction: v,
    guideDirection: v,
    action: 'Idle',
    index: 0,
    groundY: 126,
    files: {
      reference3d: g + 'directions.blend',
      cel: g + 'molde_' + v + '.png',
      mask: g + 'molde_' + v + '.png',
      palette: 'characters/orc-brawler/playtest-v3/evidence/OrcWarrior_v11.gpl',
      pose: g + 'poses.json',
      recipe: g + 'molde_4views.py',
      provenance: g + 'prompt_' + v + '.txt',
      raw: g + 'nano_' + v + '_raw.jpg',
      master: 'characters/orc-archer/source/aseprite/idle_' + v + '.aseprite',
      preview: 'characters/orc-archer/sprites/Idle/orc_archer_idle_' + v + '_00.png',
      intermediate: g + 'pass_' + v + '/orc_archer_idle_' + v + '_00.png',
    },
    provenance: {
      shotId: 'directions-v1-Idle-' + v + '-00',
      maskChannel: 'alpha',
      stage: 'directions-review',
      finalPending: true,
    },
    transform: 'UNAVAILABLE',
  });
}
fs.writeFileSync(tpPath, JSON.stringify({ schemaVersion: 1, frames: kept }, null, 2) + '\n', 'utf8');

// 3) Build review.png & html_render-compliant review.html
const views = [
  ['front_r', 'Front-Right (aprovada)', 'characters/orc-archer/sprites/Idle/orc_archer_idle_front_r_00.png'],
  ['front_l', 'Front-Left (nova)', 'characters/orc-archer/sprites/Idle/orc_archer_idle_front_l_00.png'],
  ['back_r',  'Back-Right (nova)', 'characters/orc-archer/sprites/Idle/orc_archer_idle_back_r_00.png'],
  ['back_l',  'Back-Left (nova)',  'characters/orc-archer/sprites/Idle/orc_archer_idle_back_l_00.png'],
];
const pMud = 'references/tacticsrpg/Assets/Resources/Environment/ProvingGrounds/tile_mud_a.png';
const pIce = 'references/tacticsrpg/Assets/Resources/Environment/ProvingGrounds/tile_ice_a.png';
const pW11 = 'dist/orc-v1/guardrails-v11/Assets/Resources/Characters/OrcWarrior/Idle/orc_idle_front_r_00.png';
const pBrw = 'characters/orc-brawler/playtest-v4-r3/package/Idle/orc_idle_front_r_00.png';
const pBow = 'library/equipment/trail-v1/trail-bow-icon.png';
const pArr = 'library/equipment/trail-v1/trail-arrow-icon.png';

// Build review.png (4 directional views at 2x + 1x on mud)
const mudPng = PNG.sync.read(fs.readFileSync(path.join(root, pMud)));
const z = 2, pad = 8, cw = 128;
const sheet = new PNG({ width: 4 * (cw * z + pad) + pad, height: cw * z + 128 + pad * 3 });
for (let i = 0; i < sheet.data.length; i += 4) {
  sheet.data[i] = 0x1e; sheet.data[i + 1] = 0x26; sheet.data[i + 2] = 0x30; sheet.data[i + 3] = 255;
}
views.forEach(([, , rel], col) => {
  const src = PNG.sync.read(fs.readFileSync(path.join(root, rel)));
  const ox = pad + col * (cw * z + pad);
  for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) {
    const si = (128 * y + x) << 2;
    const a = src.data[si + 3];
    const r = a ? src.data[si] : 0x55, g = a ? src.data[si + 1] : 0x63, b = a ? src.data[si + 2] : 0x71;
    for (let dy = 0; dy < z; dy++) for (let dx = 0; dx < z; dx++) {
      const oi = (sheet.width * (pad + y * z + dy) + (ox + x * z + dx)) << 2;
      sheet.data[oi] = r; sheet.data[oi + 1] = g; sheet.data[oi + 2] = b; sheet.data[oi + 3] = 255;
    }
    const tx = ox + 64 + x, ty = pad * 2 + cw * z + y;
    const bi = (mudPng.width * (y % mudPng.height) + (x % mudPng.width)) << 2;
    const oi1 = (sheet.width * ty + tx) << 2;
    sheet.data[oi1]     = a ? src.data[si]     : mudPng.data[bi];
    sheet.data[oi1 + 1] = a ? src.data[si + 1] : mudPng.data[bi + 1];
    sheet.data[oi1 + 2] = a ? src.data[si + 2] : mudPng.data[bi + 2];
    sheet.data[oi1 + 3] = 255;
  }
});
fs.writeFileSync(path.join(dir, 'review.png'), PNG.sync.write(sheet));

const uMud = b64(pMud), uIce = b64(pIce);
const viewCards = views.map(([id, title, rel]) => {
  const u = b64(rel);
  return `<div class="card">
    <div class="hdr"><strong>${id}</strong><span>${title}</span></div>
    <div class="row-views">
      <div class="vp2x"><img src="${u}" alt="${id} 2x"></div>
      <div class="pg-pair">
        <div class="pg1x" style="background-image:url(${uMud})"><img src="${u}" alt="${id} mud"></div>
        <div class="pg1x" style="background-image:url(${uIce})"><img src="${u}" alt="${id} ice"></div>
      </div>
    </div>
  </div>`;
}).join('');

const html = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<style>
*{box-sizing:border-box}
html,body{margin:0;padding:0}
.wrap{display:flex;flex-direction:column;gap:12px;font-family:var(--font-sans,system-ui,sans-serif);color:var(--foreground,#e6edf3)}
.grid4{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.card{background:var(--card,rgba(128,128,128,0.08));border:1px solid var(--border,#30363d);border-radius:var(--radius,8px);padding:10px;display:flex;flex-direction:column;align-items:center;gap:8px}
.hdr{display:flex;justify-content:space-between;width:100%;align-items:baseline;gap:6px;font-size:13px}
.hdr span{font-size:11px;color:var(--muted-foreground,#8b949e)}
.row-views{display:flex;gap:8px;align-items:center;justify-content:center}
.vp2x{width:208px;height:244px;overflow:hidden;position:relative;background:#556371;border-radius:4px}
.vp2x img{position:absolute;width:256px;height:256px;left:-24px;top:-8px;image-rendering:pixelated;display:block;max-width:none}
.pg-pair{display:flex;flex-direction:column;gap:6px;justify-content:center}
.pg1x{width:108px;height:119px;overflow:hidden;position:relative;border-radius:4px;image-rendering:pixelated}
.pg1x img{position:absolute;width:128px;height:128px;left:-10px;top:-6px;image-rendering:pixelated;display:block;max-width:none}
.bottom-row{display:grid;grid-template-columns:1.35fr 1fr;gap:10px}
.box{background:var(--card,rgba(128,128,128,0.08));border:1px solid var(--border,#30363d);border-radius:var(--radius,8px);padding:10px;display:flex;flex-direction:column;align-items:center;gap:8px}
.btitle{font-size:12px;font-weight:600;color:var(--muted-foreground,#8b949e);text-align:center}
.trio{display:flex;gap:10px;justify-content:center;align-items:center}
.trio-item{display:flex;flex-direction:column;align-items:center;gap:4px;font-size:11px}
.trio-pg{width:104px;height:126px;overflow:hidden;position:relative;border-radius:4px;image-rendering:pixelated}
.trio-pg img{position:absolute;width:128px;height:128px;left:-12px;top:-2px;image-rendering:pixelated;display:block;max-width:none}
.eq-row{display:flex;gap:12px;justify-content:center;align-items:center}
.eq-item{display:flex;flex-direction:column;align-items:center;gap:4px;font-size:11px}
.eq-vp{width:96px;height:96px;background:#556371;border-radius:4px;display:flex;align-items:center;justify-content:center}
.eq-vp img{width:96px;height:96px;image-rendering:pixelated;display:block}
</style>
</head>
<body>
<div class="wrap">
  <div class="grid4">${viewCards}</div>
  <div class="bottom-row">
    <div class="box">
      <div class="btitle">Família Orc em 1× · Proving Grounds</div>
      <div class="trio">
        <div class="trio-item"><span>Warrior V11</span><div class="trio-pg" style="background-image:url(${uMud})"><img src="${b64(pW11)}" alt="Warrior"></div></div>
        <div class="trio-item"><span>Brawler V4 R3 (no Playtest)</span><div class="trio-pg" style="background-image:url(${uMud})"><img src="${b64(pBrw)}" alt="Brawler"></div></div>
        <div class="trio-item"><span>Archer V1</span><div class="trio-pg" style="background-image:url(${uMud})"><img src="${b64(views[0][2])}" alt="Archer"></div></div>
      </div>
    </div>
    <div class="box">
      <div class="btitle">Assets Separados 96×96 (trail-v1)</div>
      <div class="eq-row">
        <div class="eq-item"><span>trail-bow-icon</span><div class="eq-vp"><img src="${b64(pBow)}" alt="Bow"></div></div>
        <div class="eq-item"><span>trail-arrow-icon</span><div class="eq-vp"><img src="${b64(pArr)}" alt="Arrow"></div></div>
      </div>
    </div>
  </div>
</div>
</body>
</html>`;
fs.writeFileSync(path.join(dir, 'review.html'), html, 'utf8');
console.log('DIRECTIONS REVIEW BUILT OK');
