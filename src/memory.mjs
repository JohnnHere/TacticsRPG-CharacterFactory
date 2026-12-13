import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { ROOT, approval, catalogEntry, digest, files, hash, id, inside, isLevel3Reference,
  now, readJSON, slash, slug } from './core.mjs';
import { activeRecipe } from './recipes.mjs';
import { profileLinks } from './style-profiles.mjs';

const home = 'memory/v1';
const local = rel => inside(ROOT, rel);
const exists = rel => fs.existsSync(local(rel));
const read = rel => readJSON(local(rel));
const sha = rel => hash(fs.readFileSync(local(rel)));
const optional = (rel, fallback = null) => exists(rel) ? read(rel) : fallback;
const missing = 'UNAVAILABLE';
const relative = p => slash(path.relative(ROOT, p));
const gates = ['concept', 'base', 'representative', 'consistency', 'in-game'];
const normalize = s => slug(s).replaceAll('-', '');

function documents() {
  const index = read(home + '/index.json');
  const history = read(home + '/lessons.json');
  const records = files(local(home + '/events')).filter(p => p.endsWith('.json')).map(readJSON);
  if ([index, history, ...records].some(r => r.schemaVersion !== 1)) throw Error('Versão de memória incompatível.');
  const anchors = read('config/frozen-anchors.json').anchors;
  const characters = [];
  for (const folder of fs.readdirSync(local('characters'), { withFileTypes: true })) {
    if (!folder.isDirectory()) continue;
    const name = folder.name;
    const profile = optional('characters/' + name + '/character.json');
    const item = Object.hasOwn(index.characters,name) ? index.characters[name] : null;
    if (!profile && !item) continue;
    const anchor = Object.entries(anchors).find(([, a]) => a.characterId === name);
    const current = anchor?.[0].slice(name.length + 1) ?? item?.current ?? 'working';
    const runtime = anchor?.[1].runtimeVisualId ?? profile?.runtimeVisualId ??
      optional('characters/' + name + '/' + current + '/history.json')?.runtimeVisualId;
    characters.push({ id: name, runtime, race: profile?.race.id ?? item.race,
      job: profile?.job.id ?? item.job, current, versions: item?.versions ?? [current],
      blocked: !!isLevel3Reference(name), profile, anchor: anchor?.[1] });
  }
  return { index, anchors, characters, lessons: history.lessons,
    records: records.sort((a,b) => a.at.localeCompare(b.at)) };
}

function findCharacter(db, query) {
  if (!query) throw Error('Informe --character ou --id.');
  const exact = db.characters.find(c => c.id === query);
  if (exact) return exact;
  const hits = db.characters.filter(c => [c.id, c.runtime].some(key => key && normalize(key) === normalize(query)));
  if (hits.length !== 1) throw Error('Personagem desconhecido ou ambíguo: ' + query);
  return hits[0];
}

function recipes(kind, key) {
  const candidate = 'recipes/' + kind + '/' + key + '.candidate.json';
  const draft = optional(candidate);
  return { active: activeRecipe(kind, key), candidate: draft ?
    { path: candidate, status: draft.status, source: draft.sourceCharacter, review: draft.review } : null };
}

function reference(ref) {
  return { ...ref, available: exists(ref.path) };
}

// Keep measurements in the original reports. Only project fields needed for recovery.
function lesson(row) {
  const available = exists(row.source);
  const result = { ...row, available };
  if (row.sourceSha256) result.sourceMatches = available && sha(row.source) === row.sourceSha256;
  if (available && row.id === 'luz') {
    const {meanLumaOrder, meanLuma255} = read(row.source).summary;
    result.measurements = {meanLumaOrder, meanLuma255};
  }
  if (available && row.id === 'soco') {
    const {camera,shots} = read(row.source);
    result.historicalPitch = camera.pitch_deg;
    result.projection = shots.map(({id,right_arm_128}) => ({id,right_arm_128}));
  }
  return result;
}

