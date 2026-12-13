using System;
using System.Collections.Generic;
using System.IO;
using System.Security.Cryptography;
using System.Text;
using UnityEditor;
using UnityEngine;

namespace TacticsRPG.EditorTools
{
    /// <summary>
    /// Gate canônico de governança e promoção <c>Factory → Quarentena → Resources</c>
    /// (ver <c>Docs/Art/VISUAL_GUARDRAILS.md</c> e <c>Docs/Art/AUDITORIA_ANTI_AI_SLOP_PERSONAGENS.md</c>).
    /// Valida a âncora congelada (<c>OrcWarrior</c>) e exige para qualquer novo pacote em
    /// <c>Assets/Resources/</c>:
    /// <list type="number">
    ///   <item>Entrada registrada no registro externo <c>Assets/Art/Quarantine/promoted-packages.json</c>;</item>
    ///   <item>Hashes válidos (<c>manifestSha256</c>, <c>packageTreeSha256</c> e <c>hashes.json</c>);</item>
    ///   <item>Decisão humana 6/6 (<c>CREATOR_APPROVED</c>) vinculada ao <c>packageTreeSha256</c> do build;</item>
    ///   <item>Gate 3 PlayMode registrado (<c>CREATOR_APPROVED</c>) vinculado ao mesmo <c>packageTreeSha256</c>;</item>
    ///   <item>Ausência na lista de candidatos rejeitados / Nível 3.</item>
    /// </list>
    /// Detecta cópia direta em <c>Assets/Resources/</c> sob qualquer nome, pacote alterado após aceite,
    /// aprovação obsoleta e candidato rejeitado.
    /// </summary>
    public static class CharacterPromotionGate
    {
        public const string RegistryRelativePath = "Assets/Art/Quarantine/promoted-packages.json";
        public const string ResourcesRelativeRoot = "Assets/Resources";
        public const string QuarantineRelativeRoot = "Assets/Art/Quarantine";

        static readonly string[] RequiredHumanGate6Keys =
        {
            "silhouette",
            "palette",
            "materials",
            "scaleProportion",
            "cameraReadability",
            "animationCoherence",
        };

        static readonly string[] CharacterSpriteFileMarkers =
        {
            "_idle_", "_walk_", "_sword_", "_axe_", "_unarmed_", "_hit_", "_defeat_",
            "_front_r_", "_front_l_", "_back_r_", "_back_l_",
        };

        public sealed class GateFinding
        {
            public readonly string Code;
            public readonly string Target;
            public readonly string Message;

            public GateFinding(string code, string target, string message)
            {
                Code = code;
                Target = target;
                Message = message;
            }

            public override string ToString() => $"[{Code}] {Target}: {Message}";
        }

        public sealed class AuditResult
        {
            public readonly List<GateFinding> Findings = new List<GateFinding>();
            public int AuditedPackages;
            public bool Passed => Findings.Count == 0;

            public void Fail(string code, string target, string message) =>
                Findings.Add(new GateFinding(code, target, message));
        }

        [Serializable]
        public sealed class PromotionRegistry
        {
            public int schemaVersion;
            public string updatedAt;
            public string policy;
            public FrozenBootstrapAnchorRecord frozenBootstrapAnchor;
            public PromotedPackageRecord[] promotedPackages;
            public RejectedCandidateRecord[] rejectedCandidates;
        }

        [Serializable]
        public sealed class FrozenBootstrapAnchorRecord
        {
            public string runtimeVisualId;
            public string characterId;
            public string packageId;
            public string resourcesFolder;
            public string manifestSha256;
            public string packageTreeSha256;
            public int fileCount;
            public int clipCount;
            public bool legacyBootstrapExemption;
            public ApprovalRecord styleReferenceApproval;
            public ApprovalRecord gate3;
        }

        [Serializable]
        public sealed class PromotedPackageRecord
        {
            public string runtimeVisualId;
            public string characterId;
            public string packageId;
            public string resourcesFolder;
            public string quarantineFolder;
            public string manifestSha256;
            public string hashesSha256;
            public string packageTreeSha256;
            public int fileCount;
            public string approvedAt;
            public HumanGate6Record humanGate6;
            public ApprovalRecord gate3;
        }

        [Serializable]
        public sealed class HumanGate6Record
        {
            public string status;
            public string boundPackageTreeSha256;
            public string boundManifestSha256;
            public HumanGate6Decisions decisions;
        }

