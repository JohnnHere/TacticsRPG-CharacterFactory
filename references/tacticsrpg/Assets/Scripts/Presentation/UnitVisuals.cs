using System;
using System.Collections.Generic;
using System.Globalization;
using System.Runtime.CompilerServices;
using TacticsRPG.Core;
using UnityEngine;

namespace TacticsRPG.Presentation
{
    /// <summary>
    /// Variante de clipe de ataque do perfil <c>OrcWarrior</c> sob a política <c>attack-only-v1</c>
    /// (<c>Idle</c>, <c>Walk</c>, <c>Hit</c> e <c>Defeat</c> permanecem sempre desarmados).
    /// </summary>
    public enum OrcWeaponVariant
    {
        /// <summary>Seleciona automaticamente a partir de <see cref="Unit.Weapon"/>.</summary>
        Auto = 0,
        /// <summary><c>AttackSwordA</c> — Espada do Recruta (<c>recruit-sword</c>).</summary>
        SwordA = 1,
        /// <summary><c>AttackSwordB</c> — Espada Facetada (<c>faceted-sword-b</c>, Arquitetura C).</summary>
        SwordB = 2,
        /// <summary><c>AttackAxe</c> — Machado de Milícia (<c>militia-axe</c>).</summary>
        Axe = 3,
        /// <summary><c>AttackUnarmed</c> — Golpe desarmado (<c>128×128</c>).</summary>
        Unarmed = 4,
    }

    /// <summary>
    /// Definição explícita de perfil visual na Presentation (Core não conhece sprites).
    /// Permite distinguir dois indivíduos da mesma raça (ex.: dois <c>RaceId == "orc"</c>) usando
    /// pacotes de <c>Resources</c> distintos ou tabelas de sprites in-memory (fixtures de teste),
    /// preservando integralmente o fallback legado do <c>OrcWarrior</c>.
    /// </summary>
    public sealed class VisualProfileDefinition
    {
        public string Id { get; }
        public string ResourcesBasePath { get; }
        public string FilePrefix { get; }
        public float Scale { get; set; } = UnitVisuals.DefaultCharacterScale;
        public bool UsesGroundPivot { get; set; } = true;
        public bool UsesHalfCycleWalkSteps { get; set; } = true;

        public Sprite[] Directions { get; set; }
        public Sprite[][] IdleFrames { get; set; }
        public int[][] IdleDurationsMs { get; set; }
        public Sprite[][] WalkFrames { get; set; }
        public int[][] WalkDurationsMs { get; set; }
        public Sprite[][] HitFrames { get; set; }
        public int[][] HitDurationsMs { get; set; }
        public Sprite[][] DefeatFrames { get; set; }
        public int[][] DefeatDurationsMs { get; set; }

        public Dictionary<string, Sprite[][]> AttackClips { get; } =
            new Dictionary<string, Sprite[][]>(StringComparer.Ordinal);

        public Dictionary<string, int[][]> AttackDurationsMs { get; } =
            new Dictionary<string, int[][]>(StringComparer.Ordinal);

        /// <summary>
        /// Seletor opcional do nome do clipe de ataque (ex.: <c>AttackSwordA</c>, <c>AttackAxe</c>,
        /// <c>AttackUnarmed</c>) a partir da <see cref="Unit"/>. Quando nulo, usa o mapeamento padrão
        /// <c>attack-only-v1</c>.
        /// </summary>
        public Func<Unit, string> AttackClipSelector { get; set; }

        internal bool ManifestLoaded;
        internal Dictionary<string, int[]> ManifestDurations;

        public VisualProfileDefinition(string id, string resourcesBasePath = null, string filePrefix = null)
        {
            if (string.IsNullOrWhiteSpace(id))
                throw new ArgumentException("VisualProfileDefinition exige Id não vazio.", nameof(id));
            Id = id;
            ResourcesBasePath = resourcesBasePath;
            FilePrefix = filePrefix;
        }
    }

    /// <summary>
    /// Amarração unidade → perfil visual na Presentation (Core não conhece sprites).
    /// Resolve primeiro IDs visuais explícitos (por instância de <see cref="Unit"/> via
    /// <see cref="SetVisualProfileId"/> ou por <see cref="Unit.CharacterId"/> via
    /// <see cref="RegisterCharacterIdVisualProfile"/>), preservando o fallback legado do
    /// <c>OrcWarrior</c> (<c>orc-v1</c>, com durações por quadro de <c>factory-manifest.json</c> e
    /// seleção de <c>Attack</c> sob <c>attack-only-v1</c>). Unidades sem perfil visual mantêm o
    /// placeholder procedural.
    /// </summary>
    public static class UnitVisuals
    {
        public const string OrcWarriorProfileId = "OrcWarrior";

        const string OrcWarriorBase = "Characters/OrcWarrior";
        const string OrcWarriorManifestResource = OrcWarriorBase + "/factory-manifest";

        // Escala visual recomendada (+15% sobre o tamanho nativo para leitura em campo).
        public const float DefaultCharacterScale = 1.15f;
        public const float DefaultOrcWarriorScale = DefaultCharacterScale;

        // IDs de armas canônicos em Characters/OrcWarrior/factory-manifest.json e Weapons/.
        public const string OrcSwordAWeaponId = "recruit-sword";
        public const string OrcSwordBWeaponId = "faceted-sword-b";
        public const string OrcAxeWeaponId = "militia-axe";
        public const string OrcUnarmedWeaponId = "unarmed";

        // Índices do conjunto direcional (rótulos de TELA: back_l, back_r, front_r, front_l).
        public const int BackLeft = 0, BackRight = 1, FrontRight = 2, FrontLeft = 3;

