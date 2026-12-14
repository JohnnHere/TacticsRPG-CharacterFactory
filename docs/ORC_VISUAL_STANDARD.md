# Padrão visual recomendado para orcs

Decisão do criador em 13/12/2026. Aplicar a novos orcs e revisões, em qualquer Job. A única âncora de estilo é o OrcWarrior V11. O Brawler V4 ilustra a correção da cabeça careca. O coque da V3 foi rejeitado.

## Quando avisar

Antes de produzir, compare o pedido com o padrão abaixo e consulte as decisões já registradas para o personagem. Se o criador pedir um desvio claro, explique a diferença e o efeito visual, ofereça a opção padrão e pergunte uma vez, reunindo os desvios do pedido.

> Você está pedindo algo fora do padrão atual de Orc. A pele azul substitui o verde que identifica os orcs na formação. Deseja continuar com a pele azul para este personagem ou manter o verde da V11?

Aguarde a resposta apenas para a mudança em questão. O pedido inicial e o silêncio não confirmam o desvio. Se o criador confirmar, aplique a escolha e registre data, personagem, versão, escopo e decisão no histórico. Respeite a decisão nas retomadas sem perguntar de novo pelo mesmo escopo. Se recusar, siga o padrão. Uma escolha individual não muda o padrão dos próximos orcs.

Quando o pedido deixar detalhes em aberto, siga o padrão sem interromper. Se o desvio surgir por iniciativa do agente ou por erro do gerador, corrija-o antes de apresentar. Em caso de dúvida sobre uma referência, preserve a identidade já aprovada do indivíduo.

## Aparência de partida

- **Pele e corpo.** Verde oliva, porte adulto robusto, costas largas, mandíbula forte e presas legíveis. Varie rosto, expressão, distribuição muscular e postura conforme o indivíduo e o Job.
- **Cabeça.** Careca por padrão, inclusive sob capuz ou elmo. Cabelo, coque, barba, marcas, cicatrizes, tatuagens, piercings e adornos pessoais dependem de pedido específico e confirmação da variação. Preserve o figurino existente quando o pedido for apenas um retoque.
- **Job.** Diferencie a classe pelo corte da roupa, distribuição das proteções, materiais e postura. Um Archer mais ágil, um Brawler de peito descoberto ou um Warrior de armadura podem compartilhar o mesmo porte racial. A faixa do Brawler e as ombreiras do Warrior pertencem aos respectivos figurinos.
- **Materiais e valores.** Couro castanho fosco, tecido vinho, ferro frio e brilhos pontuais. Preserve a separação entre pele, roupa e chão a 1× em Proving Grounds. Confira a continuidade no retrato, nas quatro vistas e durante o movimento.

## Paleta de referência

Use como ponto de partida os 27 tons do conjunto completo de quadros e vistas do Idle do OrcWarrior V11, disponíveis em [formato GPL](../characters/orc-brawler/playtest-v3/evidence/OrcWarrior_v11.gpl). As famílias abaixo orientam o uso das cores.

| Família | Tons do escuro ao claro |
| --- | --- |
| Contorno | `#0C0F12` |
| Pele | `#1A2910` `#2A3F16` `#3A541E` `#4D6B26` `#5E7B2C` `#748B36` |
| Couro | `#251916` `#3A2921` `#523B2B` `#6B4E36` `#866445` |
| Tecido | `#230E16` `#36171F` `#4B2226` `#63302E` `#7D403B` |
| Neutros, ferro e luz | `#181A20` `#25282F` `#34373D` `#46494E` `#595B60` `#6F7175` `#87898C` `#A2A4A7` `#C2C4C7` `#E5E4E0` |

Usar um subconjunto dos tons, variar a proporção das cores ou adaptar materiais ao Job dispensa aviso. Avise se o pedido trocar a família de pele, mudar de forma marcante a paleta dominante, abandonar o porte robusto ou acrescentar personalização individual. Um tom adicional isolado não justifica alerta por si só.

## Continuidade durante a ação

Depois da definição do visual, siga a [conferência por material e por peça](PIXEL_HERE_WORKFLOW.md#continuidade-de-materiais-e-figurino). A pele oliva e o figurino mantêm o mesmo acabamento ao mudar de ação. O Archer V1 tem medalha de ferro no peito sob a gola vinho e cinto de couro sem fivela metálica visível no Idle front_r. A descrição inicial de fivela na ficha histórica diverge da vista aprovada. Use o [registro de continuidade](../characters/orc-archer/continuity.json) nos novos prompts. No Brawler, confira a faixa vinho, a tira diagonal, a ombreira e a fivela na cintura.

## Alcance da confirmação

O desvio visual por si só não gera `FAIL` técnico nem exige uma receita racial aprovada. Mantenha os requisitos obrigatórios do AGENTS.md, inclusive proporção adulta, contorno, luz, equipamento independente, Caminho B, Aseprite e gates. Se houver conflito obrigatório, siga a regra de conflito correspondente. A confirmação estética não concede aprovação de arte, treino ou promoção.

## Cabeça e quedas

Ao revisar um Orc careca, observe a curva superior do crânio até as têmporas, os olhos sob a sobrancelha e a continuidade entre orelhas, mandíbula e pescoço. Preserve a faixa do Brawler como tecido. Em queda, separe visualmente nuca, faixa e ombros. A direção do corpo e os pontos de apoio seguem a [projeção de cada vista](PIXEL_HERE_WORKFLOW.md#projeção-da-queda-e-anatomia-da-cabeça).
