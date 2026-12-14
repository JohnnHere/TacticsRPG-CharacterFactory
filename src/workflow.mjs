import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {
  ROOT, DIRECTIONS, now, json, write, readJSON, hash, slash, charDir, loadCharacter,
  catalogEntry, expectedSlots, approval, digest, inside, escapeHTML, pngFiles,
  isActiveProductionProfile, buildActiveProductionProfile, assertNotLevel3Reference,
} from './core.mjs';
import { decode, contactSheet, validate } from './images.mjs';
import { activeRecipe } from './recipes.mjs';
import { context } from './memory.mjs';
import { auditGuardrails } from './guardrails.mjs';

export function buildDefaultIdentityProof(race, job, parent = null) {
  return {
    belongsToGameStyle: [
      'Proporcao 5,0-5,5 cabecas adulto (4,0-4,5 apenas Pequeno; <=3,5 chibi proibido)',
      'Contorno externo 1px #0C0F12 fechado (>=95%), alfa binario 0/255',
      'Luz fixa topo-esquerda ~45° em espaco de tela nas 4 vistas (sem flipX)',
      'Clusters >=2x2 px, attack-only-v1, idle-balanced-v1 (400/450/500/450/400 ms)',
    ],
    belongsToIndividual: parent ? structuredClone(parent.spec.identityProof1x?.belongsToIndividual ?? `Individuo ${parent.spec.id} (${race.name})`) : 'TBD — definir rosto, porte, pele racial e postura do individuo',
    belongsToJob: `TBD — definir silhueta de ${job.name} legivel a 1x sem arma (massa dominante e espaco negativo)`,
    belongsToEquipment: 'Assets de arma independentes (Weapons/*.png 96x96 + clipes Attack* 256x256 apenas em visibleInterval)',
    dominantHand: parent ? (parent.spec.identityProof1x?.dominantHand ?? parent.spec.appearance?.dominantHand ?? 'TBD') : 'TBD',
    localizedAsymmetries: parent ? structuredClone(parent.spec.identityProof1x?.localizedAsymmetries ?? []) : [],
    unarmedDistinguishingSignals: [],
    closestLibraryCandidate: {
      id: 'orc-v1',
      reason: 'TBD — indicar qual candidato da biblioteca mais se parece com este personagem',
      differentiationAt1x: 'TBD — explicar como distinguir em silhueta preta, valores e cor a 1x',
    },
    outfitPreservation: parent ? {
      baseCharacterId: parent.spec.id,
      preserveSignals: ['rosto e expressao', 'proporcao e altura corporal', 'rampa de pele racial', 'mao dominante e assimetrias fisicas'],
    } : null,
    materialRamps: {
      sharedMasterPaletteVersion: 'tacticsrpg-master-materials-v1',
      sharedRampsUsed: ['ink', 'darkIron', 'leather'],
      declaredIndividualOverrides: [],
    },
    symmetricPoseJustification: null,
  };
}

export function assertIdentityProofReadyForProduction(spec) {
  if (!isActiveProductionProfile(spec.profile)) return;
  const p = spec.identityProof1x;
  const missing = [];
  const isTbd = v => !v || (typeof v === 'string' && (!v.trim() || /\bTBD\b/i.test(v)));
  if (!p) throw Error('Prova de Identidade 1x ausente em character.json (identityProof1x).');
  if (isTbd(p.belongsToIndividual)) missing.push('identityProof1x.belongsToIndividual');
  if (isTbd(p.belongsToJob)) missing.push('identityProof1x.belongsToJob');
  if (isTbd(p.dominantHand)) missing.push('identityProof1x.dominantHand');
  if (!Array.isArray(p.localizedAsymmetries) || p.localizedAsymmetries.length < 1 || p.localizedAsymmetries.some(isTbd)) {
    missing.push('identityProof1x.localizedAsymmetries (>= 1 assimetria localizada)');
  }
  if (!Array.isArray(p.unarmedDistinguishingSignals) || p.unarmedDistinguishingSignals.length < 2 || p.unarmedDistinguishingSignals.some(isTbd)) {
    missing.push('identityProof1x.unarmedDistinguishingSignals (>= 2 sinais que sobrevivem sem cor e sem arma a 1x)');
  }
  if (!p.closestLibraryCandidate || isTbd(p.closestLibraryCandidate.id) || isTbd(p.closestLibraryCandidate.differentiationAt1x)) {
    missing.push('identityProof1x.closestLibraryCandidate.{id, differentiationAt1x}');
  }
  if (spec.derivedFrom && (!p.outfitPreservation || !Array.isArray(p.outfitPreservation.preserveSignals) || !p.outfitPreservation.preserveSignals.length)) {
    missing.push('identityProof1x.outfitPreservation.preserveSignals');
  }
  if (missing.length) {
    throw Error(`Prova de Identidade 1x incompleta antes da base de producao. Preencha em character.json: ${missing.join(', ')}.`);
  }
}

