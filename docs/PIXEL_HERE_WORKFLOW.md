# Produção de personagens com Pixel Here

A conversa de produção começa e continua na Character Factory. A cada retomada, recupere os fatos do disco antes de pedir ao criador que repita decisões. A conexão MCP oferece operações e não transporta o histórico de outras conversas. Aplique a [regra de conflito](../AGENTS.md) antes de avançar.

## Roteiro por personagem e versão

Comece pela [memória de produção](PRODUCTION_MEMORY.md). Execute `context --race <raça> --job <Job>` para um novo personagem ou `production-resume --character <id>` na retomada. Leia as evidências e compare as capacidades históricas com o diagnóstico da sessão atual. Antes de gerar, confira conflitos. Ao encerrar, referencie o registro de sessão com `memory-add` e inclua limitações, operações efetivamente usadas e próxima etapa.

Para orcs, confira o [padrão visual recomendado](ORC_VISUAL_STANDARD.md) e as variações já confirmadas antes de preparar o prompt ou acionar o motor. Registre a decisão no histórico e leve a escolha confirmada aos guias, ao acabamento e à revisão.

Execute somente as etapas pertinentes ao pedido e ao último gate comprovado. Ao receber um pedido de produção completa, avance até a próxima decisão humana pendente. Nunca trate um pedido de explicação como autorização para gerar imagens.

1. Consulte [identidade visual](VISUAL_IDENTITY.md), [fluxo e status](WORKFLOW.md), [gates](ARTISTIC_QUALITY_GATES.md), catálogos de [raças](../catalogs/races.json) e [Jobs](../catalogs/jobs.json), [âncoras](../config/frozen-anchors.json) e [lineup](../config/golden-lineup.json). Confira a versão instalada, as referências somente leitura e a condição de cada aprovação.
2. Recupere o histórico do personagem, [receitas aprovadas](RECIPES.md) de raça e Job, materiais, decisões, rejeições e pendências. Em caso de divergência, indique a fonte vigente. Para orcs, a referência estética é o Warrior V11. O [Brawler V3](../characters/orc-brawler/README.md) é candidato para estudar movimento e produção. Consulte a [proveniência](../characters/orc-brawler/playtest-v3/evidence/provenance.json). Não o promova a âncora. O coque da V3 foi rejeitado. Para a aparência do Brawler, use a revisão careca playtest-v4. Consulte a regra de personalização em AGENTS.md antes de redigir prompts.
3. Verifique a fábrica com node src/cli.mjs doctor e o MCP global pixel-here com doctor. Descubra as ferramentas e assinaturas na sessão. Use caminhos absolutos, saídas novas por versão e diretórios da fábrica quando suportados. Confirme a existência dos arquivos retornados. Não exija uma conversa no Pixel Here.
4. Solicite a estrutura ao Blender por render_3d_chassis quando o perfil for compatível. Confira anatomia, câmera, iluminação, mão dominante e proporção. O parâmetro character pode aceitar apenas perfis específicos. Verifique o suporte antes de prometer uma classe nova. Se necessário, proponha reutilizar o chassi robusto somente como guia anatômico, identificando as limitações. Não apresente um Brawler renomeado como nova classe.
5. Prepare as pranchas com prepare_reference_guide, âncora de estilo, referência de movimento e molde 3D da pose. Inspecione a pose antes do acabamento. Corrija primeiro no 3D os problemas de articulação, encurtamento ou apoio. Use quatro vistas reais quando chegar à etapa direcional. Respeite o limite do gate atual.
6. Na rota externa, o agente da fábrica aciona o Nano Banana disponível e autorizado com essas referências. Registre prompt, insumos, provedor, instância e originais. Nunca use A4 ou geração paga. Se faltar acesso ou cota, preserve os guias e informe o bloqueio. Não mude silenciosamente de provedor. Uma rota local solicitada dispensa o gerador externo e mantém os demais controles.
7. Devolva os brutos ao Pixel Here por masterize_external_art nos formatos suportados. Verifique grade, recorte, cavidades, silhueta, luz e paleta. Para pranchas especiais, confirme o fatiamento suportado. Monte e reabra os mestres com aseprite_pack e aseprite_unpack em lote oculto. Confira camadas, tags, tempos e igualdade RGBA.
8. Use audit_sprite, master-check, guardrails-check em modo strict e lineup conforme o estágio. Confira também continuidade de acessórios, comprimento dos membros, pés, volumes e iluminação entre quadros. Registre o que foi conferido manualmente. Não declare auditoria temporal automática sem ferramenta real. A paleta [V11 de 27 tons](../characters/orc-brawler/playtest-v3/evidence/OrcWarrior_v11.gpl) é obrigatória no Brawler V3 e referência inicial para novos orcs. Documente a paleta escolhida por personagem.
9. Apresente o gate cirúrgico de dois quadros, Idle e giro ou queda 3D, ao lado do Warrior, em 1× sobre Proving Grounds e zoom inteiro sem interpolação. Mostre defeitos e resultados. Pare antes do lote e aguarde aprovação explícita. Repita a conferência nos gates seguintes. Siga a [fronteira do Unity](UNITY.md) para qualquer integração autorizada.
10. Arquive na fábrica ao concluir cada etapa, inclusive ao parar por bloqueio ou rejeição. Preserve em characters/<id>/<versão>/ as fontes, pranchas, poses, .blend quando disponível, mestres, PNGs, paleta, parâmetros, relatórios e hashes SHA-256. Registre campos ausentes como UNAVAILABLE. Não sobrescreva entregas congeladas. Valide a recuperação e indique o próximo passo.

