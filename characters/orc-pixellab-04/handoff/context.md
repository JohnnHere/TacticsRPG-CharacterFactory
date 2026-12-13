# Estado vigente — correção v3

PixelLab MCP instalado e usado. Ver docs/PIXELLAB_MCP.md e reports/orc-pixellab-refinement-v3.md. Rejeição do Idle regional v2 é autoritativa; não reutilizar compressão de faixas. Fonte visual atual: próprio concepts/concept-selected.png. Aprovação pendente. Textos abaixo são históricos quando conflitarem com a ficha/manifesto atual.

# Refinamento PixelLab v2 — contexto vigente

Este é um experimento visual independente. Para refinar animações, a única entrada de imagem é o conceito do próprio indivíduo. As referências globais descritas no contexto de fábrica abaixo são documentação de processo e não condicionamento visual desta experiência. Ver docs/PIXELLAB_ASEPRITE.md e reports/orc-pixellab-refinement-v2.md.

---

# Instrucoes da fabrica

# TacticsRPG Character Factory — instruções para agentes

> Estado vigente (2026-11-19 · `accb3a4b`): candidato consolidado **`main-orc-final-v10`** do **Orc V1 / Verde Warcraft** (`characters/orc-v1/`). Manifesto canônico [`characters/orc-v1/source/final-candidate-v10/candidate28manifest.json`](characters/orc-v1/source/final-candidate-v10/candidate28manifest.json): 28 clipes (18 `ACTIVE_CANDIDATE` + 10 `UNCHANGED_ALIAS`, 232 quadros totais); Arquitetura C comprovada com `56/56` quadros corporais e de `handFront` idênticos entre `recruit-sword` (A) e `faceted-sword-b` (B) nas 4 vistas; pacote local preparado em `dist/orc-v1/final-candidate-v10/` (`292` arquivos); revisão unificada em [`Biblioteca de Arte/Estudos Comparativos/Orc principal - Candidato Final e Arquitetura C/index.html`](<Biblioteca de Arte/Estudos Comparativos/Orc principal - Candidato Final e Arquitetura C/index.html>).
>
> Status: `TECHNICALLY_COMPLETE` / `VISUAL_REVIEW_REQUIRED` / `PENDING_CREATOR`. `runtimeImplemented: false`; zero escritas em `../TacticsRPG`. Conceitos antigos descartados (`orc-01*` V1–V4 e `orc-pixellab-07` V4 Reimaginado) foram eliminados do repositório.

## Identidade ativa e acervo atual

- **Primeiro jogável selecionado:** **`orc-v1` (Verde Warcraft)** em `characters/orc-v1/`. Fontes `.aseprite` de V10 em `characters/orc-v1/source/aseprite/final-candidate-v10/`, clipes em `characters/orc-v1/source/final-candidate-v10/`, relatório em [`experiments/main-orc-final-v10/report.md`](experiments/main-orc-final-v10/report.md).
- **Outros candidatos atuais (`Orcs Atuais`):** `orc-pixellab-01`, `02`, `03`, `04`, `05` (**Infante de Ferro**, mantido em `Biblioteca de Arte/Orcs Atuais/05 - Infante de Ferro/` para etapa futura do jogo), `06`, `10` e `11` (`Biblioteca de Arte/index.html`).
- **Ideias futuras reservadas (`Ideias Futuras`):** `orc-pixellab-08` (Vigia do Passo) e `orc-pixellab-09` (Matriarca da Cinza) em `ideas/unique-characters-or-npcs/`.

## Regras obrigatórias de produção e arte

- **Aseprite é a ferramenta mestre (decisão de 2026-10-22):** toda arte nova, retoque, montagem e exportação ocorrem no Aseprite (`F:/SteamLibrary/steamapps/common/Aseprite/Aseprite.exe` ou `config/aseprite.local.json`). `.aseprite` salvo é a fonte mestre; PNGs e folhas são derivados. Autoria programática via Lua dentro do Aseprite é permitida e deve ser registrada com script e hashes; não usar interpolação raster externa nem geração/edição raster fora do Aseprite/PixelLab autorizado. Usar processo batch oculto (`--noinapp`) com perfil isolado em `tmp/aseprite-batch-profile` para não disputar a GUI. Leia [`docs/ASEPRITE.md`](docs/ASEPRITE.md).
- **Política `attack-only-v1` e armas independentes:** conceitos e sprites corporais (`Idle`, `Walk`, `Unarmed`, `Hit`, `Defeat`, repouso, pós-ação) ficam **sem armas**. Espada e machado são assets independentes em `assets/weapons/`, visíveis somente durante `visibleInterval` do `Attack`, em 4 camadas reais (`weaponBack -> body -> weaponFront -> handFront`), com dois perfis mecânicos distintos (`Sword` e `Axe`) reutilizáveis dentro da mesma família compatível (Arquitetura C). Leia [`docs/WEAPON_ART_STANDARD.md`](docs/WEAPON_ART_STANDARD.md) e [`docs/MAIN_ORC_ONE_HANDED_RESCUE.md`](docs/MAIN_ORC_ONE_HANDED_RESCUE.md).
- **Padrão fixo obrigatório de Idle (`idle-balanced-v1`):** cinco fases com `400/450/500/450/400 ms` (`2200 ms`), amplitude equivalente a `2 px` na cabeça em canvas `128×128`. Não variar por personagem, Job ou personalidade sem autorização explícita do criador. Canon em [`docs/IDLE_ART_STANDARD.md`](docs/IDLE_ART_STANDARD.md) e [`config/idle-art-standard-v1.json`](config/idle-art-standard-v1.json).
- **Taxonomia obrigatória de status:** `TECHNICALLY_COMPLETE`, `VISUAL_REVIEW_REQUIRED`, `ARTISTIC_REVISION_REQUIRED`, `CREATOR_APPROVED`. Proibido usar "pronto", "concluído" ou "aprovado" sem um destes status. **Aprovação artística pertence exclusivamente ao criador.** Precedência: `ARTISTIC_REVISION_REQUIRED` > `VISUAL_REVIEW_REQUIRED` > `TECHNICALLY_COMPLETE` > `CREATOR_APPROVED`.

## Portões artísticos e as 12 lições semânticas (+ operacionais)

Contrato completo em [`docs/ARTISTIC_QUALITY_GATES.md`](docs/ARTISTIC_QUALITY_GATES.md) e [`config/artistic-quality-gates-v1.json`](config/artistic-quality-gates-v1.json):

1. `technical-completion-not-artistic-approval`: completude técnica (hash, canvas, teste verde) não prova qualidade artística.
2. `rear-anatomy-construction`: vistas `back_r` e `back_l` exigem construção anatômica própria (crânio occipital, nuca/trapézio, gola traseira, placa dorsal/escapulares, cinto traseiro, tassets, tiras poplíteas, calcanhares angulados) — **nunca** pintar por cima do rosto de um sprite frontal.
3. `rear-motion-needs-rear-construction`: coerência cinética traseira exige mecânica própria de marcha/ataque.
4. `weapon-anchor-vs-natural-choreography`: alinhamento de soquete não prova coreografia natural; antecipação, peso e arco vêm no corpo antes da ligação.
5. `incompatible-attack-reuse`: reutilizar poses incompatíveis entre vistas/famílias gera aberrações de profundidade e rotação.
6. `numeric-hit-thresholds-diagnostic-warning`: amplitudes de `Hit` são avisos diagnósticos contextuais (`heavyOrc`: base cravada em `groundY`, recuo legível e recuperação clara), não pisos numéricos rígidos universais.
7. `defeat-consistent-terminal-outcome`: `Defeat` exige colapso progressivo com retenção volumétrica no solo (`groundY`); **rotação 2D global + `vScale = 0.52` é PROIBIDA**.
8. `validated-poses-reused-not-regenerated`: preservar o que já funciona (`Idle`, `Walk` e quadros validados) por SHA-256 ao corrigir áreas pontuais.
9. `failed-artistic-foundations-downstream-rework`: validar bases direcionais e keyframes antes de propagar para as 28 células.
10. `complete-review-interface-mandatory`: manter estúdio completo com todas as 28 células, antes/depois, passo a quadro e múltiplas velocidades.
11. `successful-methods-documented-equally`: documentar métodos bem-sucedidos e falhas com os 9 campos de evidência.
12. `speed-and-scale-evaluation`: avaliar na escala real de jogo (1×) e velocidade normal (1×), além de 0,75×/0,5×/passo para mecânica.

Lições operacionais consolidadas: evitar crossfade raster externo (`external-crossfade-raster-interpolation-failure`); usar geração temporal contínua ancorada em ciclos de locomoção (`continuous-temporal-anchored-generation`); inspecionar corpo inteiro com camadas de arma desligadas (`weapon-contamination-and-layers-off-inspection`) e continuidade articular ombro-cotovelo-punho antes de compor armas; verificar agrupamento real de doadores (`donor-cluster-verification-before-reuse`) e priorizar reparo cirúrgico da mesma vista no Aseprite (`surgical-same-view-donor-repair`).

## Hierarquia, fluxo e fronteira Unity

- **Autoridade:** pedido explícito vigente do criador > decisões aprovadas > documentos temáticos vigentes > notas históricas. Leia [`README.md`](README.md), [`docs/VISUAL_IDENTITY.md`](docs/VISUAL_IDENTITY.md), [`docs/WORKFLOW.md`](docs/WORKFLOW.md), [`docs/ROADMAP.md`](docs/ROADMAP.md) e [`docs/REFERENCES.md`](docs/REFERENCES.md).
- **Fronteira dos repositórios:** esta pasta é a fábrica local do projeto irmão `../TacticsRPG`. O snapshot em `references/tacticsrpg/` é somente leitura (conferir via `node src/cli.mjs doctor`). Nunca escrever, importar assets ou alterar código/GUIDs em `../TacticsRPG` sem tarefa explícita de integração autorizada.
- **Reutilização e receitas:** preencher Reuse Assessment (`REUSE_DIRECT`, `REUSE_ADAPTED`, `REQUIRES_EXTENSION`, `CREATE_NEW`). Receitas em `recipes/` (`recipe-save` / `recipe-review`) só se tornam ativas por aprovação explícita do criador; ver [`docs/RECIPES.md`](docs/RECIPES.md).
- **Execução de pipeline:** usar `node src/cli.mjs` (`doctor`, `editor-check`, `new`, `outfit`, `prepare`, `import`, `compose`, `preview`, `validate`, `review`, `export`) e nunca conectar serviços pagos ou gerar arte sem autorização explícita.


# Contrato visual derivado

{
  "id": "tactics-core-v1",
  "status": "derived-from-source-approved-direction",
  "anchor": "references/tacticsrpg/Assets/Resources/Characters/OrcWarrior/Idle/orc_idle_front_r_00.png",
  "anchorRole": "Referencia visual vigente (OrcWarrior / orc-v1): linguagem pixel art, qualidade de materiais e sombreamento, leitura tatica e politica attack-only-v1; nao copiar anatomia, pele verde ou armadura Orc para outras racas e Jobs.",
  "medium": "sprites 2D em pixel art refinada, em mapa tatico 3D (apresentacao 2.5D/HD-2D inspirada)",
  "principles": [
    "Proporcoes compactas taticas, maturidade, silhueta legivel no zoom do jogo.",
    "Clusters intencionais, materiais distintos, luz coerente com a referencia vigente (OrcWarrior), detalhe controlado.",
    "Raca, individuo, Job, cultura, faccao, equipamento e forma sao eixos independentes.",
    "Sem espelhamento entre vistas; preservar mao dominante e assimetrias.",
    "Conceitos e sprites corporais do personagem ficam sem armas; armas sao assets separados, exibidos somente quando equipados e invocados por uma acao (politica attack-only-v1).",
    "Conceito e sprite nativo sao entregas diferentes. Reduzir conceito nao cria sprite pronto.",
    "Camadas 2D precisam de canvas, registro e timeline identicos; sobrepor imagens arbitrarias nao produz roupa compativel.",
    "Cores de pele, presas, cultura e ornamentacao racial ausentes nas fontes permanecem TBD/proposta.",
    "Gera-se conceito, depois base nativa, depois vistas, depois animacoes por lotes revisados."
  ],
  "inspirations": [
    {
      "name": "Final Fantasy Tactics",
      "use": "Leitura tatica, silhueta de Job, personagens pixel art 2D em arenas 3D."
    },
    {
      "name": "World of Warcraft",
      "use": "Linguagem de armadura e arquetipos claros, fantasia rica com exagero controlado."
    },
    {
      "name": "Tolkien",
      "use": "Tom medieval-fantastico serio, heroico e culturas verossimeis."
    },
    {
      "name": "Triangle Strategy / HD-2D",
      "use": "Apresentacao 2D com profundidade de cenario; nao implica modelar personagens 3D."
    }
  ],
  "baselineProfile": {
    "width": 128,
    "height": 128,
    "groundY": 126,
    "ppu": 100,
    "counts": {
      "Idle": 4,
      "Walk": 6,
      "Attack": 5,
      "Hit": 3,
      "Defeat": 5
    },
    "note": "Perfil legado de exportacao simples 128x128 (97 slots). Novos pacotes da Character Factory seguem idle-balanced-v1 (Idle 5f) e factory-manifest.json como no OrcWarrior (orc-v1)."
  }
}

---

# references/tacticsrpg/Docs/ART_DIRECTION.md

# ART DIRECTION — TacticsRPG

## 1. Purpose

This document defines the official character art direction for the project.

Its role is to:
- establish a consistent visual identity for the project
- define the approved reference style for all future characters
- guide the creation of classes, races, named units, enemies, and important NPCs
- ensure visual coherence across the full roster

---

## 2. Official Visual Reference

Official visual and integration reference (`OrcWarrior` / `orc-v1`, Warrior class):

![Orc Warrior Official Reference](../Assets/Resources/Characters/OrcWarrior/Idle/orc_idle_front_r_00.png)

Reference files:
- `Assets/Resources/Characters/OrcWarrior/Idle/orc_idle_front_r_00.png` (and the full `291`-sprite `OrcWarrior` package + `factory-manifest.json`)
- `Docs/Art/Characters/ORC_WARRIOR_MVP.md`

This character integration (`Orc` race + `Warrior` class) is the project's current active visual and technical benchmark, superseding the retired legacy `Human Warrior Pilot` (`character_style_anchor_v1.png` was removed).

It defines the quality bar for:
- compact tactical character proportions
- sprite readability at gameplay scale
- armor, leather, cloth, and skin shading
- face maturity and clear expression
- silhouette clarity
- controlled detail density
- `attack-only-v1` weapon separation (body clips weaponless; armed attacks in dedicated clips)
- overall grounded fantasy tone

Important:
This reference defines the **visual quality and rendering language**, not a universal anatomy, skin color, armor, or Job template. Future characters do not copy Orc proportions, green skin, or plate spikes; each race and Job keeps its own distinct silhouette while preserving the same pixel-art quality.

---

## 3. Core Visual Inspirations

