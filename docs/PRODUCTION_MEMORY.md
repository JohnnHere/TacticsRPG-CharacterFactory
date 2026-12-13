# Memória permanente de produção artística

A fábrica recupera contexto local em JSON com Node 20 ou superior. Uma conversa nova precisa da árvore da fábrica, das dependências e dos arquivos de evidência. A consulta funciona sem MCP, rede, Unity, Blender ou geração. Para transportar a memória, inclua os arquivos referenciados, inclusive acervos locais que o Git pode ignorar. O campo `root` identifica a raiz para resolver caminhos relativos na máquina atual.

## Começar e retomar

O campo `styleProfiles` aponta para o [registro V2](STYLE_PROFILES_V2.md) e lista os perfis aplicáveis com versões. A consulta permanece somente leitura. A resolução completa confere fontes e contratos em `style-profile`. Ausência de perfil de personagem significa que só existem as camadas indicadas.

Execute na raiz da fábrica antes de tomar uma decisão de produção.

```powershell
node src/cli.mjs context --race Orc --job Archer
node src/cli.mjs context --race Orc
node src/cli.mjs context --job Brawler
node src/cli.mjs context --character OrcWarrior
node src/cli.mjs production-status
node src/cli.mjs production-status --character orc-archer
node src/cli.mjs production-resume --character OrcBrawler
node src/cli.mjs production-resume --character orc-brawler --version playtest-v3
node src/cli.mjs lessons-search --query braço
node src/cli.mjs lessons-search --job Brawler --confidence hypothesis
```

Use o ID da ficha ou o identificador visual. `production-status` sem filtro lista os personagens. Com personagem, as três consultas de contexto usam o mesmo leitor. Confira `production`, `records`, `references`, `recipes`, `lessons` e `rules`. Os candidatos de catálogo aparecem para localização. Só a referência de estilo aprovada tem esse papel. Uma referência experimental de movimento nunca transfere aprovação, figurino ou permissão de treino.

A CLI consulta os registros antes de `new`, `outfit`, `refresh-base`, `prepare`, `import`, `editor-apply`, `review`, `recipe-save`, `recipe-review`, `export` e `stage-quarantine`. O handoff de uma preparação futura inclui `production-context.json`. Esse arquivo é derivado e pode envelhecer. Releia os registros pela CLI após mudanças. Consultas não reescrevem handoffs.

## Auditoria das fontes em 13/12/2026

| Fonte existente | Uso na retomada |
| --- | --- |
| [Catálogos de raças](../catalogs/races.json) e [Jobs](../catalogs/jobs.json) | 28 raças e 63 Jobs. Afinidade não determina uniforme. |
| [Âncoras](../config/frozen-anchors.json) e [lineup](../config/golden-lineup.json) | A V11 tem aceite de estilo e Gate 3 pendente. A exceção histórica de silhueta não se aplica a novas produções. |
| [Receitas](RECIPES.md) | O leitor usa `activeRecipe` com hashes da versão e imagens. A [receita Orc](../recipes/races/orc.candidate.json) continua candidata. A ficha guarda a versão vinculada quando criada. |
| Fichas, assets e reviews | O mecanismo existente `approval` compara a última decisão e o digest atual. Uma revisão antiga pode estar obsoleta. `lastGate` representa a última aprovação da sequência sem lacunas. Um pacote de playtest pode ter `lastGate: null`. |
| [Brawler](../characters/orc-brawler/README.md) | Sem ficha convencional. Os dois `history.json` mantêm os hashes, o estado técnico e as pendências. V4 é a revisão careca em quarentena. V3 preserva poses, medições e mestres originais. |
| [Archer](../characters/orc-archer/v1/SESSAO.md) | O registro da sessão antecede a [entrega C01](../characters/orc-archer/v1/C01/nano.txt). Os arquivos brutos existem fora do inventário inicial. A versão consultada ainda aguarda conceito. O leitor calcula hashes e distingue `MATCH`, `MISMATCH` e `UNLISTED` sem atualizar o acervo. |
| [Padrão Orc](ORC_VISUAL_STANDARD.md) e [fluxo Pixel Here](PIXEL_HERE_WORKFLOW.md) | Distinguem recomendações, obrigações e limites técnicos. `exposed` indica ferramentas anunciadas no diagnóstico arquivado. `used` identifica uso documentado. Uma versão ausente fica `UNAVAILABLE`. Consulte o MCP atual antes de produzir. |

O [índice v1](../memory/v1/index.json) resolve versões especiais, papéis e regras. Fichas comuns usam `working`. Para arquivar uma versão, mantenha a entrega original e declare o nome da pasta em `versions` e a escolhida em `current`. Um pacote independente deve ter seu próprio histórico com `characterId`, `build`, `status`, `provenance` e hashes. As revisões de ficha pertencem à ficha, não aprovam retroativamente um pacote histórico. A versão da memória é independente da versão de arte.

