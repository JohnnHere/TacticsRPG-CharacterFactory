# Character Production Pipeline v1.3 — Produção reutilizável de personagens

> **Atualização v1.3 (2026-12-10 — Arquitetura canônica Caminho B para criação/ampliação de raças e Jobs, agnóstica de ferramenta):** Toda criação ou expansão de classes (`63` Jobs) e raças (`28` raças) animadas segue obrigatoriamente o **Caminho B (Manequim/Esqueleto 3D Invisível Headless nos bastidores → Verniz e Masterização Pixel Art 2D `128×128` / `256×256` em `.aseprite`)**, **independentemente da ferramenta de geração/acabamento utilizada** (`Pixel Here`, `PixelLab`, Aseprite puro ou qualquer ferramenta futura). Fica banida a animação tática `128×128` por recorte de PNG estático ("boneco de papelão" / `2D cutout`) e o upscale de bases pequenas (`~48–64 px → 128×128`), e passa a ser obrigatório aprovar um **Gate Cirúrgico de 2 Quadros (`1 Idle` + `1 giro/colapso 3D`) lado a lado com `OrcWarrior`** antes de produzir lotes completos (ver §3.1 e §13).
>
> **Atualização v1.2 (2026-12-02 — Reconciliação anti-AI-slop, V11 congelada e entrada obrigatória por quarentena):** O **Orc Guerreiro** (`Assets/Resources/Characters/OrcWarrior/`, pacote congelado **`orc-v1.guardrails-v11`**, `291` PNGs em `32` clipes do `factory-manifest.json`, SHA-256 `0fb5f8ff4b7925f0dcd2e86efd93dde39acefa60f736639d73b8e663d352e77f`) é a **única âncora de personagem aprovada pelo criador como referência de estilo visual** (com Gate 3 em PlayMode da V11 registrado separadamente como `PENDING_CREATOR`). Todo pacote novo segue o perfil ativo `factory-manifest-v1`, entra obrigatoriamente por **`Assets/Art/Quarantine/<Id>/`** (com import real via `CharacterFactoryTexturePostprocessor` e preview isolado em `Proving Grounds`), exige hashes válidos + Gate Binário 6/6 + Gate 3 registrados em `Assets/Art/Quarantine/promoted-packages.json` antes de ir para `Assets/Resources/Characters/<Id>/`, e usa ID visual explícito em `UnitVisuals` (preservando a seleção legada do `OrcWarrior`). Dossiê completo em [Characters/ORC_WARRIOR_MVP.md](Characters/ORC_WARRIOR_MVP.md) e guardrails fechados em [VISUAL_GUARDRAILS.md](VISUAL_GUARDRAILS.md).

> **Documento central e autoritativo** para produzir e integrar novos personagens no
> TacticsRPG. Um agente (ou pessoa) deve conseguir produzir e integrar outro personagem
> seguindo este documento + `VISUAL_GUARDRAILS.md` + `Characters/CHARACTER_TEMPLATE.md`. Toda produção oficial de
> sprites ocorre no repositório irmão `TacticsRPG-CharacterFactory` (Aseprite `.aseprite` editável como
> fonte de produção tanto em `PixelLab + Aseprite` quanto em `Aseprite` autônomo).
>
> **Modelo de propriedade da documentação:** `ART_DIRECTION.md` = linguagem visual geral ·
> `VISUAL_GUARDRAILS.md` = regras técnicas fechadas anti-AI-slop · este arquivo = processo de produção reutilizável ·
> `CHARACTER_TEMPLATE.md` = especificação de novo personagem · `Characters/ORC_WARRIOR_MVP.md` = dossiê da âncora
> integrada (`OrcWarrior` / `orc-v1.guardrails-v11`) · `ROADMAP.md` = marcos · `GAMEPLAY.md` = comportamento
> verificado (nunca planejamentos). Links entre documentos em vez de duplicação.

**Versão:** 1.3 (2026-12-10) — adoção arquitetural permanente do Caminho B (chassi/manequim 3D headless invisível → verniz Pixel Art 2D agnóstico de ferramenta + Gate Cirúrgico de 2 Quadros), mantendo congelamento V11, proporção `5,0–5,5` cabeças por perfil corporal, contagem de clipes orientada ao manifesto, quarentena obrigatória e ID visual explícito. Extensões futuras: incrementar a versão e registrar na seção 17.

