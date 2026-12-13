# GAMEPLAY — Como o jogo funciona hoje

> Documento vivo, restrito às regras de gameplay **como estão implementadas**. Valores são provisórios.
> O planejamento fica no [ROADMAP.md](ROADMAP.md). Quando uma regra mudar no código, atualize aqui.

**Estado atual:** existem movimento em mapa, ataque corpo a corpo e à distância (arco) com direção (frente/lado/costas), alcance vertical por arma, linha de visão, crítico, ordem de turnos por CT, IA mínima, objetivos de vitória/derrota e infraestrutura interna de snapshots de batalha (sem save/load livre para o jogador). Uma batalha pode ser jogada do início ao fim. Há sete habilidades de teste: Corte Pesado, Cura, Faísca, Tiro Mirado, Chuva Curta, Proteção e Gelo Menor; área pequena e modificadores temporários estão implementados. A fundação jogável de Jobs e Árvores de Talentos (MVP 5D/5D.1 — §3.1F/G) existe: quatro Jobs básicos com árvores mínimas, aprendizado por pontos na Preparação, progressão persistente do grupo e recompensa provisória de vitória; o sistema completo (catálogo de 63 Jobs, economia de progressão, slots, árvores raciais) ainda não existe.

> Nota (2026-10-10): quando o sistema de habilidades for implementado, o desbloqueio seguirá a **regra canônica v2.1** do Game Design (`Docs/GameDesign/DESIGN_DECISIONS.md`): aprendizado exclusivamente por árvores de talentos (Job e racial). Este documento continua registrando apenas o que estiver implementado.

---

## 0. Regras centrais (versão inicial, task 1.1)

Resumo das decisões que sustentam o resto do documento. Os detalhes estão nas seções seguintes.

| Tema | Regra | Referência |
|---|---|---|
| Grid | Tiles quadrados, movimento ortogonal, altura inteira de 0 a 9 por tile | FFT, Triangle Strategy |
| Movimento | `Move` (orçamento de custo) + `Jump` (desnível por passo); custo por terreno; aliados atravessáveis, inimigos bloqueiam | FFT |
| Turnos | Ordem por CT e Velocidade; no turno, 1 movimento + 1 ação em qualquer ordem; fazer menos faz voltar mais rápido | FFT |
| Direção | Depende da ordem: Mover → Atacar trava a direção no alvo; qualquer outra combinação (Atacar → Mover, Atacar → Esperar, Só mover, Só esperar) permite escolha manual | FFT |
| Flanco | O ângulo (frente/lado/costas) muda dano, chance de acerto e crítico | FFT, Triangle Strategy |
| Altura | Limita o desnível que a arma alcança, entra na linha de visão, dá alcance extra ao arco e altera o dano em até ±20% | FFT |
| Armas | Cada arma define poder, acerto, alcance, desnível, linha de visão e bônus de crítico | Original |
| Derrota de unidade | HP 0 remove a unidade da batalha (ferimentos e morte permanente ficam para o Estágio 8) | Provisório |
| Objetivos | Configuráveis por mapa, com unidades-chave | Triangle Strategy |
| Câmera | Ângulo fixo em diagonal, giro de 90°, três níveis de zoom, foco automático na unidade da vez | Triangle Strategy |
| Saves | Save/load livre em combate desabilitado; checkpoints condicionais são futuros | MVP 5A.4 |

**Em aberto:** altura afetando o acerto (hoje afeta alcance, linha de visão e dano), contra-ataque e reações, MP e custos de habilidade, condições, unidades maiores que 1 tile.

---

## 1. Grid e mapa

- O mapa é um grid retangular de tiles. Coordenada `(X, Y)`; a altura é propriedade do tile.
- Cada tile tem:
  - **Altura**: inteiro de 0 a 9. Cada unidade de altura equivale a 0,5 unidade de mundo na visualização.
  - **Tipo**: `Ground` (chão), `Mud` (lama), `Cover` (cobertura), `Ice` (gelo), `Fire` (fogo) ou `Water` (água profunda).
- Um mapa é um `MapData` (ScriptableObject) com o layout em texto, uma linha por Y:

| Caractere | Significado | Efeito tático implementado |
|---|---|---|
| `0`–`9` | Chão com essa altura | Custo de movimento 1; sem modificador |
| `a`–`j` | Lama com altura 0–9 (`a` = 0) | Custo de movimento 2 |
| `A`–`J` | Cobertura com altura 0–9 (`A` = 0) | +15 pp de evasão base antes do fator de ângulo (anulada pelas costas) |
| `k`–`t` | Gelo com altura 0–9 (`k` = 0) | −10 pp de evasão base; unidades empurradas (`Knockback`) continuam deslizando sobre o gelo |
| `K`–`T` | Fogo com altura 0–9 (`K` = 0) | Causa 10% do `MaxHp` (arredondado para cima) ao encerrar o turno da unidade sobre o tile |
| `~` | Água (altura 0) | Não caminhável; bloqueia movimento e knockback |

- O `MapData` também lista as unidades iniciais (nome, posição, direção, arma, velocidade, time, unidade-chave) e os objetivos de vitória e derrota.
- Mapas de teste em `Assets/Resources/Maps/`: **`Proving.asset`** (Fase Principal `16×14` com os 4 membros persistentes + `Orc Vanguarda` jogável, 5 arquétipos inimigos, os 6 terrenos e zero soft-lock de elevação), `Playtest_OrcWarrior.asset`, `Playtest_Terrenos_Builds.asset`, `Playtest_IA_Habilidades.asset` e `Playtest_Passagem.asset` (`Stress.asset` pode ser gerado sob demanda em `Tactics > Criar mapa de estresse`). No Menu Principal, `Proving` aparece em primeiro lugar (`★ Fase Principal (Proving)`).

## 2. Unidades

- Cada unidade ocupa **1 tile**, pertence a um **time** (número inteiro) e tem uma **direção** (`Facing`, ortogonal).
- Atributos de combate, valores de teste: HP máximo 100, Força 5, Defesa 3, Evasão 20%, Velocidade 10, uma arma.
- Armas:

| Arma | Poder | Acerto base | Alcance | Desnível máx. | Linha de visão |
|---|---|---|---|---|---|
| Espada | 15 | 90% | 1 (adjacente) | 1 | não |
| Machado | 20 | 80% | 1 (adjacente) | 1 | não |
| Arco | 12 | 85% | 2 a 6 (+1 a cada 2 de altura de vantagem, até +3) | sem limite | sim |

- **Bônus de crítico:** armas e unidades têm um bônus de chance de crítico (hoje 0), para classe, raça e passivas somarem no futuro.

- Atributos de movimento (`MovementProfile`), valores de teste:

| Atributo | Significado | Padrão |
|---|---|---|
| `Move` | Orçamento de custo por movimento | 4 |
| `JumpUp` | Maior subida de altura por passo | 2 |
| `JumpDown` | Maior descida de altura por passo | 2 |

## 3. Movimento

- O movimento é **ortogonal** (4 direções), passo a passo.
- Um passo de um tile para o vizinho é válido se:
  1. o destino está dentro do mapa;
  2. o destino não é água;
  3. o destino não tem um **inimigo** (outro time);
  4. a diferença de altura respeita o salto: subir até `JumpUp`, descer até `JumpDown`.
- **Custo:** cada passo custa o custo do tile de destino. Chão = 1, lama = 2. A altura não altera o custo (como em FFT). O total gasto não pode passar de `Move`.
- **Aliados:** podem ser atravessados, mas o movimento **não pode terminar** em um tile ocupado por aliado.
- **Inimigos:** bloqueiam totalmente a passagem.
- O caminho usado é o de menor custo (Dijkstra). Ao passar o mouse num tile alcançável, o caminho é mostrado.
- Depois de mover, o alcance é recalculado a partir da nova posição.
- Cada turno permite **um movimento**; ele pode ser feito antes ou depois da ação.
- **Voltar ao início do turno:** enquanto a unidade **não tiver agido** (atacado), o movimento pode ser desfeito: ela volta ao tile e à direção em que começou o turno e recupera o movimento, para o jogador repensar. Depois de atacar, não dá mais. Não funciona se outra unidade ocupar o tile inicial. O ponto de início também é salvo no save.
- **Direção:** ao terminar de mover, a unidade fica virada para o último passo dado.

## 3.1 Ataque básico (arma)

- O ataque só atinge **unidades de outro time** no alcance da arma. Para acertar, o alvo precisa estar:
  1. **a uma distância** dentro de `alcance mínimo` e `alcance máximo` da arma (ortogonal, em tiles);
  2. **dentro do desnível** que a arma alcança: a diferença de altura entre atacante e alvo, para cima ou para baixo, não pode passar do **desnível máximo** da arma. O padrão de toda arma é 1; categorias de arma futuras poderão ter outro valor;
  3. **com linha de visão**, se a arma for de projétil (arco).
- **Linha de visão** (estilo FFT): tira-se uma reta do atacante ao alvo, 1 de altura acima do topo de cada tile. Um tile no meio do caminho **bloqueia** se for mais alto que a reta naquele ponto. Atirar de cima passa por cima de muros da mesma altura; obstáculos baixos não bloqueiam. Unidades não bloqueiam o tiro.
- O arco não acerta quem está adjacente (alcance mínimo 2).
- **Atacar um tile vazio** (dentro do alcance, desnível e linha de visão da arma) é uma ação válida: o ataque acontece (animação e mensagem), ninguém é atingido e a **ação é consumida do mesmo jeito**, com o atacante terminando virado para o tile.
- **Alcance por altura:** quem atira de um tile mais alto que o alvo ganha **+1 de alcance máximo a cada 2 níveis de vantagem**, até +3 (o arco chega a 9). Estar em desvantagem não reduz o alcance. Armas corpo a corpo não têm esse bônus; o valor é um atributo da arma, então categorias futuras podem ter o seu.
- Ao atacar, o atacante vira para o alvo, inclusive ao errar. **Mover → Atacar** termina nessa direção e encerra automaticamente após o feedback. **Atacar → Mover**, **Atacar → Esperar** e **Só atacar** liberam a **escolha manual** da direção ao encerrar. Ataque básico (inclusive tile vazio válido) e Corte Pesado seguem a mesma regra. A correção do MVP 5C.1 (§3.1D) substitui o "só atacar preserva a direção do golpe" do MVP 5A.2.
- **Ângulo do golpe:** depende de onde o atacante está em relação ao alvo e para onde o alvo olha.
  - **Frente:** o atacante está no lado para o qual o alvo olha.
  - **Costas:** o atacante está no lado oposto.
  - **Lado:** os outros dois lados (e diagonais exatas).

| Ângulo | Multiplicador de dano | Evasão do alvo que ainda vale |
|---|---|---|
| Frente | ×1,00 | 100% |
| Lado | ×1,15 | 50% |
| Costas | ×1,50 | 0% |

- **Chance de acerto** = `acerto da arma × (1 − evasão do alvo × fator do ângulo)`. Com os valores de teste, a espada acerta 72% pela frente, 81% de lado e 90% pelas costas.
- **Dano** = `max(1, arredonda((poder da arma + Força) × multiplicador do ângulo × multiplicador de altura) − Defesa do alvo)`. Espada em terreno plano: 17 pela frente, 20 de lado, 27 pelas costas.
- **Altura no dano:** cada nível de vantagem (atacante mais alto que o alvo) dá **+4%** de dano; cada nível de desvantagem tira **4%**. O efeito é limitado a **±20%** (5 níveis), para não dominar o ângulo e a arma. Vale também para o crítico e multiplica com o ângulo. Exemplos com a espada de frente: 1 nível acima → 18; 1 nível abaixo → 16. Pelas costas e 1 nível acima → 28. A dica de ataque mostra a vantagem de altura.
- Um sorteio em [0, 1) decide o acerto: acerta se for menor que a chance.
- **Crítico:** só um golpe que acertou pode ser crítico (segundo sorteio). A chance base depende do ângulo; arma e unidade somam bônus por cima (máximo 100%). O crítico causa **×1,5** de dano, calculado junto com o multiplicador do ângulo antes da Defesa.

| Ângulo | Chance base de crítico | Espada: dano normal / crítico |
|---|---|---|
| Frente | 0% | 17 / 27 |
| Lado | 10% | 20 / 32 |
| Costas | 20% | 27 / 42 |

- O arco usa a mesma fórmula (poder 12 + Força 5): pelas costas, 23 de dano.
- HP chega a 0: a unidade é removida do mapa e da fila de turnos.
- Atacar consome a **ação** do turno (uma por turno).

## 3.1A Corte Pesado — MVP 5A (Task 2.1A)

- ID estável `warrior.heavy_slash`, nome **Corte Pesado**: "Um golpe poderoso que sacrifica precisão em troca de maior dano."
- `AbilityDefinition` imutável e catálogo `Abilities` no Core separam parâmetros de validação/execução. `Abilities.TryExecute` exige turno ativo, ação livre, ID disponível, espada ou machado e um tile adjacente válido no alcance da arma, com desnível e linha de visão da arma. O tile pode estar vazio ou ocupado por inimigo vivo; aliado, próprio tile e fora do mapa são rejeitados.
- Reutiliza `Combat.PreviewFrom`/`Execute`: dano = `max(1, arredonda((poder + Força) × ângulo × altura × crítico quando aplicável × 1,35) − Defesa)`; chance = `clamp01(acerto da arma × (1 − evasão × fator do ângulo) − 0,10)`. Ambos os modificadores entram uma vez; crítico, flanco e altura continuam iguais. Frente/plano com espada: 24 de dano e 62% de acerto (ataque básico: 17 e 72%). Valores **provisórios de playtest**, não cânone de balanceamento.
- Consome uma ação inclusive ao errar, trava direção até um eventual movimento posterior e remove derrotados uma vez; não muda movimento nem CT. Alvo inválido, seleção e cancelamento não executam a habilidade. Sem MP, cooldown, área ou status.
- Acesso **exclusivamente como fixture de desenvolvimento**: `DevelopmentAbilityFixture.Apply` concede o ID ao `Hero` do time 0 no início e após load do sandbox. Outras unidades não recebem. Não implementa aprendizado; regra canônica v2.1 continua exclusivamente por árvores de talentos.
- Menu Ação: **Atacar [F]** e, somente para quem possui acesso, **Corte Pesado [H]**; `>` marca a opção selecionada. Prévia real mostra acerto, dano, crítico, ângulo e altura. Corte Pesado destaca tiles válidos, inclusive vazios. Um golpe no vazio vira para o tile e consome exatamente uma ação, sem dano, reação Hit, sorteio ou resultado fictício de acerto/crítico/derrota; reutiliza Attack e feedback de golpe vazio. **Esc** sai da seleção e limpa a habilidade sem gastar ação; M troca para movimento. F continua escolhendo ataque básico.
- **Posse versus disponibilidade (MVP 5A.5):** `Abilities.HasAccess` consulta ID conhecido e `AvailableAbilityIds` da unidade. Sem posse, o botão não aparece e H/Core rejeitam seleção/execução. Com posse e ação usada ou arma incompatível, permanece visível/desabilitado. Para Corte Pesado, a fixture concede somente a nome exato Hero no time 0; Soldier, Ally, Archer e Hero inimigo não recebem esse ID por padrão. O MVP 5B acrescenta grants próprios para Ally/Soldier/Archer, descritos abaixo. É acesso runtime temporário, não Jobs/talentos/equipamento aprendidos; integração futura continua pendente.
- Usa Attack/Hit/Defeat e feedback existentes, com Hit apenas em acerto e um número de dano por resolução. IA continua usando ataque básico.
- Save v2 e semântica do snapshot preservados: os IDs da fixture não são serializados; acesso é reaplicado no sandbox e seleção limpa após load. Persistência de talentos aprendidos permanece futura.
- Validação automatizada do Core e compilação da Presentation realizadas; F5/F9 foram removidos no MVP 5A.4 (§3.5).

