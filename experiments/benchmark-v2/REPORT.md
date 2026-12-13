# Benchmark V2 · Estudo cirúrgico 01

13/12/2026 · [Avaliar sem rótulos](blind.html) antes de ler a chave abaixo. Resultados observacionais. Nenhuma decisão de produção foi concedida.

## Recomendação artística

Para personagens principais, recomendo a rota C com revisão humana da estrutura, acabamento e continuidade. É a que melhor preserva uma expressão legível e separa pele, couro e tecido no Brawler observado. Seu resultado combina acabamento externo e intervenções posteriores. Não é possível atribuir essa vantagem somente ao gerador. Para validar movimento e escala localmente, recomendo A com o renderizador Local V2, mantendo B1 para conferir se o contraste do rosto foi perdido. Não há evidência suficiente para liberar produção independente.

| Código | Origem | Classificação proposta |
|---|---|---|
| K4 | A · Blender e Local V2 determinístico | Adequado para prototipagem |
| M8 | C · Blender, Nano Banana e Pixel Here, Brawler V3 finalizado | Adequado para produção assistida |
| Q2 | A · Blender e B1 determinístico | Adequado para prototipagem |
| R6 | D · Warrior V11 | Referência estética já aprovada. Requer revisão artística para qualquer novo uso como método |
| T9 | B · B2 híbrido com LoRA pixelhere_local_v10 | Experimental |

O refinador supervisionado neural_refiner_exp_v1 permanece em preparação, sem resultado disponível para classificação. O B2 usa outro modelo. A âncora D não representa uma receita geradora. O Gate 3 permanece independente. O coque foi rejeitado na V3 e aparece exclusivamente como evidência histórica. Nenhum resultado deste ensaio substitui a versão careca ou autoriza preservá-lo em arte nova.

## Desenho e controles

Usamos os cinco quadros de Idle front_r com 400/450/500/450/400 ms, mais Defeat front_r F04 como teste estático de queda. A queda não foi interpolada nem tratada como clipe. Todos os quadros são 128², groundY 126 medido na borda inferior visível. Pisos de Proving Grounds com zoom inteiro. A atribuição dos códigos é fixa e a identidade é ocultada na interface até a revelação. O Warrior é visualmente reconhecível e o avaliador técnico conhece as fontes. Não houve votação humana nem estudo duplo-cego.

- [Descoberta MCP](discovery.json) do Pixel Here 0.1.0, contrato 2.0.0. A interface render_3d_chassis expõe b1, b2 e local_v2. A interface de B2 usa um conjunto fixo de poses. Reutilizamos os resultados históricos reais em vez de gerar novas variantes do kit antigo. O ensaio atual executou validação de perfil, 30 aplicações de paleta e dez auditorias temporais via MCP. Não medimos uma nova inferência.
- A e B compartilham o [job de Blender](sources/blender_job.json), rig v1 robust_orc, kit orc_brawler, yaw 28°, pitch 37,5°, perspectiva 512², oito amostras e lente de 78 mm no Idle e 56,16 mm em Defeat. O [manifesto](sources/render_manifest.json) conserva as projeções. Arquivamos os seis passes por pose. O .blend desta série consta como nulo. A origem comum foi conferida pelos registros do motor e pelo código de preparação. Não existe uma assinatura histórica dos passes para comprovar identidade binária retroativa.
- B1 vem do ensaio de renderização Local V2. Local V2 e B2 vêm do ensaio de preparação neural com os mesmos passes. B2 usou força 0,25, 20 passos, seed padrão 1337 com deslocamento pelo índice no Idle e zero na pose avulsa. O estado de um novo refinador supervisionado está em [protocolo histórico](sources/experiment_v1_protocol.json). O B2 executado nesse protocolo foi uma linha de base de inferência do v10.
- **Separação do treino.** O manifesto do v10 data de 10/12. Os passes locais disponíveis são de 13/12. Não encontramos OrcBrawler ou TacticsRPG pelo nome nas 31.057 linhas de metadados da exportação v10. Os metadados não oferecem hashes de todos os exemplos originais. A ausência de contaminação não foi demonstrada. Não inferir generalização a outro personagem.
- C é o pacote histórico da V3. O Idle reutilizou uma base externa com ajustes de respiração e punhos guiados pelo esqueleto. Defeat usou uma prancha de ações. Os guias da V3 foram produzidos em 384². A câmera, os recortes e as intervenções não são intercambiáveis com os passes locais. D tem outro Job e outro corpo. Usamos C e D como referências de leitura final. Não calculamos fidelidade contra o esqueleto errado.
- A paleta comum usa os 27 tons do Idle V11 por exact_palette sem calibração. A operação atingiu todos os pixels visíveis com cores do conjunto e preservou o alfa em todos os casos. Os originais estão intactos em native. O Idle de C e D permaneceu igual. Em D Defeat mudou um pixel na cópia. O comparador de 27 cores é deliberadamente estrito e não altera o padrão de produção. O perfil candidato do Brawler continua separado desta comparação.

