using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using NUnit.Framework;
using TacticsRPG.Core;
using TacticsRPG.EditorTools;
using TacticsRPG.Presentation;
using UnityEditor;
using UnityEngine;
using Object = UnityEngine.Object;

namespace TacticsRPG.Tests
{
    /// <summary>
    /// Guardrails automatizados de unicidade visual e governança Factory → Quarentena → Resources
    /// em EditMode (<c>Docs/Art/VISUAL_GUARDRAILS.md</c> e <c>Docs/Art/AUDITORIA_ANTI_AI_SLOP_PERSONAGENS.md</c>):
    /// impede que assets com compressão, filtro bilinear, mipmaps, sem FullRect, com alfa parcial
    /// (anti-aliasing/halo), cópias diretas não promovidas, pacotes adulterados, aprovações obsoletas
    /// ou candidatos rejeitados entrem em <c>Assets/Resources/</c>.
    /// </summary>
    [TestFixture]
    public sealed class VisualGuardrailsAuditTests
    {
        static string ProjectRoot => Path.GetFullPath(Path.Combine(Application.dataPath, ".."));

        [Test]
        public void GuardrailsDocumentation_ExistsWithAll5SectionsAndZeroPendingDecisions()
        {
            string mainDoc = Path.Combine(ProjectRoot, "Docs", "Art", "VISUAL_GUARDRAILS.md");
            string extendedDoc = Path.Combine(ProjectRoot, "Docs", "Art", "VISUAL_GUARDRAILS_EXTENDED_DOMAINS.md");

            Assert.IsTrue(File.Exists(mainDoc), "Docs/Art/VISUAL_GUARDRAILS.md obrigatório.");
            Assert.IsTrue(File.Exists(extendedDoc), "Docs/Art/VISUAL_GUARDRAILS_EXTENDED_DOMAINS.md obrigatório.");

            string text = File.ReadAllText(mainDoc);
            Assert.IsTrue(text.Contains("### 1. BRECHAS DE AMBIGUIDADE NA DOCUMENTAÇÃO ATUAL"), "Seção 1 ausente.");
            Assert.IsTrue(text.Contains("### 2. CONTRATO DE UNICIDADE (REGRAS IMUTÁVEIS)"), "Seção 2 ausente.");
            Assert.IsTrue(text.Contains("### 3. TRAVA DE PRODUÇÃO E PROMPTS"), "Seção 3 ausente.");
            Assert.IsTrue(text.Contains("### 4. PROTOCOLO DE CORREÇÃO DE FALTA DE UNICIDADE (TRIAGEM DE ASSETS EXISTENTES)"), "Seção 4 ausente.");
            Assert.IsTrue(text.Contains("### 5. GATE BINÁRIO DE APROVAÇÃO (PASSA / REPROVA)"), "Seção 5 ausente.");
            Assert.IsFalse(text.Contains("[DECISÃO PENDENTE]"), "Nenhuma [DECISÃO PENDENTE] deve restar aberta no guardrail.");
        }

        [Test]
        public void Quarantine_ExistsOutsideResourcesAndNeverLeaksIntoResources()
        {
            string quarantineDir = Path.Combine(ProjectRoot, "Assets", "Art", "Quarantine");
            Assert.IsTrue(Directory.Exists(quarantineDir), "Pasta física Assets/Art/Quarantine deve existir fora de Resources/.");

            string leakedDir = Path.Combine(ProjectRoot, "Assets", "Resources", "Quarantine");
            Assert.IsFalse(Directory.Exists(leakedDir), "Quarentena nunca pode existir dentro de Assets/Resources/.");

            string[] resourcesDirs = Directory.GetDirectories(Path.Combine(ProjectRoot, "Assets", "Resources"), "*Quarantine*", SearchOption.AllDirectories);
            Assert.AreEqual(0, resourcesDirs.Length, "Nenhuma subpasta de quarentena é permitida sob Assets/Resources/.");
        }

