# Quarentena Visual — TacticsRPG (`Assets/Art/Quarantine/`)

Esta pasta é a área obrigatória de triagem e inspeção isolada para **todo asset visual novo ou revisado** (personagens, armas, tiles, props, ícones, VFX e retratos) antes de entrar em `Assets/Resources/`.

## Regras invioláveis
1. **Isolamento do runtime:** esta pasta fica **fora** de `Assets/Resources/`, portanto nada aqui é carregado por `Resources.Load` nem contamina batalhas ou builds sem promoção explícita.
2. **Entrada pela fábrica (staging em quarentena):** gerar o pacote via `node src/cli.mjs export --id <id>` (que executa `guardrails-check --mode strict` sobre o pacote realmente entregue e emite `factory-manifest.json`, `hashes.json` e `unity-handoff-contract.json` com `packageTreeSha256`) e copiar para quarentena via `node src/cli.mjs stage-quarantine --build dist/<id>/<ver> --target "../TacticsRPG/Assets/Art/Quarantine/<Id>"`.
3. **Inspeção isolada real no Unity (obrigatória):**
   - `CharacterFactoryTexturePostprocessor` aplica automaticamente `FullRect` + `Custom Pivots` (`128×128 → 2/128`, `256×256 → 66/256`, `96×96 → 0.5`), `Point`, `Uncompressed` e `PPU 100` também em `Assets/Art/Quarantine/<Id>/` (sempre que houver `factory-manifest.json`).
   - Usar o menu **`Tactics/Inspecionar Quarentena (PlayMode Isolado)`** (`QuarantinePreviewHarness.cs`) para inspecionar o candidato fora de `Assets/Resources/` com:
     - câmera real de `SampleScene` (`TacticsCamera`, `Q`/`E` nas 4 diagonais, MSAA desligado);
     - pós-processamento real (`SampleSceneProfile.asset`, `Bloom 1.25`);
     - os 4 pisos de `Proving Grounds` (`Mud`, `Grass`, `Courtyard`, `Ice`);
     - escala `1×` (`recommendedScale`) e velocidade `1×` (`GameSettings.AnimationSpeedIndex = 0`), corpo sem arma (`attack-only-v1`) e transição `128↔256` com `0 px` de pulo nos pés.
4. **Gate de promoção (`CharacterPromotionGate.cs` + `promoted-packages.json`):**
   - Nenhum novo pacote pode entrar em `Assets/Resources/` por cópia direta sob qualquer nome.
   - A promoção exige entrada registrada no registro externo [`promoted-packages.json`](promoted-packages.json) com:
     - `packageTreeSha256`, `manifestSha256` e `hashes.json` 100% válidos (qualquer alteração posterior invalida o pacote);
     - decisão humana **6/6 (`CREATOR_APPROVED`)** vinculada ao `packageTreeSha256` do build;
     - **Gate 3 PlayMode (`CREATOR_APPROVED`)** registrado e vinculado ao mesmo `packageTreeSha256`;
     - ausência na lista `rejectedCandidates` (candidatos Nível 3 `orc-pixellab-01/02/06/08/09` permanecem bloqueados).
   - Auditar a qualquer momento via menu **`Tactics/Auditar Gate de Promocao (Resources + Quarentena)`** e EditMode (`VisualGuardrailsAuditTests`).
5. **Âncora congelada de bootstrap (`OrcWarrior` / `orc-v1.guardrails-v11`):** preservada em `Assets/Resources/Characters/OrcWarrior/` por hash (`packageTreeSha256 = e2a4a55cc2bf00e21369f2988c5b5bd5203d886fb6dd83d25e4c3e27861c426e`, `292` arquivos), com aprovação de **referência de estilo** (`CREATOR_APPROVED` em 2026-12-02) registrada separadamente de **Gate 3 PlayMode** (`PENDING_CREATOR`).