        // Sondagem de quadros por clipe: para na primeira lacuna (cobre 4..6 do piloto e até 16+ do OrcWarrior).
        const int MaxFramesPerClip = 32;

        sealed class VariantHolder
        {
            public OrcWeaponVariant Variant;
        }

        sealed class VisualProfileHolder
        {
            public string ProfileId;
        }

        static readonly ConditionalWeakTable<Unit, VariantHolder> _orcVariants =
            new ConditionalWeakTable<Unit, VariantHolder>();

        static readonly ConditionalWeakTable<Unit, VisualProfileHolder> _explicitUnitProfiles =
            new ConditionalWeakTable<Unit, VisualProfileHolder>();

        static readonly Dictionary<string, string> _characterIdToVisualProfile =
            new Dictionary<string, string>(StringComparer.Ordinal);

        static readonly Dictionary<string, VisualProfileDefinition> _registeredProfiles =
            new Dictionary<string, VisualProfileDefinition>(StringComparer.Ordinal);

        // --- Cache do OrcWarrior ---
        static Sprite[] _orcDirections;
        static bool _orcDirectionsLoaded;
        static Sprite[][] _orcIdleByDirection;
        static bool _orcIdleLoaded;
        static Sprite[][] _orcWalkByDirection;
        static bool _orcWalkLoaded;
        static Sprite[][] _orcAttackUnarmedByDirection;
        static bool _orcAttackUnarmedLoaded;
        static Sprite[][] _orcAttackSwordAByDirection;
        static bool _orcAttackSwordALoaded;
        static Sprite[][] _orcAttackSwordBByDirection;
        static bool _orcAttackSwordBLoaded;
        static Sprite[][] _orcAttackAxeByDirection;
        static bool _orcAttackAxeLoaded;
        static Sprite[][] _orcHitByDirection;
        static bool _orcHitLoaded;
        static Sprite[][] _orcDefeatByDirection;
        static bool _orcDefeatLoaded;

        static Dictionary<string, int[]> _orcManifestDurations;
        static float _orcScale = DefaultOrcWarriorScale;
        static bool _orcManifestLoaded;

        // Fallbacks canônicos idênticos ao factory-manifest.json caso o TextAsset ainda não esteja carregado.
        static readonly int[] FallbackOrcIdleMs = { 400, 450, 500, 450, 400 };
        static readonly int[] FallbackOrcWalkFrontMs =
            { 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80 };
        static readonly int[] FallbackOrcWalkBackMs = { 160, 160, 160, 160, 160, 160, 160, 160 };
        static readonly int[] FallbackOrcUnarmedMs = { 80, 110, 50, 90, 120 };
        static readonly int[] FallbackOrcSwordMs =
            { 30, 65, 35, 50, 45, 35, 30, 35, 35, 100, 55, 80, 45, 90 };
        static readonly int[] FallbackOrcAxeMs =
            { 40, 65, 35, 80, 155, 35, 115, 110, 130, 50, 90, 100 };
        static readonly int[] FallbackOrcHitMs = { 45, 95, 115, 95, 100 };
        static readonly int[] FallbackOrcDefeatMs = { 70, 95, 115, 130, 290 };

        // =========================================================================
        // API de IDs visuais explícitos (distingue indivíduos da mesma raça)
        // =========================================================================

        /// <summary>
        /// Associa um ID visual explícito a uma instância de <see cref="Unit"/> (em Presentation, sem tocar o Core).
        /// Passar <c>null</c> ou vazio limpa o override explícito e devolve a unidade ao fallback padrão.
        /// </summary>
        public static void SetVisualProfileId(Unit unit, string visualProfileId)
        {
            if (unit == null) return;
            if (string.IsNullOrWhiteSpace(visualProfileId))
            {
                _explicitUnitProfiles.Remove(unit);
                return;
            }

            VisualProfileHolder holder = _explicitUnitProfiles.GetOrCreateValue(unit);
            holder.ProfileId = visualProfileId.Trim();
        }

        /// <summary>Retorna o ID visual explícito atribuído diretamente à instância de <see cref="Unit"/>, ou <c>null</c>.</summary>
        public static string GetVisualProfileId(Unit unit) =>
            unit != null && _explicitUnitProfiles.TryGetValue(unit, out VisualProfileHolder holder)
                ? holder.ProfileId
                : null;

        /// <summary>Remove o override explícito de ID visual da instância de <see cref="Unit"/>.</summary>
        public static void ClearVisualProfileId(Unit unit) => SetVisualProfileId(unit, null);

        /// <summary>Associa um <see cref="Unit.CharacterId"/> persistente a um ID visual explícito.</summary>
        public static void RegisterCharacterIdVisualProfile(string characterId, string visualProfileId)
        {
            if (string.IsNullOrWhiteSpace(characterId)) return;
            if (string.IsNullOrWhiteSpace(visualProfileId))
            {
                _characterIdToVisualProfile.Remove(characterId);
                return;
            }

            _characterIdToVisualProfile[characterId] = visualProfileId.Trim();
        }

        /// <summary>Remove o mapeamento explícito de um <see cref="Unit.CharacterId"/>.</summary>
        public static void UnregisterCharacterIdVisualProfile(string characterId)
        {
            if (!string.IsNullOrWhiteSpace(characterId))
                _characterIdToVisualProfile.Remove(characterId);
        }

        /// <summary>Registra um perfil visual explícito (baseado em <c>Resources</c> ou fixture in-memory).</summary>
        public static void RegisterVisualProfile(VisualProfileDefinition profile)
        {
            if (profile == null) throw new ArgumentNullException(nameof(profile));
            _registeredProfiles[profile.Id] = profile;
        }

        /// <summary>Remove um perfil visual explícito registrado.</summary>
        public static bool UnregisterVisualProfile(string visualProfileId) =>
            !string.IsNullOrWhiteSpace(visualProfileId) && _registeredProfiles.Remove(visualProfileId);

