# OrcBrawler desarmado · playtest V4

## Revisão da nuca e transparência · V4 R3 careca

A quarentena ativa para a comparação no Editor passou a ser `OrcBrawlerV4R3` (`packageTreeSha256 = 4317de7dcee25826c8ff749f6274d575ba9352c3f142193388b36abf4f5ddbf3`). As entregas anteriores `OrcBrawler`, `OrcBrawlerV4` e `OrcBrawlerV4Matte` continuam preservadas. O pacote `playtest-v4-r3` soma a remoção do fundo preso em `Walk back_r F05` à reconstrução aprovada de trapézio, vinco cervical, crânio careca, orelha e faixa vinho em `Defeat front_r F04`. Para verificar ou reinstalar a partir do build da fábrica, use `node tools/import-orc-brawler-playtest.mjs --bald --matte --r3 --stage-quarantine`. Sem promoção.


## Revisão em 13/12/2026 · playtest-v4

O criador rejeitou o coque da V3. O Brawler é careca nas quatro vistas, nos cinco estados e no retrato. A faixa de tecido foi preservada. Personalizações exigem solicitação explícita. A V3 continua arquivada para rastrear as poses e os insumos originais.

O retoque dos seis mestres no Aseprite preservou 128 quadros de corpo, retrato, 20 clipes, tags e tempos. Foram reconstruídas as áreas antes cobertas pelo coque, inclusive na queda, e ajustadas sombras com a paleta V11. Houve correção de fragmentos isolados e saturação. Sem nova geração, treino ou promoção.

O playtest anterior de ambos os times usava `Assets/Art/Quarantine/OrcBrawlerV4/`. A árvore de 130 arquivos tem SHA-256 `c7593a40caf890a457cd36b42495b3e3e33c82e17d8b5de8029706fb979663f3`. A auditoria registrou 1.554 verificações aprovadas, zero falhas, três alertas de iluminação em Hit e Defeat e 18 comparações direcionais para revisão. A licença do Unity bloqueou o EditMode antes da execução com código 198. PlayMode, revisão artística, 6/6 e Gate 3 pendentes.

Para verificar a V4 pelo acervo ou instalar em uma quarentena vazia, execute na fábrica

```powershell
node tools/import-orc-brawler-playtest.mjs --bald --check
node tools/import-orc-brawler-playtest.mjs --bald --stage-quarantine
```

Sem `--bald`, o importador continua operando sobre a V3 histórica. O nome do perfil em memória permanece OrcBrawler.

## Histórico da V3


A autorização cobre o teste nos dois times. O importador prepara um único perfil visual `OrcBrawler` em quarentena. A seleção dos times, o carregamento do retrato e a verificação no jogo cabem ao projeto Unity. A fábrica não inicia o Unity, não altera a seleção de unidades e não registra promoções.

## Como repetir

Execute na raiz da Character Factory com Node.js 20+, `pngjs` instalado e Aseprite 1.3 configurado na fábrica. A entrada padrão é `../../Pixel Here/outputs/brawler_playtest_v3`. Os comandos abaixo verificam as referências e testam a ferramenta com arquivos sintéticos em `tmp/`.

```powershell
node src/cli.mjs doctor
node --test --test-concurrency=1 test/orc-brawler-playtest.test.mjs
```

Para importar e gerar o build local, execute o comando abaixo. Uma falha interrompe a importação antes de instalar novos arquivos em `characters/` ou `dist/`. A opção `--check` executa as mesmas validações e deixa o resultado somente em `tmp/`.

```powershell
node tools/import-orc-brawler-playtest.mjs
```

Depois da importação, a própria cópia arquivada permite reproduzir o pacote sem depender da pasta do Pixel Here. Os horários dos relatórios podem mudar. Compare `packageTreeSha256`, `manifestSha256` e `hashesSha256`. A ferramenta preserva destinos existentes e recusa uma V3 diferente.

```powershell
node tools/import-orc-brawler-playtest.mjs --input characters/orc-brawler/playtest-v3 --check
```

