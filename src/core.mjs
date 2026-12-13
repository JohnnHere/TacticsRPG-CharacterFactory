import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const DIRECTIONS = ['back_l', 'back_r', 'front_r', 'front_l'];
export const ALLOWED_WEAPON_FAMILIES = ['Unarmed', 'Sword', 'Axe', 'Bow', 'Spear', 'Staff', 'Dagger', 'Mace', 'Hammer', 'Whip'];
export const BODY_ONLY_STATES = ['Idle', 'Walk', 'AttackUnarmed', 'Hit', 'Defeat'];
export const IDLE_STANDARD_DURATIONS_MS = [400, 450, 500, 450, 400];

export const now = () => new Date().toISOString();
export const hash = data => crypto.createHash('sha256').update(data).digest('hex');
export const readJSON = p => JSON.parse(fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, ''));
export function write(p, data) { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, data); }
export const json = (p, data) => write(p, JSON.stringify(data, null, 2) + '\n');
export const slash = p => p.split(path.sep).join('/');
export const slug = value => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export function id(value) {
  if (typeof value !== 'string' || !/^[a-z][a-z0-9_-]{1,63}$/.test(value)) throw Error('ID: 2-64 caracteres; letra inicial, minusculas, numeros, _ ou -.');
  return value;
}

// Resolve through existing ancestors as well: a symlink must not escape the workspace.
export function inside(root, relative) {
  const base = path.resolve(root), dest = path.resolve(base, relative);
  const isInside = (a, b) => b === a || (!path.relative(a, b).startsWith('..' + path.sep) && path.relative(a, b) !== '..' && !path.isAbsolute(path.relative(a, b)));
  if (!isInside(base, dest)) throw Error(`Caminho fora do pacote: ${relative}`);
  if (fs.existsSync(base)) {
    const realBase = fs.realpathSync(base);
    let ancestor = dest;
    while (!fs.existsSync(ancestor)) ancestor = path.dirname(ancestor);
    if (isInside(base, ancestor) && !isInside(realBase, fs.realpathSync(ancestor))) throw Error('Link simbolico fora do pacote.');
  }
  return dest;
}

export function files(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => {
    if (e.isSymbolicLink()) throw Error(`Link simbolico nao permitido: ${e.name}`);
    const p = path.join(dir, e.name);
    return e.isDirectory() ? files(p) : [p];
  }).sort();
}

export const pngFiles = dir => files(dir).filter(p => /\.png$/i.test(p));
export const asepriteFiles = dir => files(dir).filter(p => /\.(aseprite|ase)$/i.test(p));
export const charDir = name => inside(path.join(ROOT, 'characters'), id(name));

export function isActiveProductionProfile(profile) {
  return profile?.schema === 'factory-manifest-v1';
}

export function resolveBodyCategory(bodyProfile = '', raceName = '') {
  const txt = `${raceName} ${bodyProfile}`.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  if (/\b(goblin|gnomo|pequeno|diminuto|halfling)\b/.test(txt)) {
    return { bodyCategory: 'Pequeno', triadSlotId: 'small-non-human', targetHeightPx: [84, 96], targetHeads: [4.0, 4.5] };
  }
  if (/\b(anao|an[aã]o|compacto \/ baixo|baixo e largo)\b/.test(txt)) {
    return { bodyCategory: 'Anão', triadSlotId: 'small-non-human', targetHeightPx: [96, 104], targetHeads: [4.5, 5.0] };
  }
  if (/\b(ogro|constructo|gigante|grande|colossal)\b/.test(txt)) {
    return { bodyCategory: 'Grande', triadSlotId: 'heavy-armored-robust', targetHeightPx: [122, 125], targetHeads: [5.0, 5.5] };
  }
  if (/\b(orc|troll|minotauro|robusto|macico|bruto|pesado)\b/.test(txt)) {
    return { bodyCategory: 'Robusto', triadSlotId: 'heavy-armored-robust', targetHeightPx: [116, 122], targetHeads: [5.0, 5.5] };
  }
  return { bodyCategory: 'Humanoide médio', triadSlotId: 'medium-cloth-natural-skin', targetHeightPx: [106, 114], targetHeads: [5.0, 5.5] };
}