## Conceito com acabamento externo

Antes de enviar, identifique as imagens por número e função. Para um novo Job da mesma raça, experimente esta ordem quando houver referências adequadas.

1. **Estilo aprovado.** Reproduzir escala aparente dos pixels, contorno, agrupamento de luz e sombra, densidade de detalhes e acabamento. Excluir o equipamento da classe de origem.
2. **Anatomia compatível.** Usar massa muscular, articulações e proporção. Excluir traje, pose pessoal e adornos. Se a referência faltar, omita a entrada e renumere as demais.
3. **Guia 3D da pose.** Preservar câmera, apoios, orientação, articulações e assimetrias. Redesenhar mãos, pés, rosto e materiais em pixels. Especificar o que substituir, por exemplo, dedos e nós dos punhos no lugar de blocos arredondados, solas angulares no lugar de volumes ovais.

Arquive o texto efetivamente enviado, qualquer tradução ou adaptação, ordem e hashes dos insumos e bruto original. Compare o resultado com a âncora e a referência anatômica em caixas iguais antes de recomendar aprovação. Confira também o guia em separado. Corrija pose ou escorço no 3D e acabamento no passe artístico. Um JPEG reduzido serve para triagem, sem comprovar grade, paleta ou contorno nativos. Após aceite do conceito, siga o gate de dois quadros.

### Orc Archer V1 · evidências de 13/12/2026

O [envio efetivo C01](../characters/orc-archer/v1/C01/nano.txt) foi adaptado para inglês e ordenado como Warrior V11, molde e Brawler V4. Já pedia luz chapada e contorno escuro. Também atribuía ao molde a silhueta do traje. O [C02](../characters/orc-archer/v1/C02/nano.txt) usou o [texto integral](../characters/orc-archer/v1/C02/prompt.txt) e a ordem acima. Ambos vieram da AN. Versão interna e seed indisponíveis.

| Parâmetro do Blender | [C01](../characters/orc-archer/v1/C01/molde.py) | [C02](../characters/orc-archer/v1/C02/molde.py) |
|---|---:|---:|
| Elevação | 37,5° | 35° |
| Meia largura dos ombros | 0,307 | 0,330 |
| Meia largura do tórax | 0,255 | 0,276 |
| Escala muscular dos braços | 0,96 | 1,14 |
| Proporção alvo em cabeças | 5,25 | 5,25 |

Também mudaram as rotações dos antebraços e das coxas. Retiramos o volume do capuz da cabeça e pedimos tecido dobrado na nuca. Compare o [C01 rejeitado](../characters/orc-archer/v1/C01/nano_raw.jpg) com o [C02](../characters/orc-archer/v1/C02/nano_raw.jpg). A mandíbula, os punhos, as botas e as costuras ganharam definição. O capuz se confunde com a gola, a pose lembra a do Brawler e a câmera aparenta menor elevação. Ainda é preciso verificar a leitura do Job sem arco.

O criador avaliou positivamente o resultado. O conceito permanece em revisão. Como várias condições mudaram juntas, a comparação não isola a causa nem estabelece parâmetros universais. Em nova investigação autorizada, varie um fator por vez e registre a incerteza do gerador.

## Memória e exceções

### Preservação automática dos pares

