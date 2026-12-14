const fs = require('fs');
const path = require('path');
const { PNG } = require('pngjs');

const dir = __dirname;
const root = path.resolve(dir, '../../..');
const b64 = (p) => 'data:image/png;base64,' + fs.readFileSync(path.join(root, p)).toString('base64');

const pV4   = 'characters/orc-brawler/playtest-v4-matte/package/Defeat/orc_defeat_front_r_04.png';
const pR2   = 'characters/orc-brawler/review-v4-f04-r2/orc_defeat_front_r_04.png';
const pR3   = 'characters/orc-brawler/review-v4-f04-r3/orc_defeat_front_r_04.png';
const pW11  = 'dist/orc-v1/guardrails-v11/Assets/Resources/Characters/OrcWarrior/Defeat/orc_defeat_front_r_04.png';
const pArch = 'characters/orc-archer/v1/surgical-v3/orc_defeat_front_r_04.png';
const pMud  = 'references/tacticsrpg/Assets/Resources/Environment/ProvingGrounds/tile_mud_a.png';
const pIce  = 'references/tacticsrpg/Assets/Resources/Environment/ProvingGrounds/tile_ice_a.png';

// 1) Composite PNG (comparacao.png): [V4 original | Astra R2 | Carbon R3 | Warrior V11 | Archer V1]
const cols = [pV4, pR2, pR3, pW11, pArch].map((p) => PNG.sync.read(fs.readFileSync(path.join(root, p))));
const mud = PNG.sync.read(fs.readFileSync(path.join(root, pMud)));
const ice = PNG.sync.read(fs.readFileSync(path.join(root, pIce)));
const cw = 44, ch = 36, z = 5, pad = 6;
const out = new PNG({ width: cols.length * (cw * z + pad) + pad, height: ch * z + 56 * 2 + pad * 4 });
for (let i = 0; i < out.data.length; i += 4) {
  out.data[i] = 0x1e; out.data[i + 1] = 0x26; out.data[i + 2] = 0x30; out.data[i + 3] = 255;
}
cols.forEach((src, c) => {
  const ox = pad + c * (cw * z + pad);
  for (let y = 0; y < ch; y++) {
    for (let x = 0; x < cw; x++) {
      const si = (128 * (88 + y) + (69 + x)) << 2;
      const a = src.data[si + 3];
      const r = a ? src.data[si] : 0x55;
      const g = a ? src.data[si + 1] : 0x63;
      const b = a ? src.data[si + 2] : 0x71;
      for (let dy = 0; dy < z; dy++) {
        for (let dx = 0; dx < z; dx++) {
          const oi = (out.width * (pad + y * z + dy) + (ox + x * z + dx)) << 2;
          out.data[oi] = r; out.data[oi + 1] = g; out.data[oi + 2] = b; out.data[oi + 3] = 255;
        }
      }
    }
  }
  [mud, ice].forEach((tile, ti) => {
    const tx0 = ox + Math.floor((cw * z - 128) / 2);
    const ty0 = pad * 2 + ch * z + ti * (56 + pad);
    for (let y = 0; y < 56; y++) {
      for (let x = 0; x < 128; x++) {
        const sy = 72 + y;
        const bi = (tile.width * (sy % tile.height) + (x % tile.width)) << 2;
        const si = (128 * sy + x) << 2;
        const a = src.data[si + 3];
        const oi = (out.width * (ty0 + y) + (tx0 + x)) << 2;
        out.data[oi]     = a ? src.data[si]     : tile.data[bi];
        out.data[oi + 1] = a ? src.data[si + 1] : tile.data[bi + 1];
        out.data[oi + 2] = a ? src.data[si + 2] : tile.data[bi + 2];
        out.data[oi + 3] = 255;
      }
    }
  });
});
fs.writeFileSync(path.join(dir, 'comparacao.png'), PNG.sync.write(out));

// 2) html_render-compliant comparacao.html
const uV4 = b64(pV4), uR2 = b64(pR2), uR3 = b64(pR3), uW11 = b64(pW11), uArch = b64(pArch), uMud = b64(pMud), uIce = b64(pIce);

