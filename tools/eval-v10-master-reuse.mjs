import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ROOT, json, readJSON, now } from '../src/core.mjs';
import { checkAseprite, executeAseprite, verifyMasterRoundTrip, ARMED_REQUIRED_LAYERS } from '../src/aseprite.mjs';

const v10Manifest = readJSON(path.join(ROOT, 'dist/orc-v1/final-candidate-v10/Assets/Resources/Characters/OrcWarrior/factory-manifest.json'));
const v11Manifest = readJSON(path.join(ROOT, 'dist/orc-v1/guardrails-v11/Assets/Resources/Characters/OrcWarrior/factory-manifest.json'));
const unityOrcDir = path.resolve(ROOT, '../TacticsRPG/Assets/Resources/Characters/OrcWarrior');

function framePathsFromDist(distBase, manifest, clipKey) {
  return manifest.clips[clipKey].frames.map(f => path.join(distBase, f.file));
}

function framePathsFromUnity(manifest, clipKey) {
  return manifest.clips[clipKey].frames.map(f => path.resolve(ROOT, '../TacticsRPG', f.file));
}

// 1) Inspect real V10 multi-layer armed masters vs V10 PNGs (verify real 4 layers, order, durations, visibleInterval, layers-off, RGBA equality)
//    AND compare the exact same V10 multi-layer master against installed V11 PNGs (quantifying exact pixel divergence!).
const evaluations = [];
const cases = [
  {
    id: 'front_r/AttackSwordA',
    v10Master: 'characters/orc-v1/source/aseprite/final-candidate-v10/architecture-c/front_r/sword-a.aseprite',
    v11Master: 'characters/orc-v1/source/aseprite/guardrails-v11/AttackSwordA/orc_sword_a_front_r.aseprite',
    visibleInterval: [2, 11],
  },
  {
    id: 'front_l/AttackSwordA',
    v10Master: 'characters/orc-v1/source/aseprite/final-candidate-v10/architecture-c/front_l/sword-a.aseprite',
    v11Master: 'characters/orc-v1/source/aseprite/guardrails-v11/AttackSwordA/orc_sword_a_front_l.aseprite',
    visibleInterval: [2, 11],
  },
  {
    id: 'back_l/AttackAxe',
    v10Master: 'characters/orc-v1/source/aseprite/final-candidate-v10/composite/back_l/axe.aseprite',
    v11Master: 'characters/orc-v1/source/aseprite/guardrails-v11/AttackAxe/orc_axe_back_l.aseprite',
    visibleInterval: [2, 8],
  },
];

for (const c of cases) {
  const clip = v11Manifest.clips[c.id];
  const v10Pngs = framePathsFromDist(path.join(ROOT, 'dist/orc-v1/final-candidate-v10'), v10Manifest, c.id);
  const v11UnityPngs = framePathsFromUnity(v11Manifest, c.id);

  const v10VsV10 = verifyMasterRoundTrip({
    sourcePath: path.join(ROOT, c.v10Master),
    expectedLayers: ARMED_REQUIRED_LAYERS,
    expectedDurationsMs: clip.durationsMs,
    expectedCanvas: clip.canvas,
    expectedGroundY: clip.groundY,
    visibleInterval: c.visibleInterval,
    verifyLayersOff: true,
    comparePngPaths: v10Pngs,
  });

  const v10VsV11 = verifyMasterRoundTrip({
    sourcePath: path.join(ROOT, c.v10Master),
    expectedLayers: ARMED_REQUIRED_LAYERS,
    expectedDurationsMs: clip.durationsMs,
    expectedCanvas: clip.canvas,
    expectedGroundY: clip.groundY,
    visibleInterval: c.visibleInterval,
    verifyLayersOff: false,
    comparePngPaths: v11UnityPngs,
  });

  const v11MasterAudit = verifyMasterRoundTrip({
    sourcePath: path.join(ROOT, c.v11Master),
    expectedLayers: ARMED_REQUIRED_LAYERS,
    expectedDurationsMs: clip.durationsMs,
    expectedCanvas: clip.canvas,
    expectedGroundY: clip.groundY,
    visibleInterval: null,
    verifyLayersOff: false,
    comparePngPaths: v11UnityPngs,
  });

  evaluations.push({
    clip: c.id,
    v10Master: c.v10Master,
    v10StructureVsV10Export: {
      status: v10VsV10.status,
      layers: v10VsV10.layers,
      celCount: v10VsV10.celCount,
      durationsMs: v10VsV10.durationsMs,
      layersOffFramesVerified: v10VsV10.layersOff?.frames?.length ?? 0,
      rgbaDivergentFrames: v10VsV10.rgbaMismatchDetails.length,
      checks: v10VsV10.checks,
    },
    v10MasterVsInstalledV11: {
      rgbaDivergentFrames: v10VsV11.rgbaMismatchDetails.length,
      totalFrames: clip.durationsMs.length,
      totalDivergentPixels: v10VsV11.rgbaMismatchDetails.reduce((s, d) => s + d.diffPx, 0),
      maxRgbDelta: Math.max(0, ...v10VsV11.rgbaMismatchDetails.map(d => d.maxDelta)),
      sampleDivergences: v10VsV11.rgbaMismatchDetails.slice(0, 5),
    },
    v11FlattenedMasterAudit: {
      status: v11MasterAudit.status,
      layers: v11MasterAudit.layers,
      durationsMs: v11MasterAudit.durationsMs,
      rgbaMatchesInstalledV11: v11MasterAudit.rgbaMismatchDetails.length === 0,
      failedChecks: v11MasterAudit.checks.filter(x => x.status === 'FAIL'),
    },
  });
}

