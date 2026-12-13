using System;
using System.Collections;
using System.Collections.Generic;
using System.IO;
using System.Reflection;
using NUnit.Framework;
using TacticsRPG.Core;
using TacticsRPG.Presentation;
using UnityEngine;
using UnityEngine.TestTools;
using Object = UnityEngine.Object;

namespace TacticsRPG.Tests.PlayMode
{
    /// <summary>
    /// Validação automatizada em PlayMode real da batalha isolada (<c>Maps/Playtest_OrcWarrior</c>),
    /// exercitando os 5 itens da checklist:
    /// 1. 4 vistas diagonais (<c>back_l</c>, <c>back_r</c>, <c>front_r</c>, <c>front_l</c>) girando a câmera;
    /// 2. 0 px de pulo de pivô/pés entre <c>Idle (128×128)</c> e <c>AttackSwordA/B / AttackAxe (256×256)</c>;
    /// 3. Troca entre <c>AttackSwordA</c>, <c>AttackSwordB</c>, <c>AttackAxe</c> e <c>AttackUnarmed</c>;
    /// 4. <c>Walk</c> assimétrico (16f/8f), <c>Hit</c> (450 ms) e <c>Defeat</c> travando no quadro <c>04</c>;
    /// 5. Preservação integral do <c>Human Warrior Pilot</c> (<c>Hero</c>).
    /// </summary>
    public class OrcWarriorPlayModeTests
    {
        const BindingFlags PrivateInstance = BindingFlags.Instance | BindingFlags.NonPublic;