        [Serializable]
        public sealed class HumanGate6Decisions
        {
            public string silhouette;
            public string palette;
            public string materials;
            public string scaleProportion;
            public string cameraReadability;
            public string animationCoherence;
        }

        [Serializable]
        public sealed class ApprovalRecord
        {
            public string status;
            public string scope;
            public string approvedAt;
            public string evidence;
            public string boundPackageTreeSha256;
        }

        [Serializable]
        public sealed class RejectedCandidateRecord
        {
            public string id;
            public int level;
            public string reason;
            public string packageTreeSha256;
            public string manifestSha256;
        }

        public readonly struct PackageTreeHash
        {
            public readonly string PackageTreeSha256;
            public readonly string ManifestSha256;
            public readonly int FileCount;

            public PackageTreeHash(string packageTreeSha256, string manifestSha256, int fileCount)
            {
                PackageTreeSha256 = packageTreeSha256;
                ManifestSha256 = manifestSha256;
                FileCount = fileCount;
            }
        }

        [MenuItem("Tactics/Auditar Gate de Promocao (Resources + Quarentena)")]
        public static void AuditProjectFromMenu()
        {
            string projectRoot = Path.GetFullPath(Path.Combine(Application.dataPath, ".."));
            AuditResult res = ValidateProjectResources(projectRoot);
            if (res.Passed)
            {
                Debug.Log($"[CharacterPromotionGate] PASS ({res.AuditedPackages} pacote(s) auditado(s), 0 violações).");
            }
            else
            {
                var sb = new StringBuilder();
                sb.AppendLine($"[CharacterPromotionGate] FAIL ({res.Findings.Count} violação(ões)):");
                foreach (GateFinding f in res.Findings) sb.AppendLine("  - " + f);
                Debug.LogError(sb.ToString());
            }
        }

        /// <summary>
        /// Calcula o <c>packageTreeSha256</c> canônico idêntico ao <c>canonicalPackageTreeSha256</c>
        /// da <c>TacticsRPG-CharacterFactory</c>: todos os <c>*.png</c> e <c>factory-manifest.json</c>
        /// da árvore (ignorando <c>.meta</c>, <c>hashes.json</c> e <c>unity-handoff-contract.json</c>),
        /// caminhos relativos com <c>/</c>, ordenados em ordem <see cref="StringComparer.Ordinal"/>,
        /// formatados como <c>relPath:sha256\n</c> em UTF-8 sem BOM.
        /// </summary>
        public static PackageTreeHash ComputePackageTreeSha256(string packageFolder)
        {
            if (string.IsNullOrEmpty(packageFolder) || !Directory.Exists(packageFolder))
                return new PackageTreeHash(null, null, 0);

            string fullRoot = Path.GetFullPath(packageFolder).TrimEnd(Path.DirectorySeparatorChar, Path.AltDirectorySeparatorChar);
            var entries = new List<KeyValuePair<string, string>>();
            string manifestSha = null;

            foreach (string abs in Directory.GetFiles(fullRoot, "*", SearchOption.AllDirectories))
            {
                string fileName = Path.GetFileName(abs);
                if (fileName.EndsWith(".meta", StringComparison.OrdinalIgnoreCase)) continue;
                bool isManifest = string.Equals(fileName, "factory-manifest.json", StringComparison.Ordinal);
                bool isPng = fileName.EndsWith(".png", StringComparison.OrdinalIgnoreCase);
                if (!isManifest && !isPng) continue;

                string rel = abs.Substring(fullRoot.Length + 1).Replace('\\', '/');
                string sha = ComputeFileSha256(abs);
                entries.Add(new KeyValuePair<string, string>(rel, sha));
                if (isManifest && string.Equals(rel, "factory-manifest.json", StringComparison.Ordinal))
                    manifestSha = sha;
            }

            entries.Sort((a, b) => string.Compare(a.Key, b.Key, StringComparison.Ordinal));
            var canonical = new StringBuilder(entries.Count * 96);
            for (int i = 0; i < entries.Count; i++)
            {
                canonical.Append(entries[i].Key).Append(':').Append(entries[i].Value).Append('\n');
            }

            string treeSha = ComputeBytesSha256(Encoding.UTF8.GetBytes(canonical.ToString()));
            return new PackageTreeHash(treeSha, manifestSha, entries.Count);
        }

