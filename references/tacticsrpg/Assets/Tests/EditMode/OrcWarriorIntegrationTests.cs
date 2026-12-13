using System;
using System.Collections.Generic;
using System.Reflection;
using NUnit.Framework;
using TacticsRPG.Core;
using TacticsRPG.Presentation;
using UnityEditor;
using UnityEngine;
using Object = UnityEngine.Object;

namespace TacticsRPG.Tests
{
    /// <summary>
    /// Suíte de integração do MVP <c>OrcWarrior</c> (<c>orc-v1</c> / Verde Warcraft):
    /// valida os 291 PNGs importados (FullRect + Custom Pivot 128/256 + Point + Uncompressed + PPU 100),
    /// o parser de <c>factory-manifest.json</c>, o deslocamento zero de pés entre 128×128 e 256×256,
    /// a troca entre <c>AttackSwordA</c>/<c>AttackSwordB</c>/<c>AttackAxe</c>/<c>AttackUnarmed</c>,
    /// o <c>Walk</c> assimétrico (16f front / 8f back), o travamento de <c>Defeat</c> no quadro 04 e
    /// a preservação 100% do <c>Human Warrior Pilot</c> (<c>Hero</c>).
    /// </summary>
    [TestFixture]
    public class OrcWarriorIntegrationTests
    {
        const BindingFlags PrivateInstance = BindingFlags.Instance | BindingFlags.NonPublic;

        [Test]
        public void AssetInventory_All291PngsHaveFullRectPointUncompressedAndExactCustomPivots()
        {
            TextAsset manifest = Resources.Load<TextAsset>("Characters/OrcWarrior/factory-manifest");
            Assert.IsNotNull(manifest, "factory-manifest.json deve carregar via Resources.");

            Dictionary<string, int[]> parsed = UnitVisuals.ParseManifestClipDurations(manifest.text, out float scale);
            Assert.AreEqual(1.15f, scale, 1e-4f, "recommendedScale do manifesto deve ser 1.15.");
            Assert.AreEqual(32, parsed.Count, "O manifesto deve expor exatamente 32 clipes (4 direções × 8 estados).");

            string[] guids = AssetDatabase.FindAssets("", new[] { "Assets/Resources/Characters/OrcWarrior" });
            int pngCount = 0;
            int body128Count = 0;
            int armed256Count = 0;
            int weapon96Count = 0;

            foreach (string guid in guids)
            {
                string path = AssetDatabase.GUIDToAssetPath(guid);
                if (!path.EndsWith(".png", StringComparison.OrdinalIgnoreCase)) continue;
                pngCount++;

                var importer = AssetImporter.GetAtPath(path) as TextureImporter;
                Assert.IsNotNull(importer, $"TextureImporter ausente em {path}");
                Assert.AreEqual(TextureImporterType.Sprite, importer.textureType, path);
                Assert.AreEqual(SpriteImportMode.Single, importer.spriteImportMode, path);
                Assert.AreEqual(100f, importer.spritePixelsPerUnit, 1e-4f, path);
                Assert.AreEqual(FilterMode.Point, importer.filterMode, path);
                Assert.IsFalse(importer.mipmapEnabled, path);
                Assert.AreEqual(TextureImporterCompression.Uncompressed, importer.textureCompression, path);

                var settings = new TextureImporterSettings();
                importer.ReadTextureSettings(settings);
                Assert.AreEqual(SpriteMeshType.FullRect, settings.spriteMeshType, $"FullRect obrigatório em {path}");

                string resourcePath = path
                    .Substring("Assets/Resources/".Length, path.Length - "Assets/Resources/".Length - ".png".Length);
                Sprite sprite = Resources.Load<Sprite>(resourcePath);
                Assert.IsNotNull(sprite, $"Resources.Load<Sprite> falhou para {resourcePath}");

                bool isArmed256 = path.Contains("/AttackSwordA/") || path.Contains("/AttackSwordB/") || path.Contains("/AttackAxe/");
                bool isWeaponIcon = path.Contains("/Weapons/");

                if (isArmed256)
                {
                    armed256Count++;
                    Assert.AreEqual(new Rect(0f, 0f, 256f, 256f), sprite.rect, $"FullRect 256×256 esperado em {path}");
                    Assert.AreEqual((int)SpriteAlignment.Custom, settings.spriteAlignment, path);
                    Assert.AreEqual(0.5f, settings.spritePivot.x, 1e-5f, path);
                    Assert.AreEqual(66f / 256f, settings.spritePivot.y, 1e-5f, path);
                    Assert.AreEqual(128f, sprite.pivot.x, 1e-3f, $"Pivot X em px para {path}");
                    Assert.AreEqual(66f, sprite.pivot.y, 1e-3f, $"Pivot Y em px (groundY=190) para {path}");
                }
                else if (isWeaponIcon)
                {
                    weapon96Count++;
                    Assert.AreEqual(new Rect(0f, 0f, 96f, 96f), sprite.rect, $"Ícone 96×96 esperado em {path}");
                }
                else
                {
                    body128Count++;
                    Assert.AreEqual(new Rect(0f, 0f, 128f, 128f), sprite.rect, $"FullRect 128×128 esperado em {path}");
                    Assert.AreEqual((int)SpriteAlignment.Custom, settings.spriteAlignment, path);
                    Assert.AreEqual(0.5f, settings.spritePivot.x, 1e-5f, path);
                    Assert.AreEqual(2f / 128f, settings.spritePivot.y, 1e-5f, path);
                    Assert.AreEqual(64f, sprite.pivot.x, 1e-3f, $"Pivot X em px para {path}");
                    Assert.AreEqual(2f, sprite.pivot.y, 1e-3f, $"Pivot Y em px (groundY=126) para {path}");
                }
            }

            Assert.AreEqual(291, pngCount, "Devem existir exatamente 291 PNGs em Characters/OrcWarrior.");
            Assert.AreEqual(128, body128Count, "128 PNGs corporais 128×128 (Idle 20 + Walk 48 + Unarmed 20 + Hit 20 + Defeat 20).");
            Assert.AreEqual(160, armed256Count, "160 PNGs armados 256×256 (SwordA 56 + SwordB 56 + Axe 48).");
            Assert.AreEqual(3, weapon96Count, "3 ícones isolados de armas 96×96.");
        }

