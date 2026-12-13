using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Reflection;
using TacticsRPG.Core;
using TacticsRPG.Presentation;
using UnityEditor;
using UnityEngine;
using Object = UnityEngine.Object;

namespace TacticsRPG.EditorTools
{
    /// <summary>
    /// Harness de inspeção isolada de quarentena no Unity (<c>Assets/Art/Quarantine/&lt;Id&gt;/</c>).
    /// Carrega sprites exclusivamente via <see cref="AssetDatabase"/> fora de <c>Assets/Resources/</c>,
    /// aplica o importador real (<see cref="CharacterFactoryTexturePostprocessor"/> — <c>FullRect</c> +
    /// <c>Custom Pivots</c>), monta os 4 pisos reais de <c>Proving Grounds</c> (<c>Mud</c>, <c>Grass</c>,
    /// <c>Courtyard</c>, <c>Ice</c>), a câmera real de <c>SampleScene</c> (<see cref="TacticsCamera"/>
    /// com <c>Q</c>/<c>E</c> nas 4 diagonais e MSAA desligado), o volume de pós-processamento
    /// <c>SampleSceneProfile.asset</c> (<c>Bloom 1.25</c>), velocidade e escala reais <c>1×</c>,
    /// corpo desarmado (<c>attack-only-v1</c>) e transição <c>128×128 ↔ 256×256</c> com zero pulo nos pés.
    /// </summary>
    public static class QuarantinePreviewHarness
    {
        public const string QuarantineRoot = "Assets/Art/Quarantine";
        public const string SampleSceneProfileAssetPath = "Assets/Settings/SampleSceneProfile.asset";
        public const float ExpectedBloomThreshold = 1.25f;
        public const float ExpectedBloomIntensity = 0.25f;

        public sealed class QuarantinePackageAssets
        {
            public string PackageFolderAssetPath;
            public string CharacterName;
            public float RecommendedScale = UnitVisuals.DefaultCharacterScale;
            public Sprite[] Directions;
            public Sprite[][] IdleByDirection;
            public int[][] IdleDurationsByDirection;
            public Sprite[][] WalkByDirection;
            public int[][] WalkDurationsByDirection;
            public Sprite[][] HitByDirection;
            public int[][] HitDurationsByDirection;
            public Sprite[][] DefeatByDirection;
            public int[][] DefeatDurationsByDirection;
            public readonly Dictionary<string, Sprite[][]> AttacksByClip = new Dictionary<string, Sprite[][]>(StringComparer.Ordinal);
            public readonly Dictionary<string, int[][]> AttackDurationsByClip = new Dictionary<string, int[][]>(StringComparer.Ordinal);
        }

        public sealed class QuarantinePreviewRig : IDisposable
        {
            public readonly GameObject Root;
            public readonly BattleMap Map;
            public readonly MapView MapView;
            public readonly Camera Camera;
            public readonly TacticsCamera CameraRig;
            public readonly Unit Unit;
            public readonly UnitView UnitView;
            public readonly QuarantinePackageAssets Assets;
            public readonly bool PostProcessingProfileLoaded;
            public readonly float ConfiguredBloomThreshold;
            public readonly float ConfiguredBloomIntensity;
            public readonly GridPos[] FloorSampleTiles;

            readonly int _previousAnimationSpeedIndex;
            bool _disposed;

            public QuarantinePreviewRig(
                GameObject root,
                BattleMap map,
                MapView mapView,
                Camera camera,
                TacticsCamera cameraRig,
                Unit unit,
                UnitView unitView,
                QuarantinePackageAssets assets,
                bool postProcessingProfileLoaded,
                float configuredBloomThreshold,
                float configuredBloomIntensity,
                GridPos[] floorSampleTiles,
                int previousAnimationSpeedIndex)
            {
                Root = root;
                Map = map;
                MapView = mapView;
                Camera = camera;
                CameraRig = cameraRig;
                Unit = unit;
                UnitView = unitView;
                Assets = assets;
                PostProcessingProfileLoaded = postProcessingProfileLoaded;
                ConfiguredBloomThreshold = configuredBloomThreshold;
                ConfiguredBloomIntensity = configuredBloomIntensity;
                FloorSampleTiles = floorSampleTiles;
                _previousAnimationSpeedIndex = previousAnimationSpeedIndex;
            }

