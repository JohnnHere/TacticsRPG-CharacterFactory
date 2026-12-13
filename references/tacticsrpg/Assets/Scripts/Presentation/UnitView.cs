using System.Collections;
using System.Collections.Generic;
using TacticsRPG.Core;
using UnityEngine;

namespace TacticsRPG.Presentation
{
    /// <summary>
    /// Boneco genérico (cápsula com "nariz" indicando a frente) que reflete uma <see cref="Core.Unit"/>.
    /// Unidades com perfil visual (ex.: <c>OrcWarrior</c>) substituem a cápsula por um billboard de
    /// câmera em filho próprio; a vista do sprite é o indicador de direção em jogo e o cubo branco
    /// "Front" fica com o renderer desligado (facing tático continua no Core e no debug F3).
    /// </summary>
    public sealed class UnitView : MonoBehaviour
    {
        const float StepTime = 0.22f;
        const float HopPerHeight = 0.12f;
        // Cápsula primitiva tem altura 2; com escala Y 0.5 fica 1 e o pivô no centro.
        const float BodyHalfHeight = 0.5f;

        Renderer _renderer;
        Transform _spriteHolder;
        SpriteRenderer _sprite;
        Transform _facingMark;
        Transform _shadow;
        BattleMap _map;
        static Material _shadowMaterial;
        MaterialPropertyBlock _block;
        Color _baseColor;
        Vector3 _baseScale;
        Sprite[] _directions;
        Sprite _fallbackSprite;
        Sprite[][] _idleByDirection;
        int[][] _idleDurationsByDirection;
        Sprite[][] _walkByDirection;
        float _scale = 1f;
        bool _groundPivot;
        bool _halfCycleWalkSteps;
        int _dirIndex = -1;
        float _idleTime;
        bool _moving;
        int _stepIndex;
        float _stepT;
        Sprite[][] _overrideByDirection;   // MVP 4: clipe transitório de combate (Attack/Hit/Defeat)
        int[][] _overrideDurationsByDirection;
        float _overrideTime;
        float _overrideSecondsPerFrame = 0.1f;
        bool _overrideEnds;                // true = one-shot (expira); false = Defeat (trava até sumir)

        // Durações por quadro (MVP 4): Attack 5×0,09 ≈ 0,45 s; Hit 3×0,08 = 0,24 s; Defeat 5×0,12 = 0,60 s.
        public const float AttackSecondsPerFrame = 0.09f;
        public const float HitSecondsPerFrame = 0.08f;
        public const float DefeatSecondsPerFrame = 0.12f;

        // Fallbacks padrão quando o perfil não fornece durações por quadro via manifesto
        // (`Docs/Art/CHARACTER_PIPELINE.md`): Idle 0,24 s/quadro, Walk 3 quadros/passo.
        const float IdleSecondsPerFrame = 0.24f;
        const int WalkFramesPerStep = 3;

        // Rótulos de tela na ordem dos índices do conjunto direcional (UnitVisuals).
        public static readonly string[] DirectionNames = { "back_l", "back_r", "front_r", "front_l" };

        /// <summary>Depuração (F3): última vista direcional selecionada, ex.: "[front_r d=135°]".</summary>
        public string DirectionLabel { get; private set; } = "";

        public Unit Unit { get; private set; }