Siga o [contrato TrainingPair V1](TRAINING_PAIRS.md). Arquive o manifesto de render, o .blend, o identificador exato do shot e os passes cel, profundidade, normais, mat_id, máscara e esqueleto disponíveis. Registre a matriz real de recorte e alinhamento quando conhecida. Declare o quadro final previsto no manifesto lateral da ficha. Execute `pairs-capture --id <id>` ao receber arquivos diretamente por MCP e novamente após a masterização. A CLI captura os vínculos declarados em prepare, import de sprite, editor-apply e export ativo. Execute `pairs-report` e confira o painel. Registre separadamente as divergências de geração, as correções manuais e os casos de oclusão. Preserve a versão anterior e mantenha sem vínculo os quadros ambíguos.

Mantenha um registro de sessão na pasta de trabalho do candidato, fora de inventários congelados. Atualize-o antes de encerrar a conversa. Inclua data, ID, versão, etapa, referências e hashes, decisões do criador, tentativas rejeitadas e motivos, exceções confirmadas, arquivos gerados, testes, pendências e próxima ação. Vincule aprovações ao escopo e hash correspondentes. Salve receitas permanentes somente conforme [RECIPES.md](RECIPES.md).

Exemplo se o pedido for gerar o lote antes de revisar as poses

> O AGENTS.md exige revisar o Idle e uma ação 3D antes do lote. Se a postura estiver errada, teremos de refazer todas as vistas. Posso produzir só os dois quadros agora. Você confirma a exceção para gerar o lote desta versão antes da revisão?

Aguarde confirmação antes da parte conflitante. Se a exceção for confirmada e viável, registre o desvio e o risco mantendo o gate real pendente. Uma confirmação não transforma um teste falho em aprovação.

## Escopo das ferramentas

### Sequência MCP V2 para novas produções

Consulte a [homologação e as evidências](PIXEL_HERE_QUALIFICATION.md). A disponibilidade varia por sessão. Registre os resultados de `get_capabilities` e `doctor`, versão, contratos, lacunas e caminhos dos jobs. Execute as verificações independentes quando uma etapa falhar.

1. Recupere o perfil com `style-profile`. Valide CharacterSpec, AnimationSpec e StyleProfile plano com `validate_character_spec`. Para aplicar rampas, valide o contrato hierárquico com `validate_style_profile` e declare `material_type` e `colors_hex` por material. Confira o mapeamento efetivo após `apply_style_profile` com mat_id. Preserve o alfa. Confira pele e tecido separadamente.
2. Consulte `list_motion_clips` e `inspect_motion_clip`. Para clipes da biblioteca use `retarget_motion` e confira o AnimationSpec retornado. Para presets ou shots explícitos use `render_animation_guides`. Confira rig, vistas, reabertura do .blend, poses, hashes RGBA e ritmo. Repita apenas quadros intencionalmente mantidos. Preserve o gate de dois quadros.
3. Em sequências aprovadas para a etapa, execute `masterize_animation` com tempos e perfil plano. Confira reabertura do Aseprite, tags, camadas, RGBA e relatório de imagem. Compare com a paleta de entrada além da GPL produzida. O ensaio com exact_lock não muda o padrão de produção.
4. Antes de exportar, execute `audit_animation_consistency` por ação e vista, na ordem do manifesto, com durações, loop, paleta e lista de características persistentes. Inclua esqueleto, máscaras e mat_id somente quando correspondentes à mesma geometria. Confira transições, apoio, escorço e oclusões. Use `generate_temporal_report` para arquivar a evidência. Investigue FAIL e incertezas em 1× e zoom inteiro. Registre falsos positivos com quadro e região. Repita após correções.
5. Use `export_production_bundle` com subpastas por ação, diretório exclusivo de mestres, fontes, paletas, auditorias e manifesto da fábrica. Compare sequência, tempos, hashes e status antes de qualquer integração. Se o motor omitir durações, mantenha o manifesto da fábrica e bloqueie consumo autônomo do bundle. Nenhum desses passos substitui os gates do criador.

Consulte a [interface dos perfis V2](STYLE_PROFILES_V2.md) antes de fornecer parâmetros ao motor. Confira as ferramentas disponíveis na sessão. A presença do schema local não garante que o MCP em execução aceite o mesmo contrato.

- generate_sprite e generate_turnaround servem para explorações compatíveis. Não use espelhamento para substituir vistas 3D obrigatórias.
- Os scripts específicos do Brawler não são uma API genérica. Se faltar uma operação, indique a lacuna e avance nas etapas independentes. Não edite o motor durante um pedido de produção sem autorização.
- O Pixel Here desenvolve o manequim, a deformação, a auditoria temporal, o suporte a perfis e o acabamento local. A fábrica mantém a paleta do universo, as regras de raça e Job, os exemplos aprovados e os critérios de aceite. O TacticsRPG valida o resultado em jogo.
- Preserve pares de guia 3D e arte final com o mesmo ID de pose, vista, quadro, escala e estado de aprovação. Sinalize divergências geométricas. Arquivar não autoriza ingestão nem treino. Treinamento é uma tarefa separada no Pixel Here, com autorização e consulta ao histórico de fontes.