// 2) Also inspect Idle front_r V11 flattened master vs manifest durations
const idleClip = v11Manifest.clips['front_r/Idle'];
const idleUnityPngs = framePathsFromUnity(v11Manifest, 'front_r/Idle');
const v11IdleAudit = verifyMasterRoundTrip({
  sourcePath: path.join(ROOT, 'characters/orc-v1/source/aseprite/guardrails-v11/Idle/orc_idle_front_r.aseprite'),
  expectedDurationsMs: idleClip.durationsMs,
  expectedCanvas: idleClip.canvas,
  expectedGroundY: idleClip.groundY,
  comparePngPaths: idleUnityPngs,
});

// 3) Evaluate reconstructing a 4-layer V11 candidate on a TEMP COPY of V10's front_r/sword-a.aseprite
//    (applying unify-orc-warrior-v11.lua's calibrateFrame per-layer while keeping real 4 layers + real durations)
//    to prove whether restoring structure changes pixels relative to the frozen installed V11 PNGs.
let perLayerV10ReconstructionTrial = null;
const tool = checkAseprite();
if (tool.status === 'AVAILABLE') {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tactics-v10-perlayer-'));
  try {
    const v10Src = path.join(ROOT, 'characters/orc-v1/source/aseprite/final-candidate-v10/architecture-c/front_r/sword-a.aseprite');
    const copyAse = path.join(tempDir, 'sword-a-reconstructed.aseprite');
    fs.copyFileSync(v10Src, copyAse);

    const v11Lua = fs.readFileSync(path.join(ROOT, 'tools/aseprite/unify-orc-warrior-v11.lua'), 'utf8');
    const funcEnd = v11Lua.indexOf('-- Helper: build multi-frame Aseprite master');
    const helperCode = v11Lua.slice(0, funcEnd);
    const runnerLua = `${helperCode}
local spr = app.open(app.params.target)
assert(spr, "Failed open temp copy")
for _, layer in ipairs(spr.layers) do
  for _, cel in ipairs(layer.cels) do
    local full = Image(spr.width, spr.height, ColorMode.RGB)
    full:drawImage(cel.image, cel.position)
    calibrateFrame(full, { allowCoolSteel = false, dir = "front_r", isWeapon = false, isFacetedSwordB = false, clipName = "AttackSwordA", targetGroundY = 190 })
    cel.image = full
    cel.position = Point(0, 0)
  end
end
spr:saveAs(app.params.target)
spr:close()
`;
    const luaFile = path.join(tempDir, 'perlayer.lua');
    fs.writeFileSync(luaFile, runnerLua, 'utf8');
    executeAseprite(tool.executable, ['--script-param', `target=${copyAse}`, '--script', luaFile]);

    const clip = v11Manifest.clips['front_r/AttackSwordA'];
    const v11UnityPngs = framePathsFromUnity(v11Manifest, 'front_r/AttackSwordA');
    const res = verifyMasterRoundTrip({
      sourcePath: copyAse,
      expectedLayers: ARMED_REQUIRED_LAYERS,
      expectedDurationsMs: clip.durationsMs,
      expectedCanvas: clip.canvas,
      expectedGroundY: clip.groundY,
      visibleInterval: [2, 11],
      verifyLayersOff: true,
      comparePngPaths: v11UnityPngs,
    });
    perLayerV10ReconstructionTrial = {
      clip: 'front_r/AttackSwordA',
      method: 'Applied unify-orc-warrior-v11.lua calibrateFrame per-layer on temp copy of V10 4-layer master (preserving weaponBack/body/weaponFront/handFront and real V10 durationsMs).',
      structureStatus: res.checks.filter(c => c.check !== 'rgba-equality').every(c => c.status === 'PASS') ? 'PASS' : 'FAIL',
      layersPreserved: res.layers,
      durationsPreserved: res.durationsMs,
      visibleIntervalPassed: res.checks.find(c => c.check === 'visible-interval')?.status === 'PASS',
      layersOffPassed: res.checks.find(c => c.check === 'layers-off-body')?.status === 'PASS',
      divergentFramesVsInstalledV11: res.rgbaMismatchDetails.length,
      totalFrames: clip.durationsMs.length,
      totalDivergentPixelsVsInstalledV11: res.rgbaMismatchDetails.reduce((s, d) => s + d.diffPx, 0),
      maxRgbDeltaVsInstalledV11: Math.max(0, ...res.rgbaMismatchDetails.map(d => d.maxDelta)),
      sampleDivergences: res.rgbaMismatchDetails.slice(0, 5),
      conclusion: res.rgbaMismatchDetails.length > 0
        ? 'Restaurar as 4 camadas na copia da V10 preserva estrutura, visibleInterval, layers-off e duracoes reais, porem altera pixels na fronteira interna das camadas (weaponFront/handFront sobre body) frente a V11 instalada. A ancora instalada V11 permanece preservada sem modificacao.'
        : 'Reproducao RGBA exata da V11 instalada.',
    };
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

const report = {
  schemaVersion: 1,
  createdAt: now(),
  purpose: 'Avaliacao factual em copia temporaria do reaproveitamento dos mestres multicamada V10 frente a ancora instalada congelada orc-v1.guardrails-v11.',
  installedAnchorPreservedUntouched: true,
  installedAnchorPath: unityOrcDir,
  findings: [
    'Os mestres V10 (architecture-c e composite) preservam as 4 camadas reais ordenadas (weaponBack -> body -> weaponFront -> handFront), cels reais, visibleInterval limpo (0 px de arma fora do intervalo), corpo layers-off integro e duracoes reais do manifesto, reproduzindo os PNGs da V10 com 0 divergencia RGBA.',
    'Restaurar os mestres V10 diretamente altera milhares de pixels em relacao a V11 instalada (porque a V11 aplicou quantizacao de paleta mestre unificada, fechamento de contorno #0C0F12 no composto final e relighting topo-esquerda em front_l/back_r). Mesmo aplicando calibracao por camada sobre a V10, o fechamento de borda composta e a juncao weaponFront/handFront/body divergem dos PNGs congelados da V11.',
    'Os mestres V11 atuais tem camada unica (OrcWarrior) e duracao uniforme 100 ms no arquivo .aseprite, divergindo das duracoes do manifesto (ex.: Idle 500 ms no editor vs 2200 ms no manifesto), embora reproduzam 100% dos pixels RGBA instalados.',
    'Decisao operacional: preservar 100% congelados os PNGs/GUIDs/manifesto da V11 instalada no jogo (unica ancora aprovada) e impor na Factory que todo personagem/revisao futuro parta obrigatoriamente de mestre .aseprite multicamada com duracoes reais verificadas por round-trip.',
  ],
  armedEvaluations: evaluations,
  perLayerV10ReconstructionTrial,
  v11IdleMasterAudit: {
    status: v11IdleAudit.status,
    layers: v11IdleAudit.layers,
    durationsMs: v11IdleAudit.durationsMs,
    expectedManifestDurationsMs: idleClip.durationsMs,
    rgbaMatchesInstalledV11: v11IdleAudit.rgbaMismatchDetails.length === 0,
    failedChecks: v11IdleAudit.checks.filter(x => x.status === 'FAIL'),
  },
};

json(path.join(ROOT, 'reports/v10-master-reuse-evaluation.json'), report);
console.log(JSON.stringify({
  reportPath: 'reports/v10-master-reuse-evaluation.json',
  armedSummary: evaluations.map(e => ({
    clip: e.clip,
    v10Status: e.v10StructureVsV10Export.status,
    v10Layers: e.v10StructureVsV10Export.layers,
    v10VsV11DivergentFrames: `${e.v10MasterVsInstalledV11.rgbaDivergentFrames}/${e.v10MasterVsInstalledV11.totalFrames}`,
    v10VsV11DivergentPixels: e.v10MasterVsInstalledV11.totalDivergentPixels,
    v11MasterFailedChecks: e.v11FlattenedMasterAudit.failedChecks.map(f => f.check),
  })),
  perLayerV10ReconstructionTrial,
  v11IdleFailedChecks: report.v11IdleMasterAudit.failedChecks.map(f => f.check),
}, null, 2));
