# VISUAL GUARDRAILS — Domínios Estendidos (Ícones, VFX, UI e Retratos)

> **Complemento operacional de [VISUAL_GUARDRAILS.md](VISUAL_GUARDRAILS.md).** Define travas técnicas fechadas para os próximos domínios de arte do `TacticsRPG` (63 Jobs, habilidades/DoT, diálogos e HUD) antes que o primeiro asset seja gerado.

---

### 1. ÍCONES DE JOBS, HABILIDADES, STATUS E EQUIPAMENTOS

| Parâmetro | Regra Fixa |
|---|---|
| **Canvas nativo** | **`32×32 px`** (habilidades, Jobs, itens no HUD) ou **`16×16 px`** (tags compactas de status sobre unidade). **Proibido** gerar arte `256–1024 px` e reduzir por downscale. |
| **Acabamento e contorno** | Pixel art nativo no Aseprite (`.aseprite` mestre), alfa binário (`0/255`), **0% anti-aliasing**, contorno externo contínuo de **1 px em `#0C0F12`** (`≥ 95%` perímetro escuro). |
| **Paleta e leitura** | **6–16 cores** por ícone `32×32` (`≤ 10` em `16×16`). Silhueta única e centralizada (margem livre `≥ 2 px` nas 4 bordas), sem texto nem fundo quadrado embutido (a moldura pertence à UI). |
| **Coerência de família** | Materiais de metal/couro/madeira puxados de `config/master-materials.gpl`; cores elementais de magia/DoT respeitam semântica fixa (Fogo = âmbar/laranja, Gelo = ciano-gelo contido, Raio = amarelo-claro, Veneno/DoT = verde-ácido/roxo-escuro, Cura = esmeralda/dourado suave). |
| **Validação automática** | `node src/cli.mjs guardrails-check --input <png> --kind icon` (`0 FAIL`). |

---

### 2. VFX DE MAGIA, GOLPES E STATUS (DoT)

| Parâmetro | Regra Fixa |
|---|---|
| **Densidade de pixel** | Mesma grade percebida dos personagens (**`~87 px/u`**, `PPU = 100`, `scale = 1,0–1,15`). **Proibido** partículas suaves/blur/gradiente vetorial de motor sobre sprites pixel art. |
| **Uso de HDR / Bloom (Opção A)** | Corpo do efeito em pixel art nítido (`FilterMode.Point`, `Uncompressed`, alfa binário `0/255` em `3–8` frames); apenas o **núcleo de impacto/faísca** (≤ 25% da área) pode usar material emissivo HDR (`> 1,25`) para acionar o `Bloom` de `SampleSceneProfile.asset`. |
| **Paleta e duração** | **4–12 cores** por efeito; nunca cobrir 100% da silhueta do alvo por mais de `120 ms` (a leitura de `Hit` e HP tático permanece prioritária). |
| **Sincronia com Core** | VFX é estritamente apresentação (`BattleFeedback.cs`); nunca altera timing de cálculo ou dano do `Core`. |
| **Validação automática** | `node src/cli.mjs guardrails-check --input <png> --kind vfx` (`0 FAIL`). |

---

### 3. UI / HUD E RETRATOS DE PERSONAGENS

| Parâmetro | Regra Fixa |
|---|---|
| **Linguagem da HUD** | Molduras táticas sóbrias em ardósia/ferro escuro (`#14141A`–`#292A2F`), filetes metálicos/bronze contidos (`#7A5C2A`–`#A68440`), alto contraste de tipografia e zero brilho neon/glossy de jogo mobile. |
| **Retratos (Diálogos / Ficha)** | **Regra fechada:** retratos devem ser **pixel art nativo (`64×64` ou `96×96`, `FilterMode.Point`, `Uncompressed`)** compartilhando a paleta, luz topo-esquerda ~45° e contorno `#0C0F12` do sprite de batalha — **proibido** misturar retratos de ilustração IA semi-realista pintada sem autorização explícita e moldura isolada dedicada. |
| **Orçamento de paleta (retrato)** | **`20–40` cores** (`64×64` ou `96×96`), alfa binário se sem moldura ou fundo de moldura padronizado, `0%` anti-aliasing, rosto maduro fiel à ficha `character.json` (sem infantilização/anime genérico). |
| **Validação automática** | `node src/cli.mjs guardrails-check --input <png> --kind portrait` (`0 FAIL`). |