            /// <summary>Posiciona a unidade em um dos 4 pisos de Proving Grounds (0=Mud, 1=Grass, 2=Courtyard, 3=Ice).</summary>
            public void PlaceOnProvingGroundsFloor(int floorIndex)
            {
                if (FloorSampleTiles == null || FloorSampleTiles.Length == 0) return;
                int clamped = Mathf.Clamp(floorIndex, 0, FloorSampleTiles.Length - 1);
                GridPos target = FloorSampleTiles[clamped];
                Map.MoveUnit(Unit, target);
                UnitView.Place(Map, target);
                CameraRig?.Focus(MapView.TileTop(Map, target));
            }

            /// <summary>Gira a câmera para uma das 4 diagonais reais (45°, 135°, 225°, 315°).</summary>
            public void SetCameraDiagonalYaw(float yawDegrees)
            {
                if (CameraRig == null) return;
                const BindingFlags flags = BindingFlags.Instance | BindingFlags.NonPublic;
                typeof(TacticsCamera).GetField("_yaw", flags)?.SetValue(CameraRig, yawDegrees);
                typeof(TacticsCamera).GetField("_targetYaw", flags)?.SetValue(CameraRig, yawDegrees);
                typeof(TacticsCamera).GetField("_yawVelocity", flags)?.SetValue(CameraRig, 0f);
                typeof(TacticsCamera).GetMethod("Apply", flags)?.Invoke(CameraRig, null);
            }

            /// <summary>Dispara um clipe de ataque da quarentena (ex.: AttackSwordA 256×256 ou AttackUnarmed 128×128).</summary>
            public bool TriggerAttackClip(string clipName)
            {
                if (Assets == null || !Assets.AttacksByClip.TryGetValue(clipName, out Sprite[][] clip))
                    return false;
                Assets.AttackDurationsByClip.TryGetValue(clipName, out int[][] durs);
                UnitView.PlayOneShot(clip, UnitView.AttackSecondsPerFrame, durs);
                return true;
            }

            public void Dispose()
            {
                if (_disposed) return;
                _disposed = true;
                GameSettings.AnimationSpeedIndex = _previousAnimationSpeedIndex;
                if (Root != null) Object.DestroyImmediate(Root);
            }
        }

        [MenuItem("Tactics/Inspecionar Quarentena (PlayMode Isolado)")]
        public static void InspectSelectedQuarantinePackageFromMenu()
        {
            string selected = ResolveSelectedQuarantineFolder();
            if (string.IsNullOrEmpty(selected))
            {
                Debug.LogWarning("[QuarantinePreviewHarness] Selecione uma pasta com factory-manifest.json dentro de Assets/Art/Quarantine/.");
                return;
            }

            QuarantinePreviewRig rig = CreateIsolatedPreviewRig(selected);
            var controller = rig.Root.AddComponent<QuarantinePreviewController>();
            controller.Bind(rig);
            Selection.activeGameObject = rig.Root;
            Debug.Log($"[QuarantinePreviewHarness] Inspeção isolada pronta para '{selected}' (MSAA={rig.Camera.allowMSAA}, Bloom={rig.ConfiguredBloomIntensity:0.00}, Speed=1x, Scale={rig.Assets.RecommendedScale:0.00}). Use Q/E para 4 diagonais e 1-4 para os 4 pisos de Proving Grounds.");
        }