The project’s visual identity should be guided by the following inspirations:

### 3.1 Final Fantasy Tactics and classic tactical RPGs
Used as inspiration for:
- compact tactical character proportions
- battlefield readability
- class-based identity
- iconic silhouette clarity
- strong unit recognizability

### 3.2 World of Warcraft
Used as inspiration for:
- fantasy armor language
- visual boldness
- faction-readable shapes
- class identity through equipment and silhouette
- strong fantasy archetypes

Important:
Use World of Warcraft as inspiration for visual richness and fantasy clarity,
not for cartoon exaggeration or oversized proportions.

### 3.3 Tolkien-inspired fantasy
Used as inspiration for:
- grounded medieval-fantasy atmosphere
- noble heroic tone
- believable races and cultural flavor
- mythic but serious mood
- elegant, immersive fantasy worldbuilding

Important:
Use Tolkien as inspiration for tone, world flavor, and fantasy sensibility,
not as a requirement to mimic any specific copyrighted design.

---

## 4. Style Summary

Target style:
- tactical RPG character art
- refined pixel-art presentation
- compact readable proportions
- mature and grounded fantasy tone
- elegant armor and costume rendering
- visually rich but controlled detail
- game-ready character readability

The art should feel like a blend of:
- classic tactical RPG readability
- strong fantasy identity
- polished HD-2D-inspired sprite presentation

---

## 5. Character Rendering Rules

### 5.1 Proportions
- compact tactical proportions
- not chibi
- not super-deformed
- not realistic full-human proportions
- slightly heroic but readable at small scale

### 5.2 Face Design
- faces should look expressive and readable
- avoid excessively childish or baby-faced characters unless intentional
- default style should lean slightly mature or young-adult
- facial features should remain simple and readable in sprite scale

### 5.3 Silhouette
- each class must remain identifiable by the character's body, clothing, armor, and stance
- weapons are separate assets; when an action invokes an equipped weapon, its silhouette reinforces the role without being baked into the character sprite
- readability at gameplay scale is mandatory

### 5.4 Pixel Rendering
- handcrafted-looking pixel art
- clean clusters
- controlled detail density
- readable shading
- avoid muddy or noisy rendering
- avoid overly painterly softness
- avoid excessive blur

### 5.5 Materials
Armor:
- polished steel / silver base
- controlled highlights
- readable forms

Cloth:
- rich but controlled folds
- readable cape and tunic shapes
- strong color blocking

Leather:
- warm brown range
- straps, belts, boots should help define equipment hierarchy

Gold accents:
- restrained and elegant
- ornamental, not excessive

### 5.6 Weapon-independent character art
- New character concepts and character-base sprites (`Idle`, `Walk`, `Hit`, `Defeat`, `AttackUnarmed`) show the character without a weapon in hand, carried, or sheathed.
- Weapon designs are authored as independent assets (or dedicated attack-clip variants under the `attack-only-v1` policy, such as `OrcWarrior` `AttackSwordA` / `AttackSwordB` / `AttackAxe`).
- Character identity and Job readability must hold in weaponless states such as Idle and Walk.
- Dynamic runtime weapon overlay rendering, hand anchors, occlusion, and action synchronization still require implementation.

---

## 6. Tone and Mood

The project should feel:
- heroic
- noble
- serious
- medieval-fantasy
- grounded but imaginative
- visually rich without losing tactical clarity

Avoid:
- overly comedic stylization
- excessively childish art direction
- exaggerated cartoon stretch
- visual overload
- overdesigned noise

---

## 7. Character Diversity Rules

As the project grows into many classes, races, and named units,
future character creation must become more detailed and specific.

Each new character brief should define:
- class
- race
- role in gameplay
- faction / kingdom / origin
- age impression
- body type
- personality tone
- primary colors
- secondary colors
- armor / clothing type
- weapon type as a separate equipment asset, plus the actions that invoke it
- notable accessories
- silhouette goals
- special fantasy motifs if any

The more important the character, the more detailed the brief must be.

---

## 8. Style Boundaries

Do not drift into:
- generic mobile-game fantasy
- overly realistic painterly art
- soft illustration that loses sprite clarity
- oversized anime heads
- childlike proportions by default
- excessively noisy pixel rendering
- overly giant weapons unless intentionally class-specific
- direct imitation of copyrighted characters

---

## 9. Approval Criteria

A character should only be approved if it:
- matches the visual quality bar set by the active reference (`OrcWarrior` / `orc-v1`)
- is readable as a tactical RPG unit
- has a strong and clear silhouette
- visually communicates class and role
- feels coherent with the project’s fantasy world
- respects the mature heroic tone
- preserves the project’s rendering language

---

## 10. Production Workflow

Recommended creation workflow:

1. Define character brief
2. Define class and race identity
3. Define silhouette goals
4. Generate candidate visuals
5. Compare against the active visual reference (`OrcWarrior` / `orc-v1`) and this direction's rules
6. Approve or refine
7. Save approved art reference
8. Add character to visual roster documentation

For the full technical process (directional views, animation frame contract, Unity import
standards, Presentation integration, testing and approval gates), follow
**`Docs/Art/CHARACTER_PIPELINE.md` v1.1** (spec template:
`Docs/Art/Characters/CHARACTER_TEMPLATE.md`). Principles that carry over from this document:
compact readable proportions, silhouette-first design, and **weapon-independent character
body art** (plus `attack-only-v1` weapon attack variants until dynamic overlays exist).

---

## 11. AI / Agent Usage Rule

Any AI agent or tool used for character creation must:
- read this document first
- inspect `Assets/Resources/Characters/OrcWarrior/Idle/orc_idle_front_r_00.png` and `Docs/Art/Characters/ORC_WARRIOR_MVP.md`
- preserve the approved visual language
- ask for clarification if it cannot interpret the image reference

If image interpretation is unavailable, the agent must rely on the written style rules in this document.

---

## 12. Versioning

Production update (2026-11-23): Aseprite is the master tool for artistic production in the sibling `TacticsRPG-CharacterFactory` repository. The legacy `Human Warrior Pilot` (`WarriorPilot`), its superseded `character_style_anchor_v1.png`, and discarded early Orc V4 / V5 / PixelLab-v1 exploration docs were removed. **`OrcWarrior` (`orc-v1`, `attack-only-v1`)** — the `Orc` race + `Warrior` class integration — is the active visual and technical reference in runtime (see [Orc Warrior MVP](Art/Characters/ORC_WARRIOR_MVP.md)), alongside the [Proving Grounds HD-2D scenario](Art/PROVING_GROUNDS_SCENARIO.md).

Current active visual reference:
- `Assets/Resources/Characters/OrcWarrior/` (`orc-v1`, `OrcWarrior`)

Future revisions may add:
- additional approved references for other archetypes and races
- enemy-specific references
- monster references
- environment references


---

# references/tacticsrpg/Docs/GameDesign/DESIGN_DECISIONS.md

# Registro de decisões — v2.1

## Produção artística e integração `OrcWarrior` / `Proving Grounds` — 2026-11-19

- Toda produção artística oficial de personagens e cenários é conduzida no projeto irmão `TacticsRPG-CharacterFactory` / Aseprite como ferramenta mestre, com procedência preservada e integração via `factory-manifest.json` / `provenance.json`.
- O piloto rudimentar legado (`Human Warrior Pilot` / `WarriorPilot`), os estudos descartados Orc V4 / Art Lab V5 e o experimento inicial PixelLab v1 foram aposentados e removidos do repositório.
- O perfil visual de referência integrado no runtime é **`OrcWarrior` (`orc-v1`, política `attack-only-v1`)**, documentado em [ORC_WARRIOR_MVP.md](../Art/Characters/ORC_WARRIOR_MVP.md) e [CHARACTER_PIPELINE.md](../Art/CHARACTER_PIPELINE.md). Aprovação visual subjetiva final em PlayMode permanece exclusiva do criador.
- O cenário principal `Maps/Proving` utiliza o primeiro pacote de texturas HD-2D (`proving-grounds-hd2d-v1`, PixelLab MCP + Aseprite CLI), documentado em [PROVING_GROUNDS_SCENARIO.md](../Art/PROVING_GROUNDS_SCENARIO.md). Esta frente visual não altera Jobs, aprendizado, atributos ou regras de combate.

## Regra canônica v2.1 — desbloqueio EXCLUSIVO por árvores de talentos (obrigatória)
- **Decisão do criador:** todas as habilidades de Jobs, habilidades raciais, magias, invocações, habilidades de companheiros, transformações e técnicas de combate são aprendidas **exclusivamente** pelas árvores de talentos (árvore de Job e/ou árvore racial), gastando pontos de progressão e respeitando níveis de Job, pré-requisitos de talentos anteriores e requisitos internos da própria árvore.
- **Substitui explicitamente** toda proposta anterior de desbloqueio por exploração, captura de criaturas, contratos com criaturas, pactos, rituais, missões especiais, itens encontrados, NPCs ou descoberta de criaturas. Onde os documentos antigos citam esses gatilhos, leia-se: **talento correspondente na árvore**.
- Três categorias distintas: **requisito de aprendizado** (progressão/talentos), **custo de execução** (MP, cooldown, capacidade de invocação, limite de unidades) e **condição tática de execução** (posição, alcance, terreno, linha de visão, cadáver válido para Reanimar Cadáver etc.). Condições de execução permanecem.
- Características anatômicas/propriedades inatas da raça existem desde a criação, sem desbloqueio; habilidades raciais evolutivas, transformações e poderes são talentos da árvore racial.
- Jobs avançados e secretos são desbloqueados por progressão (níveis de Jobs, combinações, pontos, pré-requisitos); o caráter "secreto" está em requisitos complexos ou ocultos na interface, nunca em missões/exploração/itens/NPCs.
- Jobs únicos podem conservar exclusividade narrativa de personagem, mas suas habilidades também vêm da árvore de talentos do Job.
- Recrutamento de personagens para o grupo **não** é afetado.

## Decisões expressas pelo criador (cânone de design)
- 28 raças-alvo, todas jogáveis em alguma medida; recrutamento depende de história, facções, relações e raridade.
- Elf é a linhagem original. Dark Elf: linhagem corrompida por magia das trevas. Moon Elf: tradição lunar com características próprias adquiridas ao longo do tempo. Mystical Elf: especialização arcana. Wood Elf: magia e mistérios florestais. High Elf: aristocracia de alto poder político/financeiro, **não** superioridade biológica inata. Half Elf: descendência humano + Elf.
- Lobisomens parecem humanos fora de combate e aprendem formas de transformação em batalha.
- Summoner invoca múltiplas criaturas controláveis (não apenas efeitos mágicos). Shaman usa bonecos/espíritos controláveis e totens. Hunter tem companheiro animal. Necromancer reanima corpos de oponentes. Warlock invoca um demônio robusto. **As invocações são habilidades individuais aprendidas nas árvores de talentos de cada Job (v2.1)** — sem captura, contratos ou descoberta de criaturas.
- **Venomancer** deve ser criado como Job independente.
- **Shaman** deve aprofundar venenos e desgaste, preservando versatilidade de invocação, suporte e controle.
- **Affliction Master** deve ser **Job independente** e **maior especialista em DoT**, não uma especialização de Warlock.
- Não adicionar novas classes elementais independentes nesta revisão. Magia clássica de fogo, gelo e raio deve estar disponível por Jobs existentes.
- Inspirações de mecânica e atmosfera: Tolkien, World of Warcraft, Triangle Strategy, Dofus, Final Fantasy Tactics; criar nomes, assets e lore próprios.

## Propostas automáticas para validação (não cânone fechado)
- 63 Jobs: 61 da baseline v1.0 + Venomancer + Affliction Master.
- Estrutura das árvores de talentos (nós, custos em pontos, pré-requisitos, ramificações), valores de JobLevel e balanceamento de progressão.
- Estruturas técnicas Unity e fases de implementação.
- Facções, NPCs, itens e missões ainda não definidos.

## Fora de escopo / não fazer agora
- Não implementar 28 raças/63 Jobs em lote.
- Não modificar cenas, prefabs, sprites, pipeline artístico ou scripts existentes sem auditoria e autorização específica.
- Não assumir que documentação em Docs é automaticamente lida por todo agente: usar AGENTS.md + prompt explícito.
- Não reintroduzir Pyromancer, Cryomancer, Arcanist, Plague Doctor ou Affliction Warlock como Jobs separados na baseline consolidada.

## Critérios para mudar a baseline
Qualquer alteração deve atualizar `JOB_CATALOG.md`, `JOB_ACCESS_RULES.md`, `DESIGN_DECISIONS.md` e documentos temáticos afetados; conferir total de Jobs, IDs e requisitos. Registre motivo e impacto.

## Política canônica de save em combate — MVP 5A.4 (2026-10-12)

Save/load manual irrestrito em combate não é permitido. Batalhas específicas poderão permitir checkpoints em batalha, habilitados somente quando condições de cenário definidas pelo criador forem satisfeitas. Condições e batalhas elegíveis serão definidas depois. Esta decisão substitui acesso livre por F5/F9, menus e Continuar save; não proíbe permanentemente salvar durante batalhas. Objetivo: evitar save scumming irrestrito preservando checkpoints adequados ao design.

A implementação atual remove entradas normais e preserva snapshots v2 e saves legados sem apagá-los. Checkpoints não estão implementados. As decisões abertas pertencem ao ROADMAP 5.7; não inventar condições, regras de RNG/tentativas, reuso ou suspensão de batalhas longas.

## Diretriz visual canônica — personagem sem arma embutida (2026-10-19)

- Conceitos e sprites-base de personagens são produzidos sem armas empunhadas, carregadas ou embainhadas. A leitura do personagem e do Job vem do corpo, roupa, armadura, postura e silhueta.
- Cada arma é um asset independente. Ela só aparece quando está equipada pela unidade e a ação/animacao atual a invoca; estados como Idle e Walk permanecem sem arma visível.
- A Presentation deverá compor/renderizar o asset separado com ponto de encaixe, oclusão e sincronização com a ação. Esse suporte não está implementado no runtime atual e não pode ser presumido a partir dos sprites compostos existentes.
- O antigo piloto `Human Warrior Pilot` foi aposentado e removido do repositório; o `OrcWarrior` utiliza `attack-only-v1` (clipes corporais desarmados e variantes armadas apenas nos clipes de ataque).
- Esta decisão define arte nova e direção de arquitetura; overlay dinâmico de armas em tempo real continua pendente de implementação.


---

# references/tacticsrpg/Docs/GameDesign/RACES.md

# Raças jogáveis — Catálogo e arquitetura (proposta v0.1, regra de aprendizado v2.1)

**Status:** 28 raças são elenco-alvo e jogáveis em alguma medida. Nem todas são recrutáveis no começo, igualmente comuns ou pertencentes às facções do protagonista. **Não implementar sem validação posterior.**