## 3.1B Lote MVP 5B — habilidades de protótipo (2026-10-13)

Todos os valores são provisórios. O catálogo imutável `Abilities.All` agora tem quatro IDs. Posse, turno, ação disponível, arma e alvo são validados no Core antes de alterar HP/flags. Ações físicas usam `Combat` e `AttackResult`; efeitos de suporte/magia usam `AbilityResult` (tipo, quantidade real e derrota), sem fingir rolagem física. Inválidos e cancelamento não gastam recursos; execução consome uma ação, preserva movimento não usado e remove derrotados uma única vez.

| ID / nome | Regra implementada | Grant temporário / atalho |
|---|---|---|
| `warrior.heavy_slash` / Corte Pesado | Regras acima, preservadas | Hero / H |
| `acolyte.heal` / Cura | Recupera até 30 HP, limitado ao HP faltante; Manhattan 0–3; si ou aliado vivo ferido. Rejeita cheio, morto, inimigo e vazio. Sem arma, altura ou LoS como requisitos; sem crítico, rolagem, dano ou reviver. Não altera facing nem trava direção; escolha final manual inclusive após mover + curar. | Ally / C |
| `mage.spark` / Faísca | Inimigo ou aliado vivo (exceto si), ou tile vazio; Manhattan 1–3; desnível absoluto até 3; `Combat.HasLineOfSight` traça entre centros dos tiles à altura de corpo existente. Terreno acima da linha bloqueia. 20 HP de dano mágico direto (limitado ao HP restante), inclusive fogo amigo, sem arma/força/defesa física/flanco/multiplicador físico de altura/acerto/crítico. Vazio consome uma ação e não causa dano. Sem resistência/status/elemento/DoT. Permissões próprias desta habilidade, não regra global de magia. | Soldier / G |
| `archer.aimed_shot` / Tiro Mirado | Exige arco; alcance mínimo/máximo, bônus de altura, desnível e LoS vêm da arma. Inimigo ou vazio válido; aliado inválido. Chance física +0,15 com clamp; dano bruto ×0,90 antes do arredondamento/defesa, uma vez, incluindo flanco/altura/crítico existentes. Usa `Combat.PreviewFrom/Execute` sem fórmula nova. | Archer / T |

Grants são por nome exato e time 0, reaplicados no início/reconstrução interna; inimigos não recebem por nome. Não são Jobs ou aprendizado, e não substituem a regra v2.1 de aprender exclusivamente por talentos e usar habilidades disponíveis no Job/Subjob/slots futuros. IDs runtime ainda não são serializados. Menu percorre o catálogo e lista somente posse; ação usada/arma incompatível indicam execução indisponível, mas permitem consultar a habilidade. H/C/G/T e mouse verificam posse para abrir a consulta; a execução exige `CanSelect` e alvo válido no Core. M/F continuam movimento/ataque básico.

As habilidades mostram alcance geométrico em quadrados cinza grandes, sem depender de ocupação, HP ferido ou ação livre; marcadores menores azuis (Cura) ou vermelhos (demais habilidades) indicam tiles executáveis conforme `Abilities.CanTargetTile`. Sem alvo válido, Cura continua consultável com aviso; aliado cheio pode estar no alcance sem receber marcador válido. Após gastar a ação, o alcance continua consultável sem marcadores de execução. Tooltips e barra mostram alcance, tipos de alvo, custo e restrições. Prévia de Cura informa HP recuperado; Faísca informa dano direto e sinaliza FOGO AMIGO; Tiro Mirado usa prévia física. Cura/Faísca reutilizam brilho e número flutuante, sem animação de espada; Faísca usa Hit/Defeat do alvo e feedback de derrota existentes. Faísca no vazio mostra texto no tile, sem golpe de arma, dano ou Hit. Tiro Mirado usa feedback/flecha do arco; flecha no vazio segue o ponto selecionado sem dano. Cura não toca Hit. Corte Pesado/ataque básico mantêm animações anteriores.

Faísca e Tiro Mirado seguem ordem ofensiva 5A.2: mover→agir trava direção do alvo e encerra após feedback; agir→mover abre escolha manual; só agir mantém direção ofensiva ao encerrar. Cura é suporte e permite direção manual. Mira/Comandos/Inspeção, fila projetada e política de saves 5A.4 permanecem; F5/F9 seguem inativos. Nenhum mapa, snapshot v2, fórmula CT, sprite ou animação foi modificado.

**Testes executados por checkpoint:** A (Cura): 209 Core passaram; B (Faísca): 212; C (Tiro Mirado): 216; D (integração): 230 Core passaram, 0 falhas. Todos compilados externamente com Roslyn e referências locais; avisos anteriores CS0618/CS1701. Runner externo por reflexão NUnit, não Test Runner/PlayMode. Round-trip JSON externo System.Text.Json de snapshot v2 após Corte Pesado passou; JsonUtility não foi executado. Os 13 testes puros existentes da Presentation foram executados com assemblies Unity: 12 passaram e 1 falhou (`DirectionMappingTests.Index_DerivesFromRealYaw_SurvivesFreeCamera`, empate unitYaw=135/cameraYaw=45: esperava 1, código retorna 2). UnitView e esse teste estão inalterados; divergência preexistente fora do lote, sem modificar animações.

**Correção de targeting (2026-10-14):** `CanReachTile`/`GeometricTiles` separam geometria de `CanSelect` (turno/ação/acesso/arma) e `CanTargetTile`/`TargetTiles` (execução elegível). Faísca já usava alcance próprio 1–3 antes desta correção; o overlay anterior mostrava apenas unidades inimigas válidas. Agora seu mínimo, máximo, desnível e LoS são parâmetros explícitos da habilidade. Cura mantém 30 HP e Manhattan 0–3, sem altura/LoS. Execuções inválidas continuam sem mutação e os casts vazios de Faísca seguem a ordem ofensiva de facing/CT. **258 casos Core passaram, 0 falhas**, por runner externo NUnit/.NET 8, mais round-trip de snapshot v2 via System.Text.Json.

**PlayMode pendente:** abrir Playtest_Passagem, que já contém os quatro fixtures (Proving não tem Soldier aliado). Com todos em HP cheio, Ally/C deve mostrar área sem alvos válidos; clique inválido não gasta ação. Depois ferir um aliado, conferir Cura em si/aliado, cap de HP e ausência de Hit/ataque. Soldier/G: testar distâncias 1/2/3/4, altura/parede, aliado, inimigo e vazio; fogo amigo pode derrotar unidade-chave e causar derrota. Conferir 20 de dano ou gasto único sem dano no vazio, sem espada. Archer/T: comparar F/T, mínimo 2, bônus de altura/LoS, dano/acerto/crit, flecha no vazio e um gasto. Repetir as duas ordens e só ação, Cura após movimento com direção manual, consulta com ação usada, retorno à escolha final, cancelar/inspecionar/reabrir, IA básica, fila, objetivos, Console e F5/F9 inativos. UI, corrotinas e entrada real não foram verificadas nesta correção.

---

## 3.1C MVP 5C — área e modificadores temporários (2026-10-14)

Parâmetros provisórios. A geometria e a consulta corrigidas no 5B permanecem: comandos pertencem aos fixtures, área independe de feridos/inimigos/ação livre e execução revalida o Core. Acesso adicional apenas ao time0/nome exato: Archer recebe Chuva Curta/V além de Tiro/T; Ally recebe Proteção/P além de Cura/C; Soldier recebe Gelo Menor/I além de Faísca/G. Hero mantém somente Corte/H. Nenhum Job/aprendizado foi implementado; regra v2.1 permanece por talentos futuros.

| ID | Implementação |
|---|---|
| `archer.short_volley` | Exige arco; valida o centro pelo alcance mínimo/máximo, bônus de altura e LoS da arma. Qualquer centro geométrico é válido, inclusive ocupado por aliado/vazio. Cruz Manhattan raio1 recortada ao mapa; dano só em inimigos vivos. Não exige novo alcance/LoS por vítima. Cada inimigo é resolvido uma vez pelo Combat existente com modificador 65% antes da defesa; acerto, crítico, flanco e altura continuam por vítima. Uma ação pelo cast inteiro, inclusive área sem inimigos; direção final mira o centro. |
| `acolyte.protection` | Si/aliado vivo a Manhattan 0–3, sem requisito de ferimento/arma/altura/LoS. +3 Defesa efetiva imediatamente, sem alterar a base ou HP. Consome uma ação de suporte, sem mudar/travar facing. Status `status.protection`; refresh sem somar. |
| `mage.minor_ice` | Inimigo vivo a Manhattan 1–3, desnível≤3 e LoS como Faísca, independente de arma. 12 dano mágico direto, sem modificadores físicos/acerto/crítico; sobrevivente recebe `status.chilled`: Move efetivo−1, mínimo1. Rejeita si/aliado/vazio. Uma ação ofensiva; morte limpa status e não aplica novo. Refresh não soma a penalidade. |

`TemporaryStatuses` guarda definição estável, fonte, alvo, duração e flag de turno corrente; `TurnManager.EndTurn` centraliza a contagem e o evento de expiração. Cada efeito dura as próximas **duas ativações completas** do alvo, expirando ao fim da segunda. Aplicação/refresh no alvo já ativo ignora o encerramento corrente, mantendo duas ativações futuras. Outros turnos, preview de fila, cancelamento e snapshots não diminuem a duração. Dano recebido antes/durante essas ativações usa Defesa efetiva. Morte do alvo limpa seus status; efeitos já aplicados a outros alvos não dependem da sobrevivência da fonte. Fim de batalha/reinício/saída limpam modificadores.

Base Defense/Movement ficam intactos. `EffectiveDefense` alimenta Combat; `EffectiveMovement` alimenta o overload de Pathfinder por Unit, highlights, validação real de caminho e IA. `MovementRules.TryMove` verifica adjacência/terreno/orçamento atual/ocupação e move+consome orçamento atomicamente antes da animação. Efeito posterior não interrompe retroativamente movimento já comprometido nem devolve o recurso; futuros cálculos usam o modificador. Undo autorizado devolve a flag de movimento, preservando o status. CT/facing/ordem ofensiva e suporte anteriores mantidos.

Presentation mostra alcance cinza, centros válidos, cruz amarela e marcadores menores das vítimas da Chuva; prévia física individual sem execução. Cast usa um disparo para o centro e impactos/números individuais, sem repetir ação. Proteção usa brilho/texto de aplicação/refresh, sem Hit; Gelo usa dano azul e texto de Move separados, sem espada. Info/inspeção mostram base e valor efetivo, status e ativações restantes; expiração gera histórico/texto. UI/entrada/corrotinas ainda precisam de revisão manual.

Snapshots internos passam deliberadamente a **v3**, serializando IDs de status, fonte por índice do roster, duração e skip-current. Restore aceita v2 sem status (mantém flags/CT/facing) e v3; rejeita IDs/duração/fonte duplicados ou inválidos para não perder silenciosamente o efeito. Captura guarda atributos-base, não soma modificadores novamente. Snapshot v3 é rejeitado por runtimes anteriores; fixture continua reaplicada após restore, sem persistência de talentos. F5/F9/save livre seguem inativos e checkpoints condicionais continuam futuros.

**Validação:** checkpoints A/B/C/D: **269/279/291/308 casos Core PASS, 0 FAIL** no runner externo NUnit/.NET8. Round-trip JSON externo e restauração v3 com fonte/duração/skip e leitura v2 passaram. Core/Presentation e todos os testes compilados externamente com refs Unity, zero erros.

## 3.1D MVP 5C.1 — tile apontado, menu hierárquico e direção final (2026-10-18)

Escopo: legibilidade do tile sob o cursor, hierarquia do menu de comandos e correção da direção final. Nenhuma habilidade, Job, talento, arma, mapa, fórmula, snapshot (v2/v3) ou regra das seções 3.1A–3.1C foi alterada.

**Destaque do tile apontado.** Durante a mira, o tile sob o ponteiro recebe um **quadro fino** (4 barras nas bordas do tile, sem preencher a face, na peça de hover já existente `MapView.ShowHover`), colorido pela classificação do Core (`TargetingPreview.Classify`): **verde** (`Palette.HoverValid`) = o mesmo teste que autoriza a execução aceita este tile; **laranja** (`Palette.HoverInvalid`) = dentro do alcance geométrico, mas sem alvo elegível; **branco** (`Palette.HoverNeutral`) = neutro (movimento, escolha de direção, fora de alcance). O quadro segue o tile concreto apontado, inclusive em plataformas elevadas (a posição vem do topo do tile), e é fino o bastante para não cobrir terreno nem esconder a unidade ali parada. Não há segundo motor de mira: a autoridade é do Core (`Combat.CanTargetTile`, `Abilities.CanReachTile`/`CanTargetTile`), e o destaque **nunca** autoriza execução — apontar/clicar em tile laranja ou fora de alcance continua sem efeito. Alvo único e área continuam distintos (`TargetTiles` × `GeometricTiles`/`AreaTiles`), e o alcance cinza continua visível mesmo sem nenhum alvo elegível agora (ex.: Cura com todos os aliados em HP cheio). Cancelar a mira, trocar de habilidade, voltar à inspeção, novo turno e fim de batalha limpam o quadro junto com alcance/caminho/área. O cache do tile apontado também é zerado na limpeza: mantê-lo fazia o retorno antecipado de `UpdateHover` impedir o redesenho do **mesmo** tile apontado — essa era a causa do destaque que "sumia" e ficava inconsistente entre ataque básico e habilidades (corrigido em `BattleSandbox.ClearOverlays`, com a política pura `TargetingOverlays.HoverChanged`).

