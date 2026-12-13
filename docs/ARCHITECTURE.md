# Arquitetura v0.1

## Bridge Aseprite (2026-10-22)

src/aseprite.mjs fornece descoberta/configuracao local, templates/forks, exportacao RGBA/timing/metadados/tilemaps, builds imutaveis, preview e aplicacao transacional de slots baseline. tools/aseprite/bridge.lua usa a API nativa em processo batch separado. Configuracao por ASEPRITE_PATH ou config/aseprite.local.json ignorado; nenhuma dependencia nova. Tipos genericos de assets ficam em assets/<kind>/<id>/source/; builds em dist/editor/<id>/<hash>/. O editor e opcional para os comandos legados. Contrato e limites em [ASEPRITE.md](ASEPRITE.md).

Node.js >=20, modulos ESM e pngjs 7.0.0. JSON como fonte de dados, sem banco, servidor, bundler ou chaves. Tudo local apos npm ci. LibreSprite opcional. Node substitui o Python sugerido na conversa porque esta maquina ja tinha Node utilizavel; contratos JSON e PNG sao portaveis.

src/core.mjs: caminhos confinados, IDs, JSON, inventario e hashes. references.mjs: snapshot, manifestos e catalogos. workflow.mjs: fichas, contexto, prompts e previews. recipes.mjs: receitas raciais/de Job e arquivo de versoes/imagens. images.mjs: PNG, medicao, composicao e validacao. cli.mjs: comandos e gates. config/style.json deriva regras das fontes e nao torna propostas em canone. unity/ contem apenas importador de staging.

characters/<id>/character.json e fonte editavel. identityId identifica individuo; id identifica pacote/roupa. reviews.json guarda decisoes informadas pelo operador. assets.json guarda historico de entradas e camadas. concepts/ e separado de sprites/ para impedir que canvas conceitual vire exportacao. source/ guarda fontes 2D originais. handoff/ e pacote para agente/provedor. reports/ e evidencia de validacao. dist/ e build imutavel local, ignorado no Git.

## Gates e hashes

Gate concept: ficha + conjunto de PNGs de conceito + snapshot de referencias. Marco base: ficha + fallback/quatro vistas + snapshot, permitindo adicionar animacoes sem invalida-lo. Gate consistency: ficha + todos os sprites + snapshot. Gate in-game usa mesmo conteudo final e evidencia de PlayMode fornecida pelo operador. Alterar arquivo/ficha/snapshot invalida gates correspondentes. Ultima rejeicao de cada gate vence; manter um registro aprovado antigo nao permite burlar changes_requested.

Review registra declaracao humana, nao autentica o operador. Agentes seguem AGENTS.md e so registram decisao explicitamente dada pelo criador. Pacotes marcados como `reference_only` sao bloqueados para aprovacao/exportacao. Export exige Gates1/2 atuais; Gate3 fica pendente ate jogo real. Builds incluem hashes de conteudo/revisoes, e builds antigos nao sao sobrescritos.

## Limites deliberados

- Geracao visual depende de ferramenta na sessao ou autoria em editor. CLI nao desenha novos racas/Jobs por conta propria.
- Sem inferencia de camadas a partir de PNG chapado, espelhamento, upscale/downscale de producao ou retarget de animacao.
- Validacao nao mede qualidade de clusters, identidade entre vistas, luz, mao dominante ou loop. Cores/bounds e alfa sao medidas, nao parecer artistico.
- Perfil baseline e verificacoes geometricas rigorosas podem apontar falhas em arte historica. Mantemos relatorio e original, sem corrigir automaticamente.
- Sem registro declarativo multi-personagem automático: cada perfil integrado (atualmente `OrcWarrior`) exige mapeamento explícito em `UnitVisuals`.
- O contrato de arte exige corpo/base sem arma e assets de arma separados, visíveis apenas quando equipados e invocados por ataque (`attack-only-v1`, implementado no `OrcWarrior` por variantes compostas `256×256`). O jogo atual ainda usa um unico SpriteRenderer por personagem e nao implementa overlays dinamicos por socket em tempo real.
- O sync depende de fontes esperadas e confere 28/63; mudanca de catalogo exige revisao do importador. Catalogos/fichas locais usam IDs que ainda nao sao canone runtime.
- A geracao por IA pode variar mesmo com referencias e prompts identicos; os artefatos aprovados sao o contrato visual persistente.

## Evolucao indicada e diretriz permanente (Caminho B — agnóstico de ferramenta)

Para escalar através das **28 raças** e **63 Jobs** sem cair em becos sem saída já comprovados (animação `2D cutout` de papelão que afunda em vez de girar em 3D, upscale de bases `~48–64 px → 128×128` em blocos grossos, ou deriva anatômica/de luz entre centenas de frames gerados só por texto), toda criação e ampliação de classes e raças segue o **Caminho B**, **independentemente de usar `Pixel Here`, `PixelLab`, Aseprite puro ou qualquer ferramenta futura**:

1. **Chassi/Manequim 3D Invisível (Headless):** um esqueleto/manequim 3D articulado em background fornece proporção racial exata (`5,0–5,5` cabeças / perfil corporal), as 4 câmeras diagonais reais (`front_r`, `front_l`, `back_r`, `back_l` em `35°–40°`, zero `flipX`), iluminação chapada topo-esquerda `~45°` (sem degradê 3D liso), contato exato em `groundY`, separação física das 4 camadas de ataque (`weaponBack -> body -> weaponFront -> handFront`) e rotação 3D real em `Walk`, `Attack`, `Hit` e `Defeat` (queda volumétrica no solo).
2. **Verniz e Masterização Pixel Art 2D Nativa (`128×128` / `256×256` em `.aseprite`):** a ferramenta 2D escolhida estiliza e refina os passes na resolução nativa (contorno `#0C0F12` 1 px, clusters `≥ 2×2 px`, alfa binário `0/255`, paleta travada `24–48` cores) gerando mestres `.aseprite` editáveis validados por `master-check` e `guardrails-check --mode strict`.
3. **Gate Cirúrgico de 2 Quadros e expansão controlada:** nunca produzir 28×63 combinações nem lotes completos de 20–32 clipes de uma vez; toda nova classe, raça ou variante começa validando **2 quadros cirúrgicos (`1 Idle` + `1 giro/queda 3D`) lado a lado com o `OrcWarrior`**, avança para 4 vistas + 1 clipe representativo em 1× e só então expande o pacote para `stage-quarantine`.