        [Test]
        public void PromotionGate_LiveProjectResourcesAndFrozenOrcWarriorHashesPass()
        {
            CharacterPromotionGate.AuditResult audit = CharacterPromotionGate.ValidateProjectResources(ProjectRoot);
            Assert.IsTrue(audit.Passed,
                "Auditoria do gate de promoção em Assets/Resources/ falhou:\n" + string.Join("\n", audit.Findings));
            Assert.GreaterOrEqual(audit.AuditedPackages, 1, "Âncora congelada OrcWarrior deve ser auditada.");

            string orcDir = Path.Combine(ProjectRoot, "Assets", "Resources", "Characters", "OrcWarrior");
            CharacterPromotionGate.PackageTreeHash tree = CharacterPromotionGate.ComputePackageTreeSha256(orcDir);
            Assert.AreEqual(292, tree.FileCount, "OrcWarrior congelado deve conter exatamente 292 arquivos (291 PNGs + factory-manifest.json).");
            Assert.AreEqual("0fb5f8ff4b7925f0dcd2e86efd93dde39acefa60f736639d73b8e663d352e77f", tree.ManifestSha256);
            Assert.AreEqual("e2a4a55cc2bf00e21369f2988c5b5bd5203d886fb6dd83d25e4c3e27861c426e", tree.PackageTreeSha256);
        }