function versionDetails(c, version) {
  if (!c.versions.includes(version)) throw Error('Versão desconhecida: ' + version);
  const base = 'characters/' + c.id;
  const folder = base + '/' + version;
  const history = optional(folder + '/history.json');
  const reviews = optional(base + '/reviews.json', []);
  const currentApprovals = c.profile ? gates.filter(g => approval(c.profile, local(base), g)) : [];
  const events = reviews.map(r => ({ ...r, valid: currentApprovals.includes(r.gate) &&
    reviews.filter(x => x.gate === r.gate).at(-1) === r }));
  const details = { version, reviews: events, currentApprovals, pixelHere: { version:missing, used:missing },
    pinnedRecipes: c.profile?.styleRecipes ?? [], sources: [base + '/character.json', base + '/reviews.json',
      base + '/assets.json', base + '/README.md', base + '/brief.md', folder + '/SESSAO.md',
      folder + '/history.json', folder + '/evidence/provenance.json', folder + '/sha256.json',
      folder + '/masters', folder + '/package', folder + '/pixel-here.json'].filter(exists) };
  if (c.anchor) {
    const a = c.anchor;
    const manifest = a.stagingRoot + '/' + a.manifestPath;
    return { ...details, lastGate: 'style-reference', status: a.styleReferenceApproval.status,
      style: a.styleReferenceApproval, gate3: a.gate3PlayModeEvidence, exceptions: a.documentedExceptions,
      manifest, manifestMatches: exists(manifest) && sha(manifest) === a.manifestSha256,
      next: 'Preservar a âncora congelada. Conferir Gate 3 separadamente em PlayMode.' };
  }
  if (history) {
    if (history.characterId !== c.id || history.build !== version) throw Error('Histórico divergente: ' + folder);
    const provenance = optional(folder + '/evidence/provenance.json');
    const source = provenance?.originalSources ?? folder + '/evidence/provenance.json';
    return { ...details, lastGate: null, stage: 'playtest-package', pending:'visual-review',
      status: history.status, packageId: history.packageId,
      packageTreeSha256: history.packageTreeSha256, provenance, pixelHere: { version: missing,
        routes: history.provenance.routesUsed, used:missing, source }, next: version === c.current ?
        'Revisar o candidato em quarentena nos dois times. Conferir 6/6 e Gate 3 com o criador.' :
        'Versão histórica. Retomar ' + c.current + ' para o playtest atual.' };
  }
  if (!c.profile) throw Error('Falta histórico ou ficha em ' + folder);
  const pending = gates.find(g => !currentApprovals.includes(g));
  const latest = reviews.filter(r => r.gate === pending).at(-1);
  const lastGate = pending ? gates[gates.indexOf(pending)-1] ?? null : gates.at(-1);
  const next = {
    concept: 'Obter revisão explícita do conceito antes dos quadros.',
    base: 'Conferir o gate cirúrgico de dois quadros antes de base e direções.',
    representative: 'Revisar pose e clipe representativo em 1×.',
    consistency: 'Validar mestres e consistência e solicitar revisão 6/6.',
    'in-game': 'Conferir exportação e quarentena antes da inspeção em jogo.'
  };
  Object.assign(details, { lastGate, pending, status: c.blocked ? 'REFERENCE_ONLY' :
    latest?.decision === 'changes_requested' ? 'ARTISTIC_REVISION_REQUIRED' :
    latest?.decision === 'approved' ? 'STALE_REVIEW' : pending ? 'PENDING_CREATOR' : 'REVIEWS_CURRENT',
    next: c.blocked ? 'Referência Nível 3 bloqueada.' : next[pending] ?? 'Conferir autorização de promoção no projeto Unity.' });
  if (exists(folder)) {
    const inventory = optional(folder + '/sha256.json', {});
    const artifacts = files(local(folder)).map(relative).filter(p => /\.(blend|aseprite)$|\/nano(_raw\.(png|jpg)|\.txt)$|\/pose\.json$/i.test(p));
    details.artifacts = artifacts.map(p => {
      const sha256 = sha(p);
      return { path:p,sha256, inventory:
        !Object.hasOwn(inventory, p) ? 'UNLISTED' : inventory[p] === sha256 ? 'MATCH' : 'MISMATCH' };
    });
    const ph = optional(folder + '/pixel-here.json');
    const guideManifests = files(local(folder)).filter(f => f.endsWith('prep_guide_manifest.json')).map(relative);
    if (ph) details.pixelHere = { version: ph.doctor?.version ?? missing, exposed: Object.keys(ph.tools ?? {}),
      used: guideManifests.length ? ['prepare_reference_guide'] : missing, guideManifests };
    if (pending === 'concept' && artifacts.some(p => p.endsWith('/nano_raw.png'))) {
      details.stage = 'concept';
      details.artistic = 'VISUAL_REVIEW_REQUIRED';
      details.next = 'Conferir bruto, proveniência e inventário. Apresentar o conceito ao criador antes dos quadros.';
      details.warnings = ['Bruto em disco não equivale a conceito importado ou aprovado. Conferir divergências com a sessão.'];
    }
  }
  return details;
}

function summary(c) {
  const { profile, anchor, ...info } = c;
  return info;
}

