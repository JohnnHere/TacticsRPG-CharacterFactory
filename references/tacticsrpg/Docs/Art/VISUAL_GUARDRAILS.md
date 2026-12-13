# VISUAL GUARDRAILS — TacticsRPG & Character Factory

> **Escopo:** Controle de unicidade visual entre o jogo principal (`TacticsRPG`, Unity URP 2.5D/HD-2D) e a fábrica irmã (`../TacticsRPG-CharacterFactory`, chassi 3D headless invisível + verniz Pixel Art 2D agnóstico de ferramenta [`Pixel Here` / `PixelLab` / Aseprite] + `.aseprite` mestre).  
> **Âncora ativa congelada por hash (`GOLDEN_LINEUP` base):** `OrcWarrior` (`orc-v1.guardrails-v11`, `Assets/Resources/Characters/OrcWarrior/`, `manifestSha256: 0fb5f8ff4b7925f0dcd2e86efd93dde39acefa60f736639d73b8e663d352e77f`, **única âncora de personagem aprovada pelo criador como referência de estilo visual**; Gate 3 PlayMode da V11 permanece `PENDING_CREATOR`), `05 - Infante de Ferro` (referência de ritmo `idle-balanced-v1`), `recruit-sword.png` (acabamento metálico) e `Proving Grounds` v2 (`Assets/Resources/Environment/ProvingGrounds/`).
> **Nota de versionamento de medições (2026-12-02):** As medições de desvio citadas nas seções §1 e §4 referem-se à auditoria histórica pré-calibração (`final-candidate-v10` / `Proving Grounds v1`, `2026-11-19`) e servem apenas como registro de causa/triagem; o pacote instalado atual (`orc-v1.guardrails-v11`) contém **32 clipes enumerados pelo `factory-manifest.json`** (`291` PNGs). Todo pacote novo enumera seus clipes diretamente pelo próprio `factory-manifest.json`.

---

### 1. BRECHAS DE AMBIGUIDADE NA DOCUMENTAÇÃO ATUAL

1. **Proporção em cabeças e altura útil conflitantes (`ART_DIRECTION.md` §5.1, `CHARACTER_TEMPLATE.md` §2, `validate_character_assets.ps1` vs sprites da fábrica)**
   - **Brecha:** `ART_DIRECTION.md` usa termos subjetivos (`"compact tactical proportions, not chibi, not realistic"`); `CHARACTER_TEMPLATE.md` indica `~100 px`; `validate_character_assets.ps1` ainda fixa `90–105 px` (legado `WarriorPilot`); os sprites reais do `OrcWarrior` medem `119–121 px` em `128×128`.
   - **Deriva / AI slop:** Na própria fábrica, `01 - Veterano`, `02 - Quebra-Linhas` e `09 - Matriarca` saíram com **3,5–4,0 cabeças** (atarracados/semi-chibi), enquanto `08 - Vigia do Passo` saiu esguio (~6 cabeças) e `OrcWarrior` / `05 - Infante` / `04` medem **5,0–5,5 cabeças**.
   - **Regra fechada:** Fixar **5,0–5,5 cabeças** para humanoides adultos padrão (cabeça `19–23 px`), com altura útil em pé em `128×128` (`groundY = 126`) por perfil corporal de `RACES.md`: **Pequeno** (`Goblin`, `Gnomo`) = `84–96 px` (`4,0–4,5` cabeças); **Humanoide médio** (`Humano`, `Elfos`, `Vampiro`, `Sátiro`) = `106–114 px`; **Robusto** (`Orc`, `Troll`, `Minotauro`) = `116–122 px` (`Anão`: `96–104 px`, ombros largos); **Grande** (`Ogro`, `Constructo`) = `122–125 px` (ou perfil de canvas expandido declarado).

2. **Direção de luz não canonizada e invertida em `OrcWarrior/back_r` (`ART_DIRECTION.md` §5.4, `workflow.mjs`, `artistic-quality-gates-v1.json`, `SampleScene.unity`)**
   - **Brecha:** `ART_DIRECTION.md` omite direção de luz; `workflow.mjs` gravava `"direcao numerica nao canonizada"`; `artistic-quality-gates-v1.json` exige `"top-left lighting"`, mas na medição real `orc_idle_back_r_00.png` tem centróide de brilho à **direita** (`dx = +3,7 px`), invertido frente a `front_r`/`front_l`/`back_l` (`dx = -1,2` a `-2,6 px`). Na cena Unity, a `Directional Light` é fixa no mundo `(50°, -30°, 0°)` enquanto sprites `Unlit` giram 90° em `Q`/`E`.
   - **Deriva / AI slop:** *Pillow shading*, luz frontal chapada, rim light neon ou inversão de luz entre vistas ao girar a câmera.
   - **Regra fechada:** **Luz canônica fixa em espaço de tela: topo-esquerda a ~45° (10h30)** em todas as 4 vistas (`front_r`, `front_l`, `back_r`, `back_l`), armas e props. Nunca espelhar iluminação. Centróide dos top 15% pixels de luminância sempre acima (`dy < 0`) e à esquerda (`dx <= +1 px` de tolerância para volumes assimétricos) do centróide da silhueta.