        [Test]
        public void LegacyWarriorPilotRemoved_AndHeroSwitchesToOrcWarriorWhenRaceIsOrc()
        {
            Assert.IsNull(Resources.Load<Sprite>("Characters/WarriorPilot/warrior_pilot_mvp1_static_128"),
                "Assets legados de WarriorPilot foram removidos.");

            var humanHero = new Unit("Hero", BattleObjectives.DefaultPlayerTeam) { IsKey = true, RaceId = Races.Human.Id };
            Assert.IsFalse(UnitVisuals.IsOrcWarrior(humanHero));
            Assert.IsNull(UnitVisuals.SpriteFor(humanHero), "Hero humano usa cápsula procedural até novos sprites oficiais da fábrica.");
            Assert.AreEqual(1f, UnitVisuals.ScaleFor(humanHero), 1e-5f);

            var orcHero = new Unit("Hero", BattleObjectives.DefaultPlayerTeam) { IsKey = true, RaceId = Races.Orc.Id };
            Assert.IsTrue(UnitVisuals.IsOrcWarrior(orcHero), "Quando o Hero adota a raça Orc na Preparação, recebe o perfil OrcWarrior.");
            Assert.IsTrue(UnitVisuals.UsesGroundPivot(orcHero));
            Assert.IsTrue(UnitVisuals.UsesHalfCycleWalkSteps(orcHero));
            Assert.AreEqual(1.15f, UnitVisuals.ScaleFor(orcHero), 1e-5f);
            Assert.IsNotNull(UnitVisuals.SpriteFor(orcHero));
        }

