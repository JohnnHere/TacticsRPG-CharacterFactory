using UnityEditor;

namespace TacticsRPG.EditorTools
{
    /// <summary>
    /// Fachada compatível para o perfil <c>OrcWarrior</c>. O processamento real de importação foi
    /// generalizado para todos os pacotes com <c>factory-manifest.json</c> em
    /// <see cref="CharacterFactoryTexturePostprocessor"/>.
    /// </summary>
    public sealed class OrcWarriorTexturePostprocessor : AssetPostprocessor
    {
        public const string OrcWarriorRoot = "Assets/Resources/Characters/OrcWarrior/";
        public const float BodyPivotY = CharacterFactoryTexturePostprocessor.BodyPivotY;
        public const float ArmedPivotY = CharacterFactoryTexturePostprocessor.ArmedPivotY;

        [MenuItem("Tactics/Reimportar Sprites do OrcWarrior")]
        public static void ReimportFromMenu() => EnsureOrcWarriorSpritesImported(silentWhenClean: false);

        public static void EnsureOrcWarriorSpritesImported(bool silentWhenClean) =>
            CharacterFactoryTexturePostprocessor.EnsureFolderSpritesImported(OrcWarriorRoot, silentWhenClean);

        public static void BatchEnsureImported() => EnsureOrcWarriorSpritesImported(silentWhenClean: false);
    }
}