function catalog(kind, key, fallback) {
  if (!key) return null;
  if (fallback && !read('catalogs/' + kind + '.json').some(entry => entry.id === key))
    return { ...fallback, status:'OUTSIDE_CATALOG' };
  return catalogEntry(kind,key);
}

function related(row, race, job) {
  if (!row.race && !row.job) return true;
  if (row.kind === 'job-rule') return row.job === job;
  if (row.kind === 'race-rule') return row.race === race;
  return !!((race && row.race === race) || (job && row.job === job));
}

export function context(options, db = documents()) {
  const name = options.character ?? options.id;
  const c = name ? findCharacter(db, name) : null;
  const race = catalog('races',c?.race ?? options.race,c?.profile?.race);
  const job = catalog('jobs',c?.job ?? options.job,c?.profile?.job);
  const version = options.version ?? c?.current;
  if (!c && options.version) throw Error('--version exige personagem.');
  const candidates = db.characters.filter(x => (!race || race.id === x.race) && (!job || job.id === x.job));
  const matching = row => (!row.race || row.race === race?.id) && (!row.job || row.job === job?.id);
  const anchor = read('config/golden-lineup.json').calibrationPolicy.soleApprovedCharacterAnchorId;
  const references = [{ role: 'estilo', path: read('config/style.json').anchor, packageId: anchor,
    status: db.anchors[anchor].styleReferenceApproval.status }, ...db.index.references.filter(matching)];
  const constraints = ['AGENTS.md','docs/PIXEL_HERE_WORKFLOW.md','docs/WORKFLOW.md','docs/RECIPES.md',
    'docs/ARTISTIC_QUALITY_GATES.md','config/golden-lineup.json','config/frozen-anchors.json',
    'config/master-materials.json','references/tacticsrpg/Docs/Art/VISUAL_GUARDRAILS.md',
    'references/tacticsrpg/Docs/Art/VISUAL_GUARDRAILS_EXTENDED_DOMAINS.md',
    'references/tacticsrpg/Docs/Art/AUDITORIA_ANTI_AI_SLOP_PERSONAGENS.md'];
  const shared = db.records.filter(r => ['race-rule','job-rule','lesson','anatomy','motion'].includes(r.kind));
  const lessons = [...db.lessons,...shared].filter(l => related(l,race?.id,job?.id)).map(lesson);
  const records = db.records.filter(r => c ? r.character === c.id && r.version === version :
    (!race || r.race === race.id) && (!job || r.job === job.id));
  const production = c && versionDetails(c, version);
  const latest = records.filter(r => r.kind === 'pending').at(-1);
  if (production && latest) production.recordedFollowUp = latest;
  if (production) production.engineHistory = records.filter(r => r.kind === 'pixel-here');
  const candidatesInfo = candidates.map(item => {
    if (c) return summary(item);
    const {lastGate,stage,pending,status,next,sources} = versionDetails(item,item.current);
    return {...summary(item),lastGate,stage,pending,status,next,sources};
  });
  return { schemaVersion: 1, root: ROOT, character: c && summary(c), race, job,
    styleProfiles: profileLinks(race?.id,job?.id,c?.id,version),
    production, candidates: candidatesInfo,
    recipes: { race: race && recipes('races', race.id), job: job && recipes('jobs', job.id) },
    references: references.map(reference), constraints, rules: db.index.rules.filter(matching),
    lessons, records };
}

function append(record) {
  const event = { ...record, schemaVersion: 1, at: now(), id: randomUUID() };
  const folder = local(home + '/events');
  fs.mkdirSync(folder, { recursive: true });
  fs.writeFileSync(local(home + '/events/' + event.id + '.json'), JSON.stringify(event, null, 2) + '\n', {flag:'wx'});
  return event;
}

function required(o, ...fields) {
  for (const key of fields) if (!o[key]?.trim()) throw Error('Informe --' + key);
}

function conflict(scope, rule, hard = false) {
  return { ...scope, ...rule, status: hard ? 'BLOCKED' : 'CONFIRMATION_REQUIRED',
    question: hard ? null : 'O pedido contraria o padrão indicado. Confirma esta exceção somente para o escopo informado?',
    token: hard ? null : hash(JSON.stringify([scope,rule,sha(rule.source)])) };
}

const operations = ['new','outfit','refresh-base','prepare','import','review','editor-apply','recipe-save',
  'recipe-review','export','stage-quarantine','promotion'];