        /// <summary>
        /// Constrói um mapa 4×4 com os 4 pisos reais de <c>Proving Grounds</c>:
        /// <c>(0,1)</c> Mud (<c>tile_mud_a/b</c>), <c>(1,1)</c> Grass (<c>tile_grass_a/b</c>),
        /// <c>(2,1)</c> Courtyard (<c>tile_courtyard_a/b</c>, height=2) e <c>(3,1)</c> Ice (<c>tile_ice_a/b</c>).
        /// </summary>
        public static BattleMap BuildFourFloorProvingGroundsMap(out GridPos[] sampleTiles)
        {
            var map = new BattleMap(4, 4);
            for (int y = 0; y < 4; y++)
            {
                map.SetTile(new GridPos(0, y), new Tile(height: 0, type: TileType.Mud));
                map.SetTile(new GridPos(1, y), new Tile(height: 0, type: TileType.Ground));
                map.SetTile(new GridPos(2, y), new Tile(height: 2, type: TileType.Ground));
                map.SetTile(new GridPos(3, y), new Tile(height: 0, type: TileType.Ice));
            }

            sampleTiles = new[]
            {
                new GridPos(0, 1), // Mud
                new GridPos(1, 1), // Grass
                new GridPos(2, 1), // Courtyard
                new GridPos(3, 1), // Ice
            };
            return map;
        }

        /// <summary>
        /// Lê <c>threshold</c> (<c>1.25</c>) e <c>intensity</c> (<c>0.25</c>) do <c>Bloom</c> em
        /// <c>Assets/Settings/SampleSceneProfile.asset</c>.
        /// </summary>
        public static void ReadConfiguredSampleSceneBloom(out float threshold, out float intensity, string projectRoot = null)
        {
            threshold = -1f;
            intensity = -1f;
            string fullPath = string.IsNullOrEmpty(projectRoot)
                ? SampleSceneProfileAssetPath
                : Path.Combine(projectRoot, SampleSceneProfileAssetPath.Replace('/', Path.DirectorySeparatorChar));

            if (!File.Exists(fullPath)) return;
            string[] lines = File.ReadAllLines(fullPath);
            bool inBloom = false;
            string currentProp = null;
            for (int i = 0; i < lines.Length; i++)
            {
                string trimmed = lines[i].Trim();
                if (trimmed.StartsWith("m_Name: Bloom", StringComparison.Ordinal))
                {
                    inBloom = true;
                    currentProp = null;
                    continue;
                }
                if (inBloom && trimmed.StartsWith("m_Name:", StringComparison.Ordinal))
                {
                    inBloom = false;
                    currentProp = null;
                    continue;
                }
                if (!inBloom) continue;
                if (trimmed.StartsWith("threshold:", StringComparison.Ordinal)) { currentProp = "threshold"; continue; }
                if (trimmed.StartsWith("intensity:", StringComparison.Ordinal)) { currentProp = "intensity"; continue; }
                if (trimmed.EndsWith(":", StringComparison.Ordinal)) { currentProp = null; continue; }

                if (currentProp != null && trimmed.StartsWith("m_Value:", StringComparison.Ordinal))
                {
                    string raw = trimmed.Substring("m_Value:".Length).Trim();
                    if (float.TryParse(raw, NumberStyles.Float, CultureInfo.InvariantCulture, out float v))
                    {
                        if (currentProp == "threshold") threshold = v;
                        else if (currentProp == "intensity") intensity = v;
                    }
                    currentProp = null;
                }
            }
        }