---

## 1. Propósito e escopo

- **Escopo:** processo completo de produção de um personagem 2D (direções, animações,
  import, integração na Presentation, testes, aprovação) para **humanoides de 1 tile** no
  padrão da Character Factory (`OrcWarrior`).
- **Fora do escopo (pontos de extensão futuros, não implementados):** criaturas não
  humanoides, proporções incomuns, voadores, criaturas de múltiplos tiles, invocações,
  transformações, overlay dinâmico de arma em tempo real, casts de magia distintos,
  ataques à distância com projéteis sincronizados, dual wield (ver §12).
- Este documento **não** cria features: descreve o que está implementado e o que exige
  trabalho novo.

## 2. Baseline implementada (`OrcWarrior` / `orc-v1`, verificada em 2026-11-19)

| Estado visual | Asset em `Characters/OrcWarrior/` | Direções | Quadros | Trigger / Comportamento |
|---|---|---|---|---|
| Estático por direção | `Idle/orc_idle_<vista>_00.png` | 4 | 1 cada | Quando não há clipe para a vista |
| `Idle` | `Idle/orc_idle_<vista>_00..04.png` | 4 | 5/vista | Parado; loop (`durationsMs`, `2200 ms`) |
| `Walk` (frente / costas) | `Walk/orc_walk_<vista>_<NN>.png` | 4 | 16 frente / 8 costas | Durante `MoveAlong` real (`UsesHalfCycleWalkSteps`: metade por passo) |
| `AttackUnarmed` | `AttackUnarmed/orc_unarmed_<vista>_00..04.png` | 4 | 5/vista | `128×128`, one-shot (`450 ms`) |
| `AttackSwordA` / `AttackSwordB` | `AttackSword{A,B}/orc_sword_{a,b}_<vista>_00..13.png` | 4 | 14/vista | `256×256`, one-shot (`730 ms`) |
| `AttackAxe` | `AttackAxe/orc_axe_<vista>_00..11.png` | 4 | 12/vista | `256×256`, one-shot (`1005 ms`) |
| `Hit` | `Hit/orc_hit_<vista>_00..04.png` | 4 | 5/vista | Golpe que ACERTA a unidade (`450 ms`, one-shot) |
| `Defeat` | `Defeat/orc_defeat_<vista>_00..04.png` | 4 | 5/vista | Morte (`700 ms`, trava no quadro `04` caído até sumir) |
| `Weapons` | `Weapons/{recruit-sword,faceted-sword-b,militia-axe}.png` | — | 3 ícones | `96×96`, ícones de HUD/inspeção Dev |

Total do `OrcWarrior` (`orc-v1.guardrails-v11`): **32 clipes declarados em `factory-manifest.json`** (`4` vistas × `8` estados/variantes) + `3` ícones de arma = **291 PNGs** + `factory-manifest.json` (`292` arquivos). Para qualquer personagem novo, a contagem de clipes é sempre enumerada diretamente pelas chaves de `clips` em `factory-manifest.json` (sem presumir contagem fixa de 28 ou 32). Escala visual recomendada ×1,15 (`recommendedScale` no manifesto). Cubo branco de facing **desligado** em unidades com sprite. Unidades sem perfil visual oficial mantêm o placeholder procedural limpo (cápsula).

## 3. Distinção fundamental: concept art ≠ sprite de produção

- **Concept/reference art** define estilo, proporção, silhueta e paleta.
- **Sprite de produção (game-ready)** é pixel art em resolução nativa, com transparência,
  clusters de pixel limpos, canvas e pivot definidos.
- **Ampliar ou reduzir uma concept art NÃO produz sprite válido** — reescala borra,
  quebra clusters e destrói a leitura de pixel. Toda produção oficial é masterizada em
  `.aseprite` na resolução nativa dentro da `TacticsRPG-CharacterFactory`.

### 3.1 Arquitetura canônica de criação e ampliação de raças e classes (Caminho B — agnóstico de ferramenta)