        public static UnitView Create(Unit unit, Color color, BattleMap map, Sprite sprite = null, float spriteScale = 1f)
        {
            // Raiz com escala uniforme 1: filhos (sprite, indicadores) não herdam escala distorcida
            // e o Vanish continua encolhendo o conjunto inteiro. Visual da cápsula é idêntico ao anterior.
            var go = new GameObject(unit.Name);

            var body = GameObject.CreatePrimitive(PrimitiveType.Capsule);
            body.name = "Body";
            DestroyComponentSafe(body.GetComponent<Collider>());
            body.transform.SetParent(go.transform, false);
            body.transform.localScale = new Vector3(0.6f, BodyHalfHeight, 0.6f);

            var nose = GameObject.CreatePrimitive(PrimitiveType.Cube);
            nose.name = "Front";
            DestroyComponentSafe(nose.GetComponent<Collider>());
            nose.transform.SetParent(body.transform, false);
            nose.transform.localPosition = new Vector3(0f, 0.3f, 0.6f);
            nose.transform.localScale = new Vector3(0.4f, 0.4f, 0.4f);
            nose.GetComponent<Renderer>().sharedMaterial = MapView.GetMaterial(Color.white);

            var view = go.AddComponent<UnitView>();
            view.Unit = unit;
            view._map = map;
            view._facingMark = nose.transform;
            view._renderer = body.GetComponent<Renderer>();
            view._renderer.sharedMaterial = MapView.GetMaterial(Color.white);
            view._baseScale = go.transform.localScale;
            if (sprite != null) view.UseSprite(sprite, spriteScale);
            view.SetColor(color);
            view.Place(map, unit.Pos);
            view.SetFacing(unit.Facing);
            return view;
        }

        /// <summary>
        /// Troca a cápsula por um sprite (MVP 1: arte estática). O sprite é billboard da câmera tática
        /// (giros de 90° legíveis sem espelhar), escalado por um multiplicador de perfil visual com os
        /// pés continuando no chão do tile. O cubo branco "Front" é DESLIGADO nas unidades com sprite
        /// (a direção já é lida pela própria arte; MVP 3D a pedido do criador) — GameObject e facing
        /// do Core permanecem intactos. Cápsulas (unidades sem sprite) continuam com o indicador.
        /// </summary>
        public void UseSprite(Sprite sprite, float scale = 1f)
        {
            if (_spriteHolder == null)
            {
                _spriteHolder = new GameObject("Sprite").transform;
                _spriteHolder.SetParent(transform, false);
                _sprite = _spriteHolder.gameObject.AddComponent<SpriteRenderer>();
                CreateGroundShadow();
            }

            _scale = scale;
            _fallbackSprite = sprite;
            _spriteHolder.localScale = Vector3.one * scale;
            ApplySprite(sprite);

            // MVP 3D: esconde o indicador branco nas unidades com sprite (poluição visual sobre a
            // arte). Nada de gameplay: Facing vive no Core e a vista do sprite já comunica direção.
            if (_facingMark != null && _facingMark.TryGetComponent(out Renderer markRenderer))
                markRenderer.enabled = false;

            _renderer.enabled = false;
        }

        /// <summary>
        /// MVP 2: conjunto direcional (rótulos de tela: back_l, back_r, front_r, front_l). A vista é
        /// escolhida pelo ângulo relativo entre o facing de mundo (rotação da raiz, definida pelo
        /// Core) e o yaw REAL da câmera; vista ausente cai no sprite estático (sem espelhamento).
        /// Requer UseSprite chamado antes (fallback/escala já configurados).
        /// </summary>
        public void UseDirectionalSprites(Sprite[] byDirection)
        {
            if (_spriteHolder == null) return;
            _directions = byDirection;
            _dirIndex = -1; // força re-seleção no próximo LateUpdate
        }

        /// <summary>
        /// Perfis com Custom Pivot cravado na linha dos pés (ex.: <c>OrcWarrior</c>: 128×128 em
        /// <c>y = 2/128</c> e 256×256 em <c>y = 66/256</c>) ancoram <c>_spriteHolder</c> diretamente em
        /// <c>(0, -BodyHalfHeight, 0)</c>, eliminando qualquer pulo vertical quando a lâmina desce abaixo
        /// da linha dos pés nos ataques <c>256×256</c>. Perfis sem pivô de chão mantêm <c>false</c>.
        /// </summary>
        public void UseGroundPivot(bool groundPivot)
        {
            _groundPivot = groundPivot;
            if (_sprite != null && _sprite.sprite != null)
                UpdateSpritePosition(_sprite.sprite);
        }

