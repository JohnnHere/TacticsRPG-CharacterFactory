# TacticsRPG Character Factory

[Produzir pelo MCP do Pixel Here e retomar o contexto](docs/PIXEL_HERE_WORKFLOW.md) · [Guardrails e confirmação de exceções](AGENTS.md)

Fábrica local de criação, revisão e empacotamento de **personagens 2D em pixel art** e armas independentes para o projeto irmão `../TacticsRPG`.

**Playtest dos dois times · OrcBrawler desarmado V3** — [Importação e quarentena](docs/ORC_BRAWLER_PLAYTEST.md) · [Acervo e histórico](characters/orc-brawler/README.md). Revisão artística pendente e promoção bloqueada. A âncora de estilo permanece `OrcWarrior` V11.

## Estado atual (2026-11-19 · `main-orc-final-v10`)

- **Orc principal (`orc-v1` / Verde Warcraft):** candidato consolidado **`main-orc-final-v10`** cobrindo **4 direções** (`front_r`, `front_l`, `back_r`, `back_l`) × **7 ações** (`Idle`, `Walk`, `Unarmed`, `Sword Attack`, `Axe Attack`, `Hit`, `Defeat`) = **28 clipes** (232 quadros).
  - [Estúdio unificado V10 e Arquitetura C](<Biblioteca%20de%20Arte/Estudos%20Comparativos/Orc%20principal%20-%20Candidato%20Final%20e%20Arquitetura%20C/index.html>) · [Relatório V10](experiments/main-orc-final-v10/report.md) · Manifesto [`characters/orc-v1/source/final-candidate-v10/candidate28manifest.json`](characters/orc-v1/source/final-candidate-v10/candidate28manifest.json).
  - **Arquitetura C:** `recruit-sword` (A) e `faceted-sword-b` (B) reutilizam `56/56` quadros de `body` e `handFront` nas 4 vistas.
  - **Política `attack-only-v1`:** armas (`assets/weapons/recruit-sword/` e `assets/weapons/militia-axe/`) ficam ocultas em `Idle`, `Walk`, `Unarmed`, `Hit` e `Defeat`, aparecendo somente durante `visibleInterval` do `Attack`.
  - **Status:** `TECHNICALLY_COMPLETE` / `VISUAL_REVIEW_REQUIRED` / `PENDING_CREATOR` · `runtimeImplemented: false` (nenhuma escrita em `../TacticsRPG`).
- **Biblioteca de Arte:** abra [`Biblioteca de Arte/index.html`](Biblioteca%20de%20Arte/index.html) para consultar o `orc-v1`, o **05 - Infante de Ferro** (mantido para estágio futuro), os demais candidatos atuais (`Orcs Atuais/`) e as ideias reservadas em [`Biblioteca de Arte/Ideias Futuras/index.html`](<Biblioteca%20de%20Arte/Ideias%20Futuras/index.html>) (`ideas/unique-characters-or-npcs/`).
- **Autoria mestre no Aseprite + Fundação Caminho B (agnóstica de ferramenta):** toda criação ou ampliação das **28 raças** e **63 classes** animadas usa **chassi/manequim 3D invisível em background (headless)** para anatomia (`5,0–5,5` cabeças), 4 câmeras diagonais reais (`35°–40°`, zero `flipX`), luz topo-esquerda chapada e rotação/queda 3D real, seguido de verniz Pixel Art nativo `128×128` / `256×256` e masterização obrigatória em `.aseprite` — independentemente de usar `Pixel Here`, `PixelLab`, Aseprite autônomo ou outra ferramenta (com **Gate Cirúrgico de 2 Quadros** lado a lado com `OrcWarrior` antes de qualquer lote; proibido `2D cutout` de papelão e upscale de bases `~48–64 px`). PNGs, atlas e previews são derivados. Conceitos antigos descartados (`orc-01*` V1–V4 e `orc-pixellab-07`) foram removidos.

## Comece aqui

Com Node.js >= 20 instalado:

```powershell
npm.cmd ci --ignore-scripts
npm.cmd test
node src/cli.mjs doctor
node src/cli.mjs editor-check
node src/cli.mjs preview --id orc-v1
```

A única dependência runtime é `pngjs` (fixada em `package-lock.json`). A suíte automatizada (`npm.cmd test`) executa os testes de pipeline, contratos, manifestos, hashes e estúdios de revisão.

Abra também [o painel de referências](references/index.html), com a referência visual vigente (`OrcWarrior` / `orc-v1`) e os documentos sincronizados do projeto principal.

## Criar ou editar personagens

```powershell
node src/cli.mjs new --id meu-orc --race Orc --job Warrior
node src/cli.mjs prepare --id meu-orc --purpose concept
```

Para criar uma variante de Job preservando o mesmo indivíduo:

```powershell
node src/cli.mjs outfit --from meu-orc --id meu-orc-archer --job Archer
node src/cli.mjs prepare --id meu-orc-archer --purpose outfit
```

Consulte os comandos do bridge Aseprite (`editor-config`, `editor-check`, `editor-template`, `editor-fork`, `editor-export`, `editor-apply`) em [docs/ASEPRITE.md](docs/ASEPRITE.md).

## Documentação principal

- [Instruções persistentes para agentes](AGENTS.md) · [Contexto de continuidade](handoff/AGENT_CONTEXT.md)
- [Roadmap e estado das entregas](docs/ROADMAP.md)
- [Fluxo de produção e comandos](docs/WORKFLOW.md)
- [Portões de qualidade artística e 12 lições](docs/ARTISTIC_QUALITY_GATES.md)
- [Aseprite integrado](docs/ASEPRITE.md) · [Documentação técnica do bridge](docs/ASEPRITE_INTEGRATION_V1.md)
- [PixelLab via Aseprite](docs/PIXELLAB_ASEPRITE.md) · [PixelLab MCP](docs/PIXELLAB_MCP.md)
- [Identidade visual](docs/VISUAL_IDENTITY.md) · [Padrão obrigatório de Idle](docs/IDLE_ART_STANDARD.md) · [Padrão de armas independentes](docs/WEAPON_ART_STANDARD.md)
- [Resgate e perfil de ataques do Orc principal](docs/MAIN_ORC_ONE_HANDED_RESCUE.md) · [Histórico de polimento e V10](docs/MAIN_ORC_COMBAT_POLISH.md)
- [Equipamentos e contrato de ações](docs/EQUIPMENT_AND_ACTIONS.md) · [Camadas 2D](docs/LAYERS.md) · [Receitas versionadas](docs/RECIPES.md)
- [Preparação para Unity](docs/UNITY.md) · [Arquitetura](docs/ARCHITECTURE.md) · [Referências e sincronização](docs/REFERENCES.md)

## Atualizar referências do TacticsRPG

```powershell
node src/cli.mjs sync --source ../TacticsRPG --accept-update
node src/cli.mjs doctor
```

A sincronização apenas lê `../TacticsRPG` e atualiza o snapshot local em `references/tacticsrpg/` com hashes SHA-256. Nenhuma alteração é feita no projeto Unity sem autorização explícita de integração.
