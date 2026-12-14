const fs = require('fs');
const path = require('path');
const { PNG } = require('pngjs');

const dir = __dirname;
const root = path.resolve(dir, '../../../..');
const b64 = (absOrRel) => {
  const p = path.isAbsolute(absOrRel) ? absOrRel : path.join(root, absOrRel);
  return 'data:image/png;base64,' + fs.readFileSync(p).toString('base64');
};

const pMud = 'references/tacticsrpg/Assets/Resources/Environment/ProvingGrounds/tile_mud_a.png';
const pIce = 'references/tacticsrpg/Assets/Resources/Environment/ProvingGrounds/tile_ice_a.png';
const pW11Sword = 'dist/orc-v1/guardrails-v11/Assets/Resources/Characters/OrcWarrior/AttackSwordA/orc_sword_a_front_r_07.png';
const pBrwPunch = 'characters/orc-brawler/playtest-v4-r3/package/AttackUnarmed/orc_unarmed_front_r_02.png';

const durationsBow = [45, 70, 85, 100, 130, 50, 110, 90];
const labelsBow = [
  'F00 · Antecipação (0px arma)',
  'F01 · Erguer & Nock',
  'F02 · Meia Puxada',
  'F03 · Mira Ancorada',
  'F04 · Tensão Máxima',
  'F05 · Disparo (Soltura)',
  'F06 · Redução Pós-Tiro',
  'F07 · Retorno Base (0px arma)',
];
const durationsIdle = [400, 450, 500, 450, 400];

const bowComp = Array.from({ length: 8 }, (_, i) =>
  b64(path.join(dir, `package/AttackBow/orc_archer_bow_front_r_0${i}.png`))
);
const bowBody = Array.from({ length: 8 }, (_, i) =>
  b64(path.join(dir, `package_body_only/orc_archer_bow_body_front_r_0${i}.png`))
);
const bowWeap = Array.from({ length: 8 }, (_, i) =>
  b64(path.join(dir, `package_weapons_only/orc_archer_bow_weapon_front_r_0${i}.png`))
);
const idleFrames = Array.from({ length: 5 }, (_, i) =>
  b64(path.join(dir, `package/Idle/orc_archer_idle_front_r_0${i}.png`))
);

// Build static review.png contact sheet (8 frames of AttackBow cropped to active 192x140 region at 1x)
const mudPng = PNG.sync.read(fs.readFileSync(path.join(root, pMud)));
const cellW = 186, cellH = 136, cropX = 70, cropY = 60, pad = 6;
const sheet = new PNG({ width: 4 * (cellW + pad) + pad, height: 2 * (cellH + pad) + pad });
for (let i = 0; i < sheet.data.length; i += 4) {
  sheet.data[i] = 0x1e; sheet.data[i + 1] = 0x26; sheet.data[i + 2] = 0x30; sheet.data[i + 3] = 255;
}
for (let f = 0; f < 8; f++) {
  const src = PNG.sync.read(fs.readFileSync(path.join(dir, `package/AttackBow/orc_archer_bow_front_r_0${f}.png`)));
  const col = f % 4, row = Math.floor(f / 4);
  const ox = pad + col * (cellW + pad), oy = pad + row * (cellH + pad);
  for (let y = 0; y < cellH; y++) for (let x = 0; x < cellW; x++) {
    const sx = cropX + x, sy = cropY + y;
    const si = (256 * sy + sx) << 2;
    const a = (sx < 256 && sy < 256) ? src.data[si + 3] : 0;
    const bi = (mudPng.width * (y % mudPng.height) + (x % mudPng.width)) << 2;
    const oi = (sheet.width * (oy + y) + (ox + x)) << 2;
    sheet.data[oi]     = a ? src.data[si]     : mudPng.data[bi];
    sheet.data[oi + 1] = a ? src.data[si + 1] : mudPng.data[bi + 1];
    sheet.data[oi + 2] = a ? src.data[si + 2] : mudPng.data[bi + 2];
    sheet.data[oi + 3] = 255;
  }
}
fs.writeFileSync(path.join(dir, 'review.png'), PNG.sync.write(sheet));

const uMud = b64(pMud), uIce = b64(pIce);
const uW11 = b64(pW11Sword), uBrw = b64(pBrwPunch);

