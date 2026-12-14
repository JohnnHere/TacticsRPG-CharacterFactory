# Homologação do Pixel Here V2 · 13/12/2026

**Resultado parcial para produção supervisionada.** A fábrica conduziu um Idle de cinco quadros pelo MCP global até o ZIP. O ensaio demonstra interoperabilidade técnica em uma vista. Permanecem bloqueados o uso autônomo do manifesto exportado e qualquer inferência de aceite artístico. O rig V2 segue experimental. O teste não qualifica as demais animações, as quatro vistas de um personagem novo ou um lote de produção.

Motor 0.1.0, contrato 2.0.0, Blender 4.2.9 e Aseprite 1.3.18.6. O diagnóstico da fábrica retornou zero erros de referências. A [pasta experimental](../experiments/pixel-here-v2/) reúne requisições, respostas, fontes, controles e [comparação visual](../experiments/pixel-here-v2/comparison.html). As operações de motor passaram pelo MCP. A fábrica selecionou entradas, preparou diretórios e o manifesto auxiliar, leu PNGs, comparou hashes e montou a prancha. Sem geração externa, treinamento, publicação ou modificação dos repositórios consumidores.

## Matriz de suporte observado

| Área | Operações MCP | Resultado e limites |
|---|---|---|
| Descoberta | get_capabilities, doctor | 47 ferramentas declaradas. Disponibilidade de Blender e Aseprite comprovada por execução. |
| Personagem | validate_character_spec | Aceitou robust_orc, rig v2, braços articulados, perfil plano e Idle frontal direito. O validador indicou 42 ossos e o arquivo reaberto registrou 39. Verificar a contagem real por rig. |
| Estilo | validate_style_profile, apply_style_profile | O JSON plano com soft_snap é válido para CharacterSpec e masterização. O validador hierárquico recusou esse formato e o caminho do profile.json resolvido produziu erro interno de tipo. A projeção standalone com restricted_ramps e tipos explícitos funcionou. Herança nativa completa do registro da fábrica permanece sem validação. |
| Biblioteca | list_motion_clips, inspect_motion_clip, retarget_motion | Nove clipes. idle_combat 1.0.0 aplicado em Blender, cinco poses distintas, 2.200 ms. O ID de biblioteca foi recusado em motion_preset. São seletores diferentes. |
| Guias | render_animation_guides | Produziu cel_rgba, mat_id e .blend reaberto. O preset idle_cycle nesta configuração gerou cinco imagens idênticas. O caminho de retargeting da biblioteca produziu movimento. |
| Mestre | masterize_animation | PNGs 128² e .aseprite com body e ink. Reabertura, igualdade RGBA, tags e tempos confirmados. A auditoria de imagem variou entre FAIL e WARNING. |
| Temporal | audit_animation_consistency, generate_temporal_report | 52 clipes históricos e ensaio auditados. Relatórios JSON, HTML e pranchas locais. Identidade sem máscaras inconclusiva. |
| Bundle | export_production_bundle | ZIP, evidências, fontes e hashes verificados. Ação depende da organização de pastas. Tempos ausentes no campo nativo do clipe. |
| Fora da prova | build_character_rig isolado, ajuste monocular, geração externa, pipeline completo de todas as classes | Sem conclusão de suporte operacional para estes caminhos. |

Os [registros MCP](../experiments/pixel-here-v2/mcp.json) usam name, args e v para operação, parâmetros e resposta. O [registro 3D](../experiments/pixel-here-v2/rig.json) preserva a adaptação do movimento. A [saída dos guias](../experiments/pixel-here-v2/guides/render_guides_manifest.json) registra o preset de controle. Os [controles de masterização](../experiments/pixel-here-v2/controls.json) preservam as comparações. Os caminhos absolutos são os da execução original.

## Auditoria retrospectiva

A [medição da fábrica](../reports/style-v2/audit.json) fornece hashes, paletas e ocupação. A nova análise MCP utilizou os quadros na ordem do manifesto, tempos reais, quatro vistas, loop para Idle e Walk, groundY 126, tinta #0C0F12 e a GPL de 27 tons como **comparador**. Clipes com equipamentos podem usar telas e tons diferentes. Registros compactos por clipe contêm argumentos, veredito, achados, incertezas e métricas por quadro na ordem caixa, região estimada da cabeça, cores, deslocamento de luz X e Y.

| Acervo | Quadros | PASS | WARNING | FAIL |
|---|---:|---:|---:|---:|
| [Warrior V11](../experiments/pixel-here-v2/W11.json) | 288 | 15 | 3 | 14 |
| [Brawler V3](../experiments/pixel-here-v2/B3.json) | 128 | 12 | 0 | 8 |

Os resultados contam clipes e representam triagem. A aprovação do Warrior é restrita a estilo. Brawler V3 é histórico, V4 careca continua a referência de aparência em revisão.