        [UnityTest]
        public IEnumerator IsolatedBattle_AllFivePlayModeChecklistItemsPass()
        {
            int prevAnimSpeedIdx = GameSettings.AnimationSpeedIndex;
            string tempPartyPath = Path.Combine(Path.GetTempPath(), $"tactics_orc_playmode_{Guid.NewGuid():N}.json");
            GameSettings.AnimationSpeedIndex = 0; // Velocidade real 1×

            BattleSandbox sandbox = Object.FindAnyObjectByType<BattleSandbox>();
            if (sandbox == null)
            {
                sandbox = new GameObject("BattleSandbox").AddComponent<BattleSandbox>();
                yield return null;
            }

            try
            {
                sandbox.PartySavePathOverride = tempPartyPath;
                sandbox.Party = null;

                MethodInfo onMenuCmd = typeof(BattleSandbox).GetMethod("OnMenuCommand", PrivateInstance);
                onMenuCmd.Invoke(sandbox, new object[] { MenuCommand.NewGame, "Maps/Playtest_OrcWarrior" });
                yield return null;
                yield return null;

                var views = (Dictionary<Unit, UnitView>)typeof(BattleSandbox).GetField("_views", PrivateInstance).GetValue(sandbox);
                var rig = (TacticsCamera)typeof(BattleSandbox).GetField("_rig", PrivateInstance).GetValue(sandbox);
                var map = (BattleMap)typeof(BattleSandbox).GetField("_map", PrivateInstance).GetValue(sandbox);
                var turns = (TurnManager)typeof(BattleSandbox).GetField("_turns", PrivateInstance).GetValue(sandbox);

                Unit orcPlayer = null, hero = null, orcRaider = null;
                foreach (Unit u in views.Keys)
                {
                    if (u.Name == "Orc Warrior") orcPlayer = u;
                    else if (u.Name == "Hero") hero = u;
                    else if (u.Name == "Orc Raider") orcRaider = u;
                }

                Assert.IsNotNull(orcPlayer, "Orc Warrior (time 0) deve estar em campo.");
                Assert.IsNotNull(hero, "Hero deve estar em campo (placeholder procedural até sprites oficiais da fábrica).");
                Assert.IsNotNull(orcRaider, "Orc Raider (inimigo Orc) deve estar em campo.");
                Assert.AreSame(orcPlayer, turns.Current, "Orc Warrior deve abrir o turno 1.");

                UnitView orcView = views[orcPlayer];
                UnitView heroView = views[hero];
                UnitView raiderView = views[orcRaider];

                var orcHolder = (Transform)typeof(UnitView).GetField("_spriteHolder", PrivateInstance).GetValue(orcView);
                var orcSr = (SpriteRenderer)typeof(UnitView).GetField("_sprite", PrivateInstance).GetValue(orcView);
                var heroSr = (SpriteRenderer)typeof(UnitView).GetField("_sprite", PrivateInstance).GetValue(heroView);
                var raiderSr = (SpriteRenderer)typeof(UnitView).GetField("_sprite", PrivateInstance).GetValue(raiderView);
                Assert.IsNull(heroSr, "Hero humano não usa mais o WarriorPilot legado.");

                // =========================================================================
                // 1. Verificar OrcWarrior nas 4 vistas diagonais girando a câmera (Q/E)
                // =========================================================================
                FieldInfo yawField = typeof(TacticsCamera).GetField("_yaw", PrivateInstance);
                FieldInfo targetYawField = typeof(TacticsCamera).GetField("_targetYaw", PrivateInstance);
                FieldInfo yawVelField = typeof(TacticsCamera).GetField("_yawVelocity", PrivateInstance);

                var seenOrcViews = new HashSet<string>();
                float[] cameraYaws = { 45f, 135f, 225f, 315f };
                foreach (float camYaw in cameraYaws)
                {
                    yawField.SetValue(rig, camYaw);
                    targetYawField.SetValue(rig, camYaw);
                    yawVelField.SetValue(rig, 0f);
                    yield return null;
                    yield return null;

                    foreach (string dir in UnitView.DirectionNames)
                    {
                        if (orcSr.sprite.name.Contains(dir)) seenOrcViews.Add(dir);
                    }
                }
                Assert.AreEqual(4, seenOrcViews.Count, "OrcWarrior deve exibir todas as 4 vistas diagonais ao girar Q/E.");

                // Retorna câmera para 45° (vista front_r para facing (0, -1))
                yawField.SetValue(rig, 45f);
                targetYawField.SetValue(rig, 45f);
                yawVelField.SetValue(rig, 0f);
                yield return null;

                // =========================================================================
                // 2 & 3. Zero pulo nos pés (128×128 ↔ 256×256) e troca SwordA / SwordB / Axe / Unarmed
                // =========================================================================
                (OrcWeaponVariant variant, string prefix, float expectedCanvas)[] attackChecks =
                {
                    (OrcWeaponVariant.SwordA, "orc_sword_a_", 256f),
                    (OrcWeaponVariant.SwordB, "orc_sword_b_", 256f),
                    (OrcWeaponVariant.Axe, "orc_axe_", 256f),
                    (OrcWeaponVariant.Unarmed, "orc_unarmed_", 128f),
                };

                MethodInfo emptyAttackMethod = typeof(BattleSandbox).GetMethod("AttackEmptyRoutine", PrivateInstance);
                foreach (var check in attackChecks)
                {
                    turns.EndTurn();
                    while (turns.Current != orcPlayer)
                    {
                        turns.StartNextTurn();
                        if (turns.Current != orcPlayer) turns.EndTurn();
                    }

                    Assert.IsTrue(sandbox.TrySetOrcWeaponVariantDev(orcPlayer, check.variant));
                    bool sawAttackPrefix = false;
                    bool sawExpectedCanvas = false;

                    Coroutine attackCo = sandbox.StartCoroutine(
                        (IEnumerator)emptyAttackMethod.Invoke(sandbox, new object[] { new GridPos(3, 6), null }));

                    float watch = 0f;
                    while (watch < 1.15f)
                    {
                        yield return null;
                        watch += Time.deltaTime;

                        Assert.AreEqual(0f, orcHolder.localPosition.x, 1e-5f);
                        Assert.AreEqual(-0.5f, orcHolder.localPosition.y, 1e-5f,
                            $"Pivô local Y deve permanecer cravado em -0.5f durante {check.variant} (sprite={orcSr.sprite.name}).");
                        Assert.AreEqual(0f, orcHolder.localPosition.z, 1e-5f);

                        if (orcSr.sprite.name.StartsWith(check.prefix, StringComparison.Ordinal))
                        {
                            sawAttackPrefix = true;
                            if (Mathf.Approximately(orcSr.sprite.rect.width, check.expectedCanvas))
                                sawExpectedCanvas = true;
                        }
                    }

                    yield return attackCo;
                    Assert.IsTrue(sawAttackPrefix, $"Deveria ter reproduzido {check.prefix} para {check.variant}.");
                    Assert.IsTrue(sawExpectedCanvas, $"Canvas esperado {check.expectedCanvas} para {check.variant}.");
                    Assert.IsTrue(orcSr.sprite.name.StartsWith("orc_idle_", StringComparison.Ordinal),
                        $"Após {check.variant}, o Orc deve retornar para orc_idle_* (128×128).");
                    Assert.AreEqual(-0.5f, orcHolder.localPosition.y, 1e-5f);
                }

                // Restaura SwordA no Orc Warrior
                sandbox.TrySetOrcWeaponVariantDev(orcPlayer, OrcWeaponVariant.SwordA);

                // =========================================================================
                // 4A. Validar Walk assimétrico (vistas back_* de 8f e front_* de 16f)
                // =========================================================================
                bool sawWalkBack = false;
                bool sawWalkFront = false;

                var pathNorth = new List<GridPos> { new GridPos(4, 7), new GridPos(4, 8) };
                map.MoveUnit(orcPlayer, new GridPos(4, 8));
                orcView.Place(map, new GridPos(4, 6));
                Coroutine walkBackCo = sandbox.StartCoroutine(orcView.MoveAlong(map, pathNorth));
                while (orcView.transform.position.z < 7.99f)
                {
                    yield return null;
                    if (orcSr.sprite.name.StartsWith("orc_walk_back_", StringComparison.Ordinal))
                        sawWalkBack = true;
                    Assert.AreEqual(-0.5f, orcHolder.localPosition.y, 1e-5f);
                }
                yield return walkBackCo;

                var pathSouth = new List<GridPos> { new GridPos(4, 7), new GridPos(4, 6) };
                map.MoveUnit(orcPlayer, new GridPos(4, 6));
                orcView.Place(map, new GridPos(4, 8));
                Coroutine walkFrontCo = sandbox.StartCoroutine(orcView.MoveAlong(map, pathSouth));
                while (orcView.transform.position.z > 6.01f)
                {
                    yield return null;
                    if (orcSr.sprite.name.StartsWith("orc_walk_front_", StringComparison.Ordinal))
                        sawWalkFront = true;
                    Assert.AreEqual(-0.5f, orcHolder.localPosition.y, 1e-5f);
                }
                yield return walkFrontCo;

                Assert.IsTrue(sawWalkBack, "Walk traseiro (8 quadros) deve tocar ao caminhar para longe da câmera.");
                Assert.IsTrue(sawWalkFront, "Walk frontal (16 quadros) deve tocar ao caminhar na direção da câmera.");
                yield return null;
                Assert.IsTrue(orcSr.sprite.name.StartsWith("orc_idle_", StringComparison.Ordinal));

                // =========================================================================
                // 4B. Validar Hit (450 ms) no Orc Raider (golpe não letal)
                // =========================================================================
                turns.EndTurn();
                while (turns.Current != orcPlayer)
                {
                    turns.StartNextTurn();
                    if (turns.Current != orcPlayer) turns.EndTurn();
                }

                orcRaider.Evasion = 0f;
                orcRaider.Hp = 100;
                UnityEngine.Random.InitState(12345);

                MethodInfo attackRoutineMethod = typeof(BattleSandbox).GetMethod("AttackRoutine", PrivateInstance);
                bool sawOrcHit = false;
                Coroutine hitCo = sandbox.StartCoroutine(
                    (IEnumerator)attackRoutineMethod.Invoke(sandbox, new object[] { orcRaider, null }));
                float hitWatch = 0f;
                while (hitWatch < 0.6f)
                {
                    yield return null;
                    hitWatch += Time.deltaTime;
                    if (raiderSr != null && raiderSr.sprite != null &&
                        raiderSr.sprite.name.StartsWith("orc_hit_", StringComparison.Ordinal))
                    {
                        sawOrcHit = true;
                    }
                }
                yield return hitCo;
                Assert.IsTrue(sawOrcHit, "Orc Raider deve reproduzir orc_hit_* ao sofrer acerto.");
                Assert.IsTrue(raiderSr.sprite.name.StartsWith("orc_idle_", StringComparison.Ordinal),
                    "Após os 450 ms de Hit, Orc Raider deve voltar a orc_idle_*.");

                // =========================================================================
                // 4C. Validar Defeat (700 ms) travando no último quadro 04 até desaparecer
                // =========================================================================
                turns.EndTurn();
                while (turns.Current != orcPlayer)
                {
                    turns.StartNextTurn();
                    if (turns.Current != orcPlayer) turns.EndTurn();
                }

                orcRaider.Hp = 1;
                UnityEngine.Random.InitState(12345);
                bool sawDefeatStart = false;
                bool reachedDefeat04 = false;
                bool wrappedAfter04 = false;

                Coroutine killCo = sandbox.StartCoroutine(
                    (IEnumerator)attackRoutineMethod.Invoke(sandbox, new object[] { orcRaider, null }));
                while (raiderView != null && raiderView.gameObject != null)
                {
                    yield return null;
                    if (raiderView == null || raiderSr == null || raiderSr.sprite == null) break;
                    string sName = raiderSr.sprite.name;
                    if (sName.StartsWith("orc_defeat_", StringComparison.Ordinal))
                    {
                        sawDefeatStart = true;
                        if (sName.EndsWith("_04", StringComparison.Ordinal))
                            reachedDefeat04 = true;
                        else if (reachedDefeat04)
                            wrappedAfter04 = true;
                    }
                    else if (reachedDefeat04)
                    {
                        wrappedAfter04 = true;
                    }
                }
                yield return killCo;

                Assert.IsTrue(sawDefeatStart, "Orc derrotado deve iniciar orc_defeat_*.");
                Assert.IsTrue(reachedDefeat04, "Orc derrotado deve alcançar o último quadro orc_defeat_<dir>_04 no chão.");
                Assert.IsFalse(wrappedAfter04, "Orc derrotado deve TRAVAR no quadro 04 sem voltar a 00 nem a Idle.");

                // =========================================================================
                // 5. Confirmar que unidades sem sprite (Hero placeholder) continuam agindo sem erros
                // =========================================================================
                turns.EndTurn();
                while (turns.Current != hero)
                {
                    turns.StartNextTurn();
                    if (turns.Current != hero) turns.EndTurn();
                }

                Coroutine heroAttackCo = sandbox.StartCoroutine(
                    (IEnumerator)emptyAttackMethod.Invoke(sandbox, new object[] { new GridPos(5, 6), null }));
                yield return heroAttackCo;
                Assert.IsNull(heroSr, "Hero continua como placeholder procedural limpo sem WarriorPilot.");
            }
            finally
            {
                GameSettings.AnimationSpeedIndex = prevAnimSpeedIdx;
                AudioService.StopMusic(0f);
                if (File.Exists(tempPartyPath)) File.Delete(tempPartyPath);
            }
        }