**Menu hierárquico.** A aba Ação passa a ser uma árvore montada no Core por `ActionMenu.Build`, a partir dos dados reais de acesso/turno (sem nomes ou posições fixas):

| Página | Entradas |
|---|---|
| Principal | **Mover [M]**, **Ações >** e **Esperar [Espaço]** |
| Ações | **Atacar [F]**, **Habilidades >** |
| Habilidades | habilidades **possuídas** pela unidade, na ordem do catálogo |

- Disponibilidade vem do turno: Mover desabilita com o motivo "Movimento usado"; Atacar e as habilidades, com "Ação usada"; habilidade possuída com arma incompatível fica desabilitada com "Arma incompatível". O motivo aparece no rótulo e no tooltip. Botões desabilitados não iniciam a mira; atalhos de habilidades possuídas ainda permitem consultar geometria sem executar após gastar a ação. Arma incompatível mantém a entrada visível, mas não produz geometria executável. Os tooltips de habilidades habilitadas preservam as regras de alcance/alvos.
- Habilidade possuída **nunca some** por não haver alvo válido agora (ex.: Cura sem ninguém ferido; ver §3.1B). Habilidade **não possuída não aparece na lista** e o Core segue rejeitando atalho/ID (`HasAccess`/`CanSelect`/`TryExecute`).
- Navegação: **Ações >** / **Habilidades >** entram no nível seguinte; **Voltar** (botão ou Esc) sobe um nível (Habilidades → Ações → Principal), e só do Principal vai para a inspeção livre. Cancelar a mira retorna ao submenu que a lançou (ataque básico → Ações; habilidade → Habilidades) e a página aberta é preservada ao recolher/reabrir o painel; a direção pendente continua sendo retomada, sem encerrar o turno.
- **Voltar** (navegação) e **Backspace** (desfazer movimento) são coisas diferentes: desfazer continua disponível apenas antes de agir e devolve tile, direção e orçamento de movimento do início do turno — desde o MVP 5C.2 **sem botão no menu**, só pelo atalho (§3.1E).
- Atalhos **M/F/Espaço/H/C/G/T/V/P/I** continuam como acesso rápido e entram pela mesma validação e mira do Core. Percorrer, recolher ou reabrir o menu não gasta ação, não altera CT e não encerra turno; pausa/Esc e o turno da IA seguem como antes.

**Direção final — correção (substitui a regra "Attack Only").** O critério deixa de ser "a última coisa feita foi uma ação ofensiva" e passa a ser **"a unidade se moveu E a última coisa feita foi uma ação ofensiva"** — `TurnManager.FacingLocked = _facingLockedByOffensiveAct && HasMoved`, com o flag ofensivo limpo por `RegisterMove`/novo turno e restaurado pelo save. Consequências verificadas:

| Combinação | Direção final |
|---|---|
| Mover → Atacar (básico, Corte Pesado, Tiro Mirado, Faísca, Gelo Menor, Chuva Curta) | **Travada** no alvo (ou no centro da área); encerra sozinho após o feedback, sem escolha manual |
| Atacar → Mover | Escolha **manual** depois do movimento; terminar de mover **não** pula a escolha |
| **Atacar → Esperar sem ter movido** | Escolha **manual** (correção principal: antes encerrava mantendo a direção do golpe) |
| Só mover → Esperar | Escolha manual |
| Só esperar | Escolha manual |
| Cura e Proteção (suporte), em qualquer ordem | Escolha manual; suporte nunca trava |

A escolha de direção **não consome ação** nem altera a fórmula de CT (`max(0, 60 − 20 se moveu − 40 se agiu)`); ela é validada contra o turno corrente (confirmação repetida ou atrasada é rejeitada) e encerra o turno uma única vez, sem duplicar ação, animação ou resolução de dano. Erro e tile vazio válido seguem as mesmas regras; quando ambos os recursos já foram usados e a direção está travada, o turno encerra sozinho. A IA continua encerrando automaticamente, sem prompt manual.

**Validação (2026-10-18):** Unity Test Runner em batch mode, plataforma EditMode, em cópia isolada do projeto (o Editor do projeto real permanecia aberto): **362 testes, 361 PASS, 1 FAIL preexistente** — `DirectionMappingTests.Index_DerivesFromRealYaw_SurvivesFreeCamera` (empate unitYaw=135/cameraYaw=45: espera 1, retorna 2), divergência já registrada nos lotes de MVP 5B/5C, com `UnitView` e o teste intactos e fora do escopo. Cobertura nova no que é automatizável sem rendering/input reais: `Assets/Tests/EditMode/Mvp51HoverMenuFacingTests.cs` (tile apontado 1–7, menu 8–16, direção 17–28); testes de direção existentes atualizados (`TurnManagerTests`, `AbilityTests`, `AbilityBatch02Tests`).

**Revisão técnica 5C.1 (2026-10-18):** corrigidos o Voltar real entre páginas (o helper de pai não era chamado), saída da mira ao abrir outra página, autorização do preview básico, hover recriado em inspeção/comandos e área da Chuva Curta redesenhada após resultado final. Tooltips voltam a mostrar regras de alvo/alcance; Desfazer fica na raiz. Execução Unity EditMode na entrega: **370 casos, 369 PASS** (308 Core e 49 de `Mvp51HoverMenuFacingTests`; a falha direcional preexistente em `DirectionMappingTests` foi resolvida posteriormente na §3.1K).

**PlayMode pendente (não verificado):** aparência real do quadro verde/laranja/branco sobre unidades, terreno alto e tiles marcados; raycast do ponteiro e ausência de marcadores antigos após cancelar; navegação com mouse/teclado pela árvore Principal/Ações/Habilidades, rótulo contextual de Voltar, motivos nos itens desabilitados e legibilidade do menu em batalhas grandes (escopo do Estágio 12 / 12.11).

## 3.1E MVP 5C.2 — retorno automático ao menu principal e desfazer só pelo Backspace (2026-10-18)

Escopo: navegação da Presentation depois de uma ação/movimento **executados** e remoção do botão visível de desfazer movimento. Nenhuma habilidade, Job, talento, arma, mapa, fórmula, snapshot (v2/v3), orçamento de movimento, ocupação, animação ou regra de direção final/CT foi alterada; o **recurso** de desfazer movimento do Core continua igual.

**Causa raiz.** `BattleSandbox.AfterAction` reabria os comandos sem resetar `_menuPage`: o submenu que lançou a ação (Ações/Habilidades) continuava aberto depois de atacar/curar, e o jogador precisava subir um nível à mão para reencontrar Mover/Esperar — fricção de navegação, não de regra.

**Retorno automático.** Ao terminar a rotina de uma ação ou movimento **confirmados pelo Core**, a Presentation volta à página **Principal** (`_menuPage = Main`) quando o turno do jogador continua; sem escolhas restantes o fluxo segue como antes (direção final pendente ou fim do turno):

- Vale para ataque básico, Corte Pesado, Tiro Mirado, Chuva Curta, Cura, Proteção, Faísca e Gelo Menor, e para qualquer ação futura que use o mesmo ciclo de comando (`AttackRoutine`/`AttackEmptyRoutine`/`VolleyRoutine`/`MoveActive` + `FinishAction`/`AfterActionFor`).
- **Erro (miss)** e conjuração válida em **tile vazio** contam como execução: a ação foi gasta e o menu volta ao Principal.
- **Não** volta ao Principal em: cancelamento da mira (volta ao submenu que a lançou), tile inválido, habilidade não autorizada, recusa do Core, prévia sem execução e execução que não gastou a ação. A mira e o menu continuam onde estavam, com o aviso "Execução recusada: nenhuma ação foi gasta." quando a rotina foi tentada sem nada confirmado.
- A ordem das ações continua decidindo a direção final: com direção pendente ela tem prioridade sobre o menu (a página, ainda assim, já é a Principal); com a direção travada (moveu e atacou) o turno encerra sozinho, como antes. Nada é reaberto durante animação (`_busy`), no turno da IA (`AfterAction` ignora unidade que não é do time do jogador) nem para uma unidade que já saiu do turno (`AfterActionFor` descarta callback atrasado). Com a batalha decidida (vitória/derrota) os comandos também não reabrem.
- O MENU PRINCIPAL reaberto reflete o que sobrou: Mover continua habilitado e Atacar/habilidades aparecem com "Ação usada" quando a ação foi gasta, e vice-versa depois de só mover.

**Desfazer movimento sem botão.** O item **Desfazer movimento [Backspace]** saiu do MENU PRINCIPAL e **não** foi recriado em nenhum submenu: desfazer movimento voltou a ser **exclusivamente** o atalho Backspace (`TurnManager.CanUndoMove`/`UndoMove`), disponível só antes de agir, devolvendo tile, direção e orçamento de movimento do início do turno. Tentativa inválida (já agiu, nada a desfazer, tile inicial ocupado) não altera estado, e o **Backspace** continua distinto de **Voltar/Esc** (navegação). A aba Sistema e a barra de dica mostram apenas uma linha passiva de ajuda ("Desfazer movimento: Backspace, só antes de agir.") quando o desfazer está disponível — não é comando clicável.

**Validação (2026-10-18):** Unity Test Runner em batch mode, plataforma EditMode, em cópia isolada do projeto (o Editor do projeto real permanecia aberto): **398 casos, 397 PASS, 1 FAIL preexistente** — o mesmo `DirectionMappingTests.Index_DerivesFromRealYaw_SurvivesFreeCamera` (empate unitYaw=135/cameraYaw=45: espera 1, retorna 2) já registrado no MVP 5C.1 e fora do escopo, com `UnitView` e o teste intactos; zero erros de compilação. O baseline revisado do 5C.1 era 370 casos (369 PASS); os **28 casos novos** de `Assets/Tests/EditMode/Mvp52AutoMenuReturnTests.cs` passaram **28/28**, cobrindo retorno automático nas oito ações (1–8), miss e conjuração válida em tile vazio (9–10), recusa/cancelamento/prévia sem navegação (11–13), disponibilidade do menu reaberto e ausência de segunda execução (14–15), movimento, desfazer por atalho e ausência do botão (16–23) e transições de turno/CT/IA/vitória-derrota (24–28). Os testes ativam as entradas reais montadas pelo Core (`ActionMenu.Build`) e dirigem as corrotinas do próprio `BattleSandbox`, com a guarda de reentrada exercitada pelo mesmo `TryAttack` do clique; rendering, raycast e entrada física continuam fora do alcance do EditMode.

**PlayMode pendente (não verificado):** o clique real do mouse disparando ataque/movimento, o desenho do IMGUI confirmando a **ausência física** do botão, a tecla Backspace física e a troca de menu só depois de a animação terminar.

## 3.1F MVP 5D — Jobs e Árvore de Talentos (fundação jogável, 2026-10-19)

Escopo: primeiro ciclo jogável **Job → pontos → aprender → habilidade no menu → executar**, usando os quatro Jobs básicos e as sete habilidades já implementadas. Nenhuma habilidade nova, fórmula de combate, fórmula de CT, movimento, direção final, IA, objetivos, arma ou mapa foi alterada; a aba Ação do MVP 5C.1/5C.2 funciona como antes (§3.1D/§3.1E).

**Jobs (fundação de dados).** `Assets/Scripts/Core/Jobs.cs` define `JobDefinition` imutável (ID estável, nome, árvore vinculada, habilidades de comando e campos futuros de raça/cultura — raça, cultura e tier são provisórios/nulos) e o catálogo dos quatro Jobs do protótipo — `warrior` (Guerreiro), `archer` (Arqueiro), `apprentice_mage` (Aprendiz de Mago) e `acolyte` (Acólito) — sem subclasse por Job nem hierarquia de herança. Cada Job lista suas habilidades de comando (`warrior.heavy_slash`; `archer.aimed_shot` + `archer.short_volley`; `mage.spark` + `mage.minor_ice`; `acolyte.heal` + `acolyte.protection`) e `Jobs.PermitsCommand` é a autorização central de comando. É um conjunto inicial jogável, **não** o catálogo canônico de 63 Jobs (`Docs/GameDesign/JOB_CATALOG.md`).

**Talentos.** `Assets/Scripts/Core/TalentTrees.cs` define `TalentNodeDefinition` (ID estável, Job dono, nome, descrição, custo, habilidade liberada, pré-requisitos), uma `TalentTreeDefinition` por Job e `TalentProgression`, a fonte única da verdade do acesso: `Unit.JobId`, `Unit.LearnedTalentIds` e `Unit.TalentPoints`, com o conjunto derivado `Unit.AvailableAbilityIds` recalculado por `RefreshAccess` — só entram habilidades de nós aprendidos **e** permitidos pelo Job. Um nó de habilidade ativa usa o próprio ID da habilidade (mapeamento 1:1). Custos **provisórios de playtest**: 1 ponto por nó; os sete nós iniciais não têm pré-requisitos encadeados, então nos Jobs com duas habilidades o jogador escolhe livremente qual aprender primeiro. Não há economia de recompensas nem pontos ganhos em batalha neste MVP.

**Atribuição provisória (fixture de desenvolvimento).** `DevelopmentAbilityFixture.ApplyPlaytestProgression` roda no início da batalha (`Begin`) e no load interno: para as unidades do time 0, atribui um Job por nome (Hero→warrior, Ally→acolyte, Soldier→apprentice_mage, Archer→archer) apenas quando não há Job já persistido no save, concede **1 ponto de talento provisório** (`ProvisionalInitialTalentPoints`) e recalcula o acesso derivado. **Nenhuma habilidade nasce pré-aprendida**: com 1 ponto inicial, cada unidade aprende apenas um nó por enquanto; inimigos continuam sem Job e com ataque básico. O `ApplyPlaytestProgression` é harness de playtest, não regra de progressão — a regra canônica v2.1 continua valendo: aprender é exclusivamente por árvores de talentos, e o painel em meio à batalha **não** estabelece aprendizado produtivo em combate. O caminho legado `DevelopmentAbilityFixture.Apply` (que pré-aprendia os talentos iniciais) permanece somente para harness/testes antigos e não é mais usado pelo sandbox.