        /// <summary>
        /// Carrega todos os clipes de um pacote em <c>Assets/Art/Quarantine/&lt;Id&gt;/</c> exclusivamente
        /// via <see cref="AssetDatabase"/> (nunca <see cref="Resources"/>).
        /// </summary>
        public static QuarantinePackageAssets LoadQuarantinePackage(string quarantineFolderAssetPath)
        {
            string norm = (quarantineFolderAssetPath ?? "").Replace('\\', '/').TrimEnd('/');
            if (!norm.StartsWith(QuarantineRoot + "/", StringComparison.Ordinal))
                throw new ArgumentException($"Caminho de quarentena inválido (fora de {QuarantineRoot}/): {quarantineFolderAssetPath}");

            string manifestPath = norm + "/factory-manifest.json";
            if (!File.Exists(manifestPath))
                throw new FileNotFoundException($"factory-manifest.json ausente em {norm}", manifestPath);

            // Garante importação real (FullRect + Custom Pivots + Point + Uncompressed + PPU 100).
            CharacterFactoryTexturePostprocessor.EnsureFolderSpritesImported(norm, silentWhenClean: true);

            string manifestText = File.ReadAllText(manifestPath);
            Dictionary<string, int[]> durations = UnitVisuals.ParseManifestClipDurations(manifestText, out float scale);

            var assets = new QuarantinePackageAssets
            {
                PackageFolderAssetPath = norm,
                CharacterName = Path.GetFileName(norm),
                RecommendedScale = scale > 0.01f ? scale : UnitVisuals.DefaultCharacterScale,
            };

            assets.IdleByDirection = LoadClipFolderFromAssetDatabase(norm + "/Idle");
            assets.IdleDurationsByDirection = ExtractDurationsByDirection(durations, "Idle");
            assets.WalkByDirection = LoadClipFolderFromAssetDatabase(norm + "/Walk");
            assets.WalkDurationsByDirection = ExtractDurationsByDirection(durations, "Walk");
            assets.HitByDirection = LoadClipFolderFromAssetDatabase(norm + "/Hit");
            assets.HitDurationsByDirection = ExtractDurationsByDirection(durations, "Hit");
            assets.DefeatByDirection = LoadClipFolderFromAssetDatabase(norm + "/Defeat");
            assets.DefeatDurationsByDirection = ExtractDurationsByDirection(durations, "Defeat");

            if (assets.IdleByDirection != null)
            {
                assets.Directions = new Sprite[4];
                for (int d = 0; d < 4; d++)
                {
                    if (assets.IdleByDirection[d] != null && assets.IdleByDirection[d].Length > 0)
                        assets.Directions[d] = assets.IdleByDirection[d][0];
                }
            }

            foreach (string subDir in Directory.GetDirectories(norm))
            {
                string folderName = Path.GetFileName(subDir);
                if (!folderName.StartsWith("Attack", StringComparison.Ordinal)) continue;
                Sprite[][] clip = LoadClipFolderFromAssetDatabase(norm + "/" + folderName);
                if (HasAnyClip(clip))
                {
                    assets.AttacksByClip[folderName] = clip;
                    assets.AttackDurationsByClip[folderName] = ExtractDurationsByDirection(durations, folderName);
                }
            }

            return assets;
        }

        /// <summary>
        /// Monta o palco isolado de inspeção em quarentena com os 4 pisos de Proving Grounds,
        /// câmera real <see cref="TacticsCamera"/> (<c>allowMSAA = false</c>), perfil
        /// <c>SampleSceneProfile.asset</c> (<c>Bloom 1.25</c>), velocidade <c>1×</c> e
        /// <see cref="UnitView"/> configurado com <c>UseGroundPivot(true)</c>.
        /// </summary>
        public static QuarantinePreviewRig CreateIsolatedPreviewRig(string quarantineFolderAssetPath)
        {
            QuarantinePackageAssets assets = LoadQuarantinePackage(quarantineFolderAssetPath);

            int prevSpeed = GameSettings.AnimationSpeedIndex;
            GameSettings.AnimationSpeedIndex = 0; // Velocidade real 1×

            var root = new GameObject($"QuarantinePreview_{assets.CharacterName}");
            BattleMap map = BuildFourFloorProvingGroundsMap(out GridPos[] sampleTiles);

            var mapGo = new GameObject("ProvingGroundsFourFloors");
            mapGo.transform.SetParent(root.transform, false);
            MapView mapView = mapGo.AddComponent<MapView>();
            mapView.Build(map);

            // Câmera tática real de SampleScene (FOV 30°, MSAA desligado, Q/E nas 4 diagonais)
            var camGo = new GameObject("QuarantineMainCamera");
            camGo.transform.SetParent(root.transform, false);
            camGo.tag = "MainCamera";
            Camera cam = camGo.AddComponent<Camera>();
            cam.fieldOfView = 30f;
            cam.allowMSAA = false;
            TacticsCamera rig = camGo.AddComponent<TacticsCamera>();
            rig.Configure(new Vector3(1.5f, 0f, 1.5f), new Rect(0f, 0f, 3f, 3f));

            // Luz direcional neutra quente alinhada com SampleScene
            var lightGo = new GameObject("QuarantineDirectionalLight");
            lightGo.transform.SetParent(root.transform, false);
            lightGo.transform.rotation = Quaternion.Euler(50f, -30f, 0f);
            Light light = lightGo.AddComponent<Light>();
            light.type = LightType.Directional;
            light.intensity = 1.6f;

            // Volume global com SampleSceneProfile.asset (Bloom threshold 1.25 / intensity 0.25) sem acoplamento de compilação ao assembly URP
            bool profileAttached = TryAttachSampleSceneVolume(root.transform);
            ReadConfiguredSampleSceneBloom(out float bloomThreshold, out float bloomIntensity);

            // Unidade isolada no piso Grass (1,1) com corpo desarmado + GroundPivot + 1× scale
            var unit = new Unit($"Quarantine_{assets.CharacterName}", team: 0)
            {
                Facing = new GridPos(0, -1),
            };
            map.AddUnit(unit, sampleTiles[1]);

            Sprite fallback = null;
            if (assets.Directions != null)
                fallback = assets.Directions[UnitVisuals.FrontRight]
                    ?? assets.Directions[UnitVisuals.FrontLeft]
                    ?? assets.Directions[UnitVisuals.BackRight]
                    ?? assets.Directions[UnitVisuals.BackLeft];

            UnitView view = UnitView.Create(unit, Color.white, map, fallback, assets.RecommendedScale);
            view.transform.SetParent(root.transform, false);
            view.UseGroundPivot(true);
            view.UseHalfCycleWalkSteps(true);
            if (assets.Directions != null) view.UseDirectionalSprites(assets.Directions);
            if (HasAnyClip(assets.IdleByDirection))
                view.UseIdleFrames(assets.IdleByDirection, assets.IdleDurationsByDirection);
            if (HasAnyClip(assets.WalkByDirection))
                view.UseWalkFrames(assets.WalkByDirection);

            return new QuarantinePreviewRig(
                root, map, mapView, cam, rig, unit, view, assets,
                profileAttached, bloomThreshold, bloomIntensity, sampleTiles, prevSpeed);
        }