        [Test]
        public void PromotionGate_DetectsDirectCopyTamperedPackageStaleApprovalRejectedCandidateAndAllowsValidFixture()
        {
            string tempRoot = Path.Combine(Path.GetTempPath(), $"tactics_promo_gate_{Guid.NewGuid():N}");
            try
            {
                string resChars = Path.Combine(tempRoot, "Assets", "Resources", "Characters");
                string quarantine = Path.Combine(tempRoot, "Assets", "Art", "Quarantine");
                Directory.CreateDirectory(resChars);
                Directory.CreateDirectory(quarantine);

                // Cria pacote fixture válido com manifest + PNG + hashes.json
                string fixturePkg = Path.Combine(resChars, "FixtureScout");
                Directory.CreateDirectory(Path.Combine(fixturePkg, "Idle"));
                string manifestPath = Path.Combine(fixturePkg, "factory-manifest.json");
                string pngPath = Path.Combine(fixturePkg, "Idle", "scout_idle_front_r_00.png");
                File.WriteAllText(manifestPath, "{\"schema\":\"factory-manifest-v1\",\"characterId\":\"fixture-scout\",\"recommendedScale\":1.15}");
                File.WriteAllBytes(pngPath, new byte[] { 137, 80, 78, 71, 13, 10, 26, 10, 1, 2, 3, 4 });

                CharacterPromotionGate.PackageTreeHash hash = CharacterPromotionGate.ComputePackageTreeSha256(fixturePkg);
                string pngSha = CharacterPromotionGate.ComputeFileSha256(pngPath);
                string hashesPath = Path.Combine(fixturePkg, "hashes.json");
                File.WriteAllText(hashesPath,
                    $"{{\n  \"factory-manifest.json\": \"{hash.ManifestSha256}\",\n  \"Idle/scout_idle_front_r_00.png\": \"{pngSha}\"\n}}\n");
                string hashesSha = CharacterPromotionGate.ComputeFileSha256(hashesPath);

                string registryPath = Path.Combine(quarantine, "promoted-packages.json");

                // 1) CASO POSITIVO: pacote promovido com hashes válidos + decisão humana 6/6 + Gate 3 vinculados ao build
                var validRegistry = new CharacterPromotionGate.PromotionRegistry
                {
                    schemaVersion = 1,
                    updatedAt = "2026-12-02",
                    promotedPackages = new[]
                    {
                        new CharacterPromotionGate.PromotedPackageRecord
                        {
                            runtimeVisualId = "FixtureScout",
                            characterId = "fixture-scout",
                            packageId = "fixture-scout.v1",
                            resourcesFolder = "Assets/Resources/Characters/FixtureScout",
                            manifestSha256 = hash.ManifestSha256,
                            hashesSha256 = hashesSha,
                            packageTreeSha256 = hash.PackageTreeSha256,
                            fileCount = hash.FileCount,
                            approvedAt = "2026-12-02",
                            humanGate6 = new CharacterPromotionGate.HumanGate6Record
                            {
                                status = "CREATOR_APPROVED",
                                boundPackageTreeSha256 = hash.PackageTreeSha256,
                                boundManifestSha256 = hash.ManifestSha256,
                                decisions = new CharacterPromotionGate.HumanGate6Decisions
                                {
                                    silhouette = "YES",
                                    palette = "YES",
                                    materials = "YES",
                                    scaleProportion = "YES",
                                    cameraReadability = "YES",
                                    animationCoherence = "YES",
                                },
                            },
                            gate3 = new CharacterPromotionGate.ApprovalRecord
                            {
                                status = "CREATOR_APPROVED",
                                boundPackageTreeSha256 = hash.PackageTreeSha256,
                                approvedAt = "2026-12-02",
                                evidence = "PlayMode isolado aprovado em fixture",
                            },
                        },
                    },
                    rejectedCandidates = new[]
                    {
                        new CharacterPromotionGate.RejectedCandidateRecord
                        {
                            id = "orc-pixellab-08",
                            level = 3,
                            reason = "Referência histórica Nível 3 proibida.",
                        },
                    },
                };
                File.WriteAllText(registryPath, JsonUtility.ToJson(validRegistry, true));
                CharacterPromotionGate.AuditResult okAudit = CharacterPromotionGate.ValidateProjectResources(tempRoot, registryPath);
                Assert.IsTrue(okAudit.Passed, "Fixture promovida válida deveria passar: " + string.Join("; ", okAudit.Findings));

                // 2) CASO NEGATIVO A: Cópia direta em Assets/Resources/ sob NOME ARBITRÁRIO fora de Characters/
                string sneakyDir = Path.Combine(tempRoot, "Assets", "Resources", "SneakyFolder");
                Directory.CreateDirectory(sneakyDir);
                File.WriteAllBytes(Path.Combine(sneakyDir, "rogue_idle_front_r_00.png"), new byte[] { 137, 80, 78, 71 });
                CharacterPromotionGate.AuditResult directCopyAudit = CharacterPromotionGate.ValidateProjectResources(tempRoot, registryPath);
                Assert.IsFalse(directCopyAudit.Passed);
                Assert.IsTrue(directCopyAudit.Findings.Any(f => f.Code == "UNPROMOTED_DIRECT_COPY"),
                    "Deveria detectar UNPROMOTED_DIRECT_COPY sob nome arbitrário em Assets/Resources/.");
                Directory.Delete(sneakyDir, recursive: true);

                // 3) CASO NEGATIVO B: Candidato rejeitado (orc-pixellab-08) copiado em Resources/Characters/
                string rejectedDir = Path.Combine(resChars, "orc-pixellab-08");
                Directory.CreateDirectory(rejectedDir);
                File.WriteAllText(Path.Combine(rejectedDir, "factory-manifest.json"), "{\"characterId\":\"orc-pixellab-08\"}");
                CharacterPromotionGate.AuditResult rejectedAudit = CharacterPromotionGate.ValidateProjectResources(tempRoot, registryPath);
                Assert.IsFalse(rejectedAudit.Passed);
                Assert.IsTrue(rejectedAudit.Findings.Any(f => f.Code == "REJECTED_CANDIDATE"),
                    "Deveria detectar REJECTED_CANDIDATE.");
                Directory.Delete(rejectedDir, recursive: true);

                // 4) CASO NEGATIVO C: Aprovação obsoleta (decisão 6/6 ou Gate 3 presa a hash antigo)
                validRegistry.promotedPackages[0].humanGate6.boundPackageTreeSha256 = "0000000000000000000000000000000000000000000000000000000000000000";
                File.WriteAllText(registryPath, JsonUtility.ToJson(validRegistry, true));
                CharacterPromotionGate.AuditResult staleAudit = CharacterPromotionGate.ValidateProjectResources(tempRoot, registryPath);
                Assert.IsFalse(staleAudit.Passed);
                Assert.IsTrue(staleAudit.Findings.Any(f => f.Code == "STALE_APPROVAL"),
                    "Deveria detectar STALE_APPROVAL quando a decisão 6/6 aponta para outro build.");
                validRegistry.promotedPackages[0].humanGate6.boundPackageTreeSha256 = hash.PackageTreeSha256;
                File.WriteAllText(registryPath, JsonUtility.ToJson(validRegistry, true));

                // 5) CASO NEGATIVO D: Pacote adulterado após aceite (1 byte alterado no PNG)
                File.WriteAllBytes(pngPath, new byte[] { 137, 80, 78, 71, 13, 10, 26, 10, 9, 9, 9, 9 });
                CharacterPromotionGate.AuditResult tamperedAudit = CharacterPromotionGate.ValidateProjectResources(tempRoot, registryPath);
                Assert.IsFalse(tamperedAudit.Passed);
                Assert.IsTrue(tamperedAudit.Findings.Any(f => f.Code == "PACKAGE_TAMPERED"),
                    "Deveria detectar PACKAGE_TAMPERED após alteração de 1 byte.");
            }
            finally
            {
                if (Directory.Exists(tempRoot)) Directory.Delete(tempRoot, recursive: true);
            }
        }