**Painel de Talentos (UI provisória).** O menu de comandos ganhou a aba **Talentos** (entre Info e Sistema; `MenuTab.Talent`), com painel mais largo do que o padrão (300 px de largura, altura até 440 px quando couber) e o atalho **B**, que alterna Talentos ↔ Ação e sai da inspeção livre — navegação apenas, sem gasto. Para a unidade da vez o painel mostra: Job e **Pontos de Talento**; um bloco por nó da árvore com nome, estado **[Aprendido] / [Disponível] / [Bloqueado]**, descrição, custo e **pré-requisitos não atendidos** quando houver; e o botão **"Aprender (Custo X)"** para nós ainda não aprendidos (habilitado só com turno do jogador, batalha em andamento e pré-requisitos/pontos atendidos). Aprender chama `BattleSandbox.TryLearnTalent(nodeId)`, que delega ao Core (`TalentProgression.TryLearn`): o Core valida, debita pontos, registra o nó e atualiza o acesso derivado; recusas (duplicado, pontos insuficientes, pré-requisito faltante, talento inválido) mostram o motivo e não alteram estado. **Aprender não consome ação nem movimento e não altera CT.** A confirmação aparece no texto/histórico ("aprendido: restam N ponto(s) de talento") e a habilidade fica imediatamente disponível na página Habilidades da aba Ação e nos atalhos, sujeita às regras de turno/arma/alvo existentes. Painel de desenvolvimento provisório; não substitui a futura tela de gerenciamento de builds.

**Autorização.** `Abilities.HasAccess`, `CanSelect` e `TryExecute` continuam a autoridade do Core: habilidade não aprendida não aparece no menu nem responde a atalho (nenhum atalho libera acesso); habilidade aprendida aparece e só muda de estado por disponibilidade de turno/arma. O ataque básico segue acessível por todos conforme as regras atuais, e a IA continua atacando sem usar habilidades.

**Persistência (snapshot v4).** `BattleSave` grava por unidade `jobId`, `talentPoints` e `learnedTalents` no snapshot versão **4**. O restaurador continua lendo v2 e v3 — unidades legadas voltam sem Job e com 0 pontos e recebem a fixture ao carregar — e valida v4: Job desconhecido, pontos negativos, talentos aprendidos sem Job atribuído ou nós que não existem na árvore do Job são rejeitados em vez de perderem o dado em silêncio. Após o load, `RefreshAccess` recria o conjunto derivado. F5/F9 e save/load livre seguem desabilitados (§3.5); os snapshots internos permanecem infraestrutura para futuros checkpoints condicionais (ROADMAP 5.7), e o estado de progressão sobrevive hoje apenas por meio deles — **não** há progressão entre batalhas implementada.

**Validação (2026-10-19):** Unity **6000.6.3f1**, Test Runner em batch mode, plataforma EditMode: **432 casos, 431 PASS, 1 FAIL preexistente** — o mesmo `DirectionMappingTests.Index_DerivesFromRealYaw_SurvivesFreeCamera` (divergência direcional já registrada nos MVPs 5B/5C/5C.1/5C.2, com `UnitView` e o teste intactos e fora do escopo). Os **34 casos novos** de `Assets/Tests/EditMode/Mvp54JobTalentTests.cs` passaram **34/34**, cobrindo: definições de Job (IDs estáveis/únicos, resolução, habilidades esperadas, rejeição de ID desconhecido); aprendizado (compra válida, pontos debintados, insuficientes, pré-requisitos, duplicado, talento inválido, sem mudança de CT/ação e sem acesso cruzado entre unidades); autorização (não aprendido indisponível no menu/atalho/Core, aprendido disponível, básico e todas as seis outras habilidades funcionam após aprendizado, sem vazamento ao trocar de unidade); persistência (round-trip do estado aprendido, pontos não gastos e não devolvidos, v2/v3 aceitos, nenhum save livre reintroduzido) e regressões (alvo, consumo de ação, duração de status, movimento/CT/facing, IA, vitória/derrota, navegação 5C.1/5C.2, sem aprendizado ou execução duplicados).

**PlayMode pendente (não verificado):** aparência real do painel de Talentos sobre o mapa (largura de 300 px, contraste, textos longos), clique físico do botão "Aprender" e da tecla B, atualização imediata da lista de Habilidades após aprender, e o fluxo completo Job → aprender → executar a habilidade em combate real com mouse/teclado em Proving e Playtest_Passagem, com conferência do Console.

## 3.1G MVP 5D.1 — Progressão Persistente do Grupo, Recompensas de Vitória e Preparação Pré-Batalha (2026-10-19)

Implementado sobre a fundação do §3.1F para fechar o ciclo mínimo **preparar → batalhar → vencer → ganhar pontos → aprender → batalhar novamente com progresso preservado**. Valores de pontos e recompensa são **provisórios** (1 ponto inicial provisório por perfil novo; +1 ponto provisório por vitória) e não estabelecem balance; a economia XP/JP completa continua futura, e a **regra canônica v2.1** não mudou: a recompensa concede apenas pontos — habilidades e Jobs continuam sendo adquiridos exclusivamente por árvores de talentos.

**Identidade estável e registro persistente (Core).** `Assets/Scripts/Core/PartyProgression.cs`: `PartyRoster` define os quatro personagens (`party.hero`, `party.ally`, `party.soldier`, `party.archer`), resolvendo os spawns atuais do mapa (Hero/Ally/Soldier/Archer, time 0) de forma determinística — inimigos nunca resolvem. O registro (`PartyMemberRecord`/`PartyProgressionData`, versão 1) guarda por personagem: ID estável, nome, Job, pontos e talentos aprendidos. Validação estrita (`TryValidate`/`TryParseJson`) rejeita JSON malformado, versão inválida, personagem desconhecido/duplicado, Job inválido, pontos negativos e talentos nulos/duplicados/fora da árvore da análise estática do Job; sanitização (`ValidateAndSanitize`) repara em cópia; carregamento tolerante (`LoadOrDefault`) usa perfil novo em memória e **preserva** o arquivo corrompido no disco, reportando o aviso. `ApplyToUnits` aplica o registro nas unidades do jogador no início da batalha (CharacterId, Job, pontos, talentos + `RefreshAccess`) preservando posição, arma e atributos; `AwardVictoryRewards` concede a recompensa com flag determinística de não-duplicação.

**Storage:** `party_progression.json` em `Application.persistentDataPath`, **separado** do snapshot de batalha (`battle_save.json` — §3.5). Reset de desenvolvimento documentado: botão "Resetar progressão (Dev)" na Preparação (apaga o arquivo e cria o perfil provisório novo).

**Preparação pré-batalha (UI).** Nova página **Preparação / Talentos** nos menus (`GameMenus.Page.Preparation`), aberta por botão homônimo no Menu Principal e no Menu de Pausa (e pelo banner de vitória): toolbar seleciona o membro do grupo; o painel mostra nome, ID estável (`party.hero`…), Job atual (`Guerreiro (warrior)`), Pontos de Talento e, por nó da árvore do Job, estado **[Aprendido]/[Disponível]/[Bloqueado]**, descrição, custo e pré-requisitos não atendidos. O botão **"Aprender (Custo X)"** fica ativo somente quando o Core valida (`PartyProgression.CanLearnTalent`); aprender opera direto no registro persistente — **não consome ação nem CT**, grava no arquivo e, com batalha carregada, reaplica o estado nas unidades em campo — e confirma na tela: `"Talento aprendido: <nome> (restam N ponto(s))."`. Recusas (pontos insuficientes, pré-requisito, duplicado, nó inválido) mostram o motivo e não mudam nada. **MVP 5D.2:** a página continua abrindo pela Pausa, mas durante um combate ativo é **somente-inspeção por default** — a mesma elegibilidade compartilhada da aba Talentos em batalha (`CanPurchaseTalentsInCurrentContext`) desabilita os botões "Aprender" e exibe o motivo na rolagem; compras normais acontecem fora de combate (Menu Principal ou após a batalha concluída), e o controle Dev "Aprendizado em combate (Dev)" libera as compras de teste.

**Recompensa de vitória.** Ao fim da batalha, a avaliação de objetivos continua sendo a autoridade; em **vitória**, cada personagem do grupo que participou recebe +1 ponto provisório (duas instâncias do mesmo personagem contam uma vez; personagem fora da batalha não recebe; inimigos nunca) e a progressão é salva na hora. O resumo aparece no histórico e no banner: `"Vitória! Recompensa provisória: +1 ponto(s) de talento para Hero, Ally. Use Preparação / Talentos no menu para aprender habilidades."`, com botões diretos **"Preparação / Talentos"** e **"Menu Principal"**. Em **derrota** não há resumo falso — apenas "Derrota.". Duplicidade bloqueada em três camadas: flag por instância de batalha (`_victoryRewardGranted`), reavaliações/callbacks repetidos de `CheckOutcome` são inócuos, e carregar qualquer snapshot interno torna a batalha restaurada inelegível a pontos persistentes (limite da ferramenta, ver revisão QA abaixo).

**Início da batalha.** `Begin`/load interno resetam o estado de recompensa, aplicam o registro persistente nas unidades do time 0 (Job, pontos, talentos e acesso derivado) e **depois** rodam a fixture de desenvolvimento do playtest, que hoje preserva o Job/pontos/talentos já persistidos (guard de JobId) e só completa quem não tem — instâncias em batalha nunca perdem a progressão ao trocar de mapa. Saves legados fora do v4 (outro formato) seguem com a semântica do §3.1F.

**Painel de Talentos em batalha é confinado.** A aba Talentos da batalha (§3.1F) passou a ser **somente-inspeção por default** ("Aprendizado normal: Preparação fora de combate (Menu Principal ou após a batalha). Em combate, esta aba e a Preparação da Pausa são somente-inspeção; o controle Dev na aba Sistema libera compras de teste."). O controle de desenvolvimento **"Aprendizado em combate (Dev)"** (toggle na aba Sistema, default desligado) habilita o botão novamente; nesse caso o aprendizado sincroniza e persiste no registro do grupo. O método público `TryLearnTalent(nodeId)` usado por testes continua funcional e igualmente persiste quando há progressão carregada.

**Elegibilidade compartilhada (MVP 5D.2).** `BattleSandbox.IsActiveCombat` (`InBattle && _outcome == BattleOutcome.Ongoing`) e `CanPurchaseTalentsInCurrentContext` são a **única** política de compra: fora do combate ativo (Menu Principal, Preparação pré-batalha, tela de vitória) a compra é permitida; em combate ativo ela é recusada enquanto `AllowInBattleTalentLearning` estiver desligado, com o motivo "Combate em andamento: somente inspeção. Aprenda fora de combate ou ative 'Aprendizado em combate (Dev)' na aba Sistema." A verificação acontece antes de qualquer cópia ou alteração em `TryLearnPartyTalent` e `TryLearnPartyTalentResult`, então a Preparação aberta pela Pausa durante um combate ativo **não** gasta pontos, não aprende talentos, não muta unidades vivas e não grava `party_progression.json`; a aba Talentos usa a mesma checagem no botão e o menu de Preparação recebe o motivo pelo callback `PartyPurchaseBlockReasonRequested`.

**Validação:** suíte `Assets/Tests/EditMode/Mvp541PersistentProgressionTests.cs` cobrindo perfil novo canônico, persistência, validação estrita, isolamento por personagem, recompensas de vitória/derrota, anti-duplicação, snapshots v2–v4 e elegibilidade compartilhada (63/63 PASS após revisão QA + 5D.2; integrada à suíte verde `632/632` EditMode em 2026-11-19).

**Revisão independente de QA (2026-10-19):** compras da Preparação e do controle Dev só são confirmadas após gravar o perfil; falha de escrita não cobra pontos nem concede o talento. A gravação usa temporário exclusivo e substituição atômica; um arquivo existente inválido permanece protegido contra compras e vitórias posteriores, com aviso na Preparação (fazer backup e usar reset Dev para recuperar). Vitória que não pôde ser salva avisa que a recompensa está apenas em memória. Callbacks repetidos preservam também o resumo, e uma nova batalha desliga o controle Dev. O parser rejeita valores fracionários em campos inteiros, JSON ambíguo/incompleto e controles sem escape; recompensa não pode causar overflow de saldo.

**Limite dos snapshots internos após QA:** qualquer batalha restaurada pelo tooling de snapshot fica inelegível a recompensas persistentes, inclusive snapshot anterior à vitória. Os formatos v2/v3/v4 não contêm recibo de recompensa; essa restrição da ferramenta evita duplicação sem inventar checkpoints jogáveis. Repetir o mapa por Jogar/Reiniciar continua concedendo a recompensa normal. Checkpoints condicionais permanecem futuros e exigirão política própria. Este comportamento substitui a proteção limitada a snapshots já vencidos descrita na entrega inicial acima.

## 3.1H MVP 5E — IA Tática com Uso de Habilidades (2026-10-19)

Escopo: a IA do protótipo passa a **usar as habilidades já implementadas** (as sete do MVP 5D e posteriormente as ativas raciais do MVP 6A) além do ataque básico, escolhendo ofensiva, cura e proteção com a mesma autorização do jogador. Nenhuma fórmula de combate, de CT, de movimento, de direção final, de área, de status, de objetivo, de mapa ou de arma foi alterada; o que mudou foi **quem a IA considera elegível e como ela pontua** as jogadas.

**Autorização é a mesma do jogador.** A IA só considera habilidade que o Core autoriza: nó aprendido **e** permitido pelo Job (`Abilities.HasAccess` / `Jobs.PermitsCommand`) e arma compatível (`Abilities.IsWeaponCompatible`). Um inimigo com Job atribuído mas sem talento aprendido continua só com o ataque básico; `DevelopmentAbilityFixture.GrantEnemyLoadout` / `GrantEnemyWarrior` / `GrantEnemyArcher` / `GrantEnemyMage` / `GrantEnemyAcolyte` são a fixture de desenvolvimento que dá aos arquétipos inimigos o Job e os talentos correspondentes, sem criar identidade de grupo, pontos persistentes nem recompensa (inimigos não entram em `party_progression.json` e não recebem pontos de vitória).

**Geometria por origem (sem mover a unidade para avaliar).** `Abilities.CanReachTileFrom`, `CanTargetTileFrom`, `GeometricTilesFrom`, `AreaTargetsFrom` e `PreviewFrom` aceitam um **tile de origem** explícito, então a IA avalia "o que eu poderia fazer a partir de cada tile onde eu poderia terminar o movimento" sem teleportar a unidade. As regras continuam as mesmas do menu do jogador: alcance mínimo/máximo da arma ou da habilidade, alcance vertical (arma 1, magias 3, arco 99), linha de visão para arco e magias, e `EffectiveDefense` / `EffectiveMove` já corrigidos por status.