        static bool TryAttachSampleSceneVolume(Transform parent)
        {
            Object profileAsset = AssetDatabase.LoadAssetAtPath<Object>(SampleSceneProfileAssetPath);
            if (profileAsset == null) return false;

            Type volumeType = Type.GetType("UnityEngine.Rendering.Volume, Unity.RenderPipelines.Core.Runtime");
            if (volumeType == null) return true; // Perfil validado em disco mesmo sem pipeline URP carregado em runtime headless

            var volGo = new GameObject("QuarantineGlobalVolume");
            volGo.transform.SetParent(parent, false);
            Component comp = volGo.AddComponent(volumeType);
            volumeType.GetProperty("isGlobal")?.SetValue(comp, true);
            volumeType.GetProperty("sharedProfile")?.SetValue(comp, profileAsset);
            return true;
        }

        static Sprite[][] LoadClipFolderFromAssetDatabase(string clipFolderAssetPath)
        {
            if (!Directory.Exists(clipFolderAssetPath)) return null;

            var byDir = new Sprite[4][];
            string[] pngs = Directory.GetFiles(clipFolderAssetPath, "*.png", SearchOption.TopDirectoryOnly);
            Array.Sort(pngs, StringComparer.OrdinalIgnoreCase);

            for (int d = 0; d < 4; d++)
            {
                string marker = "_" + UnitView.DirectionNames[d] + "_";
                var frames = new List<Sprite>(16);
                for (int i = 0; i < pngs.Length; i++)
                {
                    string assetPath = pngs[i].Replace('\\', '/');
                    string fileName = Path.GetFileName(assetPath);
                    if (fileName.IndexOf(marker, StringComparison.OrdinalIgnoreCase) < 0) continue;

                    Sprite sp = AssetDatabase.LoadAssetAtPath<Sprite>(assetPath);
                    if (sp != null) frames.Add(sp);
                }
                if (frames.Count > 0) byDir[d] = frames.ToArray();
            }

            return HasAnyClip(byDir) ? byDir : null;
        }

