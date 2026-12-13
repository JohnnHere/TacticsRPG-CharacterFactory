// Importador canônico da Character Factory. Copiar para Unity apenas junto de pacote autorizado.
// Ajusta PNGs em Assets/Resources/Characters/<Id>/ e Assets/Art/Quarantine/<Id>/ (com factory-manifest.json)
// com FullRect, Point, Uncompressed e Custom Pivot cravado em groundY por dimensão (preservando GUIDs):
//   128x128 -> groundY = 126 -> pivot (0.5, 2f/128f = 0.015625)
//   256x256 -> groundY = 190 -> pivot (0.5, 66f/256f = 0.2578125)
//   96x96 (ícones de arma) -> pivot (0.5, 0.5)
using System;
using System.IO;
using UnityEditor;
using UnityEngine;

public sealed class CharacterFactoryImporter : AssetPostprocessor
{
    const float BodyPivotY = 2f / 128f;
    const float ArmedPivotY = 66f / 256f;
    static readonly string[] ManagedRoots = { "Assets/Resources/Characters/", "Assets/Art/Quarantine/" };

    void OnPreprocessTexture()
    {
        if (!IsManagedFactoryPng(assetPath)) return;

        var importer = (TextureImporter)assetImporter;
        importer.GetSourceTextureWidthAndHeight(out int width, out int height);
        ResolvePivot(assetPath, width, height, out SpriteAlignment alignment, out Vector2 pivot);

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
    }

    static bool IsManagedFactoryPng(string path)
    {
        if (string.IsNullOrEmpty(path) || !path.EndsWith(".png", StringComparison.OrdinalIgnoreCase))
            return false;

        string norm = path.Replace('\\', '/');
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

        int rootLengthNoSlash = matchedRoot.Length - 1;
        int lastSlash = norm.LastIndexOf('/');
        while (lastSlash > rootLengthNoSlash)
        {
            string folder = norm.Substring(0, lastSlash);
            if (File.Exists(folder + "/factory-manifest.json")) return true;
            lastSlash = folder.LastIndexOf('/');
        }
        return false;
    }

    static void ResolvePivot(string path, int width, int height, out SpriteAlignment alignment, out Vector2 pivot)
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

        if (width <= 0 || height <= 0)
        {
            if (path.IndexOf("/Weapons/", StringComparison.OrdinalIgnoreCase) >= 0)
            {
                alignment = SpriteAlignment.Center;
                pivot = new Vector2(0.5f, 0.5f);
                return;
            }
            if (path.IndexOf("/AttackSword", StringComparison.OrdinalIgnoreCase) >= 0 ||
                path.IndexOf("/AttackAxe", StringComparison.OrdinalIgnoreCase) >= 0 ||
                path.IndexOf("/AttackPolearm", StringComparison.OrdinalIgnoreCase) >= 0 ||
                path.IndexOf("/AttackBow", StringComparison.OrdinalIgnoreCase) >= 0 ||
                path.IndexOf("/AttackStaff", StringComparison.OrdinalIgnoreCase) >= 0)
            {
                alignment = SpriteAlignment.Custom;
                pivot = new Vector2(0.5f, ArmedPivotY);
                return;
            }
            alignment = SpriteAlignment.Custom;
            pivot = new Vector2(0.5f, BodyPivotY);
            return;
        }

        alignment = SpriteAlignment.Center;
        pivot = new Vector2(0.5f, 0.5f);
    }
}