## Decisões consolidadas
- **Aprendizado racial v2.1 (canônico):** características anatômicas e propriedades inatas da raça existem desde a criação do personagem, sem desbloqueio; habilidades raciais evolutivas, transformações, técnicas e poderes são aprendidos **exclusivamente pela árvore de talentos racial**, com pontos de progressão e pré-requisitos (`DESIGN_DECISIONS.md` §Regra canônica v2.1). Exemplos: o Lobisomem aprende e aprimora suas formas de combate na árvore racial; o Dragonborn aprende técnicas dracônicas; o Vampiro aprende poderes vampíricos; os Elfos aprendem suas habilidades específicas pela progressão racial. Nenhuma habilidade racial depende de exploração, missões, rituais, pactos ou eventos narrativos.
- Manter as 22 raças originais e adicionar Lizardfolk, Harpia/Aviário, Merfolk/Aquático, Felino/Catfolk, Constructo/Golem e Sátiro/Fauno.
- Raça ≠ cultura ≠ facção ≠ Job. Não atribuir alinhamento moral por biologia.
- Disponibilidade narrativa, chance de recrutamento e acesso a Jobs são eixos independentes.
- Todas devem ser jogáveis em alguma medida; algumas por eventos, alianças, deserções, personagens especiais ou recrutamento avançado.
- Lobisomens parecem humanos normalmente e desbloqueiam transformações de combate.
- Elfos possuem seis designações élficas e Half Elf como ascendência híbrida; as sete opções permanecem no catálogo de 28.

## Catálogo

| Raça | Fantasia mecânica | Traço inato (proposta) | Ativa (proposta) | Cultura possível (não exclusiva) | Disponibilidade ilustrativa | Perfil visual |
|---|---|---|---|---|---|---|
| Humano | Adaptação | Adaptabilidade | Improvisação | Reinos plurais, ordens e mercadores | Comum | Humanoide |
| Orc | Fúria | Fúria crescente | Frenesi | Clãs e confederações, aliados e inimigos | Contextual | Robusto |
| Troll | Regeneração | Regeneração interrompível | Recuperação primitiva | Tradições xamânicas, povos diversos | Contextual | Robusto |
| Ogro | Massa | Resistência a empurrão | Esmagamento | Fortalezas e comunidades gigantes | Raro | Grande |
| Dragonborn | Linhagem | Resistência elemental da linhagem | Sopro dracônico | Clãs e dinastias dracônicas | Contextual | Humanoide |
| Anão | Resiliência | Constituição anã | Postura de ferro | Reinos de forja e guildas | Comum/contextual | Robusto |
| Gnomo | Engenharia | Engenhosidade | Dispositivo arcano | Cidades tecnomágicas | Contextual | Pequeno |
| Goblin | Oportunismo | Bônus contra vulneráveis | Truque sujo | Mercadores, oficinas e bandos | Contextual | Pequeno |
| Undead | Pós-vida | Imunidades biológicas específicas | Persistência profana | Necrópoles e ordens independentes | Raro | Variável |
| Demon | Corrupção | Essência infernal | Marca da corrupção | Domínios, castas e dissidentes | Raro | Variável |
| Half-Demon | Dualidade | Sangue dual | Manifestação parcial | Diásporas e linhagens mistas | Raro/contextual | Humanoide |
| Vampiro | Sangue | Sede de sangue | Predação | Casas noturnas e linhagens | Raro | Humanoide |
| Lobisomem | Metamorfose | Instinto predatório | Metamorfose | Clãs humanos e tradições lunares | Raro/contextual | Metamorfo |
| Minotauro | Investida | Ímpeto após deslocamento | Carga | Cidades-fortaleza e ordens marciais | Contextual | Robusto |
| Centauro | Mobilidade | Passada equina | Galope | Confederações das planícies | Contextual | Quadrúpede |
| Elf | Harmonia | Sintonia natural | Afinidade temporária | Civilizações élficas plurais | Contextual | Humanoide |
| Dark Elf | Sombras | Visão sombria | Véu sombrio | Casas e cidades subterrâneas | Contextual | Humanoide |
| Moon Elf | Ciclos | Ciclo lunar | Bênção lunar | Templos e observatórios | Contextual | Humanoide |
| Mystical Elf | Arcano | Ressonância arcana | Sobrecarga arcana | Ordens de pesquisa | Raro/contextual | Humanoide |
| Half Elf | Herança | Dupla herança | Convergência | Comunidades multiculturais | Comum/contextual | Humanoide |
| Wood Elf | Terreno | Guardião silvestre | Raízes vivas | Clãs florestais | Contextual | Humanoide |
| High Elf | Influência institucional | Rede de influência | Comando de corte | Academias e reinos antigos | Contextual | Humanoide |
| Lizardfolk | Adaptação ambiental | Escamas adaptativas | Ataque venenoso | Pântanos e cidades ribeirinhas | Contextual | Reptiliano |
| Harpia / Aviário | Altitude | Natureza alada | Mergulho predatório | Cidades altas e clãs aéreos | Raro/contextual | Alado |
| Merfolk / Aquático | Água | Locomoção anfíbia | Maré ascendente | Reinos costeiros e submersos | Contextual | Anfíbio |
| Felino / Catfolk | Agilidade posicional | Reflexos felinos | Salto predatório | Povos caçadores e cidades mercantis | Contextual | Felino |
| Constructo / Golem | Corpo artificial | Imunidades biológicas | Reconfiguração modular | Seres conscientes e guardiões | Raro | Artificial |
| Sátiro / Fauno | Encantamento | Espírito feérico | Melodia encantadora | Bosques e tradições musicais | Contextual | Caprino |

## Regras de arquitetura
- `RaceDefinition` contém identidade, anatomia, tags, habilidades e compatibilidade, **não** facção fixa.
- `RaceAbilityDefinition` representa habilidades passivas/ativas e seus gatilhos; **cada habilidade racial evolutiva corresponde a um nó da árvore de talentos racial (v2.1)**; reutilizar componentes (dano, cura, deslocamento, status, transformação) em vez de subclasses para cada raça.
- `RacialProgression` representa a árvore de talentos racial e seus desbloqueios por pontos/pré-requisitos, independente da árvore de Jobs.
- `CharacterVisualProfile` resolve sprites, direção, forma, animações e equipamentos visuais.
- `FactionMembership`, `RecruitmentRule` e `JobAccessRule` devem ser dados separados, referenciados por IDs estáveis.
- Preferir composição e ScriptableObjects ou dados equivalentes validados, sem alterar a arquitetura Unity atual antes de uma auditoria.
- Primeira versão: unidade ocupa uma célula; voo, água e grandes corpos devem ser testados sem assumir grid multi-célula.

## Regras de balanceamento
- Evitar bônus genéricos como identidade única. Cada raça deve alterar pelo menos uma decisão tática.
- Habilidades raciais não devem substituir Job principal ou subjob.
- Biomas concedem vantagem, não tornam personagens inviáveis fora deles.
- Vulnerabilidades de Troll, Undead, Golem etc. precisam de contrajogo e documentação explícita.
- Raças com transformações e recursos exclusivos são casos avançados; não criar 28 barras de recursos.

## Questões em aberto
- Quem pode ser recrutado em cada ato, e por qual facção?
- Quais raças possuem linhagens/subespécies selecionáveis e quais são culturas?
- *(Resolvido na proposta v0.2 — ver `RACIAL_ABILITIES.md` §Matriz Canônica de Cura, Reparo e Status)* Interação de cura, reparo e status com Undead, Demon e Constructo/Golem.
- Quais formas do Lobisomem substituem equipamento/ações?
- Como voo e locomoção aquática funcionam em mapas sem água ou altitude?
- Como equipamentos e sprites se adaptam a anatomias distintas?

## Cânone élfico — decisão explícita v1.0 (prevalece sobre interpretações anteriores)
- **Elf**: linhagem élfica original e ancestral, origem das demais.
- **Dark Elf**: linhagem élfica transformada/corrompida por magia das trevas. Corrupção de origem não implica alinhamento moral individual.
- **Moon Elf**: descendentes élficos especializados em magia lunar, com características próprias desenvolvidas ao longo de gerações.
- **Mystical Elf**: linhagem dedicada à magia arcana; especialização prolongada moldou práticas e características.
- **Wood Elf**: linhagem vinculada às magias e aos mistérios das florestas.
- **High Elf**: **estrato aristocrático, político e econômico**, de grande influência; NÃO é automaticamente uma espécie biologicamente superior ou uma linhagem de magia mais forte. O acesso ao poder é social e institucional, não bônus genético automático.
- **Half Elf**: descendência mista de humano e Elf; podem existir heranças de diferentes linhagens élficas, a definir.
- Facção, linhagem, condição social e raça são campos separados. High Elf deve ser modelado como identidade social/cultural elegível e opção de personagem, preservando as 28 entradas do catálogo, sem impor um gene de nobreza.
- A descrição anterior de High Elf como 'maestria arcana inata' fica **substituída**: acesso privilegiado a tutores, academias, recursos, redes e Jobs culturais; qualquer habilidade arcana é aprendida.


---

# references/tacticsrpg/Docs/GameDesign/JOB_CATALOG.md

# Catálogo de Jobs v2.0 — baseline consolidada

**Status:** catálogo autoral inicial, autorizado para documentação, **não implementado**. Níveis e requisitos são hipóteses de design, sujeitos a testes. Referências são inspirações de mecânica, sem copiar personagens, nomes próprios ou artes protegidas.

- 8 básicas, 18 intermediárias, 26 avançadas, 8 secretas e 3 únicas — **63 Jobs** (61 originais + Venomancer + Affliction Master).
- Cada Job possui papel, três habilidades exemplares, requisito inicial e afinidades que aceleram acesso, não concedem exclusividade automática.
- `JobLevel` representa proficiência da classe, não nível geral da unidade. Requisitos cumulativos são avaliados por IDs estáveis.
- **Regra v2.1 (canônica):** desbloqueio de Jobs e aprendizado de habilidades são EXCLUSIVAMENTE por progressão e árvores de talentos. Onde a tabela menciona "talento de conclusão" ou requisitos equivalentes, trata-se de um nó da própria árvore do Job (pontos investidos + pré-requisitos). Nenhum Job ou habilidade depende de missões, exploração, itens, NPCs, rituais, pactos, contratos ou captura de criaturas.