**Pontuação (trade-offs).** A escolha ordena as jogadas por pontuação e desconta o custo de caminhada (`1,5 × passos`):
- **Ofensiva física** (básico, Corte Pesado, Tiro Mirado): valor esperado `chance de acerto × dano médio` (já contando ângulo, altura e crítico) com o dano limitado ao HP restante; abater o alvo soma um bônus fixo **multiplicado pela chance de acerto** — assim o Corte Pesado (135% de dano, −10 pp de acerto) só é preferido quando o abate é provável ou o dano esperado realmente sobe, e o básico vence quando já mata com mais confiabilidade (ex.: 72% vs 62%).
- **Chuva Curta** (área Cruz 1): soma o valor esperado de cada vítima na cruz, sem contar a mesma vítima duas vezes, e soma um bônus por **duas ou mais** vítimas; continua exigindo linha de visão até o centro escolhido.
- **Faísca** (dano fixo, ignora Defesa) e **Gelo Menor**: o abate soma o mesmo bônus fixo; o Gelo Menor ganha um modesto bônus de status quando o alvo sobrevive, não está já congelado e é móvel/atacável a distância no momento.
- **Cura**: só em aliado ferido (`HP < máximo`), priorizando os mais debilitados por falta proporcional de HP e urgência quando o HP está muito baixo.
- **Proteção**: só em aliado ainda **sem** o status (nunca reaplica nem empilha), com leve preferência por quem está perto do inimigo e por unidades-chave.
- **Gelo Menor já ativo no alvo** torna a reaplicação redundante: a Faísca passa à frente. Pelo mesmo motivo, um alvo abatível por qualquer das duas mantém a Faísca (mesmo abate, mais dano e sem gastar o status).
- **Alvos mágicos**: a Faísca não é reduzida por `EffectiveDefense`/Proteção, então a IA prefere magia contra alvos protegidos quando o corpo a corpo perde dano.
- **Sem alvo atingível**: mantém a doutrina anterior — avança até o tile alcançável mais próximo do inimigo mais próximo (distância real de caminho, contornando água e paredes) e termina virado para ele; **nunca** mira aliados.

**Execução.** `SimpleAi.PlanTurn` monta o plano (`AiPlanKind.Attack` com `AbilityId`/`TargetTile`, ou `Approach`/`Idle`) e `SimpleAi.TryExecutePlan` executa: caminha pelo caminho planejado (respeitando os custos e a direção final), executa **uma única** habilidade aprendida (ou uma única resolução de ataque básico quando a habilidade é recusada na hora, ex.: alvo saiu de alcance/não autorizada) e encerra o turno pelas regras de CT do §3.2. Um ataque físico consome um único sorteio de acerto por turno; uma magia com status aplica **uma** instância, com as duas ativações futuras do §3.1C.

**Depuração.** Com o overlay de desempenho ligado (F3), a decisão da IA mostra o motivo, o tempo de cálculo e as melhores opções avaliadas, agora com a **habilidade** e o **tile alvo** de cada opção.

**Validação (2026-10-19):** os **32 casos** de `Assets/Tests/EditMode/Mvp55AbilityAiTests.cs` (um por requisito, 01–32) executam o **Core real** com `hitRoll`/`critRoll` injetados (zero aleatoriedade) e passam **32/32**, cobrindo autorização/acesso, escolha ofensiva, suporte, status/posicionamento e regressões globais.

**Limitações conhecidas.** A IA não é uma doutrina completa: não avalia risco/contra-ataque, não foge, não usa habilidade de utilidade além de cura/proteção, não escolhe a *melhor* ordem entre mover e agir além do que a pontuação indica, e mantém o horizonte de um turno (sem planejar dois turnos). A IA também não é persistida em save: o plano é recalculado a cada turno. Comportamento de área sobre paredes: a Chuva Curta valida linha de visão até o **centro** apontado; se o centro for o próprio tile de uma parede, a área ainda pode salpicar o tile atrás dela (regra de área do §3.1C, não uma exceção da IA). Nada disso é regressão das regras existentes.

**PlayMode pendente (não verificado):** iniciar **Jogar: Playtest_IA_Habilidades** (`Assets/Resources/Maps/Playtest_IA_Habilidades.asset`, que traz `Enemy Warrior`, `Enemy Archer`, `Enemy Mage` e `Enemy Acolyte` pré-autorizados) e acompanhar turnos de IA usando habilidades (corte, tiro, chuva, magias, cura e proteção), conferir a pausa e o overlay F3 com a habilidade/tile alvo, verificar em `Proving` e `Playtest_Passagem` que inimigos sem talento continuam só no básico, e conferir o Console limpo.

## 3.1I MVP 5F — Troca de Job, Memória de Talentos Multi-Job e Primeiras Builds Jogáveis (2026-10-19)

Escopo: fechar o ciclo **escolher Job → aprender talentos de Jobs diferentes → trocar de Job fora de combate → voltar e reencontrar o que já foi aprendido**, sem alterar combate, CT, movimento, direção final, área, status, objetivos, mapas, IA ou a economia de pontos. A regra canônica v2.1 continua intacta: **todo talento é aprendido exclusivamente pela árvore do Job ativo**; trocar de Job não ensina, não desbloqueia e não concede nada de graça.

**Os quatro Jobs do protótipo.** O catálogo jogável continua sendo `warrior` (Guerreiro — dano físico corpo a corpo; habilidades físicas exigem Espada ou Machado), `archer` (Arqueiro — ataque à distância e área; habilidades exigem Arco), `apprentice_mage` (Aprendiz de Mago — magia ofensiva e controle à distância; magias não dependem da arma) e `acolyte` (Acólito — suporte, cura e proteção; habilidades não dependem da arma). `JobDefinition.RoleSummary` e `WeaponRequirementSummary` expõem esses resumos para a UI. O conjunto **provisório de desenvolvimento** habilitado para troca (`DevelopmentAbilityFixture.PrototypeEligibleJobIds`) é exatamente esses quatro IDs; Job desconhecido ou fora da pool é recusado pelo Core. Não é o catálogo canônico de 63 Jobs (`Docs/GameDesign/JOB_CATALOG.md`).

**Talento aprendido × habilidade executável.** A memória é multi-Job: `Unit.LearnedTalentIds` (e `PartyMemberRecord.learnedTalents` no registro persistente) guarda **todos** os nós aprendidos pelo personagem, de qualquer Job. O conjunto `Unit.AvailableAbilityIds` é **derivado** e recalculado por `TalentProgression.RefreshAccess`: só entram habilidades de nós presentes na memória **e** pertencentes à árvore do `JobId` **ativo** e permitidas por `Jobs.PermitsCommand`. Assim, um Guerreiro que aprendeu Corte Pesado e depois vira Mago mantém `warrior.heavy_slash` na memória, mas `Abilities.HasAccess` devolve `false` enquanto o Job guerreiro estiver inativo; ao voltar, a habilidade reaparece sem novo gasto. Trocar de Job **nunca** apaga, limpa ou sobrescreve talentos, **nunca** concede habilidade, **nunca** consome, devolve ou duplica pontos de talento e **nunca** altera CT, ação ou movimento.

**Troca de Job (Core).** `TalentProgression.CanSwitchJob`/`TrySwitchJob` (unidade) e `PartyProgression.CanSwitchJob`/`TrySwitchJob` (registro do grupo) são a autoridade. Regras: unidade nula ou personagem fora do grupo é recusado; **inimigos nunca trocam de Job**; ID nulo/vazio/desconhecido é recusado; a pool elegível é `eligibleJobIds` explícita ou `PrototypeEligibleJobIds`; trocar para o **mesmo Job** é válido e idempotente (preserva pontos e memória e apenas recalcula o acesso). O registro muda somente `member.jobId`; a unidade muda somente `JobId` + conjunto derivado. A UI chama primeiro a validação e só depois a troca, portanto uma recusa nunca deixa estado parcial.

**Preparação: inspecionar ≠ confirmar.** Na página **Preparação / Talentos**, `SelectMember` escolhe o membro e sincroniza o Job inspecionado com o Job ativo; `InspectJob` **apenas** troca o Job exibido — não chama a troca, não grava arquivo e não muta o membro. O botão de confirmação (`ConfirmJobSwitch`) é o único caminho que solicita a troca; o painel mostra o resumo do personagem (nome, Job ativo, papel, pontos, habilidades ativas, talentos aprendidos em outros Jobs e exigência de arma), os quatro Jobs com estado **[Ativo] / [Disponível] / [Indisponível]**, os detalhes do Job inspecionado e o impacto da troca. A confirmação fica desabilitada **durante combate ativo**, para Job inelegível e para o Job já ativo. O botão só confirma depois que o `BattleSandbox` grava o registro com sucesso; falha de escrita aborta a troca e não altera memória nem unidades em campo.

**Bloqueio em combate ativo.** `BattleSandbox.CanSwitchJobInCurrentContext` permite a troca somente fora de combate ativo (Menu Principal ou após o término da batalha). **Nem Pausa → Preparação, nem a aba Talentos em batalha, nem o controle Dev "Aprendizado em combate (Dev)"** liberam troca de Job: o controle Dev continua valendo apenas para aprender talentos. A tentativa mostra o motivo "Combate em andamento: não é permitido trocar de Job durante a batalha." e não grava nada.

**Armas de treino (somente desenvolvimento).** Como as habilidades do novo Job podem exigir outra categoria de arma, `DevelopmentAbilityFixture.IsWeaponCompatibleWithJob` / `ResolveTrainingWeaponForJob` / `ApplyTrainingWeaponIfNeeded` / `ApplyTrainingWeaponsToParty` equipam uma **arma de treino** apenas em unidades do time do jogador cujo Job ativo exige categoria diferente: preserva arma já compatível, troca para `Weapons.Sword` no Guerreiro e `Weapons.Bow` no Arqueiro, e **nunca** altera inimigos. O `BattleSandbox.Begin` aplica o lote depois da progressão de playtest, e a troca pós-batalha reaplica a arma de treino nas unidades em campo. Não há inventário, item permanente, compra ou economia de equipamento: é um facilitador de playtest e não uma regra de progressão. **Visual:** unidades com o perfil `OrcWarrior` alternam o clipe de ataque (`AttackSwordA`/`AttackSwordB`/`AttackAxe`/`AttackUnarmed`) conforme a arma equipada; unidades humanas ainda usam o placeholder procedural sem sprite por Job ou overlay dinâmico de arma.

**Persistência e validação multi-Job.** `party_progression.json` continua na versão **1** e o snapshot de batalha na versão **4**. A validação do grupo aceita talentos de **qualquer** árvore de Job válida (`TalentTrees.FindNode(nodeId) != null` e `Jobs.Get(node.JobId) != null`), rejeitando IDs nulos, vazios, duplicados ou desconhecidos (por exemplo `"unknown.talent"`); a sanitização descarta o nó inválido com aviso em cópia, sem destruir o arquivo original. No snapshot, unidades do jogador podem carregar talentos de Jobs inativos; IDs desconhecidos, duplicados, pontos negativos, Job inválido e talento fora da árvore em **inimigo** continuam rejeitados. Leitura de saves v2/v3 permanece compatível (sem campos de progressão, defaults seguros). F5/F9 e save/load livre continuam desabilitados (§3.5).

**Fluxo PlayMode combinado MVP 5E + 5F.** `Menu Principal → Preparação / Talentos → (selecionar membro) Inspecionar Job → Confirmar troca → Aprender talento do novo Job → Jogar: Playtest_IA_Habilidades`. No playtest, confirmar que a habilidade do Job ativo aparece em Ações → Habilidades e executa, que a habilidade do Job anterior **não** aparece nem responde a atalho, que a arma de treino corresponde ao Job e que a IA inimiga do MVP 5E continua usando as sete habilidades. Voltar à Preparação após a batalha, trocar de novo e confirmar que os talentos aprendidos em Jobs anteriores continuam listados como inativos e reativam ao voltar ao Job de origem. Conferir o Console limpo. A aparência do painel, o clique real e a persistência após fechar/reabrir a aplicação continuam **pendentes de verificação manual**.

**Validação:** os **50 casos** de `Assets/Tests/EditMode/Mvp56JobSwitchingTests.cs` (um por requisito, 01–50) passam **50/50**, cobrindo troca válida/inválida/inelegível/mesmo Job, bloqueio em combate e Pausa, inspeção sem equipar, memória multi-Job, autorização pelo Job ativo, compra na árvore do novo Job, armas de treino, persistência/sanitização, snapshots v2/v3/v4, recompensa de vitória, regressão das sete habilidades/IA/menus/CT/status/objetivos e ausência de save/load manual.

**Ainda não implementado neste MVP.** Catálogo completo de 63 Jobs; regras finais de desbloqueio de Job (JobLevel, pré-requisitos canônicos, Jobs avançados/secretos); Subjob e slots secundários de comando; slots de passiva, reação e movimento; árvores raciais; curvas finais de JP/XP e custos canônicos; inventário/equipamento permanente e economia de armas; sprites ou animações por Job; e qualquer tela definitiva de gerenciamento de builds. A troca é limitada à pool provisória dos quatro Jobs básicos.

## 3.1J MVP 5F.1 — desfazer movimento confiável via Backspace e dica contextual (2026-10-22)

Escopo: correção focada de usabilidade sobre o desfazer do MVP 5C.2. Nenhuma regra de Core mudou (CT, dano, movimento, direção final, economia de ações, IA, objetivos); o botão visível de desfazer **continua ausente** de todas as páginas.

**Causa raiz confirmada.** O atalho já estava registrado e funcional em todos os estados jogáveis do turno do jogador (`Keyboard.current.backspaceKey.wasPressedThisFrame` em `Update` → `HandleKeys` → `UndoMove`, Input System com `activeInputHandler` = novo): a gravação (02:32–02:49) mostra "Mov: usado / Ação: livre", mas não prova que a tecla falhou. O problema real era triplo: (1) a dica do atalho era pouco visível — um anexo pequeno na barra inferior apenas nos modos Comandos/Mover, ausente na inspeção livre e na mira; (2) a Presentation não recusava explicitamente turno da IA/batalha encerrada (só `_busy` cobria a janela da animação); (3) Backspace sem elegibilidade falhava **em silêncio**, parecendo que o atalho não funcionava.

**Comportamento final (Presentation).** `BattleSandbox.UndoMove` agora: recusa em silêncio fora do combate ativo do jogador (turno da IA, vitória/derrota, sem batalha) e durante animação (`_busy`); explica na **barra de mensagens** (nunca no histórico — sem inundação em pressionadas repetidas) quando não há o que desfazer ("Nada a desfazer: a unidade ainda não se moveu neste turno.") ou quando a ação já foi usada ("Ação já usada: o movimento não pode mais ser desfeito."); no sucesso, o fluxo é o mesmo do 5C.2 (posição, direção e orçamento devolvidos pelo Core, `Place`/`SetFacing` imediatos, modo Mover reaberto com alcance recalculado).

