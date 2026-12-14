import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { ROOT, readJSON, hash, write, json } from './core.mjs';
import { context } from './memory.mjs';
import { resolveStyle, pixelHereStyle, toGPL } from './style-profiles.mjs';

const DEFAULT_PIXEL_HERE_CANDIDATES = [
  process.env.PIXEL_HERE_MCP_CMD,
  'C:\\Users\\João Orlando\\Documents\\Pixel Here\\.venv\\Scripts\\pixel-here-mcp.exe',
  path.resolve(ROOT, '..', '..', 'Pixel Here', '.venv', 'Scripts', 'pixel-here-mcp.exe'),
  'pixel-here-mcp',
].filter(Boolean);

export function resolvePixelHereMcpCommand() {
  const localCfg = path.join(ROOT, 'config', 'pixel-here.local.json');
  if (fs.existsSync(localCfg)) {
    try {
      const cfg = readJSON(localCfg);
      if (cfg.mcpCommand && fs.existsSync(cfg.mcpCommand)) return cfg.mcpCommand;
    } catch {
      // ignora config malformada e cai para descoberta automática
    }
  }
  for (const cand of DEFAULT_PIXEL_HERE_CANDIDATES) {
    if (cand === 'pixel-here-mcp' || fs.existsSync(cand)) return cand;
  }
  throw Error(
    'Servidor MCP pixel-here nao encontrado. Defina PIXEL_HERE_MCP_CMD ou config/pixel-here.local.json (mcpCommand).'
  );
}

/**
 * Cliente nativo MCP V2 (JSON-RPC 2.0 sobre stdio, zero dependencias externas)
 * para conectar a Character Factory ao servidor global `pixel-here`.
 */
export class PixelHereMcpClient {
  constructor(command = resolvePixelHereMcpCommand(), args = []) {
    this.command = command;
    this.args = args;
    this.proc = null;
    this.buffer = '';
    this.nextId = 1;
    this.pending = new Map();
    this.stderrLog = [];
    this.serverInfo = null;
  }

  async connect(timeoutMs = 30000) {
    if (this.proc) return this.serverInfo;
    this.proc = spawn(this.command, this.args, {
      stdio: ['pipe', 'pipe', 'pipe'],
      windowsHide: true,
    });
    this.proc.stdout.setEncoding('utf8');
    this.proc.stderr.setEncoding('utf8');

    this.proc.stdout.on('data', chunk => {
      this.buffer += chunk;
      let nl;
      while ((nl = this.buffer.indexOf('\n')) !== -1) {
        const line = this.buffer.slice(0, nl).trim();
        this.buffer = this.buffer.slice(nl + 1);
        if (!line) continue;
        let msg;
        try {
          msg = JSON.parse(line);
        } catch {
          continue;
        }
        if (msg.id !== undefined && this.pending.has(msg.id)) {
          const entry = this.pending.get(msg.id);
          this.pending.delete(msg.id);
          clearTimeout(entry.timer);
          if (msg.error) entry.reject(new Error(`MCP error ${msg.error.code}: ${msg.error.message}`));
          else entry.resolve(msg.result);
        }
      }
    });

    this.proc.stderr.on('data', chunk => {
      this.stderrLog.push(chunk);
      if (this.stderrLog.length > 40) this.stderrLog.shift();
    });

    this.proc.on('exit', code => {
      for (const entry of this.pending.values()) {
        clearTimeout(entry.timer);
        entry.reject(new Error(`Servidor MCP pixel-here encerrou inesperadamente (exit=${code}).`));
      }
      this.pending.clear();
      this.proc = null;
    });

    const init = await this._request(
      'initialize',
      {
        protocolVersion: '2024-11-05',
        capabilities: {},
        clientInfo: { name: 'tacticsrpg-character-factory', version: '0.2.0' },
      },
      timeoutMs
    );
    this._notify('notifications/initialized', {});
    this.serverInfo = init;
    return init;
  }