        /// <summary>
        /// Quando ativo (ex.: <c>OrcWarrior</c> com 16 quadros nas vistas <c>front_*</c> e 8 nas <c>back_*</c>),
        /// usa <c>framesPerStep = framesForDir.Length / 2</c> por vista para sincronizar os 2 passos do ciclo
        /// com <see cref="MoveAlong"/>. Quando falso, preserva <see cref="WalkFramesPerStep"/> fixo (3).
        /// </summary>
        public void UseHalfCycleWalkSteps(bool enabled)
        {
            _halfCycleWalkSteps = enabled;
        }

        /// <summary>
        /// MVP 3A: quadros de Idle por índice de direção (entradas null → estático do MVP 2).
        /// Toca em loop enquanto a unidade está parada; o clock não reinicia ao trocar de vista.
        /// Aceita durações por quadro (<paramref name="durationsMsByDirection"/>) ou usa <see cref="IdleSecondsPerFrame"/>.
        /// </summary>
        public void UseIdleFrames(Sprite[][] idleByDirection, int[][] durationsMsByDirection = null)
        {
            if (_spriteHolder == null) return;
            _idleByDirection = idleByDirection;
            _idleDurationsByDirection = durationsMsByDirection;
        }

        /// <summary>
        /// MVP 3B: quadros de Walk por índice de direção (entradas null → estático do MVP 2
        /// durante o movimento). Requer UseSprite já chamado.
        /// </summary>
        public void UseWalkFrames(Sprite[][] walkByDirection)
        {
            if (_spriteHolder == null) return;
            _walkByDirection = walkByDirection;
        }

        /// <summary>
        /// MVP 4: clipe de combate de UM shot (Attack no atacante; Hit no alvo quando o golpe
        /// acerta). Toca uma vez com o clock da velocidade de animação e devolve para
        /// Idle/Walk/estático; aceita durações variáveis em ms por quadro/direção ou fallback uniforme.
        /// </summary>
        public void PlayOneShot(Sprite[][] byDirection, float secondsPerFrame, int[][] durationsMsByDirection = null)
        {
            if (_spriteHolder == null || byDirection == null) return;
            _overrideByDirection = byDirection;
            _overrideDurationsByDirection = durationsMsByDirection;
            _overrideSecondsPerFrame = Mathf.Max(0.01f, secondsPerFrame);
            _overrideTime = 0f;
            _overrideEnds = true;
        }

        /// <summary>
        /// MVP 4: clipe de Defeat — como PlayOneShot, mas SEM expirar: trava o visual no último
        /// quadro do clipe até a view ser destruída (Idle/Walk/estático não retomam).
        /// </summary>
        public void PlayDefeat(Sprite[][] byDirection, float secondsPerFrame, int[][] durationsMsByDirection = null)
        {
            if (_spriteHolder == null || byDirection == null) return;
            _overrideByDirection = byDirection;
            _overrideDurationsByDirection = durationsMsByDirection;
            _overrideSecondsPerFrame = Mathf.Max(0.01f, secondsPerFrame);
            _overrideTime = 0f;
            _overrideEnds = false;
        }

        /// <summary>
        /// Tempo restante (já escalado por <see cref="GameSettings.AnimationSpeed"/>) para o clipe de
        /// Defeat concluir antes do início do <see cref="Vanish"/>; zero quando não está em Defeat.
        /// </summary>
        public float RemainingDefeatSeconds
        {
            get
            {
                if (_spriteHolder == null || _overrideByDirection == null || _overrideEnds) return 0f;
                int idx = _dirIndex >= 0 && _dirIndex < 4 ? _dirIndex : UnitVisuals.FrontRight;
                Sprite[] clip = _overrideByDirection[idx];
                if (clip == null) return 0f;
                float total = ClipDurationSeconds(clip.Length, _overrideDurationsByDirection?[idx], _overrideSecondsPerFrame);
                float remaining = total - _overrideTime;
                if (remaining <= 0f) return 0f;
                return remaining / Mathf.Max(0.01f, GameSettings.AnimationSpeed);
            }
        }