## Continuidade de materiais e figurino

1. Abra o Idle aprovado da vista e faça o inventário de cada peça visível. Registre localização anatômica, lado, material, cor, costura, contorno e oclusões previstas. Compare com o texto efetivamente enviado ao gerador, incluindo a tradução. Corrija contradições antes do envio. Use o Idle do próprio personagem como referência de identidade em cada pose. A V11 orienta o estilo e o guia 3D orienta o movimento.
2. Confira cada bruto, o passe do motor e o mestre reaberto. Compare a rampa e a área de luz, meio-tom e sombra por material com a mesma vista em repouso. Procure saltos de valor mesmo que todos os tons estejam na GPL. Observe pele, tecido, couro, botas e ferragens separadamente. Não force a mesma distribuição global em escorços, giros ou quedas. Use máscaras correspondentes à pose quando disponíveis.
3. Passe `persistent_features` a `audit_animation_consistency`, com regiões e assinaturas de cor das peças, além dos tempos e da paleta. Confira o total de características realmente auditadas e as incertezas. Se não houver rastreamento confiável, documente a lacuna e faça a revisão manual. Revise o composto e o corpo reexportado com `--layers-off`. Confirme qualquer oclusão pelos pixels das camadas e pela pose nos quadros adjacentes. Um detector de cor pode confundir dois metais, ignorar uma peça escurecida ou interpretar o equipamento como parte da cabeça.
4. Execute `guardrails-check --dir <pasta-do-clipe> --mode strict` em ambas as sequências com seus nomes direcionais. Veja a transição Idle → ação → Idle sobre Proving Grounds em 1×, zoom inteiro e quadro a quadro. Registre evidência por peça. Mudança injustificada de material, posição ou peça exige revisão antes de expandir. Preserve o rejeitado, corrija o mestre e repita as comparações. Não autorize por contagem de cores.

### Regressão do Archer de 13/12/2026

O [prompt de mira](../characters/orc-archer/v1/representative-v1/prompt_k3_v2.txt) pedia fivela e omitia a medalha do Idle. A [auditoria anterior](../characters/orc-archer/v1/representative-v1/temporal_attack_bow_body_only/temporal_report.json) recebeu zero características persistentes. Mesmo com sobreposição mínima de paleta de 99,9%, a medalha sumiu e surgiu metal na cintura em F02–F04. Em F03–F04 a cabeça clareou e as roupas mudaram de valor.

O [perfil do Archer](../characters/orc-archer/continuity.json) calibra apenas `orc_archer_bow_front_r` e `orc_archer_bow_body_front_r` a 256². As caixas usam limites finais exclusivos e deslocamento de 64 px sobre o Idle 128². O teste mede contagem e luma média em RGB de 8 bits (0,2126 R + 0,7152 G + 0,0722 B) dentro das famílias. A corda cruza peito e cintura, daí os limites diferentes para o composto. O teste gera `REQUIRES_ARTISTIC_REVIEW` quando a área ou a luma sai da faixa. Recalibre as caixas para novas projeções. Fora deste plano, não há detecção automática equivalente. Teste com `node --test test/continuity.test.mjs` e abra a [comparação](../characters/orc-archer/v1/representative-v2/review.html).

## Fundo preso em vãos internos

Após a masterização, confira os vãos entre braço e tronco, pernas e acessórios. A remoção do fundo externo pode parar no contorno fechado. Uma região cinza pode então virar uma cor opaca da paleta, mesmo com alfa binário e sem halos. Uma cavidade preservada no relatório do motor pede inspeção.

1. Rode `node src/cli.mjs guardrails-check --input arquivo.png --kind character --mode strict`. O teste `enclosed-matte` procura ilhas opacas neutras conectadas por lados, cercadas por pixels opacos. Sinaliza grupos de pelo menos 24 px com mínimo RGB de 100, diferença entre canais de até 12 por pixel, amplitude do canal verde até 32 e pelo menos 75% dos contatos de borda com todos os canais até 64. O limite reduz alertas em reflexos metálicos da V11.
2. Para `REQUIRES_ARTISTIC_REVIEW`, examine as coordenadas no guia, no bruto e nos quadros vizinhos. Alterne dois fundos contrastantes e os pisos de Proving Grounds em 1× e zoom inteiro. O piso precisa aparecer no vão. Confira também áreas pequenas, abertas ou coloridas que a heurística pode perder. Preserve metais, olhos, presas e costuras. Nunca remova uma cor globalmente.
3. Se houver resíduo confirmado, preserve o passe anterior, limpe somente a máscara validada no mestre Aseprite, reabra e exporte. Verifique alfa zero em cada pixel marcado e RGBA idêntico fora da máscara. Compare as demais poses, camadas e durações. Repita a auditoria e substitua as prévias de revisão pelo resultado conferido antes de recomendar aceite.