        public static string ComputeFileSha256(string filePath) =>
            ComputeBytesSha256(File.ReadAllBytes(filePath));

        public static string ComputeBytesSha256(byte[] bytes)
        {
            using (var sha = SHA256.Create())
            {
                byte[] hash = sha.ComputeHash(bytes);
                var sb = new StringBuilder(hash.Length * 2);
                for (int i = 0; i < hash.Length; i++)
                    sb.Append(hash[i].ToString("x2"));
                return sb.ToString();
            }
        }

        public static PromotionRegistry LoadRegistry(string registryPath)
        {
            if (string.IsNullOrEmpty(registryPath) || !File.Exists(registryPath))
                return null;
            return JsonUtility.FromJson<PromotionRegistry>(File.ReadAllText(registryPath, Encoding.UTF8));
        }

        /// <summary>
        /// Audita toda a árvore <c>Assets/Resources/</c> de <paramref name="projectRoot"/> contra o registro
        /// externo <c>Assets/Art/Quarantine/promoted-packages.json</c> (ou caminho explícito).
        /// </summary>
        public static AuditResult ValidateProjectResources(string projectRoot, string registryPathOverride = null)
        {
            var result = new AuditResult();
            string fullRoot = Path.GetFullPath(projectRoot);
            string registryPath = string.IsNullOrEmpty(registryPathOverride)
                ? Path.Combine(fullRoot, RegistryRelativePath.Replace('/', Path.DirectorySeparatorChar))
                : Path.GetFullPath(registryPathOverride);

            PromotionRegistry registry = LoadRegistry(registryPath);
            if (registry == null)
            {
                result.Fail("MISSING_REGISTRY", RegistryRelativePath,
                    "Registro externo Assets/Art/Quarantine/promoted-packages.json ausente ou ilegível.");
                return result;
            }

            string resourcesRoot = Path.Combine(fullRoot, "Assets", "Resources");
            if (!Directory.Exists(resourcesRoot))
            {
                result.Fail("MISSING_RESOURCES_ROOT", ResourcesRelativeRoot, "Pasta Assets/Resources ausente.");
                return result;
            }

            // 1. Descobre TODOS os pacotes ou pastas de personagens sob Assets/Resources/ (sob qualquer nome!).
            var discoveredFolders = DiscoverCharacterFoldersInResources(fullRoot, resourcesRoot);

            // Também garante que a âncora congelada declarada existe onde deveria.
            if (registry.frozenBootstrapAnchor != null && !string.IsNullOrEmpty(registry.frozenBootstrapAnchor.resourcesFolder))
            {
                string anchorRel = NormalizeAssetPath(registry.frozenBootstrapAnchor.resourcesFolder);
                if (!discoveredFolders.Contains(anchorRel))
                    discoveredFolders.Add(anchorRel);
            }

            foreach (string relFolder in discoveredFolders)
            {
                result.AuditedPackages++;
                string absFolder = Path.Combine(fullRoot, relFolder.Replace('/', Path.DirectorySeparatorChar));
                if (!Directory.Exists(absFolder))
                {
                    result.Fail("MISSING_PACKAGE_FOLDER", relFolder, "Pasta de pacote registrada não existe em disco.");
                    continue;
                }

                // Checa primeiro se corresponde à âncora congelada de bootstrap (OrcWarrior V11).
                if (registry.frozenBootstrapAnchor != null
                    && string.Equals(NormalizeAssetPath(registry.frozenBootstrapAnchor.resourcesFolder), relFolder, StringComparison.OrdinalIgnoreCase))
                {
                    ValidateFrozenAnchor(registry.frozenBootstrapAnchor, absFolder, relFolder, result);
                    continue;
                }

                // Qualquer outro pacote em Assets/Resources/ precisa de entrada aprovada em promotedPackages.
                PromotedPackageRecord match = FindPromotedEntry(registry, relFolder);
                if (match == null)
                {
                    // Verifica também se é um candidato rejeitado copiado diretamente para Resources.
                    CheckRejectedCandidate(registry, absFolder, relFolder, null, null, result);
                    result.Fail("UNPROMOTED_DIRECT_COPY", relFolder,
                        "Pacote/sprites de personagem detectado em Assets/Resources/ sem promoção registrada em Assets/Art/Quarantine/promoted-packages.json.");
                    continue;
                }

                ValidatePromotedPackage(registry, match, absFolder, relFolder, result);
            }

            // Garante que nenhuma entrada em promotedPackages aponta para pasta inexistente.
            if (registry.promotedPackages != null)
            {
                foreach (PromotedPackageRecord entry in registry.promotedPackages)
                {
                    if (entry == null || string.IsNullOrEmpty(entry.resourcesFolder)) continue;
                    string rel = NormalizeAssetPath(entry.resourcesFolder);
                    if (!discoveredFolders.Contains(rel))
                    {
                        result.Fail("MISSING_PROMOTED_FOLDER", rel,
                            $"Pacote promovido '{entry.packageId}' ausente em Assets/Resources/.");
                    }
                }
            }

            return result;
        }

