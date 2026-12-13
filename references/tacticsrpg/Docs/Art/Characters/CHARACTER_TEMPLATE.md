# CHARACTER_TEMPLATE — Especificação de novo personagem

> Preencher este template ao criar um novo personagem. Processo completo e padrões técnicos:
> `../CHARACTER_PIPELINE.md` (v1.3 — **Caminho B obrigatório**) e `../VISUAL_GUARDRAILS.md`. Linguagem visual: `../../ART_DIRECTION.md`.
> Exemplo preenchido (única âncora de personagem aprovada): `ORC_WARRIOR_MVP.md`.
> **Exploração de conceito é livre, mas nenhuma base de produção ou lote começa antes do Gate 1 e da Prova de Identidade 1× preenchida.**

## 1. Identidade e separação de camadas (Prova de Identidade 1×)

- **CharacterId** (pasta/prefixo de assets, minúsculo): `______`
- **RuntimeVisualId explícito** (para `UnitVisuals`, distingue dois indivíduos da mesma raça): `______`
- **Nome de trabalho:** ______
- **Raça / perfil corporal (`Docs/GameDesign/RACES.md`):** ______ (`Pequeno 84–96 px` · `Anão 96–104 px` · `Humanoide médio 106–114 px` · `Robusto 116–122 px` · `Grande 122–125 px`)
- **Classe / Job (`Docs/GameDesign/JOB_CATALOG.md`):** ______
- **Papel:** jogável (time 0) · inimigo · NPC — ______
- **Categoria na Tríade (`config/golden-lineup.json`):** `Robusto` (âncora ativa) · `Humanoide médio` (piloto único até aceite) · `Pequeno` (piloto único até aceite) — ______
- **Status:** piloto de calibração · produção em lote (apenas categoria com âncora `ACTIVE_ANCHOR`) — ______

### Separação explícita de responsabilidade visual
- **Pertence ao estilo do jogo (fixo):** `5,0–5,5` cabeças adulto (`4,0–4,5` apenas `Pequeno`; `≤ 3,5` proibido), contorno externo `1 px` `#0C0F12`, luz topo-esquerda `~45°` nas 4 vistas, clusters `≥ 2×2 px`, alfa binário `0/255`, `attack-only-v1`, `idle-balanced-v1` (`2200 ms`).
- **Pertence ao indivíduo:** rosto, idade aparente, pele racial, postura, porte e traços permanentes — ______
- **Pertence ao Job:** silhueta de roupa/armadura/espaço negativo legível **sem arma** — ______
- **Pertence ao equipamento:** assets independentes em `Weapons/` e clipes de ataque dedicados (`attack-only-v1`) — ______

## 2. Silhueta, proporções e diferenciação a 1×

- **Proporção fechada (`VISUAL_GUARDRAILS.md`):** `5,0–5,5` cabeças (adulto padrão; cabeça `19–23 px`) ou `4,0–4,5` cabeças (`Pequeno`); altura em pé em `128×128` (`groundY = 126`) dentro da faixa do perfil corporal declarado acima; largura em `Idle ≤ 96 px`.
- **Sinais que sobrevivem à perda de cor (silhueta preta + escala de cinza) e à retirada da arma a 1×:**
  1. Massa dominante / espaço negativo: ______
  2. Postura / silhueta de cabeça-ombros-roupa: ______
- **Mão dominante (fixa nas 4 vistas):** `direita` / `esquerda` — ______
- **Assimetrias localizadas apontáveis nas 4 vistas:** ______
- **Candidato mais parecido na biblioteca e como diferenciá-los a 1×:** `id: ______` · diferença em silhueta/valor/cor: ______
- **Se variante de roupa (`outfit` do mesmo indivíduo) — sinais obrigatórios a preservar:** rosto, porte, rampa de pele, mão dominante, assimetrias ______

## 3. Paleta, rampas compartilhadas e variantes declaradas

- **Paleta mestre compartilhada (`config/master-materials.gpl`):** versão `tacticsrpg-master-materials-v1` · rampas compartilhadas usadas (`ink`, `darkIron`, `forgedSteel`, `leather`, `wood`, `restrainedBronzeGold`): ______
- **Variantes deliberadas de rampa neutra (declarar se fugir do `.gpl` compartilhado):** ______ (ou `nenhuma`)
- **Slots variáveis da ficha (3–5 cores principais + pele racial):**
  - Pele racial (`4–5` tons, nunca copiar verde Orc): ______
  - Tecido/armadura do Job (`3–4` tons, saturação média `0,20–0,42`): ______
  - Acento focal (`1–2` tons, `≤ 10%` da área): ______
- **Referência visual aprovada (Gate 1):** `characters/<id>/concepts/…` — ______
- **Contraexemplos Nível 3 bloqueados:** nunca usar `orc-pixellab-01`, `02`, `06`, `08` ou `09` como âncora em prompts ou receitas.

## 4. Vistas direcionais (4 — rótulos de TELA, sem espelhamento)

| Vista | Arquivo no pacote (`factory-manifest.json`) | Mestre `.aseprite` | Status |
|---|---|---|---|
| `front_r` | `Idle/<prefix>_idle_front_r_00.png` (base nativa) | `source/aseprite/Idle/<prefix>_idle_front_r.aseprite` | ______ |
| `front_l` | `Idle/<prefix>_idle_front_l_00.png` | `source/aseprite/Idle/<prefix>_idle_front_l.aseprite` | ______ |
| `back_r`  | `Idle/<prefix>_idle_back_r_00.png` | `source/aseprite/Idle/<prefix>_idle_back_r.aseprite` | ______ |
| `back_l`  | `Idle/<prefix>_idle_back_l_00.png` | `source/aseprite/Idle/<prefix>_idle_back_l.aseprite` | ______ |