  _notify(method, params) {
    if (!this.proc?.stdin?.writable) return;
    this.proc.stdin.write(JSON.stringify({ jsonrpc: '2.0', method, params }) + '\n');
  }

  _request(method, params, timeoutMs = 180000) {
    if (!this.proc?.stdin?.writable) {
      return Promise.reject(new Error('Cliente MCP pixel-here nao esta conectado.'));
    }
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`Timeout MCP (${timeoutMs}ms) em ${method}.`));
      }, timeoutMs);
      this.pending.set(id, { resolve, reject, timer });
      this.proc.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
    });
  }

  async listTools() {
    const res = await this._request('tools/list', {}, 30000);
    return res.tools ?? [];
  }

  async callTool(name, args = {}, timeoutMs = 300000) {
    const res = await this._request('tools/call', { name, arguments: args }, timeoutMs);
    if (res?.isError) {
      const txt = (res.content ?? []).map(c => c.text ?? '').join('\n');
      throw new Error(`MCP tool '${name}' retornou erro: ${txt}`);
    }
    if (res?.structuredContent !== undefined) return res.structuredContent;
    const textPart = (res?.content ?? []).find(c => c.type === 'text' && typeof c.text === 'string');
    if (!textPart) return res;
    try {
      return JSON.parse(textPart.text);
    } catch {
      return textPart.text;
    }
  }

  async close() {
    if (!this.proc) return;
    const p = this.proc;
    this.proc = null;
    try { p.stdin.end(); } catch { /* ignore */ }
    try { p.kill(); } catch { /* ignore */ }
  }
}

export async function withPixelHereMcp(fn, opts = {}) {
  const client = new PixelHereMcpClient(opts.command ?? resolvePixelHereMcpCommand());
  await client.connect(opts.connectTimeoutMs ?? 30000);
  try {
    return await fn(client);
  } finally {
    await client.close();
  }
}

const RACE_BODY_PRESET_MAP = {
  orc: 'robust_orc',
  ogre: 'robust_humanoid',
  troll: 'robust_humanoid',
  minotaur: 'robust_humanoid',
  humano: 'medium_humanoid',
  human: 'medium_humanoid',
  elfo: 'slender_humanoid',
  elf: 'slender_humanoid',
  anao: 'short_humanoid',
  dwarf: 'short_humanoid',
  goblin: 'short_humanoid',
  halfling: 'short_humanoid',
  gnomo: 'short_humanoid',
};

const JOB_LOADOUT_MAP = {
  warrior: 'knight',
  knight: 'knight',
  paladin: 'knight',
  berserker: 'warrior',
  barbarian: 'warrior',
  brawler: 'none',
  monk: 'none',
  archer: 'archer',
  ranger: 'archer',
  hunter: 'archer',
  mage: 'mage',
  wizard: 'mage',
  cleric: 'mage',
  priest: 'mage',
  sorcerer: 'mage',
};