export function clipFilePrefix(charId, clipName) {
  const p = charId.replaceAll('-', '_');
  const map = {
    Idle: `${p}_idle`,
    Walk: `${p}_walk`,
    AttackUnarmed: `${p}_unarmed`,
    Hit: `${p}_hit`,
    Defeat: `${p}_defeat`,
    AttackSwordA: `${p}_sword_a`,
    AttackSwordB: `${p}_sword_b`,
    AttackAxe: `${p}_axe`,
  };
  if (map[clipName]) return map[clipName];
  return `${p}_${slug(clipName).replaceAll('-', '_')}`;
}

export function buildActiveProductionProfile(charId, race, { weaponVariants = [], walkMode = 'asymmetric' } = {}) {
  const bodyMeta = resolveBodyCategory(race?.bodyProfile ?? '', race?.name ?? '');
  const walkFront = Array(16).fill(80);
  const walkBack = walkMode === 'symmetric' ? Array(8).fill(160) : Array(8).fill(160);
  const walkFrontActual = walkMode === 'symmetric' ? Array(8).fill(160) : walkFront;

  const clips = {
    Idle: {
      state: 'Idle',
      weaponFamily: null,
      weaponId: null,
      canvas: [128, 128],
      groundY: 126,
      unityPivotNormalized: [0.5, 0.015625],
      loop: true,
      filePrefix: clipFilePrefix(charId, 'Idle'),
      durationsByDirection: {
        back_l: [...IDLE_STANDARD_DURATIONS_MS],
        back_r: [...IDLE_STANDARD_DURATIONS_MS],
        front_r: [...IDLE_STANDARD_DURATIONS_MS],
        front_l: [...IDLE_STANDARD_DURATIONS_MS],
      },
    },
    Walk: {
      state: 'Walk',
      weaponFamily: null,
      weaponId: null,
      canvas: [128, 128],
      groundY: 126,
      unityPivotNormalized: [0.5, 0.015625],
      loop: true,
      filePrefix: clipFilePrefix(charId, 'Walk'),
      durationsByDirection: {
        back_l: [...walkBack],
        back_r: [...walkBack],
        front_r: [...walkFrontActual],
        front_l: [...walkFrontActual],
      },
    },
    AttackUnarmed: {
      state: 'Attack',
      weaponFamily: 'Unarmed',
      weaponId: null,
      canvas: [128, 128],
      groundY: 126,
      unityPivotNormalized: [0.5, 0.015625],
      loop: false,
      filePrefix: clipFilePrefix(charId, 'AttackUnarmed'),
      durationsByDirection: {
        back_l: [80, 110, 50, 90, 120],
        back_r: [80, 110, 50, 90, 120],
        front_r: [80, 110, 50, 90, 120],
        front_l: [80, 110, 50, 90, 120],
      },
    },
    Hit: {
      state: 'Hit',
      weaponFamily: null,
      weaponId: null,
      canvas: [128, 128],
      groundY: 126,
      unityPivotNormalized: [0.5, 0.015625],
      loop: false,
      filePrefix: clipFilePrefix(charId, 'Hit'),
      durationsByDirection: {
        back_l: [45, 95, 115, 95, 100],
        back_r: [45, 95, 115, 95, 100],
        front_r: [45, 95, 115, 95, 100],
        front_l: [45, 95, 115, 95, 100],
      },
    },
    Defeat: {
      state: 'Defeat',
      weaponFamily: null,
      weaponId: null,
      canvas: [128, 128],
      groundY: 126,
      unityPivotNormalized: [0.5, 0.015625],
      loop: false,
      filePrefix: clipFilePrefix(charId, 'Defeat'),
      durationsByDirection: {
        back_l: [70, 95, 115, 130, 290],
        back_r: [70, 95, 115, 130, 290],
        front_r: [70, 95, 115, 130, 290],
        front_l: [70, 95, 115, 130, 290],
      },
    },
  };

  const weaponIcons = [];
  for (const variant of weaponVariants) {
    const vName = typeof variant === 'string' ? variant.toLowerCase() : variant.clip;
    if (vName === 'sword' || vName === 'sworda' || vName === 'attacksworda') {
      const durs = [30, 65, 35, 50, 45, 35, 30, 35, 35, 100, 55, 80, 45, 90];
      clips.AttackSwordA = {
        state: 'Attack', weaponFamily: 'Sword', weaponId: variant.weaponId ?? 'recruit-sword',
        canvas: [256, 256], bodyOffset: [64, 64], groundY: 190, unityPivotNormalized: [0.5, 0.2578125],
        loop: false, visibleInterval: [2, 11], filePrefix: clipFilePrefix(charId, 'AttackSwordA'),
        durationsByDirection: { back_l: [...durs], back_r: [...durs], front_r: [...durs], front_l: [...durs] },
      };
      weaponIcons.push(clips.AttackSwordA.weaponId);
    } else if (vName === 'swordb' || vName === 'attackswordb') {
      const durs = [30, 65, 35, 50, 45, 35, 30, 35, 35, 100, 55, 80, 45, 90];
      clips.AttackSwordB = {
        state: 'Attack', weaponFamily: 'Sword', weaponId: variant.weaponId ?? 'faceted-sword-b',
        canvas: [256, 256], bodyOffset: [64, 64], groundY: 190, unityPivotNormalized: [0.5, 0.2578125],
        loop: false, visibleInterval: [2, 11], filePrefix: clipFilePrefix(charId, 'AttackSwordB'),
        durationsByDirection: { back_l: [...durs], back_r: [...durs], front_r: [...durs], front_l: [...durs] },
      };
      weaponIcons.push(clips.AttackSwordB.weaponId);
    } else if (vName === 'axe' || vName === 'attackaxe') {
      const durs = [40, 65, 35, 80, 155, 35, 115, 110, 130, 50, 90, 100];
      clips.AttackAxe = {
        state: 'Attack', weaponFamily: 'Axe', weaponId: variant.weaponId ?? 'militia-axe',
        canvas: [256, 256], bodyOffset: [64, 64], groundY: 190, unityPivotNormalized: [0.5, 0.2578125],
        loop: false, visibleInterval: [2, 8], filePrefix: clipFilePrefix(charId, 'AttackAxe'),
        durationsByDirection: { back_l: [...durs], back_r: [...durs], front_r: [...durs], front_l: [...durs] },
      };
      weaponIcons.push(clips.AttackAxe.weaponId);
    } else if (typeof variant === 'object' && variant.clip) {
      clips[variant.clip] = variant;
      if (variant.weaponId) weaponIcons.push(variant.weaponId);
    }
  }

  const counts = Object.fromEntries(
    Object.entries(clips).map(([k, c]) => [k, c.durationsByDirection.front_r.length])
  );

  return {
    schema: 'factory-manifest-v1',
    visibilityPolicy: 'attack-only-v1',
    idleStandard: 'idle-balanced-v1',
    width: 128,
    height: 128,
    groundY: 126,
    ppu: 100,
    recommendedScale: 1.15,
    meshType: 'FullRect',
    bodyCategory: bodyMeta.bodyCategory,
    triadSlotId: bodyMeta.triadSlotId,
    minHeight: bodyMeta.targetHeightPx[0],
    maxHeight: bodyMeta.targetHeightPx[1],
    targetHeads: bodyMeta.targetHeads,
    counts,
    clips,
    weaponIcons: [...new Set(weaponIcons)],
  };
}

