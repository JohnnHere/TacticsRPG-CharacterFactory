// Importação isolada de um candidato. Não cria ficha, reviews ou autorização de produção.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual, parseArgs } from 'node:util';
import { BODY_ONLY_STATES, ROOT, canonicalPackageTreeSha256, files, hash, inside, json,
  localContractHashes, now, readJSON, slash, write } from '../src/core.mjs';
import { checkAseprite, executeAseprite, verifyMasterRoundTrip, WEAPON_LAYER_NAMES } from '../src/aseprite.mjs';
import { auditGuardrails } from '../src/guardrails.mjs';
import { buildGoldenLineup } from '../src/lineup.mjs';
import { verifyReferences } from '../src/references.mjs';
import { run } from '../src/cli.mjs';

const isCLI = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
const values = isCLI ? parseArgs({ options: { bald: { type: 'boolean' }, matte: { type: 'boolean' }, r3: { type: 'boolean' }, input: { type: 'string' }, check: { type: 'boolean' }, 'stage-quarantine': { type: 'boolean' } } }).values : {};
if (values.matte && !values.bald) throw Error('--matte exige --bald');
if (values.r3 && !values.matte) throw Error('--r3 exige --bald --matte');
const quarantineFolder = values.r3 ? 'OrcBrawlerV4R3' : values.matte ? 'OrcBrawlerV4Matte' : values.bald ? 'OrcBrawlerV4' : 'OrcBrawler';
const characterId = 'orc-brawler', runtimeVisualId = 'OrcBrawler', build = values.r3 ? 'playtest-v4-r3' : values.matte ? 'playtest-v4-matte' : values.bald ? 'playtest-v4' : 'playtest-v3';
const packageId = `${characterId}.${build}`;
const prefix = `Assets/Resources/Characters/${runtimeVisualId}/`;
const archiveRel = `characters/${characterId}/${build}`, buildRel = `dist/${characterId}/${build}`;
const directions = ['front_r', 'front_l', 'back_r', 'back_l'];
const masterNames = [...BODY_ONLY_STATES, 'Portrait'];
const boundary = { playtestOnly: true, promotionBlocked: true, unityAuthorized: false,
  creatorApproval: 'PENDING_CREATOR', gate3PlayMode: 'PENDING_CREATOR', humanGate6: 'PENDING_CREATOR' };
const fileHash = file => hash(fs.readFileSync(file));
const relativeFiles = dir => files(dir).map(file => slash(path.relative(dir, file))).sort();

function requireSame(actual, expected, label) {
  if (!isDeepStrictEqual(actual, expected)) throw Error(`${label} divergente. Esperado ${JSON.stringify(expected)}, recebido ${JSON.stringify(actual)}`);
}

