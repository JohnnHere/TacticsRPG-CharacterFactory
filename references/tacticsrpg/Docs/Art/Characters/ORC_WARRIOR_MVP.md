# Orc Guerreiro (`OrcWarrior` / `orc-v1.guardrails-v11`) — Registro de Integração e Âncora Congelada

> **Escopo de Referência Artística:** **`CREATOR_APPROVED`** (2026-12-02) — o Orc Guerreiro (`orc-v1.guardrails-v11`) é a **única âncora de personagem aprovada pelo criador como referência de estilo visual** (qualidade pixel art, contorno `#0C0F12`, clusters, leitura tática e `attack-only-v1`; sem impor anatomia, pele verde ou espinhos Orc a outras raças/Jobs).  
> **Evidência de Gate 3 em PlayMode (`guardrails-v11`):** **`PENDING_CREATOR`** — os resultados históricos `632/632` EditMode + `2/2` PlayMode pertencem ao pacote anterior `final-candidate-v10`; a execução batch do Unity `6000.6.3f1` para a V11 ficou **`NOT_RUN`** (exit 198 por token de licença headless) e o aceite final em PlayMode da V11 permanece exclusivo do criador.

---

## 1. Origem, Congelamento por Hash e Rastreabilidade

- **Pacote congelado vigente na fábrica (somente leitura):** `../TacticsRPG-CharacterFactory/dist/orc-v1/guardrails-v11/` (`hashes.json` + `unity-handoff-contract.json` + registro externo `config/frozen-anchors.json`).
- **Pacote histórico anterior preservado (somente leitura):** `../TacticsRPG-CharacterFactory/dist/orc-v1/final-candidate-v10/` (hashes congelados e suíte `final-candidate-v10.test.mjs` preservados sem modificação).
- **Destino instalado no Unity (congelado):** `Assets/Resources/Characters/OrcWarrior/` (`291` PNGs em `32` clipes enumerados por `factory-manifest.json` + `1` manifesto = `292` arquivos).
  - `manifestSha256`: `0fb5f8ff4b7925f0dcd2e86efd93dde39acefa60f736639d73b8e663d352e77f`
  - `packageTreeSha256`: `e2a4a55cc2bf00e21369f2988c5b5bd5203d886fb6dd83d25e4c3e27861c426e`
  - Governança externa no jogo: `Assets/Art/Quarantine/promoted-packages.json` (`legacyBootstrapExemption: true`; todo novo personagem entra obrigatoriamente por `Assets/Art/Quarantine/<Id>/` antes de `Assets/Resources/`).
- **Política de equipamento:** `attack-only-v1` — todos os clipes corporais (`Idle`, `Walk`, `AttackUnarmed`, `Hit`, `Defeat`) são **desarmados** em `128×128`; apenas os ataques armados (`AttackSwordA`, `AttackSwordB`, `AttackAxe`) exibem a arma em canvas expandido `256×256` (corpo centrado com offset `[64, 64]`).
- **Nota de auditoria sobre mestres V11 × V10:** a auditoria `Docs/Art/AUDITORIA_ANTI_AI_SLOP_PERSONAGENS.md` confirmou que os 35 `.aseprite` em `characters/orc-v1/source/aseprite/guardrails-v11/` foram gravados em camada única a `100 ms/quadro` a partir dos compostos da V10, enquanto a V10 preserva mestres multicamada (`weaponBack → body → weaponFront → handFront`). Os 291 PNGs instalados da V11 permanecem congelados por hash; a avaliação de reaproveitamento estrutural da V10 em cópia temporária está registrada em `../TacticsRPG-CharacterFactory/reports/v10-master-reuse-evaluation.json`.
- **Variante de material declarada:** `IRON[1]` na V11 utiliza `#181A20` (frente ao `#14141A` padrão de `config/master-materials.gpl`), declarada em `config/master-materials.json` e `unity-handoff-contract.json`.
- **Aposentadoria do piloto legado:** o antigo `Human Warrior Pilot` (`WarriorPilot`) foi removido em 2026-11-19.

---

## 2. Catálogo de Clipes, Canvas, Pivô e Tempos (`factory-manifest.json` — `32` clipes efetivos)

As 4 vistas seguem `UnitView.DirectionNames` (`back_l`, `back_r`, `front_r`, `front_l`), **sem `flipX`**:

| Clipe | Pasta / Prefixo | Canvas | Pivô Custom (`groundY`) | Quadros / Vista | Durações (`durationsMs`) | Comportamento |
|---|---|---|---|---|---|---|
| `Idle` | `Idle/orc_idle_<dir>_00..04` | `128×128` | `(0.5, 0.015625)` (`y=126`) | `5` | `[400, 450, 500, 450, 400]` (`2200 ms`) | Loop respiratório (`idle-balanced-v1`) |
| `Walk` (frente) | `Walk/orc_walk_front_{r,l}_00..15` | `128×128` | `(0.5, 0.015625)` (`y=126`) | `16` (`8`/passo) | `16 × 80 ms` (`1280 ms`) | Sincronizado ao `t` de `MoveAlong` |
| `Walk` (costas) | `Walk/orc_walk_back_{r,l}_00..07` | `128×128` | `(0.5, 0.015625)` (`y=126`) | `8` (`4`/passo) | `8 × 160 ms` (`1280 ms`) | Sincronizado ao `t` de `MoveAlong` |
| `AttackUnarmed` | `AttackUnarmed/orc_unarmed_<dir>_00..04` | `128×128` | `(0.5, 0.015625)` (`y=126`) | `5` | `[80, 110, 50, 90, 120]` (`450 ms`) | One-shot |
| `Hit` | `Hit/orc_hit_<dir>_00..04` | `128×128` | `(0.5, 0.015625)` (`y=126`) | `5` | `[45, 95, 115, 95, 100]` (`450 ms`) | One-shot em golpe que acerta |
| `Defeat` | `Defeat/orc_defeat_<dir>_00..04` | `128×128` | `(0.5, 0.015625)` (`y=126`) | `5` | `[70, 95, 115, 130, 290]` (`700 ms`) | Trava no quadro `04` caído |
| `AttackSwordA` | `AttackSwordA/orc_sword_a_<dir>_00..13` | `256×256` | `(0.5, 0.2578125)` (`y=190`) | `14` | `[30,65,35,50,45,35,30,35,35,100,55,80,45,90]` (`730 ms`) | One-shot (`recruit-sword`, impacto `F08`) |
| `AttackSwordB` | `AttackSwordB/orc_sword_b_<dir>_00..13` | `256×256` | `(0.5, 0.2578125)` (`y=190`) | `14` | mesmas durações (`730 ms`) | One-shot (`faceted-sword-b`, Arquitetura C) |
| `AttackAxe` | `AttackAxe/orc_axe_<dir>_00..11` | `256×256` | `(0.5, 0.2578125)` (`y=190`) | `12` | `[40,65,35,80,155,35,115,110,130,50,90,100]` (`1005 ms`) | One-shot (`militia-axe`, impacto `F06`) |
| `Weapons` | `Weapons/{recruit-sword,faceted-sword-b,militia-axe}` | `96×96` | `(0.5, 0.5)` | `3` ícones | — | Ícone de HUD/inspeção Dev |

---

## 3. Integração Técnica na Presentation

- **Importador unificado:** `Assets/Scripts/Editor/CharacterFactoryTexturePostprocessor.cs` (com fachada compatível `OrcWarriorTexturePostprocessor.cs`) aplica `Sprite` `Single`, `PPU = 100`, `FilterMode.Point`, `Uncompressed`, `SpriteMeshType.FullRect` e Custom Pivot por dimensão (`128×128` vs `256×256` vs `96×96`) tanto em `Assets/Art/Quarantine/<Id>/` quanto em `Assets/Resources/Characters/<Id>/`.
- **Ancoragem sem pulo de pés (`UnitView.ApplySprite`):** perfis com `UsesGroundPivot == true` posicionam `_spriteHolder.localPosition = (0, -BodyHalfHeight, 0)`, garantindo **0 px de deslocamento vertical** ao alternar entre `128×128` (`Idle`/`Walk`) e `256×256` (`AttackSwordA/B`/`AttackAxe`).
- **Seleção de unidades e ID visual explícito (`UnitVisuals.cs` + `BattleSandbox.cs`):**
  - A seleção legada do `OrcWarrior` (`RaceId == "orc"` ou nome `"Orc"` / `"OrcWarrior"` / `"Orc *"`) é preservada integralmente.
  - Unidades com **ID visual explícito** (`UnitVisuals.SetVisualProfileId(unit, id)` ou mapeamento por `Unit.CharacterId`) têm precedência sobre a seleção por raça, permitindo distinguir dois indivíduos da mesma raça sem colisão.
  - Na aba **Sistema** ou pelo atalho **`[F6]`**, o jogador pode alternar em tempo real entre `SwordA`, `SwordB`, `Axe` e `Unarmed` em qualquer unidade `OrcWarrior` ativa.
- **Onde testar imediatamente:**
  1. **`Maps/Proving`** (Fase Principal): já inclui `Orc Vanguarda` jogável no time 0 + `Orc` inimigo no time 1.
  2. **`Maps/Playtest_OrcWarrior`**: arena compacta 10×10 focada na checklist de vistas, armas e animações do Orc.
  3. **`Tactics/Inspecionar Quarentena (PlayMode Isolado)`**: `QuarantinePreviewHarness` para futuros pacotes em `Assets/Art/Quarantine/<Id>/` antes da promoção.