        [Test]
        public void OrcWarrior_AttackOnlyPolicy_SelectsSwordASwordBAxeUnarmedWhileBodyClipsStayUnarmed()
        {
            var orc = new Unit("Orc Warrior", BattleObjectives.DefaultPlayerTeam) { Weapon = Weapons.Sword };
            Assert.IsTrue(UnitVisuals.IsOrcWarrior(orc));
            Assert.IsTrue(UnitVisuals.UsesGroundPivot(orc));
            Assert.IsTrue(UnitVisuals.UsesHalfCycleWalkSteps(orc));
            Assert.AreEqual(1.15f, UnitVisuals.ScaleFor(orc), 1e-5f);

            Sprite[] dirs = UnitVisuals.DirectionsFor(orc);
            Assert.IsNotNull(dirs);
            Assert.IsTrue(dirs[UnitVisuals.BackLeft].name.StartsWith("orc_idle_back_l_00", StringComparison.Ordinal));
            Assert.IsTrue(dirs[UnitVisuals.BackRight].name.StartsWith("orc_idle_back_r_00", StringComparison.Ordinal));
            Assert.IsTrue(dirs[UnitVisuals.FrontRight].name.StartsWith("orc_idle_front_r_00", StringComparison.Ordinal));
            Assert.IsTrue(dirs[UnitVisuals.FrontLeft].name.StartsWith("orc_idle_front_l_00", StringComparison.Ordinal));

            Sprite[][] idleBefore = UnitVisuals.IdleFramesFor(orc);
            Sprite[][] walkBefore = UnitVisuals.WalkFramesFor(orc);
            Sprite[][] hitBefore = UnitVisuals.HitFramesFor(orc);
            Sprite[][] defeatBefore = UnitVisuals.DefeatFramesFor(orc);

            Assert.AreEqual(16, walkBefore[UnitVisuals.FrontRight].Length);
            Assert.AreEqual(16, walkBefore[UnitVisuals.FrontLeft].Length);
            Assert.AreEqual(8, walkBefore[UnitVisuals.BackRight].Length);
            Assert.AreEqual(8, walkBefore[UnitVisuals.BackLeft].Length);

            // 1. Default Sword → AttackSwordA (recruit-sword, 14f, 730ms)
            Assert.AreEqual(OrcWeaponVariant.SwordA, UnitVisuals.ResolveOrcWeaponVariant(orc));
            Sprite[][] swordA = UnitVisuals.AttackFramesFor(orc);
            Assert.AreEqual(14, swordA[UnitVisuals.FrontRight].Length);
            Assert.IsTrue(swordA[UnitVisuals.FrontRight][8].name.StartsWith("orc_sword_a_front_r_08", StringComparison.Ordinal));
            Assert.AreEqual(0.730f, UnitView.ClipDurationSeconds(14, UnitVisuals.AttackDurationsFor(orc)[UnitVisuals.FrontRight], 0.09f), 1e-4f);
            Assert.IsNotNull(UnitVisuals.OrcWeaponIconFor(OrcWeaponVariant.SwordA));

            // 2. Faceted Sword B (por arma nomeada ou override) → AttackSwordB (faceted-sword-b, 14f, 730ms)
            orc.Weapon = new Weapon(WeaponKind.Sword, UnitVisuals.OrcSwordBWeaponId, power: 16, accuracy: 0.90f);
            Assert.AreEqual(OrcWeaponVariant.SwordB, UnitVisuals.ResolveOrcWeaponVariant(orc));
            Sprite[][] swordB = UnitVisuals.AttackFramesFor(orc);
            Assert.AreEqual(14, swordB[UnitVisuals.FrontRight].Length);
            Assert.IsTrue(swordB[UnitVisuals.FrontRight][8].name.StartsWith("orc_sword_b_front_r_08", StringComparison.Ordinal));
            Assert.AreNotSame(swordA[UnitVisuals.FrontRight][8], swordB[UnitVisuals.FrontRight][8]);
            Assert.AreEqual(0.730f, UnitView.ClipDurationSeconds(14, UnitVisuals.AttackDurationsFor(orc)[UnitVisuals.FrontRight], 0.09f), 1e-4f);
            Assert.IsNotNull(UnitVisuals.OrcWeaponIconFor(OrcWeaponVariant.SwordB));

            // 3. Axe → AttackAxe (militia-axe, 12f, 1005ms)
            orc.Weapon = Weapons.Axe;
            Assert.AreEqual(OrcWeaponVariant.Axe, UnitVisuals.ResolveOrcWeaponVariant(orc));
            Sprite[][] axe = UnitVisuals.AttackFramesFor(orc);
            Assert.AreEqual(12, axe[UnitVisuals.FrontRight].Length);
            Assert.IsTrue(axe[UnitVisuals.FrontRight][6].name.StartsWith("orc_axe_front_r_06", StringComparison.Ordinal));
            Assert.AreEqual(1.005f, UnitView.ClipDurationSeconds(12, UnitVisuals.AttackDurationsFor(orc)[UnitVisuals.FrontRight], 0.09f), 1e-4f);
            Assert.IsNotNull(UnitVisuals.OrcWeaponIconFor(OrcWeaponVariant.Axe));

            // 4. Unarmed → AttackUnarmed (5f, 450ms)
            orc.Weapon = null;
            Assert.AreEqual(OrcWeaponVariant.Unarmed, UnitVisuals.ResolveOrcWeaponVariant(orc));
            Sprite[][] unarmed = UnitVisuals.AttackFramesFor(orc);
            Assert.AreEqual(5, unarmed[UnitVisuals.FrontRight].Length);
            Assert.IsTrue(unarmed[UnitVisuals.FrontRight][2].name.StartsWith("orc_unarmed_front_r_02", StringComparison.Ordinal));
            Assert.AreEqual(0.450f, UnitView.ClipDurationSeconds(5, UnitVisuals.AttackDurationsFor(orc)[UnitVisuals.FrontRight], 0.09f), 1e-4f);
            Assert.IsNull(UnitVisuals.OrcWeaponIconFor(OrcWeaponVariant.Unarmed));

            // Política attack-only-v1: Idle, Walk, Hit e Defeat nunca mudam com a arma.
            Assert.AreSame(idleBefore, UnitVisuals.IdleFramesFor(orc));
            Assert.AreSame(walkBefore, UnitVisuals.WalkFramesFor(orc));
            Assert.AreSame(hitBefore, UnitVisuals.HitFramesFor(orc));
            Assert.AreSame(defeatBefore, UnitVisuals.DefeatFramesFor(orc));
        }