- **Anatomia e proporções.** Idle V11 mede em média 119,95 × 81,65 px e V3 mede 117,55 × 71,75 px. Ocupam 36,19% e 30,42% do quadro. A armadura amplia a silhueta do Warrior. O Brawler exibe mais pele e guarda aberta. Sem esqueleto registrado junto aos sprites históricos, as caixas 2D não provam comprimento de membros nem contagem de cabeças.
- **Paleta e iluminação.** São 27 e 23 tons no Idle, com luma média 43,399 e 43,370 em 255 e saturação 0,284 e 0,436. Os 20 quadros de cada Idle são compatíveis com iluminação superior esquerda. Os neutros do Warrior e a maior área de pele do Brawler explicam parte da diferença. Cores adicionais em ações devem ser revistas por material.
- **Movimento.** Os quatro Walk de cada personagem passaram. O Idle frontal segue 400/450/500/450/400 ms. A altura do Warrior desce e retorna de 122 para 120 px e a do Brawler sobe de 118 para 120 px. Ambos retornam à altura inicial. Em V3 todos os oito FAIL são estimativas de tamanho da cabeça em Idle traseiro, Hit e ataque desarmado. O escorço do braço no soco continua exigindo revisão 3D.
- **Acessórios.** O coque visível na V3 é a personalização rejeitada pelo criador, corrigida na V4. A faixa integra a roupa. Os testes adicionais com category bandana e pauldron no Idle frontal deram UNCERTAIN_INSUFFICIENT_EVIDENCE mesmo com PASS global. Não há prova automática de permanência ou desaparecimento. Conferir máscaras e oclusões.
- **Archer C01.** O [molde e o bruto](../characters/orc-archer/v1/C01/) existem apesar do texto anterior da sessão. O molde especifica 5,25 cabeças, 1,92 m, meia largura dos ombros de 0,307 m e câmera de 37,5°. O bruto mostra capuz, couro, fivela média e gradações suaves. A proveniência registra tira central e dedos mais fechados que o pedido. As luzes no alto à esquerda são compatíveis visualmente. O JPEG de fundo cinza convertido em PNG de 1024² não permite comparação de paleta nativa, altura útil ou continuidade temporal. Conceito segue pendente.

### Separação entre defeitos, suspeitas e falsos positivos

**Comprovados.** O coque da V3 contraria a decisão do criador. O bruto do Archer ainda difere do pedido em figurino e acabamento. No ensaio há repetição integral de quadros com o preset, divergência na contagem de ossos e perda dos tempos no campo nativo do bundle.

**Suspeitas.** No Brawler back_r/Idle, a estimativa de área craniana salta de 331 para 585 px entre F00 e F01 enquanto a altura sobe um pixel. Revisar a segmentação junto à faixa e ao ombro. No Hit frontal F02 a estimativa de raio cresce 22,9%. Sem máscara, não atribuir a deformação ao desenho. Os dois Hit traseiros do Warrior e demais avisos permanecem triagem.

**Falso positivo confirmado.** Em Warrior front_r/AttackSwordA F05, a caixa de cabeça [90,33,100,57] cobre a ponta da espada. A caixa global também inclui equipamento. Não redimensionar o crânio a partir desse sinal. Os outros 11 clipes armados com FAIL precisam de conferência individual. A presença de arma ou cores externas ao Idle não basta para condenar o corpo.

## Experimento e recomendações

1. Recuperado o perfil Brawler playtest-v3 de 15 cores. O manequim mínimo robust_orc tem alvo de 5,2 cabeças, 5,098 efetivas segundo o retargeting. O ensaio não copia o coque. Os parâmetros explícitos estão em mappedSpec no registro MCP. Sem material_type, a pele caiu na paleta global e recebeu marrons apesar do PASS. Com skin, cloth, leather e outline declarados, a pele recebeu os cinco verdes. O suporte a metal sem rampa própria é limitado. Recomenda-se acusar fallback por material no veredito.
2. O campo silhouette_alpha_preserved indica preservação da ocupação neste ensaio. Os 1.192 valores de alfa parcial passaram a 255, sem mudança da máscara visível. Recomenda-se separar igualdade byte a byte de preservação de máscara e explicitar o limiar.
3. O preset repetido não deve passar como movimento. Recomenda-se expor presets, IDs de biblioteca e número de poses distintas na validação. No caminho da biblioteca, o .blend reabriu com cinco marcadores e desvio ósseo máximo de 0,0000005.
4. Em soft_snap o F03 atingiu 0,0846 de mixels para teto 0,08. A GPL gerada inclui preto #000000 fora da sugestão original. A auditoria contra essa sugestão apontou cinco avisos. A checagem interna contra a paleta produzida não detectou desvio. Alterar somente para exact_lock reduziu o máximo para 0,0677 e eliminou os avisos temporais. No segundo controle, alinhamento desligado e alturas 118/119/120/119/118 deram 0,063 e deriva horizontal de 1,89 px. O [temporal](../experiments/pixel-here-v2/temporal/Control/temporal_report.html) passou. O [relatório de imagem](../experiments/pixel-here-v2/control/audit_report.json) mantém WARNING pelo piso de 16 cores acima do orçamento de 15. Recomenda-se conciliar orçamento e perfil e indicar qual paleta foi comparada. O controle exato é experimental.
5. O primeiro pacote contou 17 arquivos como mestres ao receber o diretório de trabalho. Isolar o .aseprite reduziu para um. O [bundle estruturado](../experiments/pixel-here-v2/structured/production_bundle.json) identifica Idle pela subpasta e preserva o [manifesto auxiliar](../experiments/pixel-here-v2/structured/package/factory-manifest.json), porém clips.front_r/Idle.durations_ms ficou vazio. Recomenda-se receber os tempos explicitamente, validar a quantidade e emitir erro se ausentes. Verificar integridade do ZIP e de cada arquivo. Nenhum pacote deste ensaio está autorizado para o jogo.