export function assertCalibrationCategoryAllowed(spec, stagePurpose) {
  if (!isActiveProductionProfile(spec.profile)) return;
  if (stagePurpose === 'concept' || stagePurpose === 'outfit') return;
  const lineupCfg = readJSON(path.join(ROOT, 'config/golden-lineup.json'));
  const slotId = spec.profile.triadSlotId;
  const slot = lineupCfg.triadSlots.find(s => s.slotId === slotId);
  if (!slot || slot.status === 'ACTIVE_ANCHOR') return;

  // Pending category: authorize ONLY a single designated calibration pilot; block batch production until anchor accepted!
  const isPilot = spec.calibrationPilot === true;
  if (!isPilot) {
    throw Error(`Categoria '${slot.bodyCategory}' (${slot.slotId}) esta PENDING_CALIBRATION na Triade: producao em lote bloqueada ate o aceite da ancora. Para autorizar o unico piloto de calibracao da categoria, crie com --calibration-pilot.`);
  }
  // Verify no OTHER active calibration pilot already holds this pending slot
  if (slot.activeCalibrationPilotId && slot.activeCalibrationPilotId !== spec.id) {
    throw Error(`Categoria '${slot.bodyCategory}' ja possui piloto de calibracao ativo (${slot.activeCalibrationPilotId}). Aguarde o aceite da ancora antes de iniciar outro personagem.`);
  }
  const charsRoot = path.join(ROOT, 'characters');
  if (fs.existsSync(charsRoot)) {
    for (const ent of fs.readdirSync(charsRoot, { withFileTypes: true })) {
      if (!ent.isDirectory() || ent.name === spec.id) continue;
      const cj = path.join(charsRoot, ent.name, 'character.json');
      if (!fs.existsSync(cj)) continue;
      try {
        const other = readJSON(cj);
        if (other.calibrationPilot === true && other.profile?.triadSlotId === slotId && other.status !== 'archived' && other.status !== 'rejected') {
          throw Error(`Categoria '${slot.bodyCategory}' ja possui piloto de calibracao ativo (${other.id}). Producao em lote bloqueada ate o aceite da ancora pelo criador.`);
        }
      } catch (e) {
        if (/piloto de calibracao/.test(e.message)) throw e;
      }
    }
  }
}

export function assertNoOpenArtisticRevision(dir) {
  const revPath = path.join(dir, 'reviews.json');
  if (!fs.existsSync(revPath)) return;
  const reviews = readJSON(revPath);
  const latestByGate = new Map();
  for (const r of reviews) latestByGate.set(r.gate, r);
  const open = [...latestByGate.entries()].filter(([, r]) => r.decision === 'changes_requested');
  if (open.length) {
    const desc = open.map(([g, r]) => `${g}: ${r.evidence}`).join('; ');
    throw Error(`ARTISTIC_REVISION_REQUIRED aberto — pare na quebra e corrija o mestre antes de propagar (${desc}).`);
  }
}