3. **Regra de contorno (outline) ausente em `ART_DIRECTION.md` e quebrada em armas/props**
   - **Brecha:** `ART_DIRECTION.md` cita apenas `"clean clusters"`; `ARTISTIC_QUALITY_GATES.md` define `#0C0F12` só para a coroa da cabeça nos ataques frontais. Medição real de perímetro escuro (`lum ≤ 0,12`): `OrcWarrior` Idle = `98,5–99%`, `OrcWarrior` ataques `256×256` = `81,8–86,3%` (resíduos `#212228`), `militia-axe.png` = `60,5%` (12 px claros `#7F8C91` no gume exposto ao alfa), `prop_fire_brazier.png` = `64,6%`, `prop_war_banner.png` = **`0%`** (borda marrom `#412923`).
   - **Deriva / AI slop:** Mistura de contorno preto fechado, *sel-out* fraco, bordas claras que "vazam" sobre pisos escuros e halos de anti-aliasing.
   - **Regra fechada:** **Perímetro externo contínuo de 1 px em tinta fria escura (`#020203`–`#0C0F12`, `lum ≤ 0,06`)** obrigatório em personagens, armas e props de primeiro plano (**≥ 95%** do perímetro com `lum ≤ 0,10`; **0 px** claros/brancos tocando o alfa). Contorno interno de 1 px escuro (tinta ou sombra mais profunda do material) separando planos/materiais. Tiles planos de terreno **sem** contorno externo preto.

4. **Descrição de materiais herdada do `WarriorPilot` aposentado (`ART_DIRECTION.md` §5.5)**
   - **Brecha:** §5.5 ainda especifica `"polished steel / silver base"`, `"readable cape"` e `"gold accents"`, resquício do piloto humano removido; o benchmark ativo (`OrcWarrior`) usa ferro forjado escuro gasto, cota de malha, couro fosco e tecido vinho dessaturado.
   - **Deriva / AI slop:** IAs lendo só `ART_DIRECTION.md` geram armaduras cromadas/douradas brilhantes estilo mobile RPG; lendo só a imagem do Orc, copiam ferro preto com espinhos para qualquer classe.
   - **Regra fechada:** Separar **acabamento fixo do jogo** de **material variável da ficha**: metais sempre forjados/funcionais com desgaste contido e specular curto (`1–3 px`, proibidos gradientes vetoriais lisos como `faceted-sword-b` frente a `recruit-sword`), tecidos foscos em rampas de `3–4` tons e acentos dourados/mágicos limitados a `≤ 10%` da área do sprite.

5. **Falta de faixas de valor/saturação (Foreground × Background) e interação com pós-processamento (`PROVING_GROUNDS_SCENARIO.md`, `MapView.cs`, `SampleSceneProfile.asset`)**
   - **Brecha:** Não há teto/piso de luminância entre chão e unidades. Medição real: `OrcWarrior` tem `lum média 0,15`; `tile_mud` (`0,12`) e `tile_fire` (`0,15`) empatam em valor com o personagem (fundindo silhuetas escuras no piso); `tile_grass` (`lum 0,37`, `sat 0,40`) é mais claro e saturado que o personagem; `tile_ice` (`lum 0,73`, `p90 0,89`) estoura com `Directional Light (Intensity 2,0)` + `Bloom (0,25)` + `Tonemapping Neutral` de `SampleSceneProfile.asset`.
   - **Deriva / AI slop:** Unidades somem sobre lama/basalto; pisos claros/saturados roubam foco tático; bloom borra contornos pixel art.
   - **Regra fechada (decisão do criador — Opção A):**
     - Background (tiles) restrito a **luminância média `0,24–0,46`** (`p10 ≥ 0,14`, `p90 ≤ 0,58`) e **saturação média `≤ 0,32`** (acentos de hazard como lava `≤ 8%` da área); `tile_ice` baixado para `lum ≤ 0,58`.
     - Foreground (unidades/armas) com **contraste interno alto** (`p10 ≤ 0,05` a `p90 0,42–0,72`) e **saturação média `0,20–0,42`** (picos até `0,65` em pontos focais de pele/facção).
     - **Pós-processamento URP (`SampleSceneProfile.asset` + câmera):** manter sprites **`Unlit`** em sRGB fiel, subir `Bloom.threshold ≥ 1,25` (restringindo bloom exclusivamente a emissivos HDR de VFX/magia) e desligar MSAA na câmera (`m_AllowMSAA = 0`).

6. **Densidade de pixel (Mixels) sem trava entre terreno, props e personagens (`MapView.cs`, `EnvironmentTexturePostprocessor.cs`, `OrcWarriorTexturePostprocessor.cs`)**
   - **Brecha:** No mesmo frame convivem 4+ escalas de pixel: terreno `65,3 px/u` (`64×64` em `0,98 u`), `prop_war_banner` `75,3 px/u` (`PPU 64 × 0,85`), `OrcWarrior` `87,0 px/u` (`PPU 100 × 1,15`), `prop_fire_brazier` `123,1 px/u` (`PPU 64 × 0,52`) e `CoverMerlon` `~400 px/u` (cubo `0,16 u` com textura `64×64`).
   - **Deriva / AI slop:** *Mixels* explícitos quebrando a coesão HD-2D.
   - **Regra fechada (decisão do criador — Opção A):** Fixar **`~87 px/u`** como densidade mestre de sprites (`PPU 100`, `recommendedScale = 1,15` em personagens — preservando integralmente os 291 PNGs do `OrcWarrior`). Props billboard devem ser desenhados no tamanho real em pixels para `PPU 100` com `scale 1,0–1,15` (proibido `localScale 0,52` ou escalas extremas) e malhas 3D acessórias (ex.: `CoverMerlon`) devem usar UVs proporcionais ao mundo (proibido comprimir textura `64×64` inteira em cubo `0,16 u`). Razão máxima tolerada entre chão `64×64` e sprites: **`≤ 1,35×`**.