Para escalar com qualidade equivalente ao `OrcWarrior` através das **28 raças** e **63 classes** (e além de variações de roupa do mesmo corpo), toda criação ou expansão de personagens animados adota permanentemente o **Caminho B**, **independentemente de a etapa 2D usar `Pixel Here`, `PixelLab`, Aseprite puro ou qualquer outra ferramenta de geração de assets**:

1. **Bastidor 3D Invisível (Chassi/Manequim Headless — o jogo continua 100% 2D/HD-2D em sprites):**
   - Um rig/manequim 3D articulado rodando via script headless (ex.: Blender CLI em background, sem modelagem manual por quadro) resolve tudo aquilo em que difusão 2D pura ou recorte 2D falham: **proporção corporal exata da raça** (`5,0–5,5` cabeças ou perfil `RACES.md`), **4 câmeras diagonais reais** (`front_r`, `front_l`, `back_r`, `back_l` em pitch `35°–40°`, zero `flipX`), **iluminação fixa topo-esquerda `~45°` em degraus chapados (cel/toon stepped, sem degradê liso)**, **ancoragem exata dos pés em `groundY`** e **rotação tridimensional real do corpo** (caminhada, soco cruzado, arco/lança, recuo `Hit` e queda `Defeat` deitando de bruços com volume 3D real no chão), além de passes/máscaras separados para `weaponBack → body → weaponFront → handFront`.
   - Trocar de classe dentro da mesma raça (ex.: `Orc Warrior` → `Orc Brawler`, `Orc Shaman`, `Orc Berserker`) ou adaptar uma ação para outra anatomia racial (`Elfo`, `Anão`, `Minotauro`) reaproveita animações esqueléticas e câmeras mudando apenas o arquétipo corporal e os acessórios modulares do manequim.
2. **Verniz Pixel Art 2D Nativo (`128×128` corpo / `256×256` ataque armado) + Mestre `.aseprite`:**
   - Os passes do manequim 3D nunca entram crus no jogo (proibido aspecto "pré-renderizado anos 90"): eles passam pela camada de estilização/acabamento Pixel Art da ferramenta escolhida (`Pixel Here`, `PixelLab`, LoRA `img2img` treinado **exclusivamente** em traço fino `128×128` sem bases pequenas `~50 px`, pós-processamento OKLab e/ou Aseprite Lua), garantindo contorno `#0C0F12` contínuo de `1 px`, separação interna escura de materiais, clusters intencionais `≥ 2×2 px`, alfa binário `0/255`, paleta travada (`24–48` cores) e empacotamento final em `.aseprite` multicamada editável.
3. **Caminhos explicitamente banidos (becos sem saída comprovados):**
   - **Proibido animar por recorte 2D ("boneco de papelão" / `2D cutout` de PNG parado):** fatiar cabeças/braços/pernas 2D não gira o tronco em 3D e faz o `Defeat` parecer afundar em pé na areia movediça.
   - **Proibido treinar ou gerar a partir de bases pequenas (`~48–64 px`, ex.: Wesnoth/LPC) esticadas para `128×128`:** esticar `2×–2,5×` gera blocos grossos tipo LEGO incompatíveis com a finura de `1 px` do `OrcWarrior`.
4. **Gate Cirúrgico Anti-Frustração de 2 Quadros (obrigatório antes de qualquer lote):**
   - Antes de gerar `20` a `32` clipes (~`128`–`291` quadros) de qualquer nova classe, raça ou ajuste de pipeline, produzir e inspecionar **apenas 2 quadros de prova (`1 Idle parado` + `1 quadro de rotação 3D extrema`, como soco cruzado ou `Defeat` caído no chão) lado a lado a `1×`/`2×` com o `OrcWarrior`**. Se os 2 quadros não atingirem paridade visual no olho do criador, corrige-se o chassi/verniz em minutos antes de escalar.

## 4. Padrões visuais

- **Proporção fechada (`VISUAL_GUARDRAILS.md`):** **5,0–5,5 cabeças** para humanoides adultos padrão (cabeça `19–23 px`; `≤ 3,5` chibi e `≥ 6,5` realista proibidos) e **4,0–4,5 cabeças** apenas para `Pequeno`. Alturas úteis em `128×128` (`groundY = 126`) por perfil corporal: `Pequeno` `84–96 px` · `Anão` `96–104 px` · `Humanoide médio` `106–114 px` · `Robusto` `116–122 px` · `Grande` `122–125 px`.
- Canvas corporal padrão **128×128 px** (`Idle`, `Walk`, `Hit`, `Defeat`, `AttackUnarmed`)
  e canvas expandido **256×256 px** com corpo centrado (offset `[64, 64]`) para ataques
  armados em `attack-only-v1`, RGBA8 com alfa estritamente binário (`0/255`, sem halo) e contorno externo `#0C0F12` (`≥ 95%`).