**Condições de desfazer legal (autoritativas do Core — `TurnManager.CanUndoMove`).** Unidade do jogador da vez, combate em andamento, **já se moveu** no turno e **ainda não agiu**. Navegação de menus (submenus Ações/Habilidades, inspeção livre, mira de ataque, escolha de direção pendente) **não** destrói a elegibilidade — trocar de página não é ação de jogo. Recusas seguras: sem movimento, ação já consumida (inclui Atacar→Mover: a ação gasta torna o movimento irreversível — regra preservada), turno encerrado, turno de outra unidade/IA, vitória/derrota processada, tile inicial ocupado, animação em curso. Undo não devolve ação consumida, não altera CT/TurnCount/direção travada e não é rollback geral de batalha. Um toque físico executa no máximo um undo (`wasPressedThisFrame`); segurar a tecla não repete o efeito.

**Dica contextual.** Quando (e só quando) o desfazer está legalmente disponível, a linha compacta **"Backspace — Desfazer movimento"** aparece: (a) na área de comandos, logo abaixo de "Mov/Ação" (elegibilidade do Core + turno do jogador + nada em execução); (b) na barra inferior de mensagens, anexada à dica do modo atual (Comandos, Inspeção livre, Mira de ataque sem alvo sob o cursor, Escolha de direção, Mover). As duas usam a **mesma** condição — `TurnManager.CanUndoMove` com turno do jogador, combate em andamento e nada em execução (`_busy`) —, então a dica nunca anuncia um atalho que seria recusado. Some imediatamente ao perder a elegibilidade; não aparece no turno da IA nem em batalha encerrada; não é clicável; a legenda de ajuda da aba Sistema permanece estática. Backspace segue distinto de Esc/Voltar (navegação e cancelamento de mira).

**Revisão independente (QA).** A revisão de QA encontrou um desvio de consistência de severidade baixa e o corrigiu no ciclo seguinte: a barra de mensagens verificava só `CanUndoMove`, enquanto o menu também exigia `!_busy` — durante a animação do movimento o Core já marcou `HasMoved`, e a barra anunciaria o atalho embora `UndoMove` recusasse. A condição foi unificada e o caso ganhou teste próprio (item (e) de `Hint_MessageBarShowsBackspaceHintOnlyWhenEligible`).

**Validação (2026-10-22):** Unity **6000.6.3f1**, Test Runner em batch mode (`-batchmode -nographics -runTests -testPlatform EditMode`) em **cópia isolada** do projeto (o Editor do projeto real permanecia aberto): **589 casos, 588 PASS, 1 FAIL preexistente** (`DirectionMappingTests.Index_DerivesFromRealYaw_SurvivesFreeCamera`, empate d=90°, registrado desde o MVP 5B, fora do escopo). Baseline pré-5F.1 confirmado no mesmo ambiente: 577 casos/576 PASS com a mesma falha. Os **12 casos novos** de `Assets/Tests/EditMode/Mvp5F1UndoReliabilityTests.cs` passaram **12/12** após a correção do QA: elegibilidade através de navegação (submenu, inspeção, mira de ataque), recusa no turno da IA e com batalha encerrada, mensagens de recusa, duplo undo rejeitado, CT/TurnCount/Facing intactos, ocupação restaurada com novo movimento possível, dica por modo (aparece/some, inclusive durante a animação) e ausência do comando nas páginas do menu. Duas asserções legadas de `Mvp52AutoMenuReturnTests` (Movement_20/21), que codificavam a falha silenciosa antiga, foram atualizadas para exigir as novas mensagens.

**Flakiness preexistente (separada do 5F.1).** `Mvp54JobTalentTests` contém testes que dependem de `Random.value` para uma habilidade com **90% de acerto** (`warrior.heavy_slash`, `HitModifier −0,10` aplicado sobre precisão 1,0) e assertam dano causado: 4 execuções da classe no mesmo ambiente deram 2 falhas em testes **diferentes** (`Requirement19`, `Requirement28`) e 2 execuções limpas, com o mesmo código de combate. Não é regressão do 5F.1 e não foi alterada nesta tarefa; a correção indicada é fixar as rolagens (ou o seed) no harness desses testes.

**PlayMode pendente (não verificado):** a tecla Backspace física, o desenho real do IMGUI (linha da dica na área de comandos e na barra), o som de undo e o retorno visual imediato na janela do jogo. Procedimento manual mínimo no mapa **Playtest_IA_Habilidades**: (1) iniciar o turno de uma unidade do jogador; (2) mover sem atacar; (3) conferir "Mov: usado / Ação: livre"; (4) conferir a linha "Backspace — Desfazer movimento" na área de comandos; (5) pressionar Backspace; (6) confirmar o retorno ao tile de origem (posição lógica e sprite); (7) mover para outro destino; (8) executar uma ação ofensiva; (9) conferir que a dica sumiu e que Backspace agora explica "Ação já usada"; (10) deixar os próximos turnos (inclusive da IA) correrem normalmente. Teste adicional com terreno elevado/obstáculo: desfazer um movimento que venceu desnível e verificar ocupação, sprite e overlays.

## 3.1K Refinamentos Sistêmicos, Conforto de Batalha, HUD Contextual e Map Editor (2026-11-18)

Escopo: passe transversal de correções técnicas, qualidade de vida em batalhas longas (ROADMAP 1.3, 1.10, 1.11, 5.8, 5.9, 9.1, 12.3, 12.11) e fechamento das falhas/flakiness preexistentes de EditMode, preservando integralmente a regra canônica v2.1, os 4 Jobs e as 7 habilidades do protótipo, fórmulas de combate/CT e a política de save 5A.4.

- **Knockback com dano de queda em HP (`Knockback.Apply`):** resolve a trajetória, move a unidade no mapa, aplica `FallDamage` usando `Unit.MaxHp` real e, se o dano zerar o HP, remove a unidade do `BattleMap` e do `TurnManager`. O atalho de teste `K` no sandbox agora aplica o dano real, exibe número flutuante de queda e avalia vitória/derrota.
- **Objetivos por turnos, Resumo Tático e Alertas (`BattleObjectives`):** novo objetivo `VictoryType.SurviveTurns` (`targetTurns`) e limite opcional `maxTurns` (exceder o turno-limite sem vencer causa derrota), expostos em `MapData` e no popup **Objetivos** do Map Editor. `BuildSummary` e `GetTacticalAlerts` alimentam o painel superior compacto (alternável por **O** ou em Opções), exibindo turno, contagem de vivos, condições de vitória/derrota e alertas prioritários (unidade-chave aliada com HP ≤ 35%, contagem regressiva de turnos, líder inimigo enfraquecido ou último inimigo restante).
- **Posicionamento da IA na aproximação (`SimpleAi.PlanApproach`):** usa `EffectiveMovement` e, em empate de distância restante de caminho até o inimigo mais próximo, prefere destinos mais elevados antes de desempatar pelo menor custo próprio.
- **HUD escalável e rótulos sem sobreposição (`GameSettings.UnitLabelMode`, `TargetingOverlays`):** três modos persistentes (**Todos**, **Contextual** — ativa, apontada/fixada, unidade-chave `★`, ferida ou com status — e **Ocultos**, alternáveis por **U** ou em Opções), com afastamento vertical automático quando unidades adjacentes projetam rótulos sobrepostos na tela, sombra de leitura, cor de alerta em HP crítico e tags compactas `[+Def]` / `[-Mov]`.
- **Inspeção, câmera e navegação:** os painéis **Info** e **Inspeção** agora exibem o **Job equipado** e as **habilidades ativas** da unidade (aliada ou inimiga); a fila expandida mostra HP e `★`; **Tab** (e botão na aba Sistema) reacopla a câmera à unidade da vez após mover com WASD; a tela de **Derrota** ganhou botões diretos (**Reiniciar [R]**, **Preparação / Talentos**, **Menu Principal**); o Menu Principal sinaliza pontos de talento disponíveis no botão de Preparação.
- **Map Editor (`MapEditorWindow`, `BattleMap.FloodFill`):** nova ferramenta **Balde** (preenchimento contíguo por tipo e altura com suporte a Undo), indicador de validação rápida na barra inferior e botão **▶ Testar** (salva e abre o mapa diretamente em PlayMode via `SessionState`).
- **Correções técnicas e suíte 100% verde:** corrigida a assimetria de arredondamento bancário em `UnitView.DirectionIndex` (`CeilToInt(Repeat(d, 360) / 90) & 3`, fechando a falha preexistente de `DirectionMappingTests`), eliminada a flakiness aleatória em `Mvp54JobTalentTests` e `Mvp52AutoMenuReturnTests`, incluída aplicação de armas de treino em `BattleSandbox.LoadGame`, corrigida a cor/prévia da dica de `Proteção` em `ModeText()` e removido o aviso de obsolescência `CS0618` (`FindAnyObjectByType`). **Validação Unity 6000.6.3f1 EditMode batch:** **599 casos, 599 PASS, 0 FAIL, 0 skipped, 0 warnings**.

## 3.1L MVP 6A — Terrenos táticos, BasicAttack unificado, Subjob, JobLevel/JobUnlockRule e Raças (2026-11-18)

Escopo: avanço dos marcos de sistemas em `ROADMAP.md` (`1.8`, `2.3`, `2.4`, `2.5`, `2.6`, `3.1`, `3.2`, `3.3`, `3.4`, `3.6`) sem integração de novos assets artísticos/sonoros e sem conteúdo narrativo, preservando 100% da regra canônica v2.1.

- **Terrenos e efeitos (`ROADMAP 1.8`):** além de Chão, Lama e Água, o grid implementa **Cobertura** (`A`–`J`: +15 pp evasão base antes do fator de ângulo — anulável pelas costas), **Gelo** (`k`–`t`: −10 pp evasão base e deslizamento contínuo em `Knockback.Resolve` sem consumir força extra) e **Fogo** (`K`–`T`: `10%` do `MaxHp` de dano ao encerrar o turno sobre o tile via `BattleMap.ApplyEndOfTurnTerrain`, removendo derrotados). A IA penaliza encerrar turnos em Fogo (`-18` score; `+4` distância virtual em aproximação) e valoriza Cobertura (`+3`). O Map Editor ganhou pincéis `Cob.`, `Gelo` e `Fogo`, e o mapa `Playtest_Terrenos_Builds.asset` reúne todos os terrenos em campo.
- **Ataque básico como `AbilityDefinition` (`ROADMAP 2.3`):** `Abilities.BasicAttack` (`id: "common.basic_attack"`, `IsInnate = true`) unifica geometria, alvos, prévia, execução física e ataque ao vazio entre `Abilities`, `TargetingPreview`, `SimpleAi` e `BattleSandbox`, mantendo `Abilities.All` com as 7 habilidades aprendíveis de Job e paridade 1:1 com `Combat`.
- **Subjob, Slots, `JobLevel` (1–5) e `JobUnlockRule` (`ROADMAP 2.4 / 2.5 / 3.6`):** unidades e membros persistentes possuem `SubJobId` (comando secundário) e slots `ReactionTalentId` / `SupportTalentId` / `MovementTalentId` (`TalentSlotKind`). O Subjob é configurado na Preparação fora de combate, libera somente comandos **já aprendidos** na árvore secundária (nunca passivas nem nós não aprendidos), limpa automaticamente se o Job principal trocar para o mesmo Job, exibe `[Sub]` no menu de Habilidades e respeita compatibilidade de arma. `GetJobLevel` calcula proficiência `1–5` pelos pontos investidos no Job; `JobUnlockRule` avalia pré-requisitos puros de progressão (níveis de Job, talentos aprendidos, `BodyPlan` e `UniqueOwnerCharacterId`) e `JobAffinityRule` limita descontos de afinidade a `20%` (custo mínimo `1`).
- **Fundação de Raças e as 2 primeiras Raças jogáveis (`ROADMAP 3.1 / 3.2`, `Assets/Scripts/Core/Races.cs`):** arquitetura orientada a dados sem subclasses por raça, com **Humano** (`human` — traço inato condicional *Adaptabilidade Tática*: `+5 pp` acerto e `+5 pp` crítico em ataques de flanco `Side`/`Back`; ativa aprendível na árvore racial `human.improvisation` **Improvisação**: autocast alcance 0, recupera até `15 HP` e aplica `Proteção`) e **Orc** (`orc` — traço inato condicional *Fúria Crescente*: `+20%` dano físico quando `HP <= 50% MaxHp`; ativa aprendível na árvore racial `orc.frenzy` **Frenesi**: autocast alcance 0, aplica `status.frenzy` com `Força +4` e `Defesa −2` por **3 ativações futuras**, com IA calibrada para ativá-lo na aproximação a `2..5` tiles). Em batalha, habilidades raciais aprendidas aparecem em `Habilidades >` com `[Racial]`, exibem tag `[+For/-Def]` nos rótulos e feedback dedicado em `BattleFeedback`, e respondem ao atalho **J** (suporte sem trava de direção). `party_progression.json` v1 e `BattleSnapshot` v4 persistem Subjob, Raça e talentos raciais sem quebrar saves legados.
- **Integração do `OrcWarrior`, Cenário HD-2D e Ferramentas de Playtest (2026-11-19):** qualquer unidade com `RaceId == "orc"` (incluindo membros do grupo convertidos na Preparação) ou spawn Orc usa o perfil visual oficial da Character Factory `OrcWarrior` (`291` sprites em `Resources/Characters/OrcWarrior/`, `FullRect` + Custom Pivot em `groundY` sem pulo entre `128×128` e `256×256`, `durationsMs` por quadro, `Walk` `16f`/`8f`, `Defeat` travado no quadro `04`, seletor de arma `SwordA`/`SwordB`/`Axe`/`Unarmed` via **`[F6]`** ou aba **Sistema**). O antigo piloto rudimentar `WarriorPilot` foi removido do projeto; unidades sem perfil oficial da fábrica mantêm o placeholder procedural limpo. `MapView` renderiza colunas 3D HD-2D com 16 texturas pixel art `FilterMode.Point` + adereços sem colisor (`Resources/Environment/ProvingGrounds/`). Para fluidez de teste, a Preparação e a aba Sistema oferecem **Liberar Kit de Teste (Dev)** (`+6` pts Job / `+2` pts Raciais), e **Opções / Sistema / `[F7]`** expõem o **Jukebox** das 13 faixas da OST Vol. 1. **Validação Unity 6000.6.3f1 batch:** **`632/632` EditMode PASS + `2/2` PlayMode PASS**.

## 3.2 Turnos (CT)