export function loadCharacter(name) {
  const dir = charDir(name), spec = readJSON(path.join(dir, 'character.json'));
  if (spec.id !== name || spec.schemaVersion !== 1) throw Error('Ficha incompativel.');
  const p = spec.profile;
  if (!p || !Number.isInteger(p.width) || !Number.isInteger(p.height) || p.width < 1 || p.height < 1 || p.width > 2048 || p.height > 2048) throw Error('Canvas invalido (1..2048).');
  if (p.groundY !== null && (!Number.isInteger(p.groundY) || p.groundY < 0 || p.groundY >= p.height)) throw Error('groundY invalido.');
  if (!(p.ppu > 0)) throw Error('PPU deve ser positivo.');
  for (const [state, count] of Object.entries(p.counts ?? {})) {
    if (!/^[A-Z][A-Za-z0-9]+$/.test(state) || !Number.isInteger(count) || count < 1 || count > 32) throw Error(`Estado/contagem invalida: ${state}=${count}`);
  }
  if (isActiveProductionProfile(p)) {
    if (!p.clips || typeof p.clips !== 'object') throw Error('Perfil ativo factory-manifest-v1 exige profile.clips.');
    for (const [clipName, clip] of Object.entries(p.clips)) {
      if (!Array.isArray(clip.canvas) || clip.canvas.length !== 2) throw Error(`Canvas invalido no clipe ${clipName}.`);
      if (!clip.durationsByDirection) throw Error(`durationsByDirection obrigatorio no clipe ${clipName}.`);
      for (const d of DIRECTIONS) {
        const arr = clip.durationsByDirection[d];
        if (!Array.isArray(arr) || !arr.length || arr.some(v => !Number.isInteger(v) || v < 1 || v > 65535)) {
          throw Error(`Duracoes invalidas em ${clipName}/${d}.`);
        }
      }
    }
  }
  for (const recipe of spec.styleRecipes ?? []) {
    if (hash(fs.readFileSync(inside(ROOT, recipe.path))) !== recipe.sha256) throw Error('Receita visual versionada alterada.');
    for (const image of recipe.images) if (hash(fs.readFileSync(inside(ROOT, image.path))) !== image.sha256) throw Error('Referencia visual versionada alterada.');
  }
  return { dir, spec };
}