        [Test]
        public void UnitView_GroundPivot_MaintainsZeroFootDisplacementBetween128BodyAnd256ArmedAttacksInAll4Views()
        {
            BattleMap map = TestHelpers.Flat(4, 4);
            var orc = TestHelpers.Place(map, 0, 1, 1, "Orc Warrior", new GridPos(0, -1));
            orc.Weapon = Weapons.Sword;

            var camGo = new GameObject("TestMainCamera");
            camGo.tag = "MainCamera";
            Camera cam = camGo.AddComponent<Camera>();
            UnitView view = null;

            try
            {
                view = UnitView.Create(orc, Color.white, map, UnitVisuals.SpriteFor(orc), UnitVisuals.ScaleFor(orc));
                view.UseGroundPivot(true);
                view.UseHalfCycleWalkSteps(true);
                view.UseDirectionalSprites(UnitVisuals.DirectionsFor(orc));
                view.UseIdleFrames(UnitVisuals.IdleFramesFor(orc), UnitVisuals.IdleDurationsFor(orc));
                view.UseWalkFrames(UnitVisuals.WalkFramesFor(orc));

                var holder = (Transform)typeof(UnitView).GetField("_spriteHolder", PrivateInstance).GetValue(view);
                var sr = (SpriteRenderer)typeof(UnitView).GetField("_sprite", PrivateInstance).GetValue(view);
                MethodInfo lateUpdate = typeof(UnitView).GetMethod("LateUpdate", PrivateInstance);
                FieldInfo overrideTime = typeof(UnitView).GetField("_overrideTime", PrivateInstance);

                float expectedTileTopY = MapView.TileTop(map, orc.Pos).y;
                Assert.AreEqual(new Vector3(0f, -0.5f, 0f), holder.localPosition);
                Assert.AreEqual(expectedTileTopY, holder.position.y, 1e-5f);

                OrcWeaponVariant[] variants =
                {
                    OrcWeaponVariant.SwordA,
                    OrcWeaponVariant.SwordB,
                    OrcWeaponVariant.Axe,
                    OrcWeaponVariant.Unarmed,
                };

                // Gira a câmera pelas 4 diagonais (Q/E: 45°, 135°, 225°, 315°) e transiciona Idle → Attack → Idle.
                float[] camYaws = { 45f, 135f, 225f, 315f };
                foreach (float yaw in camYaws)
                {
                    cam.transform.rotation = Quaternion.Euler(30f, yaw, 0f);
                    lateUpdate.Invoke(view, null);
                    Assert.AreEqual(128f, sr.sprite.rect.width, 1e-3f, $"Idle deve ser 128×128 em yaw={yaw}");
                    Assert.AreEqual(new Vector3(0f, -0.5f, 0f), holder.localPosition);
                    Assert.AreEqual(expectedTileTopY, holder.position.y, 1e-5f);

                    foreach (OrcWeaponVariant variant in variants)
                    {
                        UnitVisuals.SetOrcWeaponVariant(orc, variant);
                        Sprite[][] attackClip = UnitVisuals.AttackFramesFor(orc);
                        int[][] attackDurs = UnitVisuals.AttackDurationsFor(orc);
                        view.PlayOneShot(attackClip, UnitView.AttackSecondsPerFrame, attackDurs);

                        // Inspeciona o quadro de impacto (onde a lâmina desce abaixo de groundY=190 nos 256×256).
                        float contactTime = variant == OrcWeaponVariant.Axe ? 0.42f : 0.33f;
                        overrideTime.SetValue(view, contactTime);
                        lateUpdate.Invoke(view, null);

                        float expectedSize = variant == OrcWeaponVariant.Unarmed ? 128f : 256f;
                        Assert.AreEqual(expectedSize, sr.sprite.rect.width, 1e-3f);
                        Assert.AreEqual(new Vector3(0f, -0.5f, 0f), holder.localPosition,
                            $"Zero pulo vertical em {variant} yaw={yaw}");
                        Assert.AreEqual(expectedTileTopY, holder.position.y, 1e-5f);

                        // Expira o one-shot e confirma retorno limpo para Idle 128×128 sem deslocamento nos pés.
                        overrideTime.SetValue(view, 2.0f);
                        lateUpdate.Invoke(view, null);
                        Assert.AreEqual(128f, sr.sprite.rect.width, 1e-3f);
                        Assert.AreEqual(new Vector3(0f, -0.5f, 0f), holder.localPosition);
                        Assert.AreEqual(expectedTileTopY, holder.position.y, 1e-5f);
                    }
                }
            }
            finally
            {
                if (view != null) Object.DestroyImmediate(view.gameObject);
                Object.DestroyImmediate(camGo);
            }
        }

