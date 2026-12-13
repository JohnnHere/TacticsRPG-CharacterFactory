# Biblioteca de Arte

Abra **index.html** para comparar os Orcs atuais, com conceito, Idle e Walk juntos. Os links no topo levam diretamente a cada personagem.

## Padrão de Idle aprovado — 2026-10-25

PADRÃO FIXO OBRIGATÓRIO na criação de personagens: mesmo Idle normal do meio-termo aprovado (`idle-balanced-v1`), cinco fases 400/450/500/450/400 ms, ciclo 2,2 s e amplitude equivalente a 2 px na cabeça de humanoide 128×128. Não variar o padrão por personagem, Job, roupa ou personalidade. Ajustar somente o encaixe à anatomia/escala, mantendo a mesma cadência e sutileza. Qualquer exceção exige autorização explícita do criador. Diretriz completa em **PADRAO-DE-IDLE.md**.

## Pendência artística — 2026-10-25

Precisamos trabalhar melhor a armadura do **Orc Ágil (Veterano Ágil, 04)** antes de fechar sua versão de produção. A pendência também aparece na ficha visual e em PENDENCIAS.md do personagem. Notas persistentes em `docs/ART_LIBRARY_NOTES.json`, preservadas ao reconstruir a biblioteca.

## Pastas

- **Orcs Atuais/**: inclui o **Orc V1** (Verde Warcraft, primeiro jogável selecionado para futura integração), o **05 - Infante de Ferro** (mantido para estágio mais avançado do jogo) e os demais candidatos atuais.
- **Personagens Jogaveis/Orc V1/**: armas separadas e estudos do Orc principal; prévias locais, sem integração Unity.
- **Estudos Comparativos/**: estúdios de revisão lado a lado, incluindo o candidato consolidado atual [**Orc principal - Candidato Final e Arquitetura C**](Estudos%20Comparativos/Orc%20principal%20-%20Candidato%20Final%20e%20Arquitetura%20C/index.html).
- **Ideias Futuras/**: Vigia do Passo e Matriarca da Cinza, separados como ideias de NPC e/ou jogáveis exclusivos/únicos (`ideas/unique-characters-or-npcs/`). Somente conceito nesta etapa.

Cada personagem tem seu próprio **index.html** e **ORIGEM.json**. Esta é uma cópia de consulta/entrega, autossuficiente para abrir os PNGs, mestres e páginas sem Internet. Fontes canônicas da pipeline continuam em `characters/` e `ideas/unique-characters-or-npcs/`, identificadas em `ORIGEM.json` e `catalogo.json`.

Atualizar após exportar/salvar no Aseprite:

`tmp/pixel-venv/Scripts/python.exe tools/build-art-library.py`

O construtor confere hashes e interrompe se detectar uma cópia de arte editada diretamente nesta biblioteca, para não sobrescrever seu trabalho. Não há integração ou alteração no jogo.
