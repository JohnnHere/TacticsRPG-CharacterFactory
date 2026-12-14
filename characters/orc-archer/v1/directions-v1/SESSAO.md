# Orc Archer V1 · 4 Vistas Direcionais + Equipamentos Independentes (13/12/2026)

- **Status técnico:** `TECHNICALLY_COMPLETE` (`validate --stage directions`: `62 PASS, 0 FAIL, 0 WARNING`; `guardrails-check --mode strict --require-four-views`: `51 PASS, 0 FAIL, 0 WARNING, 0 REQUIRES_ARTISTIC_REVIEW`)
- **Status artístico:** `VISUAL_REVIEW_REQUIRED` (`Gate base` — revisão das 4 vistas direcionais pelo criador)
- **Rota e provedor:** Caminho B · Blender `4.2.9` headless (`directions.blend`, 4 marcadores reabertos e verificados) → `prepare_reference_guide` MCP Pixel Here `0.1.0` → Nano Banana instância padrão `AN` (`antigravity`, sem uso de `A3` ou `A4`) → `masterize_external_art` + mapeamento estrito `OrcWarrior_v11.gpl` (27 tons) → Aseprite `1.3.18.6-x64` (`--batch --noinapp`, 4 camadas `weaponBack -> body -> weaponFront -> handFront`, `400 ms`, `groundY = 126`).

## Verificações de identidade e lateralidade 3D (zero espelhamento)

- `front_r`: reutilizado byte a byte de `surgical-v3/Idle.png` (`validated-poses-reused-not-regenerated`). Braçal longo no antebraço esquerdo (direita da tela), luva curta na mão direita (esquerda da tela), olhos legíveis sob o supercílio.
- `front_l`: luz topo-esquerda fixa (`dx <= 1.5`), braçal longo no antebraço esquerdo próximo (direita da tela), luva curta na mão direita afastada (esquerda da tela), ponta da gola caída na clavícula direita (esquerda da tela), olhos estreitos claros legíveis (`flipped_mask_iou = 0.824`, `literal_mirror = false`).
- `back_r`: anatomia traseira genuína sem feições faciais, crânio occipital careca com orelhas pontudas, capuz vinho dobrado sobre a nuca, gibão de couro cobrindo todo o dorso, braçal longo à esquerda da tela e luva curta à direita da tela.
- `back_l`: anatomia traseira genuína sem feições faciais, luz topo-esquerda fixa (`dx = -8.27`), braçal longo no antebraço esquerdo próximo (esquerda da tela) e luva curta na mão direita afastada (direita da tela) (`flipped_mask_iou = 0.583`, `literal_mirror = false`).
- **Vãos internos (`enclosed-matte`):** `0` ilhas suspeitas nas 4 vistas; cavidades entre braços e tronco 100% transparentes.

## Equipamentos independentes (`library/equipment/trail-v1/`)

- `trail-bow-icon.aseprite` / `trail-bow-icon.png` (`96×96`, `7/7 PASS`, `0 FAIL` em `guardrails-check --kind weapon --mode strict`, paleta V11).
- `trail-arrow-icon.aseprite` / `trail-arrow-icon.png` (`96×96`, `7/7 PASS`, `0 FAIL`, paleta V11), além dos estudos modulares `trail-bow.aseprite` (`40×96`) e `trail-arrow.aseprite` (`64×16`).

## Próxima etapa

Aguardar decisão do criador no `Gate base` (4 vistas) e confirmação sobre avançar pelo `Gate representative` (`AttackBow front_r` `256×256` em 4 camadas independentes) ou abrir exceção explícita para gerar diretamente o lote completo de animações rumo à quarentena do Playtest.
