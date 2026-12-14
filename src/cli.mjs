#!/usr/bin/env node
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { fileURLToPath } from 'node:url';
import {
  ROOT, DIRECTIONS, now, readJSON, json, write, hash, inside, slash, charDir, loadCharacter,
  id, assertSlot, expectedSlots, slotSpecFor, digest, approval, pngFiles,
  isActiveProductionProfile, assertNotLevel3Reference, canonicalPackageTreeSha256,
  localContractHashes, clipFilePrefix,
} from './core.mjs';
import { syncReferences, verifyReferences } from './references.mjs';
import {
  createCharacter, prepare, preview,
  assertIdentityProofReadyForProduction, assertCalibrationCategoryAllowed, assertNoOpenArtisticRevision,
} from './workflow.mjs';
import { decode, validate, composite, savePNG } from './images.mjs';
import { saveRecipe, reviewRecipe } from './recipes.mjs';
import {
  checkAseprite, configureAseprite, createEditorTemplate, forkEditorSources,
  exportAseprite, applyCharacterBuild, verifyMasterRoundTrip, ARMED_REQUIRED_LAYERS,
} from './aseprite.mjs';
import { auditGuardrails } from './guardrails.mjs';
import { buildGoldenLineup } from './lineup.mjs';
import { beforeOperation, context, memoryCommand, memoryCommands } from './memory.mjs';
import { styleAudit } from './style-audit.mjs';
import { resolveStyle, exportStyle } from './style-profiles.mjs';
import { library, pairCommand } from './training-pairs.mjs';
import {
  discoverPixelHere,
  buildFactoryCharacterSpec,
  verifyProductionBundle,
  runLiveMcpV2Qualification,
  withPixelHereMcp,
} from './pixel-here-v2.mjs';

const help = `Character Factory 0.2 — sprites 2D / Node >=20
  style-profile | style-export [--character ID --version V | --race Orc --job Archer]
  style-audit
  pxh-discover | pxh-motions [--tag TAG] [--action ACAO]
  pxh-spec [--character ID --version V | --race Orc --job Archer] [--mannequin-base male|female|quadruped] [--loadout knight|warrior|archer|mage] [--equipment sword,shield]
  pxh-verify-bundle --dir CAMINHO_BUNDLE
  pxh-qualify --output PASTA [--race Orc --job Archer --clip attack_bow_shot --speed 1.0]
  pairs-history | pairs-capture --id ID | pairs-report | pairs-export --name NOME
  context --character ID [--version V] | --race Orc | --job Archer
  production-status [--character ID] [--version V]
  production-resume --character ID [--version V]
  lessons-search [--query TEXTO] [--race R] [--job J] [--confidence TIPO]
  memory-add --character ID --kind TIPO --confidence NIVEL --text TEXTO --source ARQUIVO
  conflict-check --operation OP --character ID [--deviation REGRA --change TEXTO]
  exception-record (mesmo escopo) --confirm TOKEN --decision confirmed|rejected --reviewer NOME --evidence TEXTO
  doctor
  editor-config --input "CAMINHO/Aseprite.exe"
  editor-check
  editor-template --manifest config/aseprite-template.example.json
  editor-fork --manifest CAMINHO/editor.json --name revisao-v2 [--job JOB] [--id PERSONAGEM]
  editor-export --manifest CAMINHO/editor.json
  editor-apply --id orc-novo --build dist/editor/ID/BUILD [--force]
  master-check --input CAMINHO.aseprite [--expected-layers weaponBack,body,weaponFront,handFront] [--durations 400,450,500,450,400] [--ground-y 126] [--visible-interval 2,11] [--layers-off]
  sync --source ../TacticsRPG [--accept-update]
  catalog --kind races|jobs
  new --id heroi-novo --race Humano --job Warrior [--profile active|legacy] [--weapons sword,axe] [--calibration-pilot] [--runtime-id HeroiNovo]
  outfit --from heroi-novo --id heroi-novo-archer --job Archer [--profile active|legacy] [--weapons sword]
  refresh-base --id heroi-novo-archer
  recipe-save --kind races|jobs --from heroi-novo-archer [--force]
  recipe-review --kind jobs --name archer --decision approved|changes_requested --reviewer NOME --evidence TEXTO
  prepare --id heroi-novo [--purpose concept|outfit|base|directions|representative|animation] [--state Idle]
  import --id heroi-novo --input imagem.png --kind concept --name candidato-a [--route pixellab+aseprite|aseprite-only] [--provider ferramenta] [--model versao] [--seed SEED] [--job-id ID] [--prompt-sent TEXTO] [--raw-sha256 HEX] [--master CAMINHO.aseprite] [--corrections TEXTO] [--ref CAMINHO]
  import --id heroi-novo --input sprite.png --kind sprite --slot Idle/heroi_novo_idle_front_r_00.png --master source/aseprite/idle.aseprite [--route aseprite-only]
  compose --id fixture-legada --manifest characters/fixture-legada/source/layers.json [--force]  (SOMENTE fixture legada; proibido em producao ativa)
  preview --id orc-v1
  validate --id orc-v1 [--stage base|directions|representative|full] [--state Idle]
  guardrails-check (--id ID | --dir CAMINHO | --input PNG) [--kind auto|character|characterArmed|weapon|prop|tile|icon|vfx|portrait] [--mode strict|audit] [--output RELATORIO.json] [--skip-ground] [--require-four-views]
  lineup (--id ID | --input PNG) [--kind auto|...] [--output PASTA] [--compare-candidate ID]
  review --id heroi-novo --gate concept|base|representative|consistency|in-game --decision approved|changes_requested --reviewer NOME --evidence TEXTO [--gate-6of6 YES,YES,YES,YES,YES,YES]
  export --id heroi-novo
  stage-quarantine --build dist/ID/BUILD --target CAMINHO/Assets/Art/Quarantine/RuntimeId
  demo
prepare cria contexto para autoria no Aseprite (.aseprite editavel obrigatorio nas rotas PixelLab+Aseprite e Aseprite sozinho).
Exit 0: comando concluido; 1: falha tecnica/validacao; 2: uso invalido ou gate pendente.
`;