// A âncora fornece apenas os metadados dos 20 clipes. Nenhuma arte ou aprovação é herdada.
export function clipContract() {
  const anchor = readJSON(path.join(ROOT, 'config/frozen-anchors.json')).anchors['orc-v1.guardrails-v11'];
  const staged = inside(ROOT, path.join(anchor.stagingRoot, anchor.manifestPath));
  const source = fs.existsSync(staged) ? staged : inside(ROOT, 'references/tacticsrpg/' + anchor.manifestPath);
  requireSame(fileHash(source), anchor.manifestSha256, 'SHA-256 do manifesto OrcWarrior V11');
  const { clips, ppu, recommendedScale, visibilityPolicy } = readJSON(source);
  const selected = {};
  for (const dir of directions) for (const state of BODY_ONLY_STATES) {
    const key = `${dir}/${state}`;
    const clip = clips[key];
    selected[key] = { ...clip, frames: clip.frames.map(f => ({
      ...f, file: f.file.replace(/^Assets\/Resources\/Characters\/OrcWarrior\//, prefix),
    })) };
  }
  return { clips: selected, ppu, recommendedScale, visibilityPolicy, idleStandard: 'idle-balanced-v1' };
}

function snapshot(input, archive, clips) {
  const expected = {
    package: [...Object.values(clips).flatMap(c => c.frames.map(f => f.file.slice(prefix.length))), 'portrait.png'].sort(),
    masters: masterNames.map(name => name + '.aseprite').sort(),
  };
  const hashes = {};
  for (const folder of ['package', 'masters', 'evidence']) {
    const dir = inside(input, folder);
    if (!fs.existsSync(dir) || fs.lstatSync(dir).isSymbolicLink()) throw Error(`Pasta ausente ou link: ${dir}`);
    const paths = relativeFiles(dir);
    if (!paths.length) throw Error(`Pasta vazia: ${dir}`);
    if (expected[folder]) {
      const missing = expected[folder].filter(f => !paths.includes(f));
      const extra = paths.filter(f => !expected[folder].includes(f));
      if (missing.length || extra.length) throw Error(`${folder}: faltam [${missing}], extras [${extra}]`);
    }
    for (const entry of paths) {
      const rel = `${folder}/${entry}`;
      const bytes = fs.readFileSync(path.join(dir, entry));
      hashes[rel] = hash(bytes);
      if (archive) write(path.join(archive, rel), bytes);
    }
  }
  return hashes;
}

function auditPackage(output, archive, reportPath) {
  // "auto" só reconhece portrait_*.png ou /portraits/. Auditar primeiro o corpo inteiro,
  // depois acrescentar portrait.png com perfil próprio, preservando os nomes de runtime.
  const body = auditGuardrails({ dir: output, kind: 'character', requireFourViews: true, allowFrozenAnchorExceptions: false });
  const portraitPath = path.join(output, 'portrait.png');
  fs.copyFileSync(path.join(archive, 'package/portrait.png'), portraitPath);
  const portrait = auditGuardrails({ input: portraitPath, kind: 'portrait', allowFrozenAnchorExceptions: false });
  const summary = Object.fromEntries(Object.keys(body.summary).map(k => [k, body.summary[k] + portrait.summary[k]]));
  const report = { ...body, summary };
  for (const key of ['files', 'warnings', 'artisticReviewsRequired', 'failures']) report[key] = [...body[key], ...portrait[key]];
  json(reportPath, report);
  if (summary.FAIL) throw Error(`Guardrails: ${summary.FAIL} FAIL. ${JSON.stringify(report.failures.slice(0, 4))} Ver ${reportPath}`);
  return summary;
}

function verifyMasters(archive, output, clips, work) {
  const editor = checkAseprite();
  if (editor.status !== 'AVAILABLE') throw Error(editor.error);
  const reports = {};
  for (const name of masterNames) {
    const source = `masters/${name}.aseprite`, sourcePath = path.join(archive, source);
    const portrait = name === 'Portrait';
    const frames = [], tags = [];
    if (!portrait) for (const direction of directions) {
      const clip = clips[`${direction}/${name}`];
      const from = frames.length;
      frames.push(...clip.frames);
      tags.push({ name: direction, from, to: frames.length - 1 });
    }
    const report = verifyMasterRoundTrip({
      sourcePath, forbidLayers: WEAPON_LAYER_NAMES,
      expectedDurationsMs: portrait ? null : frames.map(f => f.durationMs),
      expectedCanvas: portrait ? [96, 96] : [128, 128], expectedGroundY: portrait ? null : 126,
      comparePngPaths: portrait ? [path.join(output, 'portrait.png')] : frames.map(f => path.join(output, f.file.slice(prefix.length))),
    });
    if (report.status !== 'PASS') throw Error(`${name}: ${JSON.stringify(report.checks.filter(c => c.status === 'FAIL').slice(0, 4))}`);
    requireSame(report.frames.length, portrait ? 1 : frames.length, `${name}: quantidade de quadros`);
    if (!portrait) {
      // master-check não retorna os limites das tags. Ler a estrutura real pela ponte da Factory.
      const metadata = path.join(work, name + '.json');
      executeAseprite(editor.executable, [sourcePath, '--script-param', 'metadata=' + metadata,
        '--script', path.join(ROOT, 'tools/aseprite/bridge.lua')]);
      const doc = readJSON(metadata);
      requireSame(Array.from(doc.tags ?? [], ({ name, from, to }) => ({ name, from, to })), tags, `${name}: tags`);
    }
    reports[name] = { ...report, source, ...(portrait ? {} : { tags }) };
  }
  return reports;
}

// Só cria uma árvore temporária dentro da Factory. A fixture usa esta mesma função.
export function preparePlaytest(input) {
  const errors = verifyReferences();
  if (errors.length) throw Error('Snapshot inválido: ' + JSON.stringify(errors.slice(0, 3)));
  const contract = clipContract();
  const tmp = inside(ROOT, 'tmp');
  fs.mkdirSync(tmp, { recursive: true });
  const work = fs.mkdtempSync(path.join(tmp, 'orc-brawler-'));
  const archive = path.join(work, 'archive'), dist = path.join(work, 'dist'), output = path.join(dist, prefix);
  const inventory = snapshot(input, archive, contract.clips);
  const sourceDigest = hash(JSON.stringify(inventory));
  for (const state of BODY_ONLY_STATES) {
    fs.cpSync(path.join(archive, 'package', state), path.join(output, state), { recursive: true });
  }
  const guardrailsSummary = auditPackage(output, archive, path.join(dist, 'guardrails-report.json'));
  const masters = verifyMasters(archive, output, contract.clips, work);
  json(path.join(dist, 'master-check.json'), masters);
  buildGoldenLineup({ input: path.join(output, 'Idle/orc_idle_front_r_00.png'), outDir: path.join(dist, 'lineup') });

  const ids = { packageId, build, characterId, runtimeVisualId };
  const status = { technical: 'TECHNICALLY_COMPLETE', artistic: 'VISUAL_REVIEW_REQUIRED', ...boundary };
  const manifest = { schemaVersion: 1, ...ids, id: runtimeVisualId, identity: 'Orc / Brawler',
    technicalStatus: status.technical, artisticStatus: status.artistic, ...boundary, ...contract, sourceDigest,
    weaponIcons: [], portrait: { file: prefix + 'portrait.png', canvas: [96, 96], unityPivotNormalized: [0.5, 0.5] } };
  json(path.join(output, 'factory-manifest.json'), manifest);
  const { packageTreeSha256, entries, fileCount } = canonicalPackageTreeSha256(output);
  const hashes = Object.fromEntries(entries.map(([key, sha]) => [prefix + key, sha]));
  for (const [key, sha] of entries) {
    if (key !== 'factory-manifest.json') requireSame(sha, inventory['package/' + key], key);
  }
  json(path.join(dist, 'hashes.json'), { schemaVersion: 1, packageId, fileCount, hashes });
  const manifestPath = prefix + 'factory-manifest.json';
  const provenanceSummary = { routesUsed: ['pixel-here+aseprite'], sourceDigest,
    masterFilesCount: Object.keys(masters).length, history: archiveRel + '/history.json', newTraining: false };
  const handoff = { contractVersion: 2, ...ids, manifestPath, manifestSha256: hashes[manifestPath],
    hashesPath: 'hashes.json', hashesSha256: fileHash(path.join(dist, 'hashes.json')),
    quarantineHashesSha256: hash(JSON.stringify(Object.fromEntries(entries), null, 2) + '\n'),
    packageTreeSha256, fileCount, pngCount: fileCount - 1, clipCount: Object.keys(contract.clips).length,
    visibilityPolicy: contract.visibilityPolicy, idleStandard: contract.idleStandard, quarantineEntryRequired: true,
    playtestOnly: true, promotionBlocked: true, guardrailsSummary, provenanceSummary, status,
    geometry: { nativeCanvas: [128, 128], nativeGroundY: 126, nativeUnityPivotNormalized: [0.5, 0.015625],
      portraitCanvas: [96, 96], ppu: contract.ppu, recommendedScale: contract.recommendedScale } };
  json(path.join(dist, 'unity-handoff-contract.json'), handoff);
  const history = { schemaVersion: 1, ...ids, importedAt: now(), source: slash(path.resolve(input)), status,
    provenance: { ...provenanceSummary, declaredSources: ['Pixel Here', 'Modelo 3D', 'Nano Banana'],
      evidence: 'evidence/', modelVersion: 'UNAVAILABLE', seed: 'UNAVAILABLE', jobId: 'UNAVAILABLE' },
    inventory, contractHashes: localContractHashes(), importerSha256: fileHash(new URL(import.meta.url)),
    packageTreeSha256, manifestSha256: handoff.manifestSha256, hashesSha256: handoff.hashesSha256,
    handoffSha256: fileHash(path.join(dist, 'unity-handoff-contract.json')), guardrailsSummary };
  json(path.join(archive, 'history.json'), history);
  return { archive, dist, handoff, history };
}

// A CLI da Factory transforma hashes.json em um mapa local na quarentena.
// Antes de chamá-la, revalidar inclusive arquivos extras e o vínculo com o acervo.
export function verifyBuild(archive, dist) {
  const history = readJSON(path.join(archive, 'history.json'));
  requireSame(history.packageId, packageId, 'Identidade do histórico');
  const { clips } = clipContract();
  const inventory = snapshot(archive, null, clips);
  requireSame(hash(JSON.stringify(inventory)), history.provenance.sourceDigest, 'SHA-256 das fontes');
  requireSame(inventory, history.inventory, 'Inventário do histórico');
  const handoffPath = path.join(dist, 'unity-handoff-contract.json');
  requireSame(fileHash(handoffPath), history.handoffSha256, 'SHA-256 do handoff');
  const handoff = readJSON(handoffPath);
  requireSame(handoff.packageId, packageId, 'ID do pacote');
  requireSame(handoff.runtimeVisualId, runtimeVisualId, 'ID visual');
  requireSame(handoff.provenanceSummary.sourceDigest, history.provenance.sourceDigest, 'Origem do pacote');
  requireSame(handoff.guardrailsSummary.FAIL, 0, 'Guardrails');
  for (const [k, v] of Object.entries(boundary)) requireSame(handoff.status[k], v, k);
  const root = inside(dist, prefix);
  const { packageTreeSha256, entries } = canonicalPackageTreeSha256(root);
  requireSame(packageTreeSha256, history.packageTreeSha256, 'SHA-256 da árvore');
  requireSame(packageTreeSha256, handoff.packageTreeSha256, 'SHA-256 do handoff para a árvore');
  const manifest = readJSON(path.join(root, 'factory-manifest.json'));
  requireSame(manifest.clips, clips, 'Clipes direcionais');
  requireSame(manifest.sourceDigest, history.provenance.sourceDigest, 'Origem do manifesto');
  for (const [k, v] of Object.entries(boundary)) requireSame(manifest[k], v, k);
  for (const [name, sha] of entries) {
    requireSame(sha, name === 'factory-manifest.json' ? handoff.manifestSha256 : inventory['package/' + name], name);
  }
  requireSame(entries.length, Object.keys(inventory).filter(k => k.startsWith('package/')).length + 1, 'Total do pacote');
  requireSame(relativeFiles(root), entries.map(([name]) => name), 'Conteúdo do pacote');
  const hashesPath = path.join(dist, 'hashes.json');
  requireSame(fileHash(hashesPath), handoff.hashesSha256, 'SHA-256 de hashes.json');
  requireSame(readJSON(hashesPath).hashes, Object.fromEntries(entries.map(([k, v]) => [prefix + k, v])), 'Hashes do pacote');
  return handoff;
}

function stage(archive, dist) {
  const handoff = verifyBuild(archive, dist);
  const sibling = path.resolve(ROOT, '../TacticsRPG');
  if (!fs.existsSync(path.join(sibling, 'Assets')) || fs.lstatSync(sibling).isSymbolicLink()) throw Error('Projeto TacticsRPG ausente ou redirecionado.');
  const target = inside(sibling, 'Assets/Art/Quarantine/' + quarantineFolder);
  for (const parent of ['Assets', 'Assets/Art', 'Assets/Art/Quarantine', 'Assets/Art/Quarantine/' + quarantineFolder]) {
    const dir = path.join(sibling, parent);
    if (fs.existsSync(dir) && fs.lstatSync(dir).isSymbolicLink()) throw Error(`Destino redirecionado: ${dir}`);
  }
  if (fs.existsSync(target) && fs.readdirSync(target).length) {
    // Nunca misturar builds ou substituir uma entrega preexistente.
    requireSame(canonicalPackageTreeSha256(target).packageTreeSha256, handoff.packageTreeSha256, 'Quarentena já ocupada');
    requireSame(fileHash(path.join(target, 'hashes.json')), handoff.quarantineHashesSha256, 'Hashes da quarentena');
    requireSame(fileHash(path.join(target, 'unity-handoff-contract.json')), fileHash(path.join(dist, 'unity-handoff-contract.json')), 'Handoff da quarentena');
    console.log('Pacote idêntico já presente na quarentena. Nenhuma alteração.');
    return;
  }
  run(['stage-quarantine', '--build', dist, '--target', target]);
  requireSame(fileHash(path.join(target, 'hashes.json')), handoff.quarantineHashesSha256, 'Hashes da quarentena');
}

function main() {
  const archive = inside(ROOT, archiveRel), dist = inside(ROOT, buildRel);
  if (values['stage-quarantine']) {
    if (values.input || values.check) throw Error('--stage-quarantine é uma operação separada sobre o build local.');
    return stage(archive, dist);
  }
  const input = path.resolve(values.input ?? (values.bald ? archive : path.join(ROOT, '../../Pixel Here/outputs/brawler_playtest_v3')));
  const prepared = preparePlaytest(input);
  if (values.check) {
    verifyBuild(prepared.archive, prepared.dist);
  } else {
    const outputs = [[archive, prepared.archive, 'history.json'], [dist, prepared.dist, 'unity-handoff-contract.json']];
    for (const [dest, , record] of outputs) {
      if (!fs.existsSync(dest)) continue;
      const existing = readJSON(path.join(dest, record));
      requireSame(existing.packageTreeSha256, prepared.handoff.packageTreeSha256, `Destino ocupado: ${dest}`);
    }
    verifyBuild(fs.existsSync(archive) ? archive : prepared.archive, fs.existsSync(dist) ? dist : prepared.dist);
    for (const [dest, src] of outputs) {
      if (fs.existsSync(dest)) continue;
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.renameSync(src, dest);
    }
  }
  console.log(JSON.stringify({ archive: values.check ? prepared.archive : archive, dist: values.check ? prepared.dist : dist,
    staged: false, ...prepared.handoff }, null, 2));
}

if (isCLI) {
  try { main(); } catch (error) { console.error('ERRO:', error.message); process.exitCode = 1; }
}
