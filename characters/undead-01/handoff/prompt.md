# Pedido de criacao — undead-01

Etapa: concept. Criar candidato de conceito 2D para aprovacao; nao produzir lote de sprites/animacoes finais nesta etapa.

Leia AGENTS.md e os documentos apontados em handoff.json. Abra e observe as imagens antes de gerar.

## Identidade e fontes

Raca: Undead; perfil documentado: Variável; fantasia: Pós-vida.
Job: Archer; papel: Distância. Afinidades sao contexto, sem bloqueio racial.
Ficha completa: character.json anexado. Campos TBD sao lacunas/propostas, nunca fatos aprovados.

- Proporcoes compactas taticas, maturidade, silhueta legivel no zoom do jogo.
- Clusters intencionais, materiais distintos, luz coerente com a referencia vigente (OrcWarrior), detalhe controlado.
- Raca, individuo, Job, cultura, faccao, equipamento e forma sao eixos independentes.
- Sem espelhamento entre vistas; preservar mao dominante e assimetrias.
- Conceitos e sprites corporais do personagem ficam sem armas; armas sao assets separados, exibidos somente quando equipados e invocados por uma acao (politica attack-only-v1).
- Conceito e sprite nativo sao entregas diferentes. Reduzir conceito nao cria sprite pronto.
- Camadas 2D precisam de canvas, registro e timeline identicos; sobrepor imagens arbitrarias nao produz roupa compativel.
- Cores de pele, presas, cultura e ornamentacao racial ausentes nas fontes permanecem TBD/proposta.
- Gera-se conceito, depois base nativa, depois vistas, depois animacoes por lotes revisados.


OrcWarrior (orc-v1) e a referencia vigente de qualidade pixel art e integracao; sua anatomia, pele verde e armadura pertencem a esse individuo/classe e nao sao uniforme universal.

## Autoria obrigatoria no Aseprite

Decisao expressa do criador em 2026-10-22: TODA a producao de arte deve acontecer no Aseprite, incluindo conceitos, sprites, poses, animacoes e acabamento. A fonte .aseprite salva e o arquivo mestre; PNGs/folhas sao derivados. Autoria por scripts Lua executados no Aseprite e permitida, com codigo, procedencia e referencias registrados; declarar que e autoria programatica do agente, nao desenho manual nem geracao inteligente do editor.
Nao usar image_gen ou outra geracao externa para produzir arte nova sem nova instrucao explicita do criador. Nao desenhar/reconstruir/recolorir pixels fora do Aseprite. Ferramentas externas podem organizar metadados, comparar hashes/pixels e montar previews sem alterar a arte. Legados aprovados preservam sua procedencia original.
Usar processos batch ocultos enquanto o criador usa a maquina; nao disputar a GUI. Sem Aseprite disponivel, registrar NOT_RUN e o bloqueio real; nao substituir a ferramenta. Preservar gates e copiar referencias sem promover historicos rejeitados.

## PADRAO FIXO OBRIGATORIO DE IDLE

Todos os personagens novos e variantes devem seguir docs/IDLE_ART_STANDARD.md e config/idle-art-standard-v1.json (idle-balanced-v1): mesmas cinco fases, 400/450/500/450/400 ms, total 2200 ms; intensidade equivalente a 2 px na cabeca de humanoide 128x128. Nao criar ritmo/estilo individual por Job, roupa, personalidade ou raca. Ajustar somente encaixe anatomico/escala preservando o mesmo padrao. Excecao exige autorizacao explicita do criador registrada. Se um perfil/receita historica divergir, alinhar o contrato local antes de produzir o novo Idle, preservando historicos e gates; nao tratar o legado como excecao. Este padrao de movimento nao autoriza copiar a identidade visual do Infante.

## Entrega

Salvar candidatos PNG sem substituir refs aprovadas, registrar prompt/modelo quando conhecidos, mostrar preview e solicitar avaliacao artistica do lote. Nao autoaprovar. Conceito em resolucao alta permanece em concepts/. Sprite nativo precisa de producao propria e entra em sprites/ somente via importacao validada.

## Ficha resolvida

```json
{
  "schemaVersion": 1,
  "id": "undead-01",
  "identityId": "0328245f-42cd-4fb6-8a6f-37459a152e60",
  "name": "undead-01",
  "status": "candidate",
  "createdAt": "2026-10-18T22:29:58.041Z",
  "styleId": "tactics-core-v1",
  "race": {
    "id": "undead",
    "name": "Undead",
    "bodyProfile": "Variável"
  },
  "job": {
    "id": "archer",
    "name": "Archer"
  },
  "role": "TBD",
  "culture": "TBD",
  "faction": "TBD",
  "form": "base",
  "appearance": {
    "face": "TBD",
    "ageImpression": "TBD",
    "body": "TBD",
    "palette": [],
    "dominantHand": "TBD",
    "asymmetries": [],
    "lighting": "Observar a referencia visual vigente (OrcWarrior); direcao numerica nao canonizada."
  },
  "outfit": {
    "id": "archer-candidate",
    "description": "TBD — definir silhueta e materiais de classe; sem receita visual aprovada.",
    "equipmentMode": "separate-2d-source",
    "weapon": "TBD"
  },
  "profile": {
    "width": 128,
    "height": 128,
    "groundY": 126,
    "ppu": 100,
    "counts": {
      "Idle": 4,
      "Walk": 6,
      "Attack": 5,
      "Hit": 3,
      "Defeat": 5
    },
    "note": "Perfil legado de 97 slots. Novos pacotes seguem idle-balanced-v1 e factory-manifest.json como em OrcWarrior."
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
      "evidence": "Docs/ART_DIRECTION.md + OrcWarrior (orc-v1)",
      "adaptation": "Aplicar ao novo corpo; revisar em escala de jogo."
    },
    {
      "component": "race anatomy/face",
      "category": "CREATE_NEW",
      "evidence": "RACES.md fornece perfil, sem modelo racial aprovado.",
      "adaptation": "TBD",
      "artRisk": "TBD",
      "technicalRisk": "Validar canvas/escala",
      "dependencies": [],
      "validation": "NOT_RUN",
      "productionImpact": "TBD"
    },
    {
      "component": "job outfit",
      "category": "CREATE_NEW",
      "evidence": "references/tacticsrpg/Docs/GameDesign/JOB_CATALOG.md",
      "adaptation": "TBD",
      "artRisk": "Identidade de classe deve permanecer entre racas.",
      "technicalRisk": "Camadas por vista/quadro",
      "dependencies": [],
      "validation": "NOT_RUN",
      "productionImpact": "TBD"
    },
    {
      "component": "Unity registration",
      "category": "REQUIRES_EXTENSION",
      "evidence": "UnitVisuals resolve perfis explicitos (atualmente OrcWarrior); novos personagens exigem registro proprio.",
      "adaptation": "Registro multi-personagem externo a esta fabrica.",
      "validation": "NOT_RUN"
    }
  ]
}
```