        /// <summary>
        /// Valida se um pacote em <c>Assets/Art/Quarantine/&lt;Id&gt;/</c> cumpre todos os pré-requisitos
        /// de integridade, hashes, 6/6 humano vinculado ao build, Gate 3 e ausência de rejeição antes de
        /// poder ser promovido para <c>Assets/Resources/Characters/&lt;Id&gt;/</c>.
        /// </summary>
        public static AuditResult ValidateQuarantinePackageForPromotion(
            string quarantinePackageFolder,
            PromotedPackageRecord candidateRecord,
            PromotionRegistry registry)
        {
            var result = new AuditResult { AuditedPackages = 1 };
            string target = NormalizeAssetPath(quarantinePackageFolder);

            if (string.IsNullOrEmpty(quarantinePackageFolder) || !Directory.Exists(quarantinePackageFolder))
            {
                result.Fail("MISSING_QUARANTINE_PACKAGE", target, "Pasta de quarentena inexistente.");
                return result;
            }

            if (registry == null)
            {
                result.Fail("MISSING_REGISTRY", target, "Registro de promoção ausente.");
                return result;
            }

            if (candidateRecord == null)
            {
                result.Fail("MISSING_PROMOTION_RECORD", target, "Registro de decisão humana 6/6 e Gate 3 ausente.");
                return result;
            }

            ValidatePromotedPackage(registry, candidateRecord, quarantinePackageFolder, target, result);
            return result;
        }

        /// <summary>
        /// Verifica cada arquivo listado em <c>hashes.json</c> (formato da Character Factory) dentro de <paramref name="packageFolder"/>.
        /// </summary>
        public static bool VerifyHashesJson(string packageFolder, out List<string> errors)
        {
            errors = new List<string>();
            string hashesPath = Path.Combine(packageFolder, "hashes.json");
            if (!File.Exists(hashesPath))
            {
                errors.Add("hashes.json ausente no pacote.");
                return false;
            }

            Dictionary<string, string> entries = ParseStringMap(File.ReadAllText(hashesPath, Encoding.UTF8));
            if (entries.Count == 0)
            {
                errors.Add("hashes.json vazio ou malformado.");
                return false;
            }

            string folderName = Path.GetFileName(packageFolder.TrimEnd(Path.DirectorySeparatorChar, Path.AltDirectorySeparatorChar));
            string prefix = $"Assets/Resources/Characters/{folderName}/";
            foreach (KeyValuePair<string, string> kv in entries)
            {
                string key = kv.Key.Replace('\\', '/');
                if (key.StartsWith(prefix, StringComparison.OrdinalIgnoreCase))
                    key = key.Substring(prefix.Length);
                else if (key.StartsWith("Assets/Resources/", StringComparison.OrdinalIgnoreCase))
                    continue;

                string rel = key.Replace('/', Path.DirectorySeparatorChar);
                string abs = Path.Combine(packageFolder, rel);
                if (!File.Exists(abs))
                {
                    errors.Add($"Arquivo listado em hashes.json ausente: {key}");
                    continue;
                }

                string actual = ComputeFileSha256(abs);
                if (!string.Equals(actual, kv.Value, StringComparison.OrdinalIgnoreCase))
                {
                    errors.Add($"Hash divergente em {key}: esperado {kv.Value}, real {actual}.");
                }
            }

            return errors.Count == 0;
        }

