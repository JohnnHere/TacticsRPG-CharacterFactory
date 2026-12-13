# ART DIRECTION — TacticsRPG

## 1. Purpose

This document defines the official character art direction for the project.

Its role is to:
- establish a consistent visual identity for the project
- define the approved reference style for all future characters
- guide the creation of classes, races, named units, enemies, and important NPCs
- ensure visual coherence across the full roster

---

## 2. Official Visual Reference

Official visual and integration reference (**`OrcWarrior` / `orc-v1.guardrails-v11`**, Warrior class — **sole character visual reference anchor approved by the creator**):

![Orc Warrior Official Reference](../Assets/Resources/Characters/OrcWarrior/Idle/orc_idle_front_r_00.png)

Reference files:
- `Assets/Resources/Characters/OrcWarrior/Idle/orc_idle_front_r_00.png` (frozen package `orc-v1.guardrails-v11`: `291` PNGs across `32` manifest clips + `factory-manifest.json`, SHA-256 `0fb5f8ff4b7925f0dcd2e86efd93dde39acefa60f736639d73b8e663d352e77f`, governed by `Assets/Art/Quarantine/promoted-packages.json`)
- `Docs/Art/VISUAL_GUARDRAILS.md` (closed technical rules) and `Docs/Art/Characters/ORC_WARRIOR_MVP.md` (separate style-reference scope vs V11 Gate 3 PlayMode status)

This character integration (`Orc` race + `Warrior` class) is the project's **sole approved character style anchor**, superseding the retired legacy `Human Warrior Pilot` (`character_style_anchor_v1.png` was removed). Style-reference approval is tracked separately from V11 PlayMode Gate 3 sign-off (which remains `PENDING_CREATOR`).

It defines the quality bar for:
- compact tactical character proportions
- sprite readability at gameplay scale
- armor, leather, cloth, and skin shading
- face maturity and clear expression
- silhouette clarity
- controlled detail density
- `attack-only-v1` weapon separation (body clips weaponless; armed attacks in dedicated clips)
- overall grounded fantasy tone

Important:
This reference defines the **visual quality and rendering language**, not a universal anatomy, skin color, armor, or Job template. Future characters do not copy Orc proportions, green skin, or plate spikes; each race and Job keeps its own distinct silhouette while preserving the same pixel-art quality.

---

## 3. Core Visual Inspirations

The project’s visual identity should be guided by the following inspirations:

### 3.1 Final Fantasy Tactics and classic tactical RPGs
Used as inspiration for:
- compact tactical character proportions
- battlefield readability
- class-based identity
- iconic silhouette clarity
- strong unit recognizability

### 3.2 World of Warcraft
Used as inspiration for:
- fantasy armor language
- visual boldness
- faction-readable shapes
- class identity through equipment and silhouette
- strong fantasy archetypes

Important:
Use World of Warcraft as inspiration for visual richness and fantasy clarity,
not for cartoon exaggeration or oversized proportions.

### 3.3 Tolkien-inspired fantasy
Used as inspiration for:
- grounded medieval-fantasy atmosphere
- noble heroic tone
- believable races and cultural flavor
- mythic but serious mood
- elegant, immersive fantasy worldbuilding

Important:
Use Tolkien as inspiration for tone, world flavor, and fantasy sensibility,
not as a requirement to mimic any specific copyrighted design.

---

## 4. Style Summary

Target style:
- tactical RPG character art
- refined pixel-art presentation
- compact readable proportions
- mature and grounded fantasy tone
- elegant armor and costume rendering
- visually rich but controlled detail
- game-ready character readability

The art should feel like a blend of:
- classic tactical RPG readability
- strong fantasy identity
- polished HD-2D-inspired sprite presentation

---

## 5. Character Rendering Rules

### 5.1 Proportions
- **5.0–5.5 heads** for standard adult humanoids (head `19–23 px`), compact tactical silhouette without chibi (`≤ 3.5` heads forbidden) and without realistic full-human (`≥ 6.5` heads forbidden).
- **4.0–4.5 heads** reserved strictly for `Pequeno` races (`Goblin`, `Gnomo`).
- Standing height targets in `128×128` (`groundY = 126`, per `Docs/Art/VISUAL_GUARDRAILS.md` and `Docs/GameDesign/RACES.md` body profiles):
  - **Pequeno** (`Goblin`, `Gnomo`): `84–96 px`
  - **Anão** (compact/broad): `96–104 px`
  - **Humanoide médio** (`Humano`, `Elfos`, `Vampiro`, `Sátiro`): `106–114 px`
  - **Robusto** (`Orc`, `Troll`, `Minotauro`): `116–122 px`
  - **Grande** (`Ogro`, `Constructo`): `122–125 px` (or explicit expanded-canvas profile)

