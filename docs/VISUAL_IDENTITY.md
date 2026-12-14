# Identidade visual

Para orcs, consulte o [padrão visual recomendado e a paleta de 27 tons](ORC_VISUAL_STANDARD.md) antes de definir a aparência. O documento distingue variações normais de Job das mudanças que pedem confirmação do criador.

**Personalizações individuais · decisão de 13/12/2026.** Só adicionar penteados, coques, cicatrizes, entalhes, tatuagens, pinturas ou adornos pessoais quando o criador os pedir explicitamente. Preservar o corpo base e distinguir o Job pela postura, pelos materiais e pelo vestuário funcional. A referência de movimento não autoriza copiar seus detalhes individuais. O OrcBrawler é careca em todas as vistas e no retrato. A faixa de tecido existente integra o figurino.

## Direção vigente — 2026-11-23

- **Referência visual e técnica vigente:** **`OrcWarrior` (`orc-v1` / Verde Warcraft)** (`characters/orc-v1/`), integrado ao runtime de `../TacticsRPG` (`Assets/Resources/Characters/OrcWarrior/`). O antigo piloto `Human Warrior Pilot` (`WarriorPilot` / `hero-reference`) e sua antiga âncora (`character_style_anchor_v1.png`), bem como os conceitos descartados `orc-01*` V1–V4 e `orc-pixellab-07` V4 Reimaginado, foram aposentados e removidos dos dois repositórios.
- **Outros candidatos atuais:** `05 - Infante de Ferro` (mantido em `Biblioteca de Arte/Orcs Atuais/05 - Infante de Ferro/` para estágio futuro) e os demais estudos em `Biblioteca de Arte/Orcs Atuais/`. Vigia do Passo e Matriarca da Cinza seguem reservados em `ideas/unique-characters-or-npcs/`.
- **Política `attack-only-v1`:** espada e machado são assets separados, **ocultos no `Idle`, `Walk`, `Unarmed`, `Hit`, `Defeat` e após a ação**, visíveis somente em `visibleInterval` do ataque, com perfis distintos para `Sword` e `Axe` (ver [`WEAPON_ART_STANDARD.md`](WEAPON_ART_STANDARD.md)).
- **Padrão fixo obrigatório de Idle (`idle-balanced-v1`):** cinco fases `400/450/500/450/400 ms` (`2200 ms`), amplitude ~`2 px` na cabeça em canvas `128×128` ([`IDLE_ART_STANDARD.md`](IDLE_ART_STANDARD.md)).
- **Ferramenta mestre:** Aseprite (`.aseprite` é a fonte autoritativa; PixelLab autorizado auxilia poses com acabamento e exportação no Aseprite).

> **Inspiração Orc:** Orc clássico de fantasia medieval, principalmente World of Warcraft (presença, anatomia robusta, armaduras marcantes) e Tolkien (atmosfera e credibilidade medieval). Designs próprios do projeto.

O alvo é personagem 2D em pixel art refinada, legível em batalha tática. A apresentação combina sprites 2D com mapa 3D no Unity (2.5D e inspiração HD-2D, como no cenário `Proving Grounds`). HD-2D descreve uma apresentação visual; não transforma personagem em modelo 3D. Esta fábrica trabalha com PNGs e fontes artísticas 2D.

## Autoridade e referência visual

Consulte [ART_DIRECTION.md](../references/tacticsrpg/Docs/ART_DIRECTION.md), [VISUAL_GUARDRAILS.md](../references/tacticsrpg/Docs/Art/VISUAL_GUARDRAILS.md) (regras técnicas fechadas de unicidade, prompts travados, triagem e Gate Binário) e a referência visual vigente do **Orc Guerreiro (`OrcWarrior` / `orc-v1`)**:

![Orc Guerreiro — referência visual vigente](../references/tacticsrpg/Assets/Resources/Characters/OrcWarrior/Idle/orc_idle_front_r_00.png)

O `OrcWarrior` define o padrão de qualidade de pixel art, clareza tática em campo, renderização de materiais (pele, ferro, couro, tecido), maturidade facial, densidade de detalhe e separação de armas (`attack-only-v1`). **Não** é um molde universal de anatomia, cor de pele ou armadura: cada raça e Job mantém sua própria silhueta e identidade enquanto preserva a mesma linguagem visual. O criador aprova cada nova referência racial/de Job.

## Personagem base e armas separadas

Conceitos e sprites corporais do personagem (`Idle`, `Walk`, `Unarmed`, `Hit`, `Defeat`) representam o corpo e a roupa sem arma empunhada, carregada ou embainhada. Armas são assets independentes e só aparecem quando equipadas e invocadas durante o ataque (`visibleInterval` sob `attack-only-v1`, ou futuro overlay dinâmico por socket). Corpo, roupa, postura e silhueta do Job devem continuar reconhecíveis sem a arma.

## Inspirações aplicadas

| Inspiração | O que orientar | Limite |
|---|---|---|
| Final Fantasy Tactics | Leitura de unidade, identidade de Job, proporções táticas compactas, quatro vistas | Designs originais do projeto |
| World of Warcraft | Materiais, armaduras marcantes, arquétipo reconhecível | Detalhe controlado e proporções sem exagero cartunesco |
| Tolkien | Fantasia medieval séria, maturidade, culturas e atmosfera heroica | Nenhum design protegido reproduzido |
| Triangle Strategy / HD-2D | Pixel art com profundidade e efeitos de cenário | Acabamento de cena não substitui pixel art do personagem |

## Constância e evolução

Conservar a qualidade visual da referência vigente e das receitas aprovadas. Cada ficha recebe `styleId`; cada importação registra hash, fornecedor/modelo quando conhecidos e prompt relacionado.

Uma receita visual de Archer aprovada deve descrever silhueta, materiais, proporção do arco/aljava e limites de variação. Ela ainda não existe no catálogo: os 63 Jobs possuem papel mecânico e afinidades, não 63 uniformes prontos. Reutiliza-se a linguagem de classe entre raças com adaptações anatômicas e culturais justificadas.

## Campos para aprovar antes de escalar

Rosto e corpo individual; anatomia racial; idade visual; mão dominante; assimetrias; silhueta do Job; materiais/paleta; direção de luz observada; equipamento; perfil de canvas/escala. Acordo técnico e qualidade artística são revisões diferentes.