        [Test]
        public void TimingAndWalk_ManifestDurationsAsymmetricWalkAndDefeatFrame04LockAreExact()
        {
            var orc = new Unit("Orc", 1) { Weapon = Weapons.Sword };

            // 1. Idle: [400, 450, 500, 450, 400] = 2200 ms em loop
            int[] idleMs = UnitVisuals.IdleDurationsFor(orc)[UnitVisuals.FrontRight];
            CollectionAssert.AreEqual(new[] { 400, 450, 500, 450, 400 }, idleMs);
            Assert.AreEqual(0, UnitView.TimedFrameIndex(0.000f, 5, idleMs, 0.24f, loop: true));
            Assert.AreEqual(0, UnitView.TimedFrameIndex(0.399f, 5, idleMs, 0.24f, loop: true));
            Assert.AreEqual(1, UnitView.TimedFrameIndex(0.401f, 5, idleMs, 0.24f, loop: true));
            Assert.AreEqual(2, UnitView.TimedFrameIndex(0.851f, 5, idleMs, 0.24f, loop: true));
            Assert.AreEqual(3, UnitView.TimedFrameIndex(1.351f, 5, idleMs, 0.24f, loop: true));
            Assert.AreEqual(4, UnitView.TimedFrameIndex(1.801f, 5, idleMs, 0.24f, loop: true));
            Assert.AreEqual(0, UnitView.TimedFrameIndex(2.201f, 5, idleMs, 0.24f, loop: true)); // fecha o loop em 2200 ms

            // 2. AttackSwordA/B: contato em F08 @ 325 ms (total 730 ms)
            int[] swordMs = UnitVisuals.AttackDurationsFor(orc)[UnitVisuals.FrontRight];
            Assert.AreEqual(7, UnitView.TimedFrameIndex(0.324f, 14, swordMs, 0.09f, loop: false));
            Assert.AreEqual(8, UnitView.TimedFrameIndex(0.326f, 14, swordMs, 0.09f, loop: false));
            Assert.AreEqual(13, UnitView.TimedFrameIndex(0.720f, 14, swordMs, 0.09f, loop: false));

            // 3. AttackAxe: contato pesado em F06 @ 410 ms (total 1005 ms)
            orc.Weapon = Weapons.Axe;
            int[] axeMs = UnitVisuals.AttackDurationsFor(orc)[UnitVisuals.FrontRight];
            Assert.AreEqual(5, UnitView.TimedFrameIndex(0.409f, 12, axeMs, 0.09f, loop: false));
            Assert.AreEqual(6, UnitView.TimedFrameIndex(0.411f, 12, axeMs, 0.09f, loop: false));
            Assert.AreEqual(11, UnitView.TimedFrameIndex(1.000f, 12, axeMs, 0.09f, loop: false));

            // 4. Hit: [45, 95, 115, 95, 100] = 450 ms
            int[] hitMs = UnitVisuals.HitDurationsFor(orc)[UnitVisuals.FrontRight];
            CollectionAssert.AreEqual(new[] { 45, 95, 115, 95, 100 }, hitMs);
            Assert.AreEqual(0.450f, UnitView.ClipDurationSeconds(5, hitMs, 0.08f), 1e-4f);

            // 5. Defeat: [70, 95, 115, 130, 290] = 700 ms e TRAVA permanentemente no quadro 04
            int[] defeatMs = UnitVisuals.DefeatDurationsFor(orc)[UnitVisuals.FrontRight];
            CollectionAssert.AreEqual(new[] { 70, 95, 115, 130, 290 }, defeatMs);
            Assert.AreEqual(3, UnitView.TimedFrameIndex(0.409f, 5, defeatMs, 0.12f, loop: false));
            Assert.AreEqual(4, UnitView.TimedFrameIndex(0.411f, 5, defeatMs, 0.12f, loop: false));
            Assert.AreEqual(4, UnitView.TimedFrameIndex(0.700f, 5, defeatMs, 0.12f, loop: false));
            Assert.AreEqual(4, UnitView.TimedFrameIndex(3.500f, 5, defeatMs, 0.12f, loop: false),
                "Defeat nunca deve fazer wrap para o quadro 00 após 700 ms.");

            // 6. Walk assimétrico: front_* = 16 quadros (8/passo), back_* = 8 quadros (4/passo)
            Assert.AreEqual(8, UnitView.WalkFramesPerStepFor(16, halfCyclePerStep: true));
            Assert.AreEqual(4, UnitView.WalkFramesPerStepFor(8, halfCyclePerStep: true));
            Assert.AreEqual(3, UnitView.WalkFramesPerStepFor(6, halfCyclePerStep: false)); // WarriorPilot intacto

            Assert.AreEqual(0, UnitView.WalkFrameIndex(0, 0.0f, 8, 16));
            Assert.AreEqual(7, UnitView.WalkFrameIndex(0, 0.99f, 8, 16));
            Assert.AreEqual(8, UnitView.WalkFrameIndex(1, 0.0f, 8, 16));
            Assert.AreEqual(15, UnitView.WalkFrameIndex(1, 0.99f, 8, 16));

            Assert.AreEqual(0, UnitView.WalkFrameIndex(0, 0.0f, 4, 8));
            Assert.AreEqual(3, UnitView.WalkFrameIndex(0, 0.99f, 4, 8));
            Assert.AreEqual(4, UnitView.WalkFrameIndex(1, 0.0f, 4, 8));
            Assert.AreEqual(7, UnitView.WalkFrameIndex(1, 0.99f, 4, 8));
        }

