# Preparar integração Unity (Factory → Quarentena → Game)

Para o [playtest do OrcBrawler desarmado nos dois times](ORC_BRAWLER_PLAYTEST.md), use o importador dedicado e o estágio de quarentena com destino fixo. A autorização cobre somente o teste. A promoção da V3 está bloqueada.

`export` entrega um pacote imutável de staging em `dist/<id>/<build>/` com `factory-manifest.json`, `hashes.json`, `unity-handoff-contract.json` (`packageTreeSha256`), `guardrails-report.json` (`0 FAIL` obrigatório em modo estrito) e `Assets/Editor/CharacterFactoryImporter.cs`. Nenhum comando da fábrica escreve diretamente em `../TacticsRPG/Assets/Resources/`.

## 1. Entrada obrigatória por Quarentena

1. Copiar o build verificado para a quarentena do Unity com:
   ```powershell
   node src/cli.mjs stage-quarantine --build dist/<id>/<build> --target "../TacticsRPG/Assets/Art/Quarantine/<RuntimeId>"
   ```
   O comando valida 100% dos hashes do build (falha se qualquer arquivo foi adulterado), proíbe `.meta` clonado e verifica o `packageTreeSha256` após a cópia.
2. No Unity (`../TacticsRPG`):
   - `CharacterFactoryTexturePostprocessor` aplica automaticamente `FullRect`, `Point`, `Uncompressed`, `PPU 100` e Custom Pivot por dimensão (`128×128 → 2/128`, `256×256 → 66/256`, `96×96 → 0.5`) também em `Assets/Art/Quarantine/<RuntimeId>/`.
   - Executar o menu **`Tactics/Inspecionar Quarentena (PlayMode Isolado)`** (`QuarantinePreviewHarness.cs`) para inspecionar fora de `Assets/Resources/` com câmera real (`TacticsCamera`, `Q`/`E`, MSAA desligado), pós-processamento (`SampleSceneProfile.asset`, `Bloom 1.25`), os 4 pisos de `Proving Grounds`, escala e velocidade `1×`, corpo sem arma e transição `128↔256`.

## 2. Promoção para `Assets/Resources/` e Registro no Runtime

- **Gate de promoção (`CharacterPromotionGate.cs`):** qualquer novo pacote em `Assets/Resources/` exige registro externo em `../TacticsRPG/Assets/Art/Quarantine/promoted-packages.json` com `packageTreeSha256`/`manifestSha256`/`hashes.json` válidos, decisão humana **6/6 (`CREATOR_APPROVED`)** vinculada ao build e **Gate 3 PlayMode (`CREATOR_APPROVED`)** vinculado ao mesmo build. Cópias diretas sob qualquer nome em `Assets/Resources/`, pacotes alterados após aceite, aprovações obsoletas e candidatos rejeitados (Nível 3) são bloqueados pela auditoria.
- **Âncora congelada (`OrcWarrior` / `orc-v1.guardrails-v11`):** preservada em `Assets/Resources/Characters/OrcWarrior/` por hash (`packageTreeSha256 = e2a4a55cc2bf00e21369f2988c5b5bd5203d886fb6dd83d25e4c3e27861c426e`, `292` arquivos). Aprovação de referência de estilo (`CREATOR_APPROVED`) fica registrada separadamente do Gate 3 PlayMode (`PENDING_CREATOR`).
- **Seleção em `UnitVisuals.cs`:** preserva integralmente o fallback legado do `OrcWarrior` para `RaceId == "orc"` sem override e suporta IDs visuais explícitos (`VisualProfileDefinition`, `SetVisualProfileId`, `RegisterCharacterIdVisualProfile`, `RegisterVisualProfile`) inteiramente na `Presentation`, distinguindo indivíduos da mesma raça sem alterar `Core`.
- **Validação pós-promoção:** compilar com `0` erros/warnings, rodar EditMode (`VisualGuardrailsAuditTests`, `OrcWarriorIntegrationTests`, suíte completa) e PlayMode (`OrcWarriorPlayModeTests`).