        /// <summary>Consulta um perfil visual explícito registrado pelo ID.</summary>
        public static bool TryGetVisualProfile(string visualProfileId, out VisualProfileDefinition profile)
        {
            if (string.IsNullOrWhiteSpace(visualProfileId))
            {
                profile = null;
                return false;
            }
            return _registeredProfiles.TryGetValue(visualProfileId, out profile);
        }

        /// <summary>
        /// Resolve o ID visual efetivo de <paramref name="unit"/> na ordem de precedência:
        /// <list type="number">
        ///   <item>Override explícito por instância (<see cref="SetVisualProfileId"/>);</item>
        ///   <item>Mapeamento explícito por <see cref="Unit.CharacterId"/> (<see cref="RegisterCharacterIdVisualProfile"/>);</item>
        ///   <item>Fallback legado do <c>OrcWarrior</c> (<c>RaceId == "orc"</c> ou nome legado);</item>
        ///   <item><c>null</c> (cápsula procedural).</item>
        /// </list>
        /// </summary>
        public static string ResolveVisualProfileId(Unit unit)
        {
            if (unit == null) return null;

            string explicitId = GetVisualProfileId(unit);
            if (!string.IsNullOrEmpty(explicitId)) return explicitId;

            if (!string.IsNullOrEmpty(unit.CharacterId)
                && _characterIdToVisualProfile.TryGetValue(unit.CharacterId, out string mappedId)
                && !string.IsNullOrEmpty(mappedId))
                return mappedId;

            if (IsLegacyOrcWarriorMatch(unit)) return OrcWarriorProfileId;
            return null;
        }

        static bool IsLegacyOrcWarriorMatch(Unit unit)
        {
            if (unit == null) return false;
            if (unit.RaceId == Races.Orc.Id) return true;
            if (string.IsNullOrEmpty(unit.Name)) return false;
            return unit.Name == "Orc"
                || unit.Name == "OrcWarrior"
                || unit.Name.StartsWith("Orc ", StringComparison.OrdinalIgnoreCase);
        }

        static bool TryResolveCustomProfile(Unit unit, out VisualProfileDefinition profile)
        {
            string id = ResolveVisualProfileId(unit);
            if (string.IsNullOrEmpty(id) || string.Equals(id, OrcWarriorProfileId, StringComparison.Ordinal))
            {
                profile = null;
                return false;
            }
            return _registeredProfiles.TryGetValue(id, out profile);
        }

        /// <summary>
        /// Unidade usa o perfil visual <c>OrcWarrior</c>? Ativa quando o ID visual resolvido é
        /// <see cref="OrcWarriorProfileId"/> (preservando integralmente a seleção legada por
        /// <c>RaceId == "orc"</c> ou nome legado quando não há ID visual explícito diferente).
        /// </summary>
        public static bool IsOrcWarrior(Unit unit) =>
            string.Equals(ResolveVisualProfileId(unit), OrcWarriorProfileId, StringComparison.Ordinal);

        /// <summary>Perfis cujo Custom Pivot do sprite já está cravado na linha dos pés (<c>groundY</c>).</summary>
        public static bool UsesGroundPivot(Unit unit)
        {
            if (TryResolveCustomProfile(unit, out VisualProfileDefinition custom))
                return custom.UsesGroundPivot;
            return IsOrcWarrior(unit);
        }

        /// <summary>Perfis em que cada passo do Walk consome metade dos quadros da vista (<c>frames.Length / 2</c>).</summary>
        public static bool UsesHalfCycleWalkSteps(Unit unit)
        {
            if (TryResolveCustomProfile(unit, out VisualProfileDefinition custom))
                return custom.UsesHalfCycleWalkSteps;
            return IsOrcWarrior(unit);
        }

        /// <summary>Define ou limpa (<see cref="OrcWeaponVariant.Auto"/>) o override visual da variante de arma de uma unidade Orc.</summary>
        public static void SetOrcWeaponVariant(Unit unit, OrcWeaponVariant variant)
        {
            if (unit == null) return;
            if (variant == OrcWeaponVariant.Auto)
            {
                _orcVariants.Remove(unit);
                return;
            }

            VariantHolder holder = _orcVariants.GetOrCreateValue(unit);
            holder.Variant = variant;
        }

        /// <summary>Devolve o override explícito configurado na unidade, ou <see cref="OrcWeaponVariant.Auto"/>.</summary>
        public static OrcWeaponVariant GetOrcWeaponVariantOverride(Unit unit) =>
            unit != null && _orcVariants.TryGetValue(unit, out VariantHolder holder)
                ? holder.Variant
                : OrcWeaponVariant.Auto;

        /// <summary>
        /// Resolve o clipe de <c>Attack</c> do <c>OrcWarrior</c> conforme o override explícito ou a arma
        /// equipada em <see cref="Unit.Weapon"/> (<c>SwordA</c>, <c>SwordB</c>, <c>Axe</c> ou <c>Unarmed</c>).
        /// </summary>
        public static OrcWeaponVariant ResolveOrcWeaponVariant(Unit unit)
        {
            if (unit == null) return OrcWeaponVariant.Unarmed;

            OrcWeaponVariant explicitVariant = GetOrcWeaponVariantOverride(unit);
            if (explicitVariant != OrcWeaponVariant.Auto) return explicitVariant;

            Weapon weapon = unit.Weapon;
            if (weapon == null) return OrcWeaponVariant.Unarmed;

            switch (weapon.Kind)
            {
                case WeaponKind.Axe:
                    return OrcWeaponVariant.Axe;

                case WeaponKind.Sword:
                    string name = weapon.Name ?? "";
                    if (name.IndexOf("faceted", StringComparison.OrdinalIgnoreCase) >= 0
                        || name.IndexOf("sword-b", StringComparison.OrdinalIgnoreCase) >= 0
                        || name.IndexOf("sword_b", StringComparison.OrdinalIgnoreCase) >= 0
                        || name.IndexOf("swordb", StringComparison.OrdinalIgnoreCase) >= 0
                        || name.IndexOf("facetada", StringComparison.OrdinalIgnoreCase) >= 0)
                        return OrcWeaponVariant.SwordB;

                    if (name.IndexOf("unarmed", StringComparison.OrdinalIgnoreCase) >= 0
                        || name.IndexOf("desarmado", StringComparison.OrdinalIgnoreCase) >= 0)
                        return OrcWeaponVariant.Unarmed;

                    return OrcWeaponVariant.SwordA;

                default:
                    return OrcWeaponVariant.Unarmed;
            }
        }