7. **Ângulo de câmera não especificado para sprites/props (`TacticsCamera.cs` vs `prop_cover_parapet.png` vs `prop_war_banner.png`)**
   - **Brecha:** `TacticsCamera.cs` usa câmera perspectiva (`FOV 60°`, yaw `45°+90k`, pitch `35°–46°`, padrão `40°`), mas nenhum doc de arte fixa a projeção vertical dos sprites. Resultado: `prop_cover_parapet.png` foi gerado em **isometria 2:1 com chão embutido** (inutilizável como billboard), `prop_fire_brazier.png` em top-down ~45° e `prop_war_banner.png` em vista frontal 0° com tufos de grama colados na base e mastro descentrado.
   - **Deriva / AI slop:** Props que entortam na rotação `Q`/`E`, exibem grama sobre pedra ou flutuam deslocados do pivô.
   - **Regra fechada:** Todo sprite billboard (personagem ou prop) é desenhado em **3/4 elevado compatível com pitch `35°–40°`** (`view = "low top-down"`, `isometric = false`), centralizado no eixo `x = 0,5`, **sem chão, grama, sombra ou pedestal pintados no PNG**. Elementos de canto/estrutura fixa (ameias, muros) devem ser malha 3D com UVs em escala de mundo ou kit direcional 4 vistas — nunca sprite isométrico único.

8. **Orçamento de paleta e consistência de detalhe ausentes (`OrcWarrior` 16–117 cores; `faceted-sword-b`)**
   - **Brecha:** `OrcWarrior` varia de **117 cores** (`front_l`) e **52** (`front_r`) para **29** (`back_l`) e **16** (`back_r`) no mesmo personagem; `faceted-sword-b` (Lua) tem gradiente liso vetorial frente ao aço forjado de `recruit-sword`.
   - **Deriva / AI slop:** Ruído de 1 px (*confetti noise*), salto de nível de detalhe ao girar a câmera e armas "plásticas" em mãos texturizadas.
   - **Regra fechada:** Travar **24–48 cores** por personagem `128×128` (mesma paleta mestre no `.aseprite` entre as 4 vistas, variação máxima `≤ ±20%`), **12–28 cores** por arma/prop, **8–24 cores** por tile `64×64`. Rampas de `3–5` tons por material; clusters mínimos de `2×2 px` nas massas principais (1 px isolado apenas em olhos, rebites, specular ou padrão regular de cota de malha).

9. **Dessincronia normativa/técnica entre `TacticsRPG` e `TacticsRPG-CharacterFactory`**
   - **Brecha:** (a) `config/style.json` e `validate_character_assets.ps1` ainda carregam o perfil legado de 97 slots (`Idle 4, Walk 6, Hit 3`, `warrior_pilot`) em vez de `idle-balanced-v1` (5f) + `factory-manifest.json`; (b) `unity/CharacterFactoryImporter.cs` na fábrica aplicava `pivot (0.5, 0)` sem `FullRect` e sem suporte a `256×256` (corrigido nesta auditoria); (c) `config/artistic-quality-gates-v1.json` declara `Defeat` `terminalHeightMinPx = 58` enquanto `test_declared_hashes.test.mjs` exige `h <= 55` (colapso de bruços V3); (d) `OrcWarrior` está em `Assets/Resources/` com `"creatorApproval": "PENDING_CREATOR"` e `"unityAuthorized": false`, sem pasta de quarentena formal.
   - **Deriva / AI slop:** Novos pacotes saem com pivô quebrado, contagem de frames errada ou entram em `Resources/` sem triagem visual em contexto.
   - **Regra fechada:** Todo novo pacote segue exclusivamente `factory-manifest.json` v1 (`idle-balanced-v1`, `attack-only-v1`, `FullRect`, Custom Pivot por dimensão) e entra obrigatoriamente por quarentena antes de `Assets/Resources/`. Harmonizar `artistic-quality-gates-v1.json` com a baliza de bruços (`h = 35–55 px`, `aspect ≥ 1,8` para `heavyOrc` prone) quando o pacote V10 for finalizado.

---

### 2. CONTRATO DE UNICIDADE (REGRAS IMUTÁVEIS)