## Aprendizados e eventos

Os [aprendizados v1](../memory/v1/lessons.json) apontam para fatos, decisões confirmadas, hipóteses e recomendações. A trajetória do soco vem da projeção dos cinco quadros e os valores de luma vêm do QA original. A câmera de 26° é um dado do ensaio histórico. Mantenha a câmera vigente para novas poses. A hipótese de encurtamento e a abertura da guarda precisam de verificação visual.

Após trabalho autorizado, registre cada novidade relevante na fábrica. O comando abaixo demonstra o formato com um ID fictício. Substitua o ID e a evidência por dados reais.

```powershell
node src/cli.mjs memory-add --character meu-orc --kind pending --confidence fact --stage concept --text "Conceito enviado para avaliação" --next "Aguardar resposta do criador" --source characters/meu-orc/SESSAO.md
```

- Use `--kind decision|rejection|problem|correction|anatomy|motion|race-rule|job-rule|pending|pixel-here|lesson`. Para o motor, informe `--engine-version` e `--capabilities` separadas por vírgulas. Registre somente o uso comprovado.
- Use `--confidence confirmed` para uma decisão explícita, `fact` para observação documentada, `hypothesis` para causa a verificar e `recommendation` para orientação.
- Cada evento recebe data, ID único e escopo em `memory/v1/events/`. O comando preserva os anteriores e registra a fonte e seu SHA-256. Para corrigir uma conclusão, cite o ID anterior e a nova evidência. Registre a próxima ação em `pending`. Ela complementa a etapa calculada, sem substituir gates.
- As regras de raça ou Job e lições reutilizáveis podem aparecer em novos contextos. Exceções são locais. Mantenha aprovações nos comandos `review`, `recipe-review` e nos contratos próprios da âncora e do jogo. Nenhum evento genérico altera esses estados.

## Conflitos e exceções

A CLI consegue identificar condições estruturais e desvios declarados. Interpretar o pedido em linguagem natural continua sendo responsabilidade do agente. Compare-o com o contexto e as regras antes de chamar o motor. `NO_DECLARED_CONFLICT` não certifica arte, maturidade de gates ou ausência de conflitos semânticos.

```powershell
node src/cli.mjs conflict-check --operation prepare --character orc-archer --version v1 --purpose concept --deviation orc-standard --change "pele azul"
node src/cli.mjs conflict-check --operation promotion --character orc-brawler
```

A consulta apenas simula. Para `new`, informe o novo ID, raça e Job. Em `outfit`, informe também `--from`. Para staging, use `--build` e `--target`. Regras declarativas disponíveis em v1 incluem `orc-standard`, `surgical-gate` e `external-finish`.

1. Com `CONFIRMATION_REQUIRED`, apresente ao criador a origem, o impacto, uma alternativa e a pergunta. Pause a parte conflitante. O primeiro pedido e o silêncio não confirmam.
2. Só após a resposta, execute `exception-record` com os mesmos argumentos de `conflict-check`, incluindo operação e escopo. Acrescente `--decision confirmed` ou `--decision rejected`, `--confirm <token>`, `--reviewer <responsável>` e `--evidence <resposta e referência>`. A CLI registra a declaração do operador. O token identifica o escopo e a regra, sem autenticar uma pessoa.
3. A operação real usa seus parâmetros habituais, inclusive `--id`, mais os mesmos `--deviation`, `--change` e versão aplicável. A última decisão para o token prevalece. Mudanças de personagem, versão, etapa, desvio ou texto da regra exigem nova conferência. Uma recusa exige voltar à alternativa ou reformular o pedido.
4. `BLOCKED` preserva os limites técnicos. A4, fontes congeladas, referências bloqueadas e promoção direta não são habilitadas por token. Um pedido de exceção artística nunca fabrica um gate aprovado. A fábrica só prepara a quarentena. A promoção continua no projeto Unity.

## Verificação reproduzível

```powershell
node --test --test-concurrency=1 test/memory.test.mjs test/factory.test.mjs test/orc-brawler-playtest.test.mjs test/audit-anti-ai-slop.test.mjs
```

O [teste de memória](../test/memory.test.mjs) abre processos novos fora da pasta do projeto, recupera Brawler e Archer, compara os arquivos do Archer e exercita a gravação de decisões numa cópia temporária. Não há dependência de conversa, contato com provedor ou geração artística.
Consulte também a [biblioteca de pares supervisionados](TRAINING_PAIRS.md). O comando `pairs-report` consulta a integridade dos vínculos e das decisões. As decisões individuais permanecem na biblioteca. Use a memória para registrar evidências, limitações e próxima revisão.