        /// <summary>ID canônico da arma/variante em <c>factory-manifest.json</c>.</summary>
        public static string OrcWeaponIdFor(OrcWeaponVariant variant) => variant switch
        {
            OrcWeaponVariant.SwordA => OrcSwordAWeaponId,
            OrcWeaponVariant.SwordB => OrcSwordBWeaponId,
            OrcWeaponVariant.Axe => OrcAxeWeaponId,
            _ => OrcUnarmedWeaponId,
        };

        /// <summary>Nome do estado de ataque em <c>Characters/OrcWarrior/</c> e <c>factory-manifest.json</c>.</summary>
        public static string OrcAttackClipNameFor(OrcWeaponVariant variant) => variant switch
        {
            OrcWeaponVariant.SwordA => "AttackSwordA",
            OrcWeaponVariant.SwordB => "AttackSwordB",
            OrcWeaponVariant.Axe => "AttackAxe",
            _ => "AttackUnarmed",
        };

        /// <summary>Ícone/sprite isolado <c>96×96</c> da arma em <c>Characters/OrcWarrior/Weapons/</c> (<c>null</c> se desarmado).</summary>
        public static Sprite OrcWeaponIconFor(OrcWeaponVariant variant) => variant switch
        {
            OrcWeaponVariant.SwordA => Resources.Load<Sprite>($"{OrcWarriorBase}/Weapons/{OrcSwordAWeaponId}"),
            OrcWeaponVariant.SwordB => Resources.Load<Sprite>($"{OrcWarriorBase}/Weapons/{OrcSwordBWeaponId}"),
            OrcWeaponVariant.Axe => Resources.Load<Sprite>($"{OrcWarriorBase}/Weapons/{OrcAxeWeaponId}"),
            _ => null,
        };

        /// <summary>Sprite opcional da unidade; null mantém o boneco procedural (cápsula).</summary>
        public static Sprite SpriteFor(Unit unit)
        {
            if (TryResolveCustomProfile(unit, out VisualProfileDefinition custom))
            {
                Sprite[] customDirs = DirectionsForCustomProfile(custom);
                if (customDirs == null) return null;
                return customDirs[FrontRight] ?? customDirs[FrontLeft] ?? customDirs[BackRight] ?? customDirs[BackLeft];
            }

            if (IsOrcWarrior(unit))
            {
                Sprite[] dirs = DirectionsFor(unit);
                if (dirs == null) return null;
                return dirs[FrontRight] ?? dirs[FrontLeft] ?? dirs[BackRight] ?? dirs[BackLeft];
            }
            return null;
        }

        /// <summary>Multiplicador de escala visual da unidade (1 = tamanho nativo do sprite).</summary>
        public static float ScaleFor(Unit unit)
        {
            if (TryResolveCustomProfile(unit, out VisualProfileDefinition custom))
            {
                EnsureCustomManifestLoaded(custom);
                return custom.Scale;
            }

            if (IsOrcWarrior(unit))
            {
                EnsureOrcManifestLoaded();
                return _orcScale;
            }
            return 1f;
        }

        /// <summary>
        /// Conjunto direcional cacheado [BackLeft, BackRight, FrontRight, FrontLeft] — entradas
        /// podem ser nulas (queda no estático por vista). null se a unidade não tem conjunto
        /// ou se nenhum sprite direcional carregou.
        /// No <c>OrcWarrior</c>, o quadro <c>orc_idle_&lt;dir&gt;_00</c> cobre as 4 direções estáticas.
        /// </summary>
        public static Sprite[] DirectionsFor(Unit unit)
        {
            if (TryResolveCustomProfile(unit, out VisualProfileDefinition custom))
                return DirectionsForCustomProfile(custom);

            if (IsOrcWarrior(unit))
            {
                if (!_orcDirectionsLoaded || !AllDirectionsPresent(_orcDirections))
                {
                    _orcDirectionsLoaded = true;
                    _orcDirections = new[]
                    {
                        Resources.Load<Sprite>(OrcWarriorBase + "/Idle/orc_idle_back_l_00"),
                        Resources.Load<Sprite>(OrcWarriorBase + "/Idle/orc_idle_back_r_00"),
                        Resources.Load<Sprite>(OrcWarriorBase + "/Idle/orc_idle_front_r_00"),
                        Resources.Load<Sprite>(OrcWarriorBase + "/Idle/orc_idle_front_l_00"),
                    };
                }

                return AnyDirection(_orcDirections) ? _orcDirections : null;
            }

            return null;
        }