function assess(operation, o, db) {
  if (!operations.includes(operation)) throw Error('Operação de produção desconhecida.');
  let name = o.character ?? o.id;
  let version = o.version;
  let contract;
  if (operation === 'stage-quarantine') {
    required(o,'build','target');
    contract = readJSON(path.resolve(ROOT,o.build,'unity-handoff-contract.json'));
    name = contract.characterId;
    version = contract.build;
  }
  if (operation === 'recipe-save') name = o.from;
  if (operation === 'recipe-review') {
    if (!['races','jobs'].includes(o.kind)) throw Error('--kind races|jobs');
    name = read('recipes/' + o.kind + '/' + id(o.name) + '.candidate.json').sourceCharacter;
  }
  const fresh = ['new','outfit'].includes(operation);
  const c = fresh ? null : findCharacter(db,name);
  const parent = operation === 'outfit' ? findCharacter(db,o.from) : null;
  const race = c?.race ?? parent?.race ?? catalogEntry('races',o.race).id;
  const job = c?.job ?? catalogEntry('jobs',o.job).id;
  if (fresh && version && version !== 'working') throw Error('Uma ficha nova começa em working.');
  const scope = { character: c?.id ?? id(name), race, job, version: version ?? c?.current ?? 'working',
    operation, stage: operation === 'prepare' ? o.purpose ?? 'concept' : o.gate ?? o.kind ?? o.stage ?? operation,
    change: o.change?.trim() ?? '', parent: parent?.id, state:o.state, slot:o.slot, provider:o.provider,
    packageHash:contract?.packageTreeSha256, target:contract && path.resolve(o.target), reference:o.ref };
  if (c && !contract && !c.versions.includes(scope.version)) throw Error('Versão desconhecida.');
  const blocked = (key,source,impact,alternative) => conflict(scope,{rule:key,source,impact,alternative},true);
  if (/^(a4|antigravity4)$/.test(normalize(o.provider ?? '')) || o.provider === 'antigravity_antigravity_4')
    return blocked('A4','AGENTS.md','A4 é proibida inclusive na recuperação de cota.','Preservar guias e usar instância permitida.');
  if (operation === 'promotion') return blocked('unity-boundary','docs/UNITY.md',
    'A fábrica não promove. Verificar quarentena, decisão 6/6 e Gate 3 no Unity.',
    'Conferir o contrato e o registro de promoção no projeto do jogo.');
  if (contract) {
    const target = path.resolve(o.target);
    const game = path.resolve(ROOT,'../TacticsRPG');
    const assets = path.join(game,'Assets');
    const inDir = (base,p) => { const rel = path.relative(base,p); return !path.isAbsolute(rel) && !rel.startsWith('..'); };
    if (inDir(game,target) && (!inDir(path.join(assets,'Art/Quarantine'),target) ||
      path.dirname(target).toLowerCase() !== path.join(assets,'Art/Quarantine').toLowerCase()))
      return blocked('unity-boundary','docs/UNITY.md','Destino fora da quarentena isolada.','Usar Assets/Art/Quarantine/<Id>.');
    if (['characters','references','memory',...Object.values(db.anchors).map(a=>a.stagingRoot)].some(d=>inDir(local(d),target)))
      return blocked('protected-source','AGENTS.md','O destino sobrescreveria fontes ou entregas preservadas.','Usar quarentena separada.');
    if (contract.guardrailsSummary?.FAIL > 0)
      return blocked('strict','AGENTS.md','Há falhas técnicas no pacote.','Corrigir o pacote e repetir a auditoria.');
    if (c.profile && !c.anchor && !contract.legacyFixture &&
       (!approval(c.profile,local('characters/'+c.id),'consistency') ||
        contract.provenanceSummary?.sourceDigest !== digest(c.profile,local('characters/'+c.id),'consistency')))
      return blocked('stale-build','docs/WORKFLOW.md','O build não corresponde à revisão vigente.','Revisar consistência e exportar novamente.');
  }
  if (c?.blocked || parent?.blocked || isLevel3Reference(o.ref))
    return blocked('level-3','docs/ART_LIBRARY_NOTES.json','Referencia Nivel 3 bloqueada para producao.','Usar a âncora de estilo vigente.');
  if (c?.anchor && ['import','editor-apply','refresh-base','export'].includes(operation))
    return blocked('frozen','config/frozen-anchors.json','A âncora é congelada por hash.','Abrir um novo ID de produção.');
  if (c?.profile && ((operation === 'prepare' && !['concept','outfit'].includes(scope.stage)) ||
      (operation === 'import' && o.kind === 'sprite') || operation === 'export') &&
      !approval(c.profile,local('characters/' + c.id),'concept'))
    return blocked('concept','docs/WORKFLOW.md','Gate de conceito ausente ou desatualizado.','Revisar o conceito com o criador antes de produzir sprites.');
  if (!o.deviation) {
    if (o.change) throw Error('Declare a regra com --deviation.');
    return { ...scope, status:'NO_DECLARED_CONFLICT', rules:db.index.rules.filter(r=>!r.race || r.race===race) };
  }
  required(o,'change');
  const rule = db.index.rules.find(r => r.id === o.deviation && (!r.race || r.race === race));
  if (!rule) throw Error('Regra desconhecida ou fora do escopo.');
  const result = conflict(scope,rule);
  const last = db.records.filter(r => r.kind === 'exception' && r.token === result.token).at(-1);
  if (last?.decision === 'confirmed') return { ...result, status:'CONFIRMED_FOR_SCOPE', event:last.id };
  return result;
}