| Categoria | Job | Papel | Desbloqueio proposto | Kit de habilidades (conceitual) | Afinidades culturais/raciais (não bloqueio) |
|---|---|---|---|---|---|
| Básica | Squire | Versátil | Inicial | Golpe preciso; Primeiros socorros; Foco | Humano,Half Elf |
| Básica | Warrior | Dano físico | Inicial | Corte pesado; Guarda quebrada; Grito de guerra | Orc,Minotauro,Ogro |
| Básica | Archer | Distância | Inicial | Tiro mirado; Disparo alto; Chuva curta | Wood Elf,Felino / Catfolk |
| Básica | Apprentice Mage | Magia | Inicial | Faísca; Gelo menor; Concentração | Elf,Mystical Elf |
| Básica | Acolyte | Suporte | Inicial | Cura; Purificar; Proteção | Humano,Elf |
| Básica | Rogue | Mobilidade | Inicial | Golpe furtivo; Desarmar; Fuga | Goblin,Felino / Catfolk |
| Básica | Scout | Reconhecimento | Inicial | Marcar alvo; Reconhecer; Armadilha simples | Wood Elf,Centauro |
| Básica | Brawler | Combate desarmado | Inicial | Soco rápido; Agarrar; Contra-golpe | Orc,Troll |
| Intermediária | Knight | Tanque | Warrior 3 + Squire 2 | Provocar; Escudo aliado; Quebra-armadura | Anão,Humano |
| Intermediária | Monk | Dano/suporte | Brawler 3 + Acolyte 2 | Golpe de chakra; Palma curativa; Contra-ataque | Humano,Orc |
| Intermediária | Thief | Utilidade | Rogue 3 + Scout 2 | Roubar item; Roubar posição; Passo sombrio | Goblin,Felino / Catfolk |
| Intermediária | Ranger | Distância/terreno | Archer 3 + Scout 3 | Tiro perfurante; Camuflagem; Laço | Wood Elf,Centauro |
| Intermediária | Hunter | Companheiro animal | Ranger 3 + talento de vínculo na própria árvore | Domar; Ordem de ataque; Proteger mestre | Wood Elf,Felino / Catfolk |
| Intermediária | Black Mage | Dano mágico | Apprentice Mage 3 | Bola de fogo; Relâmpago; Tempestade gelada | Mystical Elf,Dark Elf |
| Intermediária | White Mage | Cura/proteção | Acolyte 3 | Cura em área; Dissipar; Ressuscitar | Elf,Humano |
| Intermediária | Elementalist | Controle elemental | Apprentice Mage 3 + Scout 2 | Parede de gelo; Solo ígneo; Corrente elétrica | Dragonborn,Lizardfolk |
| Intermediária | Alchemist | Itens/apoio | Acolyte 2 + Apprentice Mage 2 | Catalisar poção; Bomba; Antídoto | Gnomo,Goblin |
| Intermediária | Venomancer | Venenos e desgaste | Alchemist 3 + Rogue 2 + talento de toxicologia | Dose progressiva; Nuvem tóxica; Catalisar toxina | Lizardfolk,Goblin,Dark Elf |
| Intermediária | Engineer | Dispositivos | Scout 3 + Alchemist 2 | Torre mecânica; Mina; Reparar | Gnomo,Constructo / Golem |
| Intermediária | Bard | Buffs | Acolyte 2 + Rogue 2 | Canção de coragem; Dissipar medo; Marcha | Sátiro / Fauno,Humano |
| Intermediária | Shaman | Natureza/controle | Acolyte 2 + Elementalist 2 + talento de rito natural | Boneco de espinhos; Totem de raízes; Ordem espiritual | Troll,Sátiro / Fauno,Wood Elf |
| Intermediária | Spearman | Alcance físico | Warrior 3 + Scout 2 | Estocada longa; Muralha de lanças; Impalar | Centauro,Lizardfolk |
| Intermediária | Berserker | Risco/dano | Warrior 4 + Brawler 2 | Fúria insaciável; Golpe selvagem; Rugido | Orc,Minotauro |
| Intermediária | Geomancer | Terreno | Elementalist 3 + Scout 3 | Terreno vivo; Fissura; Proteção geológica | Wood Elf,Anão |
| Intermediária | Oracle | Debuffs | Apprentice Mage 3 + Acolyte 2 | Maldição; Silêncio; Presságio | Moon Elf,Dark Elf |
| Intermediária | Mystic Knight | Híbrido | Knight 3 + Black Mage 2 | Lâmina elemental; Guarda rúnica; Ruptura | Dragonborn,Elf |
| Avançada | Samurai | Técnica física | Knight 3 + Monk 3 + talento de postura | Iai; Postura; Contra-corte | Humano,High Elf |
| Avançada | Ninja | Mobilidade/assassinato | Thief 4 + Monk 3 | Passo duplo; Shuriken; Sombra | Felino / Catfolk,Dark Elf |
| Avançada | Dragoon | Lança/salto | Spearman 4 + Knight 2 | Salto; Investida aérea; Caça-dragões | Dragonborn,Harpia / Aviário |
| Avançada | Paladin | Defesa sagrada | Knight 4 + White Mage 3 + talento de juramento | Aura protetora; Julgamento; Interceptar | Humano,Anão |
| Avançada | Dark Knight | Sacrifício/trevas | Knight 4 + Black Mage 3 + talento de sacrifício | Lâmina sombria; Sacrifício; Drenar | Dark Elf,Half-Demon |
| Avançada | Red Mage | Híbrido magia | Black Mage 3 + White Mage 3 | Dupla escola; Magia rápida; Selo | Half Elf,Elf |
| Avançada | Time Mage | Controle temporal | Black Mage 3 + Oracle 3 | Acelerar; Lentidão; Retardar ação | Moon Elf,Mystical Elf |
| Avançada | Summoner | Múltiplas invocações | Black Mage 3 + Shaman 2 + talento de convocação | Convocar familiar; Ordem coletiva; Troca de formação | Mystical Elf,Elf,Half Elf |
| Avançada | Warlock | Demônio principal | Black Mage 4 + Oracle 2 + talento de pacto | Invocar guardião infernal; Pacto de dor; Ordem demoníaca | Demon,Half-Demon |
| Avançada | Affliction Master | **Mestre de DoT**: múltiplas aflições, propagação e controle | Oracle 4 + Venomancer 3 + Black Mage 3 + talento de aflição | Agonia persistente; Contágio calculado; Tormento prolongado | Dark Elf,Undead,Vampiro,Half-Demon |
| Avançada | Necromancer | Cadáveres | Black Mage 4 + Oracle 3 + talento de reanimação | Reanimar cadáver; Ordem dos mortos; Colheita de essência | Undead,Dark Elf |
| Avançada | Beastmaster | Controle feras | Hunter 4 + Shaman 2 | Comando de matilha; Vínculo primal; Adestrar elite | Felino / Catfolk,Wood Elf |
| Avançada | Druid | Metamorfose natural | Shaman 4 + Geomancer 3 | Forma animal; Bosque vivo; Renovação | Wood Elf,Sátiro / Fauno |
| Avançada | Runesmith | Encantamento/equipamento | Engineer 3 + Mystic Knight 3 | Runa de guarda; Arma rúnica; Campo de selo | Anão,Gnomo |
| Avançada | Templar | Antimagia | Paladin 2 + Oracle 3 | Selo antimágico; Prisão sagrada; Expurgar | Humano,High Elf |
| Avançada | Assassin | Eliminação | Ninja 3 + Oracle 2 | Execução; Marca mortal; Ocultação | Dark Elf,Goblin |
| Avançada | Sniper | Alcance extremo | Ranger 4 + Archer 4 | Disparo longo; Mira concentrada; Tiro de supressão | Wood Elf,Centauro |
| Avançada | Spellblade | Híbrido ofensivo | Mystic Knight 3 + Red Mage 2 | Corte mágico; Combo rúnico; Explosão curta | Elf,Dragonborn |
| Avançada | Battle Cleric | Suporte de linha | Monk 3 + White Mage 3 | Círculo de cura; Golpe sagrado; Vigília | Anão,Humano |
| Avançada | Warden | Defesa de terreno | Knight 3 + Geomancer 3 | Barreira; Zona guardada; Âncora | Anão,Constructo / Golem |
| Avançada | Illusionist | Engano | Oracle 3 + Rogue 3 | Imagem falsa; Confundir; Passagem velada | Moon Elf,Sátiro / Fauno |
| Avançada | Blood Mage | Magia de sacrifício | Black Mage 4 + Alchemist 2 + talento de sangue | Conversão vital; Selo sanguíneo; Explosão carmesim | Vampiro,Half-Demon |
| Avançada | Stormcaller | Clima/eletricidade | Elementalist 4 + Time Mage 2 | Tempestade; Campo condutor; Vento cortante | Harpia / Aviário,Merfolk / Aquático |
| Avançada | Tidecaller | Água/controle | Elementalist 3 + Geomancer 3 + talento de maré | Maré alta; Correnteza; Névoa | Merfolk / Aquático,Lizardfolk |
| Avançada | Artificer | Autômatos/engenharia | Engineer 4 + Runesmith 2 | Drone de suporte; Núcleo auxiliar; Sobrecarga | Gnomo,Constructo / Golem |
| Avançada | Duelist | Esgrima | Thief 3 + Knight 3 | Desafio; Aparar; Ripostar | Humano,High Elf |
| Secreta | Chronomancer | Tempo avançado | Time Mage 5 + talento de conclusão da árvore | Eco temporal; Repetição parcial; Suspender | Moon Elf,Mystical Elf |
| Secreta | Grand Summoner | Mestre das invocações | Summoner 5 + talento de convergência | Convergência; Reforço de vínculo; Chamado supremo | Mystical Elf,Elf |
| Secreta | Lich | Morte avançada | Necromancer 5 + talento de filactério | Âncora de alma; Legião espectral limitada; Frio eterno | Undead |
| Secreta | Demonologist | Pacto supremo | Warlock 5 + talento supremo de pacto | Demônio exaltado; Fusão pactuada; Ordem suprema | Demon,Half-Demon |
| Secreta | Dragon Sage | Ascendência dracônica | Mystic Knight 4 + Elementalist 4 + talento dracônico | Ressonância ancestral; Sopro amplificado; Escamas | Dragonborn |
| Secreta | Spirit Warden | Espíritos e proteção | Shaman 5 + Warden 3 + talento espiritual | Guardião ancestral; Totem de vigília; Véu espiritual | Troll,Wood Elf |
| Secreta | Void Weaver | Espaço/controle | Illusionist 4 + Time Mage 4 + talento do vazio | Dobra espacial; Campo vazio; Ancoragem | Mystical Elf,Dark Elf |
| Secreta | Royal Strategist | Comando político | Bard 3 + Templar 3 + talento de comando | Ordem tática; Reserva; Coordenação | High Elf,Humano |
| Única | Sword Saint | Espadachim lendário | Personagem nomeado; condição de história | Técnica lendária; Corte final; Postura perfeita | Variável |
| Única | Herald of Ash | Avatar de cinzas | Personagem nomeado; condição de história | Chamas ancestrais; Cinzas vivas; Decreto | Variável |
| Única | Moon Oracle | Oráculo lunar | Personagem nomeado; condição de história | Profecia lunar; Selo da noite; Vigília | Variável |

## Distinções obrigatórias de design (v2.0)
- **Affliction Master** é Job **independente**, não uma especialização ou subclasse de Warlock. **Não requer Warlock** e não recebe automaticamente demônio pactuado. É o maior especialista em dano periódico (DoT), cumulativo, propagação e desgaste.
- **Venomancer** é Job independente intermediário de toxinas e envenenamento; o seu foco é veneno, antídotos, zonas tóxicas e redução de eficiência do inimigo. **Não** domina todos os tipos de DoT.
- **Shaman** é versátil: bonecos controláveis, totens, raízes, suporte, venenos e desgaste. Não deve superar Affliction Master em DoT puro, Venomancer em especialização tóxica, nem Summoner em quantidade de invocações.
- **Warlock** permanece demonologista de um demônio principal robusto; não confundir com Affliction Master.
- **Black Mage** inclui magias clássicas de fogo, gelo e raio; **Elementalist** manipula interações elementais e terreno; **Stormcaller**, **Tidecaller**, **Geomancer** e **Mystic Knight** aprofundam outras fantasias. Não adicionar Pyromancer, Cryomancer, Arcanist ou Plague Doctor como Jobs independentes nesta versão. Fogo/gelo/arcano podem ser árvores/escolas internas, sem ampliar catálogo.
- Os nomes de Jobs e kits são provisórios e devem ser refinados antes de produção. Requisitos de progressão são hipóteses, não balanceamento aprovado.

## Definição de kits
As três habilidades por Job são **sementes de design**, não kits finais. Cada Job deverá futuramente receber ações, passiva, reaction/support/movement quando pertinentes, custos, alcance, altura, área, duração, efeitos, contrajogo, animações e testes.

## Jobs únicos
Os três Jobs únicos são **placeholders narrativos**, não personagens aprovados. Podem ser alterados sem afetar o núcleo. Seu acesso depende do personagem, nunca de uma raça inteira.


---

# references/tacticsrpg/Docs/GameDesign/JOB_ACCESS_RULES.md

# Regras de acesso a Jobs v2.1

## Regra canônica v2.1 (substitui propostas anteriores)
- Desbloqueio de Jobs e aprendizado de habilidades são **progressão pura**: níveis de Jobs, combinações de classes, pontos de progressão e pré-requisitos de talentos (`DESIGN_DECISIONS.md` §Regra canônica v2.1).
- **Nenhum** Job ou habilidade é desbloqueado por missões, exploração, itens encontrados, NPCs, tutores obrigatórios, rituais, provas, contratos, pactos ou eventos narrativos. Facção/cultura podem explicar o *tema* do acesso, mas a fórmula de desbloqueio é progressão.
- O caráter "secreto" de um Job está em requisitos complexos ou ocultos na interface — nunca em conteúdo narrativo.
- Recrutamento de personagens para o grupo permanece narrativo e independente desta regra.

## Camadas independentes
1. `RaceId`: traços biológicos e forma; não define moralidade ou facção.
2. `CultureId`/`LineageId`: tradição e conhecimentos; High Elf é condição aristocrática/institucional.
3. `FactionId` e reputação: narrativa, recrutamento e conflitos; **não** participam da fórmula de desbloqueio de habilidades/Jobs (v2.1).
4. `RecruitmentRule`: quando e como uma unidade entra no grupo (narrativo, preservado).
5. `JobUnlockRule`: pré-requisitos de progressão (níveis de Jobs e talentos).
6. `JobAffinityRule`: caminhos facilitados, sem bloquear alternativas.
7. `JobCompatibilityRule`: apenas restrições físicas/sobrenaturais justificadas, com variantes de animação e equipamentos quando necessário.
8. `UniqueJobOwnerId`: Jobs de personagem, não de raça.

## Política inicial
- Todas as 28 raças são jogáveis em alguma medida; nem todas são recrutáveis cedo, comuns ou amigáveis ao protagonista.
- **Todas as raças podem alcançar Jobs universais e a maior parte dos intermediários/avançados**, por treinamento e acesso narrativo.
- Afinidade reduz esforço ou oferece mentor alternativo, não muda a potência final por origem.
- Bloqueios absolutos são raros e justificados por anatomia/essência (ex.: metamorfose lupina racial, sopro biológico de Dragonborn), **não por preconceito do mundo**.
- Jobs secretos exigem progressão complexa e/ou requisitos ocultos na interface; Jobs únicos dependem de personagem definido, com habilidades aprendidas pela árvore do Job.
- Um High Elf não ganha magia inata superior: sua aristocracia pode facilitar acesso a academia, tutores e patrocínio, enquanto outros podem conquistar acesso por mérito, missão ou rebelião.
- Raças hostis por facção podem se tornar aliadas por deserção, pacto, missão ou diplomacia.

## Modelo de dificuldade de acesso (por unidade, não por espécie inteira)
- **A — Natural:** requisitos usuais de progressão atendidos.
- **B — Aprendível:** requisitos usuais com custo de pontos adicional leve.
- **C — Raro:** cadeia de pré-requisitos longa (múltiplos Jobs/talentos).
- **D — Secreto:** requisitos complexos ou ocultos na interface até quase atendidos.
- **E — Exclusivo:** só personagem definido ou poder racial intrínseco (sem aprendizado; identidade do personagem).
- Nenhum Job universal recebe E por raça; E para Jobs únicos não significa raça proibida.

## Afinidades exemplares, sem travas
- Orc: Warrior/Berserker A, White Mage B/C (cadeia de progressão mais longa).
- Gnomo: Engineer/Artificer A, Berserker B/C conforme pontos investidos.
- Moon Elf: Time Mage/Chronomancer facilitado por talentos da tradição lunar, não inato.
- High Elf: Samurai/Royal Strategist via talentos culturais; origem não garante talento.
- Merfolk: Tidecaller A, Dragoon B com pré-requisitos adaptados.
- Constructo: Artificer/Runesmith A; White Mage possível, mas cura sobre corpo artificial exige interação explícita (condição de execução).
- Demon: Warlock A, Paladin C mediante cadeia de progressão mais longa (não proibição moral).
- Undead: Necromancer A, White Mage B/C com cura/resurreição adaptadas (condição de execução).

## Algoritmo de desbloqueio
`Unlocked = JobPrerequisitesMet && TalentPointsSpent && CompatibleBodyPlan && !UniqueOwnerMismatch`
Afinidade altera custo de pontos/rota de talentos, não `Unlocked` diretamente. Mostrar na UI requisito faltante e rota alternativa.

## Adições v2.0 (revisadas v2.1: gatilhos narrativos substituídos por talentos)
- **Venomancer**: Alchemist 3 + Rogue 2 + talento de toxicologia; afinidades Lizardfolk, Goblin e Dark Elf. Não exclusivo.
- **Affliction Master**: Oracle 4 + Venomancer 3 + Black Mage 3 + talento de aflição; afinidades Dark Elf, Undead, Vampiro e Half-Demon. **Não exige Warlock nem pacto demoníaco**.
- **Shaman**: continua Acolyte 2 + Elementalist 2 + talento de rito natural; acesso a venenos/raízes/bonecos sem ser o melhor DoT.
- Nenhum requisito numérico é definitivo; `RaceId`, `FactionId`, `CultureId` e `JobId` não devem ser inferidos do nome de exibição.


---

# references/tacticsrpg/Docs/Art/CHARACTER_PIPELINE.md

# Character Production Pipeline v1.1 — Produção reutilizável de personagens

> **Atualização v1.1 (2026-11-19 — Pipeline oficial da Character Factory com `OrcWarrior`; piloto legado removido):** O antigo piloto rudimentar `Human Warrior Pilot` (`WarriorPilot`) e os conceitos descartados Orc V4 / Lab V5 / PixelLab-v1 foram **removidos do projeto**; o **Orc Guerreiro** (`Assets/Resources/Characters/OrcWarrior/`, `291` PNGs + `factory-manifest.json`, produzido em `../TacticsRPG-CharacterFactory`) é o perfil visual de referência no runtime. `UnitVisuals` e `UnitView` suportam: (a) **Custom Pivot cravado em `groundY` + `SpriteMeshType.FullRect`** (`UsesGroundPivot`) para transições `128×128 ↔ 256×256` com **0 px de deslocamento nos pés**, (b) **durações variáveis por quadro (`durationsMs`)** lidas de `factory-manifest.json`, (c) **`Walk` assimétrico por vista** (`UsesHalfCycleWalkSteps`: `frames.Length / 2` quadros por passo, ex. `16f` frente / `8f` costas) e (d) **seleção de clipe de ataque por variante de arma (`attack-only-v1`)** (`AttackSwordA`, `AttackSwordB`, `AttackAxe`, `AttackUnarmed`). Dossiê completo em [Characters/ORC_WARRIOR_MVP.md](Characters/ORC_WARRIOR_MVP.md).