- **Linha do chão cravada por Custom Pivot (`groundY`):** `y=126` em `128×128` (`pivot=(0.5, 0.015625)`) e `y=190` em `256×256` (`pivot=(0.5, 0.2578125)`), com `SpriteMeshType.FullRect`, garantindo **0 px de deslocamento nos pés** ao trocar entre clipes `128×128` e `256×256`.
- **Identidade consistente a 1×** entre todas as vistas e clipes (silhueta preta, valores, cor, mão dominante e assimetrias declaradas na ficha). Única âncora de personagem aprovada: `OrcWarrior` (`orc-v1.guardrails-v11`, `ART_DIRECTION.md` §2).
- **Proibido espelhar** (`flipX` ou máscara espelhada com nova luz): assimetrias de corpo, mão dominante e roupa são parte da identidade; luz fixa em espaço de tela vindo do **topo-esquerda ~45°** nas 4 vistas.
- Silhueta legível em zoom-out (a câmera chega a 19 unidades).
- Personagens novos são **weapon-independent** no corpo: `Idle`, `Walk`, `Hit`, `Defeat` e `AttackUnarmed` ficam sem armas empunhadas, carregadas ou embainhadas (ver §11).

## 5. Sistema de direções (4 vistas de tela)

- Vistas: `front_l`, `front_r`, `back_l`, `back_r` — rótulos **de tela** (o que o jogador vê:
  `front_*` mostra o rosto; `back_*` mostra as costas; `_l/_r` = lado da tela).
- **Mapeamento implementado e testado** (`UnitView.DirectionIndex`, tabela congelada em
  `DirectionMappingTests`): `d = Repeat(yawUnidade − yawCâmera, 360)`; índice =
  `CeilToInt(d / 90f) & 3` → `[back_l, back_r, front_r, front_l]`. O yaw da unidade vem do
  **Facing do Core** (4 ortogonais — nunca alterado); o yaw da câmera é o real (sobrevive a
  câmera livre com simetria exata de 90° por setor).
- Com a câmera quantizada (45°+90k), **as 4 diagonais cobrem 100% dos estados visíveis**.
  Cardinais puras (`front`, `back`, `profile_*`) não são produzidas agora.
- **Anatomia consistente:** o personagem é desenhado em cada vista (nunca espelhado); a mão
  dominante não muda entre vistas.

## 6. Requisitos de animação

- **Leitura orientada a `factory-manifest.json`:** `UnitVisuals` carrega `recommendedScale` e
  o mapa `<vista>/<estado>.durationsMs` diretamente do manifesto JSON, suportando durações
  variáveis por quadro (com fallbacks canônicos em código) e até `MaxFramesPerClip = 32`
  quadros por clipe/vista.
- **`Walk` contínuo:** avança pelo mesmo `t` da interpolação do `MoveAlong` (`StepTime = 0,22 s/tile`),
  em fase contínua pelo passo cumulativo (`UsesHalfCycleWalkSteps`: `frames.Length / 2` por passo).
- **Transições:** Idle ↔ Walk no início/fim do movimento (`finally`); `PlayOneShot` para
  `Attack` e `Hit` (só em golpe que acerta); `PlayDefeat` na morte, travando no último quadro
  (`_overrideEnds = false`, `DefeatFrameIndex`) até a view ser destruída.
- Giro de câmera durante qualquer animação: só troca a vista (o clock não reinicia).

## 7. Padrão de import no Unity (quarentena e produção)

O postprocessor genérico **`Assets/Scripts/Editor/CharacterFactoryTexturePostprocessor.cs`** aplica automaticamente — tanto em **`Assets/Art/Quarantine/<Id>/`** quanto em **`Assets/Resources/Characters/<Id>/`** (sempre que houver `factory-manifest.json`) — os parâmetros idênticos de produção (`OrcWarriorTexturePostprocessor.cs` é fachada compatível):