        static void ValidateFrozenAnchor(
            FrozenBootstrapAnchorRecord anchor,
            string absFolder,
            string relFolder,
            AuditResult result)
        {
            PackageTreeHash live = ComputePackageTreeSha256(absFolder);
            if (string.IsNullOrEmpty(live.ManifestSha256))
            {
                result.Fail("MISSING_MANIFEST", relFolder, "factory-manifest.json ausente na âncora congelada.");
                return;
            }

            if (anchor.fileCount > 0 && live.FileCount != anchor.fileCount)
            {
                result.Fail("PACKAGE_TAMPERED", relFolder,
                    $"Âncora congelada alterada: contagem de arquivos {live.FileCount} != congelado {anchor.fileCount}.");
            }

            if (!string.Equals(live.ManifestSha256, anchor.manifestSha256, StringComparison.OrdinalIgnoreCase))
            {
                result.Fail("PACKAGE_TAMPERED", relFolder,
                    $"manifestSha256 da âncora congelada alterado: {live.ManifestSha256} != {anchor.manifestSha256}.");
            }

            if (!string.Equals(live.PackageTreeSha256, anchor.packageTreeSha256, StringComparison.OrdinalIgnoreCase))
            {
                result.Fail("PACKAGE_TAMPERED", relFolder,
                    $"packageTreeSha256 da âncora congelada alterado: {live.PackageTreeSha256} != {anchor.packageTreeSha256}.");
            }
        }

        static void ValidatePromotedPackage(
            PromotionRegistry registry,
            PromotedPackageRecord entry,
            string absFolder,
            string targetLabel,
            AuditResult result)
        {
            PackageTreeHash live = ComputePackageTreeSha256(absFolder);
            if (string.IsNullOrEmpty(live.ManifestSha256))
            {
                result.Fail("MISSING_MANIFEST", targetLabel, "factory-manifest.json obrigatório para promoção.");
                return;
            }

            // 1. Candidato rejeitado / Nível 3 bloqueado
            CheckRejectedCandidate(registry, absFolder, targetLabel, entry, live.PackageTreeSha256, result);

            // 2. Integridade de hashes.json (presente no pacote ou na pasta de quarentena referenciada)
            string hashesHolder = File.Exists(Path.Combine(absFolder, "hashes.json")) ? absFolder : null;
            if (hashesHolder != null)
            {
                if (!VerifyHashesJson(hashesHolder, out List<string> hashErrors))
                {
                    foreach (string err in hashErrors)
                        result.Fail("PACKAGE_TAMPERED", targetLabel, err);
                }

                if (!string.IsNullOrEmpty(entry.hashesSha256))
                {
                    string liveHashesSha = ComputeFileSha256(Path.Combine(hashesHolder, "hashes.json"));
                    if (!string.Equals(liveHashesSha, entry.hashesSha256, StringComparison.OrdinalIgnoreCase))
                    {
                        result.Fail("PACKAGE_TAMPERED", targetLabel,
                            $"hashes.json alterado após aceite: {liveHashesSha} != {entry.hashesSha256}.");
                    }
                }
            }
            else if (string.IsNullOrEmpty(entry.hashesSha256))
            {
                result.Fail("MISSING_HASHES", targetLabel, "hashes.json / hashesSha256 ausente no pacote promovido.");
            }

            // 3. Integridade do packageTreeSha256 e manifestSha256 contra registro externo (detecta pacote alterado após aceite)
            if (string.IsNullOrEmpty(entry.packageTreeSha256))
            {
                result.Fail("MISSING_PACKAGE_HASH", targetLabel, "packageTreeSha256 ausente no registro de promoção.");
            }
            else if (!string.Equals(live.PackageTreeSha256, entry.packageTreeSha256, StringComparison.OrdinalIgnoreCase))
            {
                result.Fail("PACKAGE_TAMPERED", targetLabel,
                    $"Pacote alterado após aceite: packageTreeSha256 real {live.PackageTreeSha256} != registrado {entry.packageTreeSha256}.");
            }

            if (string.IsNullOrEmpty(entry.manifestSha256)
                || !string.Equals(live.ManifestSha256, entry.manifestSha256, StringComparison.OrdinalIgnoreCase))
            {
                result.Fail("PACKAGE_TAMPERED", targetLabel,
                    $"manifestSha256 divergente do registro: real {live.ManifestSha256} != registrado {entry.manifestSha256}.");
            }

            if (entry.fileCount > 0 && live.FileCount != entry.fileCount)
            {
                result.Fail("PACKAGE_TAMPERED", targetLabel,
                    $"Contagem de arquivos divergente: real {live.FileCount} != registrado {entry.fileCount}.");
            }

            // 4. Decisão humana 6/6 vinculada ao build atual (detecta aprovação obsoleta ou incompleta)
            if (entry.humanGate6 == null)
            {
                result.Fail("MISSING_HUMAN_GATE6", targetLabel, "Decisão humana 6/6 ausente no registro.");
            }
            else
            {
                if (!string.Equals(entry.humanGate6.status, "CREATOR_APPROVED", StringComparison.Ordinal))
                {
                    result.Fail("UNAPPROVED_HUMAN_GATE6", targetLabel,
                        $"Decisão humana 6/6 não aprovada pelo criador (status='{entry.humanGate6.status}').");
                }

                if (!string.Equals(entry.humanGate6.boundPackageTreeSha256, live.PackageTreeSha256, StringComparison.OrdinalIgnoreCase))
                {
                    result.Fail("STALE_APPROVAL", targetLabel,
                        $"Aprovação 6/6 obsoleta: vinculada a {entry.humanGate6.boundPackageTreeSha256}, mas o build atual é {live.PackageTreeSha256}.");
                }

                if (!string.IsNullOrEmpty(entry.humanGate6.boundManifestSha256)
                    && !string.Equals(entry.humanGate6.boundManifestSha256, live.ManifestSha256, StringComparison.OrdinalIgnoreCase))
                {
                    result.Fail("STALE_APPROVAL", targetLabel,
                        $"Aprovação 6/6 vinculada a outro manifesto ({entry.humanGate6.boundManifestSha256} != {live.ManifestSha256}).");
                }

                ValidateHumanGate6Decisions(entry.humanGate6.decisions, targetLabel, result);
            }

            // 5. Gate 3 PlayMode registrado e vinculado ao mesmo build
            if (entry.gate3 == null)
            {
                result.Fail("MISSING_GATE3", targetLabel, "Evidência de Gate 3 PlayMode ausente no registro.");
            }
            else
            {
                if (!string.Equals(entry.gate3.status, "CREATOR_APPROVED", StringComparison.Ordinal))
                {
                    result.Fail("UNAPPROVED_GATE3", targetLabel,
                        $"Gate 3 PlayMode pendente ou não aprovado (status='{entry.gate3.status}').");
                }

                if (!string.Equals(entry.gate3.boundPackageTreeSha256, live.PackageTreeSha256, StringComparison.OrdinalIgnoreCase))
                {
                    result.Fail("STALE_APPROVAL", targetLabel,
                        $"Gate 3 obsoleto: vinculado a {entry.gate3.boundPackageTreeSha256}, mas o build atual é {live.PackageTreeSha256}.");
                }
            }
        }