> **Documento central e autoritativo** para produzir e integrar novos personagens no
> TacticsRPG. Um agente (ou pessoa) deve conseguir produzir e integrar outro personagem
> seguindo este documento + `Characters/CHARACTER_TEMPLATE.md`. Toda produção oficial de
> sprites ocorre no repositório irmão `TacticsRPG-CharacterFactory` (Aseprite como
> ferramenta mestre, com procedência de pixels preservada e `factory-manifest.json`).
>
> **Modelo de propriedade da documentação:** `ART_DIRECTION.md` = linguagem visual geral ·
> este arquivo = processo de produção reutilizável · `CHARACTER_TEMPLATE.md` = especificação
> de novo personagem · `Characters/ORC_WARRIOR_MVP.md` = dossiê do perfil de referência
> integrado (`OrcWarrior` / `orc-v1`) · `ROADMAP.md` = marcos · `GAMEPLAY.md` = comportamento
> verificado (nunca planejamentos). Links entre documentos em vez de duplicação.

**Versão:** 1.1 (2026-11-19) — pipeline consolidado da Character Factory e remoção do piloto legado. Extensões futuras: incrementar a versão e registrar na seção 17.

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

Total do `OrcWarrior`: **291 PNGs** + `factory-manifest.json`. Escala visual recomendada ×1,15 (`recommendedScale` no manifesto). Cubo branco de facing **desligado** em unidades com sprite. Unidades sem perfil visual oficial mantêm o placeholder procedural limpo (cápsula).

## 3. Distinção fundamental: concept art ≠ sprite de produção

- **Concept/reference art** define estilo, proporção, silhueta e paleta.
- **Sprite de produção (game-ready)** é pixel art em resolução nativa, com transparência,
  clusters de pixel limpos, canvas e pivot definidos.
- **Ampliar ou reduzir uma concept art NÃO produz sprite válido** — reescala borra,
  quebra clusters e destrói a leitura de pixel. Toda produção oficial é masterizada em
  `.aseprite` na resolução nativa dentro da `TacticsRPG-CharacterFactory`.

## 4. Padrões visuais

- Canvas corporal padrão **128×128 px** (`Idle`, `Walk`, `Hit`, `Defeat`, `AttackUnarmed`)
  e canvas expandido **256×256 px** com corpo centrado (offset `[64, 64]`) para ataques
  armados em `attack-only-v1`, RGBA com alfa limpo (sem halo).
- **Linha do chão cravada por Custom Pivot (`groundY`):** `y=126` em `128×128` (`pivot=(0.5, 0.015625)`) e `y=190` em `256×256` (`pivot=(0.5, 0.2578125)`), com `SpriteMeshType.FullRect`, garantindo **0 px de deslocamento nos pés** ao trocar entre clipes `128×128` e `256×256`.
- **Identidade consistente** entre todas as vistas e clipes: paleta, equipamento,
  traços (gate 2). Referência de estilo: `ART_DIRECTION.md` §2.
- **Proibido espelhar** (`flipX`): assimetrias de corpo, mão dominante e roupa são parte da identidade.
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

## 7. Padrão de import no Unity (procedure de validação)

Para pacotes da Character Factory (ex.: `OrcWarrior`), usar um `AssetPostprocessor` dedicado
(como `Assets/Scripts/Editor/OrcWarriorTexturePostprocessor.cs`) que aplica automaticamente:

1. `textureType: 8` (`Sprite` / `Single`).
2. `spritePixelsToUnits: 100` · `filterMode: 0` (`Point`) · `mipmapEnabled: false` · `alphaIsTransparency: true`.
3. `textureCompression: Uncompressed` na plataforma Default (`DefaultTexturePlatform`).
4. `SpriteMeshType.FullRect` e Custom Pivot normalizado por dimensão (`128×128` → `(0.5, 0.015625)`, `256×256` → `(0.5, 0.2578125)`).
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

## 10. Como integrar (passo a passo, Presentation)

1. Exportar o pacote aprovado da `TacticsRPG-CharacterFactory` para `Assets/Resources/Characters/<Id>/` (§8) com `factory-manifest.json` e validar hashes/import (§7).
2. Confirmar contagens de clipes e `durationsMs` nas 4 vistas.
3. Registrar o perfil em `UnitVisuals` (predicado/tabela, pivô, `Walk` e variante de ataque).
4. Compilar (0 erros) e rodar a suíte EditMode + PlayMode (§14).
5. Aprovação visual do criador em jogo (Gate 3).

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

1. **Ler** `AGENTS.md`, este arquivo, `CHARACTER_TEMPLATE.md`, `ART_DIRECTION.md` e `GAMEPLAY.md`.
2. **Especificar** o personagem preenchendo `CHARACTER_TEMPLATE.md` (identidade, arquétipo, paleta, silhueta).
3. **Produzir e aprovar** na `TacticsRPG-CharacterFactory` (Gate 1 conceito, Gate 2 consistência entre vistas/clipes, export `factory-manifest.json`).
4. **Importar** no Unity seguindo §7 (postprocessor/metas, GUIDs únicos, conferência de hashes).
5. **Integrar** conforme §10 (registro em `UnitVisuals`).
6. **Testar** com a checklist §14 (EditMode + PlayMode).
7. **Registrar** dossiê em `Docs/Art/Characters/<PERSONAGEM>.md` e aguardar Gate 3 do criador.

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
- 2026-10-19: diretriz weapon-independent obrigatória para personagens novos.
- v1.1 (2026-11-19): adoção oficial da `TacticsRPG-CharacterFactory` com `OrcWarrior` (`orc-v1`,
  `factory-manifest.json`, `UsesGroundPivot` `128×128 ↔ 256×256`, `durationsMs`, `Walk` assimétrico,
  `attack-only-v1`) e remoção completa do `WarriorPilot` e de conceitos descartados.


---

# references/tacticsrpg/Docs/Art/Characters/CHARACTER_TEMPLATE.md

# CHARACTER_TEMPLATE — Especificação de novo personagem

> Preencher este template ao criar um novo personagem. Processo completo e padrões técnicos:
> `../CHARACTER_PIPELINE.md` (v1.1). Linguagem visual: `../../ART_DIRECTION.md`. Exemplo
> preenchido (perfil de referência integrado): `ORC_WARRIOR_MVP.md`.
> **Não implementar nada antes do gate 1 (referência visual aprovada).**

## 1. Identidade

- **CharacterId** (pasta/prefixo de assets, minúsculo): `______`
- **Nome de trabalho:** ______
- **Raça / ancestralidade visual:** ______
- **Classe / arquétipo:** ______
- **Papel:** jogável (time 0) · inimigo · NPC — ______
- **Status:** protótipo técnico · produção final — ______
- **Observação de canônica:** usar o padrão da `TacticsRPG-CharacterFactory` (`OrcWarrior` como referência técnica, sem impor sua anatomia/paleta a outras raças; protagonista é decisão separada — Estágio 8)

## 2. Silhueta e proporções

- Silhueta distinguishing em zoom-out (1 frase): ______
- Proporções: compactas táticas padrão (128×128, ~100 px de altura útil) ·
  variação: ______
- A identidade do personagem e do Job sem arma: roupa, corpo, armadura e postura: ______
- Assets de arma separados e ações que os invocam quando equipados: ______

## 3. Paleta e traços

- Paleta principal (3–5 cores): ______
- Cabelo/couro/metal/capa: ______
- Traços distinguíveis: ______
- Referência visual aprovada (gate 1): `Docs/Art/References/…` — ______

## 4. Vistas direcionais (4 — rótulos de TELA)

| Vista | Arquivo | Status (a fazer / feito / aprovado) |
|---|---|---|
| `front_r` | `<id>/Directions/<prefixo>_dir_front_r.png` | ______ |
| `front_l` | `…front_l.png` | ______ |
| `back_r`  | `…back_r.png` | ______ |
| `back_l`  | `…back_l.png` | ______ |

Regras: rosto nas `front_*`, costas/capa nas `back_*`, `_l/_r` = lado da TELA, **nunca
espelhar**. O corpo (`Idle`, `Walk`, `Hit`, `Defeat`, `AttackUnarmed`) não contém arma;
ataques armados seguem a política `attack-only-v1` ou overlays independentes futuros.
Mapeamento direcional: `UnitView.DirectionIndex` (`DirectionMappingTests`).

## 5. Inventário de animações (`factory-manifest.json` — ver `../CHARACTER_PIPELINE.md` §2/§6)

| Clipe | Quadros/vista | Canvas | Pasta | Status |
|---|---|---|---|---|
| Idle | 5 (ou conforme manifesto) | `128×128` | `Idle/` | ______ |
| Walk | 16 frente / 8 costas (ou simétrico) | `128×128` | `Walk/` | ______ |
| Attack (por variante `attack-only-v1`) | conforme manifesto | `128×128` (desarmado) / `256×256` (armado) | `AttackUnarmed/`, `AttackSwordA/`, `AttackAxe/`… | ______ |
| Hit | 5 (ou conforme manifesto) | `128×128` | `Hit/` | ______ |
| Defeat | 5 (ou conforme manifesto) | `128×128` | `Defeat/` | ______ |

Naming: `<prefix>_<estado>_<vista>_<NN>.png` (`NN` = 00.., sem pular) · pivô no chão (`groundY=126` em `128×128`, `190` em `256×256`, `FullRect`) · sem espelhamento · `durationsMs` no `factory-manifest.json`.

## 6. Local dos assets

- `Assets/Resources/Characters/<CharacterId>/…` (§8 do pipeline) — ______
- Metas com configuração aprovada (Sprite/Single/PPU 100/Point/sem compressão/sem mipmap)? —
  ______

## 7. Tratamento de equipamento

- Arma como asset independente (ID/referência): ______
- Ações em que a arma equipada é invocada e aparece: ______
- Estado de suporte no runtime (atual: overlay dinâmico não implementado): ______
- Encaixe na mão, oclusão e sincronização de animação: ______

## 8. Integração técnica (Presentation)

- Registrado em `UnitVisuals` (seletor + manifesto + `UsesGroundPivot` + `UsesHalfCycleWalkSteps`)? — ______
- Postprocessor de import com `FullRect` e Custom Pivot (`groundY`) configurado? — ______
- Fallback verificado (clipe → direcional → cápsula)? — ______
- Escala visual aplicada (`recommendedScale`, padrão ×1,15)? — ______

## 9. Testes

- Técnica (compilação, EditMode + PlayMode, hashes `factory-manifest.json`): ______
- PlayMode (`../CHARACTER_PIPELINE.md` §14.2): ______
- Data da última validação e por quem: ______

## 10. Aprovação

- Gate 1 (referência): ______ · Gate 2 (consistência): ______ · Gate 3 (final em jogo): ______

## 11. Limitações e pendências conhecidas

- ______

## 12. Histórico

- 2026-__-__ — criação da especificação · ______


---

# references/tacticsrpg/Docs/Art/Characters/ORC_WARRIOR_MVP.md

# Orc Guerreiro (`OrcWarrior` / `orc-v1`) — Registro de Integração MVP

> **Status:** Integrado ao runtime do `TacticsRPG` e validado por testes automatizados (`632/632` EditMode + `2/2` PlayMode em Unity `6000.6.3f1`). Aprovação visual subjetiva final em PlayMode permanece exclusiva do criador.

---

## 1. Origem e Rastreabilidade

- **Pacote canônico (somente leitura na fábrica):** `../TacticsRPG-CharacterFactory/dist/orc-v1/final-candidate-v10/`
- **Destino no Unity:** `Assets/Resources/Characters/OrcWarrior/` (`291` PNGs + `factory-manifest.json`, `292/292` hashes SHA-256 idênticos a `hashes.json`).
- **Política de equipamento:** `attack-only-v1` — todos os clipes corporais (`Idle`, `Walk`, `AttackUnarmed`, `Hit`, `Defeat`) são **desarmados** em `128×128`; apenas os ataques armados (`AttackSwordA`, `AttackSwordB`, `AttackAxe`) exibem a arma em canvas expandido `256×256` (corpo centrado com offset `[64, 64]`).
- **Aposentadoria do piloto legado:** o antigo `Human Warrior Pilot` (`WarriorPilot`, protótipo rudimentar inicial) foi removido do projeto em 2026-11-19. O `OrcWarrior` é hoje o perfil visual ativo de referência vindo da `TacticsRPG-CharacterFactory`; unidades sem perfil visual de fábrica (como `Hero` humano) usam o placeholder procedural limpo e trocam automaticamente para `OrcWarrior` caso adotem a raça `Orc` na Preparação.

---

## 2. Catálogo de Clipes, Canvas, Pivô e Tempos (`factory-manifest.json`)

As 4 vistas seguem `UnitView.DirectionNames` (`back_l`, `back_r`, `front_r`, `front_l`), **sem `flipX`**:

| Clipe | Pasta / Prefixo | Canvas | Pivô Custom (`groundY`) | Quadros / Vista | Durações (`durationsMs`) | Comportamento |
|---|---|---|---|---|---|---|
| `Idle` | `Idle/orc_idle_<dir>_00..04` | `128×128` | `(0.5, 0.015625)` (`y=126`) | `5` | `[400, 450, 500, 450, 400]` (`2200 ms`) | Loop respiratório |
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

- **Importador dedicado:** `Assets/Scripts/Editor/OrcWarriorTexturePostprocessor.cs` aplica `Sprite` `Single`, `PPU = 100`, `FilterMode.Point`, `Uncompressed`, `SpriteMeshType.FullRect` e Custom Pivot por dimensão (`128×128` vs `256×256`).
- **Ancoragem sem pulo de pés (`UnitView.ApplySprite`):** perfis com `UsesGroundPivot == true` posicionam `_spriteHolder.localPosition = (0, -BodyHalfHeight, 0)`, garantindo **0 px de deslocamento vertical** ao alternar entre `128×128` (`Idle`/`Walk`) e `256×256` (`AttackSwordA/B`/`AttackAxe`), mesmo quando a lâmina ultrapassa `y > 190`.
- **Seleção de unidades e variantes (`UnitVisuals.cs` + `BattleSandbox.cs`):**
  - Qualquer unidade não-`Hero` com `RaceId == "orc"` ou nome iniciando por `"Orc"` recebe automaticamente o perfil `OrcWarrior` (escala `1.15f`).
  - Na aba **Sistema** ou pelo atalho **`[F6]`**, o jogador pode alternar em tempo real entre `SwordA`, `SwordB`, `Axe` e `Unarmed` em qualquer unidade `OrcWarrior` ativa.
- **Onde testar imediatamente:**
  1. **`Maps/Proving`** (Fase Principal): já inclui `Orc Vanguarda` jogável no time 0 (com `Machado`, `Corte Pesado` e `Frenesi` prontos) + `Orc` inimigo no time 1.
  2. **`Maps/Playtest_OrcWarrior`**: arena compacta 10×10 focada exclusivamente na checklist de vistas, armas e animações do Orc.