1. `textureType: 8` (`Sprite` / `Single`).
2. `spritePixelsToUnits: 100` · `filterMode: 0` (`Point`) · `mipmapEnabled: false` · `alphaIsTransparency: true`.
3. `textureCompression: Uncompressed` na plataforma Default (`DefaultTexturePlatform`).
4. `SpriteMeshType.FullRect` e Custom Pivot normalizado por dimensão (`128×128` → `(0.5, 0.015625)`, `256×256` → `(0.5, 0.2578125)`, `96×96` → `(0.5, 0.5)`).
5. GUID único (nunca clonar GUID entre assets); mover/renomear sempre **com o `.meta`**.

## 8. Estrutura de pastas e naming (`Character Factory`)

```
Assets/Resources/Characters/<CharacterId>/
  factory-manifest.json
  Idle/<prefix>_idle_<vista>_<NN>.png
  Walk/<prefix>_walk_<vista>_<NN>.png
  AttackUnarmed/<prefix>_unarmed_<vista>_<NN>.png
  AttackSwordA/<prefix>_sword_a_<vista>_<NN>.png
  AttackSwordB/<prefix>_sword_b_<vista>_<NN>.png
  AttackAxe/<prefix>_axe_<vista>_<NN>.png
  Hit/<prefix>_hit_<vista>_<NN>.png
  Defeat/<prefix>_defeat_<vista>_<NN>.png
  Weapons/<weapon-id>.png
```

- `<vista>` ∈ {`front_l`, `front_r`, `back_l`, `back_r`} · `<NN>` = `00, 01, …` sem pular
  índice · tudo minúsculo.
- **Nunca** colocar assets de personagem carregados por `UnitVisuals` fora de `Resources/`
  (a carga é por `Resources.Load`).

## 9. Integração com a Presentation

Arquitetura atual (toda na Presentation; **Core não conhece visuais**):

| Peça | Papel | Detalhe |
|---|---|---|
| `UnitView` | Billboard, alinhamento por `groundPivot` ou `bounds`, escala, sombra, `Walk` sincronizado ao `t` do passo, `Idle`, one-shots de combate, `Defeat` travado no último quadro | Agnóstica de personagem |
| `UnitVisuals` | Registro unitário (`IsOrcWarrior`, futuro mapa por `CharacterId`/`RaceId`), leitura de `factory-manifest.json` (`ParseManifestClipDurations`), seleção de variante de ataque por arma (`ResolveOrcWeaponVariant`), sondagem `00..31` com cache | Ponto de entrada para novos perfis |
| `UnitView.DirectionIndex` + `DirectionNames` | Mapeamento direcional simétrico `CeilToInt` | Testado (`DirectionMappingTests`) |

**Consequência importante: copiar a pasta de PNGs de um novo personagem NÃO o torna
jogável.** A integração mínima de um novo personagem exige registrar o perfil e seu
seletor em `UnitVisuals` (e, se usar dimensões/pivôs novos, um postprocessor dedicado).

Fallback em cascata: clipe da vista → direcional (`Idle` quadro `00`) → cápsula procedural.
Sem `flipX` em hipótese alguma. Indicador branco de facing fica **desligado** em unidades com
sprite.

## 10. Passagem obrigatória: Factory → Quarentena → Jogo (passo a passo)

**É proibido copiar um novo pacote diretamente para `Assets/Resources/Characters/` (sob qualquer nome).** O fluxo obrigatório é:

1. **Staging na Factory:** exportar via `node src/cli.mjs export --id <id>` (gera `factory-manifest.json`, `hashes.json`, `unity-handoff-contract.json` e roda `guardrails-check --mode strict` com `0 FAIL` no pacote entregue).
2. **Entrada em Quarentena:** copiar o pacote (sem `.meta` clonado) para **`Assets/Art/Quarantine/<RuntimeVisualId>/`** (fora de `Assets/Resources/`). `CharacterFactoryTexturePostprocessor` aplica o mesmo import `FullRect` + Custom Pivot da produção.
3. **Inspeção isolada em jogo (`QuarantinePreviewHarness`):** abrir `Tactics/Inspecionar Quarentena (PlayMode Isolado)` sobre os 4 pisos reais de `Proving Grounds` com a câmera (`Q`/`E`), pós-processamento (`Bloom 1.25`, MSAA off), escala `1×`, velocidade `1×`, corpo sem arma e transição `128×128 ↔ 256×256`.
4. **Decisão humana + registro externo:** verificar `hashes.json` íntegro (`packageTreeSha256`), registrar decisão humana **6/6** vinculada ao build e **Gate 3 (`CREATOR_APPROVED`)** em `Assets/Art/Quarantine/promoted-packages.json`.
5. **Promoção para `Assets/Resources/Characters/<RuntimeVisualId>/`:** somente após o passo 4, mover o pacote validado para `Resources/`, registrar o perfil por **ID visual explícito** em `UnitVisuals` (preservando a seleção legada do `OrcWarrior`), compilar (`0` erros/warnings) e rodar `EditMode` (`VisualGuardrailsAuditTests`, `OrcWarriorIntegrationTests`, etc.) + `PlayMode` (§14).

## 11. Política weapon-independent e `attack-only-v1` (DECISÃO VISUAL)

Personagens novos são produzidos sem arma empunhada, carregada ou embainhada em conceitos e
sprites corporais (`Idle`, `Walk`, `Hit`, `Defeat` e `AttackUnarmed`). A roupa, postura e
silhueta devem identificar raça e Job sem depender da arma.

Cada arma é um asset independente. Sob a política transitória **`attack-only-v1`** (usada
pelo `OrcWarrior`), a arma aparece apenas nos clipes de ataque dedicados (`AttackSwordA`,
`AttackSwordB`, `AttackAxe`), selecionados por `Unit.Weapon` ou override Dev (`[F6]`).
Overlay dinâmico de arma acoplado em tempo real (mão/socket/oclusão arbitrária) continua
pendente de implementação futura na Presentation.

## 12. Reuso e pontos de extensão

**Reutilizável hoje (humanoide 1 tile, padrão Character Factory):** jogáveis do time 0,
inimigos humanoides e NPCs — desde que integrados em `UnitVisuals` e com o pacote exportado
em `Resources/Characters/<Id>/`.

**Exige validação/trabalho novo:** criaturas não humanoides · voadores (sem linha de chão) ·
múltiplos tiles · invocações/transformações visuais · overlays dinâmicos de armas por socket ·
cast de magia com clipe próprio · sincronização de projéteis com frames · dual wield.

## 13. Workflow ordenado para novos personagens

1. **Ler** `AGENTS.md`, este arquivo, `VISUAL_GUARDRAILS.md`, `CHARACTER_TEMPLATE.md`, `ART_DIRECTION.md` e `GAMEPLAY.md`.
2. **Especificar** o personagem na Factory (`new` usa o perfil ativo `factory-manifest-v1` por padrão) e preencher `CHARACTER_TEMPLATE.md` + `identityProof1x`. Em categoria pendente da Tríade (`Humanoide médio` ou `Pequeno`), apenas **1 piloto de calibração** é autorizado até o aceite da âncora.
3. **Produzir pelo Caminho B (§3.1) e finalizar em etapas no Aseprite** (`.aseprite` editável com camadas reais e `durationsMs` reais, independentemente de usar `Pixel Here`, `PixelLab` ou Aseprite autônomo): conceito aprovado (Gate 1) → **Gate Cirúrgico de 2 Quadros (`1 Idle front_r` + `1 ação de rotação 3D` como `Attack`/`Defeat` via manequim 3D headless + verniz Pixel Art `128×128` lado a lado com `OrcWarrior`)** → 4 vistas revisadas sem espelhamento (Gate base) → pose-chave e 1 clipe representativo em 1× → expansão por lote (parando na primeira quebra para corrigir o chassi/mestre) → Gate 2 + `export` (`guardrails-check --mode strict` `0 FAIL`, `hashes.json`, `unity-handoff-contract.json`).
4. **Entrar em Quarentena (`Assets/Art/Quarantine/<Id>/`)** e validar import real (§7) + inspeção isolada em `Proving Grounds` (`QuarantinePreviewHarness`).
5. **Promover para `Resources/`** somente após hashes válidos, 6/6 humano vinculado ao build e Gate 3 em `Assets/Art/Quarantine/promoted-packages.json`, registrando ID visual explícito em `UnitVisuals`.
6. **Testar** com a checklist §14 (`EditMode` + `PlayMode`) e registrar dossiê em `Docs/Art/Characters/<PERSONAGEM>.md`.