        static void ValidateHumanGate6Decisions(HumanGate6Decisions d, string targetLabel, AuditResult result)
        {
            if (d == null)
            {
                result.Fail("INCOMPLETE_HUMAN_GATE6", targetLabel, "Itens 6/6 da decisão humana ausentes.");
                return;
            }

            string[] values =
            {
                d.silhouette,
                d.palette,
                d.materials,
                d.scaleProportion,
                d.cameraReadability,
                d.animationCoherence,
            };

            for (int i = 0; i < values.Length; i++)
            {
                if (!string.Equals(values[i], "YES", StringComparison.Ordinal))
                {
                    result.Fail("INCOMPLETE_HUMAN_GATE6", targetLabel,
                        $"Critério 6/6 '{RequiredHumanGate6Keys[i]}' não aprovado (valor='{values[i] ?? "null"}', esperado 'YES').");
                }
            }
        }

        static void CheckRejectedCandidate(
            PromotionRegistry registry,
            string absFolder,
            string targetLabel,
            PromotedPackageRecord entry,
            string liveTreeSha,
            AuditResult result)
        {
            if (registry?.rejectedCandidates == null || registry.rejectedCandidates.Length == 0) return;

            string folderName = Path.GetFileName(absFolder.TrimEnd(Path.DirectorySeparatorChar, Path.AltDirectorySeparatorChar));
            string manifestText = File.Exists(Path.Combine(absFolder, "factory-manifest.json"))
                ? File.ReadAllText(Path.Combine(absFolder, "factory-manifest.json"), Encoding.UTF8)
                : "";
            string manifestSha = string.IsNullOrEmpty(manifestText)
                ? null
                : ComputeFileSha256(Path.Combine(absFolder, "factory-manifest.json"));

            foreach (RejectedCandidateRecord rej in registry.rejectedCandidates)
            {
                if (rej == null) continue;
                bool matched = false;
                if (!string.IsNullOrEmpty(rej.id))
                {
                    if (string.Equals(folderName, rej.id, StringComparison.OrdinalIgnoreCase)) matched = true;
                    if (entry != null && (
                        string.Equals(entry.characterId, rej.id, StringComparison.OrdinalIgnoreCase)
                        || string.Equals(entry.runtimeVisualId, rej.id, StringComparison.OrdinalIgnoreCase)
                        || string.Equals(entry.packageId, rej.id, StringComparison.OrdinalIgnoreCase)))
                        matched = true;
                    if (!string.IsNullOrEmpty(manifestText)
                        && manifestText.IndexOf($"\"{rej.id}\"", StringComparison.OrdinalIgnoreCase) >= 0)
                        matched = true;
                }

                if (!string.IsNullOrEmpty(rej.packageTreeSha256)
                    && !string.IsNullOrEmpty(liveTreeSha)
                    && string.Equals(rej.packageTreeSha256, liveTreeSha, StringComparison.OrdinalIgnoreCase))
                    matched = true;

                if (!string.IsNullOrEmpty(rej.manifestSha256)
                    && !string.IsNullOrEmpty(manifestSha)
                    && string.Equals(rej.manifestSha256, manifestSha, StringComparison.OrdinalIgnoreCase))
                    matched = true;

                if (matched)
                {
                    result.Fail("REJECTED_CANDIDATE", targetLabel,
                        $"Candidato rejeitado/Nível {rej.level} bloqueado ('{rej.id}'): {rej.reason}");
                }
            }
        }