---

# references/tacticsrpg/.agents/skills/character-art-design/SKILL.md

---
name: character-art-design
description: Criar, adaptar, animar e validar personagens 2D em pixel art do TacticsRPG, com análise de reutilização e preparação de integração Unity. Use para arte de personagens e auditoria do pipeline; não para implementar gameplay.
---

# Character Art Design

Trabalhe a partir da raiz do TacticsRPG; caminhos `Docs/` e `Assets/` são relativos à raiz, recursos abaixo são relativos a esta skill. Não dependa de conversas anteriores. Versão 1.0.

## Entrada e contexto

Identifique o modo: **DESIGN**, **GENERATE**, **ADAPT**, **ANIMATE**, **VALIDATE**, **PREPARE_INTEGRATION**, **INTEGRATE** ou **AUDIT**. Combine modos apenas dentro do pedido autorizado.

Leia `AGENTS.md`, `Docs/ART_DIRECTION.md`, `Docs/Art/CHARACTER_PIPELINE.md`, `Docs/Art/Characters/CHARACTER_TEMPLATE.md` e `Docs/Art/Characters/ORC_WARRIOR_MVP.md`. Inspecione `Assets/Resources/Characters/OrcWarrior/Idle/orc_idle_front_r_00.png` (referência visual vigente da integração Orc Guerreiro) se houver visão; senão declare a limitação e use as regras escritas. Consulte [project-contract.md](references/project-contract.md) para localizar fontes e divergências. Reuse auditorias recentes, confirmando arquivos alterados e o código pertinente; não releia todo o projeto em tarefas pequenas.

Raça, Job, cultura, facção, indivíduo, equipamento e forma são eixos separados. Consulte fontes temáticas somente conforme o personagem. Não invente cânone ausente: marque propostas e `TBD`. O `OrcWarrior` define o padrão de qualidade e linguagem pixel art vigente sem impor anatomia, pele verde ou armadura Orc a outras raças/Jobs. Preserve pixel art refinada, proporções táticas compactas sem chibi obrigatório, maturidade, clusters limpos, silhueta legível, materiais e iluminação coerentes. Não promova conceitos A/B a cânone.

## Recursos por modo

- DESIGN / ADAPT: [design-and-reuse.md](references/design-and-reuse.md) e [character-package.md](templates/character-package.md).
- GENERATE: [image-generation-capabilities.md](references/image-generation-capabilities.md) e [generation-prompt.md](templates/generation-prompt.md). Verifique ferramentas reais nesta sessão antes de prometer arquivos.
- ANIMATE / PREPARE_INTEGRATION / INTEGRATE: [production.md](references/production.md).
- VALIDATE / AUDIT: [validation.md](references/validation.md), [validate_character_assets.ps1](scripts/validate_character_assets.ps1) e [review-and-report.md](templates/review-and-report.md).

## Fluxo e gates

1. **Brief:** preencha o pacote com identidade, papel (jogável/inimigo/NPC/invocação), anatomia, silhueta, equipamento, paleta e relação com assets. Use o template canônico; pergunte só por lacunas que bloqueiam a etapa atual.
2. **Reuse Assessment:** classifique cada componente em `REUSE_DIRECT`, `REUSE_ADAPTED`, `REQUIRES_EXTENSION` ou `CREATE_NEW`, com fonte, evidência, adaptações, riscos, dependências, validação e impacto de produção. Dimensões iguais não comprovam compatibilidade.
3. **Conceito:** gere candidatos apenas com capacidade e autorização reais; sem geração, entregue o pacote transferível. Exiba arquivos existentes. **Gate 1: aprovação explícita do conceito pelo criador antes de produção de sprites.** Autorização de gerar não equivale a aprovação artística.
4. **Base:** produza/solicite a primeira vista estática em resolução nativa; valide alfa, clusters, proporções, luz, chão e escala antes de expandir. Não trate redução de conceito como sprite pronto.
5. **Direções:** quatro diagonais desenhadas individualmente, sem espelhamento; preserve mão dominante e assimetrias. Perfil excepcional exige parâmetros próprios e validação, não conformidade automática.
6. **Animações:** siga a ordem do pipeline, com revisão por lote. **Gate 2: aprovação explícita da consistência entre vistas e clipes.** Não produza todos os frames antes de validar a base.
7. **Integração:** PREPARE_INTEGRATION entrega inventário e plano sem alterar Unity. INTEGRATE exige autorização explícita para assets/import/registro e, quando necessária, para a extensão arquitetural cujo escopo deve ser apresentado primeiro. Autorizações já dadas persistem; não solicite novamente. Não altere Core por necessidade visual, nem substitua a arquitetura por Animator/rig/Spine.
8. **Final:** verificações técnicas e PlayMode manual. **Gate 3: aprovação final em jogo pelo criador.** Registre aprovação, defeitos, `NOT_RUN` e pendências; testes não concedem aprovação artística.

## Limites e conclusão

Não instalar dependências, conectar serviços ou usar APIs pagas sem autorização; não solicitar/expor credenciais. Não substituir anchors nem modificar documentos canônicos como efeito colateral. Referências recebem versão e status `approved`, `candidate`, `deprecated` ou `experimental`; somente o criador aprova/substitui.

Entregue somente o modo solicitado: pacote de design, arquivos realmente existentes ou relatório, Reuse Assessment, capacidades verificadas, testes e próximo gate. Diferencie `PASS`, `FAIL`, `WARNING`, `NOT_RUN` e `REQUIRES_HUMAN_REVIEW`. Conclusão de design não significa suporte de runtime ou produção aprovada. Registre recomendações de extensões para etapa futura.


---

# references/tacticsrpg/.agents/skills/character-art-design/references/design-and-reuse.md

# Design, anatomia e reutilização

Rendering universal: clusters intencionais, detalhe controlado, materiais distintos, sombras e luz consistentes com a referência visual vigente (`OrcWarrior` / `orc-v1`), leitura no zoom do jogo. Pele verde, ferro escuro e tecido vinho do `OrcWarrior` são identidade própria desse indivíduo/arquétipo, não paleta ou anatomia de outras raças/Jobs. Declare direção de luz no brief a partir da referência observada; não invente um ângulo canônico numérico.

| Perfil organizacional | Aplicação possível | Validação adicional |
|---|---|---|
| Humanoide padrão | Humano Knight | Baseline humanoide `128×128`; exige registro próprio em `UnitVisuals` |
| Humanoide robusto | Orc/Troll/Anão, conforme brief | Massa, passada, altura, equipamento e clipping (`OrcWarrior` como referência técnica) |
| Humanoide pequeno | Goblin/Gnomo | Escala própria, legibilidade e chão |
| Humanoide grande | Ogro | Canvas, oclusão, footprint e escala |
| Humanoide alado | Harpia | Asas, chão/voo, estados e oclusão |
| Quadrúpede | Fera | Contatos, gait e amplitude |
| Corpo híbrido | Centauro | Torso humano + corpo equino, múltiplos contatos |
| Não humanoide | Criatura distinta | Direção, locomoção e estados próprios |
| Forma transformada | Lobisomem | Pacote por forma, vínculo de identidade e transição |
| Entidade/invocação especial | Espírito/constructo convocado | Material, ancoragem, ciclo de vida e estados |

Perfis são classificação artística inicial, não novas classes C# nem suporte implementado. Não force canvas/altura do humano a todas as anatomias. Humano de referência é validado; cada combinação raça/Job continua exigindo análise. Formas do Lobisomem além de humano/combate são propostas até aprovação.

## Matriz de decisão

| Categoria | Critério com evidência | Exemplos e fronteiras |
|---|---|---|
| A `REUSE_DIRECT` | Sem mudança funcional; confirmar contrato atual | Regras de rendering, templates, fórmula direcional, procedimentos de import, controlador genérico `UnitView` no perfil compatível |
| B `REUSE_ADAPTED` | Compatibilidade demonstrada após adaptação | Pose, gait humanoide, paleta/material, base anatômica e partes de equipamento; justificar anatomia/identidade |
| C `REQUIRES_EXTENSION` | Runtime/processo não atende requisito | Registro multi-personagem, camadas de armas, sockets, transformação, novas ações, tiro sincronizado, voo, montaria, footprint multi-tile |
| D `CREATE_NEW` | Não existe elemento artístico compatível | Rosto, silhueta, anatomia racial distintiva, ornamento cultural original, pose/ciclo não coberto |

Classifique separadamente arte e integração: desenho novo de quadrúpede é D; suporte técnico a seus contatos/estados pode ser C. Não classifique toda anatomia incomum automaticamente como runtime impossível; marque candidato a validação e enumere os requisitos ainda não demonstrados.

No Reuse Assessment, inclua para cada linha: componente, fonte e trecho/asset, categoria, justificativa, adaptações, risco artístico, risco técnico, dependências, status de validação e impacto no trabalho (redução estimada/novo trabalho/migração, sem prometer prazo sem evidência).

Novos personagens ou variantes requerem corpo/rosto/silhueta próprios conforme sua raça e Job; recolorir uma arte existente não basta. Pele, presas, ornamentos, cultura e cores não definidos são propostas a aprovar, não características raciais definitivas. Não confunda afinidade a Job com exclusividade racial.


---

# references/tacticsrpg/.agents/skills/character-art-design/references/production.md

# Produção e integração

Leia o pipeline canônico para detalhes; confirme `UnitVisuals`/`UnitView` antes da integração. Baseline humanoide: PNG RGBA 128×128, altura útil ~100 px, chão y=126 com origem no topo, PPU100, Point, sem mipmaps/halo/compressão prejudicial, escala piloto 1,15. Canvas/altura/escala são referência validada do piloto, não limite universal.

Direções de tela: `front_r`, `front_l`, `back_r`, `back_l`; ordem das tabelas runtime `[back_l, back_r, front_r, front_l]`. Índice `CeilToInt(Repeat(unitYaw-cameraYaw,360)/90)&3`. Preserve Facing ortogonal do Core e yaw real da câmera. Desenhe cada vista; não espelhe automaticamente.

Pasta final autorizada: `Assets/Resources/Characters/<CharacterId>/` seguindo o layout da Character Factory (`factory-manifest.json`, `Idle/`, `Walk/`, `AttackUnarmed/`, variantes `Attack*/`, `Hit/`, `Defeat/`, `Weapons/`). O runtime atual resolve `OrcWarrior` (`RaceId == "orc"` ou nome `Orc*`); novos personagens exigem registro correspondente em `UnitVisuals`.

| Estado | Frames/vista piloto | Avanço |
|---|---:|---|
| Idle | 4 | 0,24 s/frame, loop |
| Walk | 6 | 3/tile, `stepT`, ciclo de 2 tiles |
| Attack | 5 | 0,09 s/frame, override expira |
| Hit | 3 | 0,08 s/frame, golpe que acerta |
| Defeat | 5 | 0,12 s/frame, override não expira; ressalva de módulo no código |

Total 92 animados + 4 direcionais + fallback. Carregador aceita sequências 1–16 por direção, iniciadas em 00 sem lacunas. Variações precisam documentar contagem e timing; Walk permanece 3 frames/tile no código, portanto alterar contagem altera o ciclo, não parametriza automaticamente gait. Novos estados exigem integração.

Ordem: validar base estática -> quatro vistas/fallback -> Idle front_r -> Walk front_r -> outras vistas Idle -> outras vistas Walk -> Attack/Hit/Defeat front_r -> outras vistas combate. Antes de expansão, revisar base; aprovar lotes, não cada frame. Inspeção em jogo de estáticos segue autorização explícita de integração mesmo quando recomendada antes de animações.

Equipamento: registre `embedded` ou `separate`. Corpo sem arma permanente é meta de produção; layers/rig/sockets não existem. Embutir arma é exceção consciente com custo de redesenho de clipes + separar assets + registro/encaixes futuros. Não implemente arquitetura antecipadamente.

Import: `textureType:8`, `spriteMode:1`, `spritePixelsToUnits:100`, `filterMode:0`, `enableMipMap:0`, `alphaIsTransparency:1`. Compressão None no bloco **DefaultTexturePlatform**; não confundir com Standalone/WebGL históricos. Preserve GUID ao corrigir meta existente; não clone GUID. Mudanças de assets/metas exigem autorização para integração.

Plano PREPARE_INTEGRATION deve listar arquivos, perfil, naming, validação, seleção da unidade e extensão mínima do registro, riscos e rollback. Mostre escopo antes de pedir autorização de extensão. Sem Core novo, sem Animator. INTEGRATE executa somente o autorizado, compila/testa e prepara revisão manual.

PlayMode: quatro vistas e giros Q/E, Idle/Walk, trajetória multi-tile sem reinício por tile, zoom-out, chão/desníveis, ataque inclusive vazio, Hit em acerto, derrota, transições, fallback, sombra sem magenta, marcador branco desligado, demais unidades preservadas e undo/snapshots internos conforme política atual. Não restabeleça save livre. Gate 3 permanece humano.


---

# docs/IDLE_ART_STANDARD.md

# Padrão fixo obrigatório de Idle — criação de personagens

Decisão canônica do criador em 2026-10-25. O meio-termo aprovado do Infante de Ferro é o **padrão fixo de design do Idle normal**, obrigatório para a criação de personagens e variantes daqui para frente. Não é referência opcional, ponto de partida livre ou autorização para cada personagem ter seu próprio padrão. Esta definição substitui as orientações anteriores que permitiam variar cadência, amplitude ou contagem por personalidade, roupa ou anatomia a critério do agente.

## Contrato comum obrigatório

- Mesma linguagem de movimento: presença viva e tranquila, respiração contida, cabeça/pescoço ligados naturalmente ao tronco, apoios firmes e assentamento discreto das mãos.
- Mesmas cinco fases/poses principais, no ritmo aprovado: **400 / 450 / 500 / 450 / 400 ms**, total **2200 ms** por ciclo.
- Mesma intensidade visual do meio-termo: **2 px de excursão vertical da cabeça na escala humanoide 128×128**. Em outra resolução, manter amplitude proporcional e a mesma percepção de sutileza, sem aumentar a agitação por gosto do agente.
- Ciclo suave, sem ofegância, balanço excessivo, deslocamento dos pés ou alteração arbitrária de postura. Qualidade de rosto, paleta, materiais e clusters preservada.
- Personagens diferentes devem parecer parte da mesma direção de animação quando vistos juntos. Job, armadura, temperamento e raça não autorizam por si só outro ritmo ou outro estilo de respiração.

Os números de amplitude são aplicados à escala de referência, não às coordenadas absolutas do rosto de todo personagem. **Ajustar o encaixe à anatomia não significa mudar o padrão**: preservar anatomia e identidade próprias, sem copiar a cabeça, o corpo ou a roupa do Infante. A morfologia pode exigir poses correspondentes; não deve gerar um novo estilo de Idle.

## Exceções e anatomias incompatíveis