function card3([label, badge, src, highlight]) {
  const border = highlight ? '2px solid var(--success, #2ea043)' : '1px solid var(--border, #30363d)';
  return `<div class="panel" style="border:${border}">
    <div class="hdr"><strong>${label}</strong><span>${badge}</span></div>
    <div class="vp" style="width:210px;height:170px">
      <img src="${src}" style="width:640px;height:640px;left:-340px;top:-440px" alt="${label} 5x">
    </div>
    <div class="vp" style="width:210px;height:90px">
      <img src="${src}" style="width:256px;height:256px;left:-28px;top:-164px" alt="${label} 2x">
    </div>
    <div class="pg-row">
      <div class="pg" style="background-image:url(${uMud})"><img src="${src}" alt="${label} mud"></div>
      <div class="pg" style="background-image:url(${uIce})"><img src="${src}" alt="${label} ice"></div>
    </div>
  </div>`;
}

const lineupHtml = [
  ['OrcWarrior V11 (âncora)', uW11],
  ['OrcBrawler V4 · R3 (corrigido)', uR3],
  ['OrcArcher V1 (aprovado)', uArch],
].map(([t, s]) => `<div class="lu-item">
  <span>${t}</span>
  <div class="lu-pg" style="background-image:url(${uMud})"><img src="${s}" alt="${t}"></div>
</div>`).join('');

const html = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<style>
*{box-sizing:border-box}
html,body{margin:0;padding:0}
.wrap{display:flex;flex-direction:column;gap:12px;font-family:var(--font-sans,system-ui,sans-serif);color:var(--foreground,#e6edf3)}
.grid3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
.panel{background:var(--card,rgba(128,128,128,0.08));border-radius:var(--radius,8px);padding:12px 8px;display:flex;flex-direction:column;align-items:center;gap:8px}
.hdr{display:flex;flex-direction:column;align-items:center;gap:2px;text-align:center;font-size:13px}
.hdr span{font-size:11px;color:var(--muted-foreground,#8b949e)}
.vp{position:relative;overflow:hidden;background:#556371;border-radius:4px}
.vp img{position:absolute;display:block;image-rendering:pixelated;max-width:none}
.pg-row{display:flex;gap:6px;justify-content:center;flex-wrap:wrap}
.pg{position:relative;width:100px;height:52px;overflow:hidden;border-radius:4px;image-rendering:pixelated}
.pg img{position:absolute;left:-14px;top:-75px;width:128px;height:128px;display:block;image-rendering:pixelated;max-width:none}
.lineup-box{background:var(--card,rgba(128,128,128,0.08));border:1px solid var(--border,#30363d);border-radius:var(--radius,8px);padding:12px;display:flex;flex-direction:column;gap:8px}
.lineup-title{font-size:12px;font-weight:600;color:var(--muted-foreground,#8b949e);text-align:center}
.lineup-row{display:flex;justify-content:space-around;align-items:center;gap:8px;flex-wrap:wrap}
.lu-item{display:flex;flex-direction:column;align-items:center;gap:4px;font-size:12px}
.lu-pg{position:relative;width:128px;height:54px;overflow:hidden;border-radius:4px;image-rendering:pixelated}
.lu-pg img{position:absolute;left:0;top:-74px;width:128px;height:128px;display:block;image-rendering:pixelated;max-width:none}
</style>
</head>
<body>
<div class="wrap">
  <div class="grid3">
    ${card3(['V4 original', 'Borrão radial + coque verde na nuca', uV4, false])}
    ${card3(['Revisão Astra (R2)', 'Meia-elipse contornada + faixa dupla', uR2, false])}
    ${card3(['Revisão Carbon (R3)', 'Nuca, crânio, orelha e faixa reconstruídos', uR3, true])}
  </div>
  <div class="lineup-box">
    <div class="lineup-title">Consistência em 1× sobre Proving Grounds · Família Orc</div>
    <div class="lineup-row">${lineupHtml}</div>
  </div>
</div>
</body>
</html>`;

fs.writeFileSync(path.join(dir, 'comparacao.html'), html, 'utf8');
console.log('BUILD REVIEW OK');