export function expectedSlots(spec, stage = 'full', stateFilter = null) {
  if (!['base', 'directions', 'representative', 'full'].includes(stage)) {
    throw Error('stage: base, directions, representative ou full.');
  }
  if (isActiveProductionProfile(spec.profile)) {
    const p = spec.profile;
    const idleClip = p.clips.Idle;
    if (!idleClip) throw Error('Perfil ativo exige clipe Idle.');
    const idlePrefix = idleClip.filePrefix ?? clipFilePrefix(spec.id, 'Idle');
    const baseSlot = `Idle/${idlePrefix}_front_r_00.png`;
    if (stage === 'base') return [baseSlot];
    const dirSlots = DIRECTIONS.map(d => `Idle/${idlePrefix}_${d}_00.png`);
    if (stage === 'directions') return dirSlots;
    if (stage === 'representative') {
      const targetClipName = stateFilter && p.clips[stateFilter] ? stateFilter : 'Idle';
      const c = p.clips[targetClipName];
      const prefix = c.filePrefix ?? clipFilePrefix(spec.id, targetClipName);
      const repSlots = new Set(dirSlots);
      const count = c.durationsByDirection.front_r.length;
      for (let i = 0; i < count; i++) repSlots.add(`${targetClipName}/${prefix}_front_r_${String(i).padStart(2, '0')}.png`);
      return [...repSlots];
    }
    const all = [];
    for (const [clipName, c] of Object.entries(p.clips)) {
      const prefix = c.filePrefix ?? clipFilePrefix(spec.id, clipName);
      for (const d of DIRECTIONS) {
        const durs = c.durationsByDirection[d];
        for (let i = 0; i < durs.length; i++) {
          all.push(`${clipName}/${prefix}_${d}_${String(i).padStart(2, '0')}.png`);
        }
      }
    }
    for (const weaponId of p.weaponIcons ?? []) {
      all.push(`Weapons/${weaponId}.png`);
    }
    return all;
  }

  // Legacy 97-slot fixture profile
  const prefix = spec.id.replaceAll('-', '_');
  const slots = [`${prefix}_mvp1_static_128.png`];
  if (stage === 'base') return slots;
  slots.push(...DIRECTIONS.map(d => `Directions/${prefix}_dir_${d}.png`));
  if (stage === 'directions') return slots;
  if (stage === 'representative') {
    const targetState = stateFilter && spec.profile.counts[stateFilter] ? stateFilter : 'Idle';
    const count = spec.profile.counts[targetState];
    for (let i = 0; i < count; i++) slots.push(`Animations/${targetState}/${targetState.toLowerCase()}_front_r_${String(i).padStart(2, '0')}.png`);
    return slots;
  }
  for (const [state, count] of Object.entries(spec.profile.counts)) {
    for (const d of DIRECTIONS) for (let i = 0; i < count; i++) slots.push(`Animations/${state}/${state.toLowerCase()}_${d}_${String(i).padStart(2, '0')}.png`);
  }
  return slots;
}