- Estilo FFT: cada unidade tem **CT** (começa em 0) e **Velocidade**. A cada tick todas somam a Velocidade ao CT; quem chega a **100** joga. Se várias estão prontas, joga a de maior CT (empate: a que vem antes na lista).
- No turno, a unidade tem **1 movimento** e **1 ação** (ataque ou habilidade), em qualquer ordem, e pode encerrar o turno a qualquer momento.
- **Direção final (MVP 5A.2, corrigida no MVP 5C.1 — §3.1D):** Mover → Atacar trava a direção para o alvo e encerra após o feedback; **toda outra combinação abre a escolha manual e aguarda confirmação** — Atacar → Mover (depois do movimento), **Atacar → Esperar**, Só atacar, Só mover e Só esperar. Atacar não encerra automaticamente enquanto movimento está livre. A direção manual confirmada prevalece sobre o último passo. **Substitui** a regra anterior de travar a direção após qualquer ataque e a proposta de escolha manual após todo ataque; o MVP 5C.1 corrige o caso **Atacar → Esperar sem ter movido**, que antes encerrava mantendo a direção do golpe.
- Quando ambos os recursos foram usados e a direção está destravada, a escolha abre sozinha. Cancelar uma escolha antecipada só retorna aos recursos ainda livres; após Atacar → Mover, Esc abre pausa e a confirmação continua obrigatória. Recolher/reabrir o painel não devolve recursos. Confirmação manual valida o turno esperado e encerra uma única vez. IA continua encerrando automaticamente.
- **CT ao fim do turno:** `max(0, 60 − 20 se moveu − 40 se agiu)`. Quem só espera volta rápido (60); quem move e age recomeça do zero.
- A fila mostra os próximos 8 turnos, supondo que cada unidade mova e aja no turno dela.
- Ainda não há lentidão/pressa, nem ações com tempo de conjuração.

**Validação MVP 5A.2 (2026-10-12):** 193 casos Core passaram (0 falhas) no runner externo .NET 8 por reflexão NUnit; Core/Presentation compilados com Roslyn e referências do projeto, avisos anteriores CS0618/CS1701. Cobertura inclui as duas ordens para básico/Corte Pesado e erros, só ataque, só mover/esperar, caminho equivalente de ataque vazio, confirmação repetida/inválida, orçamento e CT, save v2 nas duas ordens e legado, encerramento automático da IA. Não equivale ao Unity Test Runner; entrada real, corrotinas, animações e Console aguardam PlayMode.

**Checklist PlayMode MVP 5A.2 (pendente do criador):** usar batalha que não termine com o golpe; testar com F e H: (1) mover e atacar — encerrar após feedback virado para o alvo, sem escolha; (2) atacar e mover — aguardar escolha, confirmar direção diferente do último passo, encerrar uma vez; (3) atacar e Espaço — manter direção do ataque; (4) só mover e Espaço e (5) só Espaço — escolher direção. Repetir erros e ataque básico contra vazio válido nas duas ordens. Durante escolha antecipada, Esc deve retornar apenas aos recursos livres; depois de atacar e mover, Esc pausa sem devolver recursos. Recolher/reabrir não altera flags nem confirma alvo. F5/F9 foram removidos no MVP 5A.4; regressão de snapshots permanece interna. Conferir IA sem prompts, CT, direção visual após confirmação, vitória/derrota e ausência de novos erros no Console.

---

## 3.3 IA mínima

- O jogador controla o **time 0**; todos os outros times são controlados pela IA. Cada turno da IA tem uma pequena pausa para dar para acompanhar.
- No turno, a IA olha todos os tiles onde poderia terminar o movimento e, de cada um, tudo o que poderia fazer dali:
  - **Ataque básico e habilidades** (MVP 5E, §3.1H): a IA considera as habilidades que o Core autoriza para a unidade (talento aprendido + Job + arma compatível), usando a mesma geometria por origem do menu do jogador (alcance, alcance vertical, linha de visão, área).
  - **Se pode atacar:** escolhe a jogada de maior pontuação — `chance de acerto × dano médio` (contando ângulo e crítico, então prefere flanco e costas), com o abate valendo muito mais e multiplicado pela chance de acerto; a área da Chuva Curta soma as vítimas na cruz (sem contar duas vezes); a Faísca ignora Defesa. Desconta o custo de caminhada. Em empate, o caminho mais curto. Move, executa **uma** jogada e termina virado para o alvo. Arqueiros se posicionam a 2 a 6 tiles (mais longe em terreno alto) com linha de visão.
  - **Se não pode:** avança até o tile alcançável mais próximo do inimigo mais próximo (distância real de caminho, contornando água e paredes; em empate de distância, prefere terreno mais elevado) e termina virado para ele.
- **Suporte (MVP 5E, §3.1H):** a IA também usa **Cura** em aliados feridos (priorizando os mais debilitados) e **Proteção** em aliados ainda sem o status (nunca reaplica). Aliados **nunca** são alvo de habilidade ofensiva.
- Ainda não considera risco/contra-ataque, fuga, objetivos nem doutrinas; o horizonte é de um turno e o plano é recalculado a cada turno (não é salvo).
- Em batalhas grandes, o cálculo de "para onde avançar" só olha os **8 inimigos mais próximos** em linha reta.
- **Depuração:** com o overlay de desempenho ligado (F3), aparece a decisão da IA no turno mais recente: resumo do motivo, tempo de cálculo e as melhores opções avaliadas (alvo, tile, **habilidade**, pontuação e custo). O comportamento fica atrás da interface `IAiBehavior`, para doutrinas diferentes entrarem depois.

## 3.4 Objetivos de vitória e derrota

- Configurados por mapa (`MapData`). A **derrota** vale primeiro se as duas condições acontecerem juntas.

| Vitória | Regra |
|---|---|
| `DefeatAllEnemies` | Derrotar todos os inimigos |
| `DefeatKeyEnemies` | Derrotar as unidades-chave inimigas (sem nenhuma marcada, vale todos) |
| `SurviveTurns` | Resistir por `targetTurns` turnos (eliminar todos os inimigos antes também vence; `targetTurns <= 0` cai em `DefeatAllEnemies`) |

| Derrota | Regra |
|---|---|
| `AllPlayerUnitsDown` | Todas as unidades do jogador derrotadas |
| `KeyPlayerUnitDown` | Todas as unidades-chave do jogador derrotadas (sem nenhuma marcada, vale todas) |
| Limite `maxTurns > 0` | Não alcançar a vitória até o término do turno `maxTurns` |

- Mapa de teste: vencer derrotando todos os inimigos; perder se o Hero (unidade-chave) cair.
- No topo da tela (atalho **O**), um resumo compacto mostra turno, aliados/inimigos vivos, objetivos e alertas táticos prioritários.
- Ao terminar, aparece VITÓRIA ou DERROTA com botões diretos para **Reiniciar [R]**, **Preparação / Talentos** e **Menu Principal**; **R** reinicia a batalha; Esc abre pausa.

## 3.5 Política de save em batalha — MVP 5A.4

- **Save/load manual livre desabilitado no gameplay normal.** F5/F9 não executam saves nem loads; não há Salvar/Carregar na aba Sistema ou na pausa, Continuar save no menu principal ou load na tela de resultado. Continuar na pausa apenas retoma o jogo pausado.
- Não há checkpoints implementados. Batalhas específicas poderão permitir checkpoints mediante condições definidas pelo criador futuramente; não é uma proibição permanente de salvar durante batalhas.
- `BattleSave.Capture/Restore`, `BattleSnapshot` v2 e validação permanecem como infraestrutura interna. Guardam unidades inclusive derrotadas, turno, recursos, CT, direção, início do movimento e histórico. Terreno vem do mapa. A partir do MVP 5D, snapshot **v4** guarda Job e progressão por unidade (`jobId`, `talentPoints`, `learnedTalents` — §3.1F); v2/v3 continuam lidos com padrão vazio (sem Job, 0 pontos) e `ApplyPlaytestProgression` reaplica o Job e o acesso derivado ao carregar. F5/F9 continuam sem save/load.
- As rotinas privadas de arquivo JSON do sandbox foram preservadas, sem ligação com comandos/teclas/UI normal. Saves legados em `Application.persistentDataPath/battle_save.json` não são apagados, migrados ou oferecidos ao jogador. Versão 2 continua suportada; versões desconhecidas e posições inválidas continuam rejeitadas antes de trocar a cena. Saves antigos conservam `facingLocked` gravado, sem reconstruir ordem de ações inexistente.
- Esta política substitui os controles irrestritos F5/F9 anteriores. Checkpoints, retomada e suspensão de batalhas longas aguardam design (ROADMAP 5.7).

---

## 4. Queda e knockback

- **Queda voluntária não existe**: uma descida maior que `JumpDown` simplesmente bloqueia o passo.
- **Knockback** (empurrão) move a unidade tile a tile em uma direção ortogonal, até a distância pedida. Ele para (colisão) quando o próximo tile:
  - está fora do mapa, é água ou está ocupado por qualquer unidade;
  - é mais alto que o atual em mais de 1 (`MaxRise`).
- Descer é permitido a qualquer altura. Cada degrau descido soma queda insegura de `(descida − 2)` quando a descida passa de 2 (`SafeDrop`). Se um passo do empurrão aterrissar em **Gelo** (`TileType.Ice`), a unidade continua deslizando na mesma direção sobre tiles consecutivos de gelo sem consumir passos extras da força inicial, até pisar em terreno firme ou colidir com obstáculo/água/parede.
- **Dano de queda:** `10% do HP máximo × queda insegura` (arredondado para cima). `Knockback.Apply` aplica o deslocamento e o dano real ao HP da unidade (removendo-a do mapa e dos turnos se chegar a 0 HP), exercitado pela tecla de teste **K** no sandbox.
- Ainda não existe dano de colisão nem empurrão causado por habilidades.

## 5. Câmera e controles (sandbox)

A câmera segue o padrão de Triangle Strategy: ângulo diagonal fixo, giro em passos de 90° e três níveis de zoom (mais perto = mais baixa). No início de cada turno ela **segue automaticamente a unidade da vez**, inclusive durante o movimento e acompanhando a altura. Mover a câmera com WASD desprende o foco; pressionar **Tab** (ou o botão na aba Sistema) reacopla o foco à unidade da vez imediatamente.

**Menu de comandos (MVP 5A.3):** inicia sem mira. Mover/M, Atacar/F e Corte Pesado/H entram na mira correspondente. **Voltar: comandos** ou Esc cancela a mira, limpa habilidade/destaques/prévia e retorna ao menu — desde o MVP 5C.1, ao submenu que lançou a mira, não necessariamente ao principal (§3.1D) — sem desfazer movimento executado. **Voltar / Inspecionar** recolhe comandos e entra em um modo separado de inspeção livre: sem alcance de movimento/ataque nem caminho, cliques no mapa não executam ações. Câmera e inspeção/fixação de aliados/inimigos permanecem disponíveis. **Abrir comandos** reabre o painel; M/F/H saem explicitamente da inspeção para a mira disponível. **Backspace** continua sendo a ação separada de desfazer movimento, permitida apenas antes de agir (desde o MVP 5C.2 sem item clicável no menu — §3.1E). Nenhuma navegação altera CT ou recursos.

Esc na inspeção abre pausa. Na escolha final com recursos livres, Esc volta aos comandos; com ambos gastos, abre pausa. Recolher durante direção obrigatória permite inspecionar, mas reabrir retorna à escolha pendente, sem encerrar o turno. Após execução com recursos restantes, volta ao **MENU PRINCIPAL** da árvore de comandos (MVP 5C.2 — §3.1E); sem recursos segue MVP 5A.2. Novo turno e load limpam navegação temporária e mostram comandos ou direção obrigatória conforme o estado restaurado. Pausa mantém navegação; IA não recebe comandos táticos habilitados. Esse fluxo substitui o MVP 5A.1 que apenas ocultava o painel mantendo a mira.

**Menu hierárquico (MVP 5C.1 — §3.1D):** a aba Ação passou a ter níveis — **Principal** (Mover, Ações >, Esperar) → **Ações** (Atacar, Habilidades >) → **Habilidades** (habilidades possuídas) — montados pelo Core a partir do acesso e do turno reais. **Voltar** sobe um nível por vez (e só do Principal vai para a inspeção livre); cancelar a mira volta ao submenu que a lançou; a página aberta sobrevive ao recolher/reabrir. O antigo item "Voltar (desfazer movimento)" virou o comando separado **Desfazer movimento [Backspace]** (MVP 5C.1) e depois ficou **só no atalho**, sem botão em nenhuma página (MVP 5C.2 — §3.1E).

| Aba | Conteúdo |
|---|---|
| Ação | Hierárquica: Principal (Mover, Ações >, Esperar) → Ações (Atacar, Habilidades >) → Habilidades (habilidades possuídas, motivo quando desabilitadas); desfazer movimento só pelo Backspace, sem botão (§3.1E) |
| Info | Job, Arma, Força, Defesa, Evasão, Velocidade, CT, Move/Jump, habilidades ativas e status da unidade da vez |
| Talentos | Job, Pontos de Talento e árvore da unidade da vez; estados [Aprendido]/[Disponível]/[Bloqueado], custo, pré-requisitos e botão Aprender (painel de desenvolvimento provisório — §3.1F) |
| Sistema | Focar unidade [Tab], Histórico [L], Pausa [Esc] e controle Dev de aprendizado em combate |

**Painel de status (inspeção):** qualquer unidade pode ser consultada a qualquer momento, inclusive durante o turno da IA e sendo inimiga. Passar o mouse sobre ela abre um painel abaixo do menu com nome, HP, time, Job equipado, se é unidade-chave (`★`), arma (poder e alcance), Força, Defesa, Evasão, Velocidade, CT, Move, Jump, altura do tile, habilidades ativas e status temporários. O botão direito **fixa** a unidade (marcada com um quadrado ciano no mapa) para o painel continuar aberto ao mover o mouse; clicar de novo nela ou num tile vazio solta. A unidade fixada some do painel se for derrotada.

A fila no canto superior direito possui **recolhido** (unidade atual), **compacto** (6 ativações) e **expandido** (18 ativações, scroll, time, CT atual e velocidade). Recolher/Expandir alternam os modos. Aliado/Inimigo é identificado por texto. A sequência é rotulada **projetada** e usa `TurnManager.PreviewOrder`, que assume mover e agir; o CT listado é o atual, não o de cada ativação futura. A preferência usa PlayerPrefs em GameSettings e é salva ao alterar. O último aviso e a dica do que está sob o mouse (inclusive a prévia do ataque) aparecem numa barra fina na parte de baixo, que some quando não há texto.