### 5.2 Face Design
- faces should look expressive and readable
- avoid excessively childish or baby-faced characters unless intentional
- default style should lean slightly mature or young-adult
- facial features should remain simple and readable in sprite scale

### 5.3 Silhouette
- each class must remain identifiable by the character's body, clothing, armor, and stance
- weapons are separate assets; when an action invokes an equipped weapon, its silhouette reinforces the role without being baked into the character sprite
- readability at gameplay scale (1×) is mandatory

### 5.4 Pixel Rendering
- handcrafted-looking pixel art with **continuous 1px dark outer outline (`#020203`–`#0C0F12`)** and dark 1px interior material separation
- fixed screen-space directional lighting from **top-left ~45°** across all 4 views (never mirrored)
- clean clusters (`≥ 2×2 px` on major forms), binary transparency (`0`/`255`), zero anti-aliasing
- controlled detail density (`24–48` shared colors per character; never bloat or add noise just to hit a number)
- avoid muddy or noisy rendering, pillow shading, smooth vector gradients, painterly softness, or blur

### 5.5 Materials
Finish rules apply universally across the game while specific hues/materials vary per character sheet (`config/master-materials.gpl` / `VISUAL_GUARDRAILS.md`):
- **Metals (Armor / Weapons):** forged, functional, subtly weathered metals (dark iron, forged steel, or character-specific alloys declared on the sheet) with tight specular highlights (`1–3 px`); avoid chrome/mobile-RPG mirror gloss or smooth vector gradients.
- **Cloth:** matte woven fabrics in `3–4` tonal steps with readable cape/tunic silhouettes and controlled low-to-medium saturation (`avg 0.20–0.42`).
- **Leather & Wood:** muted matte warm browns (`3–5` steps) for straps, belts, grips, and boots defining equipment hierarchy.
- **Gold / Bronze / Magic Accents:** restrained and functional, capped at `≤ 10%` of sprite area unless explicitly justified on the character brief.

### 5.6 Weapon-independent character art
- New character concepts and character-base sprites (`Idle`, `Walk`, `Hit`, `Defeat`, `AttackUnarmed`) show the character without a weapon in hand, carried, or sheathed.
- Weapon designs are authored as independent assets (or dedicated attack-clip variants under the `attack-only-v1` policy, such as `OrcWarrior` `AttackSwordA` / `AttackSwordB` / `AttackAxe`).
- Character identity and Job readability must hold in weaponless states such as Idle and Walk.
- Dynamic runtime weapon overlay rendering, hand anchors, occlusion, and action synchronization still require implementation.

---

## 6. Tone and Mood

The project should feel:
- heroic
- noble
- serious
- medieval-fantasy
- grounded but imaginative
- visually rich without losing tactical clarity

Avoid:
- overly comedic stylization
- excessively childish art direction
- exaggerated cartoon stretch
- visual overload
- overdesigned noise

---

## 7. Character Diversity Rules

As the project grows into many classes, races, and named units,
future character creation must become more detailed and specific.

Each new character brief should define:
- class
- race
- role in gameplay
- faction / kingdom / origin
- age impression
- body type
- personality tone
- primary colors
- secondary colors
- armor / clothing type
- weapon type as a separate equipment asset, plus the actions that invoke it
- notable accessories
- silhouette goals
- special fantasy motifs if any

The more important the character, the more detailed the brief must be.

---

## 8. Style Boundaries

Do not drift into:
- generic mobile-game fantasy
- overly realistic painterly art
- soft illustration that loses sprite clarity
- oversized anime heads
- childlike proportions by default
- excessively noisy pixel rendering
- overly giant weapons unless intentionally class-specific
- direct imitation of copyrighted characters

---

## 9. Approval Criteria

A character should only be approved if it:
- matches the visual quality bar set by the active reference (`OrcWarrior` / `orc-v1`)
- is readable as a tactical RPG unit
- has a strong and clear silhouette
- visually communicates class and role
- feels coherent with the project’s fantasy world
- respects the mature heroic tone
- preserves the project’s rendering language

---

## 10. Production Workflow

Recommended creation workflow:

1. Define character brief
2. Define class and race identity
3. Define silhouette goals
4. Generate candidate visuals
5. Compare against the active visual reference (`OrcWarrior` / `orc-v1`) and this direction's rules
6. Approve or refine
7. Save approved art reference
8. Add character to visual roster documentation