export function slotSpecFor(spec, slot) {
  const norm = slash(slot);
  if (isActiveProductionProfile(spec.profile)) {
    const p = spec.profile;
    if (norm.startsWith('Weapons/')) {
      const weaponId = path.basename(norm, '.png');
      return {
        slot: norm, clipName: 'Weapons', state: 'WeaponIcon', direction: null, frameIndex: 0,
        width: 96, height: 96, groundY: null, pivot: [0.5, 0.5], durationMs: null,
        isWeaponIcon: true, isArmed: false, isBodyClip: false, weaponFamily: null, weaponId, visibleInterval: null,
      };
    }
    const [clipName, fileName] = norm.split('/');
    const c = p.clips?.[clipName];
    if (!c || !fileName) return null;
    const prefix = c.filePrefix ?? clipFilePrefix(spec.id, clipName);
    const m = fileName.match(new RegExp(`^${prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}_(back_l|back_r|front_r|front_l)_(\\d{2})\\.png$`));
    if (!m) return null;
    const direction = m[1];
    const frameIndex = Number(m[2]);
    const durs = c.durationsByDirection[direction];
    if (!durs || frameIndex < 0 || frameIndex >= durs.length) return null;
    const isArmed = Boolean(c.weaponFamily && c.weaponFamily !== 'Unarmed');
    return {
      slot: norm, clipName, state: c.state ?? clipName, direction, frameIndex,
      width: c.canvas[0], height: c.canvas[1], groundY: c.groundY, pivot: c.unityPivotNormalized,
      durationMs: durs[frameIndex], isWeaponIcon: false, isArmed, isBodyClip: !isArmed,
      weaponFamily: c.weaponFamily ?? null, weaponId: c.weaponId ?? null, visibleInterval: c.visibleInterval ?? null,
    };
  }
  return {
    slot: norm, clipName: null, state: null, direction: null, frameIndex: null,
    width: spec.profile.width, height: spec.profile.height, groundY: spec.profile.groundY,
    pivot: [0.5, spec.profile.groundY === 126 ? 0.015625 : 0.5], durationMs: null,
    isWeaponIcon: false, isArmed: false, isBodyClip: true, weaponFamily: null, weaponId: null, visibleInterval: null,
  };
}

export function assertSlot(spec, slot) {
  if (!expectedSlots(spec, 'full').includes(slot)) throw Error(`Slot nao previsto na ficha: ${slot}`);
  return slot;
}

export function isLevel3Reference(refIdOrPath) {
  if (!refIdOrPath || typeof refIdOrPath !== 'string') return null;
  const notesPath = path.join(ROOT, 'docs/ART_LIBRARY_NOTES.json');
  const norm = slash(refIdOrPath).toLowerCase();
  if (fs.existsSync(notesPath)) {
    const notes = readJSON(notesPath);
    for (const blockedId of notes.level3BlockedIds ?? []) {
      if (norm === blockedId.toLowerCase() || norm.includes(`/${blockedId.toLowerCase()}/`) || norm.endsWith(`/${blockedId.toLowerCase()}`)) {
        return { id: blockedId, reason: (notes.characters?.[blockedId] ?? ['Referencia historica Nivel 3 bloqueada.'])[0] };
      }
    }
    for (const frag of notes.level3BlockedPathFragments ?? []) {
      if (norm.includes(frag.toLowerCase())) {
        return { id: frag, reason: 'Referencia historica Nivel 3 (ART_LIBRARY_NOTES.json): proibida como ancora em prompts ou receitas.' };
      }
    }
  }
  // Also check character.json directly if refIdOrPath is a character ID
  if (/^[a-z][a-z0-9_-]{1,63}$/.test(refIdOrPath)) {
    for (const base of ['characters', 'ideas/unique-characters-or-npcs']) {
      const charJson = path.join(ROOT, base, refIdOrPath, 'character.json');
      if (fs.existsSync(charJson)) {
        const c = readJSON(charJson);
        if (c.guardrailsTriage?.level === 3 || c.guardrailsTriage?.status === 'LEVEL_3_REFERENCE_ONLY_DO_NOT_PROMOTE') {
          return { id: refIdOrPath, reason: c.guardrailsTriage.reason ?? 'Referencia historica Nivel 3 bloqueada.' };
        }
      }
    }
  }
  return null;
}

export function assertNotLevel3Reference(refIdOrPath, role = 'anchor') {
  if (role === 'negative-contrast-example') return;
  const blocked = isLevel3Reference(refIdOrPath);
  if (blocked) {
    throw Error(`Referencia historica Nivel 3 bloqueada como ancora/receita (${blocked.id}): ${blocked.reason}`);
  }
}