        /// <summary>Quadros de Idle por índice de direção (sempre desarmado sob <c>attack-only-v1</c>).</summary>
        public static Sprite[][] IdleFramesFor(Unit unit)
        {
            if (TryResolveCustomProfile(unit, out VisualProfileDefinition custom))
            {
                if (custom.IdleFrames == null && !string.IsNullOrEmpty(custom.ResourcesBasePath) && !string.IsNullOrEmpty(custom.FilePrefix))
                {
                    bool loaded = false;
                    Sprite[][] table = null;
                    custom.IdleFrames = LoadClipByDirection(custom.ResourcesBasePath, "Idle", $"{custom.FilePrefix}_idle", ref loaded, ref table);
                }
                return AnyClip(custom.IdleFrames) ? custom.IdleFrames : null;
            }

            if (IsOrcWarrior(unit))
            {
                _orcIdleByDirection = LoadClipByDirection(OrcWarriorBase, "Idle", "orc_idle", ref _orcIdleLoaded, ref _orcIdleByDirection);
                return AnyClip(_orcIdleByDirection) ? _orcIdleByDirection : null;
            }

            return null;
        }

        /// <summary>Quadros de Walk por índice de direção (sempre desarmado sob <c>attack-only-v1</c>).</summary>
        public static Sprite[][] WalkFramesFor(Unit unit)
        {
            if (TryResolveCustomProfile(unit, out VisualProfileDefinition custom))
            {
                if (custom.WalkFrames == null && !string.IsNullOrEmpty(custom.ResourcesBasePath) && !string.IsNullOrEmpty(custom.FilePrefix))
                {
                    bool loaded = false;
                    Sprite[][] table = null;
                    custom.WalkFrames = LoadClipByDirection(custom.ResourcesBasePath, "Walk", $"{custom.FilePrefix}_walk", ref loaded, ref table);
                }
                return AnyClip(custom.WalkFrames) ? custom.WalkFrames : null;
            }

            if (IsOrcWarrior(unit))
            {
                _orcWalkByDirection = LoadClipByDirection(OrcWarriorBase, "Walk", "orc_walk", ref _orcWalkLoaded, ref _orcWalkByDirection);
                return AnyClip(_orcWalkByDirection) ? _orcWalkByDirection : null;
            }

            return null;
        }

        /// <summary>
        /// Quadros de Attack por direção (um shot no atacante). No <c>OrcWarrior</c>, seleciona
        /// <c>AttackSwordA</c>, <c>AttackSwordB</c>, <c>AttackAxe</c> ou <c>AttackUnarmed</c>.
        /// </summary>
        public static Sprite[][] AttackFramesFor(Unit unit)
        {
            if (TryResolveCustomProfile(unit, out VisualProfileDefinition custom))
            {
                string clipName = ResolveCustomAttackClipName(custom, unit);
                if (custom.AttackClips.TryGetValue(clipName, out Sprite[][] direct) && AnyClip(direct))
                    return direct;
                if (!string.IsNullOrEmpty(custom.ResourcesBasePath) && !string.IsNullOrEmpty(custom.FilePrefix))
                {
                    bool loaded = false;
                    Sprite[][] table = null;
                    string suffix = ClipPrefixSuffix(clipName);
                    table = LoadClipByDirection(custom.ResourcesBasePath, clipName, $"{custom.FilePrefix}_{suffix}", ref loaded, ref table);
                    if (AnyClip(table))
                    {
                        custom.AttackClips[clipName] = table;
                        return table;
                    }
                }
                if (custom.AttackClips.TryGetValue("AttackUnarmed", out Sprite[][] unarmed) && AnyClip(unarmed))
                    return unarmed;
                return null;
            }

            if (IsOrcWarrior(unit))
            {
                OrcWeaponVariant variant = ResolveOrcWeaponVariant(unit);
                Sprite[][] table = LoadOrcAttackVariant(variant);
                return AnyClip(table) ? table : null;
            }

            return null;
        }

        /// <summary>Quadros de Hit por direção (um shot no alvo quando o golpe ACERTA; sempre desarmado sob <c>attack-only-v1</c>).</summary>
        public static Sprite[][] HitFramesFor(Unit unit)
        {
            if (TryResolveCustomProfile(unit, out VisualProfileDefinition custom))
            {
                if (custom.HitFrames == null && !string.IsNullOrEmpty(custom.ResourcesBasePath) && !string.IsNullOrEmpty(custom.FilePrefix))
                {
                    bool loaded = false;
                    Sprite[][] table = null;
                    custom.HitFrames = LoadClipByDirection(custom.ResourcesBasePath, "Hit", $"{custom.FilePrefix}_hit", ref loaded, ref table);
                }
                return AnyClip(custom.HitFrames) ? custom.HitFrames : null;
            }

            if (IsOrcWarrior(unit))
            {
                _orcHitByDirection = LoadClipByDirection(OrcWarriorBase, "Hit", "orc_hit", ref _orcHitLoaded, ref _orcHitByDirection);
                return AnyClip(_orcHitByDirection) ? _orcHitByDirection : null;
            }

            return null;
        }

        /// <summary>Quadros de Defeat por direção (trava no último quadro até a view ser destruída; sempre desarmado sob <c>attack-only-v1</c>).</summary>
        public static Sprite[][] DefeatFramesFor(Unit unit)
        {
            if (TryResolveCustomProfile(unit, out VisualProfileDefinition custom))
            {
                if (custom.DefeatFrames == null && !string.IsNullOrEmpty(custom.ResourcesBasePath) && !string.IsNullOrEmpty(custom.FilePrefix))
                {
                    bool loaded = false;
                    Sprite[][] table = null;
                    custom.DefeatFrames = LoadClipByDirection(custom.ResourcesBasePath, "Defeat", $"{custom.FilePrefix}_defeat", ref loaded, ref table);
                }
                return AnyClip(custom.DefeatFrames) ? custom.DefeatFrames : null;
            }

            if (IsOrcWarrior(unit))
            {
                _orcDefeatByDirection = LoadClipByDirection(OrcWarriorBase, "Defeat", "orc_defeat", ref _orcDefeatLoaded, ref _orcDefeatByDirection);
                return AnyClip(_orcDefeatByDirection) ? _orcDefeatByDirection : null;
            }

            return null;
        }

