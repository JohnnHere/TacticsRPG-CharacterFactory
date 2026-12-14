# Instrucoes da fabrica

# TacticsRPG Character Factory — instruções para agentes

## Antes de responder a qualquer prompt

**Recuperação automática da [memória de produção](docs/PRODUCTION_MEMORY.md).** Antes de iniciar uma ficha, execute `node src/cli.mjs context --race <raça> --job <Job>`. Para retomar, revisar, exportar ou avaliar promoção, execute `node src/cli.mjs production-resume --character <id>` e selecione `--version` quando necessário. Consulte as fontes indicadas, o último gate válido, as decisões, as exceções e os aprendizados pertinentes. O histórico de conversa e o contexto salvo no handoff podem estar desatualizados. Não gere arte para responder consultas documentais.

Antes da operação, confronte o pedido com o contexto e use `conflict-check --operation <operação>`. Declare desvios visuais com `--deviation` e `--change`. O agente identifica conflitos em linguagem natural e deve aplicar a regra abaixo mesmo quando a CLI não os reconhecer. Só use `exception-record` após resposta explícita. Registre os novos fatos, hipóteses, rejeições, correções e pendências com `memory-add`, referenciando evidências locais. Mantenha aprovações em seus contratos próprios. Não grave memória em pacotes congelados.

Considere o [fluxo permanente da Character Factory com o Pixel Here](docs/PIXEL_HERE_WORKFLOW.md). A fábrica conduz a produção e mantém o contexto do jogo. Use o MCP global pixel-here para o motor, Blender em segundo plano e acabamento. Consulte o fluxo completo antes de criar, revisar, retomar ou integrar arte. Perguntas e tarefas documentais não disparam geração.

**Conflito com guardrail** — antes de executar, compare o pedido com estas regras, o fluxo, as decisões registradas e os gates do personagem. Se o pedido atropelar uma regra, suspenda a parte conflitante, cite a regra e a fonte, explique a consequência concreta, ofereça o caminho compatível e pergunte explicitamente se o criador confirma aquela exceção. Aguarde a resposta. A solicitação inicial, o silêncio e a pressa não são confirmação. Continue o trabalho independente seguro. Não peça nova confirmação de uma exceção já confirmada para o mesmo escopo.

Limite a exceção ao personagem, versão e etapa autorizados. Registre decisão, data e escopo no histórico da fábrica. Não altere a regra global, falsifique validações ou presuma aceite artístico, autorização de treino ou promoção. Se houver impedimento técnico, informe o limite e proponha uma rota viável. Nunca use a instância Antigravity 4 (A4), inclusive em recuperação de cota.

> Estado vigente (2026-12-02 · **`orc-v1.guardrails-v11`** — âncora congelada por hash):
> - `manifestSha256 = 0fb5f8ff4b7925f0dcd2e86efd93dde39acefa60f736639d73b8e663d352e77f`
> - `packageTreeSha256 = e2a4a55cc2bf00e21369f2988c5b5bd5203d886fb6dd83d25e4c3e27861c426e` (`292` arquivos = `291` PNGs + `factory-manifest.json`, `32` clipes runtime, idênticos em `dist/orc-v1/guardrails-v11/` e `../TacticsRPG/Assets/Resources/Characters/OrcWarrior/`).
> - **Governança separada:** aprovação de **referência de estilo visual** (`CREATOR_APPROVED` em 2026-12-02, única âncora de personagem aprovada para estilo) registrada em `config/frozen-anchors.json`, `config/golden-lineup.json` e `../TacticsRPG/Assets/Art/Quarantine/promoted-packages.json` separadamente de **Gate 3 PlayMode** (`PENDING_CREATOR`). Estados históricos `complete-v1`, `rear-recovery-v2` e `final-candidate-v10` permanecem preservados.
> - **Perfil ativo padrão (`factory-manifest-v1`):** `new`, `outfit`, `prepare`, `validate`, `review`, `export` e `stage-quarantine` operam no contrato ativo; fixtures legadas de 97 slots requerem `--profile legacy`.