| Parâmetro | Regra Fixa |
|---|---|
| **Proporção corporal (humanoides)** | **5,0–5,5 cabeças** (adulto médio/robusto; cabeça `19–23 px`), **4,0–4,5 cabeças** apenas para raças `Pequeno` (`Goblin`/`Gnomo`). Proibido chibi (`≤ 3,5`) ou realista (`≥ 6,5`). |
| **Altura útil e largura (`128×128`)** | Pés cravados em `groundY = 126`. Altura em pé: Pequeno `84–96 px` · Médio `106–114 px` · Robusto `116–122 px` (`Anão` `96–104 px`) · Grande `122–125 px`. Largura em `Idle` ≤ `96 px` (não invadir tiles vizinhos). |
| **Escala em jogo e Texel Density** | Densidade mestre de sprites travada em **`~87 px/u`**: personagens com `PPU = 100` e `recommendedScale = 1,15`; props billboard desenhados em tamanho real para `PPU = 100` e `scale 1,0–1,15` (proibido `localScale < 0,85` ou malha 3D comprimindo textura inteira). Tiles `64×64` em coluna `0,98 u` (razão máx. chão×sprite `≤ 1,35×`). |
| **Densidade de detalhe e paleta** | **24–48 cores** por personagem `128×128` (paleta compartilhada entre as 4 vistas, delta `≤ ±20%`); **12–28 cores** por arma/prop; **8–24 cores** por tile. Rampas de `3–5` tons/material; clusters `≥ 2×2 px` nas massas; zero *confetti noise*. |
| **Política de armas e `Idle`** | **`attack-only-v1`:** corpo 100% desarmado em `Idle`, `Walk`, `AttackUnarmed`, `Hit`, `Defeat`; armas apenas em `visibleInterval` de `Attack*` em 4 camadas (`weaponBack → body → weaponFront → handFront`). **`idle-balanced-v1`:** 5 fases `400/450/500/450/400 ms` (`2200 ms`), excursão `~2 px` na cabeça. |
| **Perspectiva e direções** | **4 vistas diagonais de tela** (`front_r` SE, `front_l` SW, `back_r` NE, `back_l` NW) desenhadas individualmente; **zero `flipX`**. Projeção 3/4 elevada compatível com `TacticsCamera` (`FOV 60°`, yaw `45°+90k`, pitch `35°–46°`, alvo de desenho `35°–40°`). `back_*` com construção anatômica dorsal obrigatória. |
| **Direção de luz e sombra** | **Topo-esquerda ~45° em espaço de tela** em todas as 4 vistas, armas e props (nunca espelhar). Sombra projetada no chão **nunca** desenhada no PNG (feita em runtime pelo disco `Shadow` do `UnitView`). |
| **Contraste FG × BG e saturação** | **Background (tiles):** luminância média `0,24–0,46` (`p10 ≥ 0,14`, `p90 ≤ 0,58`), saturação média `≤ 0,32` (hazards `≤ 8%` da área). **Foreground (unidades/armas):** alto contraste interno (`p10 ≤ 0,05` a `p90 0,42–0,72`), saturação média `0,20–0,42` (acentos focais até `0,65`). |
| **Contorno (outline)** | **Personagens, armas e props:** perímetro externo fechado de **1 px** em tinta fria escura `#020203`–`#0C0F12` (`lum ≤ 0,06`; `≥ 95%` do perímetro com `lum ≤ 0,10`; `0 px` claros na borda). Interno de 1 px escuro separando materiais. **Tiles de terreno:** sem contorno preto externo. |
| **Textura, nitidez, anti-aliasing e pós** | Pixel art limpa com clusters deliberados e desgaste orgânico contido (sem gradiente vetorial liso nem *painterly blur*). **0% anti-aliasing**; canal alfa binário (`0`/`255`); `FilterMode.Point`, `Uncompressed`, `mipmapEnabled = false`, `sRGB = true`. Sprites `Unlit` em sRGB fiel, `m_AllowMSAA = 0` na câmera e `Bloom.threshold ≥ 1,25` (apenas emissivos HDR). |
| **Exportação, pivô e margens** | Fonte mestre **`.aseprite` obrigatória** (PNG RGBA 8-bit é derivado). **Corpo:** `128×128`, `groundY = 126`, pivot `(0.5, 0.015625)`. **Ataque armado:** `256×256`, `bodyOffset = [64, 64]`, `groundY = 190`, pivot `(0.5, 0.2578125)`. **Ícone arma:** `96×96`, pivot `(0.5, 0.5)`. **Tile:** `64×64`, `Repeat`, `alphaSource = None`. `SpriteMeshType.FullRect` obrigatório em todo sprite; margem livre `≥ 2 px` no topo/laterais e `1 px` abaixo de `groundY`; zero chão/grama no PNG. |
| **Arquitetura de criação/ampliação de raças e Jobs (Caminho B — agnóstico de ferramenta)** | **Obrigatório para toda criação ou expansão das 28 raças e 63 Jobs (independentemente de usar `Pixel Here`, `PixelLab`, Aseprite autônomo ou qualquer ferramenta futura):** a base cinemática nasce de **manequim/esqueleto 3D invisível em background (headless)** com as 4 câmeras diagonais reais (`front_r`, `front_l`, `back_r`, `back_l`, pitch `35°–40°`, zero `flipX`), luz direcional chapada topo-esquerda `~45°` (3–4 degraus secos, sem degradê 3D liso), proporção racial exata (`5,0–5,5` cabeças / perfil corporal), `groundY` cravado, rotação 3D genuína (`Attack`, colapso volumétrico `Defeat` no chão) e sockets de equipamento (`weaponBack → body → weaponFront → handFront`). A ferramenta 2D escolhida + `.aseprite` entram como **verniz/acabamento Pixel Art nativo `128×128` (`256×256` armado)**. Nenhum lote completo pode ser gerado sem aprovação prévia no **Gate Cirúrgico de 2 Quadros (`1 Idle` + `1 pose dinâmica 3D` lado a lado com `OrcWarrior`)**. |

---

### 3. TRAVA DE PRODUÇÃO E PROMPTS

#### 3.1 Bloco Fixo de Estilo (Imutável — copiar integralmente em toda geração)

