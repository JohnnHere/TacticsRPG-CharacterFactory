# Orc Archer V1 · Clipe Representativo AttackBow front_r + Ciclo Idle front_r (13/12/2026)

- **Status técnico:** `TECHNICALLY_COMPLETE`
  - `validate --id orc-archer --stage representative`: `87 PASS, 0 FAIL` (`Gate base` preservado íntegro).
  - `master-check --layers-off` em `attack_bow_front_r.aseprite` (`256×256`, `groundY = 190`, `visibleInterval = [1, 6]`, `durations = [45,70,85,100,130,50,110,90]` = `680 ms`): `PASS` (`0 FAIL`, `weaponPx = [0, 999, 1059, 1027, 1030, 927, 636, 0]`).
  - `master-check --layers-off` em `idle_cycle_front_r.aseprite` (`128×128`, `groundY = 126`, `durations = [400,450,500,450,400]` = `2.200 ms`): `PASS` (`0 FAIL`).
  - `guardrails-check --mode strict`:
    - `AttackBow` composto armado (`8` quadros `256×256`, `characterArmed`): `74 PASS, 0 FAIL, 0 WARNING, 0 REQUIRES_ARTISTIC_REVIEW`.
    - `AttackBow` corpo desarmado (`--layers-off`, `8` quadros `256×256`, `character`): `99 PASS, 0 FAIL, 0 WARNING, 0 REQUIRES_ARTISTIC_REVIEW`.
    - `Idle front_r` (`5` quadros `128×128`, `character`): `63 PASS, 0 FAIL, 0 WARNING, 0 REQUIRES_ARTISTIC_REVIEW`.
  - `audit_animation_consistency` (MCP Pixel Here V2):
    - `Idle front_r`: `PASS` (`0 FAIL, 0 WARNING`).
    - `AttackBow front_r` corpo desarmado (`--layers-off`): `PASS` (`0 FAIL, 0 WARNING`, `0` cores externas).
    - `AttackBow front_r` composto armado: `0 FAIL, 1 WARNING` (`geo_head_size_f05` — falso positivo documentado idêntico ao `AttackSwordA F05` da V11 em `docs/PIXEL_HERE_QUALIFICATION.md`, causado pela ponta superior do arco em `y=67` elevar o topo da caixa global `6 px` acima do crânio em `y=73` no disparo).
- **Status artístico:** `VISUAL_REVIEW_REQUIRED` (`Gate representative` — revisão humana a `1×` pelo criador).

## Processo Caminho B, lacuna identificada no MCP e correção 3D pré-masterização

- **Lacuna identificada no Pixel Here V2 (sem alterar código do motor):** `list_motion_clips` possui `9` clipes mas ainda não inclui preset de `AttackBow`, e `masterize_animation` empacota mestres `128×128` de 2 camadas (`body` + `ink`) em vez de `256×256` de 4 camadas (`weaponBack -> body -> weaponFront -> handFront`). Conforme a diretriz do criador, o código do Pixel Here não foi modificado: o movimento foi resolvido no Blender `4.2.9` headless (`attack_bow_front_r.blend`, 5 marcadores reabertos com delta `< 1e-4` e câmera travada no `Idle front_r`), estilizado no Nano Banana (`AN` / `antigravity`, sem uso de `A3` ou `A4`), masterizado via `masterize_external_art` + paleta estrita `OrcWarrior_v11.gpl` (27 tons) e empacotado em 4 camadas reais no Aseprite `1.3.18.6-x64` (`--batch --noinapp`).
- **Correção 3D registrada:** no primeiro passe (`pass1_low_bow_arm/`, preservado), `k2..k4` mantinham o braço esquerdo próximo à linha do quadril por influência da referência estática. Os moldes 3D `k2..k4` foram reajustados com abdução horizontal do ombro esquerdo e regenerados na `AN`, resultando em linha horizontal de mira (`y = 104..105` entre mão direita na mandíbula e punho esquerdo estendido) e `0 px` de deslizamento das botas (`x = 94..156` nos 8 quadros).
- **Independência de equipamentos (`attack-only-v1`):** `trail-bow` e `trail-arrow` residem exclusivamente em `weaponBack` (ramo superior em plano afastado) e `weaponFront` (empunhadura vinho, ramo inferior, corda inteiriça e flecha disparada em `F05`), com `handFront` envolvendo a empunhadura e a cocca a partir dos pixels exatos das mãos de `body`.

## Próxima etapa

Aguardar aprovação do `Gate representative` pelo criador para expandir o lote completo de animações (`Idle` 4 vistas, `Walk` 48q, `AttackBow` 4 vistas, `AttackUnarmed`, `Hit`, `Defeat` e `Portrait` `96×96`) e estagiar o `OrcArcher V1` na quarentena do Playtest junto do `OrcBrawler V4 R3` e do `OrcWarrior V11`.
