# Roadmap e estado das entregas

## Estado atual — 2026-12-02 (`orc-v1.guardrails-v11` integrado em `../TacticsRPG`)

Candidato calibrado vigente **`orc-v1.guardrails-v11`** do **Orc V1 / Verde Warcraft** (`characters/orc-v1/`), derivado no Aseprite do snapshot congelado **`main-orc-final-v10`** (mantido intacto para rastreabilidade e testes de hash):

- **Mestres Aseprite e staging v11:** `characters/orc-v1/source/aseprite/guardrails-v11/` (`35` mestres `.aseprite`) e `dist/orc-v1/guardrails-v11/` (`292` arquivos verificados por `hashes.json`, `2929 PASS / 0 FAIL / 0 WARNING` em `guardrails-check --mode strict`).
- **Integração factual em `../TacticsRPG`:** `OrcWarrior` integrado em `../TacticsRPG/Assets/Resources/Characters/OrcWarrior/` (291 PNGs + `factory-manifest.json` + `UnitVisuals`/`UnitView` + `OrcWarriorIntegrationTests.cs` + `VisualGuardrailsAuditTests.cs`).
- **Armas e ações fechadas:**
  - `Sword Attack` A (`recruit-sword`) e B (`faceted-sword-b` com chanfro forjado pixel art) — 4 vistas, 14f / `730 ms`, contato `F08` @ `325 ms`.
  - `Axe Attack` (`militia-axe` com contorno `#0C0F12` fechado) — 4 vistas, 12f / `1005 ms`, contato `F06` @ `410 ms`.
  - `Unarmed` (5f / `450 ms`), `Walk` (16f frontais / 8f traseiras), `Defeat` (5f / `700 ms`, colapso terminal de bruços no solo), `Hit` (5f / `450 ms`) e `Idle` (`idle-balanced-v1`, 5f / `2200 ms`), todos na paleta mestre unificada e com luz topo-esquerda real nas 4 vistas.
- **Golden Lineup e triagem:** [`Biblioteca de Arte/Golden Lineup/lineup-review.html`](<../Biblioteca de Arte/Golden Lineup/lineup-review.html>); candidatos Nível 3 (`01`, `02`, `06`, `08`, `09`) rotulados como `LEVEL_3_REFERENCE_ONLY_DO_NOT_PROMOTE` em `docs/ART_LIBRARY_NOTES.json`.
- **Status:** `TECHNICALLY_COMPLETE` · `VISUAL_REVIEW_REQUIRED` · `PENDING_CREATOR` (Gate 3 em PlayMode permanece exclusivo do criador).

## Próximos marcos

1. **Avaliação visual do criador (Gate 3 em PlayMode no `../TacticsRPG`)** sobre `OrcWarrior` (`guardrails-v11`) + `Proving Grounds` v2 (tiles/props calibrados e `SampleScene` com Bloom `1.25` e MSAA off).
2. **Novos personagens jogáveis e ampliação de classes/raças (Humano / Elfo / Anão / Undead / novas classes Orc):** produzir sempre pelo **Caminho B (Manequim/Esqueleto 3D Headless Invisível → Verniz Pixel Art 2D agnóstico de ferramenta em `.aseprite`, com Gate Cirúrgico obrigatório de 2 Quadros lado a lado com `OrcWarrior` antes de qualquer lote)** sob `VISUAL_GUARDRAILS.md`, `master-materials.gpl`, `guardrails-check --mode strict` (`0 FAIL`) e `lineup` sobre `Proving Grounds`, entrando primeiro em `Assets/Art/Quarantine/`.
3. **Expansão futura do elenco (após fechar o vertical slice do Orc V1):**
   - Revisar a armadura do **04 - Veterano Ágil** (`docs/ART_LIBRARY_NOTES.json`).
   - Integrar o **05 - Infante de Ferro** em estágio mais avançado do jogo (passando por `guardrails-check` + `lineup`).
   - Ideias marcadas Nível 3 (`08 - Vigia do Passo` e `09 - Matriarca da Cinza`) só devem ser retomadas se recriadas no Aseprite sob o contrato `VISUAL_GUARDRAILS.md`.

## Resumo de decisões vigentes consolidadas

- **2026-10-22 · Aseprite como ferramenta mestre:** toda autoria/edição artística em `.aseprite`; bridge local batch (`src/aseprite.mjs` + `tools/aseprite/bridge.lua`). Ver [`docs/ASEPRITE.md`](ASEPRITE.md) e [`docs/ASEPRITE_INTEGRATION_V1.md`](ASEPRITE_INTEGRATION_V1.md).
- **2026-10-23/24 · PixelLab + seleção atual de Orcs:** antigo Orc V4 (`orc-01*`) e V4 Reimaginado (`orc-pixellab-07`) descartados e removidos; **Verde Warcraft (`orc-v1`)** escolhido como primeiro jogável; **05 - Infante de Ferro** preservado em `Orcs Atuais/`; Vigia e Matriarca separados em `ideas/unique-characters-or-npcs/`.
- **2026-10-25 · Padrão obrigatório de Idle (`idle-balanced-v1`) e política `attack-only-v1`:** Idle único `400/450/500/450/400 ms` (`2200 ms`, ~`2 px`); armas independentes visíveis somente no intervalo do ataque, com perfis separados para `Sword` e `Axe`.
- **2026-10-25 a 2026-10-31 · Portões artísticos e evolução até V10:** formalização dos 4 status canônicos e das 12 lições semânticas ([`docs/ARTISTIC_QUALITY_GATES.md`](ARTISTIC_QUALITY_GATES.md)), evolução do conjunto completo de 28 clipes (`complete-v1` → `rear-recovery-v2` → `targeted-recovery-v3` → `combat-rescue-v5` → `artistic-reconstruction-v6` → `combat-recovery-v8` → `final-candidate-v10`).
- **2026-12-10 · Arquitetura permanente Caminho B (agnóstica de ferramenta):** toda criação ou ampliação das `28` raças e `63` classes parte obrigatoriamente de chassi/manequim 3D invisível headless (anatomia, 4 câmeras `35°–40°` sem `flipX`, luz topo-esquerda chapada, `groundY`, separação de 4 camadas e movimento/queda 3D real) seguido de verniz/masterização Pixel Art 2D nativa `128×128` (`256×256` armado) em `.aseprite` — independentemente de usar `Pixel Here`, `PixelLab`, Aseprite puro ou outra ferramenta — com banimento de `2D cutout`/upscale de baixa resolução (`~48–64 px`) e exigência do **Gate Cirúrgico de 2 Quadros** antes de qualquer lote.

## Como retomar

1. Leia [`AGENTS.md`](../AGENTS.md) e [`handoff/AGENT_CONTEXT.md`](../handoff/AGENT_CONTEXT.md).
2. Execute `npm.cmd test` e `node src/cli.mjs doctor`.
3. Inspecione [`reports/orc-production-current.json`](../reports/orc-production-current.json) e [`characters/orc-v1/source/final-candidate-v10/candidate28manifest.json`](../characters/orc-v1/source/final-candidate-v10/candidate28manifest.json) antes de qualquer alteração no Orc principal.