        [Test]
        public void CharacterFactoryTexturePostprocessor_ManagesQuarantineAndResourcesWithManifest()
        {
            string tempRoot = Path.Combine(Path.GetTempPath(), $"tactics_postproc_{Guid.NewGuid():N}");
            try
            {
                string qPkg = Path.Combine(tempRoot, "Assets", "Art", "Quarantine", "TestHero");
                Directory.CreateDirectory(Path.Combine(qPkg, "Idle"));
                Directory.CreateDirectory(Path.Combine(qPkg, "AttackSwordA"));
                File.WriteAllText(Path.Combine(qPkg, "factory-manifest.json"), "{}");

                string qUnmanifested = Path.Combine(tempRoot, "Assets", "Art", "Quarantine", "LooseScrap");
                Directory.CreateDirectory(qUnmanifested);

                Assert.IsTrue(CharacterFactoryTexturePostprocessor.IsManagedFactoryCharacterPng(
                    "Assets/Art/Quarantine/TestHero/Idle/hero_idle_front_r_00.png", tempRoot));
                Assert.IsTrue(CharacterFactoryTexturePostprocessor.IsManagedFactoryCharacterPng(
                    "Assets/Art/Quarantine/TestHero/AttackSwordA/hero_sword_a_front_r_00.png", tempRoot));
                Assert.IsFalse(CharacterFactoryTexturePostprocessor.IsManagedFactoryCharacterPng(
                    "Assets/Art/Quarantine/LooseScrap/random.png", tempRoot),
                    "Pasta de quarentena sem factory-manifest.json deve ser ignorada.");

                CharacterFactoryTexturePostprocessor.ResolvePivotForCanvas(128, 128, out SpriteAlignment a128, out Vector2 p128);
                Assert.AreEqual(SpriteAlignment.Custom, a128);
                Assert.AreEqual(2f / 128f, p128.y, 1e-6f);

                CharacterFactoryTexturePostprocessor.ResolvePivotForCanvas(256, 256, out SpriteAlignment a256, out Vector2 p256);
                Assert.AreEqual(SpriteAlignment.Custom, a256);
                Assert.AreEqual(66f / 256f, p256.y, 1e-6f);
            }
            finally
            {
                if (Directory.Exists(tempRoot)) Directory.Delete(tempRoot, recursive: true);
            }
        }