        /// <summary>
        /// Quadro de Idle para o tempo decorrido (loop uniforme; puro e testável).
        /// Ex.: 4 quadros a 0,24 s → ciclo de 0,96 s.
        /// </summary>
        public static int IdleFrameIndex(float elapsedSeconds, int frameCount, float secondsPerFrame) =>
            frameCount <= 0 ? 0 : Mathf.FloorToInt(elapsedSeconds / Mathf.Max(0.001f, secondsPerFrame)) % frameCount;

        /// <summary>
        /// Duração total de um clipe em segundos a partir do array <paramref name="durationsMs"/> ou
        /// do fallback uniforme <paramref name="fallbackSecondsPerFrame"/>. Pura e testável.
        /// </summary>
        public static float ClipDurationSeconds(int frameCount, IReadOnlyList<int> durationsMs, float fallbackSecondsPerFrame)
        {
            if (frameCount <= 0) return 0f;
            if (durationsMs == null || durationsMs.Count == 0)
                return frameCount * Mathf.Max(0.001f, fallbackSecondsPerFrame);

            float fallbackMs = Mathf.Max(1f, fallbackSecondsPerFrame * 1000f);
            float totalMs = 0f;
            for (int i = 0; i < frameCount; i++)
                totalMs += i < durationsMs.Count ? Mathf.Max(1, durationsMs[i]) : fallbackMs;
            return totalMs * 0.001f;
        }

        /// <summary>
        /// Índice de quadro para clipes com durações variáveis em ms (<c>factory-manifest.json</c>) ou
        /// fallback uniforme em segundos. Quando <paramref name="loop"/> é <c>false</c> (ex.: Attack, Hit,
        /// Defeat), trava no último quadro (<c>frameCount - 1</c>) ao atingir o tempo total.
        /// </summary>
        public static int TimedFrameIndex(float elapsedSeconds, int frameCount, IReadOnlyList<int> durationsMs,
            float fallbackSecondsPerFrame, bool loop)
        {
            if (frameCount <= 0) return 0;
            if (durationsMs == null || durationsMs.Count == 0)
            {
                if (loop) return IdleFrameIndex(elapsedSeconds, frameCount, fallbackSecondsPerFrame);
                int raw = Mathf.FloorToInt(Mathf.Max(0f, elapsedSeconds) / Mathf.Max(0.001f, fallbackSecondsPerFrame));
                return Mathf.Clamp(raw, 0, frameCount - 1);
            }

            float fallbackMs = Mathf.Max(1f, fallbackSecondsPerFrame * 1000f);
            float totalMs = 0f;
            for (int i = 0; i < frameCount; i++)
                totalMs += i < durationsMs.Count ? Mathf.Max(1, durationsMs[i]) : fallbackMs;
            if (totalMs <= 0f) return 0;

            float elapsedMs = Mathf.Max(0f, elapsedSeconds) * 1000f;
            if (!loop && elapsedMs >= totalMs) return frameCount - 1;

            float cursorMs = loop ? elapsedMs % totalMs : elapsedMs;
            float accMs = 0f;
            for (int i = 0; i < frameCount - 1; i++)
            {
                accMs += i < durationsMs.Count ? Mathf.Max(1, durationsMs[i]) : fallbackMs;
                if (cursorMs < accMs) return i;
            }

            return frameCount - 1;
        }

        /// <summary>
        /// Quantidade de quadros por passo do Walk: <c>frameCount / 2</c> em perfis de meio-ciclo por passo
        /// (<c>OrcWarrior</c>: 8 nas vistas frontais de 16q, 4 nas vistas traseiras de 8q), ou
        /// <see cref="WalkFramesPerStep"/> fixo (3) nos perfis legados sem meio-ciclo.
        /// </summary>
        public static int WalkFramesPerStepFor(int frameCount, bool halfCyclePerStep) =>
            halfCyclePerStep ? Mathf.Max(1, frameCount / 2) : WalkFramesPerStep;