**A) Parâmetros técnicos travados (PixelLab MCP + Aseprite pós-export):**
- **Personagem novo (`create_image_pro_flash` / `create_character_pro_flash`):** `width: 128`, `height: 128`, `no_background: true`, `max_colors: 40`, `style_image: <orc_idle_front_r_00.png ou âncora do GOLDEN_LINEUP>`, `style_options: { color_palette: false, outline: true, detail: true, shading: true }`, `view: "low top-down"`, `first_frame_direction: "south-east"`, `seed` obrigatório registrado.
- **Arma (`create_image_pro_flash` / `create_image_pixflux`):** `width: 96`, `height: 96`, `no_background: true`, `max_colors: 24`, `outline: "single color black outline"`, `shading: "detailed shading"`, `detail: "medium detail"`, `isometric: false`.
- **Prop billboard (`create_image_pixflux`):** canvas desenhado no tamanho real para `PPU 100` em `scale 1,0–1,15` (`~87 px/u`, sem `localScale < 0,85`), `no_background: true`, `view: "low top-down"`, `isometric: false`, `outline: "single color black outline"`, `shading: "detailed shading"`, `detail: "medium detail"`.
- **Tile de terreno (`create_tiles_pro`):** `size: "64x64"`, `outline_mode: "segmentation"`, `max_colors: 20`, `no_background: false`.
- **Pós-processamento obrigatório e integração com o Caminho B (agnóstico de ferramenta):** para criação ou expansão de personagens/raças/classes animados, a pose 3D, as 4 vistas reais, a luz topo-esquerda chapada e as máscaras de camada vêm do **manequim 3D headless (Caminho B)**; a ferramenta de geração/acabamento 2D (`Pixel Here`, `PixelLab` ou autoria direta) estiliza na resolução nativa `128×128` / `256×256` (sem esticar bases pequenas de `~48–64 px` e sem deixar aparência de render 3D liso pré-renderizado), importando obrigatoriamente no **Aseprite** (`.aseprite` mestre), binarizando alfa (`0/255`), fechando contorno externo em `#0C0F12`, cravando `groundY = 126` (`190` em `256×256`) e validando o **Gate Cirúrgico de 2 Quadros** antes de qualquer lote completo.

**B) Bloco de Texto Fixo — Personagens e Armas (colar antes do espaço variável):**
```text
[FIXED STYLE BLOCK — DO NOT EDIT]
Handcrafted 2D tactical RPG pixel art sprite for a grounded medieval-fantasy HD-2D game (Final Fantasy Tactics readability, World of Warcraft clear silhouette, Tolkien serious mature tone). Compact heroic 5 to 5.5 heads proportion (not chibi, not realistic), adult maturity. Three-quarter elevated angle matching 35-40 deg tactical camera (low top-down, non-isometric). Strict crisp 1px continuous dark ink outer outline (#0C0F12), dark 1px interior material separation, clean intentional pixel clusters (>=2x2), forged weathered functional materials with restrained small specular highlights, muted earthy low-to-medium saturation, high value contrast on silhouette. Consistent top-left 45-deg screen-space directional lighting. Binary transparency on pure transparent background, zero anti-aliasing, zero blur, zero pillow shading, zero cast shadow or ground turf on feet. Weaponless base body: both hands completely empty, no weapon held, carried or sheathed, no shield.
```

**C) Bloco de Texto Fixo — Cenário (Tiles e Props):**
```text
[FIXED ENVIRONMENT BLOCK — DO NOT EDIT]
Grounded medieval-fantasy HD-2D tactical RPG pixel art (Tolkien/Triangle Strategy mood). Muted low-saturation earthy palette (avg saturation <= 0.32, controlled mid-value luminance 0.24-0.46 so dark/light character sprites pop cleanly on top). Crisp pixel clusters, zero blur, zero anti-aliasing, zero neon glow.
- If TILE (64x64 seamless): flat top-down orthographic surface, seamless tiling edges, no black outer border, low internal micro-contrast.
- If PROP (billboard): 35-40 deg low top-down angle, non-isometric, centered horizontal axis, crisp 1px dark ink outline (#0C0F12), isolated object only, zero ground patch, zero grass tufts, zero cast shadow.
```

**D) Espaço Variável do Asset (preencher por ficha `CHARACTER_TEMPLATE.md` / `character.json`):**
```text
[VARIABLE ASSET BRIEF]
- AssetId / Tipo: <character | weapon | prop | tile>
- Raça & Perfil Corporal (`RACES.md`): <ex.: Humano (Médio 106-114px) | Goblin (Pequeno 84-96px)>
- Job & Silhueta Sem Arma (`JOB_CATALOG.md`): <identidade legível em zoom-out só por roupa/postura>
- Vista / Direção: <front_r (SE) | front_l (SW) | back_r (NE) | back_l (NW)>
- Paleta da Ficha (3-5 cores principais + pele): <rampas distintas do Orc, sem copiar verde/espinhos>
- Materiais & Assimetrias: <mão dominante, ombreiras, capa, cicatrizes — manter fixos nas 4 vistas>
```

#### 3.2 Proibições Absolutas (Reprovação Automática)

