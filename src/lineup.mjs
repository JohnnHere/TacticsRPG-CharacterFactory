import fs from 'node:fs';
import path from 'node:path';
import { PNG } from 'pngjs';
import { ROOT, now, readJSON, write, slash, escapeHTML, loadCharacter, pngFiles } from './core.mjs';
import { decode, savePNG } from './images.mjs';
import { auditGuardrails } from './guardrails.mjs';

function blitNearest(dst, src, dx, dy, scale = 1, mode = 'color') {
  const sw = src.width, sh = src.height;
  const dw = sw * scale, dh = sh * scale;
  for (let y = 0; y < dh; y++) {
    const ty = dy + y;
    if (ty < 0 || ty >= dst.height) continue;
    const sy = Math.floor(y / scale);
    for (let x = 0; x < dw; x++) {
      const tx = dx + x;
      if (tx < 0 || tx >= dst.width) continue;
      const sx = Math.floor(x / scale);
      const si = (sy * sw + sx) * 4;
      const sa = src.data[si + 3] / 255;
      if (sa <= 0) continue;
      let sr = src.data[si], sg = src.data[si + 1], sb = src.data[si + 2];
      if (mode === 'silhouette') {
        sr = 8; sg = 10; sb = 14;
      } else if (mode === 'grayscale') {
        const l = Math.round(0.2126 * sr + 0.7152 * sg + 0.0722 * sb);
        sr = sg = sb = l;
      }
      const di = (ty * dst.width + tx) * 4;
      const da = dst.data[di + 3] / 255;
      const outA = sa + da * (1 - sa);
      if (outA <= 0) continue;
      dst.data[di] = Math.round((sr * sa + dst.data[di] * da * (1 - sa)) / outA);
      dst.data[di + 1] = Math.round((sg * sa + dst.data[di + 1] * da * (1 - sa)) / outA);
      dst.data[di + 2] = Math.round((sb * sa + dst.data[di + 2] * da * (1 - sa)) / outA);
      dst.data[di + 3] = Math.round(outA * 255);
    }
  }
}

function fillRect(dst, x0, y0, w, h, r, g, b) {
  for (let y = y0; y < y0 + h; y++) {
    if (y < 0 || y >= dst.height) continue;
    for (let x = x0; x < x0 + w; x++) {
      if (x < 0 || x >= dst.width) continue;
      const di = (y * dst.width + x) * 4;
      dst.data[di] = r; dst.data[di + 1] = g; dst.data[di + 2] = b; dst.data[di + 3] = 255;
    }
  }
}

function fillTiled(dst, tileImg, x0, y0, w, h, scale = 1) {
  const tw = tileImg.width * scale;
  const th = tileImg.height * scale;
  for (let y = 0; y < h; y++) {
    const ty = y0 + y;
    if (ty < 0 || ty >= dst.height) continue;
    const sy = Math.floor((y % th) / scale);
    for (let x = 0; x < w; x++) {
      const tx = x0 + x;
      if (tx < 0 || tx >= dst.width) continue;
      const sx = Math.floor((x % tw) / scale);
      const si = (sy * tileImg.width + sx) * 4;
      const di = (ty * dst.width + tx) * 4;
      dst.data[di] = tileImg.data[si];
      dst.data[di + 1] = tileImg.data[si + 1];
      dst.data[di + 2] = tileImg.data[si + 2];
      dst.data[di + 3] = 255;
    }
  }
}

function pngBufferDataUri(pngObj) {
  return 'data:image/png;base64,' + PNG.sync.write(pngObj, { colorType: 6, inputColorType: 6, bitDepth: 8 }).toString('base64');
}

function transformSpriteToDataUri(srcImg, mode) {
  const out = new PNG({ width: srcImg.width, height: srcImg.height });
  blitNearest(out, srcImg, 0, 0, 1, mode);
  return pngBufferDataUri(out);
}

function toDataUri(filePath) {
  return 'data:image/png;base64,' + fs.readFileSync(filePath).toString('base64');
}

