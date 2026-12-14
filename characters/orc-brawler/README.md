# OrcBrawler · histórico de playtest

## Revisão em 13/12/2026 · playtest-v4

O criador rejeitou o coque da V3. O Brawler é careca nas quatro vistas, nos cinco estados e no retrato. A faixa de tecido foi preservada. Personalizações exigem solicitação explícita. A V3 continua arquivada para rastrear as poses e os insumos originais.

O retoque dos seis mestres no Aseprite preservou 128 quadros de corpo, retrato, 20 clipes, tags e tempos. Foram reconstruídas as áreas antes cobertas pelo coque, inclusive na queda, e ajustadas sombras com a paleta V11. Houve correção de fragmentos isolados e saturação. Sem nova geração, treino ou promoção.

O playtest de ambos os times usa `Assets/Art/Quarantine/OrcBrawlerV4/`. A árvore de 130 arquivos tem SHA-256 `c7593a40caf890a457cd36b42495b3e3e33c82e17d8b5de8029706fb979663f3`. A auditoria registrou 1.554 verificações aprovadas, zero falhas, três alertas de iluminação em Hit e Defeat e 18 comparações direcionais para revisão. A licença do Unity bloqueou o EditMode antes da execução com código 198. PlayMode, revisão artística, 6/6 e Gate 3 pendentes.

[Histórico V4](playtest-v4/history.json) · [Retoque Aseprite](playtest-v4/evidence/retouch.lua) · [Auditoria](../../dist/orc-brawler/playtest-v4/guardrails-report.json)

[Recortes para inspeção dos 128 quadros](review-v4/coroas.png) · [Detalhes de poses e queda](review-v4/detalhes.png) · [Retrato](review-v4/retrato.png)

## 2026-12-12 · entrega de `orc-brawler.playtest-v3`

O criador autorizou testar o mesmo candidato desarmado nos dois times. A mudança dos times pertence ao projeto do jogo. A fábrica preserva a fonte e prepara o pacote para a quarentena. O candidato segue com revisão artística, avaliação 6/6 e Gate 3 pendentes. A única referência de estilo aprovada continua sendo `OrcWarrior` V11.

A origem declarada reúne Pixel Here, modelo 3D, Nano Banana e masterização Aseprite. A importação não executa geração nem treino. A versão foi importada, reconstruída e instalada na quarentena da arena de comparação. A prova de cada arquivo importado é o inventário gerado em `playtest-v3/history.json`.

| Acervo V3 | Conteúdo |
|---|---|
| `playtest-v3/masters/` | Cinco mestres direcionais e um retrato editável |
| `playtest-v3/package/` | PNGs originais, inclusive `portrait.png` |
| `playtest-v3/evidence/` | Árvore de evidências recebida, incluindo guias, referências, fontes, preservação, proveniência e QA quando fornecidos |
| `playtest-v3/history.json` | Data, origem, inventário SHA-256, contratos locais, importador, hashes do pacote e estado dos gates |
| `../../dist/orc-brawler/playtest-v3/` | Build local e relatórios técnicos para inspeção |

[Procedimento de importação, verificação e quarentena](../../docs/ORC_BRAWLER_PLAYTEST.md) · [Importador](../../tools/import-orc-brawler-playtest.mjs) · [Teste isolado](../../test/orc-brawler-playtest.test.mjs)

Não usar este histórico como ficha de produção, receita, âncora ou aceite artístico. Uma revisão diferente exige outro identificador de build para preservar a V3.

## Conferência da entrega

- [Prévia interativa local](playtest-v3/evidence/qa/review.html) e [prancha de comparação](playtest-v3/evidence/qa/comparison.png) com o Warrior nos pisos de Proving Grounds.
- [Biblioteca de poses Blender](playtest-v3/evidence/blender/OrcBrawler.blend) com 20 marcadores e [índice dos 128 quadros](playtest-v3/evidence/blender/timeline.json). O tempo de jogo vem do manifesto. O arquivo 3D serve para editar poses.
- [Proveniência e registro de treino](playtest-v3/evidence/provenance.json), [27 tons do piloto](playtest-v3/evidence/OrcWarrior_v11.gpl), [auditoria dos pixels](playtest-v3/evidence/qa/pixel-here.json) e [394 arquivos inventariados](playtest-v3/history.json). O inventário abrange fontes, mestres, evidências e saídas. Os metadados originais podem apontar para a máquina de criação.
- [Teste da arena](../../../TacticsRPG/Docs/Art/Characters/ORC_BRAWLER_PLAYTEST.md). A licença do Unity bloqueou a execução batch antes de entrar no Editor. A revisão visual permanece pendente.
