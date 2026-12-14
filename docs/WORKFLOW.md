# Fluxo de produção e comandos

A [memória de produção](PRODUCTION_MEMORY.md) descreve os comandos de consulta, retomada e verificação de conflitos. O contexto produzido por `prepare` é uma fotografia do momento. Atualize a leitura pela CLI antes de agir.

Antes de iniciar ou retomar uma produção, siga o [fluxo com Pixel Here](PIXEL_HERE_WORKFLOW.md) e a [regra de confirmação de exceções](../AGENTS.md).

## 1. Taxonomia de status de entrega

Todo pacote apresentado carrega **um** destes quatro status (contrato completo em [`docs/ARTISTIC_QUALITY_GATES.md`](ARTISTIC_QUALITY_GATES.md) e [`config/artistic-quality-gates-v1.json`](../config/artistic-quality-gates-v1.json)):

| Status | O que foi provado | O que **não** foi provado | Quem atribui |
|---|---|---|---|
| `TECHNICALLY_COMPLETE` | dimensões, `groundY`, alpha binário, hashes, mestres `.aseprite`, contagem de quadros, `guardrails-check --mode strict` com `0 FAIL` | qualidade visual, anatomia, perspectiva entre vistas | validação / auditoria / DEV |
| `VISUAL_REVIEW_REQUIRED` | o acima **e** ausência dos defeitos cobertos pelos gates artísticos + prancha 1× gerada | que o conjunto está bom aos olhos do criador | DEV após os gates |
| `ARTISTIC_REVISION_REQUIRED` | existe defeito de anatomia, perspectiva, silhueta, coreografia ou limpeza de pixels (para na primeira quebra) | — (bloqueia avanço de etapa e exportação) | criador, QA visual ou DEV |
| `CREATOR_APPROVED` | inspeção visual humana e declaração explícita, com data, escopo e hash do build | integração Unity, runtime, outras vistas (salvo escopo explícito) | **somente o criador** |

Precedência: `ARTISTIC_REVISION_REQUIRED` > `VISUAL_REVIEW_REQUIRED` > `TECHNICALLY_COMPLETE` > `CREATOR_APPROVED`.

## 2. Regras operacionais de produção (perfil ativo `factory-manifest-v1`)

1. **Perfil ativo padrão (`factory-manifest-v1`):** `new`, `outfit`, `prepare`, `validate`, `review`, `export` operam no perfil ativo (`128×128` corporal `groundY=126`, `256×256` ataques armados `groundY=190`, `96×96` ícones, `PPU 100`, `FullRect`, `attack-only-v1`, `idle-balanced-v1`, 4 vistas). Fixtures legadas de 97 slots exigem `--profile legacy` explícito; `compose` Node legado é proibido na produção ativa.
2. **Mestre `.aseprite` editável obrigatório:** válido para ambas as rotas (`pixellab+aseprite` e `aseprite-only`). `import --kind sprite` no perfil ativo exige `--master <caminho.aseprite>` e registra proveniência completa por rota (campos não expostos pela ferramenta recebem `"UNAVAILABLE"` literal). Conferir mestres com `node src/cli.mjs master-check`.
3. **Prova de Identidade em 1× e Política de Calibração:** preencher `identityProof1x` na ficha (`character.json`) antes de avançar para `base`, separando estilo do jogo, indivíduo, Job e equipamento (mão dominante, assimetrias localizadas e sinais desarmados). Categorias `PENDING_CALIBRATION` (`Humanoide médio`, `Pequeno`) autorizam **1 piloto de calibração** (`--calibration-pilot`) e bloqueiam produção em lote até o aceite da âncora da categoria. Referências históricas Nível 3 (`orc-pixellab-01`, `02`, `06`, `08`, `09`) são bloqueadas como âncora.
4. **Progressão por etapas (para na primeira quebra):**
   - `concept` → `base` (1 imagem nativa basta para explorar a base) → `directions` (4 vistas sem espelhamento) → `representative` (pose-chave + 1 clipe representativo em 1×) → `animation` (expansão em lote) → `consistency` → `export` (roda `guardrails-check --mode strict` sobre o pacote realmente entregue e emite `hashes.json` + `unity-handoff-contract.json`) → `stage-quarantine`.
   - Qualquer `changes_requested` bloqueia o avanço até correção e nova revisão.