        [Test]
        public void QuarantinePreviewHarness_ConfiguresFourProvingGroundsFloorsAndSampleSceneBloom125()
        {
            BattleMap map = QuarantinePreviewHarness.BuildFourFloorProvingGroundsMap(out GridPos[] samples);
            Assert.AreEqual(4, samples.Length);
            Assert.AreEqual(TileType.Mud, map.GetTile(samples[0]).Type);
            Assert.AreEqual(TileType.Ground, map.GetTile(samples[1]).Type);
            Assert.AreEqual(0, map.GetTile(samples[1]).Height);
            Assert.AreEqual(TileType.Ground, map.GetTile(samples[2]).Type);
            Assert.AreEqual(2, map.GetTile(samples[2]).Height);
            Assert.AreEqual(TileType.Ice, map.GetTile(samples[3]).Type);

            QuarantinePreviewHarness.ReadConfiguredSampleSceneBloom(out float bloomThreshold, out float bloomIntensity, ProjectRoot);
            Assert.AreEqual(QuarantinePreviewHarness.ExpectedBloomThreshold, bloomThreshold, 1e-3f,
                "Assets/Settings/SampleSceneProfile.asset deve manter Bloom threshold = 1.25.");
            Assert.AreEqual(QuarantinePreviewHarness.ExpectedBloomIntensity, bloomIntensity, 1e-3f,
                "Assets/Settings/SampleSceneProfile.asset deve manter Bloom intensity = 0.25.");
        }

        [Test]
        public void UnitVisuals_PreservesLegacyOrcAndSupportsExplicitVisualIdsDistinguishingSameRaceIndividuals()
        {
            const string customProfileId = "Fixture_OrcShaman_EditMode";
            const string customCharacterId = "fixture-char-orc-shaman";

            var tex = new Texture2D(128, 128, TextureFormat.RGBA32, mipChain: false);
            Sprite customFrontR = Sprite.Create(tex, new Rect(0, 0, 128, 128), new Vector2(0.5f, 2f / 128f), 100f);
            customFrontR.name = "shaman_idle_front_r_00";
            Sprite customAttack = Sprite.Create(tex, new Rect(0, 0, 128, 128), new Vector2(0.5f, 2f / 128f), 100f);
            customAttack.name = "shaman_unarmed_front_r_00";

            try
            {
                var shamanProfile = new VisualProfileDefinition(customProfileId)
                {
                    Scale = 1.10f,
                    UsesGroundPivot = true,
                    UsesHalfCycleWalkSteps = false,
                    Directions = new[] { customFrontR, customFrontR, customFrontR, customFrontR },
                    IdleFrames = new[] { new[] { customFrontR }, new[] { customFrontR }, new[] { customFrontR }, new[] { customFrontR } },
                    IdleDurationsMs = new[] { new[] { 400 }, new[] { 400 }, new[] { 400 }, new[] { 400 } },
                };
                shamanProfile.AttackClips["AttackUnarmed"] = new[]
                {
                    new[] { customAttack }, new[] { customAttack }, new[] { customAttack }, new[] { customAttack },
                };

                UnitVisuals.RegisterVisualProfile(shamanProfile);
                UnitVisuals.RegisterCharacterIdVisualProfile(customCharacterId, customProfileId);

                // Dois indivíduos da MESMA raça ("orc"):
                // 1) Indivíduo legado (sem ID explícito) → preserva OrcWarrior
                var orcLegacy = new Unit("Orc Guerreiro", 0) { RaceId = Races.Orc.Id };
                // 2) Indivíduo com CharacterId mapeado → resolve perfil visual próprio
                var orcShamanByCharId = new Unit("Orc Xama", 0) { RaceId = Races.Orc.Id, CharacterId = customCharacterId };
                // 3) Indivíduo com override direto na instância → resolve perfil visual próprio
                var orcShamanByUnit = new Unit("Orc Veterano", 0) { RaceId = Races.Orc.Id };
                UnitVisuals.SetVisualProfileId(orcShamanByUnit, customProfileId);

                Assert.AreEqual(UnitVisuals.OrcWarriorProfileId, UnitVisuals.ResolveVisualProfileId(orcLegacy));
                Assert.IsTrue(UnitVisuals.IsOrcWarrior(orcLegacy));

                Assert.AreEqual(customProfileId, UnitVisuals.ResolveVisualProfileId(orcShamanByCharId));
                Assert.IsFalse(UnitVisuals.IsOrcWarrior(orcShamanByCharId));
                Assert.AreSame(customFrontR, UnitVisuals.SpriteFor(orcShamanByCharId));
                Assert.AreEqual(1.10f, UnitVisuals.ScaleFor(orcShamanByCharId), 1e-5f);
                Assert.IsTrue(UnitVisuals.UsesGroundPivot(orcShamanByCharId));
                Assert.IsFalse(UnitVisuals.UsesHalfCycleWalkSteps(orcShamanByCharId));
                Assert.AreSame(customAttack, UnitVisuals.AttackFramesFor(orcShamanByCharId)[UnitVisuals.FrontRight][0]);

                Assert.AreEqual(customProfileId, UnitVisuals.ResolveVisualProfileId(orcShamanByUnit));
                Assert.AreSame(customFrontR, UnitVisuals.SpriteFor(orcShamanByUnit));
                Assert.AreNotSame(UnitVisuals.SpriteFor(orcLegacy), UnitVisuals.SpriteFor(orcShamanByUnit),
                    "Dois indivíduos da mesma raça devem poder exibir sprites completamente distintos por ID visual explícito.");

                // Limpar o override restaura o fallback legado do Orc sem afetar o indivíduo mapeado por CharacterId
                UnitVisuals.ClearVisualProfileId(orcShamanByUnit);
                Assert.IsTrue(UnitVisuals.IsOrcWarrior(orcShamanByUnit));
                Assert.AreEqual(customProfileId, UnitVisuals.ResolveVisualProfileId(orcShamanByCharId));
            }
            finally
            {
                UnitVisuals.UnregisterCharacterIdVisualProfile(customCharacterId);
                UnitVisuals.UnregisterVisualProfile(customProfileId);
                Object.DestroyImmediate(customFrontR);
                Object.DestroyImmediate(customAttack);
                Object.DestroyImmediate(tex);
            }
        }

