# Fontes e auditoria técnica

Snapshot atualizado: 2026-12-02. Confirme código/contratos quando mudarem. O antigo piloto `WarriorPilot` e seus documentos históricos (`HUMAN_WARRIOR_*.md`) foram aposentados e removidos em 2026-11-19; o perfil visual oficial integrado é `OrcWarrior` (`orc-v1.guardrails-v11`), congelado por hash como única âncora de estilo aprovada pelo criador (`CREATOR_APPROVED` para referência de estilo; Gate 3 PlayMode permanece `PENDING_CREATOR`).

| Necessidade | Fontes na raiz do projeto |
|---|---|
| Autoridade | `Docs/AGENTS.md`, `Docs/GameDesign/DOCUMENT_INDEX.md`, `Docs/GameDesign/DESIGN_DECISIONS.md` |
| Estilo/processo | `Docs/ART_DIRECTION.md`, `Docs/Art/VISUAL_GUARDRAILS.md`, `Docs/Art/VISUAL_GUARDRAILS_EXTENDED_DOMAINS.md`, `Docs/Art/AUDITORIA_ANTI_AI_SLOP_PERSONAGENS.md`, `Docs/Art/CHARACTER_PIPELINE.md`, `Docs/Art/Characters/CHARACTER_TEMPLATE.md` |
| Perfil integrado / Cenário | `Docs/Art/Characters/ORC_WARRIOR_MVP.md`, `Docs/Art/PROVING_GROUNDS_SCENARIO.md` |
| Quarentena / Promoção | `Assets/Art/Quarantine/README.md`, `Assets/Art/Quarantine/promoted-packages.json` |
| Identidade | `Docs/GameDesign/RACES.md`, `Docs/GameDesign/RACIAL_ABILITIES.md`, `Docs/GameDesign/JOB_SYSTEM.md`, `Docs/GameDesign/JOB_CATALOG.md`, `Docs/GameDesign/JOB_ACCESS_RULES.md` |
| Cultura/recrutamento | `Docs/GameDesign/FACTIONS_AND_RECRUITMENT.md`; localize documentos adicionais de lore apenas se relevantes |
| Sistemas futuros | `Docs/GameDesign/UNITY_ARCHITECTURE.md`, `Docs/GameDesign/SUMMONING_SYSTEM.md` |
| Estado/marcos | `Docs/GAMEPLAY.md`, `Docs/ROADMAP.md` |
| Código efetivo | `Assets/Scripts/Presentation/UnitView.cs`, `Assets/Scripts/Presentation/UnitVisuals.cs`, `Assets/Scripts/Presentation/BattleSandbox.cs`, `Assets/Scripts/Editor/CharacterFactoryTexturePostprocessor.cs`, `Assets/Scripts/Editor/CharacterPromotionGate.cs`, `Assets/Scripts/Editor/QuarantinePreviewHarness.cs`, `Assets/Scripts/Editor/OrcWarriorTexturePostprocessor.cs` |
| Testes existentes | `Assets/Tests/EditMode/DirectionMappingTests.cs`, `Assets/Tests/EditMode/IdleFrameTests.cs`, `Assets/Tests/EditMode/WalkFrameTests.cs`, `Assets/Tests/EditMode/OrcWarriorIntegrationTests.cs`, `Assets/Tests/EditMode/VisualGuardrailsAuditTests.cs`, `Assets/Tests/PlayMode/OrcWarriorPlayModeTests.cs` |
| Imagens / Manifesto | `Assets/Resources/Characters/OrcWarrior/Idle/orc_idle_front_r_00.png`, `Assets/Resources/Characters/OrcWarrior/factory-manifest.json` |

Autoridade: pedido explícito vigente > decisões expressas > especificações temáticas recentes > propostas históricas. Código prova implementação, não aprovação de design. Jobs e raças documentados não implicam todos os 63/28 implementados. Transformações evolutivas são talentos raciais; recrutamento narrativo é independente. High Elf representa aristocracia, não superioridade biológica.

## Estado efetivamente inspecionado

- `UnitVisuals` preserva integralmente o fallback legado do `OrcWarrior` (`Assets/Resources/Characters/OrcWarrior/`, 291 PNGs + `factory-manifest.json` v11, `32` clipes) para unidades com `RaceId == "orc"` ou nome `Orc*` sem override, **e** suporta IDs visuais explícitos (`VisualProfileDefinition`, `SetVisualProfileId`, `RegisterCharacterIdVisualProfile`, `RegisterVisualProfile`, `ResolveVisualProfileId`) inteiramente na `Presentation`, permitindo distinguir dois indivíduos da mesma raça sem alterar `Core`.
- `CharacterFactoryTexturePostprocessor` aplica `FullRect` + Custom Pivots (`128×128 → 2/128`, `256×256 → 66/256`, `96×96 → 0.5`), `Point`, `Uncompressed` e `PPU 100` tanto em subpastas com `factory-manifest.json` de `Assets/Resources/Characters` quanto de `Assets/Art/Quarantine`.
- `QuarantinePreviewHarness` permite inspeção isolada em quarentena no Unity (fora de `Assets/Resources`) com câmera real (`TacticsCamera`, `Q`/`E`, MSAA desligado), `SampleSceneProfile.asset` (`Bloom 1.25`), 4 pisos reais de `Proving Grounds`, escala e velocidade `1×`, corpo sem arma e transição `128↔256`.
- `CharacterPromotionGate` audita `Assets/Resources` contra `Assets/Art/Quarantine/promoted-packages.json`: preserva a âncora congelada `OrcWarrior` por `packageTreeSha256`, exige hashes + decisão humana 6/6 + Gate 3 vinculados ao build para qualquer novo pacote e detecta cópia direta sob qualquer nome, pacote alterado após aceite, aprovação obsoleta e candidato rejeitado (Nível 3).
- `UnitView` suporta `UsesGroundPivot`, `UsesHalfCycleWalkSteps`, `durationsMs` por quadro do manifesto e `Defeat` travado no último quadro (`DefeatFrameIndex`). Sob `attack-only-v1`, `Idle`, `Walk`, `Hit`, `Defeat` e `AttackUnarmed` são desarmados (`128×128`), enquanto ataques armados (`256×256`) são selecionados conforme `Unit.Weapon` ou override Dev (`[F6]`).