        /// <summary>Durações em ms por quadro/direção de Idle (<c>null</c> fora de perfis com manifesto → usa tempo uniforme).</summary>
        public static int[][] IdleDurationsFor(Unit unit)
        {
            if (TryResolveCustomProfile(unit, out VisualProfileDefinition custom))
                return custom.IdleDurationsMs ?? CustomDurationsFromManifest(custom, "Idle");
            return IsOrcWarrior(unit) ? OrcDurationsForState("Idle") : null;
        }

        /// <summary>Durações em ms por quadro/direção de Walk do manifesto.</summary>
        public static int[][] WalkDurationsFor(Unit unit)
        {
            if (TryResolveCustomProfile(unit, out VisualProfileDefinition custom))
                return custom.WalkDurationsMs ?? CustomDurationsFromManifest(custom, "Walk");
            return IsOrcWarrior(unit) ? OrcDurationsForState("Walk") : null;
        }

        /// <summary>Durações em ms por quadro/direção do Attack selecionado.</summary>
        public static int[][] AttackDurationsFor(Unit unit)
        {
            if (TryResolveCustomProfile(unit, out VisualProfileDefinition custom))
            {
                string clipName = ResolveCustomAttackClipName(custom, unit);
                if (custom.AttackDurationsMs.TryGetValue(clipName, out int[][] direct)) return direct;
                return CustomDurationsFromManifest(custom, clipName);
            }
            return IsOrcWarrior(unit) ? OrcDurationsForState(OrcAttackClipNameFor(ResolveOrcWeaponVariant(unit))) : null;
        }

        /// <summary>Durações em ms por quadro/direção de Hit.</summary>
        public static int[][] HitDurationsFor(Unit unit)
        {
            if (TryResolveCustomProfile(unit, out VisualProfileDefinition custom))
                return custom.HitDurationsMs ?? CustomDurationsFromManifest(custom, "Hit");
            return IsOrcWarrior(unit) ? OrcDurationsForState("Hit") : null;
        }

        /// <summary>Durações em ms por quadro/direção de Defeat.</summary>
        public static int[][] DefeatDurationsFor(Unit unit)
        {
            if (TryResolveCustomProfile(unit, out VisualProfileDefinition custom))
                return custom.DefeatDurationsMs ?? CustomDurationsFromManifest(custom, "Defeat");
            return IsOrcWarrior(unit) ? OrcDurationsForState("Defeat") : null;
        }

        static Sprite[] DirectionsForCustomProfile(VisualProfileDefinition custom)
        {
            if (AnyDirection(custom.Directions)) return custom.Directions;

            if (AnyClip(custom.IdleFrames))
            {
                var fromIdle = new Sprite[4];
                for (int d = 0; d < 4; d++)
                    if (custom.IdleFrames[d] != null && custom.IdleFrames[d].Length > 0)
                        fromIdle[d] = custom.IdleFrames[d][0];
                if (AnyDirection(fromIdle)) return fromIdle;
            }

            if (!string.IsNullOrEmpty(custom.ResourcesBasePath) && !string.IsNullOrEmpty(custom.FilePrefix))
            {
                custom.Directions = new[]
                {
                    Resources.Load<Sprite>($"{custom.ResourcesBasePath}/Idle/{custom.FilePrefix}_idle_back_l_00"),
                    Resources.Load<Sprite>($"{custom.ResourcesBasePath}/Idle/{custom.FilePrefix}_idle_back_r_00"),
                    Resources.Load<Sprite>($"{custom.ResourcesBasePath}/Idle/{custom.FilePrefix}_idle_front_r_00"),
                    Resources.Load<Sprite>($"{custom.ResourcesBasePath}/Idle/{custom.FilePrefix}_idle_front_l_00"),
                };
                if (AnyDirection(custom.Directions)) return custom.Directions;
            }

            return null;
        }

        static string ResolveCustomAttackClipName(VisualProfileDefinition custom, Unit unit)
        {
            if (custom.AttackClipSelector != null)
            {
                string selected = custom.AttackClipSelector(unit);
                if (!string.IsNullOrEmpty(selected)) return selected;
            }
            return OrcAttackClipNameFor(ResolveOrcWeaponVariant(unit));
        }

        static string ClipPrefixSuffix(string clipName) => clipName switch
        {
            "AttackSwordA" => "sword_a",
            "AttackSwordB" => "sword_b",
            "AttackAxe" => "axe",
            "AttackUnarmed" => "unarmed",
            _ => clipName.ToLowerInvariant(),
        };

        static void EnsureCustomManifestLoaded(VisualProfileDefinition custom)
        {
            if (custom.ManifestLoaded || string.IsNullOrEmpty(custom.ResourcesBasePath)) return;
            TextAsset asset = Resources.Load<TextAsset>(custom.ResourcesBasePath + "/factory-manifest");
            if (asset == null || string.IsNullOrEmpty(asset.text)) return;
            custom.ManifestLoaded = true;
            custom.ManifestDurations = ParseManifestClipDurations(asset.text, out float scale);
            if (scale > 0.01f) custom.Scale = scale;
        }

        static int[][] CustomDurationsFromManifest(VisualProfileDefinition custom, string clipState)
        {
            EnsureCustomManifestLoaded(custom);
            if (custom.ManifestDurations == null || custom.ManifestDurations.Count == 0) return null;
            var byDir = new int[4][];
            bool any = false;
            for (int dir = 0; dir < 4; dir++)
            {
                string key = $"{UnitView.DirectionNames[dir]}/{clipState}";
                if (custom.ManifestDurations.TryGetValue(key, out int[] parsed) && parsed != null && parsed.Length > 0)
                {
                    byDir[dir] = parsed;
                    any = true;
                }
            }
            return any ? byDir : null;
        }