**Revisão de conceitos externos.** Consulte [funções das referências e comparação C01/C02](docs/PIXEL_HERE_WORKFLOW.md#conceito-com-acabamento-externo). Confira o prompt efetivo e compare o bruto com a âncora, a anatomia disponível e o guia antes de recomendar aceite. Preserve o gate do criador.

## Identidade ativa e acervo atual

**[Biblioteca de pares V1](docs/TRAINING_PAIRS.md).** Ao receber guias, registre os vínculos explícitos em `characters/<id>/source/training-pairs.json` e preserve os passes antes de substituir arquivos. Use `pairs-capture --id <id>` para rotas externas à CLI e `pairs-report` antes da revisão. Confira orientação, articulações, máscara, transformação, escala e chão. Um conceito bruto não equivale a um quadro final. Ausência de guia confiável impede formar um par. A curadoria separa aceite artístico, verificação geométrica, direitos e autorização específica de treino. Captura e exportação local nunca autorizam ingestão ou treino.

**Homologação MCP V2.** Siga a [matriz de suporte e limites](docs/PIXEL_HERE_QUALIFICATION.md). Descubra as capacidades em cada sessão. Resolva o perfil artístico antes do rig, valide os contratos adequados e inspecione os quadros distintos antes do acabamento. Em todo clipe execute `audit_animation_consistency` com tempos reais e referências, preserve as incertezas e gere o relatório temporal. Compare com a auditoria de imagem e o mestre reaberto. Verifique ação, durações e hashes do bundle contra o manifesto da fábrica. Um job concluído ou PASS temporal isolado não concede aceite. O rig V2 continua experimental.

**[Perfis de identidade V2](docs/STYLE_PROFILES_V2.md).** Consulte `styleProfiles` na memória e resolva a seleção disponível com `node src/cli.mjs style-profile --race Orc --job Archer` ou `--character <id>`. Separe regras do universo, raça, Job e indivíduo. O perfil é candidato e não ativa receita. A paleta de 27 tons é referência do Idle, sem obrigação de usar todas as cores. Não use o modo de referência exata como padrão de produção. Se houver conflito de herança, preserve o contrato superior e aplique a regra de consulta ao criador.

- **Única âncora de estilo aprovada:** **`orc-v1.guardrails-v11` (Verde Warcraft / `OrcWarrior`)** em `dist/orc-v1/guardrails-v11/` e `../TacticsRPG/Assets/Resources/Characters/OrcWarrior/`. Não alterar seus 292 arquivos nem `.meta`/GUIDs.
- **Mestres históricos V10 (`characters/orc-v1/source/aseprite/final-candidate-v10/`):** preservados intactos; avaliação empírica em `reports/v10-master-reuse-evaluation.json` comprovou que reconstruir V11 a partir de V10 preserva estrutura de 4 camadas mas diverge em 10/14 frames (`106 px`) da V11 instalada, motivo pelo qual V11 segue congelada e todo trabalho novo exige `.aseprite` editável com camadas e durações reais.
- **Candidatos Nível 3 bloqueados como âncora/receita:** `orc-pixellab-01`, `02`, `06`, `08`, `09` (`docs/ART_LIBRARY_NOTES.json`, bloqueados em `outfit`, `recipe-save`, `import --ref`, `prepare` e `CharacterPromotionGate.cs`).

## Regras obrigatórias de produção e arte

**Aviso de padrão Orc.** Antes de criar, revisar ou retomar um Orc, consulte o [padrão visual recomendado](docs/ORC_VISUAL_STANDARD.md). Parta dos 27 tons do Idle V11, pele verde oliva, porte robusto adulto e cabeça careca. Se o criador pedir uma variação fora do padrão, explique o desvio e pergunte se deseja continuar. Aguarde confirmação apenas para a variação, registre a escolha e respeite o escopo já confirmado. A recomendação não cria reprovação técnica. Guardrails obrigatórios continuam vigentes.

**Personalizações individuais · decisão de 13/12/2026.** Só adicionar penteados, coques, cicatrizes, entalhes, tatuagens, pinturas ou adornos pessoais quando o criador os pedir explicitamente. Preservar o corpo base e distinguir o Job pela postura, pelos materiais e pelo vestuário funcional. A referência de movimento não autoriza copiar seus detalhes individuais. O OrcBrawler é careca em todas as vistas e no retrato. A faixa de tecido existente integra o figurino.

- **Guardrails de unicidade visual (obrigatório):** siga [`references/tacticsrpg/Docs/Art/VISUAL_GUARDRAILS.md`](references/tacticsrpg/Docs/Art/VISUAL_GUARDRAILS.md), [`VISUAL_GUARDRAILS_EXTENDED_DOMAINS.md`](references/tacticsrpg/Docs/Art/VISUAL_GUARDRAILS_EXTENDED_DOMAINS.md) e [`AUDITORIA_ANTI_AI_SLOP_PERSONAGENS.md`](references/tacticsrpg/Docs/Art/AUDITORIA_ANTI_AI_SLOP_PERSONAGENS.md). Use [`config/master-materials.gpl`](config/master-materials.gpl) / `.json`, [`config/golden-lineup.json`](config/golden-lineup.json), `node src/cli.mjs guardrails-check --mode strict` (`0 FAIL`; casos ambíguos emitem `REQUIRES_ARTISTIC_REVIEW`) e `node src/cli.mjs lineup` (silhueta preta 1×, valores em cinza 1×, cor vs âncora e candidato mais próximo, `identityProof1x`).
- **Arquitetura obrigatória para criação/ampliação de classes e raças — Caminho B (Manequim 3D Headless Invisível → Verniz Pixel Art 2D `128×128`, agnóstico de ferramenta):** toda criação ou expansão de classes (`63` Jobs) e raças (`28` raças) animadas nasce de **chassi/esqueleto 3D invisível em background (headless, ex.: Blender CLI)** para resolver anatomia (`5,0–5,5` cabeças / perfil corporal), as 4 câmeras diagonais reais (`front_r`, `front_l`, `back_r`, `back_l`, pitch `35°–40°`, zero `flipX`), iluminação fixa topo-esquerda `~45°` em degraus chapados (cel/toon stepped, nunca degradê 3D liso), ancoragem em `groundY`, separação de camadas (`weaponBack -> body -> weaponFront -> handFront`) e rotação 3D genuína (`Walk`, ataques com torque de tronco e queda `Defeat` de bruços no solo). Esse princípio vale **independentemente da ferramenta 2D usada** (`Pixel Here`, `PixelLab`, Aseprite autônomo ou qualquer ferramenta futura), entrando a ferramenta 2D + `.aseprite` como verniz e masterização Pixel Art nativa. **Proibido:** animar personagens `128×128` por recorte 2D de PNG estático (`2D cutout` / "boneco de papelão"), esticar bases de baixa resolução (`~48–64 px`, tipo Wesnoth/LPC) para `128×128`, entregar render 3D cru "anos 90" sem clusterização/contorno `#0C0F12` 1 px, ou gerar lotes completos sem aprovar antes o **Gate Cirúrgico de 2 Quadros (`1 Idle` + `1 giro/queda 3D`) lado a lado com `OrcWarrior`**.
- **Aseprite é a fonte mestre editável obrigatória (todas as rotas: `pixel-here+aseprite`, `pixellab+aseprite` e `aseprite-only`):** toda autoria, retoque, montagem e exportação ocorrem no Aseprite (`F:/SteamLibrary/steamapps/common/Aseprite/Aseprite.exe` ou `config/aseprite.local.json`, `--batch --noinapp`, perfil em `tmp/aseprite-batch-profile`). `compose` Node legado é proibido na produção ativa. Campos de proveniência não expostos pela ferramenta são registrados como `"UNAVAILABLE"` literal. Validar mestres com `node src/cli.mjs master-check`.
- **Política `attack-only-v1` e armas independentes:** corpo sem arma em `Idle`, `Walk`, `AttackUnarmed`, `Hit`, `Defeat`. Armas em 4 camadas reais (`weaponBack -> body -> weaponFront -> handFront`), visíveis somente em `visibleInterval`, verificadas com `--layers-off`.
- **Padrão fixo de Idle (`idle-balanced-v1`):** 5 fases `400/450/500/450/400 ms` (`2200 ms`), ~`2 px` na cabeça em `128×128`.
- **Calibração da Tríade (`5,0–5,5` cabeças + perfis corporais):** categorias `PENDING_CALIBRATION` (`Humanoide médio`, `Pequeno`) autorizam **1 piloto de calibração** (`--calibration-pilot`) e bloqueiam produção em lote até aprovação da âncora da categoria.
- **Progressão escalonada (para na primeira quebra):** `concept → gate cirúrgico 2 quadros (1 Idle + 1 ação 3D vs OrcWarrior via Caminho B) → base (1 imagem nativa basta) → directions (4 vistas) → representative (1×) → animation → consistency → export → stage-quarantine → Unity Quarantine → Promoção`.
- **Taxonomia obrigatória de status:** `TECHNICALLY_COMPLETE`, `VISUAL_REVIEW_REQUIRED`, `ARTISTIC_REVISION_REQUIRED`, `CREATOR_APPROVED`. Aprovação artística e Gate 3 pertencem exclusivamente ao criador.

## Hierarquia, fluxo e fronteira Unity

- **Fronteira dos repositórios:** esta pasta é a fábrica local do projeto irmão `../TacticsRPG`. O snapshot em `references/tacticsrpg/` é somente leitura (conferir via `node src/cli.mjs doctor`). Todo pacote novo entra exclusivamente via `stage-quarantine` → `../TacticsRPG/Assets/Art/Quarantine/<Id>/` → inspeção isolada (`QuarantinePreviewHarness.cs`) → decisão 6/6 + Gate 3 em `promoted-packages.json` (`CharacterPromotionGate.cs`).
- **Comandos principais:** `doctor`, `editor-check`, `master-check`, `new`, `outfit`, `prepare`, `import`, `preview`, `validate`, `guardrails-check`, `lineup`, `review`, `export`, `stage-quarantine`, `sync`. Nunca chamar geração paga nem aprovar arte pelo criador.

**Vãos internos.** Antes do aceite de sprites, aplique [a verificação de fundo preso](docs/PIXEL_HERE_WORKFLOW.md#fundo-preso-em-vãos-internos). Inspecione alertas `enclosed-matte` sobre fundos contrastantes. Corrija somente resíduos confirmados no mestre e valide o alfa após reabrir. Preserve os materiais legítimos e os passes históricos.

**Padronização de poses.** Na revisão de Defeat, confira a [projeção por vista e os apoios](docs/PIXEL_HERE_WORKFLOW.md#projeção-da-queda-e-anatomia-da-cabeça). Compare botas, quadril, ombros, cabeça e mãos na mesma direção da V11, em 1× e zoom inteiro. Uma queda de perfil em lugar de uma diagonal exige revisão mesmo quando altura e chão passam. Confira a cabeça careca e a continuidade da faixa nos movimentos do Brawler.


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
    "legacyFixtureOnly": true,
    "note": "Fixture legado de exportacao simples 128x128 (97 slots, mantido para compatibilidade da suite factory.test.mjs). Producao ativa usa activeProductionProfile (factory-manifest.json v1)."
  },
  "activeProductionProfile": {
    "manifestSchema": "factory-manifest.json v1",
    "idleStandard": "idle-balanced-v1",
    "visibilityPolicy": "attack-only-v1",
    "bodyCanvas": [
      128,
      128
    ],
    "bodyGroundY": 126,
    "bodyPivotNormalized": [
      0.5,
      0.015625
    ],
    "armedCanvas": [
      256,
      256
    ],
    "armedGroundY": 190,
    "armedPivotNormalized": [
      0.5,
      0.2578125
    ],
    "weaponIconCanvas": [
      96,
      96
    ],
    "ppu": 100,
    "recommendedScale": 1.15,
    "meshType": "FullRect",
    "idleDurationsMs": [
      400,
      450,
      500,
      450,
      400
    ],
    "guardrailsContract": "references/tacticsrpg/Docs/Art/VISUAL_GUARDRAILS.md",
    "masterPalette": "config/master-materials.gpl",
    "goldenLineup": "config/golden-lineup.json"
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

Official visual and integration reference (**`OrcWarrior` / `orc-v1.guardrails-v11`**, Warrior class — **sole character visual reference anchor approved by the creator**):

![Orc Warrior Official Reference](../Assets/Resources/Characters/OrcWarrior/Idle/orc_idle_front_r_00.png)

Reference files:
- `Assets/Resources/Characters/OrcWarrior/Idle/orc_idle_front_r_00.png` (frozen package `orc-v1.guardrails-v11`: `291` PNGs across `32` manifest clips + `factory-manifest.json`, SHA-256 `0fb5f8ff4b7925f0dcd2e86efd93dde39acefa60f736639d73b8e663d352e77f`, governed by `Assets/Art/Quarantine/promoted-packages.json`)
- `Docs/Art/VISUAL_GUARDRAILS.md` (closed technical rules) and `Docs/Art/Characters/ORC_WARRIOR_MVP.md` (separate style-reference scope vs V11 Gate 3 PlayMode status)

This character integration (`Orc` race + `Warrior` class) is the project's **sole approved character style anchor**, superseding the retired legacy `Human Warrior Pilot` (`character_style_anchor_v1.png` was removed). Style-reference approval is tracked separately from V11 PlayMode Gate 3 sign-off (which remains `PENDING_CREATOR`).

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
- **5.0–5.5 heads** for standard adult humanoids (head `19–23 px`), compact tactical silhouette without chibi (`≤ 3.5` heads forbidden) and without realistic full-human (`≥ 6.5` heads forbidden).
- **4.0–4.5 heads** reserved strictly for `Pequeno` races (`Goblin`, `Gnomo`).
- Standing height targets in `128×128` (`groundY = 126`, per `Docs/Art/VISUAL_GUARDRAILS.md` and `Docs/GameDesign/RACES.md` body profiles):
  - **Pequeno** (`Goblin`, `Gnomo`): `84–96 px`
  - **Anão** (compact/broad): `96–104 px`
  - **Humanoide médio** (`Humano`, `Elfos`, `Vampiro`, `Sátiro`): `106–114 px`
  - **Robusto** (`Orc`, `Troll`, `Minotauro`): `116–122 px`
  - **Grande** (`Ogro`, `Constructo`): `122–125 px` (or explicit expanded-canvas profile)

### 5.2 Face Design
- faces should look expressive and readable
- avoid excessively childish or baby-faced characters unless intentional
- default style should lean slightly mature or young-adult
- facial features should remain simple and readable in sprite scale

### 5.3 Silhouette
- each class must remain identifiable by the character's body, clothing, armor, and stance
- weapons are separate assets; when an action invokes an equipped weapon, its silhouette reinforces the role without being baked into the character sprite
- readability at gameplay scale (1×) is mandatory

### 5.4 Pixel Rendering
- handcrafted-looking pixel art with **continuous 1px dark outer outline (`#020203`–`#0C0F12`)** and dark 1px interior material separation
- fixed screen-space directional lighting from **top-left ~45°** across all 4 views (never mirrored)
- clean clusters (`≥ 2×2 px` on major forms), binary transparency (`0`/`255`), zero anti-aliasing
- controlled detail density (`24–48` shared colors per character; never bloat or add noise just to hit a number)
- avoid muddy or noisy rendering, pillow shading, smooth vector gradients, painterly softness, or blur

### 5.5 Materials
Finish rules apply universally across the game while specific hues/materials vary per character sheet (`config/master-materials.gpl` / `VISUAL_GUARDRAILS.md`):
- **Metals (Armor / Weapons):** forged, functional, subtly weathered metals (dark iron, forged steel, or character-specific alloys declared on the sheet) with tight specular highlights (`1–3 px`); avoid chrome/mobile-RPG mirror gloss or smooth vector gradients.
- **Cloth:** matte woven fabrics in `3–4` tonal steps with readable cape/tunic silhouettes and controlled low-to-medium saturation (`avg 0.20–0.42`).
- **Leather & Wood:** muted matte warm browns (`3–5` steps) for straps, belts, grips, and boots defining equipment hierarchy.
- **Gold / Bronze / Magic Accents:** restrained and functional, capped at `≤ 10%` of sprite area unless explicitly justified on the character brief.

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

For the full technical process (directional views, manifest-enumerated clips, editable `.aseprite` masters, mandatory entry through `Assets/Art/Quarantine/<Id>/`, Unity import standards, Presentation integration, testing and approval gates), follow **`Docs/Art/CHARACTER_PIPELINE.md` v1.3** and **`Docs/Art/VISUAL_GUARDRAILS.md`** (spec template: `Docs/Art/Characters/CHARACTER_TEMPLATE.md`). Principles that carry over from this document: compact `5.0–5.5` head proportions, 1× silhouette-first identity, and **weapon-independent character body art** (plus `attack-only-v1` weapon attack variants until dynamic overlays exist).

### 10.1 Architectural Foundation for Race & Job Expansion (Path B — Tool-Agnostic Headless 3D Chassis → 2D Pixel Art)

Creating and expanding animated characters across the target **28 races** and **63 Jobs** follows **Path B (`Caminho B` in `CHARACTER_PIPELINE.md` §3.1 and `VISUAL_GUARDRAILS.md` §2/§3.2)**, **regardless of whether the 2D generation/finishing stage uses `Pixel Here`, `PixelLab`, standalone `Aseprite`, or any future asset tool**:
- **Invisible Headless 3D Stage (Anatomy, Perspective, Light & Motion):** an off-screen 3D articulated mannequin/rig solves racial proportions (`5.0–5.5` heads / body profiles), true 4-camera elevated diagonal views (`front_r`, `front_l`, `back_r`, `back_l` at `35°–40°` pitch, zero `flipX`), fixed `~45°` screen-space top-left stepped toon lighting, exact `groundY` foot lock, weapon layer separation (`weaponBack → body → weaponFront → handFront`), and genuine 3D rotational motion (stride, torso torque in strikes, volumetric prone `Defeat` collapse).
- **Native `128×128` (`256×256` armed) 2D Pixel-Art Finish (`.aseprite` master):** the 3D pass never ships as raw smooth "90s pre-rendered 3D"; the chosen 2D tool + `.aseprite` master convert it into crisp handcrafted-style pixel art (`#0C0F12` 1px outer outline, `≥ 2×2` clusters, binary alpha `0/255`, locked `24–48` color ramps).
- **Hard Guardrails:** slicing static 2D PNGs into paper-doll cutouts (`2D cutout` animation) for 3D combat/collapse actions and upscaling tiny `~48–64 px` sprites up to `128×128` are forbidden. Every new race, Job, or pipeline iteration must pass a **2-Frame Surgical Gate (`1 Idle` + `1 dynamic 3D rotation/collapse frame`) side-by-side against `OrcWarrior`** before full batch generation.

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

Production update (2026-12-10): Established **Path B (`Caminho B` — headless 3D mannequin/skeleton chassis → tool-agnostic native `128×128` 2D pixel-art finish + `.aseprite` master, with mandatory 2-frame surgical validation vs `OrcWarrior` before batch production)** as the permanent architectural rule for creating and expanding races and Jobs across `Pixel Here`, `PixelLab`, standalone `Aseprite`, or any future tool (`CHARACTER_PIPELINE.md` v1.3, `VISUAL_GUARDRAILS.md`).

Production update (2026-12-02): Aseprite is the master tool for artistic production in the sibling `TacticsRPG-CharacterFactory` repository (for both `PixelLab + Aseprite` and standalone `Aseprite`). The legacy `Human Warrior Pilot` (`WarriorPilot`) was removed. **`OrcWarrior` (`orc-v1.guardrails-v11`, `32` manifest clips / `291` PNGs, frozen by hash)** is the sole creator-approved character visual style anchor (style-reference scope `CREATOR_APPROVED`; V11 Gate 3 PlayMode `PENDING_CREATOR` — see [Orc Warrior MVP](Art/Characters/ORC_WARRIOR_MVP.md) and [VISUAL_GUARDRAILS.md](Art/VISUAL_GUARDRAILS.md)), alongside the [Proving Grounds HD-2D scenario](Art/PROVING_GROUNDS_SCENARIO.md). Every new package enters via `Assets/Art/Quarantine/<Id>/` before promotion to `Assets/Resources/`.

Current active visual reference:
- `Assets/Resources/Characters/OrcWarrior/` (`orc-v1.guardrails-v11`, `OrcWarrior` — frozen anchor)

Future revisions may add:
- additional approved references for other archetypes and races
- enemy-specific references
- monster references
- environment references


---

# references/tacticsrpg/Docs/Art/VISUAL_GUARDRAILS.md

# VISUAL GUARDRAILS — TacticsRPG & Character Factory

> **Escopo:** Controle de unicidade visual entre o jogo principal (`TacticsRPG`, Unity URP 2.5D/HD-2D) e a fábrica irmã (`../TacticsRPG-CharacterFactory`, chassi 3D headless invisível + verniz Pixel Art 2D agnóstico de ferramenta [`Pixel Here` / `PixelLab` / Aseprite] + `.aseprite` mestre).  
> **Âncora ativa congelada por hash (`GOLDEN_LINEUP` base):** `OrcWarrior` (`orc-v1.guardrails-v11`, `Assets/Resources/Characters/OrcWarrior/`, `manifestSha256: 0fb5f8ff4b7925f0dcd2e86efd93dde39acefa60f736639d73b8e663d352e77f`, **única âncora de personagem aprovada pelo criador como referência de estilo visual**; Gate 3 PlayMode da V11 permanece `PENDING_CREATOR`), `05 - Infante de Ferro` (referência de ritmo `idle-balanced-v1`), `recruit-sword.png` (acabamento metálico) e `Proving Grounds` v2 (`Assets/Resources/Environment/ProvingGrounds/`).
> **Nota de versionamento de medições (2026-12-02):** As medições de desvio citadas nas seções §1 e §4 referem-se à auditoria histórica pré-calibração (`final-candidate-v10` / `Proving Grounds v1`, `2026-11-19`) e servem apenas como registro de causa/triagem; o pacote instalado atual (`orc-v1.guardrails-v11`) contém **32 clipes enumerados pelo `factory-manifest.json`** (`291` PNGs). Todo pacote novo enumera seus clipes diretamente pelo próprio `factory-manifest.json`.

---

### 1. BRECHAS DE AMBIGUIDADE NA DOCUMENTAÇÃO ATUAL

1. **Proporção em cabeças e altura útil conflitantes (`ART_DIRECTION.md` §5.1, `CHARACTER_TEMPLATE.md` §2, `validate_character_assets.ps1` vs sprites da fábrica)**
   - **Brecha:** `ART_DIRECTION.md` usa termos subjetivos (`"compact tactical proportions, not chibi, not realistic"`); `CHARACTER_TEMPLATE.md` indica `~100 px`; `validate_character_assets.ps1` ainda fixa `90–105 px` (legado `WarriorPilot`); os sprites reais do `OrcWarrior` medem `119–121 px` em `128×128`.
   - **Deriva / AI slop:** Na própria fábrica, `01 - Veterano`, `02 - Quebra-Linhas` e `09 - Matriarca` saíram com **3,5–4,0 cabeças** (atarracados/semi-chibi), enquanto `08 - Vigia do Passo` saiu esguio (~6 cabeças) e `OrcWarrior` / `05 - Infante` / `04` medem **5,0–5,5 cabeças**.
   - **Regra fechada:** Fixar **5,0–5,5 cabeças** para humanoides adultos padrão (cabeça `19–23 px`), com altura útil em pé em `128×128` (`groundY = 126`) por perfil corporal de `RACES.md`: **Pequeno** (`Goblin`, `Gnomo`) = `84–96 px` (`4,0–4,5` cabeças); **Humanoide médio** (`Humano`, `Elfos`, `Vampiro`, `Sátiro`) = `106–114 px`; **Robusto** (`Orc`, `Troll`, `Minotauro`) = `116–122 px` (`Anão`: `96–104 px`, ombros largos); **Grande** (`Ogro`, `Constructo`) = `122–125 px` (ou perfil de canvas expandido declarado).

2. **Direção de luz não canonizada e invertida em `OrcWarrior/back_r` (`ART_DIRECTION.md` §5.4, `workflow.mjs`, `artistic-quality-gates-v1.json`, `SampleScene.unity`)**
   - **Brecha:** `ART_DIRECTION.md` omite direção de luz; `workflow.mjs` gravava `"direcao numerica nao canonizada"`; `artistic-quality-gates-v1.json` exige `"top-left lighting"`, mas na medição real `orc_idle_back_r_00.png` tem centróide de brilho à **direita** (`dx = +3,7 px`), invertido frente a `front_r`/`front_l`/`back_l` (`dx = -1,2` a `-2,6 px`). Na cena Unity, a `Directional Light` é fixa no mundo `(50°, -30°, 0°)` enquanto sprites `Unlit` giram 90° em `Q`/`E`.
   - **Deriva / AI slop:** *Pillow shading*, luz frontal chapada, rim light neon ou inversão de luz entre vistas ao girar a câmera.
   - **Regra fechada:** **Luz canônica fixa em espaço de tela: topo-esquerda a ~45° (10h30)** em todas as 4 vistas (`front_r`, `front_l`, `back_r`, `back_l`), armas e props. Nunca espelhar iluminação. Centróide dos top 15% pixels de luminância sempre acima (`dy < 0`) e à esquerda (`dx <= +1 px` de tolerância para volumes assimétricos) do centróide da silhueta.

3. **Regra de contorno (outline) ausente em `ART_DIRECTION.md` e quebrada em armas/props**
   - **Brecha:** `ART_DIRECTION.md` cita apenas `"clean clusters"`; `ARTISTIC_QUALITY_GATES.md` define `#0C0F12` só para a coroa da cabeça nos ataques frontais. Medição real de perímetro escuro (`lum ≤ 0,12`): `OrcWarrior` Idle = `98,5–99%`, `OrcWarrior` ataques `256×256` = `81,8–86,3%` (resíduos `#212228`), `militia-axe.png` = `60,5%` (12 px claros `#7F8C91` no gume exposto ao alfa), `prop_fire_brazier.png` = `64,6%`, `prop_war_banner.png` = **`0%`** (borda marrom `#412923`).
   - **Deriva / AI slop:** Mistura de contorno preto fechado, *sel-out* fraco, bordas claras que "vazam" sobre pisos escuros e halos de anti-aliasing.
   - **Regra fechada:** **Perímetro externo contínuo de 1 px em tinta fria escura (`#020203`–`#0C0F12`, `lum ≤ 0,06`)** obrigatório em personagens, armas e props de primeiro plano (**≥ 95%** do perímetro com `lum ≤ 0,10`; **0 px** claros/brancos tocando o alfa). Contorno interno de 1 px escuro (tinta ou sombra mais profunda do material) separando planos/materiais. Tiles planos de terreno **sem** contorno externo preto.

4. **Descrição de materiais herdada do `WarriorPilot` aposentado (`ART_DIRECTION.md` §5.5)**
   - **Brecha:** §5.5 ainda especifica `"polished steel / silver base"`, `"readable cape"` e `"gold accents"`, resquício do piloto humano removido; o benchmark ativo (`OrcWarrior`) usa ferro forjado escuro gasto, cota de malha, couro fosco e tecido vinho dessaturado.
   - **Deriva / AI slop:** IAs lendo só `ART_DIRECTION.md` geram armaduras cromadas/douradas brilhantes estilo mobile RPG; lendo só a imagem do Orc, copiam ferro preto com espinhos para qualquer classe.
   - **Regra fechada:** Separar **acabamento fixo do jogo** de **material variável da ficha**: metais sempre forjados/funcionais com desgaste contido e specular curto (`1–3 px`, proibidos gradientes vetoriais lisos como `faceted-sword-b` frente a `recruit-sword`), tecidos foscos em rampas de `3–4` tons e acentos dourados/mágicos limitados a `≤ 10%` da área do sprite.

5. **Falta de faixas de valor/saturação (Foreground × Background) e interação com pós-processamento (`PROVING_GROUNDS_SCENARIO.md`, `MapView.cs`, `SampleSceneProfile.asset`)**
   - **Brecha:** Não há teto/piso de luminância entre chão e unidades. Medição real: `OrcWarrior` tem `lum média 0,15`; `tile_mud` (`0,12`) e `tile_fire` (`0,15`) empatam em valor com o personagem (fundindo silhuetas escuras no piso); `tile_grass` (`lum 0,37`, `sat 0,40`) é mais claro e saturado que o personagem; `tile_ice` (`lum 0,73`, `p90 0,89`) estoura com `Directional Light (Intensity 2,0)` + `Bloom (0,25)` + `Tonemapping Neutral` de `SampleSceneProfile.asset`.
   - **Deriva / AI slop:** Unidades somem sobre lama/basalto; pisos claros/saturados roubam foco tático; bloom borra contornos pixel art.
   - **Regra fechada (decisão do criador — Opção A):**
     - Background (tiles) restrito a **luminância média `0,24–0,46`** (`p10 ≥ 0,14`, `p90 ≤ 0,58`) e **saturação média `≤ 0,32`** (acentos de hazard como lava `≤ 8%` da área); `tile_ice` baixado para `lum ≤ 0,58`.
     - Foreground (unidades/armas) com **contraste interno alto** (`p10 ≤ 0,05` a `p90 0,42–0,72`) e **saturação média `0,20–0,42`** (picos até `0,65` em pontos focais de pele/facção).
     - **Pós-processamento URP (`SampleSceneProfile.asset` + câmera):** manter sprites **`Unlit`** em sRGB fiel, subir `Bloom.threshold ≥ 1,25` (restringindo bloom exclusivamente a emissivos HDR de VFX/magia) e desligar MSAA na câmera (`m_AllowMSAA = 0`).

6. **Densidade de pixel (Mixels) sem trava entre terreno, props e personagens (`MapView.cs`, `EnvironmentTexturePostprocessor.cs`, `OrcWarriorTexturePostprocessor.cs`)**
   - **Brecha:** No mesmo frame convivem 4+ escalas de pixel: terreno `65,3 px/u` (`64×64` em `0,98 u`), `prop_war_banner` `75,3 px/u` (`PPU 64 × 0,85`), `OrcWarrior` `87,0 px/u` (`PPU 100 × 1,15`), `prop_fire_brazier` `123,1 px/u` (`PPU 64 × 0,52`) e `CoverMerlon` `~400 px/u` (cubo `0,16 u` com textura `64×64`).
   - **Deriva / AI slop:** *Mixels* explícitos quebrando a coesão HD-2D.
   - **Regra fechada (decisão do criador — Opção A):** Fixar **`~87 px/u`** como densidade mestre de sprites (`PPU 100`, `recommendedScale = 1,15` em personagens — preservando integralmente os 291 PNGs do `OrcWarrior`). Props billboard devem ser desenhados no tamanho real em pixels para `PPU 100` com `scale 1,0–1,15` (proibido `localScale 0,52` ou escalas extremas) e malhas 3D acessórias (ex.: `CoverMerlon`) devem usar UVs proporcionais ao mundo (proibido comprimir textura `64×64` inteira em cubo `0,16 u`). Razão máxima tolerada entre chão `64×64` e sprites: **`≤ 1,35×`**.

7. **Ângulo de câmera não especificado para sprites/props (`TacticsCamera.cs` vs `prop_cover_parapet.png` vs `prop_war_banner.png`)**
   - **Brecha:** `TacticsCamera.cs` usa câmera perspectiva (`FOV 60°`, yaw `45°+90k`, pitch `35°–46°`, padrão `40°`), mas nenhum doc de arte fixa a projeção vertical dos sprites. Resultado: `prop_cover_parapet.png` foi gerado em **isometria 2:1 com chão embutido** (inutilizável como billboard), `prop_fire_brazier.png` em top-down ~45° e `prop_war_banner.png` em vista frontal 0° com tufos de grama colados na base e mastro descentrado.
   - **Deriva / AI slop:** Props que entortam na rotação `Q`/`E`, exibem grama sobre pedra ou flutuam deslocados do pivô.
   - **Regra fechada:** Todo sprite billboard (personagem ou prop) é desenhado em **3/4 elevado compatível com pitch `35°–40°`** (`view = "low top-down"`, `isometric = false`), centralizado no eixo `x = 0,5`, **sem chão, grama, sombra ou pedestal pintados no PNG**. Elementos de canto/estrutura fixa (ameias, muros) devem ser malha 3D com UVs em escala de mundo ou kit direcional 4 vistas — nunca sprite isométrico único.

8. **Orçamento de paleta e consistência de detalhe ausentes (`OrcWarrior` 16–117 cores; `faceted-sword-b`)**
   - **Brecha:** `OrcWarrior` varia de **117 cores** (`front_l`) e **52** (`front_r`) para **29** (`back_l`) e **16** (`back_r`) no mesmo personagem; `faceted-sword-b` (Lua) tem gradiente liso vetorial frente ao aço forjado de `recruit-sword`.
   - **Deriva / AI slop:** Ruído de 1 px (*confetti noise*), salto de nível de detalhe ao girar a câmera e armas "plásticas" em mãos texturizadas.
   - **Regra fechada:** Travar **24–48 cores** por personagem `128×128` (mesma paleta mestre no `.aseprite` entre as 4 vistas, variação máxima `≤ ±20%`), **12–28 cores** por arma/prop, **8–24 cores** por tile `64×64`. Rampas de `3–5` tons por material; clusters mínimos de `2×2 px` nas massas principais (1 px isolado apenas em olhos, rebites, specular ou padrão regular de cota de malha).

9. **Dessincronia normativa/técnica entre `TacticsRPG` e `TacticsRPG-CharacterFactory`**
   - **Brecha:** (a) `config/style.json` e `validate_character_assets.ps1` ainda carregam o perfil legado de 97 slots (`Idle 4, Walk 6, Hit 3`, `warrior_pilot`) em vez de `idle-balanced-v1` (5f) + `factory-manifest.json`; (b) `unity/CharacterFactoryImporter.cs` na fábrica aplicava `pivot (0.5, 0)` sem `FullRect` e sem suporte a `256×256` (corrigido nesta auditoria); (c) `config/artistic-quality-gates-v1.json` declara `Defeat` `terminalHeightMinPx = 58` enquanto `test_declared_hashes.test.mjs` exige `h <= 55` (colapso de bruços V3); (d) `OrcWarrior` está em `Assets/Resources/` com `"creatorApproval": "PENDING_CREATOR"` e `"unityAuthorized": false`, sem pasta de quarentena formal.
   - **Deriva / AI slop:** Novos pacotes saem com pivô quebrado, contagem de frames errada ou entram em `Resources/` sem triagem visual em contexto.
   - **Regra fechada:** Todo novo pacote segue exclusivamente `factory-manifest.json` v1 (`idle-balanced-v1`, `attack-only-v1`, `FullRect`, Custom Pivot por dimensão) e entra obrigatoriamente por quarentena antes de `Assets/Resources/`. Harmonizar `artistic-quality-gates-v1.json` com a baliza de bruços (`h = 35–55 px`, `aspect ≥ 1,8` para `heavyOrc` prone) quando o pacote V10 for finalizado.

---

### 2. CONTRATO DE UNICIDADE (REGRAS IMUTÁVEIS)

| Parâmetro | Regra Fixa |
|---|---|
| **Proporção corporal (humanoides)** | **5,0–5,5 cabeças** (adulto médio/robusto; cabeça `19–23 px`), **4,0–4,5 cabeças** apenas para raças `Pequeno` (`Goblin`/`Gnomo`). Proibido chibi (`≤ 3,5`) ou realista (`≥ 6,5`). |
| **Altura útil e largura (`128×128`)** | Pés cravados em `groundY = 126`. Altura em pé: Pequeno `84–96 px` · Médio `106–114 px` · Robusto `116–122 px` (`Anão` `96–104 px`) · Grande `122–125 px`. Largura em `Idle` ≤ `96 px` (não invadir tiles vizinhos). |
| **Escala em jogo e Texel Density** | Densidade mestre de sprites travada em **`~87 px/u`**: personagens com `PPU = 100` e `recommendedScale = 1,15`; props billboard desenhados em tamanho real para `PPU = 100` e `scale 1,0–1,15` (proibido `localScale < 0,85` ou malha 3D comprimindo textura inteira). Tiles `64×64` em coluna `0,98 u` (razão máx. chão×sprite `≤ 1,35×`). |
| **Densidade de detalhe e paleta** | **24–48 cores** por personagem `128×128` (paleta compartilhada entre as 4 vistas, delta `≤ ±20%`); **12–28 cores** por arma/prop; **8–24 cores** por tile. Rampas de `3–5` tons/material; clusters `≥ 2×2 px` nas massas; zero *confetti noise*. |
| **Política de armas e `Idle`** | **`attack-only-v1`:** corpo 100% desarmado em `Idle`, `Walk`, `AttackUnarmed`, `Hit`, `Defeat`; armas apenas em `visibleInterval` de `Attack*` em 4 camadas (`weaponBack → body → weaponFront → handFront`). **`idle-balanced-v1`:** 5 fases `400/450/500/450/400 ms` (`2200 ms`), excursão `~2 px` na cabeça. |
| **Perspectiva e direções** | **4 vistas diagonais de tela** (`front_r` SE, `front_l` SW, `back_r` NE, `back_l` NW) desenhadas individualmente; **zero `flipX`**. Projeção 3/4 elevada compatível com `TacticsCamera` (`FOV 60°`, yaw `45°+90k`, pitch `35°–46°`, alvo de desenho `35°–40°`). `back_*` com construção anatômica dorsal obrigatória. |
| **Direção de luz e sombra** | **Topo-esquerda ~45° em espaço de tela** em todas as 4 vistas, armas e props (nunca espelhar). Sombra projetada no chão **nunca** desenhada no PNG (feita em runtime pelo disco `Shadow` do `UnitView`). |
| **Contraste FG × BG e saturação** | **Background (tiles):** luminância média `0,24–0,46` (`p10 ≥ 0,14`, `p90 ≤ 0,58`), saturação média `≤ 0,32` (hazards `≤ 8%` da área). **Foreground (unidades/armas):** alto contraste interno (`p10 ≤ 0,05` a `p90 0,42–0,72`), saturação média `0,20–0,42` (acentos focais até `0,65`). |
| **Contorno (outline)** | **Personagens, armas e props:** perímetro externo fechado de **1 px** em tinta fria escura `#020203`–`#0C0F12` (`lum ≤ 0,06`; `≥ 95%` do perímetro com `lum ≤ 0,10`; `0 px` claros na borda). Interno de 1 px escuro separando materiais. **Tiles de terreno:** sem contorno preto externo. |
| **Textura, nitidez, anti-aliasing e pós** | Pixel art limpa com clusters deliberados e desgaste orgânico contido (sem gradiente vetorial liso nem *painterly blur*). **0% anti-aliasing**; canal alfa binário (`0`/`255`); `FilterMode.Point`, `Uncompressed`, `mipmapEnabled = false`, `sRGB = true`. Sprites `Unlit` em sRGB fiel, `m_AllowMSAA = 0` na câmera e `Bloom.threshold ≥ 1,25` (apenas emissivos HDR). |
| **Exportação, pivô e margens** | Fonte mestre **`.aseprite` obrigatória** (PNG RGBA 8-bit é derivado). **Corpo:** `128×128`, `groundY = 126`, pivot `(0.5, 0.015625)`. **Ataque armado:** `256×256`, `bodyOffset = [64, 64]`, `groundY = 190`, pivot `(0.5, 0.2578125)`. **Ícone arma:** `96×96`, pivot `(0.5, 0.5)`. **Tile:** `64×64`, `Repeat`, `alphaSource = None`. `SpriteMeshType.FullRect` obrigatório em todo sprite; margem livre `≥ 2 px` no topo/laterais e `1 px` abaixo de `groundY`; zero chão/grama no PNG. |
| **Arquitetura de criação/ampliação de raças e Jobs (Caminho B — agnóstico de ferramenta)** | **Obrigatório para toda criação ou expansão das 28 raças e 63 Jobs (independentemente de usar `Pixel Here`, `PixelLab`, Aseprite autônomo ou qualquer ferramenta futura):** a base cinemática nasce de **manequim/esqueleto 3D invisível em background (headless)** com as 4 câmeras diagonais reais (`front_r`, `front_l`, `back_r`, `back_l`, pitch `35°–40°`, zero `flipX`), luz direcional chapada topo-esquerda `~45°` (3–4 degraus secos, sem degradê 3D liso), proporção racial exata (`5,0–5,5` cabeças / perfil corporal), `groundY` cravado, rotação 3D genuína (`Attack`, colapso volumétrico `Defeat` no chão) e sockets de equipamento (`weaponBack → body → weaponFront → handFront`). A ferramenta 2D escolhida + `.aseprite` entram como **verniz/acabamento Pixel Art nativo `128×128` (`256×256` armado)**. Nenhum lote completo pode ser gerado sem aprovação prévia no **Gate Cirúrgico de 2 Quadros (`1 Idle` + `1 pose dinâmica 3D` lado a lado com `OrcWarrior`)**. |

---

### 3. TRAVA DE PRODUÇÃO E PROMPTS

#### 3.1 Bloco Fixo de Estilo (Imutável — copiar integralmente em toda geração)

**A) Parâmetros técnicos travados (PixelLab MCP + Aseprite pós-export):**
- **Personagem novo (`create_image_pro_flash` / `create_character_pro_flash`):** `width: 128`, `height: 128`, `no_background: true`, `max_colors: 40`, `style_image: <orc_idle_front_r_00.png ou âncora do GOLDEN_LINEUP>`, `style_options: { color_palette: false, outline: true, detail: true, shading: true }`, `view: "low top-down"`, `first_frame_direction: "south-east"`, `seed` obrigatório registrado.
- **Arma (`create_image_pro_flash` / `create_image_pixflux`):** `width: 96`, `height: 96`, `no_background: true`, `max_colors: 24`, `outline: "single color black outline"`, `shading: "detailed shading"`, `detail: "medium detail"`, `isometric: false`.
- **Prop billboard (`create_image_pixflux`):** canvas desenhado no tamanho real para `PPU 100` em `scale 1,0–1,15` (`~87 px/u`, sem `localScale < 0,85`), `no_background: true`, `view: "low top-down"`, `isometric: false`, `outline: "single color black outline"`, `shading: "detailed shading"`, `detail: "medium detail"`.
- **Tile de terreno (`create_tiles_pro`):** `size: "64x64"`, `outline_mode: "segmentation"`, `max_colors: 20`, `no_background: false`.
- **Pós-processamento obrigatório e integração com o Caminho B (agnóstico de ferramenta):** para criação ou expansão de personagens/raças/classes animados, a pose 3D, as 4 vistas reais, a luz topo-esquerda chapada e as máscaras de camada vêm do **manequim 3D headless (Caminho B)**; a ferramenta de geração/acabamento 2D (`Pixel Here`, `PixelLab` ou autoria direta) estiliza na resolução nativa `128×128` / `256×256` (sem esticar bases pequenas de `~48–64 px` e sem deixar aparência de render 3D liso pré-renderizado), importando obrigatoriamente no **Aseprite** (`.aseprite` mestre), binarizando alfa (`0/255`), fechando contorno externo em `#0C0F12`, cravando `groundY = 126` (`190` em `256×256`) e validando o **Gate Cirúrgico de 2 Quadros** antes de qualquer lote completo.

**B) Bloco de Texto Fixo — Personagens e Armas (colar antes do espaço variável):**
```text
[FIXED STYLE BLOCK — DO NOT EDIT]
Handcrafted 2D tactical RPG pixel art sprite for a grounded medieval-fantasy HD-2D game (Final Fantasy Tactics readability, World of Warcraft clear silhouette, Tolkien serious mature tone). Compact heroic 5 to 5.5 heads proportion (not chibi, not realistic), adult maturity. Three-quarter elevated angle matching 35-40 deg tactical camera (low top-down, non-isometric). Strict crisp 1px continuous dark ink outer outline (#0C0F12), dark 1px interior material separation, clean intentional pixel clusters (>=2x2), forged weathered functional materials with restrained small specular highlights, muted earthy low-to-medium saturation, high value contrast on silhouette. Consistent top-left 45-deg screen-space directional lighting. Binary transparency on pure transparent background, zero anti-aliasing, zero blur, zero pillow shading, zero cast shadow or ground turf on feet. Weaponless base body: both hands completely empty, no weapon held, carried or sheathed, no shield.
```

**C) Bloco de Texto Fixo — Cenário (Tiles e Props):**
```text
[FIXED ENVIRONMENT BLOCK — DO NOT EDIT]
Grounded medieval-fantasy HD-2D tactical RPG pixel art (Tolkien/Triangle Strategy mood). Muted low-saturation earthy palette (avg saturation <= 0.32, controlled mid-value luminance 0.24-0.46 so dark/light character sprites pop cleanly on top). Crisp pixel clusters, zero blur, zero anti-aliasing, zero neon glow.
- If TILE (64x64 seamless): flat top-down orthographic surface, seamless tiling edges, no black outer border, low internal micro-contrast.
- If PROP (billboard): 35-40 deg low top-down angle, non-isometric, centered horizontal axis, crisp 1px dark ink outline (#0C0F12), isolated object only, zero ground patch, zero grass tufts, zero cast shadow.
```

