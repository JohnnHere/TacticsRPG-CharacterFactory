Consulte production-context.json e atualize com node src/cli.mjs production-resume --character orc-archer antes de produzir.

Siga o Idle aprovado. Medalha de ferro escuro no peito sob a gola vinho, cinto de couro sem fivela metálica visível. Manter as costuras, botas, luva curta direita e braçal longo esquerdo. Preservar os valores de pele, tecido e couro em todas as poses. Permitir oclusão física documentada. Referência em sprites/Idle/orc_archer_idle_front_r_00.png

# Pedido de criacao — orc-archer

Etapa: representative. Produzir pose-chave e UM clipe representativo em front_r (Idle) no Aseprite com duracoes reais e revisar a 1x antes de expandir o lote.

Leia AGENTS.md e os documentos apontados em handoff.json. Abra e observe as imagens antes de gerar.

## Identidade e fontes

Raca: Orc; perfil documentado: Robusto; fantasia: Fúria.
Job: Archer; papel: Distância. Afinidades sao contexto, sem bloqueio racial.
Perfil ativo: factory-manifest-v1. Ficha completa: character.json anexado. Campos TBD sao lacunas/propostas, nunca fatos aprovados.

- Proporcoes compactas taticas, maturidade, silhueta legivel no zoom do jogo.
- Clusters intencionais, materiais distintos, luz coerente com a referencia vigente (OrcWarrior), detalhe controlado.
- Raca, individuo, Job, cultura, faccao, equipamento e forma sao eixos independentes.
- Sem espelhamento entre vistas; preservar mao dominante e assimetrias.
- Conceitos e sprites corporais do personagem ficam sem armas; armas sao assets separados, exibidos somente quando equipados e invocados por uma acao (politica attack-only-v1).
- Conceito e sprite nativo sao entregas diferentes. Reduzir conceito nao cria sprite pronto.
- Camadas 2D precisam de canvas, registro e timeline identicos; sobrepor imagens arbitrarias nao produz roupa compativel.
- Cores de pele, presas, cultura e ornamentacao racial ausentes nas fontes permanecem TBD/proposta.
- Gera-se conceito, depois base nativa, depois vistas, depois animacoes por lotes revisados.

OrcWarrior (orc-v1.guardrails-v11) e a UNICA ancora de personagem aprovada pelo criador como referencia de estilo visual; nao copiar anatomia, pele verde ou armadura Orc. Referencias Nivel 3 (01, 02, 06, 08, 09) sao proibidas como ancoras.

## GUARDRAILS VISUAIS OBRIGATORIOS

