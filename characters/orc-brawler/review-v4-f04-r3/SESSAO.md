# OrcBrawler V4 · Defeat front_r F04 · Revisão R3 (13/12/2026)

- **Status técnico:** `TECHNICALLY_COMPLETE`
- **Status artístico:** `VISUAL_REVIEW_REQUIRED` (`PENDING_CREATOR`, sem alteração no Unity)
- **Base de entrada:** `characters/orc-brawler/playtest-v4-matte/masters/Defeat.aseprite` (`sha256: 89ed499d652ea1219c628a20610cf4847b0787a46e0c4b416c2b5109b2f2065f`)
- **Mestre gerado:** `characters/orc-brawler/review-v4-f04-r3/Defeat.aseprite` (Aseprite `1.3.18.6-x64` via `--batch --noinapp`, perfil isolado `tmp/aseprite-batch-profile`)

## Diagnóstico da falha nas revisões anteriores (`V4`, `R1` e `R2`)

1. **Resíduo do coque na nuca (`y=92..100`):** na derivação original `playtest-v4` (`playtest-v4/evidence/retouch.lua`), a caixa `box(84,94,97,103)` preencheu o volume saliente do coque antigo da V3 com duas faixas verdes horizontais chapadas (`#3a541e` em `y=94..97` e `#2a3f16` em `y=98..103`), mantendo a protuberância do coque na silhueta da nuca sem vinco cervical. Nem `R1` nem `R2` tocaram nessa região (`verify.cjs` restringia edições a `x=88..98, y=100..113`).
2. **Meia-elipse radial (`x=88..98, y=100..113`):** o `dome(94,108,5,7)` da V4 aplicou um gradiente radial concêntrico de 6 verdes (`pillow-shading` com foco `#748b36`) apenas sobre a metade direita do crânio onde havia cabelo preto. Em `R1` e `R2`, contornar essa meia-elipse com `#181a20`/`#0c0f12` isolou metade da cabeça como uma bolha/ovo verde destacado da orelha e gerou conflito com a faixa vinho original à esquerda.

## Correção executada em `review-v4-f04-r3`

- **Escopo estrito:** exclusivamente o quadro 5 (`orc_defeat_front_r_04`, índice 0-based `4`), janela `x=80..100, y=92..116` (`348` pixels alterados, `19` quadros restantes 100% idênticos byte a byte em RGBA, tags, camadas `body -> ink` e durações `70/95/115/130/290 ms` preservadas).
- **Trapézio e nuca:** aparados `20` pixels residuais da protuberância externa do coque antigo, reconstruída a inclinação diagonal do trapézio em clusters musculares (`#4d6b26 -> #3a541e -> #2a3f16 -> #1a2910`) e esculpido o vinco escuro nuca/occipital (`#181a20` / `#1a2910`) separando dorso e crânio.
- **Crânio careca, orelha e faixa vinho:** unificado o domo craniano esférico em planos cel-shaded chapados com luz topo-esquerda (`#5e7b2c -> #4d6b26 -> #3a541e -> #2a3f16 -> #1a2910`, sem `pillow-shading` nem cores fora de `OrcWarrior_v11.gpl`), isolada a orelha pontuda à esquerda (`x=82..83, y=104..108`) e reconstruída uma única faixa de tecido vinho contínua (`#63302e / #4b2226 / #36171f / #230e16`) envolvendo a fronte acima do supercílio sombreado apoiado no solo.
- **Separação de camadas:** `#0C0F12` gravado exclusivamente na camada `ink` e demais tons na camada `body`, confirmado por reabertura do `.aseprite`.

## Validações e auditorias

- `verify.cjs` (`diff.json`): `19/19` quadros inalterados idênticos, `0` cores fora dos 27 tons da `OrcWarrior_v11.gpl`, alfa 100% binário.
- `master-check` (`master-check.json`): `PASS` (`0 FAIL`, `camadas=[body -> ink]`, `cels=40`, tempos sincronizados).
- `guardrails-check --mode strict` (`strict.json`): `12 PASS`, `0 FAIL`, `0 REQUIRES_ARTISTIC_REVIEW` (`defeat-projection = PASS` com `0/16` faixas fora da tolerância; `enclosed-matte = PASS`; `lightDelta` reduzido de `dx=4.81` na V4 / `3.21` na R2 para `dx=2.24, dy=-3.08`, mantendo `1 WARNING` esperado de pose deitada).
- `audit_sprite` MCP `pixel-here` (`sprite.json`, perfil `tactics-128`): `0 FAIL`, `17` cores, `0` alfa parcial, `0` halo claro, `mixel_score = 0.0`, cobertura de contorno escuro `99.62%`.
- `audit_animation_consistency` + `generate_temporal_report` MCP `pixel-here` (`temporal/`): `PASS` (`0 FAIL`, `0 WARNING`, `0 REQUIRES_ARTISTIC_REVIEW`, `0` cores estranhas à paleta V11; 2 incertezas preservadas por ausência de `skeleton_3d_manifest` e `persistent_features` explícitos).

## Próxima etapa

Apresentar comparação em `8×`, `2×` e `1×` (sobre `ProvingGrounds` `mud` e `ice`) ao criador e aguardar aprovação explícita antes de atualizar o pacote em quarentena no Unity (`playtest-v4-matte`).