function resolveClosestCandidateSprite(closestId) {
  if (!closestId || /^TBD/i.test(closestId)) return null;
  for (const rootRel of ['characters', 'ideas/unique-characters-or-npcs']) {
    const dir = path.join(ROOT, rootRel, closestId);
    if (!fs.existsSync(dir)) continue;
    const imgs = [
      ...pngFiles(path.join(dir, 'sprites')).filter(p => /idle_front_r_00|dir_front_r|static_128/i.test(p)),
      ...pngFiles(path.join(dir, 'sprites')),
      ...pngFiles(path.join(dir, 'concepts')),
    ];
    if (imgs[0]) return { label: `Mais parecido (${closestId})`, path: imgs[0], img: decode(imgs[0]).image, isComparison: true };
  }
  return null;
}

export function buildGoldenLineup({ characterId, input, outDir, kind = 'auto', compareCandidate = null }) {
  const lineupCfg = readJSON(path.join(ROOT, 'config/golden-lineup.json'));
  let candidatePath = null;
  let candidateLabel = '';
  let targetDir = null;
  let charSpec = null;
  let audit = null;

  if (characterId) {
    const { dir, spec } = loadCharacter(characterId);
    charSpec = spec;
    candidateLabel = `${spec.id} (${spec.race.name} / ${spec.job.name})`;
    targetDir = outDir ? path.resolve(outDir) : path.join(dir, 'reports/lineup');
    const candidates = [
      ...pngFiles(path.join(dir, 'sprites')).filter(p => /idle_front_r_00|dir_front_r|static_128/i.test(p)),
      ...pngFiles(path.join(dir, 'sprites')),
      ...pngFiles(path.join(dir, 'concepts')),
    ];
    candidatePath = candidates[0] ?? null;
    if (!candidatePath) throw Error(`Nenhum PNG encontrado em characters/${characterId} para gerar lineup.`);
    const spritesList = pngFiles(path.join(dir, 'sprites'));
    audit = spritesList.length > 1
      ? auditGuardrails({ characterId, kind, spec })
      : auditGuardrails({ input: candidatePath, kind, spec });
  } else if (input) {
    candidatePath = path.resolve(input);
    candidateLabel = path.basename(candidatePath);
    targetDir = outDir ? path.resolve(outDir) : path.join(ROOT, 'tmp/lineup', path.basename(candidatePath, path.extname(candidatePath)));
    audit = auditGuardrails({ input: candidatePath, kind });
  } else {
    throw Error('Informe --id ou --input para gerar a prancha GOLDEN_LINEUP.');
  }

  const candidateImg = decode(candidatePath).image;

  const activeAnchors = lineupCfg.triadSlots
    .filter(s => s.status === 'ACTIVE_ANCHOR' && s.spritePath && fs.existsSync(path.join(ROOT, s.spritePath)))
    .map(s => ({ label: s.label, path: path.join(ROOT, s.spritePath), img: decode(path.join(ROOT, s.spritePath)).image }));

  const closestId = compareCandidate ?? charSpec?.identityProof1x?.closestLibraryCandidate?.id ?? null;
  const closestEntry = closestId && closestId !== characterId ? resolveClosestCandidateSprite(closestId) : null;

  const weaponAnchors = lineupCfg.weaponAnchors
    .filter(w => w.status === 'ACTIVE_ANCHOR' && w.spritePath && fs.existsSync(path.join(ROOT, w.spritePath)))
    .map(w => ({ label: w.label, path: path.join(ROOT, w.spritePath), img: decode(path.join(ROOT, w.spritePath)).image }));

  const backdrops = lineupCfg.environmentBackdrops
    .filter(b => b.tilePath && fs.existsSync(path.join(ROOT, b.tilePath)))
    .map(b => ({ id: b.id, label: b.label, path: path.join(ROOT, b.tilePath), img: decode(path.join(ROOT, b.tilePath)).image }));

  const spritesInRow = [
    ...activeAnchors,
    ...(closestEntry ? [closestEntry] : []),
    { label: candidateLabel, path: candidatePath, img: candidateImg, isCandidate: true },
  ];

  // Build composite PNG lineup-sheet.png:
  // Row 0: Pure Black Silhouette (1x and 2x) on neutral light grey
  // Row 1: Grayscale Values (1x and 2x) on neutral mid slate
  // Rows 2..N: Full Color over every real Proving Grounds backdrop (1x and 2x)
  const cellW = Math.max(128, ...spritesInRow.map(s => s.img.width)) + 16;
  const cellH = Math.max(128, ...spritesInRow.map(s => s.img.height)) + 16;
  const rowW1x = cellW * spritesInRow.length;
  const rowH1x = cellH;
  const totalRows = 2 + Math.max(1, backdrops.length);
  const sheetW = rowW1x + rowW1x * 2 + 24;
  const sheetH = totalRows * (rowH1x * 2 + 8);
  const sheet = new PNG({ width: sheetW, height: sheetH });

  fillRect(sheet, 0, 0, sheetW, sheetH, 20, 20, 26);

  const drawRow = (rowIdx, mode, bgPainter) => {
    const yBase = rowIdx * (rowH1x * 2 + 8);
    bgPainter(0, yBase + Math.floor(rowH1x / 2), rowW1x, rowH1x, 1);
    bgPainter(rowW1x + 24, yBase, rowW1x * 2, rowH1x * 2, 2);
    spritesInRow.forEach((sp, idx) => {
      const ox1 = idx * cellW + Math.floor((cellW - sp.img.width) / 2);
      const oy1 = yBase + Math.floor(rowH1x / 2) + (cellH - sp.img.height - 8);
      blitNearest(sheet, sp.img, ox1, oy1, 1, mode);
      const ox2 = rowW1x + 24 + idx * cellW * 2 + Math.floor((cellW * 2 - sp.img.width * 2) / 2);
      const oy2 = yBase + (cellH * 2 - sp.img.height * 2 - 16);
      blitNearest(sheet, sp.img, ox2, oy2, 2, mode);
    });
  };

  // Row 0: Black Silhouette 1x & 2x
  drawRow(0, 'silhouette', (x, y, w, h) => fillRect(sheet, x, y, w, h, 184, 188, 194));
  // Row 1: Grayscale Value Readability 1x & 2x
  drawRow(1, 'grayscale', (x, y, w, h) => fillRect(sheet, x, y, w, h, 96, 98, 104));
  // Rows 2..N: Real Proving Grounds Backdrops 1x & 2x
  for (let r = 0; r < backdrops.length; r++) {
    const bd = backdrops[r];
    drawRow(2 + r, 'color', (x, y, w, h, sc) => fillTiled(sheet, bd.img, x, y, w, h, sc));
  }

  fs.mkdirSync(targetDir, { recursive: true });
  const sheetPngPath = path.join(targetDir, 'lineup-sheet.png');
  savePNG(sheetPngPath, sheet);

  const gateQuestions = [
    '1. Escala, proporção e pixel (sem mixels): tamanho percebido de pixel consistente com o GOLDEN_LINEUP e proporção da categoria (5,0–5,5 cabeças adulto)?',
    '2. Separação FG × BG e Prova de Identidade 1×: em silhueta preta, valores e cor sobre lama, grama, pátio e gelo reais, o indivíduo e o Job distinguem-se da âncora e do candidato mais parecido sem arma?',
    '3. Contorno, alfa e limpeza: contorno externo 1px escuro (#020203–#0C0F12), alfa binário 0/255, zero halo, zero pixel solto e zero chão/grama colados?',
    '4. Luz e acabamento de material: luz topo-esquerda (~45°) consistente e clusters/materiais parecem da mesma mão do GOLDEN_LINEUP (com overrides declarados na ficha)?',
    '5. Perspectiva, ancoragem e attack-only-v1: pés cravados em groundY sem pulo, zero flipX/máscara espelhada com nova luz, costas construídas e corpo sem arma fora de visibleInterval?',
    '6. Movimento em 1× (N/A se tile/prop estático): Idle segue idle-balanced-v1 (2200 ms, ~2 px), contato dos pés estável, sem cintilação e ações com layers-off limpo?',
  ];

  const renderStripHtml = (title, bgStyle, mode) => {
    const items = spritesInRow.map(sp => {
      const uri = mode === 'color' ? toDataUri(sp.path) : transformSpriteToDataUri(sp.img, mode);
      return `<div class="unit ${sp.isCandidate ? 'candidate' : ''}">
        <img class="sprite" src="${uri}" width="${sp.img.width}" height="${sp.img.height}" alt="${escapeHTML(sp.label)}">
        <span>${escapeHTML(sp.label)}</span>
      </div>`;
    }).join('');
    return `<section class="backdrop-card"><h3>${escapeHTML(title)}</h3><div class="stage" style="${bgStyle}">${items}</div></section>`;
  };

  const identityStripsHtml = [
    renderStripHtml('Prova de Identidade 1× — Silhueta Preta', 'background:#b8bcc2;', 'silhouette'),
    renderStripHtml('Prova de Identidade 1× — Valores (Escala de Cinza)', 'background:#606268;', 'grayscale'),
  ].join('\n');

  const backdropCards = backdrops.map(b =>
    renderStripHtml(b.label, `background-image:url('${toDataUri(b.path)}');`, 'color')
  ).join('\n');

  const weaponHtml = weaponAnchors.map(w => `
    <div class="unit"><img class="sprite" src="${toDataUri(w.path)}" width="${w.img.width}" height="${w.img.height}"><span>${escapeHTML(w.label)}</span></div>`).join('');

  const pendingSlotsHtml = lineupCfg.triadSlots
    .filter(s => s.status !== 'ACTIVE_ANCHOR')
    .map(s => `<li><strong>${escapeHTML(s.bodyCategory)}</strong> (${s.targetHeightPx[0]}–${s.targetHeightPx[1]} px · ${s.targetHeads[0]}–${s.targetHeads[1]} cabeças): <code>${escapeHTML(s.status)}</code> — ${escapeHTML(s.notes)}</li>`)
    .join('');

  const idProof = charSpec?.identityProof1x ?? null;
  const idProofHtml = idProof ? `
    <div class="panel">
      <h2>Prova de Identidade a 1× (Declaração da Ficha)</h2>
      <table class="id-table">
        <tr><th>Pertence ao estilo do jogo</th><td>${escapeHTML(Array.isArray(idProof.belongsToGameStyle) ? idProof.belongsToGameStyle.join(' · ') : String(idProof.belongsToGameStyle ?? ''))}</td></tr>
        <tr><th>Pertence ao indivíduo</th><td>${escapeHTML(String(idProof.belongsToIndividual ?? ''))}</td></tr>
        <tr><th>Pertence ao Job (sem arma)</th><td>${escapeHTML(String(idProof.belongsToJob ?? ''))}</td></tr>
        <tr><th>Pertence ao equipamento</th><td>${escapeHTML(String(idProof.belongsToEquipment ?? ''))}</td></tr>
        <tr><th>Mão dominante</th><td>${escapeHTML(String(idProof.dominantHand ?? 'TBD'))}</td></tr>
        <tr><th>Assimetrias localizadas (4 vistas)</th><td>${escapeHTML((idProof.localizedAsymmetries ?? []).join(' · ') || 'TBD')}</td></tr>
        <tr><th>Sinais que distinguem desarmado a 1×</th><td>${escapeHTML((idProof.unarmedDistinguishingSignals ?? []).join(' · ') || 'TBD')}</td></tr>
        <tr><th>Candidato mais parecido</th><td>${escapeHTML(idProof.closestLibraryCandidate ? `${idProof.closestLibraryCandidate.id} — ${idProof.closestLibraryCandidate.differentiationAt1x}` : 'TBD')}</td></tr>
        ${idProof.outfitPreservation ? `<tr><th>Sinais preservados (variante de roupa)</th><td>${escapeHTML((idProof.outfitPreservation.preserveSignals ?? []).join(' · '))}</td></tr>` : ''}
        <tr><th>Rampas de material / Overrides</th><td>${escapeHTML(JSON.stringify(idProof.materialRamps ?? {}))}</td></tr>
      </table>
    </div>` : '';

  const motionHtml = (audit.motionChecks?.length) ? `
    <div class="panel">
      <h2>Revisão em Movimento (Contato dos Pés & Cintilação entre Quadros)</h2>
      <ul>${audit.motionChecks.map(mc => `<li><strong>[${escapeHTML(mc.status)}] ${escapeHTML(mc.file)} · ${escapeHTML(mc.check)}</strong>: ${escapeHTML(mc.detail)}</li>`).join('')}</ul>
    </div>` : '';

  const ambiguousHtml = (audit.artisticReviewsRequired?.length) ? `
    <div class="panel">
      <h2>Diagnósticos Ambíguos (Exigem Revisão Artística Fundamentada — ${audit.artisticReviewsRequired.length})</h2>
      <ul>${audit.artisticReviewsRequired.slice(0, 30).map(a => `<li><strong>[REQUIRES_ARTISTIC_REVIEW] ${escapeHTML(a.file)} · ${escapeHTML(a.check)}</strong>: ${escapeHTML(a.detail)}</li>`).join('')}</ul>
    </div>` : '';

  const failuresHtml = audit.failures.length
    ? `<ul class="fail-list">${audit.failures.map(f => `<li><strong>[FAIL] ${escapeHTML(f.file)} · ${escapeHTML(f.check)}</strong>: ${escapeHTML(f.detail)}</li>`).join('')}</ul>`
    : `<p class="pass-badge">guardrails-check: 0 FAIL (${audit.summary.PASS} PASS, ${audit.summary.WARNING} WARNING, ${audit.summary.REQUIRES_ARTISTIC_REVIEW ?? 0} REQUIRES_ARTISTIC_REVIEW)</p>`;

  const html = `<!doctype html>
<html lang="pt-br">
<head>
<meta charset="utf-8">
<title>GOLDEN_LINEUP & Prova de Identidade 1× — ${escapeHTML(candidateLabel)}</title>
<style>
  body { font: 14px/1.45 system-ui, sans-serif; background: #14141a; color: #e8e8ee; margin: 24px; }
  h1, h2, h3 { margin: 0 0 8px; }
  .toolbar { display: flex; gap: 12px; align-items: center; margin: 16px 0; flex-wrap: wrap; }
  button { background: #292a2f; color: #fff; border: 1px solid #535558; padding: 6px 12px; border-radius: 4px; cursor: pointer; }
  button.active { background: #7a5c2a; border-color: #c7ab62; }
  .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(360px, 1fr)); gap: 16px; }
  .backdrop-card { background: #1e1f26; border: 1px solid #313337; border-radius: 6px; padding: 12px; }
  .stage { display: flex; align-items: flex-end; gap: 16px; padding: 20px; background-repeat: repeat; image-rendering: pixelated; overflow-x: auto; min-height: 160px; border-radius: 4px; }
  .unit { display: flex; flex-direction: column; align-items: center; gap: 6px; }
  .unit span { background: rgba(12,15,18,0.85); padding: 2px 6px; border-radius: 3px; font-size: 11px; white-space: nowrap; color: #e8e8ee; }
  .unit.candidate span { border: 1px solid #c7ab62; color: #f6e3a1; }
  img.sprite { image-rendering: pixelated; transform-origin: bottom center; }
  body.zoom-1 img.sprite { transform: scale(1); }
  body.zoom-2 img.sprite { transform: scale(2); margin: 64px 48px 0; }
  body.zoom-3 img.sprite { transform: scale(3); margin: 128px 96px 0; }
  .panel { background: #1e1f26; border: 1px solid #313337; border-radius: 6px; padding: 14px; margin-top: 16px; }
  .pass-badge { color: #7ee787; font-weight: 700; }
  .fail-list { color: #ff7b72; margin: 6px 0; padding-left: 20px; }
  .gate-row { display: flex; justify-content: space-between; gap: 12px; padding: 6px 0; border-bottom: 1px solid #292a2f; align-items: center; }
  .verdict { font-weight: 700; font-size: 16px; margin-top: 10px; }
  .verdict.ok { color: #7ee787; }
  .verdict.block { color: #ff7b72; }
  .id-table { width: 100%; border-collapse: collapse; font-size: 13px; }
  .id-table th { text-align: left; width: 260px; padding: 6px; border-bottom: 1px solid #292a2f; color: #c7ab62; vertical-align: top; }
  .id-table td { padding: 6px; border-bottom: 1px solid #292a2f; }
</style>
</head>
<body class="zoom-1">
  <h1>GOLDEN_LINEUP & Prova de Identidade 1× — ${escapeHTML(candidateLabel)}</h1>
  <p>Gerado em ${escapeHTML(now())} · Referência: <code>Docs/Art/VISUAL_GUARDRAILS.md</code> · Escala de jogo obrigatória: <strong>1×</strong>.</p>
  <div class="toolbar">
    <span>Zoom:</span>
    <button id="z1" class="active" onclick="setZoom(1)">1× (Jogo)</button>
    <button id="z2" onclick="setZoom(2)">2× (Inspeção)</button>
    <button id="z3" onclick="setZoom(3)">3× (Pixels)</button>
  </div>
  <div class="panel">
    <h2>1. Resultado Automático (<code>guardrails-check</code>)</h2>
    ${failuresHtml}
  </div>
  ${idProofHtml}
  <div class="grid" style="margin-top:16px;">${identityStripsHtml}</div>
  <div class="grid" style="margin-top:16px;">${backdropCards}</div>
  ${motionHtml}
  ${ambiguousHtml}
  ${weaponHtml ? `<div class="panel"><h2>Referência de Acabamento de Arma</h2><div class="stage" style="background:#292a2f;min-height:110px;">${weaponHtml}</div></div>` : ''}
  <div class="panel">
    <h2>2. Gate Binário 6/6 (Qualquer "Não" bloqueia saída da quarentena)</h2>
    ${gateQuestions.map((q, i) => `
      <div class="gate-row">
        <span>${escapeHTML(q)}</span>
        <select data-gate="${i}" onchange="updateVerdict()">
          <option value="PENDING">Pendente</option>
          <option value="YES">Sim</option>
          <option value="NO">Não</option>
          ${i === 5 ? '<option value="NA">N/A (estático)</option>' : ''}
        </select>
      </div>`).join('')}
    <div id="verdict" class="verdict block">VEREDITO: BLOQUEADO (preencha todas as 6 perguntas em 1×)</div>
  </div>
  ${pendingSlotsHtml ? `<div class="panel"><h2>Slots da Tríade de Calibração ainda pendentes (1 piloto autorizado; lote bloqueado)</h2><ul>${pendingSlotsHtml}</ul></div>` : ''}
<script>
function setZoom(z){document.body.className='zoom-'+z;[1,2,3].forEach(n=>document.getElementById('z'+n).classList.toggle('active',n===z));}
function updateVerdict(){
  const vals=[...document.querySelectorAll('select[data-gate]')].map(s=>s.value);
  const el=document.getElementById('verdict');
  if(vals.includes('NO')){el.className='verdict block';el.textContent='VEREDITO: REPROVADO / BLOQUEADO — classificar na Matriz de Triagem (§4) como ARTISTIC_REVISION_REQUIRED';return;}
  if(vals.includes('PENDING')){el.className='verdict block';el.textContent='VEREDITO: BLOQUEADO (restam perguntas pendentes)';return;}
  el.className='verdict ok';el.textContent='VEREDITO: PASSA NO GATE BINÁRIO — elegível para Gate 3 (CREATOR_APPROVED)';
}
</script>
</body>
</html>`;

  const htmlPath = path.join(targetDir, 'lineup-review.html');
  write(htmlPath, html);
  const reportPath = path.join(targetDir, 'guardrails-report.json');
  write(reportPath, JSON.stringify(audit, null, 2) + '\n');

  return {
    candidate: candidatePath,
    html: htmlPath,
    sheetPng: sheetPngPath,
    reportJson: reportPath,
    guardrailsSummary: audit.summary,
  };
}