## Medições e interpretação

Médias por quadro do Idle front_r. Luma em 0–255. A coluna de cores conta a união do clipe. A troca mede RGBA diferente entre F04 e F00 sobre a união visível, incluindo movimento. A densidade de detalhe mede transições RGB entre vizinhos internos. Maior densidade também pode representar ruído.

| Amostra | Altura média | Cores originais → comuns | Luma original → comum | Detalhe comum | Troca original → comum | QA comum |
|---|---:|---:|---:|---:|---:|---|
| K4 | 118,4 | 44 → 24 | 42,1 → 41,7 | 30,5% | 14,1% → 14,0% | WARNING |
| M8 | 118,8 | 23 → 23 | 44,4 → 44,4 | 44,9% | 0% → 0% | PASS |
| Q2 | 118,4 | 45 → 24 | 54,3 → 53,7 | 36,7% | 15,8% → 15,6% | WARNING |
| R6 | 121,2 | 24 → 24 | 44,2 → 44,2 | 61,2% | 1,0% → 1,0% | PASS |
| T9 | 118,4 | 44 → 24 | 54,1 → 53,6 | 38,1% | 31,1% → 23,5% | WARNING |

**Anatomia e movimento.** A IoU diagnóstica entre alfa do guia e resultado, após ajuste uniforme por altura, centro horizontal e base, ficou entre 0,929 e 0,942 no Idle e em 0,896 na queda para as três variantes locais. O ajuste remove parte da diferença de escala. Não confundir com a IoU do motor sem o mesmo ajuste. O alfa do B2 coincide integralmente com o B1. O sinal de cabeça +16,8% em F00 é uma estimativa 2D comum às três variantes. O segmento craniano projetado permanece entre 18,56 e 18,58 px nos cinco quadros. É mais provável que o alerta resulte da segmentação do topo do corpo do que de escala óssea. Revisar visualmente antes de corrigir.

**Queda.** As três saídas locais ocupam 63 px de altura, com tronco oblíquo e braço estendido. C ocupa 38 px e D ocupa 42 px, com leitura mais horizontal do corpo no chão. Essa diferença já está presente na estrutura. A prioridade é revisar o contato com o chão e a câmera antes de gastar tempo com acabamento. Uma pose final isolada não prova a qualidade da transição.

**Materiais, luz e leitura.** K4 aproxima a luminosidade média do universo, mas o flanco, o rosto e o peito perdem separação em sombra. Q2 mostra volumes musculares com brilho forte e pouco desenho facial. T9 acrescenta variação interna sem modificar o contorno e não resolve a expressão ou a junção da faixa com o rosto. A variação de cor na volta do ciclo é a maior do grupo. M8 separa melhor sobrancelha, face, faixa sobre o peito e punhos em 1×. R6 concentra detalhes no aço e no cinto. Não exigir sua densidade de uma classe leve. A correspondência de materiais calculada pelo motor nos quadros avulsos Idle F00 e Defeat F04 foi 98,4% e 94,3% em B1, 97,2% e 93,4% em Local V2, 98,1% e 93,4% em B2. A métrica não avalia expressividade.