Regras: rosto nas `front_*`, anatomia dorsal construída nas `back_*`, `_l/_r` = lado da TELA, **proibido `flipX` ou máscara espelhada com nova luz**. Ordem de produção: conceito aprovado → base nativa `front_r` (1 imagem) → 4 vistas revisadas → pose-chave e 1 clipe representativo em 1× → expansão por lote.

## 5. Inventário de animações (enumerado por `factory-manifest.json` — ver `../CHARACTER_PIPELINE.md` §2/§6)

| Clipe | Quadros/vista | Durações (`durationsMs`) | Canvas | Pivô (`groundY`) | Camadas `.aseprite` | Status |
|---|---|---|---|---|---|---|
| `Idle` | `5` (`idle-balanced-v1`) | `[400,450,500,450,400]` (`2200 ms`) | `128×128` | `(0.5, 0.015625)` (`126`) | corpo funcional (sem arma) | ______ |
| `Walk` | `16` frente / `8` costas (ou conforme manifesto) | `16×80 ms` / `8×160 ms` (`1280 ms`) | `128×128` | `(0.5, 0.015625)` (`126`) | corpo funcional (sem arma) | ______ |
| `AttackUnarmed` | `5` (ou conforme manifesto) | `[80,110,50,90,120]` (`450 ms`) | `128×128` | `(0.5, 0.015625)` (`126`) | corpo funcional (sem arma) | ______ |
| `Hit` | `5` | `[45,95,115,95,100]` (`450 ms`) | `128×128` | `(0.5, 0.015625)` (`126`) | corpo funcional (sem arma) | ______ |
| `Defeat` | `5` | `[70,95,115,130,290]` (`700 ms`) | `128×128` | `(0.5, 0.015625)` (`126`) | corpo funcional (sem arma) | ______ |
| `Attack<Arma>` (`attack-only-v1`) | conforme manifesto | conforme manifesto | `256×256` (`bodyOffset [64,64]`) | `(0.5, 0.2578125)` (`190`) | `weaponBack → body → weaponFront → handFront` | ______ |
| `Weapons/<weapon-id>` | `1` ícone/arma | — | `96×96` | `(0.5, 0.5)` | arma isolada | ______ |

A contagem total de clipes do pacote é sempre a quantidade efetiva de chaves em `factory-manifest.json` (`clips`, ex.: `32` no `OrcWarrior`, ou `20` se apenas corpo sem variantes armadas).

## 6. Passagem obrigatória: Factory → Quarentena → Jogo

1. **Staging na Factory:** `../TacticsRPG-CharacterFactory/dist/<id>/<build>/` com `factory-manifest.json`, `hashes.json`, `unity-handoff-contract.json` e `guardrails-check --mode strict` (`0 FAIL`).
2. **Entrada obrigatória em quarentena:** `Assets/Art/Quarantine/<RuntimeVisualId>/` (fora de `Assets/Resources/`, com import real via `CharacterFactoryTexturePostprocessor` e inspeção isolada em `QuarantinePreviewHarness` sobre `Proving Grounds`).
3. **Promoção para `Assets/Resources/Characters/<RuntimeVisualId>/`:** somente após `hashes.json` 100% íntegros, decisão humana **6/6** vinculada ao `packageTreeSha256`, **Gate 3 (`CREATOR_APPROVED`)** registrado em `Assets/Art/Quarantine/promoted-packages.json` e registro explícito em `UnitVisuals`.

## 7. Tratamento de equipamento e procedência

- **Rota de autoria (sob a fundação obrigatória do Caminho B — Chassi 3D Headless → Verniz Pixel Art 2D):** chassi/rig 3D headless (`arquétipo corporal + 4 câmeras 35°–40° + luz topo-esquerda chapada + cinemática 3D`) finalizado via `pixel-here+aseprite`, `pixellab+aseprite` ou `aseprite-only` (em todas as ferramentas, `.aseprite` editável com camadas reais e durações corretas é a fonte de produção; campos não expostos pela ferramenta ficam `"UNAVAILABLE"`). Proibido `2D cutout` de PNG estático e upscale de bases `~48–64 px`.
- **Arma(s) independente(s) e `visibleInterval`:** ______
- **Estado de suporte no runtime:** `attack-only-v1` via clipes dedicados; overlay dinâmico de arma em tempo real segue pendente.

## 8. Integração técnica (Presentation)

- Registrado por ID visual explícito em `UnitVisuals` (preservando seleção legada do `OrcWarrior`)? — ______
- Postprocessor `CharacterFactoryTexturePostprocessor` (`FullRect`, `Point`, `Uncompressed`, `PPU 100`, Custom Pivot) verificado na quarentena e em `Resources/`? — ______
- Registro em `Assets/Art/Quarantine/promoted-packages.json` com `packageTreeSha256`, 6/6 e Gate 3? — ______

## 9. Testes e Aprovação

- Factory (`validate`, `guardrails-check --mode strict`, round-trip Aseprite, `lineup` 1×): ______
- Unity (`EditMode`, `VisualGuardrailsAuditTests`, `QuarantinePreviewHarness` / `PlayMode`): ______
- Gate 1 (conceito): ______ · **Gate Cirúrgico 2 Quadros (`1 Idle` + `1 giro/queda 3D` vs `OrcWarrior`):** ______ · Gate base (4 vistas): ______ · Clipe representativo 1×: ______ · Gate 2 (consistência + 6/6): ______ · Gate 3 (final em jogo pelo criador): ______

## 10. Histórico

- 2026-__-__ — criação da especificação · ______
