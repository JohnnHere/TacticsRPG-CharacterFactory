# Biblioteca de pares supervisionados · V1

A biblioteca preserva evidência de processo. O único destino da exportação é a curadoria local. Nenhum comando importa dados no Pixel Here, chama um provedor, altera pesos ou autoriza utilização futura.

- [Contrato JSON Schema 2020-12](../config/training-pair-v1.schema.json)
- [Registros imutáveis](../library/training-pairs/v1/records/) e [exclusões históricas](../library/training-pairs/v1/historical-exclusions.json)
- [Painel offline](../reports/training-pairs/index.html) e [elegibilidade por ID](../reports/training-pairs/eligibility.json)
- [Pacote de curadoria orcs-v1](../reports/training-pairs/packages/orcs-v1/manifest.json) e [inventário](../reports/training-pairs/packages/orcs-v1/SHA256SUMS)

## Resultado da primeira curadoria

| Brawler playtest-v3 | Candidatos | Divergência geométrica | Revisão pendente |
|---|---:|---:|---:|
| Walk | 48 | 25 | 23 |
| AttackUnarmed | 12 | 8 | 4 |
| Hit | 12 | 10 | 2 |
| Defeat | 16 | 16 | 0 |
| Total | 88 | 59 | 29 |

Há ainda um registro RAW do OrcArcher C01 sem quadro runtime ou pixel art final. Nenhum dos 89 registros é elegível. O Warrior V11 permanece referência estética sem correspondência 3D demonstrada. A decisão sobre o coque do Brawler V3 permanece vigente. O acervo histórico preserva a versão original para inspeção. O playtest V4 não foi associado aos guias da V3.

O [adaptador histórico](../src/pair-history.mjs) confere os 394 hashes do inventário original e segue a [receita preservada](../characters/orc-brawler/playtest-v3/evidence/recipe/tools/brawler_playtest.py) e a [proveniência](../characters/orc-brawler/playtest-v3/evidence/provenance.json). As 40 exclusões são 20 Idles derivados da base anterior, 16 extremos de Hit e AttackUnarmed que reutilizam Idle e quatro F00 de Defeat que reutilizam a reação. O retrato não integra os clipes.

Dos 88 candidatos, 85 têm manifesto de esqueleto e vínculo na linha do tempo. Nos três socos front_r F01 a F03, a receita aponta para o teste cirúrgico anterior. Preservamos o manifesto 3D original, as projeções parciais, o intermediário, a prancha e os passes disponíveis. O arquivo depth_normal contém profundidade em B e componentes de normal em RG. O esqueleto completo desses três quadros está indisponível. Não usamos um esqueleto de outra execução. A GPL de 27 tons é a referência da revisão. Os índices de célula das pranchas começam em zero.

**O que revisar primeiro.** Compare a queda nas quatro vistas, depois AttackUnarmed_back_l_01, cuja silhueta invertida apresenta maior coincidência. Não aplicar espelhamento. Nos históricos, 44 silhuetas ficaram abaixo de 0,60 de interseção sobre união e 19 apresentaram desvio de proporção superior a 30%. Os alertas podem se sobrepor. A receita documenta a braçadeira perdida do contato front_l e retoques na ombreira, tira e braçadeira de back_l. O bruto do Archer registra abas, fivela e mãos divergentes. As demais diferenças podem surgir no gerador, no recorte ou no retoque. Não há evidência para atribuir todas ao gerador.

## Captura durante a produção

Fichas ativas novas recebem um manifesto vazio em `characters/<id>/source/training-pairs.json`. A fábrica precisa do vínculo explícito entre shot e destino. Ao receber os guias, o agente preenche uma entrada por quadro com caminhos relativos à raiz, separador / e arquivos dentro da fábrica. O exemplo abaixo usa caminhos ilustrativos.

~~~json
{
  "schemaVersion": 1,
  "frames": [{
    "character": "exemplo",
    "version": "v1",
    "race": "Orc",
    "job": "Brawler",
    "action": "Walk",
    "direction": "front_r",
    "index": 0,
    "guideDirection": "front_r",
    "groundY": 126,
    "files": {
      "reference3d": "characters/exemplo/source/rig.blend",
      "cel": "characters/exemplo/source/Walk_front_r_00/cel_rgba.png",
      "mask": "characters/exemplo/source/Walk_front_r_00/cel_rgba.png",
      "skeleton": "characters/exemplo/source/render_manifest.json",
      "palette": "characters/exemplo/source/palette.gpl",
      "provenance": "characters/exemplo/source/session.json",
      "pixelArt": "characters/exemplo/sprites/Walk/exemplo_walk_front_r_00.png"
    },
    "provenance": {"shotId":"Walk_front_r_00","maskChannel":"alpha"},
    "transform": "UNAVAILABLE"
  }]
}
~~~