**D) Espaço Variável do Asset (preencher por ficha `CHARACTER_TEMPLATE.md` / `character.json`):**
```text
[VARIABLE ASSET BRIEF]
- AssetId / Tipo: <character | weapon | prop | tile>
- Raça & Perfil Corporal (`RACES.md`): <ex.: Humano (Médio 106-114px) | Goblin (Pequeno 84-96px)>
- Job & Silhueta Sem Arma (`JOB_CATALOG.md`): <identidade legível em zoom-out só por roupa/postura>
- Vista / Direção: <front_r (SE) | front_l (SW) | back_r (NE) | back_l (NW)>
- Paleta da Ficha (3-5 cores principais + pele): <rampas distintas do Orc, sem copiar verde/espinhos>
- Materiais & Assimetrias: <mão dominante, ombreiras, capa, cicatrizes — manter fixos nas 4 vistas>
```

#### 3.2 Proibições Absolutas (Reprovação Automática)

1. **Alfa parcial / anti-aliasing / halo:** qualquer pixel com `0 < alpha < 255` ou pixel claro/branco (`min(R,G,B) ≥ 200`) na borda externa tocando transparência.
2. **Contaminação de arma ou violação de `attack-only-v1`:** qualquer arma, bainha, escudo ou resíduo de lâmina em `Idle`, `Walk`, `AttackUnarmed`, `Hit`, `Defeat` ou na camada `body` (`layers-off`).
3. **Espelhamento (`flipX`) ou vista traseira falsificada:** cópia espelhada entre `_r` e `_l` (`> 97%` de concordância espelhada) ou `back_*` feita repintando o rosto frontal sem reconstrução occipital/dorsal.
4. **Quebra de proporção ou escala:** adulto padrão com `≤ 4,0` cabeças (chibi/atarracado) ou `≥ 6,5` cabeças (realista/estilizado), ou prop/personagem gerando mixels (`> 1,35×` de discrepância sem exceção aprovada).
5. **Luz errada ou acabamento estrangeiro:** luz vindo da direita/baixo, *pillow shading*, sombreamento flat/comic, gradiente liso vetorial sem textura de cluster, ou contorno externo ausente/claro em personagem/arma/prop.
6. **Chão ou sombra embutidos no PNG:** grama, pedra, piso isométrico ou sombra projetada desenhados na base de personagens ou props billboard.
7. **Processamento raster proibido, animação por recorte 2D ("papelão") e upscale de bases pequenas:** downscale de concept art como sprite final; esticar sprites/grades de baixa resolução (`~48–64 px`, ex.: Wesnoth/LPC) para `128×128` (gera blocos grossos estilo LEGO e destrói o traço de `1 px`); fatiar PNGs estáticos em partes 2D (`2D cutout`/boneco de papelão) para tentar simular rotações 3D como socos cruzados ou queda `Defeat` no solo; render 3D cru "anos 90" com degradê suave sem verniz Pixel Art/clusters; interpolação/crossfade raster externo (PIL/Python) entre poses; `Defeat` via rotação 2D global + compressão vertical (`vScale = 0,52`); ou disparo de lote completo (20–32 clipes) sem aprovar antes o **Gate Cirúrgico de 2 Quadros (`1 parado` + `1 ação 3D`)** lado a lado com `OrcWarrior`.

