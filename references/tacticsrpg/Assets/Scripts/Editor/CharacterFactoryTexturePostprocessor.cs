using System;
using System.IO;
using UnityEditor;
using UnityEngine;

namespace TacticsRPG.EditorTools
{
    /// <summary>
    /// Postprocessor genérico canônico da <c>TacticsRPG-CharacterFactory</c> (ver <c>Docs/Art/VISUAL_GUARDRAILS.md</c>).
    /// Aplica automaticamente a qualquer pacote com <c>factory-manifest.json</c> sob:
    /// <list type="bullet">
    ///   <item><c>Assets/Resources/Characters/&lt;Id&gt;/</c> (personagens oficiais promovidos ou âncora congelada)</item>
    ///   <item><c>Assets/Art/Quarantine/&lt;Id&gt;/</c> (inspeção isolada em quarentena no Unity com importador real)</item>
    /// </list>
    /// Configuração aplicada: Sprite Single, PPU = 100, Point, Uncompressed, mipmapEnabled = false,
    /// FullRect obrigatório e Custom Pivot cravado em <c>groundY</c> por dimensão
    /// (<c>128×128 → 2/128</c>, <c>256×256 → 66/256</c>, <c>96×96 → 0.5</c>).
    /// Pastas sem <c>factory-manifest.json</c> são ignoradas.
    /// </summary>
    public sealed class CharacterFactoryTexturePostprocessor : AssetPostprocessor
    {
        public const string CharactersRoot = "Assets/Resources/Characters/";
        public const string QuarantineRoot = "Assets/Art/Quarantine/";
        public const float BodyPivotY = 2f / 128f;    // 0.015625f  (groundY = 126 em 128×128)
        public const float ArmedPivotY = 66f / 256f;  // 0.2578125f (groundY = 190 em 256×256)

        static readonly string[] ManagedRoots = { CharactersRoot, QuarantineRoot };

        [InitializeOnLoadMethod]
        static void ScheduleInitialCheck()
        {
            EditorApplication.delayCall += () => EnsureAllFactoryCharactersImported(silentWhenClean: true);
        }

        [MenuItem("Tactics/Reimportar Sprites (Character Factory)")]
        public static void ReimportAllFromMenu() => EnsureAllFactoryCharactersImported(silentWhenClean: false);

        [MenuItem("Tactics/Reimportar Sprites da Quarentena")]
        public static void ReimportQuarantineFromMenu() => EnsureFolderSpritesImported(QuarantineRoot, silentWhenClean: false);

        public static void EnsureAllFactoryCharactersImported(bool silentWhenClean)
        {
            foreach (string root in ManagedRoots)
            {
                string rootNoSlash = root.TrimEnd('/');
                if (AssetDatabase.IsValidFolder(rootNoSlash))
                    EnsureFolderSpritesImported(rootNoSlash, silentWhenClean);
            }
        }

        public static void EnsureFolderSpritesImported(string folderAssetPath, bool silentWhenClean)
        {
            string trimmed = folderAssetPath.TrimEnd('/');
            if (!AssetDatabase.IsValidFolder(trimmed)) return;

            string[] guids = AssetDatabase.FindAssets("", new[] { trimmed });
            int reimported = 0;

            AssetDatabase.StartAssetEditing();
            try
            {
                foreach (string guid in guids)
                {
                    string path = AssetDatabase.GUIDToAssetPath(guid);
                    if (!IsManagedFactoryCharacterPng(path)) continue;
                    if (AssetImporter.GetAtPath(path) is TextureImporter importer && NeedsReimport(path, importer))
                    {
                        AssetDatabase.ImportAsset(path, ImportAssetOptions.ForceUpdate);
                        reimported++;
                    }
                }
            }
            finally
            {
                AssetDatabase.StopAssetEditing();
            }

            if (reimported > 0)
            {
                AssetDatabase.SaveAssets();
                Debug.Log($"[CharacterFactoryTexturePostprocessor] {reimported} sprite(s) reimportado(s) com FullRect + Custom Pivot em {trimmed}.");
            }
            else if (!silentWhenClean)
            {
                Debug.Log($"[CharacterFactoryTexturePostprocessor] Todos os sprites em {trimmed} já estão conformes.");
            }
        }