## 14. Testes

### 14.1 Verificação técnica automatizada

1. Compilação 0 erros / 0 warnings.
2. Testes EditMode (`DirectionMappingTests`, `IdleFrameTests`, `WalkFrameTests`, `OrcWarriorIntegrationTests`, `AuditScenarioAndPolishTests` e suíte completa).
3. Testes PlayMode (`OrcWarriorPlayModeTests`).
4. Conferência de integridade de metas/pivôs e hashes do pacote (`factory-manifest.json`).

### 14.2 PlayMode manual (obrigatório antes de aprovar Gate 3)

1. Import sem erros · 2. Idle nas 4 vistas · 3. Walk nas 4 vistas e trajetória multi-tile ·
4. Giros Q/E durante e após animações · 5. Variantes de Attack (`SwordA`/`SwordB`/`Axe`/`Unarmed`)
e zero pulo vertical nos pés (`groundY`) · 6. Hit só em acerto · 7. Defeat trava no quadro caído
até a view sumir · 8. Transições Idle↔Walk↔combate corretas · 9. Escala e sombra sem defeitos ·
10. Sem indicador branco em unidades com sprite · 11. Undo/snapshots internos sem estado residual.

### 14.3 Aprovação artística

Silhueta, paleta, handedness, legibilidade em zoom-out, qualidade dos loops — **só o criador
aprova**. Compilar e passar nos testes técnicos ≠ Gate 3 aprovado.

## 15. Critérios de aceite

- [ ] Checklist 14.1 sem falhas.
- [ ] 14.2 executada e registrada.
- [ ] Gate 3 do criador concedido.
- [ ] Documento do personagem atualizado em `Docs/Art/Characters/`.
- [ ] Nenhum acoplamento visual no `Core`.

## 16. Limitações conhecidas

- Registro de perfis visuais ainda explícito em `UnitVisuals` (por `RaceId`/nome) — generalizar
  para tabela declarativa quando entrar o 2º personagem da Character Factory.
- Sem sombra direcional dedicada; sprite unlit sobre terreno lit.
- Sem clipes de esquiva ou cast mágico dedicado; Hit/Attack/Defeat são one-shots sem blend.
- Overlay dinâmico de arma arbitrária por socket/oclusão ainda não implementado (coberto
  temporariamente por variantes de ataque `attack-only-v1`).

## 17. Versionamento

- v1.0 (2026-10-11): consolidação inicial com o antigo piloto `WarriorPilot`.
- v1.0.1 (2026-10-19): diretriz weapon-independent obrigatória para personagens novos.
- v1.1 (2026-11-19): adoção oficial da `TacticsRPG-CharacterFactory` com `OrcWarrior` (`orc-v1`,
  `factory-manifest.json`, `UsesGroundPivot` `128×128 ↔ 256×256`, `durationsMs`, `Walk` assimétrico,
  `attack-only-v1`) e remoção completa do `WarriorPilot` e de conceitos descartados.
- v1.2 (2026-12-02): congelamento por hash de `orc-v1.guardrails-v11`, reconciliação `5,0–5,5` cabeças e
  perfis corporais, enumeração de clipes por `factory-manifest.json`, entrada obrigatória por
  `Assets/Art/Quarantine/<Id>/` com `QuarantinePreviewHarness` e `promoted-packages.json`, e ID visual
  explícito em `UnitVisuals`.
- v1.3 (2026-12-10): instituição permanente do **Caminho B** (manequim/esqueleto 3D headless invisível para anatomia, 4 câmeras 2.5D, luz topo-esquerda e movimento 3D real → verniz/masterização Pixel Art 2D nativa em `.aseprite`, agnóstico de ferramenta [`Pixel Here`, `PixelLab`, Aseprite ou outra]), proibição expressa de animação por recorte 2D (`2D cutout`) e de upscale de bases `~48–64 px → 128×128`, e criação do **Gate Cirúrgico de 2 Quadros** lado a lado com `OrcWarrior` antes de qualquer lote completo.