Se uma anatomia ou estado especial não puder seguir o padrão, registrar o motivo e obter autorização explícita do criador para a exceção antes de produzir outro Idle. O agente não decide sozinho uma exceção por tamanho, personalidade, raça, Job ou preferência estética. A autorização deve identificar personagem/estado, motivo e escopo. Estados especiais como exaustão ou ferimento não substituem silenciosamente o Idle normal.

## Obrigatório na criação e revisão

1. Ler este documento e config/idle-art-standard-v1.json antes de autorar o Idle de um personagem novo ou uma nova versão.
2. Conferir o mestre e o ciclo aprovado, reaproveitar movimento/fontes compatíveis e preservar a identidade individual. Fonte mestre no Aseprite.
3. Produzir e revisar as cinco fases e os tempos fixos; comparar lado a lado com o padrão em tamanho nativo. Validar também início/fim e apresentação conjunta com outros personagens.
4. Registrar revisão do padrão, tempos, amplitude medida, procedência e eventual autorização de exceção no clip/handoff do personagem.
5. Qualquer divergência sem autorização é **fora do padrão**, não uma nova interpretação artística aceitável. Não apresentar como pronto para produção.

Baseline técnica antiga, receita histórica, preferência de modelo generativo ou contagem herdada não têm precedência sobre esta decisão. Ao produzir um novo Idle, alinhar o perfil local ao contrato de cinco fases antes da autoria/exportação e manter evidência dos históricos; não falsificar compatibilidade com o runtime antigo.

Não usar compressão regional do tronco, partes desconexas, colagem de cabeça ou redução de detalhes para simular sutileza. PixelLab pode auxiliar a geração autorizada; acabamento, timing e mestre seguem no Aseprite. Exportação correta não comprova conformidade artística.

## Fontes canônicas e biblioteca

Contrato: config/idle-art-standard-v1.json, ID idle-balanced-v1. Referência aprovada: characters/orc-pixellab-05/source/studies/Idle/clip.json, revisão infante-idle-balanced-v3. Mestre: characters/orc-pixellab-05/source/aseprite/infante-idle-balanced-v3/source/infante-idle-balanced.aseprite. Evidência: characters/orc-pixellab-05/source/creator-approval-idle-balanced-v3.json.

A biblioteca recebe uma cópia atualizada em PADRAO-DE-IDLE.md. O prepare inclui automaticamente documento, contrato e instrução obrigatória no handoff. A comparação das três versões preserva as alternativas como histórico; só o meio-termo é o padrão aprovado.

Não é uma migração automática das artes existentes: suas revisões permanecem preservadas até tarefa explícita de adequação. Este pedido não integra Unity, não produz armas e não concede todos os Gates dos personagens. O próximo trabalho de criação já deve nascer conforme o padrão, sem pedir ao criador que repita essa decisão.


---

# config/idle-art-standard-v1.json

{
  "schemaVersion": 1,
  "date": "2026-10-25",
  "status": "MANDATORY_CREATOR_STANDARD",
  "referenceCharacter": "orc-pixellab-05",
  "referenceClip": "characters/orc-pixellab-05/source/studies/Idle/clip.json",
  "referenceRevision": "infante-idle-balanced-v3",
  "evidence": "characters/orc-pixellab-05/source/creator-approval-idle-balanced-v3.json",
  "referenceMeasurements": {
    "canvas": [
      128,
      128
    ],
    "headExcursionPx": 2,
    "cycleMs": 2200,
    "frames": 5,
    "durationsMs": [
      400,
      450,
      500,
      450,
      400
    ]
  },
  "principles": [
    "Quiet readable presence; not exaggerated effort",
    "Contained coherent breathing; planted feet and natural stable head",
    "Smooth loop and natural cadence",
    "Preserve anatomy, palette, materials and pixel clusters",
    "Aseprite editable master; no regional torso compression or disconnected pasted pieces"
  ],
  "adaptation": "Only fit the same approved motion to the character anatomy and resolution. Do not independently change cadence, phases, intensity or personality of the normal Idle. At 128x128 humanoid scale use the approved 2px head excursion; other scales preserve proportional amplitude. If the anatomy cannot fit the standard, stop and obtain explicit creator exception before producing a different Idle.",
  "scope": "Mandatory normal Idle design for all future character creation and variants. Historical assets are not rewritten automatically; their old parameters are not a new-design precedent. No Unity changes or automatic artistic gates.",
  "id": "idle-balanced-v1",
  "requiredForNewCharacters": true,
  "requiredPlayback": {
    "keyPoses": 5,
    "cycleMs": 2200,
    "durationsMs": [
      400,
      450,
      500,
      450,
      400
    ],
    "headExcursionAt128Px": 2
  },
  "exceptionPolicy": "Explicit creator authorization with reason, scope and evidence recorded; agent preference, Job, armor or personality do not grant an exception.",
  "creatorClarification": "É importante que esteja documentado como padrão fixo na criação de personagens mesmo, pois eu nao quero que cada boneco tenha um padrão de idle diferente"
}

---

# docs/WEAPON_ART_STANDARD.md

# Padrão de arte — armas independentes

Decisão vigente do criador em 2026-10-25: Espada do Recruta e Machado de Milícia são assets separados de uma mão, **visíveis somente no intervalo do ataque**. Idle, Walk, repouso, inspeção, Hit/Defeat e após a ação ficam sem armas. A antiga apresentação armada v1/v2 está superada. Guia atual: [Orc principal — resgate dos ataques](MAIN_ORC_ONE_HANDED_RESCUE.md).

Armas seguem a linguagem visual do jogo: pixel art detalhada, contornos controlados, clusters deliberados, luz coerente, materiais legíveis e contraste compatível com a câmera. Não reduzir a arma a uma forma genérica nem inflar detalhes/ornamentos fora do nível do item. Não há obrigação de copiar paleta, cultura ou design Orc; os itens servirão a várias raças/classes.

## Primeiro lote e referências

### Linguagem do jogo, não uniforme do Orc — esclarecimento do criador, 2026-10-25

Armas são equipamentos do jogo, reutilizáveis entre classes e raças. Não precisam reproduzir a paleta, os adornos, a cultura ou o design da armadura do Orc. Podem ter outras cores, materiais e origens culturais. A coerência exigida é de linguagem visual: escala de pixels, tratamento dos contornos, construção de clusters, luz, contraste e nível de acabamento compatíveis com os personagens e com a câmera do jogo. A referência do Orc serve para comparar esse tratamento; não o transforma em padrão obrigatório de todos os itens. Uma arma deve parecer do mesmo jogo mesmo quando não foi feita culturalmente para aquele personagem.

Reutilização tem dois contratos independentes: identidade visual global do item; e compatibilidade física da empunhadura/movimento com a anatomia do portador. A família de movimento define corpo, tempos, sockets, orientação e oclusão da mão. Trocar por outra espada compatível reutiliza esse movimento, substituindo somente o asset e seu ponto local de pegada. Novas anatomias precisam de bindings próprios; famílias diferentes podem exigir movimentos próprios. Não gerar novamente o corpo a cada modelo de arma.

Os lotes v1 e v2 foram rejeitados pelo criador. Seus testes técnicos não comprovam qualidade artística. Os estudos Pro v2 receberam cores do equipamento atual como experimento de acabamento, não como regra de paleta universal. Armas atuais partem dessas fontes por revisão segura no Aseprite; não repetir o corpo estático com rotação360° ou a palma/dedos genéricos da v2.

- **Espada do Recruta / recruit-sword / Sword**: referência fotográfica enviada pelo criador; lâmina reta de dois gumes com canal central, guarda reta simples, empunhadura de couro castanho costurada e pomo disco. Aço funcional com desgaste contido, sem gemas/magia.
- **Machado de Milícia / militia-axe / Axe**: referência fotográfica enviada pelo criador; cabeça de ferro de um gume, fio curvo, barba curta e olhal/rebite; cabo de madeira curvo com textura e desgaste. Ferramenta/arma de milícia, não machado fantasioso de duas mãos.
- Uma mão para cada arma, direita anatômica neste lote; esquerda livre. As imagens foram observadas na conversa, não foi inventado um arquivo local de fotografia. Não concedem IDs/stats/economia ao Core: são assets visuais de categorias Sword/Axe existentes.

## Produção e fontes

**Revisão vigente:** resgate `main-orc-onehanded-v3`, sem relação com o antigo design Orc V4. O personagem é o Orc principal `orc-v1`. Fontes v1/v2 de equipamento são históricas rejeitadas. Guia e relações de mestres em `docs/MAIN_ORC_ONE_HANDED_RESCUE.md`.

Mestre .aseprite obrigatório. Armas herdam a arte PixelLab Pro v2, com correções de proporção por peças no Aseprite/Lua; não são novas gerações nem desenho manual. Poses podem usar PixelLab autorizado, com retoques, limpeza, timing, oclusão e exportação no Aseprite. PNGs são derivados. O corpo continua independente da arma; composições equipadas são derivados revisáveis.

Assets em assets/weapons/<id>/, com source/rescue-v3/, sprites/rescue-v3/ e weapon.json. Este lote: canvas96×96, PPU100, grip espada(48,66) e machado(36,55). Canvas não é tamanho visível: conteúdo espada72px e machado47px de altura, comparados ao Orc121px. Novos itens declaram dimensões e pegada próprias; não impor96×96 a todas as armas. Mudar personagem, escala ou mão exige revisar bindings por vista/corpo/ação.

## Visibilidade somente durante a ação

Política `attack-only-v1`: nenhum Idle/Walk armado, nenhuma arma carregada/embainhada ou animação de sacar. O equipamento aparece já em pegada de ataque, acompanha a mão em um intervalo contínuo e desaparece ao final; o corpo retorna ao Idle sem arma. O mestre corporal e o Idle fixo aprovado permanecem independentes. O preview deve demonstrar Idle → Attack → Idle com os PNGs reais, além de Walk sem arma.

## Encaixe e qualidade

Registrar por quadro: hash do corpo/arma/partes, mão anatômica, grip inteiro, orientação, profundidade e visibilidade. Ordem weaponBack → body → weaponFront → handFront. Dedos/polegar da própria pose envolvem o cabo, com conexão natural ao punho e antebraço; não basta coincidir âncoras. Revisar corpo inteiro e pegada ampliada, sem luva genérica girada com o item.

O corpo conduz o golpe: quadril, tronco, ombro, cotovelo e punho participam. Espada tem corte controlado e rápido; machado tem preparação/seguimento mais pesados. São perfis separados, reutilizados entre modelos compatíveis da **mesma categoria**, com ponto local de pegada por item. Não gerar animação corporal por nova espada ou forçar um movimento universal para todas as armas. Não criar IK/runtime genérico para resolver este lote.

No primeiro lote, composições 256×256 contêm o corpo 128×128 em offset (64,64), sem escala e sem recorte de arma. PPU100, referência de chão 190. Cada camada, quadro e folha usa o mesmo registro. Esse perfil é uma extensão de assets: não declarar que o pivô/loader Unity de 128 já o suporta. Não fazer trim/rescale automático.

Golpe deve ter preparação, passagem, seguimento e recuperação. A página repete o golpe para revisão, mas o clipe Attack é não repetitivo no gameplay. Marcação de contato é candidata visual, não aplicação de dano. Preservar o padrão fixo de Idle em config/idle-art-standard-v1.json; armas não autorizam outro ritmo de repouso.

## Entrega e integração

Orc principal e fontes vigentes em [`MAIN_ORC_COMBAT_POLISH.md`](MAIN_ORC_COMBAT_POLISH.md), [`MAIN_ORC_ONE_HANDED_RESCUE.md`](MAIN_ORC_ONE_HANDED_RESCUE.md) e [`experiments/main-orc-final-v10/report.md`](../experiments/main-orc-final-v10/report.md). Os lotes armados antigos v1/v2 foram descartados e removidos. O candidato consolidado **`main-orc-final-v10`** cobre as 4 vistas com `Sword` (Arquitetura C comprovada com `recruit-sword` e `faceted-sword-b`) e `Axe` (`militia-axe`). Runtime de equipamento/eventos/pivôs/transições no Unity segue pendente de tarefa autorizada (`runtimeImplemented: false`). Não alterar Core, stats, saves ou Unity sem autorização explícita.


---

# docs/MAIN_ORC_ONE_HANDED_RESCUE.md

# Orc principal — resgate dos ataques de uma mão

Pedido vigente do criador, 2026-10-25. **Candidatas locais entregues para revisão artística.** Este documento substitui a política de armas permanentemente visíveis dos lotes v1/v2. Não confundir a versão do experimento de ataque com o antigo Orc V4: o personagem atual é `characters/orc-v1`, pele Verde Warcraft, identidade selecionada pelo criador para futura integração. V4 está descartada. Pedido original preservado em `experiments/main-orc-weapon-rescue-v3/creator-task.md`.

## A. Produção atual, fontes e auditoria

Conceito atual: `characters/orc-v1/concepts/concept-selected.png`; mestre `source/aseprite/concept-selected.aseprite`. Idle e Walk: `source/studies/<Idle|Walk>/clip.json`, com mestres `source/aseprite/idle-study.aseprite` e `walk-study.aseprite`. Idle5/2,2s é o padrão fixo aprovado; Walk16/1,28s é a locomoção atual. Não foram refeitos para esta tarefa.

Na abertura desta tarefa, o ponteiro equipment-current e a configuração apontavam para `source/equipment-v2/`, mas `character.json.equipmentPreview` ainda apontava para v1. As armas eram `assets/weapons/<recruit-sword|militia-axe>/source/v2/`, PNGs em sprites/v2 e weapon.json correspondente. Essas fontes e o preview foram auditados antes das novas edições. O `reviews.json` desta ficha está vazio: a seleção de identidade pelo criador não concede gates de quatro vistas ou runtime. Os ataques v1 e v2 estão rejeitados artisticamente.

Evidência da auditoria: `experiments/main-orc-weapon-rescue-v3/audit.json`; Git inicial no mesmo diretório; proteção SHA256 de 9669 PNGs/mestres anteriores em protected-art.json. Cópia portátil do preview anterior em previous-review/ e metadados anteriores em before-metadata/. Nenhum reset, limpeza destrutiva ou commit foi feito.

## B. Causas confirmadas

| Área | Constatação e consequência |
|---|---|
| Arma | Machado v2:45×75px de conteúdo para corpo de cerca de121px; cabeça longa/larga e cabo longo prejudicam leitura de uma mão. Espada:26×82px; guarda/cabo merecem proporção de equipamento inicial. |
| Corpo | O pedido de esqueleto v2 move apenas o braço direito e mantém tronco, ombros, quadril e pernas fixos. Isso impede que o corpo conduza o golpe. A estabilização de roupa/pernas também não cria mecânica corporal. |
| Composição | Ângulos pré-escolhidos250→610° completam uma volta. Palma/dedos genéricos rodam com a arma, sem corresponder à anatomia específica de cada pose. Todo o item é rigidamente rotacionado de uma imagem plana; profundidade constante. |
| Movimento | Espada e machado usam o mesmo corpo e relógio1315ms; não distinguem corte rápido de golpe com peso na cabeça do machado. |
| Preview | Os testes anteriores demonstraram igualdade entre PNG e canvas. O navegador não explica os defeitos; a correção precisa ocorrer nas fontes, não por transformações no preview. |
| Continuidade | Handoffs e documentos antigos ainda dizem V4 ativa/896 ativos ou nenhuma seleção. São históricos superados pelo Orc principal atual. Referências a pele cinza/previewv1 na ficha estavam desatualizadas. |

