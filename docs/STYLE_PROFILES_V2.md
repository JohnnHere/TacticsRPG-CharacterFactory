# Identidade artística V2

O [registro versionado](../config/style-v2/profiles.json) define nove perfis candidatos. A [memória](PRODUCTION_MEMORY.md) seleciona as revisões pelo campo `styleProfiles` e fornece os estados de produção. Consulte a memória antes de resolver o perfil. Exportar não ativa receitas, aprova arte ou concede direitos de treinamento.

## Recuperar e comparar

Execute na raiz da fábrica.

```powershell
node src/cli.mjs context --race Orc --job Archer
node src/cli.mjs production-resume --character OrcBrawler --version playtest-v3
node src/cli.mjs conflict-check --character OrcBrawler --operation review
node src/cli.mjs style-profile
node src/cli.mjs style-profile --race Orc --job Archer
node src/cli.mjs style-profile --character OrcBrawler --version playtest-v3
node src/cli.mjs style-export --character OrcArcher
node src/cli.mjs style-audit
```

O último comando recompõe a [prancha interativa](../reports/style-v2/board.html) e a [auditoria com hashes](../reports/style-v2/audit.json) dos PNGs existentes. Abra a prancha em 100% no desktop. Compare cor, valores e silhueta, depois confira a leitura do Job sem equipamento em 1× nos pisos de Proving Grounds durante a revisão artística.

## Herança e governança

- **UniverseStyleProfile** fixa a grade 128×128, groundY 126, contorno de 1 px #0C0F12, luz superior esquerda a cerca de 45°, sombras em degraus, quatro vistas sem espelhamento, equipamento independente e Idle de 2.200 ms.
- **RaceStyleProfile** acrescenta o [padrão Orc](ORC_VISUAL_STANDARD.md). A referência é adulta, robusta, careca, com pele oliva, mandíbula forte e presas legíveis. A meta é de 5 a 5,5 cabeças e 116 a 122 px úteis. Variam rosto, musculatura, postura e roupa. Personalizações exigem pedido explícito.
- **JobStyleProfile** também herda do universo. Warrior usa armadura e metal escuro, Brawler se distingue pela guarda e pelas faixas, Archer pela postura e proteção leve. Selecionar apenas o Job permite reutilizá-lo sem assumir uma raça.
- **CharacterStyleProfile** combina raça e Job com a versão individual. O Warrior V11 é a única referência de estilo aprovada e o Gate 3 continua pendente. Brawler V3 é estudo de movimento histórico e V4 é o playtest careca atual. Ambos aguardam revisão. Archer V1 aguarda decisão sobre C01.

O esquema V2 usa chaves como `race/orc@1`. Ao evoluir uma definição, crie outra revisão, preserve a anterior e atualize as seleções e os pais pertinentes. O [resolvedor](../src/style-profiles.mjs) reúne listas complementares e registra a origem das regras. Ciclos, pais ausentes, combinações incompatíveis e alterações de contratos protegidos interrompem a resolução. Consulte a origem, explique o impacto, ofereça uma alternativa e peça confirmação antes de qualquer desvio. Registre a decisão pelo fluxo de exceções da memória, limitada a personagem, versão e etapa. Uma exceção não reescreve a âncora.

## Evidência visual

A auditoria cobre 544 quadros dos três pacotes e 162 quadros de nove estudos históricos. Estudos bloqueados servem apenas para diagnóstico. O conceito bruto C01 tem fundo e escala diferentes e ficou fora das métricas de sprites. O undead-01 carece de clipe nativo comparável.

| Idle, 20 quadros cada | Cores | Altura × largura médias (px) | Ocupação | Luma /255 | Saturação | Transições | Borda em tinta |
|---|---:|---:|---:|---:|---:|---:|---:|
| Warrior V11 | 27 | 119,95 × 81,65 | 36,19% | 43,399 | 0,284 | 62,26% | 99,93% |
| Brawler V3 | 23 | 117,55 × 71,75 | 30,42% | 43,370 | 0,436 | 45,58% | 100% |
| Brawler V4 | 23 | 115,05 × 71,75 | 30,04% | 43,954 | 0,440 | 45,50% | 100% |