        [Test]
        public void AllFactoryCharactersInResources_PassHardImportFullRectPivotAndBinaryAlphaGuardrails()
        {
            const string charsRoot = "Assets/Resources/Characters";
            if (!AssetDatabase.IsValidFolder(charsRoot)) Assert.Inconclusive("Sem pasta Characters em Resources.");

            string absCharsRoot = Path.Combine(ProjectRoot, "Assets", "Resources", "Characters");
            string[] charDirs = Directory.GetDirectories(absCharsRoot);
            Assert.GreaterOrEqual(charDirs.Length, 1, "Deve haver ao menos um personagem oficial integrado.");

            var violations = new List<string>();
            int checkedPngs = 0;

            foreach (string charDir in charDirs)
            {
                string charName = Path.GetFileName(charDir);
                string manifestPath = Path.Combine(charDir, "factory-manifest.json");
                if (!File.Exists(manifestPath))
                {
                    violations.Add($"{charName}: factory-manifest.json ausente em Assets/Resources/Characters/{charName}/.");
                    continue;
                }

                string folderAsset = $"{charsRoot}/{charName}";
                string[] guids = AssetDatabase.FindAssets("", new[] { folderAsset });
                foreach (string guid in guids)
                {
                    string assetPath = AssetDatabase.GUIDToAssetPath(guid);
                    if (!assetPath.EndsWith(".png", StringComparison.OrdinalIgnoreCase)) continue;
                    checkedPngs++;

                    var importer = AssetImporter.GetAtPath(assetPath) as TextureImporter;
                    if (importer == null) { violations.Add($"{assetPath}: TextureImporter ausente."); continue; }
                    if (importer.textureType != TextureImporterType.Sprite) violations.Add($"{assetPath}: textureType != Sprite.");
                    if (importer.spriteImportMode != SpriteImportMode.Single) violations.Add($"{assetPath}: spriteImportMode != Single.");
                    if (!Mathf.Approximately(importer.spritePixelsPerUnit, 100f)) violations.Add($"{assetPath}: PPU={importer.spritePixelsPerUnit} (esperado 100).");
                    if (importer.filterMode != FilterMode.Point) violations.Add($"{assetPath}: filterMode != Point.");
                    if (importer.mipmapEnabled) violations.Add($"{assetPath}: mipmapEnabled deve ser false.");
                    if (importer.textureCompression != TextureImporterCompression.Uncompressed) violations.Add($"{assetPath}: textureCompression != Uncompressed.");

                    var settings = new TextureImporterSettings();
                    importer.ReadTextureSettings(settings);
                    if (settings.spriteMeshType != SpriteMeshType.FullRect) violations.Add($"{assetPath}: SpriteMeshType != FullRect.");

                    int semiAlpha = CountPartialAlphaPixels(Path.Combine(ProjectRoot, assetPath));
                    if (semiAlpha > 0) violations.Add($"{assetPath}: {semiAlpha} pixel(s) com alfa parcial (0<a<255).");
                }
            }

            Assert.Greater(checkedPngs, 0, "Nenhum PNG de personagem auditado.");
            Assert.IsEmpty(violations, "Violações de guardrails em Characters:\n" + string.Join("\n", violations));
        }