**Somente para publicar a versão verificada na quarentena**, execute a etapa separada a seguir. O destino é fixo em `../TacticsRPG/Assets/Art/Quarantine/OrcBrawler/`. Um pacote idêntico já presente fica intacto. Um conteúdo divergente interrompe o estágio.

```powershell
node tools/import-orc-brawler-playtest.mjs --stage-quarantine
```

Esse modo confere o histórico e o build já instalados e chama o comando nativo `stage-quarantine`. A CLI verifica os arquivos, grava o mapa local de hashes e confere a árvore copiada. O SHA-256 do mapa local é `quarantineHashesSha256`. O campo `hashesSha256` identifica o documento completo de `dist/`, que usa caminhos a partir da raiz do build. Nenhum mestre, guia, relatório da fábrica ou `.meta` integra a lista de PNGs e manifesto.

## Entrada, cadência e validação

A pasta `package/` contém os cinco diretórios abaixo e `portrait.png` RGBA8 de 96 × 96. Os quadros RGBA8 de corpo têm 128 × 128, alfa binário e chão em Y = 126. Forme cada nome com o prefixo, uma das vistas `front_r`, `front_l`, `back_r`, `back_l` e o índice de dois dígitos a partir de zero, como `Idle/orc_idle_front_r_00.png`.

| Diretório | Prefixo | Quadros por vista | Durações em ms |
|---|---|---|---|
| Idle | orc_idle | 5 | 400, 450, 500, 450, 400 |
| Walk | orc_walk | 16 frente, 8 costas | 80 frente, 160 costas |
| AttackUnarmed | orc_unarmed | 5 | 80, 110, 50, 90, 120 |
| Hit | orc_hit | 5 | 45, 95, 115, 95, 100 |
| Defeat | orc_defeat | 5 | 70, 95, 115, 130, 290 |

Em `masters/`, forneça um `.aseprite` com o nome de cada diretório e `Portrait.aseprite` com um quadro. Nos cinco mestres de corpo, crie as tags após inserir todos os quadros, na ordem das vistas acima e sem sobreposição. A ponte Aseprite da fábrica opera em lote oculto e com perfil isolado. A função usada por `master-check` verifica canvas, camadas, cels, duração real, chão e igualdade RGBA com todos os PNGs. A leitura adicional das tags confere os intervalos. A ferramenta rejeita as camadas armadas `weaponBack` e `weaponFront`. Não inventa ícones, ataques armados, intervalos de visibilidade ou resultados de testes com armas.

A árvore não vazia `evidence/` é copiada integralmente com hashes. O importador preserva as declarações originais do Pixel Here sobre o modelo 3D, Nano Banana, referências e QA. Não interpreta automaticamente o conteúdo de arquivos arbitrários nem atribui aprovação às fontes. Parâmetros que o importador não recebe em campos estruturados ficam como `UNAVAILABLE`. Não há treino novo.

## Resultados e limites

- O [acervo](../characters/orc-brawler/README.md) contém a entrada original e o histórico com SHA-256. Alterações em evidências, mestres ou PNGs mudam o `sourceDigest` vinculado ao manifesto.
- O diretório `dist/orc-brawler/playtest-v3/Assets/Resources/Characters/OrcBrawler/` pertence ao build local. O manifesto v1 preserva o formato da V11, com o novo ID e 20 chaves direcionais. São 128 quadros, um retrato e o manifesto, totalizando 130 arquivos na árvore canônica. Os caminhos dos quadros começam em `Assets/Resources/Characters/OrcBrawler/`. O retrato fica na raiz do pacote e aparece em `portrait.file`.
- O build contém `hashes.json`, `unity-handoff-contract.json` v2, `master-check.json`, `guardrails-report.json` e `lineup/lineup-review.html`. A prancha compara o Idle inicial com a âncora. O relatório completo exige zero falhas nos corpos com quatro vistas e no retrato com o perfil `portrait`. O classificador automático da fábrica não reconhece o nome exato `portrait.png`, por isso o importador seleciona o perfil explicitamente. Alertas e revisões artísticas permanecem no relatório.
- O pacote é exclusivo de playtest, com `playtestOnly=true`, `promotionBlocked=true` e `unityAuthorized=false`. Aprovação do criador, 6/6 e Gate 3 continuam pendentes. A ferramenta não preenche uma ficha de produção nem concede exceção de âncora. Os [requisitos de produção e promoção](UNITY.md) continuam vigentes.