#### 3.3 Contrato de Entrada/Saída — `TacticsRPG-CharacterFactory` ↔ `TacticsRPG`

| Etapa | Responsável | Contrato Técnico Obrigatório |
|---|---|---|
| **1. Entrada na Fábrica (Read-Only)** | `TacticsRPG-CharacterFactory` (`sync`) | Espelho somente leitura em `references/tacticsrpg/` atualizado via `node src/cli.mjs sync --source ../TacticsRPG --accept-update`, incluindo `Docs/Art/VISUAL_GUARDRAILS.md`, `Docs/ART_DIRECTION.md`, `Docs/Art/CHARACTER_PIPELINE.md`, `ORC_WARRIOR_MVP.md`, `RACES.md`, `JOB_CATALOG.md` e âncora visual. Obrigatório `node src/cli.mjs doctor` com `referenceErrors: []` antes de produzir. |
| **2. Autoria & Portões Internos** | `TacticsRPG-CharacterFactory` | Mestres `.aseprite` editáveis com camadas reais (`weaponBack → body → weaponFront → handFront` nos ataques armados) e `durationsMs` reais gravadas no arquivo; 4 vistas × ações enumeradas pelo `factory-manifest.json` (`idle-balanced-v1` + `attack-only-v1`); `guardrails-check --mode strict` (`0 FAIL`) no pacote efetivamente entregue; `node --test --test-concurrency=1` 100% verde; revisão a 1× (silhueta preta, escala de cinza, cor sobre `Proving Grounds` e movimento); progressão estrita `TECHNICALLY_COMPLETE → VISUAL_REVIEW_REQUIRED → CREATOR_APPROVED` (`ARTISTIC_REVISION_REQUIRED` bloqueia tudo). |
| **3. Pacote de Saída (`dist/<id>/<ver>/`)** | `TacticsRPG-CharacterFactory` | Entrega imutável contendo: `Assets/Resources/Characters/<RuntimeId>/factory-manifest.json` (schema v1 com `durationsMs`, `groundY`, `unityPivotNormalized`, `recommendedScale`, `visibilityPolicy`, `creatorApproval`), PNGs RGBA8 nativos (`128×128` corpo, `256×256` ataques com `bodyOffset [64,64]`, `96×96` ícones), `hashes.json` (SHA-256 de 100% dos arquivos) e `unity-handoff-contract.json` (incluindo `packageTreeSha256` e procedência de rota). **Nunca** incluir `.meta` clonado nem escrever direto em `../TacticsRPG` sem tarefa de integração autorizada. |
| **4. Quarentena & Import no Jogo** | `TacticsRPG` (Unity) | Todo candidato novo entra obrigatoriamente em quarentena (`Assets/Art/Quarantine/<RuntimeId>/`, fora de `Assets/Resources/`), **nunca** copiado diretamente em `Assets/Resources/` sob qualquer nome. `CharacterFactoryTexturePostprocessor` aplica o mesmo import da produção na quarentena (`Sprite/Single`, `PPU 100`, `Point`, `Uncompressed`, `mipmapEnabled = false`, `FullRect`, Custom Pivot `128 → 2/128`, `256 → 66/256`, `96 → 0.5`) e `QuarantinePreviewHarness` permite inspecionar em isolamento sobre `Proving Grounds` (câmera `Q`/`E`, pós-processamento, 1×, `128↔256`). |
| **5. Promoção para `Resources/`** | `TacticsRPG` (Criador + Dev) | Só sai da quarentena após: (a) `hashes.json` e `packageTreeSha256` íntegros, (b) decisão humana **6/6 "Sim"** vinculada ao build, (c) **Gate 3 (`CREATOR_APPROVED`)** registrado em `Assets/Art/Quarantine/promoted-packages.json`, (d) registro por ID visual explícito em `UnitVisuals`, (e) 0 erros em `EditMode` (`VisualGuardrailsAuditTests`, etc.) + `PlayMode`. Qualquer alteração após o aceite invalida o `packageTreeSha256`. |