        [Test]
        public void SandboxAndMaps_PlaytestOrcWarriorLoadsAndDevSwitcherTogglesAllVariants()
        {
            MapData mapData = Resources.Load<MapData>("Maps/Playtest_OrcWarrior");
            Assert.IsNotNull(mapData, "Mapa isolado Playtest_OrcWarrior deve carregar de Resources/Maps.");
            BattleMap battleMap = mapData.ToBattleMap();
            Assert.AreEqual(10, battleMap.Width);
            Assert.AreEqual(10, battleMap.Depth);
            Assert.GreaterOrEqual(mapData.spawns.Count, 4);

            var go = new GameObject("SandboxOrcDevTest");
            try
            {
                BattleSandbox sandbox = go.AddComponent<BattleSandbox>();
                sandbox.enabled = false;
                var orc = new Unit("Orc Warrior", BattleObjectives.DefaultPlayerTeam);
                var hero = new Unit("Hero", BattleObjectives.DefaultPlayerTeam) { IsKey = true };

                Assert.IsFalse(sandbox.TrySetOrcWeaponVariantDev(hero, OrcWeaponVariant.SwordB),
                    "O switcher Dev de arma Orc não deve alterar unidades não-Orc.");

                Assert.IsTrue(sandbox.TrySetOrcWeaponVariantDev(orc, OrcWeaponVariant.SwordB));
                Assert.AreEqual(OrcWeaponVariant.SwordB, UnitVisuals.ResolveOrcWeaponVariant(orc));
                Assert.AreEqual(WeaponKind.Sword, orc.Weapon.Kind);

                Assert.IsTrue(sandbox.TrySetOrcWeaponVariantDev(orc, OrcWeaponVariant.Axe));
                Assert.AreEqual(OrcWeaponVariant.Axe, UnitVisuals.ResolveOrcWeaponVariant(orc));
                Assert.AreEqual(WeaponKind.Axe, orc.Weapon.Kind);

                Assert.IsTrue(sandbox.TrySetOrcWeaponVariantDev(orc, OrcWeaponVariant.Unarmed));
                Assert.AreEqual(OrcWeaponVariant.Unarmed, UnitVisuals.ResolveOrcWeaponVariant(orc));

                Assert.IsTrue(sandbox.TrySetOrcWeaponVariantDev(orc, OrcWeaponVariant.SwordA));
                Assert.AreEqual(OrcWeaponVariant.SwordA, UnitVisuals.ResolveOrcWeaponVariant(orc));
            }
            finally
            {
                Object.DestroyImmediate(go);
            }
        }
    }
}