export function beforeOperation(command, options) {
  if (!operations.includes(command)) return;
  const db = documents();
  const result = assess(command,{...options,character:options.id},db);
  if (['BLOCKED','CONFIRMATION_REQUIRED'].includes(result.status)) throw Error(JSON.stringify(result));
  // Load the same catalog, verified recipes, decisions and lessons used by resume.
  const query = ['new','outfit'].includes(command) ? {race:result.race,job:result.job} : {character:result.character};
  if (query.character && db.characters.find(c=>c.id===result.character)?.versions.includes(result.version)) query.version=result.version;
  const ctx = context(query,db);
  if (ctx.production?.status === 'ARTISTIC_REVISION_REQUIRED' && ['export','stage-quarantine'].includes(command))
    throw Error('Revisão artística pendente em reviews.json. Corrigir e revisar antes da entrega.');
}

export const memoryCommands = ['context','production-status','production-resume','lessons-search',
  'memory-add','conflict-check','exception-record'];

export function memoryCommand(command, o) {
  const db = documents();
  if (command === 'conflict-check' || command === 'exception-record') {
    const result = assess(o.operation,o,db);
    if (command === 'conflict-check') return result;
    required(o,'confirm','reviewer','evidence');
    if (!['confirmed','rejected'].includes(o.decision) || !result.token || o.confirm !== result.token)
      throw Error('Decisão ou escopo inválido. Repita conflict-check e consulte o criador.');
    const { status, question, id:rule, ...scope } = result;
    return append({ ...scope, rule, kind:'exception', decision:o.decision, reviewer:o.reviewer,
      evidence:o.evidence, attestation:'Declaração do operador. Não autentica o criador nem aprova arte.' });
  }
  if (command === 'lessons-search') {
    const c = o.character ? findCharacter(db,o.character) : null;
    const race = c?.race ?? (o.race && catalogEntry('races',o.race).id);
    const job = c?.job ?? (o.job && catalogEntry('jobs',o.job).id);
    const query = normalize(o.query ?? '');
    return [...db.lessons,...db.records].filter(r =>
      (!c || r.character === c.id || !r.character) && (!race || !r.race || r.race === race) &&
      (!job || !r.job || r.job === job) && (!o.version || r.version === o.version) &&
      (!o.confidence || r.confidence === o.confidence) && (!o.kind || r.kind === o.kind) &&
      normalize(JSON.stringify(r)).includes(query)).map(r => r.kind === 'exception' ? r : lesson(r));
  }
  if (command === 'production-status' && !o.character && !o.id) {
    return db.characters.map(c => {
      const {version,lastGate,stage,pending,status,next} = versionDetails(c,c.current);
      return {character:c.id,version,lastGate,stage,pending,status,next};
    });
  }
  if (!o.character && !o.id && !(command === 'context' && (o.race || o.job))) throw Error('Informe --character, --race ou --job.');
  const ctx = context(o,db);
  if (command === 'memory-add') {
    required(o,'kind','confidence','text','source');
    if (!['decision','rejection','problem','correction','anatomy','motion','race-rule','job-rule','pending','pixel-here','lesson'].includes(o.kind) ||
        !['confirmed','fact','recommendation','hypothesis'].includes(o.confidence)) throw Error('Tipo ou confiança inválidos.');
    if (!fs.statSync(local(o.source)).isFile()) throw Error('Exige arquivo de evidência local.');
    return append({ character:ctx.character.id, version:ctx.production.version, race:ctx.race.id, job:ctx.job.id,
      kind:o.kind, confidence:o.confidence, text:o.text, source:relative(local(o.source)), sourceSha256:sha(o.source),
      stage:o.stage, next:o.next, engineVersion:o['engine-version'], capabilities:o.capabilities?.split(',') });
  }
  return ctx;
}