---

### 4. PROTOCOLO DE CORREÇÃO DE FALTA DE UNICIDADE (TRIAGEM DE ASSETS EXISTENTES)

**`GOLDEN_LINEUP` oficial para comparação lado a lado (sempre em 1× e 2× sobre `tile_grass_a`, `tile_courtyard_a` e `tile_mud_a`):**
- **Personagem referência:** `OrcWarrior` (`orc_idle_front_r_00.png`, `orc_idle_back_l_00.png`) + `05 - Infante de Ferro` (`Idle/Quadros/00..04.png` para ritmo `idle-balanced-v1`).
- **Arma referência:** `Weapons/recruit-sword.png`.
- **Cenário referência:** `tile_grass_a.png`, `tile_courtyard_a.png`, `tile_cliff_a.png`.
- **Expansão:** travar o 2º arquétipo humanoide não-armadurável (ex.: `Humano` ou `Elfo`) e o 1º prop corrigido no `GOLDEN_LINEUP` assim que passarem pelo Gate 3.

#### Matriz de Triagem (3 Níveis)

| Nível | Escopo do Desvio | Ação Exata no Estilo TacticsRPG | Teto de Esforço |
|---|---|---|---|
| **Nível 1 — Ajuste de Unificação (Lote / Pós no Aseprite CLI)** | Desvio de luminância/valor, saturação acima da faixa FG/BG, paleta inflada (`> 48` cores por quase-duplicatas), alfa parcial (`1–254`), `groundY` deslocado por translação inteira ou 1–3 px soltos no canvas. | Rodar script Lua em batch no Aseprite (`--batch --noinapp`): remapear para paleta mestre indexada (`≤ 48` cores personagem / `≤ 24` tile), aplicar curva HSV fechada (ex.: baixar brilho de tiles claros para `p90 ≤ 0,58`; levantar basalto/lama para `lum ≥ 0,22`; cortar saturação de grama em `-15%`), binarizar alfa (`a ≥ 128 → 255`, resto `0`), transladar inteiro para `groundY = 126` sem reescalar. Validar hashes antes/depois. | **≤ 15 min por lote** (automatizado no `.aseprite` mestre; zero redesenho manual). |
| **Nível 2 — Retoque Cirúrgico (Manual no Aseprite)** | Contorno externo rompido ou claro (`< 95%` escuro), luz invertida em 1 vista isolada, acabamento liso vetorial em arma/placa, resíduo de arma em `layers-off`, grama colada na base de prop, micro-ruído em 1–2 quadros. | Editar diretamente no `.aseprite` mestre preservando quadros aprovados (SHA-256): fechar bordas em `#0C0F12`, mover highlights para topo-esquerda ~45°, quebrar gradientes lisos com clusters de desgaste (`2×2 px`), remover chão da base de props e recentralizar no pivô `x = 0,5`, reparar frames isolados usando doador da mesma vista. | **Máx. 20 min** (sprite estático/prop/arma) ou **máx. 45 min e ≤ 15% dos pixels** por clipe/vista. Passou disso → **Nível 3**. |
| **Nível 3 — Quebra de Identidade (Regenerar / Descartar)** | Proporção errada (`≤ 4,0` ou `≥ 6,5` cabeças em adulto), estilo visual estrangeiro (comic/flat/hiper-saturado), perspectiva incompatível (isométrico 2:1 em billboard), costas repintadas sobre frente, espelho puro (`> 97%`), `Defeat` achatado (`vScale 0,52`), ou downscale borrado de concept art. | **Descartar ou arquivar fora de produção (`ideas/` ou `rejected/`).** Não gastar tempo tentando "salvar" no Aseprite. Regenerar do zero usando o Bloco Fixo (§3.1) + `style_image` do `GOLDEN_LINEUP` (`color_palette: false`, `outline/detail/shading: true`). | **0 min de retoque** (decisão imediata na triagem). |

#### Triagem Aplicada ao Acervo Atual (Auditoria Real)

| Asset Existente | Origem | Desvio Medido | Nível & Ação Exata |
|---|---|---|---|
| `orc_idle_front_l` (`OrcWarrior`) | `TacticsRPG` + Fábrica | `117` cores únicas (vs `52` em `front_r`), 7 px de borda verde exposta. | **Nível 1:** Remapear para a paleta mestre de `front_r` (`≤ 48` cores) no `.aseprite` e fechar 7 px em `#0C0F12`. |
| `tile_ice_{a,b}`, `tile_mud_{a,b}`, `tile_fire_{a,b}`, `tile_grass_{a,b}` | `ProvingGrounds` | `ice` estoura (`lum 0,73`, `p90 0,89`); `mud`/`fire` empatam com o Orc (`lum 0,12–0,15`); `grass` sat `0,40`. | **Nível 1:** Lote HSV no `proving_grounds_tiles_master.aseprite`: `ice` `-20%` valor (`p90 ≤ 0,58`), `mud`/`fire` basalto `+10%` valor (`lum ≥ 0,22`), `grass` `-18%` saturação (`≤ 0,32`). |
| `orc_idle_back_r` + clipes `back_r` | `TacticsRPG` + Fábrica | Luz invertida para cima-direita (`dx = +3,7 px`) e só `16` cores (empobrecido vs `front_r`). | **Nível 2:** Reequilibrar highlights para topo-esquerda e restaurar 2–3 degraus de metal/vinho da paleta mestre no `.aseprite` (preservar silhueta e `groundY`). |
| `militia-axe.png` & ataques `256×256` | `TacticsRPG` + Fábrica | Machado com `60,5%` de borda escura (12 px `#7F8C91` no gume); ataques `256×256` com bordas `#212228` (`81–86%`). | **Nível 2:** Fechar perímetro externo em `#0C0F12` no `.aseprite` (`≥ 95%` escuro). |
| `faceted-sword-b.png` | `TacticsRPG` + Fábrica | Gradiente azulado liso de script Lua (`p90 lum 0,74`), diverge do aço forjado de `recruit-sword`. | **Nível 2:** Quebrar gradiente liso com 3–5 micro-entalhes e textura de cluster compatível com `recruit-sword` (`≤ 20 min`). |
| `prop_war_banner.png` & `prop_fire_brazier.png` | `ProvingGrounds` | Banner sem contorno escuro (`0%`), mastro descentrado, grama colada na base e pixel solto; braseiro reduzido por `scale 0,52` (mixel `123 px/u`) com borda clara no topo. | **Nível 2:** Limpar grama/pixel solto, centralizar mastro em `x = 32`, fechar contorno `#0C0F12`; redesenhar braseiro em tamanho nativo sem `scale 0,52` (se passar de `20 min`, regenerar Nível 3). |
| `prop_cover_parapet.png` | `ProvingGrounds` | Diorama isométrico 2:1 com chão embutido (incompatível com billboard; já sem uso no `MapView.cs`). | **Nível 3:** Remover de `Resources/Environment/ProvingGrounds/` (manter ameias 3D com UVs corrigidas em escala de mundo). |
| `01 - Veterano`, `02 - Quebra-Linhas`, `09 - Matriarca` | Fábrica (`Biblioteca de Arte`) | Proporção `3,5–4,0` cabeças (cabeçudos/atarracados frente ao `OrcWarrior` `5,5` cabeças). | **Nível 3:** Manter apenas como referência conceitual/arquivo; não promover a sprites de produção sem regeneração em `5,0–5,5` cabeças. |
| `06` e `08 - Vigia do Passo` | Fábrica (`characters/` e `ideas/`) | `06` curvado/goblinizado olhando para esquerda; `08` estética flat/comic saturada (`sat 0,45`) de outro jogo. | **Nível 3:** Descartar para produção direta; manter `08` apenas como nota narrativa em `ideas/` e regenerar do zero se virar personagem jogável. |