        void OnPreprocessTexture()
        {
            if (!IsManagedFactoryCharacterPng(assetPath)) return;

            var importer = (TextureImporter)assetImporter;
            ResolveExpectedCanvas(assetPath, importer, out int width, out int height);
            ResolvePivot(width, height, out SpriteAlignment alignment, out Vector2 pivot);

            importer.textureType = TextureImporterType.Sprite;
            importer.spriteImportMode = SpriteImportMode.Single;
            importer.spritePixelsPerUnit = 100f;
            importer.filterMode = FilterMode.Point;
            importer.mipmapEnabled = false;
            importer.alphaIsTransparency = true;
            importer.textureCompression = TextureImporterCompression.Uncompressed;
            importer.npotScale = TextureImporterNPOTScale.None;

            var settings = new TextureImporterSettings();
            importer.ReadTextureSettings(settings);
            settings.spriteMode = (int)SpriteImportMode.Single;
            settings.spritePixelsPerUnit = 100f;
            settings.filterMode = FilterMode.Point;
            settings.mipmapEnabled = false;
            settings.alphaIsTransparency = true;
            settings.spriteMeshType = SpriteMeshType.FullRect;
            settings.spriteAlignment = (int)alignment;
            settings.spritePivot = pivot;
            importer.SetTextureSettings(settings);
            importer.spritePivot = pivot;

            TextureImporterPlatformSettings defaultPlatform = importer.GetDefaultPlatformTextureSettings();
            defaultPlatform.textureCompression = TextureImporterCompression.Uncompressed;
            importer.SetPlatformTextureSettings(defaultPlatform);

            ClearPlatformCompressionOverride(importer, "Standalone");
            ClearPlatformCompressionOverride(importer, "WebGL");
        }

        /// <summary>
        /// Retorna <c>true</c> para qualquer PNG sob <c>Assets/Resources/Characters/&lt;...&gt;/</c> ou
        /// <c>Assets/Art/Quarantine/&lt;...&gt;/</c> cuja pasta ancestral dentro da raiz gerenciada
        /// contenha <c>factory-manifest.json</c>.
        /// </summary>
        public static bool IsManagedFactoryCharacterPng(string path) =>
            IsManagedFactoryCharacterPng(path, projectRoot: null);

        /// <summary>
        /// Sobrecarga pura e determinística para testes (permite informar <paramref name="projectRoot"/> explícito).
        /// </summary>
        public static bool IsManagedFactoryCharacterPng(string path, string projectRoot)
        {
            if (string.IsNullOrEmpty(path)) return false;
            string norm = path.Replace('\\', '/');
            if (!norm.EndsWith(".png", StringComparison.OrdinalIgnoreCase)) return false;

            string matchedRoot = null;
            for (int i = 0; i < ManagedRoots.Length; i++)
            {
                if (norm.StartsWith(ManagedRoots[i], StringComparison.Ordinal))
                {
                    matchedRoot = ManagedRoots[i];
                    break;
                }
            }

            if (matchedRoot == null) return false;

            string relative = norm.Substring(matchedRoot.Length);
            int firstSlash = relative.IndexOf('/');
            if (firstSlash < 1) return false;

            // Sobe a hierarquia até o filho direto da raiz gerenciada procurando factory-manifest.json.
            // Suporta tanto Assets/Art/Quarantine/<Id>/Idle/x.png quanto Assets/Art/Quarantine/<Id>/<versao>/Idle/x.png.
            int rootLengthNoSlash = matchedRoot.Length - 1;
            int lastSlash = norm.LastIndexOf('/');
            while (lastSlash > rootLengthNoSlash)
            {
                string candidateFolder = norm.Substring(0, lastSlash);
                string manifestRel = candidateFolder + "/factory-manifest.json";
                string manifestPath = string.IsNullOrEmpty(projectRoot)
                    ? manifestRel
                    : Path.Combine(projectRoot, manifestRel.Replace('/', Path.DirectorySeparatorChar));

                if (File.Exists(manifestPath)) return true;

                lastSlash = candidateFolder.LastIndexOf('/');
            }

            return false;
        }