        /// <summary>
        /// MVP 3B: quadro de Walk a partir do passo CUMULATIVO do caminho e do `t` normalizado
        /// (0→1) do passo atual — o mesmo `t` da interpolação de MoveAlong, então a velocidade
        /// de animação (1×/2×/4×/50×) já está embutida e NÃO é multiplicada de novo. Ciclo de
        /// `framesPerStep` passos: pares de passos usam a primeira metade dos quadros, ímpares a
        /// segunda (6 quadros = 3/passo); `t ≥ 1` clampA no último quadro do trecho. Puro e
        /// testável; garante índice dentro de [0, frameCount).
        /// </summary>
        public static int WalkFrameIndex(int stepIndex, float stepT, int framesPerStep, int frameCount)
        {
            if (frameCount <= 0 || framesPerStep <= 0) return 0;
            int inStep = stepT <= 0f ? 0 : Mathf.Min(framesPerStep - 1, Mathf.FloorToInt(stepT * framesPerStep));
            return Mathf.Abs(stepIndex * framesPerStep + inStep) % frameCount;
        }

        // Aplica o sprite (e reposiciona os pés — cada vista tem bounds próprios ou pivô no chão) só quando muda.
        void ApplySprite(Sprite sprite)
        {
            if (sprite == null || _sprite.sprite == sprite) return;
            _sprite.sprite = sprite;
            UpdateSpritePosition(sprite);
        }

        void UpdateSpritePosition(Sprite sprite)
        {
            float yOffset = _groundPivot ? 0f : -sprite.bounds.min.y * _scale;
            _spriteHolder.localPosition = new Vector3(0f, -BodyHalfHeight + yOffset, 0f);
        }

        /// <summary>
        /// MVP 2: índice da vista direcional (rótulos de TELA) a partir dos yaws em graus da
        /// unidade (raiz, definida pelo Core Facing) e da câmera. Quatro setores simétricos de 90°
        /// centrados nas diagonais de repouso (45°+90k): (0°,90°] → 1 (back_r), (90°,180°] → 2 (front_r),
        /// (180°,270°] → 3 (front_l) e (270°,360°]/0° → 0 (back_l). Diferente de RoundToInt (que aplicava
        /// arredondamento bancário assimétrico nos empates cardinais), CeilToInt mantém simetria rotacional
        /// exata de 90° por vista tanto em repouso quanto em câmera girando/livre. Tabela congelada em
        /// DirectionMappingTests e em `Docs/Art/CHARACTER_PIPELINE.md` §5.
        /// </summary>
        public static int DirectionIndex(float unitYaw, float cameraYaw) =>
            Mathf.CeilToInt(Mathf.Repeat(unitYaw - cameraYaw, 360f) / 90f) & 3;

        // Sombra de contato simples (disco transparente): ancora a leitura do sprite no tile.
        // Fica no chão mesmo durante o hop (segue o tile mais próximo) e encolhe junto no Vanish.
        void CreateGroundShadow()
        {
            var disc = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            disc.name = "Shadow";
            DestroyComponentSafe(disc.GetComponent<Collider>());

            _shadowMaterial ??= CreateShadowMaterial();
            Renderer r = disc.GetComponent<Renderer>();
            r.sharedMaterial = _shadowMaterial;
            r.shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off;
            r.receiveShadows = false;

            _shadow = disc.transform;
            _shadow.SetParent(transform, false);
            _shadow.localScale = new Vector3(0.7f, 0.01f, 0.7f);
        }

        // MVP 4 (correção do disco magenta do playtest 1.14): a sombra usa O MESMO shader do
        // sprite do piloto — que já renderiza corretamente neste projeto/URP. A versão anterior
        // buscava "Sprites/Default" por nome via Shader.Find, que resolveu para o error-shader
        // (disco magenta). Não depender de busca por nome.
        Material CreateShadowMaterial()
        {
            Shader shader = _sprite != null && _sprite.sharedMaterial != null
                ? _sprite.sharedMaterial.shader
                : null;
            if (shader == null) shader = Shader.Find("Sprites/Default");
            return new Material(shader) { color = new Color(0f, 0f, 0f, 0.35f) };
        }

