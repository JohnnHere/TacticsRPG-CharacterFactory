# PixelLab via Aseprite — integração e avaliação independente

> Política vigente: o Orc principal atual é **`orc-v1` / Verde Warcraft** (`characters/orc-v1/`), com política `attack-only-v1` (espada e machado ocultos em `Idle`, `Walk`, `Unarmed`, `Hit` e `Defeat`, visíveis apenas durante `visibleInterval` do `Attack`). Aseprite é a ferramenta mestre; PixelLab autorizado auxilia poses e estudos. Os conceitos antigos descartados (`orc-01*` V1–V4 e `orc-pixellab-07` V4 Reimaginado) foram removidos do repositório. Os estudos atuais estão em `Biblioteca de Arte/index.html` e as ideias reservadas em `ideas/unique-characters-or-npcs/`.

**Interface adicional autorizada em 2026-10-23:** [MCP oficial PixelLab](PIXELLAB_MCP.md), configurado e autenticado. Pedidos podem rodar sem UI; importação, retoque e mestres continuam no Aseprite. Correção do criador: Vigia e Matriarca são ideias de **personagens únicos jogáveis OU NPCs**, reservadas em `ideas/unique-characters-or-npcs/`; a classificação apenas como NPC abaixo é histórica e foi substituída.

## Correção vigente — avaliação do criador em 2026-10-23

**Licença ativa: PixelLab Pro**, confirmada explicitamente pelo criador. Selecionar e registrar o modelo real na interface. O nome histórico “Create S-XL image (pro)” corresponde a pedidos cujo seletor estava em Pro; não confundir nome do comando, modelo e plano da conta.

O criador rejeitou os quatro Idles locais do refino v2 por aspecto quebrado e a caminhada 07 por orientação torta; o Walk 04 também não resolveu sua expectativa. Os PASS técnicos anteriores não constituem aceitação visual. **Não reutilizar compressão/translação de faixas do tronco como solução automática de Idle.** Examinar articulação contínua, direção fixa, apoio e fechamento em reprodução, além da folha de poses. A observação do criador sobre respiração não é a causa da implementação inadequada.

Vigia do Passo e Matriarca foram reservados em `ideas/npcs/` como ideias futuras de NPC, sem direção racial/genérica. Veterano Ágil deve receber rebranding completo: Orc atlético, sem aspecto gordo/inchado, paleta contida e armadura imponente articulada que permita agilidade sem parecer pesada. Infante mantém rosto e imponência da armadura como elementos apreciados; cabelo deve ser revisto. Rodada corretiva em `experiments/pixellab-orc-refinement-v3/`; nenhuma aprovação global inferida.

Decisão expressa do criador em 2026-10-23: incorporar **PixelLab pela extensão oficial para Aseprite** ao fluxo de produção de arte. Essa autorização atualiza a restrição anterior a geradores externos/serviços especializados especificamente para PixelLab via Aseprite. Aseprite continua sendo o editor e o arquivo `.aseprite` salvo continua sendo o mestre de trabalho. Registrar corretamente a geração PixelLab e os retoques posteriores; não descrever geração em nuvem como desenho manual ou geração local do Aseprite.

## Estado e instalação

Atualização de 2026-10-23: refino concluído com três caminhadas PixMiniMax de 16 quadros, quatro Idles locais e três novas chamadas de conceito Pro (Infante e dois indivíduos adicionais). Evidência atual: `reports/orc-pixellab-refinement-v2.md`; 14 mestres/94 quadros conferidos e 306 comparações de pixels visíveis na apresentação. A descrição abaixo registra a instalação e a primeira rodada, não o total acumulado.

Extensão oficial **PixelLab 0.4.130 instalada** a partir de `PixelLab.aseprite-extension`, baixado pelo criador em Documentos. Pacote SHA256 `c6471eb7634a2f842159b47f72b726ca6a4dc85776eaf8faad650f7ed08e3a22`; 652 arquivos extraídos e conferidos em `%APPDATA%/Aseprite/extensions/pixellab`. Painel PixelLab e Create image Pro abertos no editor; permissões iniciais concluídas pessoalmente pelo criador. Funcionamento comprovado por uma geração Pro (quatro saídas, três selecionadas) e seis animações reais de oito quadros. Há nove mestres de revisão e 51 quadros exportados/comparados pelo bridge; a prévia também passou em 51 comparações RGBA. Consultar `reports/pixellab-extension-install.json`, `reports/pixellab-integration-status.json` e `node tools/pixellab-status.mjs` para evidência local. O status automático detecta arquivos, sem ler credenciais, e não prova autenticação.

Verificação posterior, em 2026-10-23: o criador assinou PixelLab Pro e três chamadas adicionais de geração Pro concluíram pela extensão oficial sem bloqueio de login. O mesmo lote produziu oito pedidos de animação V3 para quatro candidatos. Não guardar dados da conta; o débito efetivo continua `NOT_EXPOSED`. Evidência e resultados: `experiments/pixellab-independent-orc-round2-v1/provider-status.json` e `reports/orc-pixellab-round2-status.md`.