Siga rigorosamente references/tacticsrpg/Docs/Art/VISUAL_GUARDRAILS.md: Contrato de Unicidade (5,0-5,5 cabecas adulto; 4,0-4,5 apenas Pequeno; luz fixa topo-esquerda ~45° nas 4 vistas; contorno 1px #0C0F12 fechado >=95%; alfa binario 0/255; groundY=126 em 128x128 e groundY=190 em 256x256 com bodyOffset [64,64]), Prova de Identidade a 1x, Paleta Mestre de Materiais (config/master-materials.gpl / .json; declarar qualquer override na ficha), `node src/cli.mjs guardrails-check --mode strict` (0 FAIL) e `node src/cli.mjs lineup` para o Gate Binario 6/6 sobre Proving Grounds.

## Autoria obrigatoria no Aseprite

Decisao expressa do criador em 2026-10-22: TODA a producao de arte deve acontecer no Aseprite (tanto na rota PixelLab + Aseprite quanto na rota Aseprite sozinho), incluindo conceitos, sprites, poses, animacoes e acabamento. A fonte .aseprite editavel com camadas reais (weaponBack -> body -> weaponFront -> handFront em ataques armados) e duracoes reais e o arquivo mestre; PNGs sao derivados. Nunca achatar clipes armados nem gravar 100 ms uniforme quando o manifesto exige outra cadencia.
Nao usar image_gen ou composicao raster Node (compose legado) para arte final de producao. Usar --batch --noinapp com tmp/aseprite-batch-profile.

## PADRAO FIXO OBRIGATORIO DE IDLE

Todos os personagens novos e variantes devem seguir docs/IDLE_ART_STANDARD.md e config/idle-art-standard-v1.json (idle-balanced-v1): 5 fases 400/450/500/450/400 ms (2200 ms), intensidade ~2 px na cabeca em 128x128.

## Fluxo obrigatorio por etapas

1. Conceito aprovado (Gate 1) + Prova de Identidade 1x preenchida.
2. Base nativa front_r (1 imagem).
3. Quatro vistas revisadas (Gate base).
4. Pose-chave e 1 clipe representativo a 1x (Gate representative).
5. Expansao por lote (parando na primeira quebra) -> Gate consistency -> export -> Assets/Art/Quarantine/ -> Gate 3.

## Ficha resolvida

```json
{
  "schemaVersion": 1,
  "id": "orc-archer",
  "runtimeVisualId": "OrcArcher",
  "identityId": "3ff702c9-2d07-47ef-9362-9a5a561568ba",
  "name": "Orc Archer V1",
  "status": "candidate",
  "calibrationPilot": false,
  "createdAt": "2026-12-13T15:39:07.752Z",
  "styleId": "tactics-core-v1",
  "race": {
    "id": "orc",
    "name": "Orc",
    "bodyProfile": "Robusto"
  },
  "job": {
    "id": "archer",
    "name": "Archer"
  },
  "role": "Distância",
  "culture": "TBD",
  "faction": "UNAVAILABLE",
  "form": "base",
  "appearance": {
    "face": "Testa baixa, nariz largo achatado, presas curtas, olhos estreitos sob a borda do capuz",
    "ageImpression": "Adulto",
    "body": "Robusto, 5,25 cabeças. Costas largas, cintura alta e pernas fortes. Apoio escalonado e tronco oblíquo.",
    "palette": [
      "#0C0F12",
      "#230E16",
      "#181A20",
      "#251916",
      "#36171F",
      "#1A2910",
      "#25282F",
      "#4B2226",
      "#3A2921",
      "#34373D",
      "#2A3F16",
      "#63302E",
      "#523B2B",
      "#46494E",
      "#3A541E",
      "#7D403B",
      "#6B4E36",
      "#595B60",
      "#4D6B26",
      "#866445",
      "#5E7B2C",
      "#6F7175",
      "#748B36",
      "#87898C",
      "#A2A4A7",
      "#C2C4C7",
      "#E5E4E0"
    ],
    "dominantHand": "right",
    "asymmetries": [
      "Proteção longa de couro no antebraço esquerdo e luva curta à direita",
      "Ponta da gola caída sobre a clavícula direita"
    ],
    "lighting": "Topo-esquerda ~45° em espaco de tela (fixo nas 4 vistas; ver Docs/Art/VISUAL_GUARDRAILS.md)."
  },
  "outfit": {
    "id": "archer-candidate",
    "description": "Capuz baixo aberto nas orelhas, gola curta vinho, gibão sem mangas de couro castanho em duas abas laterais, calças de ardósia e polainas.",
    "silhouette": "Cunha curta na nuca, ombros livres, cotovelo esquerdo separado do flanco e barra fendida acima dos joelhos.",
    "palette": [
      "#251916",
      "#3A2921",
      "#523B2B",
      "#6B4E36",
      "#866445",
      "#36171F",
      "#63302E",
      "#7D403B",
      "#34373D"
    ],
    "materials": [
      "couro fosco",
      "tecido grosso",
      "ferro escuro na medalha peitoral"
    ],
    "equipmentMode": "weapon-independent-base",
    "weapon": "Independente. Sem arco, aljava ou flechas no conceito e no corpo."
  },
  "identityProof1x": {
    "belongsToGameStyle": [
      "Proporcao 5,0-5,5 cabecas adulto (4,0-4,5 apenas Pequeno; <=3,5 chibi proibido)",
      "Contorno externo 1px #0C0F12 fechado (>=95%), alfa binario 0/255",
      "Luz fixa topo-esquerda ~45° em espaco de tela nas 4 vistas (sem flipX)",
      "Clusters >=2x2 px, attack-only-v1, idle-balanced-v1 (400/450/500/450/400 ms)"
    ],
    "belongsToIndividual": "Testa baixa, nariz largo achatado, presas curtas, olhos estreitos sob a borda do capuz",
    "belongsToJob": "Cunha curta na nuca, ombros livres, cotovelo esquerdo separado do flanco e barra fendida acima dos joelhos.",
    "belongsToEquipment": "Assets de arma independentes (Weapons/*.png 96x96 + clipes Attack* 256x256 apenas em visibleInterval)",
    "dominantHand": "right",
    "localizedAsymmetries": [
      "Proteção longa de couro no antebraço esquerdo e luva curta à direita",
      "Ponta da gola caída sobre a clavícula direita"
    ],
    "unarmedDistinguishingSignals": [
      "Capuz recortado para as orelhas",
      "Braçal longo unilateral e luva curta",
      "Peito de couro fechado, pernas em passo curto"
    ],
    "closestLibraryCandidate": {
      "id": "orc-brawler",
      "reason": "Hipótese para conferência posterior. Mesmo porte robusto com braços expostos e couro.",
      "differentiationAt1x": "Capuz baixo, peito coberto de valor médio e gola vinho alta. Sem diagonal de correia ou ombreira."
    },
    "outfitPreservation": null,
    "materialRamps": {
      "sharedMasterPaletteVersion": "tacticsrpg-master-materials-v1",
      "sharedRampsUsed": [
        "ink",
        "darkIron",
        "leather"
      ],
      "declaredIndividualOverrides": []
    },
    "symmetricPoseJustification": null
  },
  "styleRecipes": [],
  "profile": {
    "schema": "factory-manifest-v1",
    "visibilityPolicy": "attack-only-v1",
    "idleStandard": "idle-balanced-v1",
    "width": 128,
    "height": 128,
    "groundY": 126,
    "ppu": 100,
    "recommendedScale": 1.15,
    "meshType": "FullRect",
    "bodyCategory": "Robusto",
    "triadSlotId": "heavy-armored-robust",
    "minHeight": 116,
    "maxHeight": 122,
    "targetHeads": [
      5,
      5.5
    ],
    "counts": {
      "Idle": 5,
      "Walk": 16,
      "AttackUnarmed": 5,
      "Hit": 5,
      "Defeat": 5
    },
    "clips": {
      "Idle": {
        "state": "Idle",
        "weaponFamily": null,
        "weaponId": null,
        "canvas": [
          128,
          128
        ],
        "groundY": 126,
        "unityPivotNormalized": [
          0.5,
          0.015625
        ],
        "loop": true,
        "filePrefix": "orc_archer_idle",
        "durationsByDirection": {
          "back_l": [
            400,
            450,
            500,
            450,
            400
          ],
          "back_r": [
            400,
            450,
            500,
            450,
            400
          ],
          "front_r": [
            400,
            450,
            500,
            450,
            400
          ],
          "front_l": [
            400,
            450,
            500,
            450,
            400
          ]
        }
      },
      "Walk": {
        "state": "Walk",
        "weaponFamily": null,
        "weaponId": null,
        "canvas": [
          128,
          128
        ],
        "groundY": 126,
        "unityPivotNormalized": [
          0.5,
          0.015625
        ],
        "loop": true,
        "filePrefix": "orc_archer_walk",
        "durationsByDirection": {
          "back_l": [
            160,
            160,
            160,
            160,
            160,
            160,
            160,
            160
          ],
          "back_r": [
            160,
            160,
            160,
            160,
            160,
            160,
            160,
            160
          ],
          "front_r": [
            80,
            80,
            80,
            80,
            80,
            80,
            80,
            80,
            80,
            80,
            80,
            80,
            80,
            80,
            80,
            80
          ],
          "front_l": [
            80,
            80,
            80,
            80,
            80,
            80,
            80,
            80,
            80,
            80,
            80,
            80,
            80,
            80,
            80,
            80
          ]
        }
      },
      "AttackUnarmed": {
        "state": "Attack",
        "weaponFamily": "Unarmed",
        "weaponId": null,
        "canvas": [
          128,
          128
        ],
        "groundY": 126,
        "unityPivotNormalized": [
          0.5,
          0.015625
        ],
        "loop": false,
        "filePrefix": "orc_archer_unarmed",
        "durationsByDirection": {
          "back_l": [
            80,
            110,
            50,
            90,
            120
          ],
          "back_r": [
            80,
            110,
            50,
            90,
            120
          ],
          "front_r": [
            80,
            110,
            50,
            90,
            120
          ],
          "front_l": [
            80,
            110,
            50,
            90,
            120
          ]
        }
      },
      "Hit": {
        "state": "Hit",
        "weaponFamily": null,
        "weaponId": null,
        "canvas": [
          128,
          128
        ],
        "groundY": 126,
        "unityPivotNormalized": [
          0.5,
          0.015625
        ],
        "loop": false,
        "filePrefix": "orc_archer_hit",
        "durationsByDirection": {
          "back_l": [
            45,
            95,
            115,
            95,
            100
          ],
          "back_r": [
            45,
            95,
            115,
            95,
            100
          ],
          "front_r": [
            45,
            95,
            115,
            95,
            100
          ],
          "front_l": [
            45,
            95,
            115,
            95,
            100
          ]
        }
      },
      "Defeat": {
        "state": "Defeat",
        "weaponFamily": null,
        "weaponId": null,
        "canvas": [
          128,
          128
        ],
        "groundY": 126,
        "unityPivotNormalized": [
          0.5,
          0.015625
        ],
        "loop": false,
        "filePrefix": "orc_archer_defeat",
        "durationsByDirection": {
          "back_l": [
            70,
            95,
            115,
            130,
            290
          ],
          "back_r": [
            70,
            95,
            115,
            130,
            290
          ],
          "front_r": [
            70,
            95,
            115,
            130,
            290
          ],
          "front_l": [
            70,
            95,
            115,
            130,
            290
          ]
        }
      }
    },
    "weaponIcons": []
  },
  "references": [
    {
      "path": "references/tacticsrpg/Assets/Resources/Characters/OrcWarrior/Idle/orc_idle_front_r_00.png",
      "role": "active-visual-reference"
    }
  ],
  "derivedFrom": null,
  "reuseAssessment": [
    {
      "component": "rendering/reference contract",
      "category": "REUSE_DIRECT",
      "evidence": "Docs/ART_DIRECTION.md + OrcWarrior (orc-v1.guardrails-v11)",
      "adaptation": "Aplicar ao novo corpo; revisar em escala de jogo 1x."
    },
    {
      "component": "race anatomy/face",
      "category": "CREATE_NEW",
      "evidence": "RACES.md fornece perfil corporal, sem modelo racial aprovado.",
      "adaptation": "TBD",
      "artRisk": "TBD",
      "technicalRisk": "Validar canvas/escala/groundY",
      "dependencies": [],
      "validation": "NOT_RUN",
      "productionImpact": "TBD"
    },
    {
      "component": "job outfit",
      "category": "CREATE_NEW",
      "evidence": "references/tacticsrpg/Docs/GameDesign/JOB_CATALOG.md",
      "adaptation": "TBD",
      "artRisk": "Identidade de classe deve permanecer a 1x sem arma.",
      "technicalRisk": "Camadas reais no .aseprite por vista/quadro",
      "dependencies": [],
      "validation": "NOT_RUN",
      "productionImpact": "TBD"
    },
    {
      "component": "Unity registration",
      "category": "REQUIRES_EXTENSION",
      "evidence": "UnitVisuals suporta ID visual explicito + entrada obrigatoria por Assets/Art/Quarantine/.",
      "adaptation": "Registrar runtimeVisualId explicito em UnitVisuals apos Gate 3.",
      "validation": "NOT_RUN"
    }
  ]
}
```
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
