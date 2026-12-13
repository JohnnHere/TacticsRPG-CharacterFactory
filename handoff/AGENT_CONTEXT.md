# TacticsRPG Character Factory — contexto de continuidade

Leia este arquivo e [`AGENTS.md`](../AGENTS.md) ao iniciar uma nova sessão. Não trate registros históricos superados como seleção vigente; confirme sempre com os manifestos e hashes reais do repositório.

## Estado ativo (2026-12-02 · `orc-v1.guardrails-v11` congelado + 6 trilhas anti-AI-slop implementadas)

- **Âncora congelada de estilo (`OrcWarrior` / `orc-v1.guardrails-v11`):**
  - **Hashes congelados (`config/frozen-anchors.json` e `../TacticsRPG/Assets/Art/Quarantine/promoted-packages.json`):** `manifestSha256 = 0fb5f8ff4b7925f0dcd2e86efd93dde39acefa60f736639d73b8e663d352e77f`, `packageTreeSha256 = e2a4a55cc2bf00e21369f2988c5b5bd5203d886fb6dd83d25e4c3e27861c426e` (`292` arquivos = `291` PNGs + `factory-manifest.json`, `32` clipes runtime, preservados sem 1 byte de alteração).
  - **Aprovações separadas:** referência de estilo visual = **`CREATOR_APPROVED`** (única âncora de personagem aprovada pelo criador em 2026-12-02); **Gate 3 PlayMode** = **`PENDING_CREATOR`**.
  - **Estados históricos preservados:** `complete-v1`, `rear-recovery-v2`, `final-candidate-v10`. Avaliação empírica de reuso dos mestres V10 registrada em [`reports/v10-master-reuse-evaluation.json`](../reports/v10-master-reuse-evaluation.json).
- **Pipeline ativo (`factory-manifest-v1` padrão):**
  - Default em `new`/`outfit`/`prepare`/`validate`/`review`/`export` (fixtures legadas exigem `--profile legacy`; `compose` bloqueado na produção ativa).
  - `.aseprite` editável obrigatório (`master-check` valida camadas `weaponBack -> body -> weaponFront -> handFront`, `durationsMs`, `visibleInterval` e `--layers-off`; proveniência por rota registra `"UNAVAILABLE"` literal para campos não expostos).
  - Prova de Identidade 1× (`identityProof1x` + `lineup` com silhueta preta 1×, valores em cinza 1×, cor vs âncora/candidato, revisão de movimento e `REQUIRES_ARTISTIC_REVIEW`).
  - Gate `Factory → Quarentena → Game` fechado com `stage-quarantine`, `CharacterFactoryTexturePostprocessor` (gerenciando também `Assets/Art/Quarantine/`), `QuarantinePreviewHarness.cs`, `CharacterPromotionGate.cs`, `promoted-packages.json` e suporte a IDs visuais explícitos em `UnitVisuals.cs`.
  - Candidatos Nível 3 (`orc-pixellab-01`, `02`, `06`, `08`, `09`) bloqueados como âncora/receita em prompts, CLI e Unity.
- **Diretriz arquitetural permanente (2026-12-10 · Caminho B — agnóstica de ferramenta):**
  - Toda criação ou ampliação de classes (`63` Jobs) e raças (`28` raças) animadas segue obrigatoriamente o **Caminho B**: **manequim/esqueleto 3D invisível nos bastidores (headless)** para anatomia (`5,0–5,5` cabeças / perfis corporais), 4 câmeras diagonais reais (`35°–40°`, zero `flipX`), luz topo-esquerda `~45°` chapada, `groundY` cravado, máscaras de camada (`weaponBack -> body -> weaponFront -> handFront`) e rotação 3D real (`Attack`, colapso volumétrico `Defeat` no solo) → **verniz/acabamento Pixel Art 2D nativo `128×128` (`256×256` armado) + mestre `.aseprite`**, **independentemente de usar `Pixel Here`, `PixelLab`, Aseprite puro ou qualquer outra ferramenta**.
  - **Becos sem saída banidos:** animação tática `128×128` por recorte 2D de PNG estático (`2D cutout` / "boneco de papelão"), upscale de sprites pequenos (`~48–64 px → 128×128`), render 3D cru "anos 90" sem verniz Pixel Art e produção de lotes completos sem aprovação prévia no **Gate Cirúrgico de 2 Quadros (`1 Idle` + `1 giro/queda 3D`) lado a lado com `OrcWarrior`**.

## Próxima decisão visual que depende do criador

1. Executar o **Gate 3 PlayMode** no Unity (`OrcWarriorPlayModeTests` + inspeção em jogo 1×) para decidir formalmente a aprovação ou revisão da âncora congelada `orc-v1.guardrails-v11`; e/ou
2. Autorizar qual será o **1º piloto de calibração** (`--calibration-pilot`) de `Humanoide médio` ou `Pequeno` antes de abrir qualquer produção em lote nessas categorias.

## Comandos operacionais rápidos

```powershell
node --test --test-concurrency=1
node src/cli.mjs doctor
node src/cli.mjs editor-check
node src/cli.mjs guardrails-check --dir "../TacticsRPG/Assets/Resources/Characters/OrcWarrior" --mode strict
```
