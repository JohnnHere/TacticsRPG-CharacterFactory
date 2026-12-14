# Orc Archer V1 · revisão 2 do clipe representativo

13/12/2026 · front_r · VISUAL_REVIEW_REQUIRED. Conceito e base válidos. O criador rejeitou o primeiro clipe. O gate representative segue aberto e a expansão permanece suspensa.

## Diagnóstico

Na gravação Gravando 2026-12-13 233915.mp4, comparar a puxada por volta de 00:25 com o retorno por volta de 00:50. Ver [comparação](review.html) e [arte rejeitada](../representative-v1/review.png). F02–F04 substituíam a medalha peitoral por uma fivela. F03–F04 clareavam cabeça e roupa. O texto inicial da ficha e os [prompts](../representative-v1/prompt_k3_v2.txt) pediam fivela. Os quatro JPEGs nano_k* e os relatórios de passe pass_k* do Pixel Here preservam evidência dos brutos e da masterização. A [sessão anterior](../representative-v1/SESSAO.md) registra AN. Logs independentes de envio, seed e versão interna de geração são UNAVAILABLE. O primeiro [temporal](../representative-v1/temporal_attack_bow_body_only/temporal_report.json) registrou zero características persistentes. Sobreposição de paleta de 99,9% deixou passar a troca de valores.

## Retoque e verificação

Mantidos os guias 3D e poses da revisão 1, sua câmera, o Idle aprovado e as camadas independentes. Sem geração nova ou consumo de cota. O [retoque](retouch.lua) opera nos cels do mestre anterior em Aseprite batch e recupera valores do Idle nas superfícies registradas nas mesmas coordenadas. Ajusta ainda os tons dos braços, luva e mão em primeiro plano. A [verificação](verification.json) confere os 16 hashes RGBA do mestre reaberto, alfa inalterado e oito imagens do equipamento sem alteração. O mestre original está em ../representative-v1/masters/. O mestre corrente tem SHA-256 991b20aa2b8c7df5557552599a9eb59777e46a1eec200a3ac5efdb88afaca240.

O [perfil](../../continuity.json) fornece materiais ao prompt e preserva a ficha histórica vinculada às aprovações. A luma média da pele na caixa da cabeça passou de 79,35–100,1 para 79,35–80,11 no corpo. Em F03 há 12 px dos tons de ferro previstos no peito, zero no cinto. Os seis alertas sobre a versão anterior estão em [rejected-body.json](rejected-body.json) e [rejected-armed.json](rejected-armed.json). A revisão passou nas seis regiões no [corpo](body.json) e no [composto](armed.json).

Pixel Here 0.1.0 via MCP global. Ver [diagnóstico e parâmetros](mcp.json), [21 auditorias de imagem](sprites.json), [Idle](temporal_idle/temporal_report.html), [corpo](temporal_body/temporal_report.html) e [composto](temporal_armed/temporal_report.html). A medição 2D usa medalha e gola, sem passe de esqueleto ou mat_id compatível. No composto F01, oito pixels metálicos da região são cobertos pelo equipamento. Em F05 o teste de cabeça alerta sobre a caixa com equipamento. Sem equipamento apenas um pixel de contorno em (137,89) diverge do Idle na região medida. Preservar a revisão humana. O validate da ficha cobre os oito slots Idle e avisa repetição F01/F03 na respiração. A verificação do tiro é separada. Os quatro vínculos de pose continuam RAW, sem curadoria, ingestão ou treino. Nenhuma alteração no jogo.

Próximo passo do criador é rever em 1× e zoom inteiro antes de decidir sobre o lote.