1. **Alfa parcial / anti-aliasing / halo:** qualquer pixel com `0 < alpha < 255` ou pixel claro/branco (`min(R,G,B) ≥ 200`) na borda externa tocando transparência.
2. **Contaminação de arma ou violação de `attack-only-v1`:** qualquer arma, bainha, escudo ou resíduo de lâmina em `Idle`, `Walk`, `AttackUnarmed`, `Hit`, `Defeat` ou na camada `body` (`layers-off`).
3. **Espelhamento (`flipX`) ou vista traseira falsificada:** cópia espelhada entre `_r` e `_l` (`> 97%` de concordância espelhada) ou `back_*` feita repintando o rosto frontal sem reconstrução occipital/dorsal.
4. **Quebra de proporção ou escala:** adulto padrão com `≤ 4,0` cabeças (chibi/atarracado) ou `≥ 6,5` cabeças (realista/estilizado), ou prop/personagem gerando mixels (`> 1,35×` de discrepância sem exceção aprovada).
5. **Luz errada ou acabamento estrangeiro:** luz vindo da direita/baixo, *pillow shading*, sombreamento flat/comic, gradiente liso vetorial sem textura de cluster, ou contorno externo ausente/claro em personagem/arma/prop.
6. **Chão ou sombra embutidos no PNG:** grama, pedra, piso isométrico ou sombra projetada desenhados na base de personagens ou props billboard.
7. **Processamento raster proibido, animação por recorte 2D ("papelão") e upscale de bases pequenas:** downscale de concept art como sprite final; esticar sprites/grades de baixa resolução (`~48–64 px`, ex.: Wesnoth/LPC) para `128×128` (gera blocos grossos estilo LEGO e destrói o traço de `1 px`); fatiar PNGs estáticos em partes 2D (`2D cutout`/boneco de papelão) para tentar simular rotações 3D como socos cruzados ou queda `Defeat` no solo; render 3D cru "anos 90" com degradê suave sem verniz Pixel Art/clusters; interpolação/crossfade raster externo (PIL/Python) entre poses; `Defeat` via rotação 2D global + compressão vertical (`vScale = 0,52`); ou disparo de lote completo (20–32 clipes) sem aprovar antes o **Gate Cirúrgico de 2 Quadros (`1 parado` + `1 ação 3D`)** lado a lado com `OrcWarrior`.

#### 3.3 Contrato de Entrada/Saída — `TacticsRPG-CharacterFactory` ↔ `TacticsRPG`

| Etapa | Responsável | Contrato Técnico Obrigatório |
|---|---|---|
| **1. Entrada na Fábrica (Read-Only)** | `TacticsRPG-CharacterFactory` (`sync`) | Espelho somente leitura em `references/tacticsrpg/` atualizado via `node src/cli.mjs sync --source ../TacticsRPG --accept-update`, incluindo `Docs/Art/VISUAL_GUARDRAILS.md`, `Docs/ART_DIRECTION.md`, `Docs/Art/CHARACTER_PIPELINE.md`, `ORC_WARRIOR_MVP.md`, `RACES.md`, `JOB_CATALOG.md` e âncora visual. Obrigatório `node src/cli.mjs doctor` com `referenceErrors: []` antes de produzir. |
| **2. Autoria & Portões Internos** | `TacticsRPG-CharacterFactory` | Mestres `.aseprite` editáveis com camadas reais (`weaponBack → body → weaponFront → handFront` nos ataques armados) e `durationsMs` reais gravadas no arquivo; 4 vistas × ações enumeradas pelo `factory-manifest.json` (`idle-balanced-v1` + `attack-only-v1`); `guardrails-check --mode strict` (`0 FAIL`) no pacote efetivamente entregue; `node --test --test-concurrency=1` 100% verde; revisão a 1× (silhueta preta, escala de cinza, cor sobre `Proving Grounds` e movimento); progressão estrita `TECHNICALLY_COMPLETE → VISUAL_REVIEW_REQUIRED → CREATOR_APPROVED` (`ARTISTIC_REVISION_REQUIRED` bloqueia tudo). |
| **3. Pacote de Saída (`dist/<id>/<ver>/`)** | `TacticsRPG-CharacterFactory` | Entrega imutável contendo: `Assets/Resources/Characters/<RuntimeId>/factory-manifest.json` (schema v1 com `durationsMs`, `groundY`, `unityPivotNormalized`, `recommendedScale`, `visibilityPolicy`, `creatorApproval`), PNGs RGBA8 nativos (`128×128` corpo, `256×256` ataques com `bodyOffset [64,64]`, `96×96` ícones), `hashes.json` (SHA-256 de 100% dos arquivos) e `unity-handoff-contract.json` (incluindo `packageTreeSha256` e procedência de rota). **Nunca** incluir `.meta` clonado nem escrever direto em `../TacticsRPG` sem tarefa de integração autorizada. |
| **4. Quarentena & Import no Jogo** | `TacticsRPG` (Unity) | Todo candidato novo entra obrigatoriamente em quarentena (`Assets/Art/Quarantine/<RuntimeId>/`, fora de `Assets/Resources/`), **nunca** copiado diretamente em `Assets/Resources/` sob qualquer nome. `CharacterFactoryTexturePostprocessor` aplica o mesmo import da produção na quarentena (`Sprite/Single`, `PPU 100`, `Point`, `Uncompressed`, `mipmapEnabled = false`, `FullRect`, Custom Pivot `128 → 2/128`, `256 → 66/256`, `96 → 0.5`) e `QuarantinePreviewHarness` permite inspecionar em isolamento sobre `Proving Grounds` (câmera `Q`/`E`, pós-processamento, 1×, `128↔256`). |
| **5. Promoção para `Resources/`** | `TacticsRPG` (Criador + Dev) | Só sai da quarentena após: (a) `hashes.json` e `packageTreeSha256` íntegros, (b) decisão humana **6/6 "Sim"** vinculada ao build, (c) **Gate 3 (`CREATOR_APPROVED`)** registrado em `Assets/Art/Quarantine/promoted-packages.json`, (d) registro por ID visual explícito em `UnitVisuals`, (e) 0 erros em `EditMode` (`VisualGuardrailsAuditTests`, etc.) + `PlayMode`. Qualquer alteração após o aceite invalida o `packageTreeSha256`. |