function lineage(spec) {
  if (!spec.derivedFrom) return;
  const parent = loadCharacter(spec.derivedFrom.character);
  if (parent.spec.identityId !== spec.identityId || parent.spec.race.id !== spec.race.id) throw Error('Identidade racial/individual divergente da base.');
  const ref = spec.references.find(x => x.character === parent.spec.id);
  if (!approval(parent.spec, parent.dir, 'concept')) throw Error('Conceito do individuo base ainda sem aprovacao valida.');
  if (ref?.sourceDigest !== digest(parent.spec, parent.dir, 'concept')) throw Error('Base alterada. Execute refresh-base e revise novamente esta roupa.');
}

function requireConcept(spec, dir) {
  if (spec.status === 'reference_only') throw Error('Piloto de referencia nao e producao aprovada. Crie outro ID para trabalho novo.');
  if (!approval(spec, dir, 'concept')) throw Error('Gate 1: conceito sem aprovacao explicita valida.');
  lineage(spec);
}

function appendAsset(dir, record) {
  const p = path.join(dir, 'assets.json'), assets = readJSON(p);
  assets.push({ at: now(), ...record }); json(p, assets);
}

function required(o, ...keys) { for (const key of keys) if (!o[key]) throw Error(`Parametro obrigatorio: --${key}`); }

function buildActiveFactoryManifest(spec, dir, buildId, runtimeId, packageId) {
  const p = spec.profile;
  const clipsOut = {};
  for (const [clipName, c] of Object.entries(p.clips)) {
    const prefix = c.filePrefix ?? clipFilePrefix(spec.id, clipName);
    for (const d of DIRECTIONS) {
      const durs = c.durationsByDirection[d];
      const frames = durs.map((durationMs, index) => ({
        index,
        durationMs,
        file: `Assets/Resources/Characters/${runtimeId}/${clipName}/${prefix}_${d}_${String(index).padStart(2, '0')}.png`,
      }));
      clipsOut[`${d}/${clipName}`] = {
        direction: d,
        state: c.state ?? clipName,
        weaponFamily: c.weaponFamily ?? null,
        ...(c.weaponId ? { weaponId: c.weaponId } : {}),
        canvas: c.canvas,
        ...(c.bodyOffset ? { bodyOffset: c.bodyOffset } : {}),
        groundY: c.groundY,
        unityPivotNormalized: c.unityPivotNormalized,
        loop: Boolean(c.loop),
        ...(c.visibleInterval ? { visibleInterval: c.visibleInterval } : {}),
        durationsMs: durs,
        totalDurationMs: durs.reduce((a, b) => a + b, 0),
        frames,
      };
    }
  }
  return {
    schemaVersion: 1,
    packageId,
    build: buildId,
    characterId: spec.id,
    runtimeVisualId: runtimeId,
    identity: `${spec.race.name} / ${spec.job.name}`,
    technicalStatus: 'TECHNICALLY_COMPLETE',
    artisticStatus: 'VISUAL_REVIEW_REQUIRED',
    creatorApproval: 'PENDING_CREATOR',
    unityAuthorized: false,
    visibilityPolicy: p.visibilityPolicy ?? 'attack-only-v1',
    idleStandard: p.idleStandard ?? 'idle-balanced-v1',
    ppu: p.ppu,
    recommendedScale: p.recommendedScale ?? 1.15,
    sourceDigest: digest(spec, dir, 'consistency'),
    clips: clipsOut,
    weaponIcons: (p.weaponIcons ?? []).map(wid => ({
      weaponId: wid,
      canvas: [96, 96],
      unityPivotNormalized: [0.5, 0.5],
      file: `Assets/Resources/Characters/${runtimeId}/Weapons/${wid}.png`,
    })),
  };
}

function stageExportToQuarantine(buildDirInput, targetQuarantineDir) {
  const buildDir = path.resolve(ROOT, buildDirInput);
  const contractPath = path.join(buildDir, 'unity-handoff-contract.json');
  const hashesPath = path.join(buildDir, 'hashes.json');
  if (!fs.existsSync(contractPath) || !fs.existsSync(hashesPath)) {
    throw Error('Build sem unity-handoff-contract.json ou hashes.json.');
  }
  const contract = readJSON(contractPath);
  const hashesDoc = readJSON(hashesPath);
  const runtimeId = contract.runtimeVisualId ?? contract.runtimeCandidateId ?? contract.characterId;
  const srcCharDir = path.join(buildDir, 'Assets/Resources/Characters', runtimeId);
  if (!fs.existsSync(srcCharDir)) throw Error(`Pasta de personagem ausente no build: ${srcCharDir}`);

  // Verify every declared file hash before copying
  const entries = Object.entries(hashesDoc.hashes ?? {});
  if (!entries.length) throw Error('hashes.json vazio.');
  for (const [relPath, expectedSha] of entries) {
    const abs = path.join(buildDir, relPath.replace(/\\/g, '/'));
    if (!fs.existsSync(abs)) throw Error(`Arquivo faltando no build: ${relPath}`);
    const actualSha = hash(fs.readFileSync(abs));
    if (actualSha !== expectedSha) throw Error(`Pacote adulterado em ${relPath}: esperado ${expectedSha}, atual ${actualSha}`);
  }

  const dest = path.resolve(targetQuarantineDir);
  fs.mkdirSync(dest, { recursive: true });
  let copied = 0;
  const packageHashes = {};
  for (const [relPath, expectedSha] of entries) {
    const norm = relPath.replace(/\\/g, '/');
    const marker = `Assets/Resources/Characters/${runtimeId}/`;
    if (!norm.startsWith(marker)) continue;
    const sub = norm.slice(marker.length);
    if (sub.endsWith('.meta')) throw Error('Proibido incluir .meta clonado no pacote de staging.');
    write(path.join(dest, sub), fs.readFileSync(path.join(buildDir, norm)));
    packageHashes[sub] = expectedSha;
    copied++;
  }
  json(path.join(dest, 'hashes.json'), packageHashes);
  write(path.join(dest, 'unity-handoff-contract.json'), fs.readFileSync(contractPath));

  const tree = canonicalPackageTreeSha256(dest);
  if (contract.packageTreeSha256 && tree.packageTreeSha256 !== contract.packageTreeSha256) {
    throw Error(`packageTreeSha256 divergente apos copia para quarentena: ${tree.packageTreeSha256} != ${contract.packageTreeSha256}`);
  }
  return {
    status: 'STAGED_IN_QUARANTINE',
    target: dest,
    runtimeVisualId: runtimeId,
    filesCopied: copied,
    packageTreeSha256: tree.packageTreeSha256,
    next: 'Inspecionar em isolamento no Unity (Tactics/Inspecionar Quarentena), preencher Gate 6/6 e aguardar Gate 3 do criador antes de promover para Assets/Resources/.',
  };
}