        static HashSet<string> DiscoverCharacterFoldersInResources(string fullProjectRoot, string resourcesRoot)
        {
            var found = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

            // A) Qualquer pasta direta sob Assets/Resources/Characters/*
            string charsDir = Path.Combine(resourcesRoot, "Characters");
            if (Directory.Exists(charsDir))
            {
                foreach (string sub in Directory.GetDirectories(charsDir))
                    found.Add(ToRelativeAssetPath(fullProjectRoot, sub));
            }

            // B) Qualquer pasta em QUALQUER lugar sob Assets/Resources/ contendo factory-manifest.json,
            //    unity-handoff-contract.json ou hashes.json (detecta cópia direta sob qualquer nome!).
            foreach (string file in Directory.GetFiles(resourcesRoot, "*", SearchOption.AllDirectories))
            {
                string name = Path.GetFileName(file);
                if (string.Equals(name, "factory-manifest.json", StringComparison.OrdinalIgnoreCase)
                    || string.Equals(name, "unity-handoff-contract.json", StringComparison.OrdinalIgnoreCase)
                    || string.Equals(name, "hashes.json", StringComparison.OrdinalIgnoreCase))
                {
                    found.Add(ToRelativeAssetPath(fullProjectRoot, Path.GetDirectoryName(file)));
                    continue;
                }

                // C) Detecta sprites soltos de personagem copiados fora de Characters/ sob qualquer nome
                //    (ignorando Environment/ e Audio/).
                if (!name.EndsWith(".png", StringComparison.OrdinalIgnoreCase)) continue;
                string rel = ToRelativeAssetPath(fullProjectRoot, file);
                if (rel.StartsWith("Assets/Resources/Environment/", StringComparison.OrdinalIgnoreCase)
                    || rel.StartsWith("Assets/Resources/Audio/", StringComparison.OrdinalIgnoreCase))
                    continue;

                if (LooksLikeCharacterSpriteFile(name))
                {
                    string dirRel = ToRelativeAssetPath(fullProjectRoot, Path.GetDirectoryName(file));
                    // Agrupa pela pasta-pacote mais próxima já descoberta ou pela pasta do sprite/pai imediato.
                    string packageRel = ResolvePackageFolderForLooseSprite(fullProjectRoot, Path.GetDirectoryName(file), resourcesRoot);
                    found.Add(packageRel ?? dirRel);
                }
            }

            return found;
        }