| Entrada | Efeito |
|---|---|
| Clique esquerdo em tile azul (modo mover) | Move a unidade da vez |
| M / F (ou botões) | Modo mover / modo atacar |
| Espaço (ou botão Esperar) | Encerra o turno: abre a escolha manual da direção, exceto quando ela já está resolvida (moveu e atacou) |
| Backspace (sem botão no menu; dica contextual quando disponível) | Desfaz o movimento enquanto a ação não foi usada; sem elegibilidade, explica o motivo na barra de mensagens (§3.1J) |
| B | Abre/fecha a aba Talentos (painel de desenvolvimento — §3.1F); navegação apenas, sem gasto |
| J | Seleciona a habilidade racial ativa equipada/aprendida da unidade da vez (`Improvisação` / `Frenesi` — §3.1L) |
| Mouse sobre uma unidade | Mostra o painel de status dela (qualquer unidade, em qualquer turno) |
| Botão direito em uma unidade | Fixa o painel nela; de novo na mesma, ou em tile vazio, solta |
| Mouse + clique (escolha de direção) | Vira e confirma; Esc volta se há recursos livres, senão pausa |
| R (fim da batalha) | Reinicia a batalha |
| F5 / F9 | Sem função de save/load no gameplay normal |
| Esc | Mira → submenu que a lançou; submenu → página pai (Habilidades → Ações → Principal); Principal → inspeção; inspeção → pausa; direção volta se há recursos livres, senão pausa |
| L | Abre/fecha o histórico da batalha |
| O | Liga/desliga o painel superior de resumo tático e alertas de objetivos |
| U | Alterna os rótulos flutuantes das unidades (Todos / Contextual / Ocultos) |
| Tab | Reacopla a câmera à unidade da vez após mover com WASD |
| F3 | Liga/desliga o overlay de desempenho e da IA |
| Clique em inimigo em tile vermelho (modo atacar) | Ataca; passar o mouse mostra ângulo, acerto, dano e crítico |
| WASD | Move a câmera (desprende o foco automático) |
| Q / E | Gira a câmera 90° |
| Scroll | Zoom em 3 níveis |
| 1 / 2 | Diminui / aumenta o `Jump` |
| 3 / 4 | Diminui / aumenta o `Move` |
| K | Empurra a unidade da vez 3 tiles para +X (teste de knockback; resultado no Console) |

**Cores no sandbox:** azul = alcance de movimento, vermelho = alcance de ataque (só tiles que a arma realmente alcança, já contando desnível e linha de visão), amarelo = caminho, e o tile sob o mouse leva um **quadro fino**: verde = alvo válido, laranja = dentro do alcance sem alvo elegível, branco = neutro (§3.1D). Nos placeholders procedurais sem sprite oficial: Herói (unidade-chave) amarelo, aliados azuis, inimigos vermelhos e cubo branco indicando a frente; unidades com perfil visual oficial (`OrcWarrior`) desligam o cubo branco e usam as 4 vistas direcionais. O nome e o HP aparecem sobre cada unidade (`>` marca a da vez). A fila de turnos fica no canto superior direito.

Para testar os ângulos: o flanco/costas depende da direção de frente (`Facing`) escolhida ao final do turno. Contornar um inimigo para acertá-lo pelo lado ou pelas costas eleva dano e acerto e reduz a evasão do alvo.

**Fase Principal (`Proving`, `16×14`):** `Hero`, `Orc Vanguarda` (machado), `Ally`, `Soldier` e `Archer` (arco) contra `Orc` (machado), `Enemy Warrior`, `Enemy Mage`, `Enemy Acolyte` e `Enemy Archer` (arco na galeria elevada `h=4` acessível por escadaria dupla sem soft-lock), além de vau de água/lama, cobertura central, obelisco `h=5` para linha de visão, braseiros de fogo e faixa de gelo (ver `Docs/Art/PROVING_GROUNDS_SCENARIO.md`).

## 5.1 Editor de mapas

**Tactics > Map Editor** abre um editor visual do `MapData`. Ele edita o mesmo texto de layout, então os assets existentes continuam valendo.

- **Barra única e compacta:** campo do mapa, ferramentas (`+`, `−`, `H`, Chão, Lama, **Cob.**, **Gelo**, **Fogo**, Água, **Balde**, Unid.), slider de tamanho das células, janelas sob demanda, **Salvar** e **▶ Testar** (salva e inicia o mapa diretamente em PlayMode).
- **Janelas sob demanda:** *Mapa* (largura e altura, máximo 64×64, e seletor opcional **Música** para escolher a trilha de batalha do mapa), *Unidades* (lista e ficha da unidade selecionada: nome, time, arma, velocidade, direção, chave) e *Objetivos* (vitória — incluindo `SurviveTurns` e turnos a resistir —, derrota e limite opcional `maxTurns`).
- **Barra de status e validação:** mostra dimensões, diagnóstico imediato de spawns (aliados × inimigos, unidades fora do mapa, sobre água ou sobrepostas) e coordenadas/terreno sob o cursor.
- **Grid:** clique esquerdo aplica a ferramenta e arrastar pinta vários tiles; clique direito inverte (desce/sobe) ou, na ferramenta de unidade, remove. Cada célula mostra a altura (`m` = lama, `c` = cobertura, `i` = gelo, `f` = fogo, `~` = água). Unidades aparecem com a inicial do nome e uma faixa branca na frente; unidade sobre água fica magenta.
- Desfazer (Ctrl+Z) funciona em tudo. **Salvar** grava o asset.

## 5.2 Menus e opções

- **Menu principal:** aparece ao abrir o jogo. Lista todos os mapas de `Resources/Maps` (um botão "Jogar" por mapa, então um mapa novo feito no editor já aparece), Opções e Sair.
- **Pausa (Esc):** Continuar (retomar pausa), Opções, Reiniciar batalha e Menu principal, com o resumo das teclas. O jogo congela enquanto o menu está aberto.
- **Opções** (guardadas no computador e valem nas próximas sessões):

| Opção | Valores |
|---|---|
| Velocidade das animações | 1x, 2x, 4x, instantâneo (vale para passos, golpes, efeitos e pausas da IA) |
| Volume geral / da música / dos efeitos | 0% a 100% (atualiza música e SFX em tempo real) |
| Tamanho da interface | 100%, 125%, 150%, 200% |
| Rótulos das unidades [U] | Todos, Contextual (ativa, apontada/fixada, chave, ferida ou com status), Ocultos |
| Resumo tático e alertas [O] | Mostra/oculta o painel superior com turno, contagem de unidades, objetivos e alertas |
| Paleta para daltonismo | Troca vermelho/azul/verde por cores seguras (azul, laranja-avermelhado, amarelo, roxo) em destaques e unidades |
| Mostrar desempenho | FPS, tempo de quadro, nº de unidades, tamanho do mapa e decisão da IA |

## 5.3 Feedback de combate (provisório, sem arte)

Animações e sons de teste que marcam cada momento do golpe e já respeitam a velocidade de animação. São substituíveis quando houver arte e áudio reais.

| Arma | Animação |
|---|---|
| Espada | Recua um pouco e avança rápido; curta |
| Machado | Levanta devagar e bate pesado; o impacto faz a câmera tremer |
| Arco | Recuo do arqueiro e flecha em arco até o alvo (mais longe = mais tempo de voo) |

- **Acerto:** o alvo brilha e é empurrado de leve; aparece o dano em número flutuante (crítico em amarelo e maior, com tremor extra).
- **Erro:** o alvo desvia para o lado; a flecha passa ao lado. Aparece "Erra".
- **Derrota:** a unidade encolhe até sumir.
- **Tile apontado:** quadro fino verde (alvo válido) / laranja (no alcance sem alvo elegível) / branco (neutro) no tile sob o mouse durante a mira — §3.1D. É provisório e substituível quando houver arte de cursor.
- **Sons (SFX):** passos, golpes de espada/machado, disparo de arco, acerto, crítico, erro, derrota, início de turno, desfazer, cliques de menu, vitória e derrota. Sem arquivos de SFX, são tons sintetizados por código. Para usar sons reais, crie um `SoundBank` (Create > Tactics > Sound Bank) em `Resources/SoundBank` e associe clipes a cada evento; o que não for preenchido continua com o som de teste.
- **Trilha Sonora Original (OST Vol. 1 — candidatas v1.0):** `AudioService` + `MusicCatalog` tocam músicas estéreo 44.1 kHz com *crossfade* suave de 0,85s: **Coroa de Cinza e Ferro** no Menu Principal, **Conselho das Bandeiras** na Preparação, **4 temas exclusivos de batalha** (`Proving`, `Playtest_Passagem`, `Playtest_IA_Habilidades` e `Playtest_Terrenos_Builds`), **Estandartes Erguidos** na Vitória e **Cinzas no Campo** na Derrota. Outras **5 faixas de diálogos, refúgio, cerco e mapa-múndi** já estão compostas e guardadas em `Assets/Audio/Music/Staged_StoryAndWorld/` (com partituras `.mid` em `Docs/Audio/Scores_MIDI/`). Detalhes completos em [Audio/SOUNDTRACK_CATALOG.md](Audio/SOUNDTRACK_CATALOG.md).

## 5.4 Histórico e desempenho

- **Histórico (L):** janela com tudo o que aconteceu, com o número do turno (início de turno, movimentos, ataques, desfazer, saves). Guarda até 300 entradas e vai junto no save.
- **Batalhas grandes:** o pathfinding usa fila binária, a IA limita o cálculo de avanço aos inimigos mais próximos e os tiles do mapa são combinados em poucas malhas. O editor aceita mapas até 64×64.
- **Mapa de estresse:** **Tactics > Criar mapa de estresse (40x40, 60 unidades)** gera `Resources/Maps/Stress`, com dois exércitos de 30 unidades. Escolha "Jogar: Stress" no menu principal e ligue o F3 para ver FPS e tempo da IA. Os testes automáticos também medem o planejamento de um turno inteiro de 30 unidades em mapa 40×40.

## 6. Onde está no código

| Assunto | Arquivo |
|---|---|
| Grid, tiles, unidades no mapa, leitura do layout | `Assets/Scripts/Core/BattleMap.cs` |
| Unidade e armas | `Assets/Scripts/Core/Unit.cs` |
| Ordem de turnos (CT) e fila | `Assets/Scripts/Core/TurnManager.cs` |
| IA | `Assets/Scripts/Core/SimpleAi.cs` |
| Vitória e derrota | `Assets/Scripts/Core/BattleObjectives.cs` |
| Ataque, ângulo, desnível, linha de visão, acerto, crítico e dano | `Assets/Scripts/Core/Combat.cs` |
| Save/load de batalha (snapshot) | `Assets/Scripts/Core/BattleSave.cs` |
| Regras de passo, custo e pathfinding | `Assets/Scripts/Core/Movement.cs` |
| Knockback e dano de queda | `Assets/Scripts/Core/Knockback.cs` |
| Dados de mapa (ScriptableObject) | `Assets/Scripts/Presentation/MapData.cs` |
| Sandbox, entrada e destaques | `Assets/Scripts/Presentation/BattleSandbox.cs`, `MapView.cs` |
| Menu de comandos (hierarquia Principal/Ações/Habilidades) | `Assets/Scripts/Core/ActionMenu.cs` |
| Jobs, `JobUnlockRule` e afinidades | `Assets/Scripts/Core/Jobs.cs` |
| Raças, traços inatos e árvores raciais | `Assets/Scripts/Core/Races.cs` |
| Árvores de talentos, Subjob, `JobLevel` e memória multi-Job | `Assets/Scripts/Core/TalentTrees.cs` |
| Progressão persistente do grupo (Job/Subjob/Raça/recompensas) | `Assets/Scripts/Core/PartyProgression.cs` |
| Armas de treino de playtest (MVP 5F) | `Assets/Scripts/Core/Abilities.cs` (`DevelopmentAbilityFixture`) |
| Classificação do tile apontado (hover) | `Assets/Scripts/Core/TargetingPreview.cs`, `Assets/Scripts/Presentation/TargetingOverlays.cs` |
| Menus e opções | `Assets/Scripts/Presentation/GameMenus.cs`, `GameSettings.cs` |
| Animações, perfis visuais e efeitos de combate | `Assets/Scripts/Presentation/BattleFeedback.cs`, `UnitView.cs`, `UnitVisuals.cs`, `Docs/Art/Characters/ORC_WARRIOR_MVP.md` |
| Áudio (SFX, música com crossfade e catálogo OST) | `Assets/Scripts/Presentation/AudioService.cs`, `SoundBank.cs`, `MusicCatalog.cs`, `Docs/Audio/SOUNDTRACK_CATALOG.md` |
| Histórico da batalha | `Assets/Scripts/Core/BattleLog.cs` |
| Fila de prioridade (pathfinding) | `Assets/Scripts/Core/MinHeap.cs` |
| Câmera | `Assets/Scripts/Presentation/TacticsCamera.cs` |
| Editor e importadores de arte/cenário | `Assets/Scripts/Editor/MapEditorWindow.cs`, `MapPopupWindow.cs`, `StressMapMenu.cs`, `OrcWarriorTexturePostprocessor.cs`, `EnvironmentTexturePostprocessor.cs`, `Docs/Art/PROVING_GROUNDS_SCENARIO.md` |

`Core` é C# puro (sem `UnityEngine`); `Presentation` só desenha e lê entrada. Os testes do `Core` ficam em `Assets/Tests/EditMode` (Test Runner do Unity).

## 7. Ainda não existe

Catálogo completo de 63 Jobs e 28 raças (a fundação atual até o MVP 6A cobre 4 Jobs básicos com Subjob, `JobLevel` 1–5 e `JobUnlockRule`, mais 2 raças jogáveis — Humano e Orc — com traços inatos e árvores raciais, usando economia provisória de pontos sem curvas finais de JP/XP), habilidades concretas equipáveis nos slots Reaction/Support/Movement, tempo de conjuração, categorias adicionais de arma com desnível próprio, altura no acerto, status avançados/DoT/dispel/resistências (há hoje três modificadores finitos: `Proteção`, `Gelo Menor` e `Frenesi`), motor de invocações controláveis, IA com doutrinas próprias ou planejamento multi-turno, checkpoints condicionais em batalha, transparência de tiles que tapam a visão, unidades multi-tile e montarias. Arte/áudio finais continuam em produção externa.

## Visual Direction Note

Character visual direction is defined in `Docs/ART_DIRECTION.md`, `Docs/Art/CHARACTER_PIPELINE.md` (v1.1), and `Docs/Art/Characters/ORC_WARRIOR_MVP.md`. Gameplay-facing visual implementations follow the active `OrcWarrior` (`orc-v1`) visual benchmark (`Assets/Resources/Characters/OrcWarrior/`) and the Character Factory integration contracts.