A luminosidade média é próxima. O Warrior concentra mais neutros (50,05% contra 18,28% no V4), com silhueta mais larga e mais transições internas. O Brawler V4 tem mais verdes da rampa de pele (30,63% contra 2,95% no Warrior). Convém verificar a altura do V4 em 1× antes de decidir qualquer correção. O limite inferior é uma referência de revisão visual.

A caixa envolve pixels visíveis. A ocupação usa o quadro inteiro. A densidade estima a fração de vizinhos horizontais e verticais visíveis com RGB diferente. A auditoria separa a silhueta em oito faixas horizontais e a luma em oito intervalos, usando 0,2126 R + 0,7152 G + 0,0722 B. O deslocamento dos pixels claros é compatível com luz superior esquerda nos 60 Idles. Essa medida não determina o ângulo físico nem a anatomia. As durações vêm dos clipes. O Idle segue 400/450/500/450/400 ms. Caminhada, ataque desarmado, impacto e queda somam respectivamente 1.280, 450, 450 e 700 ms por ciclo.

## Paleta e interoperabilidade

Os 27 tons do Idle V11 foram conferidos nos 20 quadros e na GPL histórica. A classificação proposta agrupa seis verdes, cinco marrons de couro, cinco vinhos de tecido, dez neutros e uma tinta. São estimativas por correspondência de cor, sem máscaras semânticas. As rampas inferidas no relatório são uma segunda leitura por classificação RGB. Os tons escuros de cada rampa orientam as sombras. O subconjunto racial sugerido começa com cinco verdes e reserva #748B36 para comparação. O ferro escuro compartilhado começa em #14141A e a variante da âncora em #181A20. Cada Job seleciona materiais pertinentes. Nenhum Orc precisa usar armadura ou esgotar a paleta.

Cada [pasta exportada](../reports/style-v2/exports/) contém os seguintes contratos.

| Arquivo | Uso |
|---|---|
| profile.json | Perfil resolvido da fábrica para outros motores, com regras, origens, hashes, governança e ritmo. |
| pixel-here.style.json e suggested.gpl | StyleProfile nativo 2.0.0 com soft_snap e subconjunto recomendado. |
| pixel-here.reference.json e idle-v11.gpl | Somente nas seleções Orc. Os 27 tons em exact_lock destinam-se à conferência da âncora. |
| pixel-here.template.json | Modelo legado de masterize_external_art com marcadores para caminhos absolutos. |

Exemplo de construção do argumento MCP sem executar produção.

```powershell
$export = node src/cli.mjs style-export --character OrcArcher | ConvertFrom-Json
$style = Get-Content (Join-Path $export.folder 'pixel-here.style.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$payload = @{
  character_spec = @{ schema_version='2.0.0'; character_id='ValidationOnly'; display_name='Validation only' }
  style_profile = $style
}
$payload | ConvertTo-Json -Depth 20
```

Envie o objeto a `validate_character_spec`. A identidade mínima testa apenas o contrato. O MCP V2 aceita o mesmo campo `style_profile` em `masterize_animation`. A projeção leva tamanho, solo, tinta, luz, orçamento de saturação, paleta e rampas. A fábrica mantém herança, silhueta, sinais de Job, aprovações e gates. Para que outro motor use esses dados, leia `profile.json` separadamente. O endpoint legado recebe `reference_palette_path` e aproxima cores próximas em OKLab até 0,045. Para aceitar a hierarquia ou garantir bloqueio exato, esse endpoint precisaria implementar tais campos e sua validação.

O [registro MCP](../reports/style-v2/mcp-validation.json) documenta a análise do Idle e a validação de 17 arquivos pelo Pixel Here 0.1.0. O [relatório local](../reports/style-v2/pixel-here-validation.json) confere esquema, modelo e ordem das cores GPL. Para repetir localmente com o ambiente do motor já instalado, use os comandos abaixo.

```powershell
& '../../Pixel Here/.venv/Scripts/python.exe' -B tools/check-style-pixel-here.py '../../Pixel Here'
node --test test/style-v2.test.mjs
```

Ao atualizar as exportações, repita os dois validadores e preserve as evidências por SHA-256. Os testes verificam os arquivos publicados contra os relatórios. Nenhum desses comandos chama geração de arte.