---

### 4. PROTOCOLO DE CORREÇÃO DE FALTA DE UNICIDADE (TRIAGEM DE ASSETS EXISTENTES)

**`GOLDEN_LINEUP` oficial para comparação lado a lado (sempre em 1× e 2× sobre `tile_grass_a`, `tile_courtyard_a` e `tile_mud_a`):**
- **Personagem referência:** `OrcWarrior` (`orc_idle_front_r_00.png`, `orc_idle_back_l_00.png`) + `05 - Infante de Ferro` (`Idle/Quadros/00..04.png` para ritmo `idle-balanced-v1`).
- **Arma referência:** `Weapons/recruit-sword.png`.
- **Cenário referência:** `tile_grass_a.png`, `tile_courtyard_a.png`, `tile_cliff_a.png`.
- **Expansão:** travar o 2º arquétipo humanoide não-armadurável (ex.: `Humano` ou `Elfo`) e o 1º prop corrigido no `GOLDEN_LINEUP` assim que passarem pelo Gate 3.

#### Matriz de Triagem (3 Níveis)

| Nível | Escopo do Desvio | Ação Exata no Estilo TacticsRPG | Teto de Esforço |
|---|---|---|---|
| **Nível 1 — Ajuste de Unificação (Lote / Pós no Aseprite CLI)** | Desvio de luminância/valor, saturação acima da faixa FG/BG, paleta inflada (`> 48` cores por quase-duplicatas), alfa parcial (`1–254`), `groundY` deslocado por translação inteira ou 1–3 px soltos no canvas. | Rodar script Lua em batch no Aseprite (`--batch --noinapp`): remapear para paleta mestre indexada (`≤ 48` cores personagem / `≤ 24` tile), aplicar curva HSV fechada (ex.: baixar brilho de tiles claros para `p90 ≤ 0,58`; levantar basalto/lama para `lum ≥ 0,22`; cortar saturação de grama em `-15%`), binarizar alfa (`a ≥ 128 → 255`, resto `0`), transladar inteiro para `groundY = 126` sem reescalar. Validar hashes antes/depois. | **≤ 15 min por lote** (automatizado no `.aseprite` mestre; zero redesenho manual). |
| **Nível 2 — Retoque Cirúrgico (Manual no Aseprite)** | Contorno externo rompido ou claro (`< 95%` escuro), luz invertida em 1 vista isolada, acabamento liso vetorial em arma/placa, resíduo de arma em `layers-off`, grama colada na base de prop, micro-ruído em 1–2 quadros. | Editar diretamente no `.aseprite` mestre preservando quadros aprovados (SHA-256): fechar bordas em `#0C0F12`, mover highlights para topo-esquerda ~45°, quebrar gradientes lisos com clusters de desgaste (`2×2 px`), remover chão da base de props e recentralizar no pivô `x = 0,5`, reparar frames isolados usando doador da mesma vista. | **Máx. 20 min** (sprite estático/prop/arma) ou **máx. 45 min e ≤ 15% dos pixels** por clipe/vista. Passou disso → **Nível 3**. |
| **Nível 3 — Quebra de Identidade (Regenerar / Descartar)** | Proporção errada (`≤ 4,0` ou `≥ 6,5` cabeças em adulto), estilo visual estrangeiro (comic/flat/hiper-saturado), perspectiva incompatível (isométrico 2:1 em billboard), costas repintadas sobre frente, espelho puro (`> 97%`), `Defeat` achatado (`vScale 0,52`), ou downscale borrado de concept art. | **Descartar ou arquivar fora de produção (`ideas/` ou `rejected/`).** Não gastar tempo tentando "salvar" no Aseprite. Regenerar do zero usando o Bloco Fixo (§3.1) + `style_image` do `GOLDEN_LINEUP` (`color_palette: false`, `outline/detail/shading: true`). | **0 min de retoque** (decisão imediata na triagem). |

#### Triagem Aplicada ao Acervo Atual (Auditoria Real)