### Casos de regressão de 13/12/2026

- Archer V1 Idle front_r F00. O primeiro passe preservou 77 pixels em x38–44, y58–77 nas cores #87898C e #6F7175. O [script Aseprite](../characters/orc-archer/v1/surgical-v1/master.lua) já corrigiu o [PNG final](../characters/orc-archer/v1/surgical-v1/Idle.png). A reabertura gerou o mesmo PNG. A pasta Idle/ contém o intermediário do motor.
- Brawler Walk back_r F05. Mesma ocorrência nas versões históricas V3 e V4. [Correção isolada V4](../characters/orc-brawler/matte-review-v4/clean.lua) em 40 pixels de x45–49, y57–72. Somente o índice global 37 mudou nos 48 quadros. Tags, camadas e tempos preservados. A cópia aguarda revisão, sem substituição no jogo.
- [Comparação](../reports/matte-review/index.html) e [máscaras exatas](../reports/matte-review/results.json). Execute `node reports/matte-review/verify.mjs` a partir da raiz para repetir a comparação dos PNGs e a varredura dos pacotes históricos.

## Projeção da queda e anatomia da cabeça

**Decisão do criador em 13/12/2026.** A posição relativa dos segmentos do corpo em cada vista faz parte da identidade do jogo. Compare a mesma ação, direção e fase com o quadro correspondente da âncora. Registre a orientação antes de avaliar detalhes de acabamento.

1. Na preparação 3D, compare o eixo botas → quadril → ombros → cabeça, o escorço das pernas, a posição dos cotovelos e os apoios das mãos. Inspecione a projeção real no plano da câmera. Na tentativa rejeitada do Archer, yaw de 28° e giro de 62° alinhavam o corpo de lado. A revisão usou giro de 42° e refez a pose dos membros. Esses ângulos pertencem ao rig usado.
2. Em Defeat front_r F04, os pés recuam para cima à esquerda. A cabeça cai em direção ao observador, entre as mãos, com o rosto voltado para baixo. A mão próxima fica abaixo do ombro, a distante desce até o piso à direita. As pernas se sobrepõem pela perspectiva. Para as demais direções, use a respectiva projeção real da V11. Evite forçar todas as quedas ao mesmo ângulo de tela ou espelhar poses.
3. Envie a pose da referência, a identidade do personagem e o guia 3D com funções explícitas. Uma instrução de silhueta horizontal prejudicou a revisão anterior. Compare o resultado masterizado com as referências a 1× nos pisos reais e em zoom inteiro. Verifique a transição para o chão e a permanência da pose terminal quando houver clipe.
4. Rode `node src/cli.mjs guardrails-check --input caminho/orc_defeat_front_r_04.png --kind character --mode strict`. Para arquivos 128×128 terminados em `defeat_<direção>_04.png`, o teste `defeat-projection` compara os limites superior e inferior do alfa em 16 faixas de 8 px com [as quatro vistas da V11](../config/defeat-projection-v1.json). Três ou mais faixas vazias ou com diferença superior a 8 px geram `REQUIRES_ARTISTIC_REVIEW`. Use nomes direcionais inclusive para provas isoladas. Os limites são heurísticos. O teste não identifica articulações, e perfis corporais distintos exigem leitura humana. A altura e groundY sozinhos não comprovam a direção.
5. Ao retirar cabelo ou acessórios, reconstrua o crânio em continuidade com têmporas, orelhas, sobrancelha e mandíbula. Preserve os planos de luz e o contorno da nuca, inclusive na queda. Uma elipse verde sobre o topo da cabeça apagou a leitura anatômica do Brawler V4. Confira a faixa do figurino ao redor do crânio e os olhos nas vistas em que o rosto aparece. Revise também poses de transição e compare o detector temporal com o mestre reaberto.

[Comparação de 13/12/2026](../reports/orc-pose-review/index.html) e [medidas por faixa](../reports/orc-pose-review/projection.json). A queda lateral do Archer divergiu em 5 faixas. A revisão diagonal ficou dentro da tolerância nas 16. A aceitação artística continua com o criador.