const stripCells = Array.from({ length: 8 }, (_, i) => `
  <div class="fcell" data-idx="${i}" onclick="pickFrame(${i})">
    <div class="flbl"><span>F0${i}</span><span>${durationsBow[i]}ms</span></div>
    <div class="fvp" style="background-image:url(${uMud})">
      <img id="strip-img-${i}" src="${bowComp[i]}" alt="F0${i}">
    </div>
    <div class="fsub">${labelsBow[i].split(' · ')[1]}</div>
  </div>`).join('');

const html = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<style>
*{box-sizing:border-box}
html,body{margin:0;padding:0}
.wrap{display:flex;flex-direction:column;gap:10px;font-family:var(--font-sans,system-ui,sans-serif);color:var(--foreground,#e6edf3)}
.toolbar{display:flex;flex-wrap:wrap;gap:6px;align-items:center;justify-content:space-between;background:var(--card,rgba(128,128,128,0.08));border:1px solid var(--border,#30363d);border-radius:var(--radius,8px);padding:8px 10px}
.btngrp{display:flex;flex-wrap:wrap;gap:5px;align-items:center}
button{font:600 11px var(--font-sans,system-ui,sans-serif);padding:5px 9px;border-radius:5px;border:1px solid var(--border,#30363d);background:var(--secondary,rgba(128,128,128,0.14));color:var(--foreground,#e6edf3);cursor:pointer}
button.active{background:var(--primary,#2f81f7);color:var(--primary-foreground,#fff);border-color:var(--primary,#2f81f7)}
.badge{font:600 11px var(--font-mono,monospace);color:var(--muted-foreground,#8b949e)}
.stage-grid{display:grid;grid-template-columns:1.28fr 1fr;gap:10px}
.card{background:var(--card,rgba(128,128,128,0.08));border:1px solid var(--border,#30363d);border-radius:var(--radius,8px);padding:10px;display:flex;flex-direction:column;gap:8px;align-items:center}
.hdr{display:flex;justify-content:space-between;align-items:baseline;width:100%;font-size:12px;gap:6px}
.hdr span{font-size:11px;color:var(--muted-foreground,#8b949e)}
/* Pure 2x integer zoom: 256x256 -> 512x512, cropped cleanly to active archery box x=74..254 (360px at 2x), y=63..193 (260px at 2x) */
.vp2x{width:364px;height:262px;overflow:hidden;position:relative;background:#4b5764;border-radius:5px;border:1px solid rgba(0,0,0,0.25)}
.vp2x img{position:absolute;width:512px;height:512px;left:-148px;top:-126px;image-rendering:pixelated;display:block;max-width:none}
.row1x{display:flex;gap:8px;justify-content:center;width:100%}
/* Pure 1x native scale on Proving Grounds: active region x=74..254 (180px), y=62..194 (132px) */
.pg1x-wide{width:178px;height:132px;overflow:hidden;position:relative;border-radius:4px;image-rendering:pixelated}
.pg1x-wide img{position:absolute;width:256px;height:256px;left:-74px;top:-62px;image-rendering:pixelated;display:block;max-width:none}
/* Transition stage 1x: groundY locked at y_box=128 (Idle 128x128 placed at left:10px,top:2px -> bottom 126+2=128; AttackBow 256x256 placed at left:-54px,top:-62px -> bottom 190-62=128 => 0px foot shift!) */
.trans-vp{width:204px;height:134px;overflow:hidden;position:relative;border-radius:4px;image-rendering:pixelated;border:1px solid rgba(0,0,0,0.25)}
.trans-vp::after{content:"";position:absolute;left:0;right:0;top:129px;height:1px;background:rgba(255,215,100,0.45);pointer-events:none}
.trans-vp img.is128{position:absolute;width:128px;height:128px;left:10px;top:2px;image-rendering:pixelated;display:block;max-width:none}
.trans-vp img.is256{position:absolute;width:256px;height:256px;left:-54px;top:-62px;image-rendering:pixelated;display:block;max-width:none}
.cmp-row{display:flex;gap:6px;justify-content:center;align-items:flex-end;width:100%}
.cmp-item{display:flex;flex-direction:column;align-items:center;gap:3px;font-size:10px;color:var(--muted-foreground,#8b949e)}
.cmp-vp{width:92px;height:126px;overflow:hidden;position:relative;border-radius:4px;image-rendering:pixelated}
.cmp-vp img.s256{position:absolute;width:256px;height:256px;left:-80px;top:-66px;image-rendering:pixelated;display:block;max-width:none}
.cmp-vp img.s128{position:absolute;width:128px;height:128px;left:-16px;top:-2px;image-rendering:pixelated;display:block;max-width:none}
.cmp-vp-bow{width:110px;height:126px;overflow:hidden;position:relative;border-radius:4px;image-rendering:pixelated}
.cmp-vp-bow img{position:absolute;width:256px;height:256px;left:-82px;top:-66px;image-rendering:pixelated;display:block;max-width:none}
.strip-box{background:var(--card,rgba(128,128,128,0.08));border:1px solid var(--border,#30363d);border-radius:var(--radius,8px);padding:10px;display:flex;flex-direction:column;gap:8px}
.strip-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}
.fcell{background:rgba(0,0,0,0.16);border:1px solid var(--border,#30363d);border-radius:5px;padding:5px;display:flex;flex-direction:column;align-items:center;gap:4px;cursor:pointer}
.fcell.cur{border-color:var(--primary,#2f81f7);box-shadow:0 0 0 1px var(--primary,#2f81f7)}
.flbl{display:flex;justify-content:space-between;width:100%;font:600 10px var(--font-mono,monospace);color:var(--foreground,#e6edf3)}
.flbl span:last-child{color:var(--muted-foreground,#8b949e)}
.fvp{width:154px;height:124px;overflow:hidden;position:relative;border-radius:3px;image-rendering:pixelated}
.fvp img{position:absolute;width:256px;height:256px;left:-78px;top:-68px;image-rendering:pixelated;display:block;max-width:none}
#strip-img-5{left:-96px}
.fsub{font-size:10px;color:var(--muted-foreground,#8b949e);text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;width:100%}
</style>
</head>
<body>
<div class="wrap">
  <div class="toolbar">
    <div class="btngrp">
      <button id="btn-comp" class="active" onclick="setLayer('comp')">4 Camadas (Armado)</button>
      <button id="btn-body" onclick="setLayer('body')">Corpo (--layers-off)</button>
      <button id="btn-weap" onclick="setLayer('weap')">Só Arco + Flecha</button>
    </div>
    <div class="btngrp">
      <button id="btn-play" onclick="togglePlay()">Pausar</button>
      <button id="spd-1" class="active" onclick="setSpeed(1)">1×</button>
      <button id="spd-075" onclick="setSpeed(0.75)">0,75×</button>
      <button id="spd-05" onclick="setSpeed(0.5)">0,5×</button>
      <span class="badge" id="frame-badge">F03 · 100ms</span>
    </div>
  </div>

  <div class="stage-grid">
    <div class="card">
      <div class="hdr"><strong>AttackBow front_r · Zoom 2× + 1×</strong><span>256×256 · groundY=190 · 680ms</span></div>
      <div class="vp2x"><img id="live-2x" src="${bowComp[3]}" alt="AttackBow 2x"></div>
      <div class="row1x">
        <div class="pg1x-wide" style="background-image:url(${uMud})"><img id="live-1x-mud" src="${bowComp[3]}" alt="1x mud"></div>
        <div class="pg1x-wide" style="background-image:url(${uIce})"><img id="live-1x-ice" src="${bowComp[3]}" alt="1x ice"></div>
      </div>
    </div>

    <div class="card">
      <div class="hdr"><strong>Transição 1× (Pivot 126↔190)</strong><span id="trans-lbl">Idle ↔ AttackBow (0px salto)</span></div>
      <div class="trans-vp" style="background-image:url(${uMud})">
        <img id="trans-img" class="is256" src="${bowComp[3]}" alt="Transition 1x">
      </div>
      <div class="hdr" style="margin-top:4px"><strong>Comparativo 1× · Família Orc</strong><span>Proving Grounds</span></div>
      <div class="cmp-row">
        <div class="cmp-item"><div class="cmp-vp" style="background-image:url(${uMud})"><img class="s256" src="${uW11}" alt="Warrior V11"></div><span>Warrior V11</span></div>
        <div class="cmp-item"><div class="cmp-vp" style="background-image:url(${uMud})"><img class="s128" src="${uBrw}" alt="Brawler V4 R3"></div><span>Brawler V4 R3</span></div>
        <div class="cmp-item"><div class="cmp-vp-bow" style="background-image:url(${uMud})"><img src="${bowComp[3]}" alt="Archer F03"></div><span>Archer V1 (F03)</span></div>
      </div>
    </div>
  </div>

  <div class="strip-box">
    <div class="hdr"><strong>Folha de Contato 1× · 8 Quadros (clique para inspecionar)</strong><span>visibleInterval = [1, 6] · F00 e F07 100% desarmados</span></div>
    <div class="strip-grid">${stripCells}</div>
  </div>
</div>

<script>
const SETS = {
  comp: ${JSON.stringify(bowComp)},
  body: ${JSON.stringify(bowBody)},
  weap: ${JSON.stringify(bowWeap)}
};
const IDLE = ${JSON.stringify(idleFrames)};
const DURS_BOW = ${JSON.stringify(durationsBow)};
const LBLS_BOW = ${JSON.stringify(labelsBow)};
const DURS_IDLE = ${JSON.stringify(durationsIdle)};

// Combined transition timeline: 5 Idle frames (128x128) + 8 AttackBow frames (256x256)
const TRANS_SEQ = [
  ...DURS_IDLE.map((d, i) => ({ kind: 'idle', idx: i, ms: Math.round(d * 0.55) })),
  ...DURS_BOW.map((d, i) => ({ kind: 'bow', idx: i, ms: d }))
];

let layer = 'comp';
let cur = 3; // Start on iconic F03 Full Draw for instant static readability & screenshot!
let tCur = 8; // F03 in transition
let playing = true;
let speed = 1;
let nextBow = performance.now() + 900;
let nextTrans = performance.now() + 900;

function renderCur() {
  const src = SETS[layer][cur];
  document.getElementById('live-2x').src = src;
  document.getElementById('live-1x-mud').src = src;
  document.getElementById('live-1x-ice').src = src;
  document.getElementById('frame-badge').textContent = 'F0' + cur + ' · ' + DURS_BOW[cur] + 'ms';
  document.querySelectorAll('.fcell').forEach((el, i) => el.classList.toggle('cur', i === cur));
}

function renderTrans() {
  const step = TRANS_SEQ[tCur];
  const img = document.getElementById('trans-img');
  const lbl = document.getElementById('trans-lbl');
  if (step.kind === 'idle') {
    img.className = 'is128';
    img.src = IDLE[step.idx];
    lbl.textContent = 'Idle F0' + step.idx + ' (128² · y=126)';
  } else {
    img.className = 'is256';
    img.src = (layer === 'body' ? SETS.body : SETS.comp)[step.idx];
    lbl.textContent = 'AttackBow F0' + step.idx + ' (256² · y=190)';
  }
}

function setLayer(m) {
  layer = m;
  ['comp', 'body', 'weap'].forEach(k => document.getElementById('btn-' + k).classList.toggle('active', k === m));
  for (let i = 0; i < 8; i++) document.getElementById('strip-img-' + i).src = SETS[m][i];
  renderCur();
  renderTrans();
}

function setSpeed(s) {
  speed = s;
  [['1', 1], ['075', 0.75], ['05', 0.5]].forEach(([id, v]) => document.getElementById('spd-' + id).classList.toggle('active', v === s));
}

function togglePlay() {
  playing = !playing;
  document.getElementById('btn-play').textContent = playing ? 'Pausar' : 'Reproduzir';
  const t = performance.now();
  nextBow = t + DURS_BOW[cur] / speed;
  nextTrans = t + TRANS_SEQ[tCur].ms / speed;
}

function pickFrame(i) {
  playing = false;
  document.getElementById('btn-play').textContent = 'Reproduzir';
  cur = i;
  tCur = 5 + i;
  renderCur();
  renderTrans();
}

function loop(now) {
  if (playing) {
    if (now >= nextBow) {
      cur = (cur + 1) % 8;
      renderCur();
      nextBow = now + (cur === 7 ? 320 : DURS_BOW[cur]) / speed;
    }
    if (now >= nextTrans) {
      tCur = (tCur + 1) % TRANS_SEQ.length;
      renderTrans();
      nextTrans = now + TRANS_SEQ[tCur].ms / speed;
    }
  }
  requestAnimationFrame(loop);
}

renderCur();
renderTrans();
requestAnimationFrame(loop);
</script>
</body>
</html>`;

fs.writeFileSync(path.join(dir, 'review.html'), html, 'utf8');
console.log('REPRESENTATIVE REVIEW BUILT OK');