        // Billboard cilíndrico: acompanha os giros de 90° da câmera sem deitar o sprite e sem
        // tocar no facing tático (que vive no Core e aparece no debug F3). A sombra é presa ao
        // topo do tile mais próximo a cada quadro (acompanha desníveis, hop e empurrões).
        void LateUpdate()
        {
            if (_spriteHolder == null) return;
            Camera cam = Camera.main;
            if (cam == null) return;

            Vector3 forward = cam.transform.forward;
            forward.y = 0f;
            if (forward.sqrMagnitude > 0.0001f) _spriteHolder.rotation = Quaternion.LookRotation(forward);

            if (_directions != null)
            {
                // d = ângulo relativo facing (raiz) × câmera; setores de 90° centrados nas
                // diagonais (45°+90k). Derivado do yaw real — sobrevive a câmera livre no futuro.
                int idx = DirectionIndex(transform.eulerAngles.y, cam.transform.eulerAngles.y);
                if (idx != _dirIndex)
                {
                    float d = Mathf.Repeat(transform.eulerAngles.y - cam.transform.eulerAngles.y, 360f);
                    _dirIndex = idx;
                    DirectionLabel = $"[{DirectionNames[idx]} d={d:0}°]"; // aloca só na troca
                }

                // MVP 3A/3B: ÚNICA autoridade de seleção de sprite. Em movimento, o Walk avança
                // pelo t do passo mantido em MoveAlong; parado, o Idle avança pelo relógio.
                // Sem clipe na vista → estático do MVP 2 → estático MVP 1 → cápsula (ApplySprite
                // ignora repetição — nada de carga ou alocação por quadro).
                // MVP 4: estado transitório de combate tem precedência (Defeat > Hit > Attack);
                // o quadro segue o DirectionIndex e o clock da velocidade de animação. One-shot
                // expira sozinho e devolve para Walk/Idle/estático; vista sem quadro do clipe →
                // estático do MVP 2 (fallback imediato, sem travar). Defeat não expira.
                if (_overrideByDirection != null)
                {
                    Sprite[] clip = _overrideByDirection[idx];
                    if (clip == null)
                    {
                        _overrideByDirection = null;
                        _overrideDurationsByDirection = null;
                    }
                    else
                    {
                        int[] durationsMs = _overrideDurationsByDirection?[idx];
                        float totalSeconds = ClipDurationSeconds(clip.Length, durationsMs, _overrideSecondsPerFrame);
                        _overrideTime += Time.deltaTime * GameSettings.AnimationSpeed;
                        if (_overrideEnds && _overrideTime >= totalSeconds)
                        {
                            _overrideByDirection = null; // terminou → Idle/Walk/estático retomam neste quadro
                            _overrideDurationsByDirection = null;
                        }
                        else
                        {
                            ApplySprite(clip[TimedFrameIndex(_overrideTime, clip.Length, durationsMs, _overrideSecondsPerFrame, loop: false)]);
                        }
                    }
                }

                if (_overrideByDirection == null)
                {
                    if (_moving)
                    {
                        Sprite[] walk = _walkByDirection?[idx];
                        if (walk != null)
                        {
                            int framesPerStep = WalkFramesPerStepFor(walk.Length, _halfCycleWalkSteps);
                            ApplySprite(walk[WalkFrameIndex(_stepIndex, _stepT, framesPerStep, walk.Length)]);
                        }
                        else
                        {
                            ApplySprite(_directions[idx] ?? _fallbackSprite);
                        }
                    }
                    else
                    {
                        Sprite[] idle = _idleByDirection?[idx];
                        if (idle != null)
                        {
                            _idleTime += Time.deltaTime * GameSettings.AnimationSpeed;
                            int[] idleDurationsMs = _idleDurationsByDirection?[idx];
                            ApplySprite(idle[TimedFrameIndex(_idleTime, idle.Length, idleDurationsMs, IdleSecondsPerFrame, loop: true)]);
                        }
                        else
                        {
                            ApplySprite(_directions[idx] ?? _fallbackSprite);
                        }
                    }
                }
            }

            if (_shadow != null && _map != null)
            {
                var tile = new GridPos(Mathf.RoundToInt(transform.position.x), Mathf.RoundToInt(transform.position.z));
                float ground = MapView.TileTop(_map, tile).y + 0.02f;
                float s = Mathf.Max(0.05f, transform.localScale.y);
                _shadow.localPosition = new Vector3(0f, (ground - transform.position.y) / s, 0f);
            }
        }