## Reproduzir as verificações

Execute na raiz da fábrica. Os testes leem evidências congeladas desta sessão, sem iniciar o motor. A prancha usa apenas PNGs existentes.

~~~powershell
node --test test/pixel-here-qualification.test.mjs test/style-v2.test.mjs test/memory.test.mjs
node tools/pixel-here-comparison.mjs
~~~

Para repetir a homologação ao vivo, redescubra o MCP, resolva o perfil atual e reutilize os argumentos arquivados substituindo as raízes de entrada e de saída por caminhos locais e uma nova pasta experimental. Refaça os hashes e as conferências com os novos retornos. Exija do motor tempos recuperáveis antes de liberar um leitor autônomo. Não alterar os resultados anteriores para simular aprovação.

---

## Atualização · 13/12/2026 — Conexão Completa MCP V2 (Prompt 08)

Após a homologação inicial acima (preservada intacta em `experiments/pixel-here-v2/`), todas as quatro lacunas técnicas registradas foram corrigidas no motor `Pixel Here` e a `TacticsRPG-CharacterFactory` recebeu integração nativa com o servidor MCP V2 global (`src/pixel-here-v2.mjs`, zero dependências npm externas, protocolo JSON-RPC 2.0 sobre stdio).

### Lacunas da homologação inicial fechadas no motor

1. **Validação de estilo (`validate_style_profile` / `apply_style_profile`):** o motor agora aceita diretamente tanto o `profile.json` resolvido da fábrica (`schemaVersion: 2`, `profiles: list[str]`, `rules`, `productionColors`, `sharedMaterials`, `referencePalette`) quanto o `pixel-here.style.json` plano (`soft_snap`), sem erro interno de tipo.
2. **Transparência e fallback de materiais (`apply_style_profile`):** passou a distinguir explicitamente `alpha_binary_mask_preserved` de `alpha_byte_exact` (contando `partial_alpha_pixels_binarized`) e a listar todos os `material_fallbacks` e `warnings` quando algum material recai em `global_palette`.
3. **Validação de personagem e biblioteca de movimentos (`validate_character_spec`):** passou a reportar a contagem exata de ossos do `.blend` reaberto (`65` para `tripo_universal` male/female, `33` para `quadruped`, `39` para `v2`, `19` para `v1`), aceitar diretamente qualquer `clip_id` dos **23 clipes** da Motion Library (incluindo `attack_bow_shot`, `attack_melee_slash`, `block_shield_guard`, `death_standing_slump`, ações *cozy* e variações de velocidade com `speed_scale`) e informar `distinct_poses_count` (roteando `idle_cycle` para 5 poses reais).
4. **Tempos nativos no `ProductionBundle` (`export_production_bundle`):** agora recebe `clip_durations_ms`, recupera automaticamente `durations_ms` de `factory-manifest.json` ou `.aseprite` mestre e valida/bloqueia com erro explícito quando `require_durations=true` e algum clipe ficar sem durações coerentes. O verificador autônomo `verifyProductionBundle()` da fábrica continua bloqueando o bundle histórico `experiments/pixel-here-v2/structured` e aprova apenas bundles com SHA-256, ZIP e `durations_ms` íntegros.

### Comandos CLI de conexão direta (`src/cli.mjs`)

~~~powershell
node src/cli.mjs pxh-discover
node src/cli.mjs pxh-motions [--action ...] [--tag ...]
node src/cli.mjs pxh-spec --race Orc --job Archer [--mannequin male|female|quadruped] [--out spec.json]
node src/cli.mjs pxh-verify-bundle <pasta_bundle>
node src/cli.mjs pxh-qualify --race Orc --job Archer --clip attack_bow_shot --speed 1.25 --out <pasta_saida>
node --test test/pixel-here-v2-bridge.test.mjs test/pixel-here-qualification.test.mjs
~~~

> **Governança preservada:** a conexão MCP V2 nunca concede aprovação artística (`creatorApproval: "PENDING_CREATOR"`, `unityAuthorized: false`), nunca dispara treinamento nem geração externa e mantém intactas as âncoras congeladas (`dist/orc-v1/guardrails-v11/`) e as evidências históricas (`experiments/pixel-here-v2/`).