        static Sprite[][] LoadOrcAttackVariant(OrcWeaponVariant variant)
        {
            switch (variant)
            {
                case OrcWeaponVariant.SwordA:
                    _orcAttackSwordAByDirection = LoadClipByDirection(
                        OrcWarriorBase, "AttackSwordA", "orc_sword_a", ref _orcAttackSwordALoaded, ref _orcAttackSwordAByDirection);
                    return _orcAttackSwordAByDirection;

                case OrcWeaponVariant.SwordB:
                    _orcAttackSwordBByDirection = LoadClipByDirection(
                        OrcWarriorBase, "AttackSwordB", "orc_sword_b", ref _orcAttackSwordBLoaded, ref _orcAttackSwordBByDirection);
                    return _orcAttackSwordBByDirection;

                case OrcWeaponVariant.Axe:
                    _orcAttackAxeByDirection = LoadClipByDirection(
                        OrcWarriorBase, "AttackAxe", "orc_axe", ref _orcAttackAxeLoaded, ref _orcAttackAxeByDirection);
                    return _orcAttackAxeByDirection;

                default:
                    _orcAttackUnarmedByDirection = LoadClipByDirection(
                        OrcWarriorBase, "AttackUnarmed", "orc_unarmed", ref _orcAttackUnarmedLoaded, ref _orcAttackUnarmedByDirection);
                    return _orcAttackUnarmedByDirection;
            }
        }

        static int[][] OrcDurationsForState(string clipState)
        {
            EnsureOrcManifestLoaded();
            var byDir = new int[4][];
            for (int dir = 0; dir < 4; dir++)
            {
                string dirName = UnitView.DirectionNames[dir];
                string key = $"{dirName}/{clipState}";
                if (_orcManifestDurations != null && _orcManifestDurations.TryGetValue(key, out int[] parsed) && parsed != null && parsed.Length > 0)
                    byDir[dir] = parsed;
                else
                    byDir[dir] = FallbackOrcDurations(dirName, clipState);
            }
            return byDir;
        }

        static int[] FallbackOrcDurations(string dirName, string clipState) => clipState switch
        {
            "Idle" => FallbackOrcIdleMs,
            "Walk" => (dirName == "front_r" || dirName == "front_l") ? FallbackOrcWalkFrontMs : FallbackOrcWalkBackMs,
            "AttackSwordA" => FallbackOrcSwordMs,
            "AttackSwordB" => FallbackOrcSwordMs,
            "AttackAxe" => FallbackOrcAxeMs,
            "AttackUnarmed" => FallbackOrcUnarmedMs,
            "Hit" => FallbackOrcHitMs,
            "Defeat" => FallbackOrcDefeatMs,
            _ => FallbackOrcIdleMs,
        };

        static void EnsureOrcManifestLoaded()
        {
            if (_orcManifestLoaded && _orcManifestDurations != null && _orcManifestDurations.Count > 0) return;

            TextAsset asset = Resources.Load<TextAsset>(OrcWarriorManifestResource);
            if (asset == null || string.IsNullOrEmpty(asset.text)) return;

            _orcManifestLoaded = true;
            _orcManifestDurations = ParseManifestClipDurations(asset.text, out float scale);
            if (scale > 0.01f) _orcScale = scale;
        }

        /// <summary>
        /// Lê <c>recommendedScale</c> e o mapa <c>&lt;dir&gt;/&lt;clip&gt; → durationsMs</c> diretamente do JSON
        /// canônico <c>factory-manifest.json</c>, sem dependências externas (JsonUtility não deserializa
        /// dicionários JSON). Pura e testável em EditMode.
        /// </summary>
        public static Dictionary<string, int[]> ParseManifestClipDurations(string json, out float recommendedScale)
        {
            recommendedScale = DefaultOrcWarriorScale;
            var result = new Dictionary<string, int[]>(StringComparer.Ordinal);
            if (string.IsNullOrEmpty(json)) return result;

            var cursor = new JsonCursor(json);
            cursor.SkipWhitespace();
            if (!cursor.TryConsume('{')) return result;

            while (!cursor.IsAtEnd)
            {
                cursor.SkipWhitespace();
                if (cursor.TryConsume('}')) break;
                if (cursor.TryConsume(',')) continue;

                string rootKey = cursor.ReadString();
                if (rootKey == null) break;
                cursor.SkipWhitespace();
                if (!cursor.TryConsume(':')) break;
                cursor.SkipWhitespace();

                if (rootKey == "recommendedScale")
                {
                    string num = cursor.ReadNumberToken();
                    if (float.TryParse(num, NumberStyles.Float, CultureInfo.InvariantCulture, out float parsedScale) && parsedScale > 0f)
                        recommendedScale = parsedScale;
                }
                else if (rootKey == "clips" && cursor.TryConsume('{'))
                {
                    while (!cursor.IsAtEnd)
                    {
                        cursor.SkipWhitespace();
                        if (cursor.TryConsume('}')) break;
                        if (cursor.TryConsume(',')) continue;

                        string clipKey = cursor.ReadString();
                        if (clipKey == null) break;
                        cursor.SkipWhitespace();
                        if (!cursor.TryConsume(':')) break;
                        cursor.SkipWhitespace();

                        if (cursor.TryConsume('{'))
                        {
                            while (!cursor.IsAtEnd)
                            {
                                cursor.SkipWhitespace();
                                if (cursor.TryConsume('}')) break;
                                if (cursor.TryConsume(',')) continue;

                                string propKey = cursor.ReadString();
                                if (propKey == null) break;
                                cursor.SkipWhitespace();
                                if (!cursor.TryConsume(':')) break;
                                cursor.SkipWhitespace();

                                if (propKey == "durationsMs")
                                {
                                    int[] durations = cursor.ReadIntArray();
                                    if (durations != null) result[clipKey] = durations;
                                }
                                else
                                {
                                    cursor.SkipValue();
                                }
                            }
                        }
                        else
                        {
                            cursor.SkipValue();
                        }
                    }
                }
                else
                {
                    cursor.SkipValue();
                }
            }

            return result;
        }