        public static void ResolvePivotForCanvas(int width, int height, out SpriteAlignment alignment, out Vector2 pivot) =>
            ResolvePivot(width, height, out alignment, out pivot);

        static void ClearPlatformCompressionOverride(TextureImporter importer, string platform)
        {
            TextureImporterPlatformSettings ps = importer.GetPlatformTextureSettings(platform);
            if (ps != null && ps.overridden && ps.textureCompression != TextureImporterCompression.Uncompressed)
            {
                ps.textureCompression = TextureImporterCompression.Uncompressed;
                importer.SetPlatformTextureSettings(ps);
            }
        }

        static void ResolveExpectedCanvas(string path, TextureImporter importer, out int width, out int height)
        {
            importer.GetSourceTextureWidthAndHeight(out width, out height);
            if (width > 0 && height > 0) return;

            if (path.IndexOf("/Weapons/", StringComparison.OrdinalIgnoreCase) >= 0)
            {
                width = 96;
                height = 96;
                return;
            }

            if (path.IndexOf("/AttackSword", StringComparison.OrdinalIgnoreCase) >= 0
                || path.IndexOf("/AttackAxe", StringComparison.OrdinalIgnoreCase) >= 0
                || path.IndexOf("/AttackPolearm", StringComparison.OrdinalIgnoreCase) >= 0
                || path.IndexOf("/AttackBow", StringComparison.OrdinalIgnoreCase) >= 0
                || path.IndexOf("/AttackStaff", StringComparison.OrdinalIgnoreCase) >= 0)
            {
                width = 256;
                height = 256;
                return;
            }

            width = 128;
            height = 128;
        }

        static void ResolvePivot(int width, int height, out SpriteAlignment alignment, out Vector2 pivot)
        {
            if (width == 256 && height == 256)
            {
                alignment = SpriteAlignment.Custom;
                pivot = new Vector2(0.5f, ArmedPivotY);
                return;
            }

            if (width == 128 && height == 128)
            {
                alignment = SpriteAlignment.Custom;
                pivot = new Vector2(0.5f, BodyPivotY);
                return;
            }

            alignment = SpriteAlignment.Center;
            pivot = new Vector2(0.5f, 0.5f);
        }

        static bool NeedsReimport(string path, TextureImporter importer)
        {
            if (importer.textureType != TextureImporterType.Sprite) return true;
            if (importer.spriteImportMode != SpriteImportMode.Single) return true;
            if (!Mathf.Approximately(importer.spritePixelsPerUnit, 100f)) return true;
            if (importer.filterMode != FilterMode.Point) return true;
            if (importer.mipmapEnabled) return true;
            if (importer.textureCompression != TextureImporterCompression.Uncompressed) return true;

            ResolveExpectedCanvas(path, importer, out int width, out int height);
            ResolvePivot(width, height, out SpriteAlignment expectedAlignment, out Vector2 expectedPivot);

            var settings = new TextureImporterSettings();
            importer.ReadTextureSettings(settings);
            if (settings.spriteMeshType != SpriteMeshType.FullRect) return true;
            if (settings.spriteAlignment != (int)expectedAlignment) return true;
            if (Vector2.Distance(settings.spritePivot, expectedPivot) > 1e-5f) return true;

            TextureImporterPlatformSettings defaultPlatform = importer.GetDefaultPlatformTextureSettings();
            if (defaultPlatform.textureCompression != TextureImporterCompression.Uncompressed) return true;

            return false;
        }
    }
}