export function createCharacter(name, raceName, jobName, from, options = {}) {
  const dir = charDir(name);
  if (fs.existsSync(dir)) throw Error('ID ja existe. Use outro ID; arquivos existentes sao preservados.');
  if (from) assertNotLevel3Reference(from, 'anchor');
  const race = catalogEntry('races', raceName), job = catalogEntry('jobs', jobName), style = readJSON(path.join(ROOT, 'config/style.json'));
  const parent = from ? loadCharacter(from) : null;
  if (parent && (parent.spec.guardrailsTriage?.level === 3 || parent.spec.status === 'reference_only')) {
    throw Error(`Personagem origem '${from}' e referencia historica bloqueada; nao pode originar variante de producao.`);
  }
  const jobRecipe = activeRecipe('jobs', job.id), raceRecipe = parent?.spec.styleRecipes?.find(r => r.kind === 'races') ?? activeRecipe('races', race.id);
  if (parent && parent.spec.race.id !== race.id) throw Error('Variante de roupa preserva raca. Crie outro personagem para outra raca.');

  const profileMode = options.profileMode ?? (parent ? (isActiveProductionProfile(parent.spec.profile) ? 'active' : 'legacy') : 'active');
  if (!['active', 'legacy'].includes(profileMode)) throw Error('--profile deve ser active ou legacy.');
  const weaponVariants = options.weaponVariants ?? [];
  const profile = profileMode === 'legacy'
    ? structuredClone(parent?.spec.profile ?? style.baselineProfile)
    : (parent && isActiveProductionProfile(parent.spec.profile)
        ? structuredClone(parent.spec.profile)
        : buildActiveProductionProfile(name, race, { weaponVariants, walkMode: options.walkMode ?? 'asymmetric' }));

  // Update filePrefix for outfit variant so slots belong cleanly to new character ID
  if (parent && isActiveProductionProfile(profile)) {
    const oldPrefix = parent.spec.id.replaceAll('-', '_');
    const newPrefix = name.replaceAll('-', '_');
    for (const c of Object.values(profile.clips ?? {})) {
      if (c.filePrefix?.startsWith(oldPrefix)) c.filePrefix = newPrefix + c.filePrefix.slice(oldPrefix.length);
    }
  }

  const runtimeVisualId = options.runtimeVisualId ?? name.split(/[-_]/).map(w => w ? w[0].toUpperCase() + w.slice(1) : '').join('');

  const spec = {
    schemaVersion: 1,
    id: name,
    runtimeVisualId,
    identityId: parent?.spec.identityId ?? crypto.randomUUID(),
    name,
    status: 'candidate',
    calibrationPilot: Boolean(options.calibrationPilot),
    createdAt: now(),
    styleId: style.id,
    race: { id: race.id, name: race.name, bodyProfile: race.bodyProfile },
    job: { id: job.id, name: job.name },
    role: 'TBD',
    culture: 'TBD',
    faction: 'TBD',
    form: 'base',
    appearance: parent ? structuredClone(parent.spec.appearance) : {
      face: 'TBD', ageImpression: 'TBD', body: 'TBD', palette: [], dominantHand: 'TBD', asymmetries: [],
      lighting: 'Topo-esquerda ~45° em espaco de tela (fixo nas 4 vistas; ver Docs/Art/VISUAL_GUARDRAILS.md).',
    },
    outfit: jobRecipe?.outfit ? structuredClone(jobRecipe.outfit) : {
      id: job.id + '-candidate',
      description: 'TBD — definir silhueta e materiais de classe; personagem base sem arma, asset de arma separado; sem receita visual aprovada.',
      silhouette: 'TBD', palette: [], materials: [], equipmentMode: 'weapon-independent-base',
      weapon: 'TBD — asset separado, sem desenho no corpo base',
    },
    identityProof1x: buildDefaultIdentityProof(race, job, parent),
    styleRecipes: [raceRecipe, jobRecipe].filter(Boolean),
    profile,
    references: [
      { path: style.anchor, role: 'active-visual-reference' },
      ...(parent ? [{ character: from, role: 'same-individual-body-and-face', sourceDigest: digest(parent.spec, parent.dir, 'concept') }] : []),
    ],
    derivedFrom: parent ? {
      character: from, purpose: 'outfit-variant',
      mustPreserve: ['identityId', 'race', 'appearance', 'identityProof1x.outfitPreservation'],
      conceptApprovalAtCreation: !!approval(parent.spec, parent.dir, 'concept'),
    } : null,
    reuseAssessment: [
      { component: 'rendering/reference contract', category: 'REUSE_DIRECT', evidence: 'Docs/ART_DIRECTION.md + OrcWarrior (orc-v1.guardrails-v11)', adaptation: 'Aplicar ao novo corpo; revisar em escala de jogo 1x.' },
      { component: 'race anatomy/face', category: parent ? 'REUSE_ADAPTED' : 'CREATE_NEW', evidence: parent ? from : 'RACES.md fornece perfil corporal, sem modelo racial aprovado.', adaptation: 'TBD', artRisk: 'TBD', technicalRisk: 'Validar canvas/escala/groundY', dependencies: [], validation: 'NOT_RUN', productionImpact: 'TBD' },
      { component: 'job outfit', category: 'CREATE_NEW', evidence: job.source, adaptation: 'TBD', artRisk: 'Identidade de classe deve permanecer a 1x sem arma.', technicalRisk: 'Camadas reais no .aseprite por vista/quadro', dependencies: [], validation: 'NOT_RUN', productionImpact: 'TBD' },
      { component: 'Unity registration', category: 'REQUIRES_EXTENSION', evidence: 'UnitVisuals suporta ID visual explicito + entrada obrigatoria por Assets/Art/Quarantine/.', adaptation: 'Registrar runtimeVisualId explicito em UnitVisuals apos Gate 3.', validation: 'NOT_RUN' },
    ],
  };

  if (!parent) assertCalibrationCategoryAllowed(spec, 'new');

  json(path.join(dir, 'character.json'), spec);
  for (const p of ['concepts', 'source/aseprite', 'source/layers', 'sprites', 'handoff', 'reports']) fs.mkdirSync(path.join(dir, p), { recursive: true });
  json(path.join(dir, 'assets.json'), []);
  if (profileMode !== 'legacy') json(path.join(dir, 'source/training-pairs.json'), {schemaVersion:1,frames:[]});
  json(path.join(dir, 'reviews.json'), []);
  if (profileMode === 'legacy') {
    json(path.join(dir, 'source/layers.example.json'), { schemaVersion: 1, frames: [{ slot: `${name.replaceAll('-', '_')}_mvp1_static_128.png`, layers: ['body_front_r.png', 'outfit_front_r.png'] }], note: 'Fixture legada 97 slots. Proibida para arte final de producao.' });
  }
  prepare(name, parent ? 'outfit' : 'concept');
  return spec;
}

