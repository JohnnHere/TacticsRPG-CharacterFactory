# Instruções do repositório — TacticsRPG

Este arquivo deve ficar na **raiz do projeto Unity** (`TacticsRPG/AGENTS.md`), não apenas em `Docs/`.

## Leitura obrigatória antes de propor ou escrever código
1. Ler `Docs/GameDesign/DOCUMENT_INDEX.md` e `Docs/GameDesign/DESIGN_DECISIONS.md`.
2. Ler os documentos temáticos relevantes à tarefa, especialmente `JOB_CATALOG.md`, `SUMMONING_SYSTEM.md` e `DAMAGE_OVER_TIME_AND_ELEMENTAL_MAGIC.md` quando envolver Jobs, invocações ou DoT.
3. Ler `Docs/GAMEPLAY.md`, `Docs/ROADMAP.md`, `Docs/ART_DIRECTION.md`, `Docs/Art/VISUAL_GUARDRAILS.md` (sempre que envolver arte, cenários, QA visual ou `TacticsRPG-CharacterFactory`) e `Docs/Audio/SOUNDTRACK_CATALOG.md` (quando envolver música, áudio, cenas narrativas/diálogos, refúgio ou novos mapas) conforme o impacto e verificar o código Unity real.
4. Informar quais documentos foram lidos e quaisquer conflitos antes de mudanças significativas.

## Regras inegociáveis de design
- **REGRA CANÔNICA v2.1 — desbloqueio de habilidades:** TODAS as habilidades (Jobs, raciais, magias, invocações, transformações, técnicas, reações, suporte e movimento) são aprendidas EXCLUSIVAMENTE por árvores de talentos (árvore de Job e/ou árvore racial) com pontos de progressão, níveis de Job e pré-requisitos internos da árvore. Nenhuma habilidade ou Job pode exigir exploração, captura de criaturas, contratos, pactos, rituais, missões, itens encontrados, NPCs ou eventos narrativos para ser aprendido. Distinguir sempre: requisito de aprendizado × custo de execução (MP/cooldown) × condição tática (ex.: cadáver válido para Reanimar Cadáver). Recrutamento de personagens para o grupo permanece narrativo.
- 28 raças-alvo; recrutamento desigual por narrativa/facções, não alinhamento racial obrigatório.
- 63 Jobs na baseline: 61 originais + Venomancer + Affliction Master independente.
- Affliction Master é mestre de DoT e **não** especialização de Warlock.
- Shaman: bonecos controláveis, totens, venenos, raízes, suporte e controle, sem superar especialistas.
- Summoner: múltiplas criaturas controláveis; Hunter: um companheiro; Necromancer: cadáveres elegíveis; Warlock: um demônio principal robusto.
- Elfos: respeitar as origens detalhadas em `Docs/GameDesign/DESIGN_DECISIONS.md`; High Elf é posição aristocrática, não superioridade biológica.
- **Arte nova de personagens segue a política weapon-independent / `attack-only-v1`:** conceitos e sprites corporais base (`Idle`, `Walk`, `Hit`, `Defeat` e `AttackUnarmed`) não mostram armas empunhadas, carregadas ou embainhadas. Armas equipáveis são assets separados ou variantes dedicadas de clipe de ataque (`AttackSwordA`, `AttackSwordB`, `AttackAxe` em `OrcWarrior`); overlay dinâmico de arma em tempo real ainda não está implementado no runtime.
- **REGRA ARQUITETURAL CANÔNICA — criação e ampliação de classes e raças pelo Caminho B (Manequim 3D Headless → Pixel Art 2D `128×128`, agnóstico de ferramenta):** toda criação ou expansão das 28 raças e 63 classes animadas deve usar um **chassi/manequim 3D invisível nos bastidores (headless, ex.: Blender CLI)** para resolver deterministicamente proporção racial (`5,0–5,5` cabeças / perfis corporais), as 4 câmeras diagonais reais (`front_r`, `front_l`, `back_r`, `back_l` em pitch `35°–40°`, zero `flipX`), iluminação chapada topo-esquerda `~45°`, contato em `groundY` e rotação/volume 3D real (`Walk`, ataques com torque de tronco e queda `Defeat` de bruços no chão), aplicando a ferramenta 2D (`Pixel Here`, `PixelLab`, Aseprite ou qualquer outra ferramenta presente/futura) **como camada de verniz e masterização Pixel Art** (`#0C0F12` 1 px, clusters `≥ 2×2 px`, paleta `24–48` cores, alfa binário `0/255` e `.aseprite` multicamada). É terminantemente proibido tentar animar sprites `128×128` fatiando PNGs estáticos em pedaços 2D (`2D cutout`/papelão), esticar bases de baixa resolução (`~48–64 px`) para `128×128` ou disparar lotes completos antes de aprovar um **Gate Cirúrgico de 2 Quadros (`1 parado` + `1 giro/queda 3D`) lado a lado com o `OrcWarrior`**.
- Não criar Pyromancer/Cryomancer/Arcanist/Plague Doctor como Jobs adicionais sem autorização.

## Engenharia e segurança de alterações
- A documentação é design, não prova de implementação. Inspecionar cenas, prefabs, assemblies, scripts e testes antes de alterar.
- Trabalhar em etapas pequenas, com diff e testes; preservar arte aprovada e pipeline visual.
- Não reescrever `GAMEPLAY.md`, `ROADMAP.md`, `ART_DIRECTION.md`, cenas ou assets sem solicitação explícita.
- Ao codificar: definir IDs estáveis, migração quando necessário, testes determinísticos de DoT e limite de ações de invocações.
- Ao mudar design: atualizar documentos correlatos e registrar a decisão; não inventar cânone.