---

### 5. GATE BINÁRIO DE APROVAÇÃO (PASSA / REPROVA)

Avaliar **SEMPRE EM CONTEXTO**: em escala real **1×** de jogo, lado a lado com o `GOLDEN_LINEUP` e posicionado sobre o fundo real de `Proving Grounds` (`tile_mud`, `tile_grass`, `tile_courtyard`, `tile_ice`). **Qualquer resposta "Não" bloqueia a saída da quarentena.**

1. **Escala, proporção e pixel (sem mixels):** Ao lado do `GOLDEN_LINEUP` em zoom 1× de jogo, o tamanho percebido do pixel é consistente (sem mixels evidentes) e a proporção corporal bate com a categoria da raça (`5,0–5,5` cabeças para adulto padrão)? — **`[ Sim / Não ]`**
2. **Separação Foreground × Background:** Sobre os pisos reais mais escuro (`tile_mud`/`tile_fire`), médio (`tile_grass`/`tile_courtyard`) e claro (`tile_ice`), a silhueta e a identidade de Job/elemento leem instantaneamente sem fundir no chão nem estourar no pós-processamento? — **`[ Sim / Não ]`**
3. **Contorno, alfa e limpeza:** O contorno externo é 100% nítido (alfa binário `0/255`, zero halo claro/cinza, zero pixel solto, zero chão/grama desenhado na base) com perímetro contínuo de 1 px em tinta escura (`#020203`–`#0C0F12`) igual ao `GOLDEN_LINEUP` (ou sem borda preta caso seja tile plano)? — **`[ Sim / Não ]`**
4. **Luz e linguagem de material:** A luz lê claramente de cima-esquerda (~45°) em todas as vistas (sem inversão ao girar `Q`/`E` nem *pillow shading*) e o tratamento de clusters/materiais parece pintado pela mesma direção de arte do `GOLDEN_LINEUP`? — **`[ Sim / Não ]`**
5. **Perspectiva, ancoragem e `attack-only-v1`:** Em todas as 4 vistas (`Q`/`E`, pitch `35°–46°`), os pés/base permanecem cravados em `groundY` com **0 px de pulo vertical** nas transições (`128×128 ↔ 256×256`), sem `flipX`, com vistas traseiras anatomicamente construídas e sem armas fora de `visibleInterval`? — **`[ Sim / Não ]`**
6. **Movimento em 1× (N/A apenas para tiles/props estáticos):** Em reprodução em tempo real (1×), `Idle` obedece exatamente `idle-balanced-v1` (5 fases, `2200 ms`, ~`2 px`) e `Walk`/`Attack`/`Hit`/`Defeat` mantêm silhueta legível, volume terminal no chão e zero artefatos de arma em `layers-off`? — **`[ Sim / Não ]`**

> **Veredito:** `6/6 Sim` (ou `5/5 Sim` para tiles/props estáticos) → liberado da quarentena para **Gate 3 do Criador (`CREATOR_APPROVED`)**. Qualquer `Não` → classificar na Matriz de Triagem (§4) e marcar `ARTISTIC_REVISION_REQUIRED`.


---

# references/tacticsrpg/Docs/Art/VISUAL_GUARDRAILS_EXTENDED_DOMAINS.md

# VISUAL GUARDRAILS — Domínios Estendidos (Ícones, VFX, UI e Retratos)

> **Complemento operacional de [VISUAL_GUARDRAILS.md](VISUAL_GUARDRAILS.md).** Define travas técnicas fechadas para os próximos domínios de arte do `TacticsRPG` (63 Jobs, habilidades/DoT, diálogos e HUD) antes que o primeiro asset seja gerado.

---

### 1. ÍCONES DE JOBS, HABILIDADES, STATUS E EQUIPAMENTOS

| Parâmetro | Regra Fixa |
|---|---|
| **Canvas nativo** | **`32×32 px`** (habilidades, Jobs, itens no HUD) ou **`16×16 px`** (tags compactas de status sobre unidade). **Proibido** gerar arte `256–1024 px` e reduzir por downscale. |
| **Acabamento e contorno** | Pixel art nativo no Aseprite (`.aseprite` mestre), alfa binário (`0/255`), **0% anti-aliasing**, contorno externo contínuo de **1 px em `#0C0F12`** (`≥ 95%` perímetro escuro). |
| **Paleta e leitura** | **6–16 cores** por ícone `32×32` (`≤ 10` em `16×16`). Silhueta única e centralizada (margem livre `≥ 2 px` nas 4 bordas), sem texto nem fundo quadrado embutido (a moldura pertence à UI). |
| **Coerência de família** | Materiais de metal/couro/madeira puxados de `config/master-materials.gpl`; cores elementais de magia/DoT respeitam semântica fixa (Fogo = âmbar/laranja, Gelo = ciano-gelo contido, Raio = amarelo-claro, Veneno/DoT = verde-ácido/roxo-escuro, Cura = esmeralda/dourado suave). |
| **Validação automática** | `node src/cli.mjs guardrails-check --input <png> --kind icon` (`0 FAIL`). |

---

### 2. VFX DE MAGIA, GOLPES E STATUS (DoT)

| Parâmetro | Regra Fixa |
|---|---|
| **Densidade de pixel** | Mesma grade percebida dos personagens (**`~87 px/u`**, `PPU = 100`, `scale = 1,0–1,15`). **Proibido** partículas suaves/blur/gradiente vetorial de motor sobre sprites pixel art. |
| **Uso de HDR / Bloom (Opção A)** | Corpo do efeito em pixel art nítido (`FilterMode.Point`, `Uncompressed`, alfa binário `0/255` em `3–8` frames); apenas o **núcleo de impacto/faísca** (≤ 25% da área) pode usar material emissivo HDR (`> 1,25`) para acionar o `Bloom` de `SampleSceneProfile.asset`. |
| **Paleta e duração** | **4–12 cores** por efeito; nunca cobrir 100% da silhueta do alvo por mais de `120 ms` (a leitura de `Hit` e HP tático permanece prioritária). |
| **Sincronia com Core** | VFX é estritamente apresentação (`BattleFeedback.cs`); nunca altera timing de cálculo ou dano do `Core`. |
| **Validação automática** | `node src/cli.mjs guardrails-check --input <png> --kind vfx` (`0 FAIL`). |

---

### 3. UI / HUD E RETRATOS DE PERSONAGENS

| Parâmetro | Regra Fixa |
|---|---|
| **Linguagem da HUD** | Molduras táticas sóbrias em ardósia/ferro escuro (`#14141A`–`#292A2F`), filetes metálicos/bronze contidos (`#7A5C2A`–`#A68440`), alto contraste de tipografia e zero brilho neon/glossy de jogo mobile. |
| **Retratos (Diálogos / Ficha)** | **Regra fechada:** retratos devem ser **pixel art nativo (`64×64` ou `96×96`, `FilterMode.Point`, `Uncompressed`)** compartilhando a paleta, luz topo-esquerda ~45° e contorno `#0C0F12` do sprite de batalha — **proibido** misturar retratos de ilustração IA semi-realista pintada sem autorização explícita e moldura isolada dedicada. |
| **Orçamento de paleta (retrato)** | **`20–40` cores** (`64×64` ou `96×96`), alfa binário se sem moldura ou fundo de moldura padronizado, `0%` anti-aliasing, rosto maduro fiel à ficha `character.json` (sem infantilização/anime genérico). |
| **Validação automática** | `node src/cli.mjs guardrails-check --input <png> --kind portrait` (`0 FAIL`). |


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


---

# references/tacticsrpg/Docs/Art/Characters/CHARACTER_TEMPLATE.md

# CHARACTER_TEMPLATE — Especificação de novo personagem

> Preencher este template ao criar um novo personagem. Processo completo e padrões técnicos:
> `../CHARACTER_PIPELINE.md` (v1.3 — **Caminho B obrigatório**) e `../VISUAL_GUARDRAILS.md`. Linguagem visual: `../../ART_DIRECTION.md`.
> Exemplo preenchido (única âncora de personagem aprovada): `ORC_WARRIOR_MVP.md`.
> **Exploração de conceito é livre, mas nenhuma base de produção ou lote começa antes do Gate 1 e da Prova de Identidade 1× preenchida.**

## 1. Identidade e separação de camadas (Prova de Identidade 1×)

- **CharacterId** (pasta/prefixo de assets, minúsculo): `______`
- **RuntimeVisualId explícito** (para `UnitVisuals`, distingue dois indivíduos da mesma raça): `______`
- **Nome de trabalho:** ______
- **Raça / perfil corporal (`Docs/GameDesign/RACES.md`):** ______ (`Pequeno 84–96 px` · `Anão 96–104 px` · `Humanoide médio 106–114 px` · `Robusto 116–122 px` · `Grande 122–125 px`)
- **Classe / Job (`Docs/GameDesign/JOB_CATALOG.md`):** ______
- **Papel:** jogável (time 0) · inimigo · NPC — ______
- **Categoria na Tríade (`config/golden-lineup.json`):** `Robusto` (âncora ativa) · `Humanoide médio` (piloto único até aceite) · `Pequeno` (piloto único até aceite) — ______
- **Status:** piloto de calibração · produção em lote (apenas categoria com âncora `ACTIVE_ANCHOR`) — ______

### Separação explícita de responsabilidade visual
- **Pertence ao estilo do jogo (fixo):** `5,0–5,5` cabeças adulto (`4,0–4,5` apenas `Pequeno`; `≤ 3,5` proibido), contorno externo `1 px` `#0C0F12`, luz topo-esquerda `~45°` nas 4 vistas, clusters `≥ 2×2 px`, alfa binário `0/255`, `attack-only-v1`, `idle-balanced-v1` (`2200 ms`).
- **Pertence ao indivíduo:** rosto, idade aparente, pele racial, postura, porte e traços permanentes — ______
- **Pertence ao Job:** silhueta de roupa/armadura/espaço negativo legível **sem arma** — ______
- **Pertence ao equipamento:** assets independentes em `Weapons/` e clipes de ataque dedicados (`attack-only-v1`) — ______

## 2. Silhueta, proporções e diferenciação a 1×

- **Proporção fechada (`VISUAL_GUARDRAILS.md`):** `5,0–5,5` cabeças (adulto padrão; cabeça `19–23 px`) ou `4,0–4,5` cabeças (`Pequeno`); altura em pé em `128×128` (`groundY = 126`) dentro da faixa do perfil corporal declarado acima; largura em `Idle ≤ 96 px`.
- **Sinais que sobrevivem à perda de cor (silhueta preta + escala de cinza) e à retirada da arma a 1×:**
  1. Massa dominante / espaço negativo: ______
  2. Postura / silhueta de cabeça-ombros-roupa: ______