export function canonicalPackageTreeSha256(packageFolder) {
  const all = files(packageFolder).filter(p => {
    const base = path.basename(p);
    if (base.endsWith('.meta')) return false;
    return /\.png$/i.test(base) || base === 'factory-manifest.json';
  });
  const entries = all.map(abs => [slash(path.relative(packageFolder, abs)), hash(fs.readFileSync(abs))]);
  entries.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
  const canonicalText = entries.map(([k, v]) => `${k}:${v}\n`).join('');
  return {
    packageTreeSha256: hash(Buffer.from(canonicalText, 'utf8')),
    fileCount: entries.length,
    entries,
  };
}

export function localContractHashes() {
  const contractPaths = [
    'config/style.json',
    'config/master-materials.gpl',
    'config/master-materials.json',
    'config/golden-lineup.json',
    'config/idle-art-standard-v1.json',
    'config/artistic-quality-gates-v1.json',
    'config/frozen-anchors.json',
    'catalogs/races.json',
    'catalogs/jobs.json',
  ].filter(p => fs.existsSync(path.join(ROOT, p)));
  return contractPaths.map(p => [p, hash(fs.readFileSync(path.join(ROOT, p)))]);
}

export function digest(spec, dir, gate) {
  let paths = gate === 'concept' ? pngFiles(path.join(dir, 'concepts')) : pngFiles(path.join(dir, 'sprites'));
  const dirSlotSet = new Set(expectedSlots(spec, 'directions'));
  const repSlotSet = new Set(expectedSlots(spec, 'representative'));
  if (gate === 'base') {
    paths = paths.filter(p => dirSlotSet.has(slash(path.relative(path.join(dir, 'sprites'), p))));
  } else if (gate === 'representative') {
    paths = paths.filter(p => repSlotSet.has(slash(path.relative(path.join(dir, 'sprites'), p))));
  }

  let masters = asepriteFiles(path.join(dir, 'source'));
  if (gate === 'concept') {
    masters = masters.filter(p => /concept/i.test(slash(path.relative(dir, p))));
  } else if (gate === 'base') {
    masters = masters.filter(p => !/(walk|attack|hit|defeat|animations)/i.test(slash(path.relative(dir, p))));
  }

  const assetsPath = path.join(dir, 'assets.json');
  let relevantAssets = [];
  if (fs.existsSync(assetsPath)) {
    const allAssets = readJSON(assetsPath);
    if (gate === 'concept') {
      relevantAssets = allAssets.filter(a => a.kind === 'concept');
    } else if (gate === 'base') {
      relevantAssets = allAssets.filter(a => a.kind === 'concept' || (a.file?.startsWith('sprites/') && dirSlotSet.has(a.file.slice('sprites/'.length))));
    } else if (gate === 'representative') {
      relevantAssets = allAssets.filter(a => a.kind === 'concept' || (a.file?.startsWith('sprites/') && repSlotSet.has(a.file.slice('sprites/'.length))));
    } else {
      relevantAssets = allAssets;
    }
  }

  const refs = readJSON(path.join(ROOT, 'references/manifest.json'));
  return hash(JSON.stringify({
    spec,
    localContracts: localContractHashes(),
    references: refs.files.map(x => [x.path, x.sha256]),
    masters: masters.map(p => [slash(path.relative(dir, p)), hash(fs.readFileSync(p))]),
    provenance: relevantAssets.map(a => ({ file: a.file, sha256: a.sha256, route: a.route ?? null, masterSha256: a.masterSha256 ?? null })),
    files: paths.map(p => [slash(path.relative(dir, p)), hash(fs.readFileSync(p))]),
  }));
}

export function approval(spec, dir, gate) {
  const p = path.join(dir, 'reviews.json');
  const last = (fs.existsSync(p) ? readJSON(p) : []).filter(x => x.gate === gate).at(-1);
  return last?.decision === 'approved' && last.digest === digest(spec, dir, gate) ? last : null;
}

export function catalogEntry(kind, query) {
  const list = readJSON(path.join(ROOT, 'catalogs', `${kind}.json`));
  const entry = list.find(e => e.id === query || e.name.toLowerCase() === query?.toLowerCase());
  if (!entry) throw Error(`${kind}: '${query}' nao encontrado. Use catalog --kind ${kind}.`);
  return entry;
}

export const escapeHTML = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