export function prepare(name, purpose = 'concept', state = 'Idle') {
  if (!['concept', 'base', 'directions', 'representative', 'animation', 'outfit'].includes(purpose)) {
    throw Error('purpose: concept, outfit, base, directions, representative ou animation.');
  }
  const { dir, spec } = loadCharacter(name), style = readJSON(path.join(ROOT, 'config/style.json'));
  const activeMode = isActiveProductionProfile(spec.profile);
  const validStates = activeMode ? Object.keys(spec.profile.clips) : Object.keys(spec.profile.counts);
  if (!validStates.includes(state)) throw Error(`Estado '${state}' fora do perfil (${validStates.join(', ')}).`);

  if (purpose !== 'concept' && purpose !== 'outfit') {
    if (!approval(spec, dir, 'concept')) throw Error('Gate 1 pendente: registre a aprovacao explicita do conceito antes de solicitar sprites.');
    assertIdentityProofReadyForProduction(spec);
    assertCalibrationCategoryAllowed(spec, purpose);
    assertNoOpenArtisticRevision(dir);
  }
  if (purpose === 'directions' && activeMode) {
    const baseMissing = expectedSlots(spec, 'base').filter(s => !fs.existsSync(path.join(dir, 'sprites', s)));
    if (baseMissing.length) throw Error(`Produza e valide a base nativa front_r (${baseMissing[0]}) antes de expandir para 4 vistas.`);
  }
  if (purpose === 'representative') {
    const missing = expectedSlots(spec, 'directions').filter(s => !fs.existsSync(path.join(dir, 'sprites', s)));
    if (missing.length) throw Error('Validar as 4 vistas antes do clipe representativo.');
    if (validate(spec, dir, 'directions').summary.FAIL || !approval(spec, dir, 'base')) {
      throw Error('Quatro vistas exigem validacao e revisao humana valida (review --gate base) antes do clipe representativo.');
    }
  }
  if (purpose === 'animation') {
    const missing = expectedSlots(spec, 'directions').filter(s => !fs.existsSync(path.join(dir, 'sprites', s)));
    if (missing.length) throw Error('Validar base/vistas antes das animacoes.');
    if (validate(spec, dir, 'directions').summary.FAIL || !approval(spec, dir, 'base')) {
      throw Error('Base/vistas exigem validacao e revisao humana valida (review --gate base) antes das animacoes.');
    }
    if (activeMode && !approval(spec, dir, 'representative')) {
      throw Error('Etapa intermediaria pendente: valide e aprove um clipe representativo a 1x (review --gate representative) antes da expansao em lote.');
    }
  }

  const job = catalogEntry('jobs', spec.job.id), race = catalogEntry('races', spec.race.id);
  const idleStandard = readJSON(path.join(ROOT, 'config/idle-art-standard-v1.json'));
  const parent = spec.derivedFrom ? loadCharacter(spec.derivedFrom.character) : null;
  const refs = [
    { path: style.anchor, role: style.anchorRole },
    ...(spec.styleRecipes ?? []).flatMap(r => r.images),
    ...pngFiles(path.join(dir, 'concepts')).map(p => ({ path: slash(path.relative(ROOT, p)), role: 'Conceito deste personagem; conferir reviews.json para aprovacao.' })),
    ...(parent ? pngFiles(path.join(parent.dir, 'concepts')).map(p => ({ path: slash(path.relative(ROOT, p)), role: 'Preservar identidade do individuo base; conferir aprovacao antes de usar como verdade.' })) : []),
  ];
  for (const r of refs) assertNotLevel3Reference(r.path, r.role);

  const instruction = spec.status === 'reference_only'
    ? 'Consultar como referencia historica somente leitura. Para criar arte nova, abrir outro ID de personagem.'
    : purpose === 'concept' || purpose === 'outfit'
      ? 'Criar candidato de conceito 2D para aprovacao e preencher identityProof1x; nao produzir lote de sprites/animacoes finais nesta etapa.'
      : purpose === 'base'
        ? `Produzir UMA base estatica nativa front_r (${spec.profile.width}x${spec.profile.height}, groundY=${spec.profile.groundY}) no Aseprite (.aseprite mestre).`
        : purpose === 'directions'
          ? `Produzir as quatro vistas ${DIRECTIONS.join(', ')} individualmente no Aseprite (sem flipX nem mascara espelhada com nova luz; anatomia dorsal real em back_*).`
          : purpose === 'representative'
            ? `Produzir pose-chave e UM clipe representativo em front_r (${state}) no Aseprite com duracoes reais e revisar a 1x antes de expandir o lote.`
            : `Expandir por lote revisado o estado ${state} nas 4 vistas mantendo .aseprite multicamada, duracoes reais e layers-off limpo. Pare na primeira quebra para corrigir o mestre.`;

  const sourceFiles = [
    'Docs/ART_DIRECTION.md', 'Docs/Art/VISUAL_GUARDRAILS.md', 'Docs/Art/VISUAL_GUARDRAILS_EXTENDED_DOMAINS.md',
    'Docs/GameDesign/DESIGN_DECISIONS.md', 'Docs/GameDesign/RACES.md', 'Docs/GameDesign/JOB_CATALOG.md',
    'Docs/GameDesign/JOB_ACCESS_RULES.md', 'Docs/Art/CHARACTER_PIPELINE.md', 'Docs/Art/Characters/CHARACTER_TEMPLATE.md',
    'Docs/Art/Characters/ORC_WARRIOR_MVP.md', '.agents/skills/character-art-design/SKILL.md',
    '.agents/skills/character-art-design/references/design-and-reuse.md', '.agents/skills/character-art-design/references/production.md',
  ];
  const continuityFile = path.join(dir, 'continuity.json');
  const continuity = fs.existsSync(continuityFile) ? readJSON(continuityFile) : null;
  const promptSpec = continuity?.materials
    ? { ...spec, outfit: { ...spec.outfit, materials: continuity.materials } }
    : spec;
  const instructions = `# Pedido de criacao — ${spec.id}\n\nEtapa: ${purpose}. ${instruction}\n\nLeia AGENTS.md e os documentos apontados em handoff.json. Abra e observe as imagens antes de gerar.\n\n## Identidade e fontes\n\nRaca: ${race.name}; perfil documentado: ${race.bodyProfile}; fantasia: ${race.fantasy}.\nJob: ${job.name}; papel: ${job.role}. Afinidades sao contexto, sem bloqueio racial.\nPerfil ativo: ${spec.profile.schema ?? 'legacy-97-v1'}. Ficha completa: character.json anexado. Campos TBD sao lacunas/propostas, nunca fatos aprovados.\n\n${style.principles.map(x => '- ' + x).join('\n')}\n\n${spec.derivedFrom ? `Variante do MESMO individuo ${spec.derivedFrom.character}. Preservar rosto, anatomia, tracos, rampa de pele, mao dominante e assimetrias declaradas em identityProof1x.outfitPreservation.\n` : ''}OrcWarrior (orc-v1.guardrails-v11) e a UNICA ancora de personagem aprovada pelo criador como referencia de estilo visual; nao copiar anatomia, pele verde ou armadura Orc. Referencias Nivel 3 (01, 02, 06, 08, 09) sao proibidas como ancoras.\n\n## GUARDRAILS VISUAIS OBRIGATORIOS\n\nSiga rigorosamente references/tacticsrpg/Docs/Art/VISUAL_GUARDRAILS.md: Contrato de Unicidade (5,0-5,5 cabecas adulto; 4,0-4,5 apenas Pequeno; luz fixa topo-esquerda ~45° nas 4 vistas; contorno 1px #0C0F12 fechado >=95%; alfa binario 0/255; groundY=126 em 128x128 e groundY=190 em 256x256 com bodyOffset [64,64]), Prova de Identidade a 1x, Paleta Mestre de Materiais (config/master-materials.gpl / .json; declarar qualquer override na ficha), \`node src/cli.mjs guardrails-check --mode strict\` (0 FAIL) e \`node src/cli.mjs lineup\` para o Gate Binario 6/6 sobre Proving Grounds.\n\n## Autoria obrigatoria no Aseprite\n\nDecisao expressa do criador em 2026-10-22: TODA a producao de arte deve acontecer no Aseprite (tanto na rota PixelLab + Aseprite quanto na rota Aseprite sozinho), incluindo conceitos, sprites, poses, animacoes e acabamento. A fonte .aseprite editavel com camadas reais (weaponBack -> body -> weaponFront -> handFront em ataques armados) e duracoes reais e o arquivo mestre; PNGs sao derivados. Nunca achatar clipes armados nem gravar 100 ms uniforme quando o manifesto exige outra cadencia.\nNao usar image_gen ou composicao raster Node (compose legado) para arte final de producao. Usar --batch --noinapp com tmp/aseprite-batch-profile.\n\n## PADRAO FIXO OBRIGATORIO DE IDLE\n\nTodos os personagens novos e variantes devem seguir docs/IDLE_ART_STANDARD.md e config/idle-art-standard-v1.json (idle-balanced-v1): 5 fases 400/450/500/450/400 ms (2200 ms), intensidade ~2 px na cabeca em 128x128.\n\n## Fluxo obrigatorio por etapas\n\n1. Conceito aprovado (Gate 1) + Prova de Identidade 1x preenchida.\n2. Base nativa front_r (1 imagem).\n3. Quatro vistas revisadas (Gate base).\n4. Pose-chave e 1 clipe representativo a 1x (Gate representative).\n5. Expansao por lote (parando na primeira quebra) -> Gate consistency -> export -> Assets/Art/Quarantine/ -> Gate 3.\n\n## Ficha resolvida\n\n\`\`\`json\n${JSON.stringify(promptSpec, null, 2)}\n\`\`\`\n`;

  const orcStandard = race.id === 'orc' ? 'docs/ORC_VISUAL_STANDARD.md' : null;
  const guidance = orcStandard ? fs.readFileSync(path.join(ROOT, orcStandard), 'utf8') : '';
  const memory = context({character:name});
  json(path.join(dir, 'handoff/production-context.json'), memory);
  const reminder = 'Consulte production-context.json e atualize com node src/cli.mjs production-resume --character ' + name + ' antes de produzir.';
  const identity = continuity ? continuity.instruction + ' Referência em ' + continuity.reference + '\n\n' : '';
  write(path.join(dir, 'handoff/prompt.md'), reminder + '\n\n' + identity + instructions + guidance);
  const allDocs = sourceFiles.map(p => ({ path: `references/tacticsrpg/${p}`, sha256: hash(fs.readFileSync(path.join(ROOT, 'references/tacticsrpg', p))) }));
  if (orcStandard) allDocs.push({ path: orcStandard, sha256: hash(guidance) });
  if (continuity) allDocs.push({ path: slash(path.relative(ROOT, continuityFile)), sha256: hash(fs.readFileSync(continuityFile)) });
  for (const p of ['docs/IDLE_ART_STANDARD.md', 'config/idle-art-standard-v1.json', 'docs/WEAPON_ART_STANDARD.md', 'docs/MAIN_ORC_ONE_HANDED_RESCUE.md', 'config/master-materials.json', 'config/golden-lineup.json', 'config/frozen-anchors.json']) {
    if (fs.existsSync(path.join(ROOT, p))) allDocs.push({ path: p, sha256: hash(fs.readFileSync(path.join(ROOT, p))) });
  }
  json(path.join(dir, 'handoff/handoff.json'), {
    schemaVersion: 2, createdAt: now(), character: slash(path.relative(ROOT, path.join(dir, 'character.json'))),
    purpose, state, profileSchema: spec.profile.schema ?? 'legacy-97-v1',
    idleStandard: { id: idleStandard.id, required: true, contract: 'config/idle-art-standard-v1.json', document: 'docs/IDLE_ART_STANDARD.md', playback: idleStandard.requiredPlayback, exceptionPolicy: idleStandard.exceptionPolicy },
    referenceRoot: 'Caminhos relativos a raiz deste repositorio', images: refs, documents: allDocs, specSha256: hash(JSON.stringify(spec)),
  });
  write(path.join(dir, 'handoff/context.md'), `# Instrucoes da fabrica\n\n${fs.readFileSync(path.join(ROOT, 'AGENTS.md'), 'utf8')}\n\n# Contrato visual derivado\n\n${JSON.stringify(style, null, 2)}\n\n---\n\n` + allDocs.map(d => `# ${d.path}\n\n${fs.readFileSync(path.join(ROOT, d.path), 'utf8')}`).join('\n\n---\n\n'));
  write(path.join(dir, 'brief.md'), `# ${name}\n\n${race.name} / ${job.name} (${spec.profile.schema ?? 'legacy-97-v1'}). Status: ${spec.status}.\n\nPreencha character.json (inclusive identityProof1x) antes de avancar para a base nativa. Pacote para o agente: handoff/prompt.md + handoff/handoff.json + imagens indicadas + handoff/context.md.\n`);
  return { package: slash(path.relative(ROOT, path.join(dir, 'handoff'))), purpose, profileSchema: spec.profile.schema ?? 'legacy-97-v1', images: refs.length };
}

