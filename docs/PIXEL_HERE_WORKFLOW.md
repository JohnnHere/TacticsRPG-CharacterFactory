# Produção de personagens com Pixel Here

A conversa de produção começa e continua na Character Factory. A cada retomada, recupere os fatos do disco antes de pedir ao criador que repita decisões. A conexão MCP oferece operações e não transporta o histórico de outras conversas. Aplique a [regra de conflito](../AGENTS.md) antes de avançar.

## Roteiro por personagem e versão

Execute somente as etapas pertinentes ao pedido e ao último gate comprovado. Ao receber um pedido de produção completa, avance até a próxima decisão humana pendente. Nunca trate um pedido de explicação como autorização para gerar imagens.

1. Consulte [identidade visual](VISUAL_IDENTITY.md), [fluxo e status](WORKFLOW.md), [gates](ARTISTIC_QUALITY_GATES.md), catálogos de [raças](../catalogs/races.json) e [Jobs](../catalogs/jobs.json), [âncoras](../config/frozen-anchors.json) e [lineup](../config/golden-lineup.json). Confira a versão instalada, as referências somente leitura e a condição de cada aprovação.
2. Recupere o histórico do personagem, [receitas aprovadas](RECIPES.md) de raça e Job, materiais, decisões, rejeições e pendências. Em caso de divergência, indique a fonte vigente. Para orcs, a referência estética é o Warrior V11. O [Brawler V3](../characters/orc-brawler/README.md) é candidato para estudar movimento e produção. Consulte a [proveniência](../characters/orc-brawler/playtest-v3/evidence/provenance.json). Não o promova a âncora.
3. Verifique a fábrica com node src/cli.mjs doctor e o MCP global pixel-here com doctor. Descubra as ferramentas e assinaturas na sessão. Use caminhos absolutos, saídas novas por versão e diretórios da fábrica quando suportados. Confirme a existência dos arquivos retornados. Não exija uma conversa no Pixel Here.
4. Solicite a estrutura ao Blender por render_3d_chassis quando o perfil for compatível. Confira anatomia, câmera, iluminação, mão dominante e proporção. O parâmetro character pode aceitar apenas perfis específicos. Verifique o suporte antes de prometer uma classe nova. Se necessário, proponha reutilizar o chassi robusto somente como guia anatômico, identificando as limitações. Não apresente um Brawler renomeado como nova classe.
5. Prepare as pranchas com prepare_reference_guide, âncora de estilo, referência de movimento e molde 3D da pose. Inspecione a pose antes do acabamento. Corrija primeiro no 3D os problemas de articulação, encurtamento ou apoio. Use quatro vistas reais quando chegar à etapa direcional. Respeite o limite do gate atual.
6. Na rota externa, o agente da fábrica aciona o Nano Banana disponível e autorizado com essas referências. Registre prompt, insumos, provedor, instância e originais. Nunca use A4 ou geração paga. Se faltar acesso ou cota, preserve os guias e informe o bloqueio. Não mude silenciosamente de provedor. Uma rota local solicitada dispensa o gerador externo e mantém os demais controles.
7. Devolva os brutos ao Pixel Here por masterize_external_art nos formatos suportados. Verifique grade, recorte, cavidades, silhueta, luz e paleta. Para pranchas especiais, confirme o fatiamento suportado. Monte e reabra os mestres com aseprite_pack e aseprite_unpack em lote oculto. Confira camadas, tags, tempos e igualdade RGBA.
8. Use audit_sprite, master-check, guardrails-check em modo strict e lineup conforme o estágio. Confira também continuidade de acessórios, comprimento dos membros, pés, volumes e iluminação entre quadros. Registre o que foi conferido manualmente. Não declare auditoria temporal automática sem ferramenta real. A paleta [V11 de 27 tons](../characters/orc-brawler/playtest-v3/evidence/OrcWarrior_v11.gpl) é obrigatória no Brawler V3 e referência inicial para novos orcs. Documente a paleta escolhida por personagem.
9. Apresente o gate cirúrgico de dois quadros, Idle e giro ou queda 3D, ao lado do Warrior, em 1× sobre Proving Grounds e zoom inteiro sem interpolação. Mostre defeitos e resultados. Pare antes do lote e aguarde aprovação explícita. Repita a conferência nos gates seguintes. Siga a [fronteira do Unity](UNITY.md) para qualquer integração autorizada.
10. Arquive na fábrica ao concluir cada etapa, inclusive ao parar por bloqueio ou rejeição. Preserve em characters/<id>/<versão>/ as fontes, pranchas, poses, .blend quando disponível, mestres, PNGs, paleta, parâmetros, relatórios e hashes SHA-256. Registre campos ausentes como UNAVAILABLE. Não sobrescreva entregas congeladas. Valide a recuperação e indique o próximo passo.

## Memória e exceções

Mantenha um registro de sessão na pasta de trabalho do candidato, fora de inventários congelados. Atualize-o antes de encerrar a conversa. Inclua data, ID, versão, etapa, referências e hashes, decisões do criador, tentativas rejeitadas e motivos, exceções confirmadas, arquivos gerados, testes, pendências e próxima ação. Vincule aprovações ao escopo e hash correspondentes. Salve receitas permanentes somente conforme [RECIPES.md](RECIPES.md).

Exemplo se o pedido for gerar o lote antes de revisar as poses

> O AGENTS.md exige revisar o Idle e uma ação 3D antes do lote. Se a postura estiver errada, teremos de refazer todas as vistas. Posso produzir só os dois quadros agora. Você confirma a exceção para gerar o lote desta versão antes da revisão?

Aguarde confirmação antes da parte conflitante. Se a exceção for confirmada e viável, registre o desvio e o risco mantendo o gate real pendente. Uma confirmação não transforma um teste falho em aprovação.

## Escopo das ferramentas

- generate_sprite e generate_turnaround servem para explorações compatíveis. Não use espelhamento para substituir vistas 3D obrigatórias.
- Os scripts específicos do Brawler não são uma API genérica. Se faltar uma operação, indique a lacuna e avance nas etapas independentes. Não edite o motor durante um pedido de produção sem autorização.
- O Pixel Here desenvolve o manequim, a deformação, a auditoria temporal, o suporte a perfis e o acabamento local. A fábrica mantém a paleta do universo, as regras de raça e Job, os exemplos aprovados e os critérios de aceite. O TacticsRPG valida o resultado em jogo.
- Preserve pares de guia 3D e arte final com o mesmo ID de pose, vista, quadro, escala e estado de aprovação. Sinalize divergências geométricas. Arquivar não autoriza ingestão nem treino. Treinamento é uma tarefa separada no Pixel Here, com autorização e consulta ao histórico de fontes.