**Continuidade.** Os originais locais deram FAIL contra a GPL do Idle devido a cores externas em todos os quadros. Em média 45,6% dos pixels de B1, 49,3% do Local V2 e 40,2% do B2 não coincidiam exatamente com a GPL. Após a aplicação comum restou o alerta de cabeça. O máximo de cintilação A–B–A do motor na paleta comum foi 0,39% em B1, 0,27% em V2 e 0,44% em B2. A diferença F04–F00 inclui a mudança de pose e não deve ser interpretada inteira como cintilação. Em C o primeiro e o último quadro são idênticos. Em D a volta muda pouco, embora existam maiores saltos internos.

## Custo, retoque e repetibilidade

Tempos históricos de acabamento em milissegundos por pose avulsa do [mesmo protocolo](sources/experiment_v1_protocol.json). As duas amostras incluem possíveis efeitos de aquecimento. O motor registrou 1,54 s por quadro de Blender em uma execução anterior de 22 poses. Esse valor não é um tempo medido especificamente nos seis quadros. Não há medição de custo elétrico, preço de mão de obra ou tempo total de produção.

| Rota | Idle F00 | Defeat F04 | Dependência | Retoque e repetibilidade |
|---|---:|---:|---|---|
| A · B1 | 1.438 ms | 623 ms | CPU local | Nenhum retoque no ensaio. Duas execuções históricas coincidem no Idle. Um pixel difere na queda. |
| A · Local V2 | 1.275 ms | 623 ms | CPU local | Nenhum retoque no ensaio. As duas poses coincidem byte a byte nos PNGs de duas execuções. |
| B · B2 v10 | 5.330 ms | 3.177 ms | GPU local, pico registrado de 3.385 MB no ensaio histórico | Nenhum retoque no ensaio. Não há repetição independente com a mesma seed verificada aqui. |
| C · Nano Banana e Pixel Here | Indisponível | Indisponível | Provedor externo e acabamento local | A receita ajustou os cinco Idles a partir de uma base. Não há horas ou frequência de correções manuais isoladas por quadro. Modelo e seed indisponíveis. |
| D · Warrior V11 | Indisponível | Indisponível | Acervo congelado | A cópia é verificável por hash. O custo de reconstrução e a taxa de retoque não foram medidos. |

O B2 custou cerca de 4,2 vezes o tempo de Local V2 no Idle e 5,1 vezes na queda. Não demonstrou ganho visual proporcional. A taxa de retoque necessária para alcançar aceite é desconhecida em todas as rotas. Não houve uso de serviços pagos ou novas chamadas externas. Despesa incremental com APIs neste estudo foi zero. O custo histórico completo de C é desconhecido.

## Evidências e reprodução

- [Fontes e hashes originais](sources.json), [parâmetros e respostas MCP](protocol.json), [medições por quadro](metrics.json), [inventário SHA-256](SHA256SUMS).
- [Idle com 27 tons](idle-common.apng) e [Idle original](idle-native.apng), relógio único e verificação dos cinco tempos após reabertura.
- [Proveniência de C](sources/provenance.json), [perfil recuperado](sources/profile.json), [relatório de renderização](sources/benchmark_v2_report.json), [manifesto do v10](sources/training_manifest.json).
- As fontes históricas completas de C e D permanecem nos pacotes da fábrica. As entradas exatas usadas no painel foram copiadas com hashes. Os nomes no relatório MCP refletem a máquina do teste. O painel funciona offline.

Para conferir a entrega, execute `node --test test/benchmark-v2.test.mjs`. Para recompor a apresentação com os resultados existentes, rode `node experiments/benchmark-v2/board.mjs` e, com Pillow 13, `python experiments/benchmark-v2/animation.py`. O script measure.mjs recalcula medidas e inventário. Confira primeiro a integridade. snapshot.mjs documenta a coleta inicial, recusa sobrescrita e não chama treinamento.

**Decisão pendente do criador.** O benchmark registra recomendações. Não promove métodos, receitas, personagens ou âncoras. Antes de qualquer decisão de independência, repetir em personagem sem exposição prévia comprovada, sem o coque, com as mesmas guias para C e com registro de tempo até o aceite.