For the full technical process (directional views, manifest-enumerated clips, editable `.aseprite` masters, mandatory entry through `Assets/Art/Quarantine/<Id>/`, Unity import standards, Presentation integration, testing and approval gates), follow **`Docs/Art/CHARACTER_PIPELINE.md` v1.3** and **`Docs/Art/VISUAL_GUARDRAILS.md`** (spec template: `Docs/Art/Characters/CHARACTER_TEMPLATE.md`). Principles that carry over from this document: compact `5.0–5.5` head proportions, 1× silhouette-first identity, and **weapon-independent character body art** (plus `attack-only-v1` weapon attack variants until dynamic overlays exist).

### 10.1 Architectural Foundation for Race & Job Expansion (Path B — Tool-Agnostic Headless 3D Chassis → 2D Pixel Art)

Creating and expanding animated characters across the target **28 races** and **63 Jobs** follows **Path B (`Caminho B` in `CHARACTER_PIPELINE.md` §3.1 and `VISUAL_GUARDRAILS.md` §2/§3.2)**, **regardless of whether the 2D generation/finishing stage uses `Pixel Here`, `PixelLab`, standalone `Aseprite`, or any future asset tool**:
- **Invisible Headless 3D Stage (Anatomy, Perspective, Light & Motion):** an off-screen 3D articulated mannequin/rig solves racial proportions (`5.0–5.5` heads / body profiles), true 4-camera elevated diagonal views (`front_r`, `front_l`, `back_r`, `back_l` at `35°–40°` pitch, zero `flipX`), fixed `~45°` screen-space top-left stepped toon lighting, exact `groundY` foot lock, weapon layer separation (`weaponBack → body → weaponFront → handFront`), and genuine 3D rotational motion (stride, torso torque in strikes, volumetric prone `Defeat` collapse).
- **Native `128×128` (`256×256` armed) 2D Pixel-Art Finish (`.aseprite` master):** the 3D pass never ships as raw smooth "90s pre-rendered 3D"; the chosen 2D tool + `.aseprite` master convert it into crisp handcrafted-style pixel art (`#0C0F12` 1px outer outline, `≥ 2×2` clusters, binary alpha `0/255`, locked `24–48` color ramps).
- **Hard Guardrails:** slicing static 2D PNGs into paper-doll cutouts (`2D cutout` animation) for 3D combat/collapse actions and upscaling tiny `~48–64 px` sprites up to `128×128` are forbidden. Every new race, Job, or pipeline iteration must pass a **2-Frame Surgical Gate (`1 Idle` + `1 dynamic 3D rotation/collapse frame`) side-by-side against `OrcWarrior`** before full batch generation.

---

## 11. AI / Agent Usage Rule

Any AI agent or tool used for character creation must:
- read this document first
- inspect `Assets/Resources/Characters/OrcWarrior/Idle/orc_idle_front_r_00.png` and `Docs/Art/Characters/ORC_WARRIOR_MVP.md`
- preserve the approved visual language
- ask for clarification if it cannot interpret the image reference

If image interpretation is unavailable, the agent must rely on the written style rules in this document.

---

## 12. Versioning

Production update (2026-12-10): Established **Path B (`Caminho B` — headless 3D mannequin/skeleton chassis → tool-agnostic native `128×128` 2D pixel-art finish + `.aseprite` master, with mandatory 2-frame surgical validation vs `OrcWarrior` before batch production)** as the permanent architectural rule for creating and expanding races and Jobs across `Pixel Here`, `PixelLab`, standalone `Aseprite`, or any future tool (`CHARACTER_PIPELINE.md` v1.3, `VISUAL_GUARDRAILS.md`).

Production update (2026-12-02): Aseprite is the master tool for artistic production in the sibling `TacticsRPG-CharacterFactory` repository (for both `PixelLab + Aseprite` and standalone `Aseprite`). The legacy `Human Warrior Pilot` (`WarriorPilot`) was removed. **`OrcWarrior` (`orc-v1.guardrails-v11`, `32` manifest clips / `291` PNGs, frozen by hash)** is the sole creator-approved character visual style anchor (style-reference scope `CREATOR_APPROVED`; V11 Gate 3 PlayMode `PENDING_CREATOR` — see [Orc Warrior MVP](Art/Characters/ORC_WARRIOR_MVP.md) and [VISUAL_GUARDRAILS.md](Art/VISUAL_GUARDRAILS.md)), alongside the [Proving Grounds HD-2D scenario](Art/PROVING_GROUNDS_SCENARIO.md). Every new package enters via `Assets/Art/Quarantine/<Id>/` before promotion to `Assets/Resources/`.

Current active visual reference:
- `Assets/Resources/Characters/OrcWarrior/` (`orc-v1.guardrails-v11`, `OrcWarrior` — frozen anchor)

Future revisions may add:
- additional approved references for other archetypes and races
- enemy-specific references
- monster references
- environment references