        // Sonda <basePath>/<folder>/<prefix>_<vista>_<00..MaxFramesPerClip-1> por direção e devolve a
        // tabela cacheada; re-sonda enquanto houver direção sem clipe (cobre Enter Play Mode sem Reload Domain).
        static Sprite[][] LoadClipByDirection(string basePath, string folder, string prefix, ref bool loaded, ref Sprite[][] cache)
        {
            bool complete = cache != null;
            for (int dir = 0; complete && dir < 4; dir++)
                complete = cache[dir] != null;

            if (loaded && complete) return cache;

            loaded = true;
            cache = new Sprite[4][];
            for (int dir = 0; dir < 4; dir++)
            {
                var frames = new List<Sprite>(16);
                for (int i = 0; i < MaxFramesPerClip; i++)
                {
                    Sprite frame = Resources.Load<Sprite>(
                        $"{basePath}/{folder}/{prefix}_{UnitView.DirectionNames[dir]}_{i:00}");
                    if (frame == null) break;
                    frames.Add(frame);
                }
                if (frames.Count > 0) cache[dir] = frames.ToArray();
            }
            return cache;
        }

        static bool AnyDirection(Sprite[] dirs)
        {
            if (dirs == null) return false;
            for (int i = 0; i < dirs.Length; i++)
                if (dirs[i] != null) return true;
            return false;
        }

        static bool AllDirectionsPresent(Sprite[] dirs)
        {
            if (dirs == null || dirs.Length < 4) return false;
            for (int i = 0; i < 4; i++)
                if (dirs[i] == null) return false;
            return true;
        }

        static bool AnyClip(Sprite[][] table)
        {
            if (table == null) return false;
            for (int dir = 0; dir < table.Length; dir++)
                if (table[dir] != null) return true;
            return false;
        }

        struct JsonCursor
        {
            readonly string _text;
            int _pos;

            public JsonCursor(string text)
            {
                _text = text;
                _pos = 0;
            }

            public bool IsAtEnd => _pos >= _text.Length;

            public void SkipWhitespace()
            {
                while (_pos < _text.Length && char.IsWhiteSpace(_text[_pos])) _pos++;
            }

            public bool TryConsume(char expected)
            {
                if (_pos < _text.Length && _text[_pos] == expected)
                {
                    _pos++;
                    return true;
                }
                return false;
            }

            public string ReadString()
            {
                SkipWhitespace();
                if (_pos >= _text.Length || _text[_pos] != '"') return null;
                _pos++;
                int start = _pos;
                bool escaped = false;
                var sb = (System.Text.StringBuilder)null;

                while (_pos < _text.Length)
                {
                    char c = _text[_pos++];
                    if (escaped)
                    {
                        sb?.Append(c);
                        escaped = false;
                        continue;
                    }
                    if (c == '\\')
                    {
                        if (sb == null)
                        {
                            sb = new System.Text.StringBuilder(_pos - start + 8);
                            sb.Append(_text, start, _pos - start - 1);
                        }
                        escaped = true;
                        continue;
                    }
                    if (c == '"')
                        return sb != null ? sb.ToString() : _text.Substring(start, _pos - start - 1);

                    sb?.Append(c);
                }

                return null;
            }

            public string ReadNumberToken()
            {
                SkipWhitespace();
                int start = _pos;
                while (_pos < _text.Length)
                {
                    char c = _text[_pos];
                    if ((c >= '0' && c <= '9') || c == '-' || c == '+' || c == '.' || c == 'e' || c == 'E')
                        _pos++;
                    else
                        break;
                }
                return _pos > start ? _text.Substring(start, _pos - start) : "";
            }

            public int[] ReadIntArray()
            {
                SkipWhitespace();
                if (!TryConsume('[')) { SkipValue(); return null; }

                var values = new List<int>(16);
                while (_pos < _text.Length)
                {
                    SkipWhitespace();
                    if (TryConsume(']')) break;
                    if (TryConsume(',')) continue;

                    string token = ReadNumberToken();
                    if (token.Length == 0) { SkipValue(); continue; }
                    if (int.TryParse(token, NumberStyles.Integer, CultureInfo.InvariantCulture, out int v))
                        values.Add(v);
                }
                return values.ToArray();
            }

            public void SkipValue()
            {
                SkipWhitespace();
                if (_pos >= _text.Length) return;

                char c = _text[_pos];
                if (c == '"')
                {
                    ReadString();
                    return;
                }

                if (c == '{' || c == '[')
                {
                    char open = c;
                    char close = c == '{' ? '}' : ']';
                    int depth = 0;
                    while (_pos < _text.Length)
                    {
                        char cur = _text[_pos];
                        if (cur == '"')
                        {
                            ReadString();
                            continue;
                        }
                        _pos++;
                        if (cur == open) depth++;
                        else if (cur == close && --depth <= 0) break;
                    }
                    return;
                }

                while (_pos < _text.Length)
                {
                    char cur = _text[_pos];
                    if (cur == ',' || cur == '}' || cur == ']' || char.IsWhiteSpace(cur)) break;
                    _pos++;
                }
            }
        }
    }
}