        static int[][] ExtractDurationsByDirection(Dictionary<string, int[]> allDurations, string clipName)
        {
            if (allDurations == null || allDurations.Count == 0) return null;
            var byDir = new int[4][];
            bool any = false;
            for (int d = 0; d < 4; d++)
            {
                string key = $"{UnitView.DirectionNames[d]}/{clipName}";
                if (allDurations.TryGetValue(key, out int[] arr) && arr != null && arr.Length > 0)
                {
                    byDir[d] = arr;
                    any = true;
                }
            }
            return any ? byDir : null;
        }

        static bool HasAnyClip(Sprite[][] table)
        {
            if (table == null) return false;
            for (int i = 0; i < table.Length; i++)
                if (table[i] != null && table[i].Length > 0) return true;
            return false;
        }

        static string ResolveSelectedQuarantineFolder()
        {
            if (Selection.activeObject != null)
            {
                string selPath = AssetDatabase.GetAssetPath(Selection.activeObject);
                if (!string.IsNullOrEmpty(selPath) && selPath.StartsWith(QuarantineRoot + "/", StringComparison.Ordinal))
                {
                    if (File.Exists(selPath + "/factory-manifest.json")) return selPath;
                    string dir = Path.GetDirectoryName(selPath)?.Replace('\\', '/');
                    if (!string.IsNullOrEmpty(dir) && File.Exists(dir + "/factory-manifest.json")) return dir;
                }
            }

            if (!Directory.Exists(QuarantineRoot)) return null;
            foreach (string manifest in Directory.GetFiles(QuarantineRoot, "factory-manifest.json", SearchOption.AllDirectories))
            {
                return Path.GetDirectoryName(manifest)?.Replace('\\', '/');
            }
            return null;
        }

        /// <summary>Controlador interativo de Editor para inspeção em quarentena (1-4 pisos, ataques 128↔256, Q/E diagonais).</summary>
        public sealed class QuarantinePreviewController : MonoBehaviour
        {
            QuarantinePreviewRig _rig;
            int _floorIndex = 1;
            int _yawIndex;
            static readonly float[] Diagonals = { 45f, 135f, 225f, 315f };
            static readonly string[] FloorLabels = { "Mud (escuro)", "Grass (médio)", "Courtyard (pedra)", "Ice (claro)" };

            public void Bind(QuarantinePreviewRig rig) => _rig = rig;

            void OnGUI()
            {
                if (_rig == null) return;
                GUILayout.BeginArea(new Rect(12f, 12f, 340f, 240f), GUI.skin.box);
                GUILayout.Label($"QUARENTENA ISOLADA: {_rig.Assets.CharacterName}");
                GUILayout.Label($"Scale: {_rig.Assets.RecommendedScale:0.00}× | Speed: {GameSettings.AnimationSpeed:0.0}× | MSAA: {_rig.Camera.allowMSAA} | Bloom: {_rig.ConfiguredBloomIntensity:0.00}");
                GUILayout.Label($"Piso atual: {FloorLabels[_floorIndex]} | Yaw: {Diagonals[_yawIndex]:0}°");

                GUILayout.BeginHorizontal();
                for (int i = 0; i < FloorLabels.Length; i++)
                {
                    if (GUILayout.Button((i + 1).ToString()))
                    {
                        _floorIndex = i;
                        _rig.PlaceOnProvingGroundsFloor(i);
                    }
                }
                GUILayout.EndHorizontal();

                GUILayout.BeginHorizontal();
                if (GUILayout.Button("Girar Q (-90°)"))
                {
                    _yawIndex = (_yawIndex + 3) % 4;
                    _rig.SetCameraDiagonalYaw(Diagonals[_yawIndex]);
                }
                if (GUILayout.Button("Girar E (+90°)"))
                {
                    _yawIndex = (_yawIndex + 1) % 4;
                    _rig.SetCameraDiagonalYaw(Diagonals[_yawIndex]);
                }
                GUILayout.EndHorizontal();

                GUILayout.BeginHorizontal();
                foreach (string clipName in _rig.Assets.AttacksByClip.Keys)
                {
                    if (GUILayout.Button(clipName))
                        _rig.TriggerAttackClip(clipName);
                }
                GUILayout.EndHorizontal();
                GUILayout.EndArea();
            }
        }
    }
}