        [Test]
        public void AllEnvironmentAssetsInResources_PassHardImportAndBinaryAlphaGuardrails()
        {
            const string envRoot = "Assets/Resources/Environment";
            if (!AssetDatabase.IsValidFolder(envRoot)) Assert.Inconclusive("Sem pasta Environment em Resources.");

            string[] guids = AssetDatabase.FindAssets("", new[] { envRoot });
            var violations = new List<string>();
            int checkedPngs = 0;

            foreach (string guid in guids)
            {
                string assetPath = AssetDatabase.GUIDToAssetPath(guid);
                if (!assetPath.EndsWith(".png", StringComparison.OrdinalIgnoreCase)) continue;
                checkedPngs++;

                var importer = AssetImporter.GetAtPath(assetPath) as TextureImporter;
                if (importer == null) { violations.Add($"{assetPath}: TextureImporter ausente."); continue; }
                if (!importer.sRGBTexture) violations.Add($"{assetPath}: sRGBTexture deve ser true.");
                if (importer.filterMode != FilterMode.Point) violations.Add($"{assetPath}: filterMode != Point.");
                if (importer.mipmapEnabled) violations.Add($"{assetPath}: mipmapEnabled deve ser false.");
                if (importer.textureCompression != TextureImporterCompression.Uncompressed) violations.Add($"{assetPath}: textureCompression != Uncompressed.");

                string file = Path.GetFileName(assetPath);
                if (file.StartsWith("prop_", StringComparison.OrdinalIgnoreCase))
                {
                    var settings = new TextureImporterSettings();
                    importer.ReadTextureSettings(settings);
                    if (importer.textureType != TextureImporterType.Sprite) violations.Add($"{assetPath}: prop deve ser Sprite.");
                    if (settings.spriteMeshType != SpriteMeshType.FullRect) violations.Add($"{assetPath}: prop deve usar FullRect.");
                    int semiAlpha = CountPartialAlphaPixels(Path.Combine(ProjectRoot, assetPath));
                    if (semiAlpha > 0) violations.Add($"{assetPath}: prop tem {semiAlpha} pixel(s) com alfa parcial.");
                }
                else if (file.StartsWith("tile_", StringComparison.OrdinalIgnoreCase))
                {
                    if (importer.textureType != TextureImporterType.Default) violations.Add($"{assetPath}: tile deve ser Default.");
                    if (importer.wrapMode != TextureWrapMode.Repeat) violations.Add($"{assetPath}: tile deve usar WrapMode.Repeat.");
                }
            }

            Assert.Greater(checkedPngs, 0, "Nenhum PNG de cenário auditado.");
            Assert.IsEmpty(violations, "Violações de guardrails em Environment:\n" + string.Join("\n", violations));
        }

        static int CountPartialAlphaPixels(string fullPngPath)
        {
            byte[] bytes = File.ReadAllBytes(fullPngPath);
            var tex = new Texture2D(2, 2, TextureFormat.RGBA32, mipChain: false);
            try
            {
                if (!tex.LoadImage(bytes, markNonReadable: false))
                    throw new InvalidOperationException($"Falha ao decodificar PNG: {fullPngPath}");

                Color32[] pixels = tex.GetPixels32();
                int partial = 0;
                for (int i = 0; i < pixels.Length; i++)
                {
                    byte a = pixels[i].a;
                    if (a > 0 && a < 255) partial++;
                }
                return partial;
            }
            finally
            {
                Object.DestroyImmediate(tex);
            }
        }
    }
}