## C. Correções e regra canônica de visibilidade

| Estado | Espada/machado visível |
|---|---|
| Idle, Walk, repouso e inspeção livre | Não |
| Attack | Somente intervalo declarado do golpe |
| Após Attack | Não; retorno ao Idle sem arma |
| Hit e Defeat | Não por padrão |

Sem Idle/Walk armados, animações de sacar/embainhar ou inventário visual. A aparição/desaparição nos limites da ação é intencional; enquanto visível, o item acompanha a mesma mão, sem saltos de grip ou escala. Os lotes antigos armados ficam apenas em histórico claramente identificado.

## Direção da correção

Preservar face, pele, materiais, armadura e identidade atuais. Poses defeituosas não são intocáveis. Preparação, participação de quadril/tronco/ombro, aceleração, contato legível, seguimento e recuperação são obrigatórios. A mão realmente envolve o cabo com polegar/dedos e ligação plausível ao punho; não basta sobrepor âncoras.

Dois perfis pequenos de front_r: **sword-slash** e **axe-chop**. O primeiro privilegia corte controlado rápido; o segundo, preparação e recuperação mais deliberadas com peso na cabeça. Nenhuma rotação360°, IK genérica, rig universal ou corpo novo por item. Outra espada compatível reutiliza sword-slash; outro machado compatível reutiliza axe-chop. Cada item registra ponto local de pegada; cada quadro registra pose, grip, orientação, profundidade e visibilidade.

Armas compartilham a linguagem visual do jogo, sem obrigação de copiar paleta ou ornamentação Orc. Mestres independentes e composições em camadas preservam a possibilidade de troca. Qualquer item incompatível com anatomia, cabo, guarda ou silhueta precisa de adaptação e revisão próprias.

## Revisões seguras de armas

Mestres novos em `assets/weapons/<id>/source/rescue-v3/`, PNGs em sprites/rescue-v3/. Autoria de retoque por Lua **no Aseprite** sobre fontes v2 preservadas, com peças separadas. Na espada, seis linhas centrais da lâmina e quatro do cabo foram retiradas; guarda estreitada independentemente, sem reduzir a largura da empunhadura. No machado, cabeça/barba e comprimento do cabo foram ajustados separadamente, mantendo largura, curva, textura de madeira/couro e tratamento do ferro. Não foi uma redução global do compósito.

Preparação: `tools/prepare-main-orc-rescue.mjs` e `tools/aseprite/prepare-main-orc-rescue.lua`. Referências editáveis de corpo+arma em experiments/main-orc-weapon-rescue-v3/references/. Essas imagens servem para estudar o golpe; não são novos estados de Idle armado.

## Gates e escopo

Somente dois ataques em front_r, sem propagação a outras vistas, Jobs, roupas ou raças. Nenhuma alteração no projeto Unity, `.meta`, Core, stats, inventário ou sistemas de equipamento. Modelo generativo auxilia poses, mas fontes salvas/edição/exportação são Aseprite. Procedência e chamadas reais estão registradas abaixo com os resultados selecionados. Testes técnicos não comprovam naturalidade; aprovação artística final pertence ao criador.

## E. Evidências, exports e mestres atuais

| Perfil | Quadros / duração | Arma visível | Mecânica proposta |
|---|---|---|---|
| `basic.sword-slash` | 8 / 775ms | 1..6, índices começando em0 | Preparação baixa, guarda elevada, tronco/ombro avançam, corte rápido, seguimento e retorno |
| `basic.axe-chop` | 10 / 1130ms | 1..7 | Preparação mais deliberada, cotovelo/ombro armados, descida com peso, seguimento e assentamento |

O machado ocupa47px de altura em vez de75, com cabeça e cabo reduzidos separadamente. A espada ocupa72px em vez de82, com cabo de uma mão, lâmina/canal e pomo preservados. Não há escala por quadro: os dois assets permanecem nativos, scale1, PPU100. O canvas96×96 inclui margem transparente; não é o tamanho aparente da arma.

Mestres em `characters/orc-v1/source/aseprite/onehanded-rescue-v3/`:

- `sword-attack.aseprite`, `sword-body.aseprite`, `sword-hand-front.aseprite`;
- `axe-attack.aseprite`, `axe-body.aseprite`, `axe-hand-front.aseprite`;
- `idle-unarmed.aseprite` e `walk-unarmed.aseprite`, cópias de apresentação registradas, sem alterar os mestres corporais128×128.

PNGs, camadas, folhas, clip.json e profile.json: `characters/orc-v1/source/onehanded-rescue-v3/<Sword|Axe>/Attack/`. Idle/Walk sem arma no mesmo diretório-base. Manifesto: `manifest.json`; ponteiro: `source/equipment-current.json`. Cada perfil tem corpo, dedos, tempos, ângulos, profundidade e visibilidade próprios. A sequência inicia e termina na **pose0 do Idle atual**, exatamente, evitando uma troca para outra pose neutra.

Todos os compósitos usam256×256, corpo nativo128×128 registrado em(64,64), chão de referência190 e PPU100. Sem flip, trim, aumento do corpo ou rotação no navegador. A margem acomoda as armas em arco. A nova roupa não foi congelada sobre um corpo parado; as poses mudam tronco, ombros, quadril e apoio. Solas do pé próximo que atingiram a borda do bruto gerado foram retocadas no Aseprite com o próprio pé aprovado, sem congelar tronco/pernas. Duas limpezas Pro e a limpeza final da guarda/pomo removem armas geradas indevidas da camada corporal.

Os dedos/polegar à frente da empunhadura foram extraídos por contornos da **luva real de cada pose**, sem palma genérica girando com a arma. Camadas: weaponBack → body → weaponFront → handFront. Na preparação há profundidade própria para lâmina/cabeça atrás do corpo, com a região do cabo em primeiro plano. Matching de âncoras não é a avaliação artística; a página mostra os recortes de todas as pegadas.

## Preview e comparação

Abrir `Biblioteca de Arte/Personagens Jogaveis/Orc V1/index.html`. Contém conceito atual, armas separadas, Idle/Walk sem arma, antes/depois por categoria, poses-chave e closes8× da mão. Controles: pausa, reinício, passo por quadro, repetir, velocidade1×/0,5×/0,25×, zoom nativo1×/2×/3× e fundos de contraste.

O modo inicial mostra Idle → Attack → Idle na candidata. “Comparar somente golpes” inicia os ataques antes/depois juntos, mantendo os tempos reais diferentes. Antes é o golpe v2 intacto, claramente rejeitado; não é fonte atual nem parâmetro de qualidade. A v2 portátil completa, incluindo os antigos estados armados, fica em `Biblioteca de Arte/Historico de Entregas/Orc V1 - Armas v2/`, com aviso de superação. Cópias antigas foram movidas de forma reversível para fora das pastas atuais; não houve limpeza recursiva destrutiva.

## D. Reutilização demonstrada

`tools/compose-main-orc-item.mjs` aceita categoria, weapon.json compatível e saída de revisão. Ele lê **os PNGs corporais/dedos já exportados e vinculados aos mestres**, substitui somente o item e seu grip local e compõe no Aseprite. Não gera poses, não acessa PixelLab, não muda seleção de produção e não redesenha o corpo. Valida categoria, mão, PPU e hashes de mestres/exports; arquivos editados exigem nova revisão/exportação.

Exemplo local com um item compatível já cadastrado:

```powershell
node tools/compose-main-orc-item.mjs Sword assets/weapons/recruit-sword/weapon.json reports/minha-revisao-espada
node tools/compose-main-orc-item.mjs Axe assets/weapons/militia-axe/weapon.json reports/minha-revisao-machado
```

Para outra espada/machado compatível, passar seu próprio weapon.json com sprite/master, categoria, hands1, PPU100 e grip inteiro. A anatomia/vista permanece este Orc/front_r. Comprimento, cabeça, guarda e diâmetro do cabo precisam de revisão visual: o contrato não promete encaixe universal.

O teste usa fontes menores **já existentes do lote histórico v1**, de mesma categoria, apenas como substitutos técnicos. Nenhuma arma de produção adicional foi criada. Saídas e metadados em `reports/main-orc-weapon-rescue-v3/reuse/<Sword|Axe>/`. Dezoito quadros recompostos mantêm corpo, dedos e tempos idênticos por SHA256, com novo asset/grip, zero redesenho corporal e zero chamada em nuvem. Os substitutos históricos não são novas aprovações de arte nem direção selecionada.

## Procedência real e custos desta tarefa

Conta Pro confirmada pelo criador; método/modelo não são sinônimos do plano. Registro completo: `experiments/main-orc-weapon-rescue-v3/production-record.json`.

| Operação | Job | Gerações | Destino |
|---|---|---:|---|
| animate_image, servidor sem seletor de modelo | ee7824a2-5107-4eee-8f6b-17766f683b83 | 8 | Rejeitada: estocada e lâmina variável |
| Skeleton V3, corpo inteiro / espada | a24e803e-5fb7-44e6-b357-82455d0bc6fa | 3 | Poses0/1/3/4/5/6, com acabamento; poses2/7 não selecionadas |
| Pro Flash inpaint / recuperação | 9150a6bb-758c-4a8a-9be2-fd34b38c361f | 6 | Remove lâmina sobre roupa/quadril |
| Pro Flash inpaint / passagem | 5916387f-266d-4bf6-b628-e31fb1857972 | 6 | Remove lâmina/guarda/pomo protegendo mão |
| Skeleton V3, corpo inteiro / golpe pesado | 508388e5-5ef9-4830-b11a-46aec2c6bdff | 3 | Oito poses usadas; base final substituída pelo Idle aprovado |

**Total cobrado:26 gerações**, incluindo8 do estudo rejeitado. Não houve nova geração das armas nem nova estimativa de esqueleto: a estimativa anterior do mesmo Orc foi reutilizada após verificar igualdade SHA256 da imagem. Um pedido inicial de texto acima do limite1000 caracteres foi recusado antes de criar job, sem cobrança reportada. A solicitação livre de animação de machado foi preparada, mas não enviada.

O guia de articulações é dado de autoria para PixelLab, não rig/IK implementado no runtime. Nenhum pixel de outro Orc ou V4 condiciona o personagem. Produção generativa em nuvem e acabamento por Lua no Aseprite estão identificados; não chamar isso de desenho manual ou geração inteligente interna do Aseprite. Python/Node apenas organizam, verificam e apresentam os resultados. As chamadas/rasters brutos e máscaras permanecem no experimento, sem credenciais.

## F. Validação executada e avaliação artística

`reports/main-orc-weapon-rescue-v3/check.json` documenta:

- 77 quadros comparados contra10 mestres: corpo independente, dedos, compósitos, bases e itens;
- 18 reconstruções exatas de camadas, visibilidade contínua dos equipamentos somente nos intervalos, grips sobre cabo/mão, dedos da própria pose e nenhum corte nas bordas do canvas;
- 21 quadros de Idle/Walk iguais aos originais nativos, com arma ausente; início/fim dos ataques iguais à pose neutra do Idle;
- 18 substituições de item com corpo/dedos/tempo preservados;
- 9669 PNGs/mestres anteriores protegidos por hash, sem alterações;
- duas limpezas Pro preservando os pixels visíveis não mascarados;
- 63 comparações RGBA dos players, abertura file://, layout móvel, zero erro JavaScript, reprodução1× e0,25× amostrada em capturas temporais, retorno ao Idle sem arma.

A revisão visual do agente incluiu poses nativas, apresentação2×, pegadas ampliadas e capturas da reprodução normal/lenta. Um resíduo de guarda/pomo na recuperação foi encontrado **depois do primeiro PASS técnico** e removido no Aseprite, demonstrando por que os testes não bastam. Não foi realizada revisão artística independente. O criador continua sendo a autoridade final; nenhuma aprovação/Gate foi registrada.

Suíte geral: `node --test --test-concurrency=1`, **14/14 PASS**. A execução paralela inicial teve13/14 e um EPERM do Windows ao renomear um build temporário do teste Aseprite, com evidência em `tmp/aseprite/test-editor-d70e8f508a-normal-0w4onG/failure.json`. A repetição sequencial passou sem alterar o bridge/exportador; a causa específica da contenção não foi confirmada. As exportações reais das candidatas passaram. Biblioteca geral: nove Orcs,18 clipes,162 comparações RGBA,431 links locais e ideias únicas separadas, PASS.

Limites: uma vista, poses discretas de pixel art e estudo local. Qualidade do peso, pegada, transição e leitura tática ainda requer avaliação do criador. Nenhum teste prova naturalidade, nenhuma arma compatível desconhecida foi automaticamente aprovada, e o jogo ainda não consome estes overlays/tempos. Próximo passo: revisão dos dois golpes nesta página antes de propagar ou solicitar integração.

## G. Documentação, reconstrução, segurança e Git

Reexportação dos mestres salvos: `node src/cli.mjs editor-export --manifest experiments/main-orc-weapon-rescue-v3/editor.json`. Arte editada precisa de fork/revisão e manifesto atualizado; não ignorar hashes ou reaplicar receitas sobre trabalho manual. O bloqueio authored-master-lock.json impede que o compositor sobrescreva mestres alterados desde a última autoria. `editor-fork` continua sendo a rota para preservar a fonte antes de retoques.

A receita de autoria, quando as fontes permanecem intactas, usa `tools/prepare-main-orc-profiles.mjs`, `tools/compose-main-orc-rescue.mjs` e `tools/finalize-main-orc-rescue.mjs`. Não faz chamadas PixelLab: usa os brutos já baixados e as decisões/máscaras preservadas. `tools/build-main-orc-rescue-review.py` atualiza a biblioteca; `tools/check-main-orc-rescue.py` verifica a entrega. `tools/build-art-library.py` mantém a entrada geral de todos os Orcs.

Alterações relevantes: guia atual, padrão de armas, AGENTS/handoff, identidade/workflow/roadmap, política de equipamento, ponteiros/manifests e ferramentas locais de autoria/composição/revisão. Exportadores históricos v1/v2 foram bloqueados para não reativar a apresentação armada ou sobrescrever a revisão atual. O prepare carrega também este guia. Fontes antigas e outras roupas/raças/ideias permanecem preservadas.

Git inicial e resumo em `experiments/main-orc-weapon-rescue-v3/initial-git-status.txt` e `git-summary.json`. A árvore já estava suja; diff contraHEAD inclui trabalho anterior e não é apresentado como se fosse todo desta tarefa. Nenhum commit, reset ou stash foi feito. Nenhum arquivo do projeto Unity irmão foi alterado.