Inclua depth, normals, materialIds, master, raw, preview, timeline, sheet, pose, renderManifest, intermediate e recipe quando disponíveis. Arquive a máscara pelo canal alfa somente quando a origem realmente tem transparência. Para pontos medidos, declare guidePoints e finalPoints como mapas de nome para [x,y] no espaço de cada imagem. A transformação afim real usa seis números [a,b,c,d,e,f] para X = ax + by + c e Y = dx + ey + f. Quando faltar evidência, mantenha UNAVAILABLE. Os campos opcionais de arquivos omitidos recebem esse marcador no registro final. Não declare um caminho inexistente para um passe opcional.

~~~powershell
node src/cli.mjs pairs-capture --id exemplo
node src/cli.mjs pairs-report
node src/cli.mjs pairs-export --name revisao-01
node --test test/training-pairs.test.mjs
~~~

prepare, import de sprite, editor-apply e export ativo capturam os vínculos declarados. Para arquivos entregues diretamente por MCP, execute pairs-capture antes de substituir os insumos e depois da masterização. Caminhos finais ainda ausentes deixam um registro RAW. Cada alteração dos arquivos ou da relação gera outro pairId. A captura idêntica é idempotente. Uma ficha sem vínculos não produz pares. Execute pairs-report para atualizar o painel e o relatório depois da captura ou revisão.

O comando pairs-history é específico do acervo inicial e pode ser repetido com as fontes originais intactas. Os registros históricos referenciam os arquivos preservados por hash. Novas capturas guardam os bytes por conteúdo em objects dentro da biblioteca. O pairId é o SHA-256 da serialização do núcleo do registro antes das decisões, em UTF-8 com indentação de dois espaços e LF final. O pacote contém cópias deduplicadas em objects por SHA-256, indexadas pelo campo object. O campo path preserva a origem. O pacote inclui RAW e divergências para inspeção, conserva os IDs da biblioteca e não aceita sobrescrita. O manifesto e todos os objetos são listados em SHA256SUMS. O pacote inicial tem 224 objetos distintos e um manifesto.

## Limites da geometria

A [medição](../src/pair-geometry.mjs) compara o alfa visível. A transformação diagnóstica uniformiza apenas a altura útil e centraliza a caixa sobre a base. Ela não recupera o recorte de produção. O painel mostra interseção sobre união (IoU), orientação declarada, comparação espelhada apenas para diagnóstico, escala estimada, proporção e groundY. Uma matriz real declarada também é avaliada separadamente.

Para a V3 usamos câmera em perspectiva de sensor 36 mm, lente de cada shot e esqueleto projetado. Conferimos ombro e cotovelo direitos contra as coordenadas de tela registradas pelo Blender. Cabeça usa a extremidade superior do osso, quadril usa a raiz da pelve e pés usam os tornozelos. Ombros, cotovelos, punhos e joelhos usam o início dos segmentos correspondentes. No estudo cirúrgico só há referências para ombro, cotovelo e punho fechado direitos. A posição da mão fechada não é o centro do pulso.

A distância ao pixel visível mais próximo testa se um ponto cabe na silhueta. Uma distância pequena pode ocultar uma identificação anatômica errada. Sem pontos finais anotados o desvio de articulação continua indisponível. Os limiares iniciais de triagem são IoU abaixo de 0,60, ganho espelhado maior que 0,10, desvio de aspecto acima de 30%, distância maior que 4% da altura do canvas, discrepância de groundY ou direção. São escolhas de triagem desta versão, sem calibração pelo criador. Não alteram aprovações. Oclusões, escorço e poses no chão exigem inspeção.

## Decisões independentes

Os estados são RAW, PENDING_REVIEW, GEOMETRY_MISMATCH, ARTISTIC_REVISION_REQUIRED, APPROVED_FOR_ART, ELIGIBLE_FOR_TRAINING e REJECTED. Um bloqueio de geometria prevalece sobre o aceite artístico na classificação agregada. A decisão de arte continua registrada em approval. Um registro incompleto permanece bloqueado.

Somente após decisão explícita e comprovada, registre arquivos individuais em `library/training-pairs/v1/reviews/<pairId>/<kind>.json`. Cada decisão contém schemaVersion 1, pairId, kind, decision, reviewer, date em ISO, scope, evidence com caminho local e evidenceSha256 do documento. O hash deve coincidir e o escopo deve identificar a finalidade e a versão. O agente confere autoria e conteúdo da decisão humana. A ferramenta confere vínculo e integridade e não autentica a identidade do signatário.

| kind | decision |
|---|---|
| art | APPROVED_FOR_ART, ARTISTIC_REVISION_REQUIRED ou REJECTED |
| geometry | VERIFIED ou GEOMETRY_MISMATCH |
| rights | CLEARED ou DENIED |
| training | AUTHORIZED ou DENIED |

O registro inicial é imutável. A listagem e o pacote recalculam o estado efetivo a partir das decisões. Para elegibilidade são necessários os quatro pareceres positivos, guia e final correspondentes, esqueleto, máscara, paleta, proveniência, transformação conhecida e ausência de divergência. Conserve as evidências anteriores ao substituir uma decisão vigente. Uma mudança de arquivos exige revisão do novo ID. Não há autorização de ingestão, execução de treino ou distribuição neste fluxo.