export function mapRaceToBodyPreset(raceIdOrName) {
  const key = String(raceIdOrName ?? '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  return RACE_BODY_PRESET_MAP[key] ?? 'medium_humanoid';
}

export function mapJobToEquipmentLoadout(jobIdOrName) {
  const key = String(jobIdOrName ?? '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  return JOB_LOADOUT_MAP[key] ?? 'none';
}

/**
 * Converte contexto + perfil Style V2 da Character Factory em contratos nativos do Pixel Here V2
 * (`CharacterSpec`, `StyleProfile` plano e perfil resolvido), sem conceder aprovacao artistica ou treino.
 */
export function buildFactoryCharacterSpec({
  character = null,
  version = null,
  race = null,
  job = null,
  mannequinBase = 'male',
  rigVersion = 'tripo_universal',
  defeatMode = 'diagonal',
  equipment = null,
  equipmentLoadout = null,
  referencePalette = false,
} = {}) {
  const ctx = context({ character, version, race, job });
  const resolvedStyle = resolveStyle(ctx);
  const flatStyle = pixelHereStyle(resolvedStyle, Boolean(referencePalette));

  const raceId = ctx.race?.id ?? race ?? 'human';
  const jobId = ctx.job?.id ?? job ?? 'warrior';
  const charId = (ctx.character?.id ?? `${raceId}-${jobId}-v1`).replace(/[^A-Za-z0-9._-]/g, '-');
  const displayName = `${ctx.race?.name ?? raceId} ${ctx.job?.name ?? jobId}`;
  const bodyPreset = mapRaceToBodyPreset(raceId);
  const loadout = equipmentLoadout ?? mapJobToEquipmentLoadout(jobId);

  const characterSpec = {
    schema_version: '2.0.0',
    character_id: charId,
    display_name: displayName,
    version: ctx.production?.version ?? version ?? 'v1',
    project_id: 'TacticsRPG-CharacterFactory',
    race: ctx.race?.name ?? raceId,
    job: ctx.job?.name ?? jobId,
    dominant_hand: 'R',
    rig_version: rigVersion,
    mannequin_base: mannequinBase,
    defeat_mode: defeatMode,
    body_profile: { preset: bodyPreset },
    kit_preset: rigVersion === 'tripo_universal' ? 'none' : 'minimal_humanoid',
    equipment_loadout: loadout === 'none' ? null : loadout,
    equipment: Array.isArray(equipment) ? equipment : [],
    style_profile: flatStyle,
    views: { front_r: 28.0, front_l: -28.0, back_r: 152.0, back_l: -152.0 },
    metadata: {
      factory_profiles: resolvedStyle.profiles,
      factory_style_anchor: resolvedStyle.governance.styleAnchor,
      grants_approval: false,
      grants_training: false,
    },
  };

  return {
    characterSpec,
    flatStyleProfile: flatStyle,
    resolvedFactoryStyle: resolvedStyle,
    governance: {
      ...resolvedStyle.governance,
      grantsApproval: false,
      grantsTraining: false,
      creatorApproval: 'PENDING_CREATOR',
      unityAuthorized: false,
    },
  };
}

/**
 * Verificador autonomo estrito de `ProductionBundle` exportado pelo Pixel Here MCP V2.
 * Exige hashes SHA-256 integros, ZIP valido quando presente e `durations_ms` nao vazios e coerentes por clipe.
 */
export function verifyProductionBundle(bundleDir, { requireDurations = true } = {}) {
  const dir = path.resolve(bundleDir);
  const bundlePath = path.join(dir, 'production_bundle.json');
  const hashesPath = path.join(dir, 'hashes.json');
  if (!fs.existsSync(bundlePath)) throw Error(`production_bundle.json ausente em ${dir}`);
  if (!fs.existsSync(hashesPath)) throw Error(`hashes.json ausente em ${dir}`);

  const bundle = readJSON(bundlePath);
  const hashesDoc = readJSON(hashesPath);
  const errors = [];
  const warnings = [];

  const declaredFiles = hashesDoc.files_sha256 ?? {};
  const fileCount = Object.keys(declaredFiles).length;
  if (!fileCount) errors.push('hashes.json nao declara nenhum arquivo.');

  for (const [rel, expectedSha] of Object.entries(declaredFiles)) {
    const abs = path.join(dir, rel.replace(/\\/g, '/'));
    if (!fs.existsSync(abs)) {
      errors.push(`Arquivo declarado ausente: ${rel}`);
      continue;
    }
    const actualSha = hash(fs.readFileSync(abs));
    if (actualSha !== expectedSha) {
      errors.push(`Hash divergente em ${rel}: esperado ${expectedSha}, atual ${actualSha}`);
    }
  }

  if (bundle.zip_archive?.relative_path) {
    const zipPath = path.join(dir, bundle.zip_archive.relative_path);
    if (!fs.existsSync(zipPath)) {
      errors.push(`ZIP declarado ausente: ${bundle.zip_archive.relative_path}`);
    } else {
      const actualZipSha = hash(fs.readFileSync(zipPath));
      if (actualZipSha !== bundle.zip_archive.sha256) {
        errors.push(`ZIP SHA-256 divergente: ${actualZipSha} != ${bundle.zip_archive.sha256}`);
      }
      const sidecar = zipPath + '.sha256';
      if (fs.existsSync(sidecar)) {
        const expectedSidecar = fs.readFileSync(sidecar, 'utf8').trim().split(/\s+/)[0];
        if (expectedSidecar !== actualZipSha) {
          errors.push(`Sidecar .sha256 divergente do ZIP real: ${expectedSidecar} != ${actualZipSha}`);
        }
      }
    }
  }

  // Confere factory-manifest.json auxiliar se presente em package/
  const factoryManifestPath = path.join(dir, 'package', 'factory-manifest.json');
  const factoryManifest = fs.existsSync(factoryManifestPath) ? readJSON(factoryManifestPath) : null;

  const clipChecks = {};
  for (const [clipKey, clip] of Object.entries(bundle.clips ?? {})) {
    const durs = Array.isArray(clip.durations_ms) ? clip.durations_ms : [];
    const expectedCount = Number(clip.frame_count ?? (clip.frames?.length ?? 0));
    const hasDurs = durs.length > 0;
    const countMatches = durs.length === expectedCount;
    if (requireDurations && !hasDurs) {
      errors.push(`Clipe '${clipKey}' sem durations_ms no production_bundle.json.`);
    } else if (hasDurs && !countMatches) {
      errors.push(`Clipe '${clipKey}': durations_ms (${durs.length}) != frame_count (${expectedCount}).`);
    }
    let manifestMatch = null;
    if (factoryManifest?.clips?.[clipKey]) {
      const mfDurs = factoryManifest.clips[clipKey].durationsMs ?? factoryManifest.clips[clipKey].durations_ms ?? [];
      manifestMatch = JSON.stringify(durs) === JSON.stringify(mfDurs);
      if (!manifestMatch) {
        errors.push(`Clipe '${clipKey}': durations_ms do bundle (${JSON.stringify(durs)}) diverge do factory-manifest.json (${JSON.stringify(mfDurs)}).`);
      }
    }
    clipChecks[clipKey] = {
      frameCount: expectedCount,
      durationsMs: durs,
      hasDurations: hasDurs,
      countMatches,
      manifestMatch,
    };
  }

  return {
    valid: errors.length === 0,
    bundleDir: dir,
    bundleId: bundle.bundle_id,
    characterId: bundle.character_id,
    version: bundle.version,
    fileCount,
    clipsCount: Object.keys(clipChecks).length,
    clipChecks,
    zipVerified: Boolean(bundle.zip_archive?.relative_path && errors.every(e => !e.includes('ZIP'))),
    creatorApproval: 'PENDING_CREATOR',
    unityAuthorized: false,
    errors,
    warnings,
  };
}

export async function discoverPixelHere(opts = {}) {
  return withPixelHereMcp(async client => {
    const [tools, caps, doc, motions] = await Promise.all([
      client.listTools(),
      client.callTool('get_capabilities', {}),
      client.callTool('doctor', {}),
      client.callTool('list_motion_clips', {}),
    ]);
    return {
      connected: true,
      mcpCommand: client.command,
      serverInfo: client.serverInfo,
      toolsCount: tools.length,
      contractSchemaVersion: caps.contract_schema_version,
      engineVersion: caps.engine_version,
      defaultRigVersion: caps.chassis3d?.default_rig_version,
      mannequinBases: caps.chassis3d?.mannequin_bases ?? [],
      equipmentPresets: caps.chassis3d?.equipment_presets ?? [],
      equipmentLoadouts: caps.chassis3d?.equipment_loadouts ?? [],
      defaultLocalRenderer: caps.chassis3d?.local_renderer_v2?.default_renderer,
      motionClipsCount: motions.count,
      motionClipIds: (motions.clips ?? []).map(c => c.clip_id),
      supportsSpeedScaling: Boolean(caps.motion_library?.supports_speed_scaling),
      blenderAvailable: Boolean(caps.runtime?.blender_headless?.available),
      asepriteAvailable: Boolean(caps.runtime?.aseprite_cli?.available),
      doctor: doc,
    };
  }, opts);
}

/**
 * Executa a homologacao ao vivo completa MCP V2 (Prompt 08) a partir da Character Factory
 * sem alterar ancoras congeladas nem conceder aprovacao artistica ou autorizacao de treino.
 */
export async function runLiveMcpV2Qualification(outDir, {
  race = 'Orc',
  job = 'Archer',
  mannequinBase = 'male',
  clipId = 'attack_bow_shot',
  speedScale = 1.0,
  equipmentLoadout = null,
} = {}) {
  const dest = path.resolve(outDir);
  fs.mkdirSync(dest, { recursive: true });

  const built = buildFactoryCharacterSpec({
    race,
    job,
    mannequinBase,
    equipmentLoadout: equipmentLoadout ?? mapJobToEquipmentLoadout(job),
  });
  const styleStageDir = path.join(dest, '00_style_export');
  fs.mkdirSync(styleStageDir, { recursive: true });
  const resolvedProfilePath = path.join(styleStageDir, 'profile.json');
  const flatStylePath = path.join(styleStageDir, 'pixel-here.style.json');
  const suggestedGplPath = path.join(styleStageDir, 'suggested.gpl');
  json(resolvedProfilePath, built.resolvedFactoryStyle);
  json(flatStylePath, built.flatStyleProfile);
  write(suggestedGplPath, toGPL(built.resolvedFactoryStyle.productionColors, 'TacticsRPG V2'));

  return withPixelHereMcp(async client => {
    // 1. Descoberta viva
    const caps = await client.callTool('get_capabilities', {});
    const doc = await client.callTool('doctor', {});
    const motions = await client.callTool('list_motion_clips', {});

    // 2. Validacao de perfil hierarquico diretamente no profile.json resolvido da fabrica + pixel-here.style.json plano
    const valFactoryProfile = await client.callTool('validate_style_profile', {
      style_profile: resolvedProfilePath,
    });
    const valFlatProfile = await client.callTool('validate_style_profile', {
      style_profile: flatStylePath,
    });

    // 3. Validacao de CharacterSpec + AnimationSpec usando clip_id da Motion Library expandida
    const valCharSpec = await client.callTool('validate_character_spec', {
      character_spec: built.characterSpec,
      style_profile: built.flatStyleProfile,
      animation_spec: {
        animation_id: `${built.characterSpec.character_id}_${clipId}`,
        clip_name: clipId,
        views: ['front_r'],
        motion_preset: clipId,
        camera: { projection: 'ORTHO', pitch_deg: 18.0, render_size: 256, cel_samples: 2 },
      },
    });

    // 4. Construcao isolada do rig 3D (.blend + reabertura + equipamentos acoplados)
    const rigRes = await client.callTool('build_character_rig', {
      character_spec: built.characterSpec,
      output_dir: path.join(dest, '01_rig'),
      render_size: 256,
      cel_samples: 2,
      overwrite: true,
    });

    // 5. Retargeting com speed_scale + render Local V2 multipasse (6 passes + 128px + .aseprite + Temporal QA)
    const rtRes = await client.callTool('retarget_motion', {
      clip_id_or_path: clipId,
      target_profile: built.characterSpec.body_profile.preset,
      output_dir: path.join(dest, '02_retarget'),
      rig_version: 'tripo_universal',
      mannequin_base: mannequinBase,
      equipment_loadout: built.characterSpec.equipment_loadout,
      views: ['front_r'],
      speed_scale: speedScale,
      render_size: 256,
      cel_samples: 2,
      overwrite: true,
    });

    const v2Anim = {
      ...rtRes.animation_spec,
      camera: { ...(rtRes.animation_spec.camera ?? {}), render_size: 256, cel_samples: 2 },
    };
    const localV2Res = await client.callTool('render_local_pixel_v2', {
      character_spec: built.characterSpec,
      animation_spec: v2Anim,
      output_dir: path.join(dest, '03_local_v2'),
      style_profile: resolvedProfilePath,
      pack_aseprite: true,
      run_temporal_qa: true,
      overwrite: true,
    });

    // 6. Aplicacao explicita de perfil de estilo sobre o primeiro frame cel + mat_id (checa fallbacks + alfa)
    const firstShot = rtRes.animation_spec.shots[0];
    const firstCel = path.join(dest, '03_local_v2', 'multipass_3d', 'renders_3d', firstShot.id, 'cel_rgba.png');
    const firstMat = path.join(dest, '03_local_v2', 'multipass_3d', 'renders_3d', firstShot.id, 'mat_id.png');
    const styledRes = await client.callTool('apply_style_profile', {
      input_path: firstCel,
      style_profile: resolvedProfilePath,
      output_path: path.join(dest, '04_style_apply', 'styled_f00.png'),
      mat_id_path: firstMat,
      preserve_silhouette_alpha: true,
      overwrite: true,
    });

    // 7. Auditoria temporal completa + relatorio HTML/prancha com duracoes reais
    const durations = rtRes.animation_spec.durations_ms;
    const framePaths = localV2Res.artifacts.frame_paths;
    const temporalRes = await client.callTool('audit_animation_consistency', {
      input_source: framePaths,
      subject_id: `${built.characterSpec.character_id}_${clipId}`,
      action_type: rtRes.animation_spec.clip_name,
      durations_ms: durations,
      reference_palette_path: suggestedGplPath,
      output_dir: path.join(dest, '05_temporal_qa'),
    });

    // 8. Monta pacote estruturado + factory-manifest.json auxiliar -> export_production_bundle (require_durations=true!)
    const actionFolder = rtRes.animation_spec.clip_name;
    const pkgStage = path.join(dest, '06_pkg_stage');
    const actDir = path.join(pkgStage, actionFolder);
    fs.mkdirSync(actDir, { recursive: true });
    const stagedFrames = [];
    for (let i = 0; i < framePaths.length; i++) {
      const fname = `${built.characterSpec.character_id}_${actionFolder}_front_r_${String(i).padStart(2, '0')}.png`;
      const targetPng = path.join(actDir, fname);
      fs.copyFileSync(framePaths[i], targetPng);
      stagedFrames.push({ index: i, durationMs: durations[i], file: `${actionFolder}/${fname}` });
    }
    const factoryManifest = {
      schemaVersion: 1,
      characterId: built.characterSpec.character_id,
      clipKey: `front_r/${actionFolder}`,
      creatorApproval: 'PENDING_CREATOR',
      unityAuthorized: false,
      clips: {
        [`front_r/${actionFolder}`]: {
          direction: 'front_r',
          state: actionFolder,
          durationsMs: durations,
          totalDurationMs: durations.reduce((a, b) => a + b, 0),
          frames: stagedFrames,
        },
      },
    };
    json(path.join(pkgStage, 'factory-manifest.json'), factoryManifest);

    const mastersStage = path.join(dest, '06_masters_stage');
    fs.mkdirSync(mastersStage, { recursive: true });
    if (localV2Res.artifacts?.aseprite_path && fs.existsSync(localV2Res.artifacts.aseprite_path)) {
      fs.copyFileSync(localV2Res.artifacts.aseprite_path, path.join(mastersStage, path.basename(localV2Res.artifacts.aseprite_path)));
    }

    const bundleRes = await client.callTool('export_production_bundle', {
      character_id: built.characterSpec.character_id,
      version: 'mcp-v2-qual',
      output_dir: path.join(dest, '07_bundle'),
      package_dir: pkgStage,
      masters_dir: mastersStage,
      palette_paths: [suggestedGplPath],
      evidence_paths: [temporalRes.artifacts.report_html],
      character_spec: built.characterSpec,
      style_profile: built.flatStyleProfile,
      clip_durations_ms: { [`front_r/${actionFolder}`]: durations },
      require_durations: true,
      create_zip: true,
      project_id: 'TacticsRPG-CharacterFactory',
      overwrite: true,
    });

    const bundleCheck = verifyProductionBundle(path.join(dest, '07_bundle'), { requireDurations: true });

    const summary = {
      schemaVersion: 2,
      qualificationType: 'live_mcp_v2_prompt08',
      status: bundleCheck.valid && valFactoryProfile.valid && valFlatProfile.valid && valCharSpec.valid ? 'QUALIFIED_TECHNICAL' : 'FAILED',
      creatorApproval: 'PENDING_CREATOR',
      unityAuthorized: false,
      trainingPerformed: false,
      cloudCalls: 'none',
      engine: {
        version: caps.engine_version,
        contractSchemaVersion: caps.contract_schema_version,
        toolsCount: caps.mcp_tools?.total_count,
        defaultRig: caps.chassis3d?.default_rig_version,
        mannequinBases: caps.chassis3d?.mannequin_bases,
        equipmentPresetsCount: (caps.chassis3d?.equipment_presets ?? []).length,
        motionClipsCount: motions.count,
        blenderAvailable: Boolean(doc?.blender?.available ?? caps.runtime?.blender_headless?.available),
        asepriteAvailable: Boolean(doc?.aseprite?.available ?? caps.runtime?.aseprite_cli?.available),
      },
      checks: {
        factoryResolvedProfileValidated: Boolean(valFactoryProfile.valid),
        flatStyleProfileValidated: Boolean(valFlatProfile.valid),
        characterSpecValidated: Boolean(valCharSpec.valid),
        accurateBoneCount: valCharSpec.compatibility?.armature_bones_count,
        rigActualBonesCount: rigRes.blend_verification?.bones_count,
        boneCountMatchesReopenedBlend:
          valCharSpec.compatibility?.armature_bones_count === rigRes.blend_verification?.bones_count,
        distinctPosesCount: valCharSpec.compatibility?.distinct_poses_count,
        rigBlendReopened: Boolean(rigRes.blend_verification?.verified_reopen),
        rigBlendMaxDelta: rigRes.blend_verification?.max_bone_delta,
        rigEquipmentCount: (rigRes.equipment ?? []).length,
        retargetDriftM: rtRes.biomechanics?.hyperextension_and_rigidity?.max_telescopic_bone_drift_m,
        retargetHyperextensionCount: (rtRes.biomechanics?.hyperextension_and_rigidity?.hyperextension_flags ?? []).length,
        localV2Aligned: Boolean(localV2Res.all_multipass_aligned),
        localV2BinaryAlpha: Boolean(localV2Res.all_binary_alpha),
        styleAlphaBinaryPreserved: Boolean(styledRes.outputs?.[0]?.alpha_binary_mask_preserved),
        styleMaterialFallbacksReported: Array.isArray(styledRes.material_fallbacks),
        temporalStatus: temporalRes.status,
        bundleDurationsVerified: Boolean(bundleRes.durations_verified),
        bundleAutonomousCheckValid: Boolean(bundleCheck.valid),
      },
      artifacts: {
        outDir: dest,
        resolvedProfilePath,
        rigBlend: rigRes.artifacts?.blend_path,
        localV2Frames: framePaths,
        localV2Aseprite: localV2Res.artifacts?.aseprite_path,
        temporalReportHtml: temporalRes.artifacts?.report_html,
        bundleManifest: bundleRes.artifacts?.production_bundle_json,
        bundleZip: bundleRes.artifacts?.zip_archive,
      },
      bundleVerification: bundleCheck,
    };
    write(path.join(dest, 'qualification-v2-summary.json'), JSON.stringify(summary, null, 2) + '\n');
    return summary;
  });
}