        static string ResolvePackageFolderForLooseSprite(string fullProjectRoot, string spriteDir, string resourcesRoot)
        {
            string cur = Path.GetFullPath(spriteDir);
            string resFull = Path.GetFullPath(resourcesRoot);
            while (cur.Length > resFull.Length)
            {
                if (File.Exists(Path.Combine(cur, "factory-manifest.json")))
                    return ToRelativeAssetPath(fullProjectRoot, cur);
                string parent = Path.GetDirectoryName(cur);
                if (string.IsNullOrEmpty(parent) || string.Equals(parent, resFull, StringComparison.OrdinalIgnoreCase))
                    return ToRelativeAssetPath(fullProjectRoot, cur);
                cur = parent;
            }
            return ToRelativeAssetPath(fullProjectRoot, spriteDir);
        }

        static bool LooksLikeCharacterSpriteFile(string fileName)
        {
            for (int i = 0; i < CharacterSpriteFileMarkers.Length; i++)
            {
                if (fileName.IndexOf(CharacterSpriteFileMarkers[i], StringComparison.OrdinalIgnoreCase) >= 0)
                    return true;
            }
            return false;
        }

        static PromotedPackageRecord FindPromotedEntry(PromotionRegistry registry, string relFolder)
        {
            if (registry?.promotedPackages == null) return null;
            for (int i = 0; i < registry.promotedPackages.Length; i++)
            {
                PromotedPackageRecord p = registry.promotedPackages[i];
                if (p != null && string.Equals(NormalizeAssetPath(p.resourcesFolder), relFolder, StringComparison.OrdinalIgnoreCase))
                    return p;
            }
            return null;
        }

        static string ToRelativeAssetPath(string fullProjectRoot, string absPath)
        {
            string root = fullProjectRoot.TrimEnd(Path.DirectorySeparatorChar, Path.AltDirectorySeparatorChar);
            string full = Path.GetFullPath(absPath).TrimEnd(Path.DirectorySeparatorChar, Path.AltDirectorySeparatorChar);
            if (!full.StartsWith(root, StringComparison.OrdinalIgnoreCase))
                return NormalizeAssetPath(full);
            string rel = full.Substring(root.Length).TrimStart(Path.DirectorySeparatorChar, Path.AltDirectorySeparatorChar);
            return NormalizeAssetPath(rel);
        }

        static string NormalizeAssetPath(string path) =>
            string.IsNullOrEmpty(path) ? "" : path.Replace('\\', '/').TrimEnd('/');

        // Parser mínimo para objetos JSON rasos {"rel/path": "sha256", ...} ou wrapper {"hashes": {...}}.
        static Dictionary<string, string> ParseStringMap(string json)
        {
            var map = new Dictionary<string, string>(StringComparer.Ordinal);
            if (string.IsNullOrEmpty(json)) return map;

            int pos = 0;
            int hashesIdx = json.IndexOf("\"hashes\"", StringComparison.Ordinal);
            if (hashesIdx >= 0)
            {
                int braceIdx = json.IndexOf('{', hashesIdx);
                if (braceIdx >= 0) pos = braceIdx;
            }

            SkipWs(json, ref pos);
            if (pos >= json.Length || json[pos] != '{') return map;
            pos++;

            while (pos < json.Length)
            {
                SkipWs(json, ref pos);
                if (pos >= json.Length || json[pos] == '}') break;
                if (json[pos] == ',') { pos++; continue; }

                string key = ReadJsonString(json, ref pos);
                if (key == null) break;
                SkipWs(json, ref pos);
                if (pos >= json.Length || json[pos] != ':') break;
                pos++;
                SkipWs(json, ref pos);
                string val = ReadJsonString(json, ref pos);
                if (val == null) break;
                map[key] = val;
            }

            return map;
        }

        static void SkipWs(string text, ref int pos)
        {
            while (pos < text.Length && char.IsWhiteSpace(text[pos])) pos++;
        }

        static string ReadJsonString(string text, ref int pos)
        {
            SkipWs(text, ref pos);
            if (pos >= text.Length || text[pos] != '"') return null;
            pos++;
            var sb = new StringBuilder();
            bool escaped = false;
            while (pos < text.Length)
            {
                char c = text[pos++];
                if (escaped) { sb.Append(c); escaped = false; continue; }
                if (c == '\\') { escaped = true; continue; }
                if (c == '"') return sb.ToString();
                sb.Append(c);
            }
            return null;
        }
    }
}
