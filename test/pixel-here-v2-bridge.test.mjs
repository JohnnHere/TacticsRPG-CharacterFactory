import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  buildFactoryCharacterSpec,
  discoverPixelHere,
  verifyProductionBundle,
  runLiveMcpV2Qualification,
  mapRaceToBodyPreset,
  mapJobToEquipmentLoadout,
} from '../src/pixel-here-v2.mjs';
import { ROOT } from '../src/core.mjs';

test('mapeia racas, jobs e contexto Style V2 para CharacterSpec do Pixel Here V2', () => {
  assert.equal(mapRaceToBodyPreset('Orc'), 'robust_orc');
  assert.equal(mapRaceToBodyPreset('Elfo'), 'slender_humanoid');
  assert.equal(mapRaceToBodyPreset('Anão'), 'short_humanoid');
  assert.equal(mapJobToEquipmentLoadout('Warrior'), 'knight');
  assert.equal(mapJobToEquipmentLoadout('Archer'), 'archer');
  assert.equal(mapJobToEquipmentLoadout('Mage'), 'mage');

  const built = buildFactoryCharacterSpec({ race: 'Orc', job: 'Archer', mannequinBase: 'male' });
  assert.equal(built.characterSpec.schema_version, '2.0.0');
  assert.equal(built.characterSpec.rig_version, 'tripo_universal');
  assert.equal(built.characterSpec.mannequin_base, 'male');
  assert.equal(built.characterSpec.body_profile.preset, 'robust_orc');
  assert.equal(built.characterSpec.equipment_loadout, 'archer');
  assert.equal(built.governance.grantsApproval, false);
  assert.equal(built.governance.grantsTraining, false);
  assert.equal(built.governance.creatorApproval, 'PENDING_CREATOR');
  assert.equal(built.governance.unityAuthorized, false);
});

test('verifyProductionBundle bloqueia bundle historico sem durations_ms no campo nativo', () => {
  const histStructured = path.join(ROOT, 'experiments', 'pixel-here-v2', 'structured');
  if (!fs.existsSync(path.join(histStructured, 'production_bundle.json'))) return;
  const rep = verifyProductionBundle(histStructured, { requireDurations: true });
  assert.equal(rep.valid, false);
  assert.ok(rep.errors.some(e => e.includes('durations_ms')));
});

test('conecta ao vivo no servidor MCP V2 global do Pixel Here e valida descoberta completa', async () => {
  const info = await discoverPixelHere();
  assert.equal(info.connected, true);
  assert.equal(info.contractSchemaVersion, '2.0.0');
  assert.equal(info.toolsCount, 47);
  assert.equal(info.defaultRigVersion, 'tripo_universal');
  assert.deepEqual(info.mannequinBases, ['male', 'female', 'quadruped']);
  assert.equal(info.defaultLocalRenderer, 'local_v2');
  assert.ok(info.equipmentPresets.includes('bow'));
  assert.ok(info.equipmentPresets.includes('sword'));
  assert.ok(info.equipmentPresets.includes('shield'));
  assert.ok(info.equipmentPresets.includes('cape'));
  assert.ok(info.motionClipsCount >= 23);
  assert.ok(info.motionClipIds.includes('attack_melee_slash'));
  assert.ok(info.motionClipIds.includes('attack_bow_shot'));
  assert.ok(info.motionClipIds.includes('block_shield_guard'));
  assert.ok(info.motionClipIds.includes('death_standing_slump'));
  assert.ok(info.motionClipIds.includes('gather_harvest'));
  assert.ok(info.motionClipIds.includes('sprint_dash'));
  assert.equal(info.supportsSpeedScaling, true);
  assert.equal(info.blenderAvailable, true);
  assert.equal(info.asepriteAvailable, true);
});

test('homologacao ao vivo MCP V2 completa (Prompt 08): Style V2 + Rig + Retarget + Local V2 + Temporal QA + Bundle com durations_ms', async () => {
  const tmpOut = fs.mkdtempSync(path.join(os.tmpdir(), 'pxh-v2-qual-'));
  try {
    const res = await runLiveMcpV2Qualification(tmpOut, {
      race: 'Orc',
      job: 'Archer',
      mannequinBase: 'male',
      clipId: 'attack_bow_shot',
      speedScale: 1.25,
    });
    assert.equal(res.status, 'QUALIFIED_TECHNICAL');
    assert.equal(res.creatorApproval, 'PENDING_CREATOR');
    assert.equal(res.unityAuthorized, false);
    assert.equal(res.trainingPerformed, false);
    assert.equal(res.checks.factoryResolvedProfileValidated, true);
    assert.equal(res.checks.flatStyleProfileValidated, true);
    assert.equal(res.checks.characterSpecValidated, true);
    assert.equal(res.checks.accurateBoneCount, 65);
    assert.equal(res.checks.boneCountMatchesReopenedBlend, true);
    assert.equal(res.checks.distinctPosesCount, 6);
    assert.equal(res.checks.rigBlendReopened, true);
    assert.ok(res.checks.rigBlendMaxDelta < 1e-5);
    assert.equal(res.checks.rigEquipmentCount, 3);
    // robust_orc usa width_boost=1.15 sobre Mixamo (drift geometrico ~0.036m, zero hiperextensao)
    assert.ok(res.checks.retargetDriftM < 0.05);
    assert.equal(res.checks.retargetHyperextensionCount, 0);
    assert.equal(res.checks.localV2Aligned, true);
    assert.equal(res.checks.localV2BinaryAlpha, true);
    assert.equal(res.checks.styleAlphaBinaryPreserved, true);
    assert.equal(res.checks.styleMaterialFallbacksReported, true);
    assert.equal(res.checks.bundleDurationsVerified, true);
    assert.equal(res.checks.bundleAutonomousCheckValid, true);
    assert.equal(res.bundleVerification.zipVerified, true);
  } finally {
    fs.rmSync(tmpOut, { recursive: true, force: true });
  }
});