5. **Revisão artística em contexto (`lineup`):** gera `lineup-sheet.png` e `lineup-review.html` com silhueta preta 1×, valores em escala de cinza 1×, cor vs âncora (`OrcWarrior` V11) e candidato mais próximo, tabela `identityProof1x`, revisão de movimento (contato de pés + flicker) e diagnósticos ambíguos (`REQUIRES_ARTISTIC_REVIEW`).
6. **Arquitetura obrigatória de criação/ampliação de raças e Jobs — Caminho B (agnóstico de ferramenta):**
   - **Chassi 3D Headless Invisível → Verniz Pixel Art 2D Nativo:** toda nova classe, raça ou expansão animada parte de manequim/esqueleto 3D articulado em background (4 câmeras `front_r/front_l/back_r/back_l` em pitch `35°–40°` sem `flipX`, luz topo-esquerda `~45°` em degraus chapados, proporção `5,0–5,5` cabeças / perfil corporal, `groundY` cravado, camadas `weaponBack -> body -> weaponFront -> handFront` e cinemática 3D real para locomoção, golpes com torque e queda `Defeat` no solo), aplicando a ferramenta 2D escolhida (`Pixel Here`, `PixelLab`, Aseprite puro ou qualquer ferramenta futura) como camada de estilização Pixel Art nativa `128×128` (`256×256` armado) e salvando obrigatoriamente em `.aseprite` editável.
   - **Proibições e Gate Cirúrgico de 2 Quadros:** é proibido tentar animar personagens `128×128` fatiando PNGs estáticos em pedaços 2D (`2D cutout`), esticar bases de `~48–64 px` para `128×128` ou disparar lotes de 20–32 clipes sem antes aprovar **2 quadros cirúrgicos (`1 Idle` + `1 ação de rotação/queda 3D`) lado a lado a 1×/2× com o `OrcWarrior`**.

## 3. Comandos CLI da fábrica

Execute a partir da raiz do repositório (Node >= 20):

```powershell
node src/cli.mjs doctor
node src/cli.mjs editor-check
node src/cli.mjs new --id heroi-piloto --race Humano --job Warrior --weapons SwordA --calibration-pilot --runtime-id HeroiPiloto
node src/cli.mjs prepare --id heroi-piloto --purpose concept
node src/cli.mjs import --id heroi-piloto --input C:/candidatos/base.png --kind concept --name c1 --route aseprite-only
node src/cli.mjs review --id heroi-piloto --gate concept --decision approved --reviewer Criador --evidence "Conceito aprovado."
# Preencher identityProof1x em characters/heroi-piloto/character.json, depois:
node src/cli.mjs prepare --id heroi-piloto --purpose base
node src/cli.mjs import --id heroi-piloto --input C:/sprites/idle_front_r_00.png --kind sprite --slot Idle/heroi_piloto_idle_front_r_00.png --master source/aseprite/idle_front_r.aseprite --route aseprite-only
node src/cli.mjs validate --id heroi-piloto --stage base
# Após as 4 vistas:
node src/cli.mjs validate --id heroi-piloto --stage directions
node src/cli.mjs review --id heroi-piloto --gate base --decision approved --reviewer Criador --evidence "4 vistas revisadas."
# Pose-chave + 1 clipe representativo em 1x:
node src/cli.mjs prepare --id heroi-piloto --purpose representative
node src/cli.mjs validate --id heroi-piloto --stage representative
node src/cli.mjs review --id heroi-piloto --gate representative --decision approved --reviewer Criador --evidence "Clipe 1x aprovado."
# Expansão completa, conferência de mestres, prancha 1x, export estrito e staging em quarentena:
node src/cli.mjs prepare --id heroi-piloto --purpose animation
node src/cli.mjs master-check --input characters/heroi-piloto/source/aseprite/sword_a_front_r.aseprite --expected-layers weaponBack,body,weaponFront,handFront --ground-y 190 --visible-interval 2,11 --layers-off
node src/cli.mjs validate --id heroi-piloto --stage full
node src/cli.mjs lineup --id heroi-piloto --output "tmp/lineup-heroi-piloto"
node src/cli.mjs review --id heroi-piloto --gate consistency --decision approved --reviewer Criador --evidence "Gate 6/6 aprovado." --gate-6of6 YES,YES,YES,YES,YES,YES
node src/cli.mjs export --id heroi-piloto
node src/cli.mjs stage-quarantine --build dist/heroi-piloto/<BUILD> --target "../TacticsRPG/Assets/Art/Quarantine/HeroiPiloto"
```

Para edição/exportação via Aseprite, consulte [`docs/ASEPRITE.md`](ASEPRITE.md). Para receitas versionadas (`recipe-save` / `recipe-review`), consulte [`docs/RECIPES.md`](RECIPES.md).