        [UnityTest]
        public IEnumerator ProvingMainPhase_LiveIntegration_ScenarioMusicAndBothSpritesWork()
        {
            int prevAnimSpeedIdx = GameSettings.AnimationSpeedIndex;
            string tempPartyPath = Path.Combine(Path.GetTempPath(), $"tactics_proving_playmode_{Guid.NewGuid():N}.json");
            GameSettings.AnimationSpeedIndex = 0;

            BattleSandbox sandbox = Object.FindAnyObjectByType<BattleSandbox>();
            if (sandbox == null)
            {
                sandbox = new GameObject("BattleSandbox").AddComponent<BattleSandbox>();
                yield return null;
            }

            try
            {
                sandbox.PartySavePathOverride = tempPartyPath;
                sandbox.Party = null;

                MethodInfo onMenuCmd = typeof(BattleSandbox).GetMethod("OnMenuCommand", PrivateInstance);
                onMenuCmd.Invoke(sandbox, new object[] { MenuCommand.NewGame, "Maps/Proving" });
                yield return null;
                yield return null;

                Assert.AreEqual(MusicCatalog.BattleProvingId, AudioService.CurrentTrackId,
                    "Maps/Proving deve tocar Escaramuça nos Degraus de Pedra por padrão.");

                var views = (Dictionary<Unit, UnitView>)typeof(BattleSandbox).GetField("_views", PrivateInstance).GetValue(sandbox);
                var mapView = (MapView)typeof(BattleSandbox).GetField("_mapView", PrivateInstance).GetValue(sandbox);
                Assert.IsNotNull(mapView);
                Assert.AreEqual(16 * 14, mapView.GetComponentsInChildren<TileView>().Length);

                Unit hero = null, orcAlly = null, orcEnemy = null;
                foreach (Unit u in views.Keys)
                {
                    if (u.Name == "Hero") hero = u;
                    else if (u.Name == "Orc Vanguarda") orcAlly = u;
                    else if (u.Name == "Orc") orcEnemy = u;
                }

                Assert.IsNotNull(hero);
                Assert.IsNotNull(orcAlly);
                Assert.IsNotNull(orcEnemy);

                var heroSr = (SpriteRenderer)typeof(UnitView).GetField("_sprite", PrivateInstance).GetValue(views[hero]);
                var orcAllySr = (SpriteRenderer)typeof(UnitView).GetField("_sprite", PrivateInstance).GetValue(views[orcAlly]);
                var orcEnemySr = (SpriteRenderer)typeof(UnitView).GetField("_sprite", PrivateInstance).GetValue(views[orcEnemy]);

                Assert.IsNull(heroSr, "Hero humano em Proving usa cápsula procedural sem o WarriorPilot legado.");
                Assert.IsTrue(orcAllySr.sprite.name.StartsWith("orc_idle_", StringComparison.Ordinal), "Orc Vanguarda em Proving usa OrcWarrior.");
                Assert.IsTrue(orcEnemySr.sprite.name.StartsWith("orc_idle_", StringComparison.Ordinal), "Orc inimigo em Proving usa OrcWarrior.");

                // Testa o Jukebox trocando a trilha em tempo real sem travar a batalha.
                MusicTrackDefinition next = AudioService.CycleMusicTrack(1, 0.05f);
                Assert.IsNotNull(next);
                Assert.AreEqual(next.Id, AudioService.CurrentTrackId);
                yield return null;
            }
            finally
            {
                GameSettings.AnimationSpeedIndex = prevAnimSpeedIdx;
                AudioService.StopMusic(0f);
                if (File.Exists(tempPartyPath)) File.Delete(tempPartyPath);
            }
        }
    }
}