Instalador repetível: `tmp/pixel-venv/Scripts/python.exe tools/install-pixellab-extension.py CAMINHO_DO_PACOTE`. Valida identidade, caminhos/links, tamanho e conflitos antes de escrever; versões diferentes existentes não são sobrescritas. Não copiar o pacote ou `package.json` da extensão para o Git: o pacote obtido na conta pode conter informação de autenticação. Somente versão/hashes e metadados públicos vão aos relatórios.

Compatibilidade batch: PixelLab 0.4.130 tenta construir `Dialog` na inicialização, causando erros quando não há GUI. O bridge agora define `ASEPRITE_USER_FOLDER=tmp/aseprite-batch-profile` somente nos subprocessos batch. A instalação e o perfil do usuário continuam na GUI normal. Assim exportações/testes não inicializam PixelLab nem fazem chamadas de geração. Dois testes reais de descoberta/bridge passaram após a correção. Essa separação usa a [variável oficial de pasta de preferências](https://www.aseprite.org/docs/preferences-folder/).

1. Criador entra na conta pelo site oficial. Senha, tokens e códigos são preenchidos pelo próprio criador e não entram no chat, no Git ou nos relatórios.
2. Obter a extensão pelo botão de download da conta. Registrar versão, origem pública e SHA256 do pacote; guardar o instalador somente em diretório local ignorado, sem URLs assinadas ou credenciais nos relatórios.
3. Instalar pelo gerenciador de extensões do Aseprite (`Edit > Preferences > Extensions > Add Extension`) ou por extração no diretório de extensões conforme o formato oficial. Preservar qualquer versão anterior.
4. Abrir/reiniciar o editor com os documentos do criador salvos. Permissões de arquivos/conexão e eventual autenticação da extensão são etapas verificadas na instalação; o criador conclui diretamente os diálogos sensíveis que exigirem sua intervenção.
5. Conferir `Edit > PixelLab > Open plugin`, disponibilidade da conta e ferramenta de criação. Somente após isso registrar instalação operacional. Uma geração real salva é evidência separada de funcionamento.

O serviço executa modelos em nuvem e utiliza a conta/plano/créditos do criador. Não comprar assinatura, upgrade ou créditos automaticamente. Confirmar a disponibilidade real da conta antes de gerar; não afirmar custo zero ou economia de tokens sem medição. O bridge batch de exportação continua local e não passa a ter uma API PixelLab por instalar a extensão.

## Experimento independente e seleção vigente (`orc-v1`)

O experimento independente no Aseprite + PixelLab resultou na seleção do **`orc-v1` (Verde Warcraft)** como referência principal do projeto (`characters/orc-v1/`, integrado no `TacticsRPG` como `OrcWarrior`). Os conceitos anteriores descartados (`orc-01*` V1–V4, estudos V5 e `orc-pixellab-07` V4 Reimaginado), bem como o antigo piloto `Human Warrior Pilot` e `character_style_anchor_v1.png`, foram removidos dos dois repositórios.

- **Arquitetura obrigatória de criação/ampliação de classes e raças — Caminho B (agnóstica de ferramenta):** mesmo ao usar PixelLab (assim como `Pixel Here`, Aseprite puro ou qualquer outra ferramenta de geração de assets), toda criação ou expansão de classes (`63` Jobs) e raças (`28` raças) animadas deve partir de **manequim/esqueleto 3D invisível em background (headless)** para anatomia (`5,0–5,5` cabeças / perfil corporal), as 4 câmeras diagonais reais (`front_r`, `front_l`, `back_r`, `back_l` em `35°–40°`, zero `flipX`), luz topo-esquerda `~45°` chapada, `groundY` cravado, camadas de ataque (`weaponBack -> body -> weaponFront -> handFront`) e rotação/queda 3D genuína, usando o PixelLab + Aseprite como **camada de verniz e masterização Pixel Art nativa `128×128` / `256×256`**, e validando sempre o **Gate Cirúrgico de 2 Quadros (`1 Idle` + `1 giro/queda 3D` lado a lado com `OrcWarrior`)** antes de disparar qualquer lote.
- Ao gerar estudos futuros de outros personagens/raças no PixelLab, iniciar sempre em documento limpo sem copiar pixels ou paletas de outro indivíduo como molde automático, usando `OrcWarrior` (`orc-v1`) apenas como referência visual de qualidade, clareza tática e separação de armas (`attack-only-v1`).
- Toda finalização, registro, retoque de ciclo e empacotamento continuam ocorrendo no Aseprite (`.aseprite` mestre) com validação pelos portões de qualidade em [`ARTISTIC_QUALITY_GATES.md`](ARTISTIC_QUALITY_GATES.md).

## Referências oficiais verificadas

- [Instalação PixelLab no Aseprite](https://www.pixellab.ai/docs/installation)
- [Formas oficiais de usar PixelLab](https://www.pixellab.ai/docs/ways-to-use-pixellab)
- [FAQ — execução em nuvem e uso da conta](https://www.pixellab.ai/docs/faq)
- [Init image é opcional; criação e edição](https://www.pixellab.ai/docs/getting-started)
- [Formato e instalação de extensões Aseprite](https://www.aseprite.org/docs/extensions/)