export function preview(name) {
  const { dir, spec } = loadCharacter(name);
  const style = readJSON(path.join(ROOT, 'config/style.json'));
  const spriteRoot = path.join(dir, 'sprites');
  const known = expectedSlots(spec).map(s => path.join(spriteRoot, s)).filter(p => fs.existsSync(p));
  const knownSet = new Set(known);
  const images = [path.join(ROOT, style.anchor), ...pngFiles(path.join(dir, 'concepts')), ...known, ...pngFiles(spriteRoot).filter(p => !knownSet.has(p))];
  const rel = p => slash(path.relative(dir, p));
  const cards = images.map(p => `<figure><img src="${escapeHTML(rel(p))}" loading="lazy"><figcaption>${escapeHTML(rel(p))}</figcaption></figure>`).join('\n');

  let motionHtml = '';
  const allSprites = pngFiles(spriteRoot);
  if (allSprites.length >= 2) {
    try {
      const audit = auditGuardrails({ characterId: name, kind: 'auto', spec });
      if (audit.motionChecks?.length) {
        motionHtml = `<section style="margin:16px 0;padding:12px;border:1px solid #444;border-radius:6px;"><h2>Movimento (Contato dos pes & cintilacao)</h2><ul>${audit.motionChecks.map(c => `<li><strong>[${escapeHTML(c.status)}] ${escapeHTML(c.file)} · ${escapeHTML(c.check)}</strong>: ${escapeHTML(c.detail)}</li>`).join('')}</ul></section>`;
      }
    } catch {}
  }

  const idProof = spec.identityProof1x;
  const idHtml = idProof ? `<section style="margin:16px 0;padding:12px;border:1px solid #444;border-radius:6px;"><h2>Prova de Identidade 1x</h2><p><strong>Individuo:</strong> ${escapeHTML(String(idProof.belongsToIndividual))} · <strong>Job:</strong> ${escapeHTML(String(idProof.belongsToJob))} · <strong>Mao dominante:</strong> ${escapeHTML(String(idProof.dominantHand))} · <strong>Assimetrias:</strong> ${escapeHTML((idProof.localizedAsymmetries ?? []).join(', ') || 'TBD')}</p></section>` : '';

  const html = `<!doctype html><html lang="pt-br"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${escapeHTML(name)} — revisao visual</title><style>body{font:16px system-ui;background:#20222a;color:#eee;margin:24px}main{display:flex;flex-wrap:wrap;gap:16px}figure{margin:0;width:288px;padding:12px;border:1px solid #737985;border-radius:8px}img{width:128px;height:128px;object-fit:contain;image-rendering:pixelated;background:repeating-conic-gradient(#666 0 25%,#444 0 50%) 0/16px 16px}body.z2 img{width:256px;height:256px}body.sil img{filter:brightness(0)}body.gray img{filter:grayscale(1)}figcaption{overflow-wrap:anywhere;font-size:13px}button{font:inherit;padding:6px 10px;margin-right:6px}body.light{background:#eee;color:#111}a{color:#87ceff}</style><h1>${escapeHTML(name)}</h1><p>${escapeHTML(spec.race.name)} / ${escapeHTML(spec.job.name)} (${escapeHTML(spec.profile.schema ?? 'legacy-97-v1')}) — referencia de estilo primeiro; conceitos e sprites depois. Aprovacao artistica pendente ate registro explicito.</p><button onclick="document.body.classList.toggle('light')">Fundo claro/escuro</button><button onclick="document.body.classList.toggle('z2')">Alternar 1x / 2x</button><button onclick="document.body.classList.toggle('sil')">Silhueta preta</button><button onclick="document.body.classList.toggle('gray')">Escala de cinza</button>${idHtml}${motionHtml}<main>${cards}</main></html>`;
  write(path.join(dir, 'preview.html'), html);
  contactSheet(images.slice(0, 16), path.join(dir, 'contact-sheet.png'));
  return { html: path.join(dir, 'preview.html'), contactSheet: path.join(dir, 'contact-sheet.png'), images: images.length };
}