## Entrega verificada em 12/12/2026

A V3 está instalada em quarentena. A reconstrução pelo acervo reproduziu os três hashes abaixo. O verificador conferiu novamente os 130 arquivos canônicos no destino, além do inventário e do contrato de entrega. Os 292 arquivos do piloto mantêm o hash congelado da V11.

| Identificador | SHA-256 |
|---|---|
| packageTreeSha256 | 7268f86928f7fbb6745c6be371c53d5abe9667baea4167f7d7dce2cefe3b82f9 |
| manifestSha256 | 77db992359698c17806193358aa06536e96cb733c8b741ba7c49777759c3e232 |
| hashesSha256 | 4f49358a16cb9bbea296f7903199151b1eb30c0358ac27d5293862a46af24d78 |

A origem de cada clipe está no [registro de produção](../characters/orc-brawler/playtest-v3/evidence/provenance.json). O Blender portátil 4.2.9 gerou a referência de movimento em 384 × 384 com pitch de 37,5°. A ponte do Pixel Here chamou o executável local com --background, --factory-startup e --python. A reabertura do .blend confirmou os pontos inicial e final dos ossos nas 128 poses. Os tempos do Aseprite e do manifesto prevalecem sobre a taxa de visualização do Blender.

A A2 do Nano Banana recebeu referências do piloto, da aparência do Brawler e das poses. As oito pranchas novas estão em evidence/nano. As bases de repouso, o retrato e o soco front_r vieram de testes anteriores preservados em evidence/prior. O Pixel Here aplicou respiração guiada pelo esqueleto ao Idle, separou as células das pranchas, removeu fundo e cavidades, reduziu a grade, ajustou sombras, agrupou meios-tons e travou a paleta. Os retoques corrigiram a braçadeira de front_l, a faixa e a ombreira do impacto de back_l e o cabelo do retrato. Os mestres corporais separam body e ink. A geração de imagens ocorreu fora da CLI da fábrica.

**Registros de treinamento.** Produção sem ingestão, zero amostras, zero steps e nenhum ajuste de pesos. A geração externa e a masterização não constituem treinamento. Nenhuma chave, conta ou credencial faz parte do acervo.

### Comparação técnica

Os 129 PNGs usam apenas os 27 tons opacos do conjunto Idle da V11 e juntos cobrem a paleta inteira. O Pixel Here aprovou 128 corpos no perfil tactics-128 e o retrato na verificação básica. A fábrica também verificou o retrato com o perfil próprio. O maior índice de mixels foi 0,0686. Os 128 corpos preservam Y = 126 e alfa binário. A tabela mostra a média dos valores de luma dos pixels opacos por quadro em uma escala de 0 a 255, antes dos efeitos do jogo.

| Ação | Warrior | Brawler |
|---|---:|---:|
| Idle | 43,40 | 43,37 |
| Walk | 45,46 | 45,26 |
| AttackUnarmed | 41,47 | 41,82 |
| Hit | 44,82 | 44,32 |
| Defeat | 45,37 | 45,41 |

A fábrica aprovou 1.558 verificações com zero falhas e zero avisos. As 17 comparações no-mirror-flip exigem inspeção por semelhança entre silhuetas opostas. A semelhança sozinha não confirma espelhamento. A revisão inclui AttackUnarmed F01 nas duas duplas, seis comparações de Defeat, três de Hit e Walk F05–F10 de frente. Compare apoios, mão dominante, direção da tira e ombreira durante a rotação. A pele descoberta do Brawler e o metal do Warrior distribuem os mesmos tons de forma diferente.

O teste específico do importador passou em quatro casos, incluindo integridade do acervo e igualdade com a paleta do piloto. A compilação C# e a leitura do manifesto foram verificadas fora do Editor. A licença do Unity impediu o EditMode e o PlayMode no lote local. O [roteiro de combate](../../TacticsRPG/Docs/Art/Characters/ORC_BRAWLER_PLAYTEST.md) continua pendente de execução no Editor.
