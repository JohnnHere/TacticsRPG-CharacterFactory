# Fontes locais e sincronização

`references/tacticsrpg/` preserva os caminhos sincronizados do projeto principal `../TacticsRPG`. Links relativos entre `ART_DIRECTION`, `Art` e `GameDesign` continuam funcionais. O manifesto `references/manifest.json` lista SHA256 por arquivo, papel, tamanho, data UTC, commit de origem e indicador `sourceWasDirty`. Nenhum arquivo de `../TacticsRPG` é alterado pelo `sync`.

Prioridade: pedido explícito vigente do criador > `DESIGN_DECISIONS` > especificação temática recente > propostas históricas. O snapshot é contexto do jogo; `docs/` nesta fábrica explica as ferramentas e não cria novo cânone. Considere a data e a finalidade de cada fonte.

## Mapa de leitura

| Necessidade | Fonte copiada |
|---|---|
| Autoridade | `Docs/AGENTS.md`, `GameDesign/DOCUMENT_INDEX.md`, `DESIGN_DECISIONS.md` |
| Identidade visual e guardrails | `Docs/ART_DIRECTION.md`, `Docs/Art/VISUAL_GUARDRAILS.md` + `Assets/Resources/Characters/OrcWarrior/Idle/orc_idle_front_r_00.png` |
| Processo e perfil integrado | `Docs/Art/CHARACTER_PIPELINE.md`, `Characters/CHARACTER_TEMPLATE.md`, `Characters/ORC_WARRIOR_MVP.md`, `PROVING_GROUNDS_SCENARIO.md` |
| Raças/Jobs/culturas | `RACES.md`, `RACIAL_ABILITIES.md`, `JOB_SYSTEM.md`, `JOB_CATALOG.md`, `JOB_ACCESS_RULES.md`, `FACTIONS_AND_RECRUITMENT.md` |
| Estado real | `GAMEPLAY.md`, `ROADMAP.md`, `UnitVisuals.cs`, `UnitView.cs`, `OrcWarriorTexturePostprocessor.cs` e `factory-manifest.json` |
| Skill existente | `.agents/skills/character-art-design/SKILL.md` e referências |

Os catálogos de 28 raças e 63 Jobs são extraídos das tabelas. IDs slug são locais da fábrica. Campos de Job são papel mecânico, não figurino aprovado. A fábrica não cria restrições raciais a partir de afinidades.

## Atualizar e revisar

`node src/cli.mjs sync --source ../TacticsRPG --accept-update` atualiza o snapshot e extrai catálogos. `doctor` confere hashes dos arquivos copiados. Se você editar o snapshot manualmente, `doctor` acusa divergência; edite a fonte sob autorização e sincronize. O `sync` não remove automaticamente arquivos antigos de `references/tacticsrpg/` que tenham saído da lista: ao mudar o inventário, remova resíduos antigos antes de sincronizar.

## Estado da integração no snapshot

- `OrcWarrior` (`orc-v1`, `291` PNGs + `factory-manifest.json`) já está integrado no runtime do `TacticsRPG` (suportando `UsesGroundPivot` `128×128 ↔ 256×256`, `durationsMs`, `UsesHalfCycleWalkSteps` e variantes de ataque `SwordA`/`SwordB`/`Axe`/`Unarmed`), mantendo o criador como autoridade exclusiva da aprovação visual subjetiva em PlayMode.
- O antigo piloto `WarriorPilot` e sua âncora `character_style_anchor_v1.png` foram aposentados e removidos dos dois repositórios.
- Overlay dinâmico de arma arbitrária por socket/oclusão em tempo real continua pendente na Presentation (`UnitView` usa um `SpriteRenderer` por unidade).