export function run(argv = process.argv.slice(2)) {
  const [command = 'help', ...rest] = argv;
  const names = [
    'character', 'version', 'query', 'confidence', 'text', 'next', 'engine-version', 'capabilities',
    'operation', 'deviation', 'change', 'confirm',
    'id', 'race', 'job', 'from', 'source', 'kind', 'purpose', 'state', 'input', 'name',
    'provider', 'model', 'slot', 'stage', 'manifest', 'gate', 'decision', 'reviewer', 'evidence',
    'build', 'dir', 'mode', 'output', 'profile', 'weapons', 'runtime-id', 'route', 'master',
    'seed', 'job-id', 'prompt-sent', 'raw-sha256', 'corrections', 'ref', 'compare-candidate',
    'gate-6of6', 'expected-layers', 'durations', 'ground-y', 'visible-interval', 'target',
    'mannequin-base', 'loadout', 'equipment', 'clip', 'speed', 'tag', 'action',
  ];
  const { values: o } = parseArgs({
    args: rest,
    options: {
      ...Object.fromEntries(names.map(n => [n, { type: 'string' }])),
      force: { type: 'boolean' },
      'accept-update': { type: 'boolean' },
      'skip-ground': { type: 'boolean' },
      'require-four-views': { type: 'boolean' },
      'calibration-pilot': { type: 'boolean' },
      'layers-off': { type: 'boolean' },
      help: { type: 'boolean' },
    },
    strict: true,
  });

  if (command === 'help' || o.help) return console.log(help);
  if (memoryCommands.includes(command)) {
    console.log(JSON.stringify(memoryCommand(command,o),null,2));
    return;
  }
  if (command === 'editor-config') { required(o, 'input'); console.log(JSON.stringify(configureAseprite(o.input), null, 2)); return; }
  if (command === 'editor-check') { const result = checkAseprite(); console.log(JSON.stringify(result, null, 2)); return result.status === 'AVAILABLE' ? 0 : 1; }
  if (command === 'sync') { required(o, 'source'); return console.log(JSON.stringify(syncReferences(o.source, o['accept-update']), null, 2)); }

  const errors = verifyReferences();
  if (command === 'pxh-spec') {
    const eq = o.equipment ? o.equipment.split(',').map(s => s.trim()).filter(Boolean) : null;
    const built = buildFactoryCharacterSpec({
      character: o.character ?? o.id ?? null,
      version: o.version ?? null,
      race: o.race ?? null,
      job: o.job ?? null,
      mannequinBase: o['mannequin-base'] ?? 'male',
      equipmentLoadout: o.loadout ?? null,
      equipment: eq,
    });
    console.log(JSON.stringify(built, null, 2));
    return 0;
  }
  if (command === 'pxh-verify-bundle') {
    required(o, 'dir');
    const report = verifyProductionBundle(o.dir, { requireDurations: true });
    console.log(JSON.stringify(report, null, 2));
    return report.valid ? 0 : 1;
  }
  if (command === 'pxh-discover' || command === 'pxh-motions' || command === 'pxh-qualify') {
    return (async () => {
      if (command === 'pxh-discover') {
        const res = await discoverPixelHere();
        console.log(JSON.stringify(res, null, 2));
        return res.connected ? 0 : 1;
      }
      if (command === 'pxh-motions') {
        const res = await withPixelHereMcp(client => client.callTool('list_motion_clips', {
          ...(o.action ? { action: o.action } : {}),
          ...(o.tag ? { tag: o.tag } : {}),
        }));
        console.log(JSON.stringify(res, null, 2));
        return 0;
      }
      const outDir = o.output ?? path.join(ROOT, 'tmp', 'pxh-v2-qualification');
      const res = await runLiveMcpV2Qualification(outDir, {
        race: o.race ?? 'Orc',
        job: o.job ?? 'Archer',
        mannequinBase: o['mannequin-base'] ?? 'male',
        clipId: o.clip ?? 'attack_bow_shot',
        speedScale: o.speed ? Number(o.speed) : 1.0,
        equipmentLoadout: o.loadout ?? null,
      });
      console.log(JSON.stringify(res, null, 2));
      return res.status === 'QUALIFIED_TECHNICAL' ? 0 : 1;
    })();
  }
  if (command === 'doctor') {
    console.log(JSON.stringify({
      node: process.version, root: ROOT, referenceErrors: errors, cloudCalls: 'none',
      generation: 'Aseprite e o mestre (rotas PixelLab+Aseprite e Aseprite sozinho). PixelLab pela extensao oficial/MCP e opcional e executa geracao em nuvem; este comando nao gera nem chama o servico.',
      editor: checkAseprite(),
      editorPolicy: 'Aseprite (.aseprite editavel com camadas e duracoes reais) e a fonte obrigatoria de producao.',
    }, null, 2));
    return errors.length ? 1 : 0;
  }
  if (errors.length) throw Error('Referencias ausentes/alteradas. Execute doctor e sync antes de prosseguir.');
  if (command.startsWith('pairs-')) {
    console.log(JSON.stringify(pairCommand(command,o),null,2));
    return;
  }
  if (command === 'style-audit') {
+    console.log(JSON.stringify(styleAudit(),null,2));
    return;
  }
  if (command === 'style-profile' || command === 'style-export') {
    if ((o.character || o.id) && (o.race || o.job)) throw Error('Escolha personagem ou raça/Job para evitar identidades conflitantes.');
    const profile = resolveStyle(context(o));
    console.log(JSON.stringify(command === 'style-export' ? exportStyle(profile) : profile,null,2));
    return;
  }
  beforeOperation(command,o);

  if (command === 'editor-template') { required(o, 'manifest'); console.log(JSON.stringify(createEditorTemplate(o.manifest), null, 2)); return; }
  if (command === 'editor-fork') { required(o, 'manifest', 'name'); console.log(JSON.stringify(forkEditorSources(o.manifest, o.name, { jobId: o.job, characterId: o.id }), null, 2)); return; }
  if (command === 'editor-export') {
    required(o, 'manifest');
    const result = exportAseprite(o.manifest, { onProgress: p => { if (p.completed % 10 === 0 || p.completed === p.total) console.error(`Aseprite ${p.completed}/${p.total}: ${p.id}`); } });
    console.log(JSON.stringify({ status: result.status, path: result.path, preview: result.path + '/preview.html', reused: result.reused, summary: result.summary }, null, 2));
    return;
  }
  if (command === 'editor-apply') {
    required(o, 'id', 'build');
    const result=applyCharacterBuild(o.id, o.build, o.force);
    library().capture(o.id);
    console.log(JSON.stringify(result,null,2));
    return;
  }
  if (command === 'master-check') {
    required(o, 'input');
    const expectedLayers = o['expected-layers'] ? o['expected-layers'].split(',').map(s => s.trim()).filter(Boolean) : null;
    const expectedDurationsMs = o.durations ? o.durations.split(',').map(v => Number(v.trim())) : null;
    const expectedGroundY = o['ground-y'] ? Number(o['ground-y']) : null;
    const visibleInterval = o['visible-interval'] ? o['visible-interval'].split(',').map(v => Number(v.trim())) : null;
    const res = verifyMasterRoundTrip({
      sourcePath: o.input, expectedLayers, expectedDurationsMs, expectedGroundY, visibleInterval, verifyLayersOff: Boolean(o['layers-off']),
    });
    console.log(JSON.stringify(res, null, 2));
    return res.status === 'PASS' ? 0 : 1;
  }
  if (command === 'stage-quarantine') {
    required(o, 'build', 'target');
    console.log(JSON.stringify(stageExportToQuarantine(o.build, o.target), null, 2));
    return 0;
  }
  if (command === 'catalog') { if (!['races', 'jobs'].includes(o.kind)) throw Error('--kind races|jobs'); console.log(JSON.stringify(readJSON(path.join(ROOT, 'catalogs', o.kind + '.json')), null, 2)); return; }
  if (command === 'new') {
    required(o, 'id', 'race', 'job');
    const weaponVariants = o.weapons ? o.weapons.split(',').map(s => s.trim()).filter(Boolean) : [];
    const created = createCharacter(o.id, o.race, o.job, null, {
      profileMode: o.profile ?? 'active',
      weaponVariants,
      calibrationPilot: Boolean(o['calibration-pilot']),
      runtimeVisualId: o['runtime-id'],
    });
    console.log(`Criado (${created.profile.schema ?? 'legacy-97-v1'}): characters/${o.id}/handoff/prompt.md`);
    return;
  }
  if (command === 'outfit') {
    required(o, 'id', 'from', 'job');
    assertNotLevel3Reference(o.from, 'anchor');
    const parent = loadCharacter(o.from);
    const weaponVariants = o.weapons ? o.weapons.split(',').map(s => s.trim()).filter(Boolean) : [];
    const created = createCharacter(o.id, parent.spec.race.id, o.job, o.from, {
      profileMode: o.profile,
      weaponVariants,
      calibrationPilot: Boolean(o['calibration-pilot']) || Boolean(parent.spec.calibrationPilot),
      runtimeVisualId: o['runtime-id'],
    });
    console.log(`Roupa candidata criada (${created.profile.schema ?? 'legacy-97-v1'}): ${o.id}; identidade preservada de ${o.from}.`);
    return;
  }
  if (command === 'recipe-save') { required(o, 'kind', 'from'); const { dir, spec } = loadCharacter(o.from); console.log(JSON.stringify(saveRecipe(spec, dir, o.kind, o.force), null, 2)); return; }
  if (command === 'recipe-review') { required(o, 'kind', 'name', 'decision', 'reviewer', 'evidence'); console.log(JSON.stringify(reviewRecipe(o.kind, o.name, o.decision, o.reviewer, o.evidence, loadCharacter), null, 2)); return; }
  if (command === 'guardrails-check') {
    const mode = o.mode ?? 'strict';
    if (!['strict', 'audit'].includes(mode)) throw Error('--mode strict|audit');
    const report = auditGuardrails({
      input: o.input, dir: o.dir, characterId: o.id, kind: o.kind ?? 'auto',
      skipGround: !!o['skip-ground'], requireFourViews: !!o['require-four-views'],
    });
    if (o.output) json(path.resolve(o.output), report);
    console.log(JSON.stringify({
      summary: report.summary,
      failures: report.failures.slice(0, 50),
      totalFailures: report.failures.length,
      artisticReviewsRequired: report.artisticReviewsRequired.slice(0, 20),
      warnings: report.warnings.slice(0, 20),
    }, null, 2));
    return mode === 'strict' && report.summary.FAIL > 0 ? 1 : 0;
  }
  if (command === 'lineup') {
    const res = buildGoldenLineup({ characterId: o.id, input: o.input, outDir: o.output, kind: o.kind ?? 'auto', compareCandidate: o['compare-candidate'] ?? null });
    console.log(JSON.stringify(res, null, 2));
    return 0;
  }
  if (command === 'demo') {
    for (const [name, race, job] of [['orc-demo', 'Orc', 'Warrior'], ['undead-01', 'Undead', 'Archer']]) if (!fs.existsSync(charDir(name))) createCharacter(name, race, job);
    if (!fs.existsSync(charDir('orc-demo-archer'))) createCharacter('orc-demo-archer', 'Orc', 'Archer', 'orc-demo');
    console.log(JSON.stringify(preview('orc-demo'), null, 2));
    console.log('Orc/Undead sao fichas candidatas sem arte inventada; referencia visual vigente e OrcWarrior (orc-v1.guardrails-v11).');
    return;
  }

  required(o, 'id');
  const { dir, spec } = loadCharacter(o.id);
  const activeMode = isActiveProductionProfile(spec.profile);

  if (command === 'refresh-base') {
    if (!spec.derivedFrom) throw Error('Ficha nao e variante de roupa.');
    const parent = loadCharacter(spec.derivedFrom.character);
    if (parent.spec.identityId !== spec.identityId || parent.spec.race.id !== spec.race.id) throw Error('Base de outra identidade.');
    spec.appearance = structuredClone(parent.spec.appearance);
    spec.references.find(r => r.character === parent.spec.id).sourceDigest = digest(parent.spec, parent.dir, 'concept');
    json(path.join(dir, 'character.json'), spec); prepare(o.id, 'outfit');
    console.log('Base atualizada; gates anteriores ficam desatualizados por hash.');
    return;
  }
  if (command === 'prepare') {
    if (!['concept', 'outfit'].includes(o.purpose ?? 'concept')) requireConcept(spec, dir);
    library().capture(o.id);
    console.log(JSON.stringify(prepare(o.id, o.purpose ?? 'concept', o.state ?? 'Idle'), null, 2));
    return;
  }
  if (command === 'import') {
    required(o, 'input', 'kind');
    if (o.ref) assertNotLevel3Reference(o.ref, 'anchor');
    const input = path.resolve(o.input); const image = decode(input);
    const route = o.route ?? (o.provider && /pixellab/i.test(o.provider) ? 'pixellab+aseprite' : 'aseprite-only');
    if (!['pixellab+aseprite', 'aseprite-only'].includes(route)) throw Error('--route pixellab+aseprite|aseprite-only');
    let masterAbs = null;
    let masterSha = 'UNAVAILABLE';
    if (o.master) {
      const charCandidate = path.resolve(dir, o.master);
      const rootCandidate = path.resolve(ROOT, o.master);
      masterAbs = fs.existsSync(charCandidate) ? charCandidate : rootCandidate;
      if (!fs.existsSync(masterAbs) || !/\.(aseprite|ase)$/i.test(masterAbs)) throw Error(`Mestre .aseprite invalido ou ausente: ${o.master}`);
      masterSha = hash(fs.readFileSync(masterAbs));
    }

    let rel;
    if (o.kind === 'concept') {
      required(o, 'name');
      rel = `concepts/${id(o.name)}.png`;
    } else if (o.kind === 'sprite') {
      required(o, 'slot');
      requireConcept(spec, dir);
      assertIdentityProofReadyForProduction(spec);
      assertCalibrationCategoryAllowed(spec, 'base');
      rel = `sprites/${assertSlot(spec, o.slot)}`;
      const slotInfo = slotSpecFor(spec, o.slot);
      const dirSlots = new Set(expectedSlots(spec, 'directions'));
      const repSlots = new Set(expectedSlots(spec, 'representative'));
      const isAnim = activeMode ? !dirSlots.has(o.slot) : o.slot.startsWith('Animations/');
      if (isAnim && !approval(spec, dir, 'base')) throw Error('Revisao humana da base/vistas pendente: review --gate base.');
      if (activeMode && isAnim && !repSlots.has(o.slot) && !approval(spec, dir, 'representative')) {
        throw Error('Revisao do clipe representativo a 1x pendente: review --gate representative.');
      }
      if (activeMode && !masterAbs) {
        throw Error('Producao ativa exige mestre .aseprite editavel (--master CAMINHO.aseprite ou editor-export + editor-apply). PNG solto sem mestre nao entra em sprites/.');
      }
      if (image.image.width !== slotInfo.width || image.image.height !== slotInfo.height || image.colorType !== 6 || image.image.depth !== 8) {
        throw Error(`Sprite deve ser RGBA8 nativo ${slotInfo.width}x${slotInfo.height} conforme a ficha. Nao reduzimos conceito.`);
      }
    } else throw Error('--kind concept|sprite');

    const target = inside(dir, rel);
    if (fs.existsSync(target) && !o.force) throw Error('Arquivo existente; outro nome ou --force. Revisoes serao invalidadas.');
    const beforeSha = fs.existsSync(target) ? hash(fs.readFileSync(target)) : null;
    write(target, fs.readFileSync(input));
    const contracts = Object.fromEntries(localContractHashes());
    appendAsset(dir, {
      kind: o.kind,
      file: rel,
      sha256: image.sha256,
      route,
      provider: o.provider ?? (route === 'pixellab+aseprite' ? 'PixelLab' : 'Aseprite-local'),
      model: o.model ?? 'UNAVAILABLE',
      seed: o.seed ?? 'UNAVAILABLE',
      jobId: o['job-id'] ?? 'UNAVAILABLE',
      promptSent: o['prompt-sent'] ?? 'UNAVAILABLE',
      rawOutputSha256: o['raw-sha256'] ?? 'UNAVAILABLE',
      sourceFile: path.basename(input),
      masterFile: masterAbs ? slash(path.relative(ROOT, masterAbs)) : 'UNAVAILABLE',
      masterSha256: masterSha,
      referencesUsed: o.ref ? [{ path: o.ref, role: 'explicit-import-ref' }] : [],
      rulesVersion: contracts['config/style.json'] ?? 'UNAVAILABLE',
      paletteVersion: {
        gplSha256: contracts['config/master-materials.gpl'] ?? 'UNAVAILABLE',
        jsonSha256: contracts['config/master-materials.json'] ?? 'UNAVAILABLE',
      },
      correctionsApplied: o.corrections ? [o.corrections] : [],
      beforeSha256: beforeSha,
      preparedPromptSha256: fs.existsSync(path.join(dir, 'handoff/prompt.md')) ? hash(fs.readFileSync(path.join(dir, 'handoff/prompt.md'))) : null,
      promptUsage: o['prompt-sent'] ? 'EXPLICITLY_RECORDED_BY_OPERATOR' : 'UNAVAILABLE: prompt efetivamente enviado nao informado; preparedPromptSha256 refere-se apenas ao pacote preparado.',
    });
    if(o.kind==='sprite') library().capture(o.id,o.slot);
    console.log(`Importado sem reescala: ${rel}`);
    return;
  }
  if (command === 'compose') {
    if (activeMode) {
      throw Error('compose em Node e rota legada proibida para arte final de producao. Monte camadas reais no .aseprite e use editor-export + editor-apply.');
    }
    required(o, 'manifest'); requireConcept(spec, dir);
    const manifest = readJSON(path.resolve(o.manifest));
    if (manifest.schemaVersion !== 1 || !Array.isArray(manifest.frames) || !manifest.frames.length) throw Error('Manifesto de camadas invalido.');
    const staged = [], slots = new Set();
    for (const frame of manifest.frames) {
      assertSlot(spec, frame.slot); if (slots.has(frame.slot)) throw Error('Slot duplicado.'); slots.add(frame.slot);
      if (frame.slot.startsWith('Animations/') && !approval(spec, dir, 'base')) throw Error('Revisao humana da base/vistas pendente.');
      if (!Array.isArray(frame.layers) || !frame.layers.length) throw Error('Frame sem camadas.');
      const layers = frame.layers.map(p => { const file = inside(path.join(dir, 'source/layers'), p), decoded = decode(file); if (decoded.colorType !== 6 || decoded.image.depth !== 8) throw Error('Camada deve ser RGBA8.'); return { file, ...decoded }; });
      const target = inside(path.join(dir, 'sprites'), frame.slot); if (fs.existsSync(target) && !o.force) throw Error('Destino existe; use --force.');
      staged.push({ target, image: composite(layers.map(l => l.image), spec.profile.width, spec.profile.height), slot: frame.slot, layers: layers.map(l => ({ file: slash(path.relative(dir, l.file)), sha256: l.sha256 })) });
    }
    for (const frame of staged) {
      savePNG(frame.target, frame.image);
      appendAsset(dir, { kind: 'composed-native-2d', productionEligible: false, legacyOnly: true, file: `sprites/${frame.slot}`, sha256: hash(fs.readFileSync(frame.target)), layers: frame.layers });
    }
    console.log(`${staged.length} frames compostos (fixture legada; fora da rota de producao ativa).`);
    return;
  }
  if (command === 'preview') { console.log(JSON.stringify(preview(o.id), null, 2)); return; }
  if (command === 'validate') {
    const report = validate(spec, dir, o.stage ?? 'full', { stateFilter: o.state ?? null });
    json(path.join(dir, 'reports/validation.json'), report);
    console.log(JSON.stringify(report.summary, null, 2));
    return report.summary.FAIL ? 1 : 0;
  }
  if (command === 'review') {
    required(o, 'gate', 'decision', 'reviewer', 'evidence');
    if (!['concept', 'base', 'representative', 'consistency', 'in-game'].includes(o.gate) || !['approved', 'changes_requested'].includes(o.decision)) throw Error('Gate/decisao invalida.');
    if (spec.status === 'reference_only') throw Error('Aprovacao de referencia historica nao pode virar aprovacao de producao.');
    let gate6of6 = null;
    if (o['gate-6of6']) {
      gate6of6 = o['gate-6of6'].split(',').map(s => s.trim().toUpperCase());
      if (gate6of6.length !== 6 || gate6of6.some(v => !['YES', 'NO', 'NA'].includes(v))) throw Error('--gate-6of6 exige exatamente 6 respostas (YES|NO|NA).');
      if (o.decision === 'approved' && gate6of6.includes('NO')) throw Error('Gate 6/6 com qualquer NO bloqueia aprovacao.');
    }
    if (o.decision === 'approved') {
      if (o.gate === 'concept' && !pngFiles(path.join(dir, 'concepts')).length) throw Error('Sem conceito PNG para revisar.');
      if (o.gate !== 'concept') {
        requireConcept(spec, dir);
        assertIdentityProofReadyForProduction(spec);
        assertCalibrationCategoryAllowed(spec, o.gate);
        const stageForGate = o.gate === 'base' ? 'directions' : o.gate === 'representative' ? 'representative' : 'full';
        const r = validate(spec, dir, stageForGate, { stateFilter: o.state ?? null });
        if (r.summary.FAIL) throw Error(`Revisao (${o.gate}) exige inventario do estagio '${stageForGate}' sem falhas tecnicas (${r.summary.FAIL} FAIL).`);
        if (o.gate === 'representative' && !approval(spec, dir, 'base')) throw Error('Revisao das 4 vistas (base) pendente.');
        if (o.gate === 'consistency') {
          if (!approval(spec, dir, 'base')) throw Error('Revisao da base/vistas pendente.');
          if (activeMode && !approval(spec, dir, 'representative')) throw Error('Revisao do clipe representativo pendente.');
        }
        if (o.gate === 'in-game' && (!approval(spec, dir, 'consistency') || !approval(spec, dir, 'base'))) throw Error('Gate 2 ou revisao da base pendente.');
      }
    }
    const reviews = readJSON(path.join(dir, 'reviews.json'));
    reviews.push({
      at: now(), gate: o.gate, decision: o.decision, reviewer: o.reviewer, evidence: o.evidence,
      ...(gate6of6 ? { binaryGate6of6: gate6of6 } : {}),
      digest: digest(spec, dir, o.gate),
      attestation: 'Registro informado pelo operador; nao e autenticacao nem aprovacao por testes.',
    });
    json(path.join(dir, 'reviews.json'), reviews);
    console.log('Revisao humana registrada para estes arquivos e esta ficha.');
    return;
  }
  if (command === 'export') {
    requireConcept(spec, dir);
    assertIdentityProofReadyForProduction(spec);
    assertCalibrationCategoryAllowed(spec, 'export');
    assertNoOpenArtisticRevision(dir);
    if (!approval(spec, dir, 'base')) throw Error('Revisao humana da base/vistas ausente, rejeitada ou desatualizada.');
    if (activeMode && !approval(spec, dir, 'representative')) throw Error('Revisao do clipe representativo a 1x ausente, rejeitada ou desatualizada.');

    const report = validate(spec, dir, 'full');
    json(path.join(dir, 'reports/validation.json'), report);
    if (report.summary.FAIL) throw Error('Validacao falhou; consulte reports/validation.json.');
    if (!approval(spec, dir, 'consistency')) throw Error('Gate 2: consistencia ainda sem aprovacao explicita valida.');

    if (!activeMode) {
      // Explicit legacy 97-slot fixture path
      if (spec.profile.width !== 128 || spec.profile.height !== 128 || spec.profile.ppu !== 100 || spec.profile.counts.Walk !== 6 || ['Idle', 'Walk', 'Attack', 'Hit', 'Defeat'].some(s => !Object.hasOwn(spec.profile.counts, s)) || Object.keys(spec.profile.counts).some(s => !['Idle', 'Walk', 'Attack', 'Hit', 'Defeat'].includes(s))) {
        throw Error('Perfil legado incompativel. Use perfil ativo factory-manifest-v1 ou fixture legada 128x128/PPU100/Walk6.');
      }
      const build = hash(JSON.stringify({ content: digest(spec, dir, 'consistency'), reviews: readJSON(path.join(dir, 'reviews.json')) })).slice(0, 16);
      const dest = inside(path.join(ROOT, 'dist'), `${spec.id}/${build}`);
      if (fs.existsSync(dest)) { console.log(`Build ja existente, preservado: ${dest}`); return; }
      const output = path.join(dest, 'Assets/Resources/Characters', spec.id);
      const hashes = {};
      for (const slot of expectedSlots(spec)) {
        const dstFile = path.join(output, slot);
        const bytes = fs.readFileSync(path.join(dir, 'sprites', slot));
        write(dstFile, bytes);
        hashes[`Assets/Resources/Characters/${spec.id}/${slot}`] = hash(bytes);
      }
      const manifestPath = path.join(output, 'factory-manifest.json');
      json(manifestPath, {
        schemaVersion: 1, id: spec.id, build, ppu: spec.profile.ppu, profile: spec.profile, legacyFixture: true,
        sourceDigest: digest(spec, dir, 'consistency'), gate1: approval(spec, dir, 'concept'),
        gate2: approval(spec, dir, 'consistency'), gate3: approval(spec, dir, 'in-game') ?? 'PENDING_PLAYMODE',
        runtimeRegistration: 'LEGACY_FIXTURE_ONLY',
        files: report.measurements.map(m => ({ path: m.file, sha256: m.sha256 })),
      });
      hashes[`Assets/Resources/Characters/${spec.id}/factory-manifest.json`] = hash(fs.readFileSync(manifestPath));
      const tree = canonicalPackageTreeSha256(output);
      json(path.join(dest, 'hashes.json'), { schemaVersion: 1, packageId: `${spec.id}.${build}`, fileCount: Object.keys(hashes).length, hashes });
      json(path.join(dest, 'unity-handoff-contract.json'), {
        contractVersion: 2, legacyFixture: true, characterId: spec.id, runtimeVisualId: spec.id, packageId: `${spec.id}.${build}`,
        manifestSha256: hashes[`Assets/Resources/Characters/${spec.id}/factory-manifest.json`],
        packageTreeSha256: tree.packageTreeSha256, fileCount: tree.fileCount, quarantineEntryRequired: true,
        status: { technical: 'TECHNICALLY_COMPLETE', artistic: 'VISUAL_REVIEW_REQUIRED', creatorApproval: 'PENDING_CREATOR', unityAuthorized: false },
      });
      write(path.join(dest, 'Assets/Editor/CharacterFactoryImporter.cs'), fs.readFileSync(path.join(ROOT, 'unity/CharacterFactoryImporter.cs')));
      write(path.join(dest, 'INTEGRATION.md'), fs.readFileSync(path.join(ROOT, 'docs/UNITY.md')));
      json(path.join(dest, 'validation.json'), report);
      console.log(`Exportado (fixture legada): ${dest}\nRegistro no Unity e Gate 3 permanecem pendentes.`);
      return;
    }

    // Active Production Profile (factory-manifest-v1) export:
    // Stage to temp dir -> run STRICT guardrails-check on the ACTUALLY delivered package -> emit manifest, hashes, handoff contract!
    const runtimeId = spec.runtimeVisualId ?? spec.id;
    const build = hash(JSON.stringify({ content: digest(spec, dir, 'consistency'), reviews: readJSON(path.join(dir, 'reviews.json')) })).slice(0, 16);
    const packageId = `${spec.id}.${build}`;
    const dest = inside(path.join(ROOT, 'dist'), `${spec.id}/${build}`);
    if (fs.existsSync(dest)) { console.log(`Build ja existente, preservado: ${dest}`); return; }

    const stage = fs.mkdtempSync(path.join(os.tmpdir(), `factory-export-${spec.id}-`));
    try {
      const output = path.join(stage, 'Assets/Resources/Characters', runtimeId);
      const hashes = {};
      for (const slot of expectedSlots(spec, 'full')) {
        const srcFile = path.join(dir, 'sprites', slot);
        const bytes = fs.readFileSync(srcFile);
        write(path.join(output, slot), bytes);
        hashes[`Assets/Resources/Characters/${runtimeId}/${slot}`] = hash(bytes);
      }

      const manifestObj = buildActiveFactoryManifest(spec, dir, build, runtimeId, packageId);
      const manifestPath = path.join(output, 'factory-manifest.json');
      json(manifestPath, manifestObj);
      hashes[`Assets/Resources/Characters/${runtimeId}/factory-manifest.json`] = hash(fs.readFileSync(manifestPath));

      // Run STRICT guardrails linter directly on the delivered package!
      const guardrailsReport = auditGuardrails({ dir: output, kind: 'auto', requireFourViews: true, spec, allowFrozenAnchorExceptions: false });
      if (guardrailsReport.summary.FAIL > 0) {
        const sample = guardrailsReport.failures.slice(0, 6).map(f => `${f.file}:${f.check} (${f.detail})`).join(' | ');
        throw Error(`Linter estrito falhou no pacote entregue (${guardrailsReport.summary.FAIL} FAIL): ${sample}`);
      }

      const tree = canonicalPackageTreeSha256(output);
      const hashesPath = path.join(stage, 'hashes.json');
      json(hashesPath, { schemaVersion: 1, packageId, fileCount: Object.keys(hashes).length, hashes });
      const hashesSha256 = hash(fs.readFileSync(hashesPath));
      const manifestSha256 = hashes[`Assets/Resources/Characters/${runtimeId}/factory-manifest.json`];

      const assetsLog = fs.existsSync(path.join(dir, 'assets.json')) ? readJSON(path.join(dir, 'assets.json')) : [];
      const routesUsed = [...new Set(assetsLog.map(a => a.route).filter(Boolean))];
      const handoffContract = {
        contractVersion: 2,
        packageId,
        characterId: spec.id,
        runtimeVisualId: runtimeId,
        build,
        manifestPath: `Assets/Resources/Characters/${runtimeId}/factory-manifest.json`,
        manifestSha256,
        hashesPath: 'hashes.json',
        hashesSha256,
        packageTreeSha256: tree.packageTreeSha256,
        fileCount: tree.fileCount,
        pngCount: tree.fileCount - 1,
        clipCount: Object.keys(manifestObj.clips).length,
        visibilityPolicy: manifestObj.visibilityPolicy,
        idleStandard: manifestObj.idleStandard,
        quarantineEntryRequired: true,
        calibrationPilot: Boolean(spec.calibrationPilot),
        triadSlotId: spec.profile.triadSlotId,
        identityProof1x: spec.identityProof1x,
        guardrailsSummary: guardrailsReport.summary,
        provenanceSummary: {
          routesUsed,
          masterFilesCount: new Set(assetsLog.map(a => a.masterSha256).filter(v => v && v !== 'UNAVAILABLE')).size,
          sourceDigest: manifestObj.sourceDigest,
        },
        status: {
          technical: 'TECHNICALLY_COMPLETE',
          artistic: 'VISUAL_REVIEW_REQUIRED',
          creatorApproval: 'PENDING_CREATOR',
          unityAuthorized: false,
        },
        geometry: {
          nativeCanvas: [128, 128],
          nativeGroundY: 126,
          nativeUnityPivotNormalized: [0.5, 0.015625],
          compositeCanvas: [256, 256],
          compositeBodyOffset: [64, 64],
          compositeGroundY: 190,
          compositeUnityPivotNormalized: [0.5, 0.2578125],
          weaponIconCanvas: [96, 96],
          weaponIconPivotNormalized: [0.5, 0.5],
          ppu: spec.profile.ppu,
          recommendedScale: spec.profile.recommendedScale ?? 1.15,
        },
      };
      json(path.join(stage, 'unity-handoff-contract.json'), handoffContract);
      json(path.join(stage, 'validation.json'), report);
      json(path.join(stage, 'guardrails-report.json'), guardrailsReport);
      write(path.join(stage, 'Assets/Editor/CharacterFactoryImporter.cs'), fs.readFileSync(path.join(ROOT, 'unity/CharacterFactoryImporter.cs')));
      write(path.join(stage, 'INTEGRATION.md'), fs.readFileSync(path.join(ROOT, 'docs/UNITY.md')));

      fs.mkdirSync(path.dirname(dest), { recursive: true });
      library().capture(o.id);
      fs.cpSync(stage, dest, { recursive: true });
      console.log(`Exportado (factory-manifest-v1, guardrails 0 FAIL): ${dest}\nEntrada obrigatoria por Assets/Art/Quarantine/${runtimeId}/; Gate 3 permanece PENDING_CREATOR.`);
      return;
    } finally {
      fs.rmSync(stage, { recursive: true, force: true });
    }
  }
  throw Error(`Comando desconhecido: ${command}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  Promise.resolve()
    .then(() => run())
    .then(code => { process.exitCode = code ?? 0; })
    .catch(error => { console.error('ERRO:', error.message); process.exitCode = 2; });
}