- **Mão dominante (fixa nas 4 vistas):** `direita` / `esquerda` — ______
- **Assimetrias localizadas apontáveis nas 4 vistas:** ______
- **Candidato mais parecido na biblioteca e como diferenciá-los a 1×:** `id: ______` · diferença em silhueta/valor/cor: ______
- **Se variante de roupa (`outfit` do mesmo indivíduo) — sinais obrigatórios a preservar:** rosto, porte, rampa de pele, mão dominante, assimetrias ______

## 3. Paleta, rampas compartilhadas e variantes declaradas

- **Paleta mestre compartilhada (`config/master-materials.gpl`):** versão `tacticsrpg-master-materials-v1` · rampas compartilhadas usadas (`ink`, `darkIron`, `forgedSteel`, `leather`, `wood`, `restrainedBronzeGold`): ______
- **Variantes deliberadas de rampa neutra (declarar se fugir do `.gpl` compartilhado):** ______ (ou `nenhuma`)
- **Slots variáveis da ficha (3–5 cores principais + pele racial):**
  - Pele racial (`4–5` tons, nunca copiar verde Orc): ______
  - Tecido/armadura do Job (`3–4` tons, saturação média `0,20–0,42`): ______
  - Acento focal (`1–2` tons, `≤ 10%` da área): ______
- **Referência visual aprovada (Gate 1):** `characters/<id>/concepts/…` — ______
- **Contraexemplos Nível 3 bloqueados:** nunca usar `orc-pixellab-01`, `02`, `06`, `08` ou `09` como âncora em prompts ou receitas.

## 4. Vistas direcionais (4 — rótulos de TELA, sem espelhamento)

| Vista | Arquivo no pacote (`factory-manifest.json`) | Mestre `.aseprite` | Status |
|---|---|---|---|
| `front_r` | `Idle/<prefix>_idle_front_r_00.png` (base nativa) | `source/aseprite/Idle/<prefix>_idle_front_r.aseprite` | ______ |
| `front_l` | `Idle/<prefix>_idle_front_l_00.png` | `source/aseprite/Idle/<prefix>_idle_front_l.aseprite` | ______ |
| `back_r`  | `Idle/<prefix>_idle_back_r_00.png` | `source/aseprite/Idle/<prefix>_idle_back_r.aseprite` | ______ |
| `back_l`  | `Idle/<prefix>_idle_back_l_00.png` | `source/aseprite/Idle/<prefix>_idle_back_l.aseprite` | ______ |

Regras: rosto nas `front_*`, anatomia dorsal construída nas `back_*`, `_l/_r` = lado da TELA, **proibido `flipX` ou máscara espelhada com nova luz**. Ordem de produção: conceito aprovado → base nativa `front_r` (1 imagem) → 4 vistas revisadas → pose-chave e 1 clipe representativo em 1× → expansão por lote.

## 5. Inventário de animações (enumerado por `factory-manifest.json` — ver `../CHARACTER_PIPELINE.md` §2/§6)

| Clipe | Quadros/vista | Durações (`durationsMs`) | Canvas | Pivô (`groundY`) | Camadas `.aseprite` | Status |
|---|---|---|---|---|---|---|
| `Idle` | `5` (`idle-balanced-v1`) | `[400,450,500,450,400]` (`2200 ms`) | `128×128` | `(0.5, 0.015625)` (`126`) | corpo funcional (sem arma) | ______ |
| `Walk` | `16` frente / `8` costas (ou conforme manifesto) | `16×80 ms` / `8×160 ms` (`1280 ms`) | `128×128` | `(0.5, 0.015625)` (`126`) | corpo funcional (sem arma) | ______ |
| `AttackUnarmed` | `5` (ou conforme manifesto) | `[80,110,50,90,120]` (`450 ms`) | `128×128` | `(0.5, 0.015625)` (`126`) | corpo funcional (sem arma) | ______ |
| `Hit` | `5` | `[45,95,115,95,100]` (`450 ms`) | `128×128` | `(0.5, 0.015625)` (`126`) | corpo funcional (sem arma) | ______ |
| `Defeat` | `5` | `[70,95,115,130,290]` (`700 ms`) | `128×128` | `(0.5, 0.015625)` (`126`) | corpo funcional (sem arma) | ______ |
| `Attack<Arma>` (`attack-only-v1`) | conforme manifesto | conforme manifesto | `256×256` (`bodyOffset [64,64]`) | `(0.5, 0.2578125)` (`190`) | `weaponBack → body → weaponFront → handFront` | ______ |
| `Weapons/<weapon-id>` | `1` ícone/arma | — | `96×96` | `(0.5, 0.5)` | arma isolada | ______ |

A contagem total de clipes do pacote é sempre a quantidade efetiva de chaves em `factory-manifest.json` (`clips`, ex.: `32` no `OrcWarrior`, ou `20` se apenas corpo sem variantes armadas).

## 6. Passagem obrigatória: Factory → Quarentena → Jogo

1. **Staging na Factory:** `../TacticsRPG-CharacterFactory/dist/<id>/<build>/` com `factory-manifest.json`, `hashes.json`, `unity-handoff-contract.json` e `guardrails-check --mode strict` (`0 FAIL`).
2. **Entrada obrigatória em quarentena:** `Assets/Art/Quarantine/<RuntimeVisualId>/` (fora de `Assets/Resources/`, com import real via `CharacterFactoryTexturePostprocessor` e inspeção isolada em `QuarantinePreviewHarness` sobre `Proving Grounds`).
3. **Promoção para `Assets/Resources/Characters/<RuntimeVisualId>/`:** somente após `hashes.json` 100% íntegros, decisão humana **6/6** vinculada ao `packageTreeSha256`, **Gate 3 (`CREATOR_APPROVED`)** registrado em `Assets/Art/Quarantine/promoted-packages.json` e registro explícito em `UnitVisuals`.

## 7. Tratamento de equipamento e procedência

- **Rota de autoria (sob a fundação obrigatória do Caminho B — Chassi 3D Headless → Verniz Pixel Art 2D):** chassi/rig 3D headless (`arquétipo corporal + 4 câmeras 35°–40° + luz topo-esquerda chapada + cinemática 3D`) finalizado via `pixel-here+aseprite`, `pixellab+aseprite` ou `aseprite-only` (em todas as ferramentas, `.aseprite` editável com camadas reais e durações corretas é a fonte de produção; campos não expostos pela ferramenta ficam `"UNAVAILABLE"`). Proibido `2D cutout` de PNG estático e upscale de bases `~48–64 px`.
- **Arma(s) independente(s) e `visibleInterval`:** ______
- **Estado de suporte no runtime:** `attack-only-v1` via clipes dedicados; overlay dinâmico de arma em tempo real segue pendente.

## 8. Integração técnica (Presentation)

- Registrado por ID visual explícito em `UnitVisuals` (preservando seleção legada do `OrcWarrior`)? — ______
- Postprocessor `CharacterFactoryTexturePostprocessor` (`FullRect`, `Point`, `Uncompressed`, `PPU 100`, Custom Pivot) verificado na quarentena e em `Resources/`? — ______
- Registro em `Assets/Art/Quarantine/promoted-packages.json` com `packageTreeSha256`, 6/6 e Gate 3? — ______

## 9. Testes e Aprovação

- Factory (`validate`, `guardrails-check --mode strict`, round-trip Aseprite, `lineup` 1×): ______
- Unity (`EditMode`, `VisualGuardrailsAuditTests`, `QuarantinePreviewHarness` / `PlayMode`): ______
- Gate 1 (conceito): ______ · **Gate Cirúrgico 2 Quadros (`1 Idle` + `1 giro/queda 3D` vs `OrcWarrior`):** ______ · Gate base (4 vistas): ______ · Clipe representativo 1×: ______ · Gate 2 (consistência + 6/6): ______ · Gate 3 (final em jogo pelo criador): ______

## 10. Histórico

- 2026-__-__ — criação da especificação · ______


---

# references/tacticsrpg/Docs/Art/Characters/ORC_WARRIOR_MVP.md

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

Leia `AGENTS.md`, `Docs/ART_DIRECTION.md`, `Docs/Art/VISUAL_GUARDRAILS.md`, `Docs/Art/CHARACTER_PIPELINE.md`, `Docs/Art/Characters/CHARACTER_TEMPLATE.md` e `Docs/Art/Characters/ORC_WARRIOR_MVP.md`. Inspecione `Assets/Resources/Characters/OrcWarrior/Idle/orc_idle_front_r_00.png` (referência visual vigente da integração Orc Guerreiro) se houver visão; senão declare a limitação e use as regras escritas. Consulte [project-contract.md](references/project-contract.md) para localizar fontes e divergências. Reuse auditorias recentes, confirmando arquivos alterados e o código pertinente; não releia todo o projeto em tarefas pequenas.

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

# docs/ORC_VISUAL_STANDARD.md

# Padrão visual recomendado para orcs

Decisão do criador em 13/12/2026. Aplicar a novos orcs e revisões, em qualquer Job. A única âncora de estilo é o OrcWarrior V11. O Brawler V4 ilustra a correção da cabeça careca. O coque da V3 foi rejeitado.

## Quando avisar

Antes de produzir, compare o pedido com o padrão abaixo e consulte as decisões já registradas para o personagem. Se o criador pedir um desvio claro, explique a diferença e o efeito visual, ofereça a opção padrão e pergunte uma vez, reunindo os desvios do pedido.

> Você está pedindo algo fora do padrão atual de Orc. A pele azul substitui o verde que identifica os orcs na formação. Deseja continuar com a pele azul para este personagem ou manter o verde da V11?

Aguarde a resposta apenas para a mudança em questão. O pedido inicial e o silêncio não confirmam o desvio. Se o criador confirmar, aplique a escolha e registre data, personagem, versão, escopo e decisão no histórico. Respeite a decisão nas retomadas sem perguntar de novo pelo mesmo escopo. Se recusar, siga o padrão. Uma escolha individual não muda o padrão dos próximos orcs.

Quando o pedido deixar detalhes em aberto, siga o padrão sem interromper. Se o desvio surgir por iniciativa do agente ou por erro do gerador, corrija-o antes de apresentar. Em caso de dúvida sobre uma referência, preserve a identidade já aprovada do indivíduo.

## Aparência de partida

- **Pele e corpo.** Verde oliva, porte adulto robusto, costas largas, mandíbula forte e presas legíveis. Varie rosto, expressão, distribuição muscular e postura conforme o indivíduo e o Job.
- **Cabeça.** Careca por padrão, inclusive sob capuz ou elmo. Cabelo, coque, barba, marcas, cicatrizes, tatuagens, piercings e adornos pessoais dependem de pedido específico e confirmação da variação. Preserve o figurino existente quando o pedido for apenas um retoque.
- **Job.** Diferencie a classe pelo corte da roupa, distribuição das proteções, materiais e postura. Um Archer mais ágil, um Brawler de peito descoberto ou um Warrior de armadura podem compartilhar o mesmo porte racial. A faixa do Brawler e as ombreiras do Warrior pertencem aos respectivos figurinos.
- **Materiais e valores.** Couro castanho fosco, tecido vinho, ferro frio e brilhos pontuais. Preserve a separação entre pele, roupa e chão a 1× em Proving Grounds. Confira a continuidade no retrato, nas quatro vistas e durante o movimento.

## Paleta de referência

Use como ponto de partida os 27 tons do conjunto completo de quadros e vistas do Idle do OrcWarrior V11, disponíveis em [formato GPL](../characters/orc-brawler/playtest-v3/evidence/OrcWarrior_v11.gpl). As famílias abaixo orientam o uso das cores.

| Família | Tons do escuro ao claro |
| --- | --- |
| Contorno | `#0C0F12` |
| Pele | `#1A2910` `#2A3F16` `#3A541E` `#4D6B26` `#5E7B2C` `#748B36` |
| Couro | `#251916` `#3A2921` `#523B2B` `#6B4E36` `#866445` |
| Tecido | `#230E16` `#36171F` `#4B2226` `#63302E` `#7D403B` |
| Neutros, ferro e luz | `#181A20` `#25282F` `#34373D` `#46494E` `#595B60` `#6F7175` `#87898C` `#A2A4A7` `#C2C4C7` `#E5E4E0` |

Usar um subconjunto dos tons, variar a proporção das cores ou adaptar materiais ao Job dispensa aviso. Avise se o pedido trocar a família de pele, mudar de forma marcante a paleta dominante, abandonar o porte robusto ou acrescentar personalização individual. Um tom adicional isolado não justifica alerta por si só.

## Alcance da confirmação

O desvio visual por si só não gera `FAIL` técnico nem exige uma receita racial aprovada. Mantenha os requisitos obrigatórios do AGENTS.md, inclusive proporção adulta, contorno, luz, equipamento independente, Caminho B, Aseprite e gates. Se houver conflito obrigatório, siga a regra de conflito correspondente. A confirmação estética não concede aprovação de arte, treino ou promoção.

