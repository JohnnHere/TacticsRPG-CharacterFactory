# Cenário HD-2D da Fase Principal de Testes (`Proving Grounds`)

> **Propósito:** Documentar a reformulação tática e visual da fase principal `Assets/Resources/Maps/Proving.asset` e do renderizador de diorama `Assets/Scripts/Presentation/MapView.cs`.

---

## 1. Arquitetura Tática da Fase Principal (`Maps/Proving`, `16×14`)

A fase principal **Degraus de Pedra (`Proving`)** foi reestruturada para servir como bancada única, fluida e livre de bloqueios (*zero soft-lock*) para validar combate, habilidades, personagens (`OrcWarrior` + placeholders procedurais limpos), terrenos e trilha sonora:

- **Elenco completo no Time 0 (5 unidades controláveis):**
  - `Hero` (`Warrior`, chave `★`, placeholder procedural até novos sprites oficiais da Character Factory — ou `OrcWarrior` se mudar a raça para `Orc` na Preparação);
  - `Orc Vanguarda` (`Warrior` + raça `Orc`, perfil visual `OrcWarrior`, equipado com `Machado`, `Corte Pesado` e `Frenesi` desde o turno 1 sem poluir `party_progression.json`);
  - `Ally` (`Acolyte`), `Soldier` (`Apprentice Mage`) e `Archer` (`Archer`).
- **Esquadrão inimigo variado no Time 1 (5 arquétipos):**
  - `Orc` (vanguarda com `Machado`, visual `OrcWarrior` e traço inato *Fúria Crescente* `≤ 50% HP`);
  - `Enemy Warrior` (`Corte Pesado`), `Enemy Mage` (`Faísca` + `Gelo Menor`), `Enemy Acolyte` (`Cura` + `Proteção`) e `Enemy Archer` (`Tiro Mirado` + `Chuva Curta` na galeria elevada nordeste `h=4`).
- **Todos os 6 tipos de terreno e garantia anti-soft-lock:**
  - Escadarias duplas escalonadas (`h = 0 → 1 → 2 → 3 → 4`) até o posto do `Enemy Archer` (validado por busca em largura em `AuditScenarioAndPolishTests` para `JumpUp = 2`);
  - Vau oeste com **Água** (`~`) e **Lama** (`a`, custo 2), praça central com **Cobertura** (`A`/`B`/`C`, `+15 pp` evasão), obelisco `h=5` para teste de `LoS`, braseiros laterais opcionais de **Fogo** (`K`, `10% MaxHp` no fim do turno) e faixa leste de **Gelo** (`k`, deslizamento em `Knockback`).

---

## 2. Pipeline de Arte de Cenário (PixelLab MCP + Aseprite CLI)

Seguindo `Docs/ART_DIRECTION.md` (pipeline PixelLab MCP + Aseprite CLI com procedência em `provenance.json`):

- **Mestres editáveis (`.aseprite`) e rastreabilidade:** `Assets/Art/Environment/ProvingGrounds/Source/` (`proving_grounds_tiles_master.aseprite`, mestres dos 3 props e `provenance.json`).
- **Exports de runtime (`FilterMode.Point`, `Uncompressed`):** `Assets/Resources/Environment/ProvingGrounds/`:
  - **16 texturas `64×64` (`TextureWrapMode.Repeat`):** pares `a`/`b` para grama medieval (`tile_grass`), lajes de pátio (`tile_courtyard`, aplicadas automaticamente em `Ground` com `Height >= 2`), cantaria vertical de penhasco (`tile_cliff`), lama (`tile_mud`), água profunda (`tile_water`), bastião de cobertura (`tile_cover`), gelo arcano (`tile_ice`) e basalto em brasa (`tile_fire`).
  - **2 adereços transparentes ativos (`Sprite`, `PPU = 100`, `scale = 1,15` → `~87 px/u`, `FullRect`):** `prop_fire_brazier` e `prop_war_banner` (`prop_cover_parapet.png` removido na triagem Nível 3 por ser diorama isométrico 2:1 sem uso em `MapView.cs`).
- **Importação automática:** `Assets/Scripts/Editor/EnvironmentTexturePostprocessor.cs`.
- **Geometria 3D HD-2D (`MapView.cs`):** colunas de 2 submalhas (topo com textura do terreno + 4 paredes laterais com repetição vertical `v = 0..totalHeight` sem esticar UVs em paredões altos), ameias baixas 3D nos cantos de `Cover` e pedestais com UVs proporcionais ao mundo (sem mixels), braseiros em `Fire` e 4 estandartes de perímetro fora do grid jogável — todos os adereços **sem `Collider`** para nunca interferir em `RaycastTile()`.