        /// <summary>Muda a cor base (usada também ao trocar a paleta de daltonismo).</summary>
        public void SetColor(Color color)
        {
            _baseColor = color;
            Tint(VisualBase);
        }

        // Sprite usa branco como cor de repouso (não repinta a arte); cápsula usa a cor do time.
        Color VisualBase => _sprite != null ? Color.white : _baseColor;

        // Cor por MaterialPropertyBlock: não cria material novo e aceita URP (_BaseColor) e Standard (_Color).
        void Tint(Color color)
        {
            _block ??= new MaterialPropertyBlock();
            _renderer.GetPropertyBlock(_block);
            _block.SetColor("_BaseColor", color);
            _block.SetColor("_Color", color);
            _renderer.SetPropertyBlock(_block);
            if (_sprite != null) _sprite.color = color;
        }

        public void Place(BattleMap map, GridPos pos) => transform.position = StandPoint(map, pos);

        public void SetFacing(GridPos facing)
        {
            if (facing.X == 0 && facing.Y == 0) return;
            transform.rotation = Quaternion.LookRotation(new Vector3(facing.X, 0f, facing.Y));
        }

        /// <summary>Clareia a unidade e volta à cor base (feedback de dano).</summary>
        public IEnumerator Flash(Color flashColor, float seconds)
        {
            float duration = Mathf.Max(0.01f, seconds);
            for (float t = 0f; t < 1f; t += Time.deltaTime / duration)
            {
                Tint(Color.Lerp(flashColor, VisualBase, t));
                yield return null;
            }

            Tint(VisualBase);
        }

        /// <summary>Encolhe até sumir (derrota).</summary>
        public IEnumerator Vanish(float seconds)
        {
            float duration = Mathf.Max(0.01f, seconds);
            for (float t = 0f; t < 1f; t += Time.deltaTime / duration)
            {
                transform.localScale = _baseScale * (1f - t);
                yield return null;
            }

            transform.localScale = Vector3.zero;
        }

        public IEnumerator MoveAlong(BattleMap map, IReadOnlyList<GridPos> path)
        {
            float stepTime = GameSettings.Duration(StepTime);
            _moving = true;   // MVP 3B: Walk avança enquanto este trecho é interpolado
            _stepIndex = 0;   // fase do ciclo reinicia por ação (contínua DENTRO do caminho)
            try
            {
                foreach (GridPos next in path)
                {
                    Vector3 from = transform.position;
                    Vector3 to = StandPoint(map, next);
                    float hop = Mathf.Abs(to.y - from.y) * HopPerHeight / MapView.HeightUnit + 0.05f;

                    Vector3 flat = new Vector3(to.x - from.x, 0f, to.z - from.z);
                    if (flat != Vector3.zero) transform.rotation = Quaternion.LookRotation(flat);
                    AudioService.Play(SoundId.Step);

                    for (float t = 0f; t < 1f; t += Time.deltaTime / stepTime)
                    {
                        _stepT = t; // LateUpdate consome o mesmo t → sincronia sem relógio extra
                        Vector3 p = Vector3.Lerp(from, to, t);
                        p.y += Mathf.Sin(t * Mathf.PI) * hop;
                        transform.position = p;
                        yield return null;
                    }

                    _stepT = 0f;
                    _stepIndex++; // fase contínua: próximo passo usa a outra metade do ciclo
                    transform.position = to;
                }
            }
            finally
            {
                _moving = false; // volta ao Idle; roda também se a corotina for interrompida
                _stepT = 0f;
            }
        }

        static Vector3 StandPoint(BattleMap map, GridPos pos) =>
            MapView.TileTop(map, pos) + Vector3.up * BodyHalfHeight;

        static void DestroyComponentSafe(Object component)
        {
            if (component == null) return;
            if (Application.isPlaying) Destroy(component);
            else DestroyImmediate(component);
        }
    }
}