| Asset Existente | Origem | Desvio Medido | Nível & Ação Exata |
|---|---|---|---|
| `orc_idle_front_l` (`OrcWarrior`) | `TacticsRPG` + Fábrica | `117` cores únicas (vs `52` em `front_r`), 7 px de borda verde exposta. | **Nível 1:** Remapear para a paleta mestre de `front_r` (`≤ 48` cores) no `.aseprite` e fechar 7 px em `#0C0F12`. |
| `tile_ice_{a,b}`, `tile_mud_{a,b}`, `tile_fire_{a,b}`, `tile_grass_{a,b}` | `ProvingGrounds` | `ice` estoura (`lum 0,73`, `p90 0,89`); `mud`/`fire` empatam com o Orc (`lum 0,12–0,15`); `grass` sat `0,40`. | **Nível 1:** Lote HSV no `proving_grounds_tiles_master.aseprite`: `ice` `-20%` valor (`p90 ≤ 0,58`), `mud`/`fire` basalto `+10%` valor (`lum ≥ 0,22`), `grass` `-18%` saturação (`≤ 0,32`). |
| `orc_idle_back_r` + clipes `back_r` | `TacticsRPG` + Fábrica | Luz invertida para cima-direita (`dx = +3,7 px`) e só `16` cores (empobrecido vs `front_r`). | **Nível 2:** Reequilibrar highlights para topo-esquerda e restaurar 2–3 degraus de metal/vinho da paleta mestre no `.aseprite` (preservar silhueta e `groundY`). |
| `militia-axe.png` & ataques `256×256` | `TacticsRPG` + Fábrica | Machado com `60,5%` de borda escura (12 px `#7F8C91` no gume); ataques `256×256` com bordas `#212228` (`81–86%`). | **Nível 2:** Fechar perímetro externo em `#0C0F12` no `.aseprite` (`≥ 95%` escuro). |
| `faceted-sword-b.png` | `TacticsRPG` + Fábrica | Gradiente azulado liso de script Lua (`p90 lum 0,74`), diverge do aço forjado de `recruit-sword`. | **Nível 2:** Quebrar gradiente liso com 3–5 micro-entalhes e textura de cluster compatível com `recruit-sword` (`≤ 20 min`). |
| `prop_war_banner.png` & `prop_fire_brazier.png` | `ProvingGrounds` | Banner sem contorno escuro (`0%`), mastro descentrado, grama colada na base e pixel solto; braseiro reduzido por `scale 0,52` (mixel `123 px/u`) com borda clara no topo. | **Nível 2:** Limpar grama/pixel solto, centralizar mastro em `x = 32`, fechar contorno `#0C0F12`; redesenhar braseiro em tamanho nativo sem `scale 0,52` (se passar de `20 min`, regenerar Nível 3). |
| `prop_cover_parapet.png` | `ProvingGrounds` | Diorama isométrico 2:1 com chão embutido (incompatível com billboard; já sem uso no `MapView.cs`). | **Nível 3:** Remover de `Resources/Environment/ProvingGrounds/` (manter ameias 3D com UVs corrigidas em escala de mundo). |
| `01 - Veterano`, `02 - Quebra-Linhas`, `09 - Matriarca` | Fábrica (`Biblioteca de Arte`) | Proporção `3,5–4,0` cabeças (cabeçudos/atarracados frente ao `OrcWarrior` `5,5` cabeças). | **Nível 3:** Manter apenas como referência conceitual/arquivo; não promover a sprites de produção sem regeneração em `5,0–5,5` cabeças. |
| `06` e `08 - Vigia do Passo` | Fábrica (`characters/` e `ideas/`) | `06` curvado/goblinizado olhando para esquerda; `08` estética flat/comic saturada (`sat 0,45`) de outro jogo. | **Nível 3:** Descartar para produção direta; manter `08` apenas como nota narrativa em `ideas/` e regenerar do zero se virar personagem jogável. |

---

### 5. GATE BINÁRIO DE APROVAÇÃO (PASSA / REPROVA)

Avaliar **SEMPRE EM CONTEXTO**: em escala real **1×** de jogo, lado a lado com o `GOLDEN_LINEUP` e posicionado sobre o fundo real de `Proving Grounds` (`tile_mud`, `tile_grass`, `tile_courtyard`, `tile_ice`). **Qualquer resposta "Não" bloqueia a saída da quarentena.**

1. **Escala, proporção e pixel (sem mixels):** Ao lado do `GOLDEN_LINEUP` em zoom 1× de jogo, o tamanho percebido do pixel é consistente (sem mixels evidentes) e a proporção corporal bate com a categoria da raça (`5,0–5,5` cabeças para adulto padrão)? — **`[ Sim / Não ]`**
2. **Separação Foreground × Background:** Sobre os pisos reais mais escuro (`tile_mud`/`tile_fire`), médio (`tile_grass`/`tile_courtyard`) e claro (`tile_ice`), a silhueta e a identidade de Job/elemento leem instantaneamente sem fundir no chão nem estourar no pós-processamento? — **`[ Sim / Não ]`**
3. **Contorno, alfa e limpeza:** O contorno externo é 100% nítido (alfa binário `0/255`, zero halo claro/cinza, zero pixel solto, zero chão/grama desenhado na base) com perímetro contínuo de 1 px em tinta escura (`#020203`–`#0C0F12`) igual ao `GOLDEN_LINEUP` (ou sem borda preta caso seja tile plano)? — **`[ Sim / Não ]`**
4. **Luz e linguagem de material:** A luz lê claramente de cima-esquerda (~45°) em todas as vistas (sem inversão ao girar `Q`/`E` nem *pillow shading*) e o tratamento de clusters/materiais parece pintado pela mesma direção de arte do `GOLDEN_LINEUP`? — **`[ Sim / Não ]`**
5. **Perspectiva, ancoragem e `attack-only-v1`:** Em todas as 4 vistas (`Q`/`E`, pitch `35°–46°`), os pés/base permanecem cravados em `groundY` com **0 px de pulo vertical** nas transições (`128×128 ↔ 256×256`), sem `flipX`, com vistas traseiras anatomicamente construídas e sem armas fora de `visibleInterval`? — **`[ Sim / Não ]`**
6. **Movimento em 1× (N/A apenas para tiles/props estáticos):** Em reprodução em tempo real (1×), `Idle` obedece exatamente `idle-balanced-v1` (5 fases, `2200 ms`, ~`2 px`) e `Walk`/`Attack`/`Hit`/`Defeat` mantêm silhueta legível, volume terminal no chão e zero artefatos de arma em `layers-off`? — **`[ Sim / Não ]`**

> **Veredito:** `6/6 Sim` (ou `5/5 Sim` para tiles/props estáticos) → liberado da quarentena para **Gate 3 do Criador (`CREATOR_APPROVED`)**. Qualquer `Não` → classificar na Matriz de Triagem (§4) e marcar `ARTISTIC_REVISION_REQUIRED`.