## Cabeça e quedas

Ao revisar um Orc careca, observe a curva superior do crânio até as têmporas, os olhos sob a sobrancelha e a continuidade entre orelhas, mandíbula e pescoço. Preserve a faixa do Brawler como tecido. Em queda, separe visualmente nuca, faixa e ombros. A direção do corpo e os pontos de apoio seguem a [projeção de cada vista](PIXEL_HERE_WORKFLOW.md#projeção-da-queda-e-anatomia-da-cabeça).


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


---

# config/master-materials.json

{
  "schemaVersion": 1,
  "id": "tacticsrpg-master-materials-v1",
  "paletteVersion": "1.1.0",
  "gplFile": "config/master-materials.gpl",
  "purpose": "Rampas compartilhadas de materiais neutros/comuns do mundo TacticsRPG para manter unicidade entre raças, Jobs, armas, props e cenários. Pele racial e cores de Job/facção são adicionadas nos slots variáveis da ficha. Qualquer variante deliberada de rampa neutra (ex.: IRON[1] #181A20 do OrcWarrior guardrails-v11 frente ao Dark Iron #14141A compartilhado) deve ser declarada explicitamente na ficha do personagem.",
  "declaredAnchorVariants": {
    "orc-v1.guardrails-v11": {
      "darkIronRecessHex": "#181A20",
      "sharedDefaultHex": "#14141A",
      "note": "Variante deliberada registrada para OrcWarrior v11; novos personagens iniciam pela rampa compartilhada darkIron (#14141A) salvo declaracao explicita em identityProof1x.materialRamps.declaredIndividualOverrides."
    }
  },
  "rules": {
    "canonicalOutlineInk": "#0C0F12",
    "allowedOuterInkHexes": ["#000001", "#020203", "#060608", "#0C0F12"],
    "maxColorsByKind": {
      "character": 48,
      "characterArmedComposite": 64,
      "weapon": 28,
      "prop": 28,
      "tile": 24,
      "icon": 16,
      "vfx": 12,
      "portrait": 40
    },
    "variableSlotsPerCharacter": {
      "racialSkinRamp": "4-5 tons específicos da raça (nunca copiar verde Orc para outras raças)",
      "jobPrimaryClothRamp": "3-4 tons de saturação baixa-média (avg sat 0.20-0.42)",
      "accentColor": "1-2 tons focais (<= 10% da área do sprite)"
    }
  },
  "ramps": {
    "ink": ["#020203", "#060608", "#0C0F12"],
    "darkIron": ["#14141A", "#212228", "#313337", "#4A4C50", "#656669"],
    "forgedSteel": ["#252B2F", "#535558", "#757678", "#8D8E8F", "#B0B2B4"],
    "restrainedBronzeGold": ["#4A371C", "#7A5C2A", "#A68440", "#C7AB62"],
    "leather": ["#1D1919", "#352824", "#3F302A", "#553E35", "#705C49"],
    "wood": ["#312019", "#392A20", "#533622", "#74502D"],
    "stone": ["#373837", "#45423E", "#514E48", "#69645A", "#84827D"],
    "crimsonClothReference": ["#240C16", "#33131C", "#482126", "#5D2E2C"]
  },
  "pixellabBasePalette": [
    "#020203", "#060608", "#0C0F12",
    "#14141A", "#212228", "#313337", "#4A4C50", "#656669",
    "#252B2F", "#535558", "#757678", "#8D8E8F", "#B0B2B4",
    "#4A371C", "#7A5C2A", "#A68440", "#C7AB62",
    "#1D1919", "#352824", "#3F302A", "#553E35", "#705C49",
    "#312019", "#392A20", "#533622", "#74502D"
  ]
}


---

# config/golden-lineup.json

{
  "schemaVersion": 2,
  "id": "tacticsrpg-golden-lineup-v2",
  "purpose": "Conjunto oficial de referencia lado a lado (Triade de Calibracao + Arma + Cenario) para o Gate Binario 6/6 de VISUAL_GUARDRAILS.md. Em categorias pendentes, autoriza-se apenas UM piloto de calibracao; a producao em lote da categoria permanece bloqueada ate o aceite explicito da ancora pelo criador.",
  "calibrationPolicy": {
    "allowSingleCalibrationPilotInPendingCategory": true,
    "blockBatchProductionUntilAnchorApproved": true,
    "soleApprovedCharacterAnchorId": "orc-v1.guardrails-v11"
  },
  "triadSlots": [
    {
      "slotId": "heavy-armored-robust",
      "bodyCategory": "Robusto",
      "appliesToBodyProfiles": ["Robusto", "Grande"],
      "targetHeightPx": [116, 122],
      "targetHeads": [5.0, 5.5],
      "status": "ACTIVE_ANCHOR",
      "characterId": "orc-v1",
      "packageId": "orc-v1.guardrails-v11",
      "manifestSha256": "0fb5f8ff4b7925f0dcd2e86efd93dde39acefa60f736639d73b8e663d352e77f",
      "packageTreeSha256": "e2a4a55cc2bf00e21369f2988c5b5bd5203d886fb6dd83d25e4c3e27861c426e",
      "runtimeVisualId": "OrcWarrior",
      "styleReferenceApproval": "CREATOR_APPROVED",
      "gate3Status": "PENDING_CREATOR",
      "activeCalibrationPilotId": null,
      "label": "OrcWarrior (Robusto / Armadura — Unica Ancora Aprovada)",
      "spritePath": "references/tacticsrpg/Assets/Resources/Characters/OrcWarrior/Idle/orc_idle_front_r_00.png",
      "rearReferencePath": "references/tacticsrpg/Assets/Resources/Characters/OrcWarrior/Idle/orc_idle_back_l_00.png",
      "idleStandardReference": "Biblioteca de Arte/Orcs Atuais/05 - Infante de Ferro/Idle/Quadros/00.png",
      "notes": "Unica ancora de personagem aprovada pelo criador como referencia de qualidade pixel art, contorno #0C0F12, clusters e attack-only-v1. Nao copiar pele verde ou espinhos Orc para outras racas. Gate 3 PlayMode da V11 permanece PENDING_CREATOR."
    },
    {
      "slotId": "medium-cloth-natural-skin",
      "bodyCategory": "Humanoide médio",
      "appliesToBodyProfiles": ["Médio", "Humanoide médio", "Médio / ágil", "Esbelto", "Ágil"],
      "targetHeightPx": [106, 114],
      "targetHeads": [5.0, 5.5],
      "status": "PENDING_CALIBRATION",
      "characterId": null,
      "runtimeVisualId": null,
      "activeCalibrationPilotId": null,
      "label": "Humano ou Elfo — Tecido/Pele Natural (PENDENTE)",
      "spritePath": null,
      "notes": "Autorizado apenas 1 piloto de calibracao nesta categoria (ex.: Apprentice Mage ou Acolyte). Producao em lote bloqueada ate o aceite da ancora pelo criador."
    },
    {
      "slotId": "small-non-human",
      "bodyCategory": "Pequeno",
      "appliesToBodyProfiles": ["Pequeno", "Anão", "Compacto / baixo"],
      "targetHeightPx": [84, 104],
      "targetHeads": [4.0, 4.5],
      "status": "PENDING_CALIBRATION",
      "characterId": null,
      "runtimeVisualId": null,
      "activeCalibrationPilotId": null,
      "label": "Goblin ou Anão — Pequeno (PENDENTE)",
      "spritePath": null,
      "notes": "Autorizado apenas 1 piloto de calibracao nesta categoria para travar piso inferior de altura relativa ao Orc. Producao em lote bloqueada ate o aceite da ancora pelo criador."
    }
  ],
  "weaponAnchors": [
    {
      "slotId": "forged-weapon-ref",
      "label": "Espada do Recruta (recruit-sword)",
      "status": "ACTIVE_ANCHOR",
      "spritePath": "references/tacticsrpg/Assets/Resources/Characters/OrcWarrior/Weapons/recruit-sword.png"
    }
  ],
  "environmentBackdrops": [
    {
      "id": "mud",
      "label": "Lama (escuro)",
      "tilePath": "references/tacticsrpg/Assets/Resources/Environment/ProvingGrounds/tile_mud_a.png"
    },
    {
      "id": "grass",
      "label": "Grama (médio)",
      "tilePath": "references/tacticsrpg/Assets/Resources/Environment/ProvingGrounds/tile_grass_a.png"
    },
    {
      "id": "courtyard",
      "label": "Pátio (pedra)",
      "tilePath": "references/tacticsrpg/Assets/Resources/Environment/ProvingGrounds/tile_courtyard_a.png"
    },
    {
      "id": "ice",
      "label": "Gelo (claro)",
      "tilePath": "references/tacticsrpg/Assets/Resources/Environment/ProvingGrounds/tile_ice_a.png"
    }
  ]
}


---

# config/frozen-anchors.json

{
  "schemaVersion": 1,
  "id": "tacticsrpg-frozen-anchors-v1",
  "updatedAt": "2026-12-02",
  "policy": "Registros externos e imutaveis de ancoras congeladas por hash. Alterar qualquer arquivo congelado invalida a ancora e exige revisao explicita do criador. Aprovacao de escopo de referencia artistica e evidencia de Gate 3 em PlayMode sao registradas separadamente.",
  "anchors": {
    "orc-v1.guardrails-v11": {
      "characterId": "orc-v1",
      "runtimeVisualId": "OrcWarrior",
      "soleApprovedCharacterStyleAnchor": true,
      "stagingRoot": "dist/orc-v1/guardrails-v11",
      "unityInstalledPath": "../TacticsRPG/Assets/Resources/Characters/OrcWarrior",
      "manifestPath": "Assets/Resources/Characters/OrcWarrior/factory-manifest.json",
      "manifestSha256": "0fb5f8ff4b7925f0dcd2e86efd93dde39acefa60f736639d73b8e663d352e77f",
      "hashesFile": "dist/orc-v1/guardrails-v11/hashes.json",
      "hashesSha256": "60edaa425b413b0955e393f4a29d54ff5892519399b7550929bf6ba7888effda",
      "handoffContractFile": "dist/orc-v1/guardrails-v11/unity-handoff-contract.json",
      "packageTreeSha256": "e2a4a55cc2bf00e21369f2988c5b5bd5203d886fb6dd83d25e4c3e27861c426e",
      "fileCount": 292,
      "pngCount": 291,
      "clipCount": 32,
      "keyFileHashes": {
        "Idle/orc_idle_front_r_00.png": "f1c9a89ceec2e3516f1241934d4e83281e9b78babae5152bdde448c0af20e99e",
        "Idle/orc_idle_back_l_00.png": "08f1dfac708da525325c280cbd10873799e2f5351e786f8ef60a280184a50bd1",
        "Weapons/recruit-sword.png": "be1370ffbd48086ca99d774324b1fbfaa76a6bce0938e01362da08c6f2cfa1e4"
      },
      "styleReferenceApproval": {
        "status": "CREATOR_APPROVED",
        "scope": "Unica ancora de personagem aprovada pelo criador como referencia de estilo, qualidade pixel art, contorno #0C0F12, clusters e attack-only-v1.",
        "approvedAt": "2026-12-02",
        "evidence": "Docs/Art/AUDITORIA_ANTI_AI_SLOP_PERSONAGENS.md + instrucao explicita do criador em 2026-12-02."
      },
      "gate3PlayModeEvidence": {
        "status": "PENDING_CREATOR",
        "packageId": "orc-v1.guardrails-v11",
        "manifestSha256": "0fb5f8ff4b7925f0dcd2e86efd93dde39acefa60f736639d73b8e663d352e77f",
        "historicalV10Note": "Os resultados 632/632 EditMode e 2/2 PlayMode pertencem ao pacote historico final-candidate-v10 e permanecem preservados como evidencia historica, nao como aceite Gate 3 da V11.",
        "v11HeadlessPlayModeStatus": "NOT_RUN (Unity 6000.6.3f1 CLI exit 198)"
      },
      "documentedExceptions": {
        "symmetricFrontSilhouetteMask": "Audit #3 registrou maskMirrorIoU 99.94%-100% entre Idle front_r e front_l na V11 congelada (relight sobre mascara espelhada). Preservado somente nesta ancora congelada; proibido em qualquer personagem novo."
      },
      "historicalStatesPreserved": [
        "complete-v1",
        "rear-recovery-v2",
        "targeted-recovery-v3",
        "final-candidate-v10"
      ]
    }
  }
}
