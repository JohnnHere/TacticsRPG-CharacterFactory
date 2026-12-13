"""Modo 2 (Pré-Geração): gera pranchas 4x nearest-neighbor de âncoras e moldes 3D anti-espelhamento para Nano Banana."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

from PIL import Image

from pixel_here.chassis3d.poses import ATTACK_UNARMED_5F_POSES, ATTACK_UNARMED_PITCH_DEG
from pixel_here.chassis3d.verniz_local import DEFAULT_SURGICAL_SHOTS, render_3d_chassis
from pixel_here.paths import OUTPUTS_DIR


def _composite_on_gray(rgba_img: Image.Image, bg_rgb: tuple[int, int, int] = (128, 128, 128)) -> Image.Image:
    base = Image.new("RGBA", rgba_img.size, (*bg_rgb, 255))
    base.alpha_composite(rgba_img.convert("RGBA"))
    return base.convert("RGB")


def build_anchor_reference_sheet(
    anchor_paths: list[str | Path],
    output_path: str | Path,
    *,
    scale: int = 4,
    cols: int | None = None,
    bg_rgb: tuple[int, int, int] = (128, 128, 128),
) -> Path:
    """Upscala sprites âncora (ex.: 128x128 -> 512x512) com NEAREST sobre `#808080` sem nenhum borrado."""
    imgs: list[Image.Image] = []
    for p in anchor_paths:
        im = Image.open(Path(p).resolve()).convert("RGBA")
        if scale != 1:
            im = im.resize((im.width * scale, im.height * scale), Image.Resampling.NEAREST)
        imgs.append(im)
    if not imgs:
        raise ValueError("Nenhuma imagem âncora fornecida para build_anchor_reference_sheet.")

    n = len(imgs)
    c = cols if cols is not None else (2 if n == 4 else n)
    r = (n + c - 1) // c
    cw = max(im.width for im in imgs)
    ch = max(im.height for im in imgs)

    canvas = Image.new("RGBA", (cw * c, ch * r), (*bg_rgb, 255))
    for idx, im in enumerate(imgs):
        row = idx // c
        col = idx % c
        ox = col * cw + (cw - im.width) // 2
        oy = row * ch + (ch - im.height) // 2
        canvas.alpha_composite(im, (ox, oy))

    out = Path(output_path).resolve()
    out.parent.mkdir(parents=True, exist_ok=True)
    canvas.convert("RGB").save(out)
    return out


def build_3d_chassis_guides(
    out_dir: str | Path,
    *,
    character: str = "orc_brawler",
    renders_3d_dir: str | Path | None = None,
    bg_rgb: tuple[int, int, int] = (128, 128, 128),
    pitch_deg: float = 37.5,
) -> dict[str, Any]:
    """Exporta pranchas-molde 3D anti-espelhamento (`guide_4views_1024.png` + `guide_actions.png`) sobre `#808080`."""
    dest = Path(out_dir).resolve()
    dest.mkdir(parents=True, exist_ok=True)

    rdir = Path(renders_3d_dir).resolve() if renders_3d_dir else None
    required_ids = ["idle_front_r", "idle_front_l", "idle_back_r", "idle_back_l"]
    if rdir is None or not all((rdir / sid / "cel_rgba.png").is_file() for sid in required_ids):
        rendered = render_3d_chassis(
            out_dir=dest / "_chassis_cache",
            character=character,
            variant="b1",
            shots=DEFAULT_SURGICAL_SHOTS,
            pitch_deg=pitch_deg,
            pack_aseprite=False,
        )
        rdir = Path(rendered["renders_3d_dir"])

    # 1. Molde 2x2 (1024x1024) das 4 vistas reais não-espelhadas com luz fixa topo-esquerda sobre #808080
    grid_4 = Image.new("RGBA", (1024, 1024), (*bg_rgb, 255))
    quad_map = [
        ("idle_front_r", (0, 0)),
        ("idle_front_l", (512, 0)),
        ("idle_back_r", (0, 512)),
        ("idle_back_l", (512, 512)),
    ]
    for sid, (ox, oy) in quad_map:
        im = Image.open(rdir / sid / "cel_rgba.png").convert("RGBA")
        if im.size != (512, 512):
            im = im.resize((512, 512), Image.Resampling.NEAREST)
        grid_4.alpha_composite(im, (ox, oy))

    guide_4_path = dest / "guide_4views_1024.png"
    grid_4.convert("RGB").save(guide_4_path)

    # 2. Molde 1x2 (1024x512) das ações 3D (AttackUnarmed F02 + Defeat F04) se disponíveis
    guide_actions_path: Path | None = None
    act_ids = ["attack_unarmed_front_r_02", "defeat_front_r_04"]
    if all((rdir / sid / "cel_rgba.png").is_file() for sid in act_ids):
        strip = Image.new("RGBA", (1024, 512), (*bg_rgb, 255))
        for idx, sid in enumerate(act_ids):
            im = Image.open(rdir / sid / "cel_rgba.png").convert("RGBA")
            if im.size != (512, 512):
                im = im.resize((512, 512), Image.Resampling.NEAREST)
            strip.alpha_composite(im, (idx * 512, 0))
        guide_actions_path = dest / "guide_actions.png"
        strip.convert("RGB").save(guide_actions_path)

    # 3. Também salva os 4 moldes individuais 512x512 sobre #808080 (útil para geração por vista)
    indiv_paths: dict[str, str] = {}
    for sid in [*required_ids, *act_ids]:
        p_in = rdir / sid / "cel_rgba.png"
        if p_in.is_file():
            p_out = dest / f"guide_{sid}_512.png"
            _composite_on_gray(Image.open(p_in), bg_rgb=bg_rgb).save(p_out)
            indiv_paths[sid] = str(p_out)

    return {
        "guide_4views_1024": str(guide_4_path),
        "guide_actions": str(guide_actions_path) if guide_actions_path else None,
        "individual_guides": indiv_paths,
        "renders_3d_dir": str(rdir),
    }


ATTACK_UNARMED_5F_SHOTS: list[dict[str, str]] = [
    {"id": f"attack_unarmed_front_r_{i:02d}", "pose": pose, "view": "front_r"}
    for i, pose in enumerate(ATTACK_UNARMED_5F_POSES)
]


def build_3d_animation_strip_guide(
    out_dir: str | Path,
    *,
    character: str = "orc_brawler",
    shots: list[dict[str, str]] | None = None,
    cols: int = 3,
    rows: int = 2,
    pad_last_with_first: bool = True,
    bg_rgb: tuple[int, int, int] = (128, 128, 128),
    pitch_deg: float | None = None,
) -> dict[str, Any]:
    """Renderiza uma sequência animada 3D no Blender headless e monta a prancha-molde (ex.: 3x2) para Nano Banana."""
    dest = Path(out_dir).resolve()
    dest.mkdir(parents=True, exist_ok=True)
    shot_list = list(shots or ATTACK_UNARMED_5F_SHOTS)
    if pitch_deg is None:
        attack = all(s["pose"] in ATTACK_UNARMED_5F_POSES for s in shot_list)
        pitch_deg = ATTACK_UNARMED_PITCH_DEG if attack else 37.5

    rendered = render_3d_chassis(
        out_dir=dest / "mode1_3d_b1",
        character=character,
        variant="b1",
        shots=shot_list,
        pitch_deg=pitch_deg,
        pack_aseprite=True,
    )
    rdir = Path(rendered["renders_3d_dir"])

    cell = 512
    grid_img = Image.new("RGBA", (cols * cell, rows * cell), (*bg_rgb, 255))
    slot_ids = [s["id"] for s in shot_list]
    total_slots = cols * rows
    while len(slot_ids) < total_slots:
        if pad_last_with_first and slot_ids:
            slot_ids.append(slot_ids[0])
        else:
            slot_ids.append("")

    for idx, sid in enumerate(slot_ids[:total_slots]):
        if not sid:
            continue
        im = Image.open(rdir / sid / "cel_rgba.png").convert("RGBA")
        if im.size != (cell, cell):
            im = im.resize((cell, cell), Image.Resampling.NEAREST)
        r = idx // cols
        c = idx % cols
        grid_img.alpha_composite(im, (c * cell, r * cell))

    guide_grid_path = dest / f"guide_anim_{cols}x{rows}.png"
    grid_img.convert("RGB").save(guide_grid_path)

    # Também salva uma tira horizontal 5x1 (útil para inspeção rápida)
    strip_img = Image.new("RGBA", (len(shot_list) * cell, cell), (*bg_rgb, 255))
    for idx, shot in enumerate(shot_list):
        im = Image.open(rdir / shot["id"] / "cel_rgba.png").convert("RGBA")
        if im.size != (cell, cell):
            im = im.resize((cell, cell), Image.Resampling.NEAREST)
        strip_img.alpha_composite(im, (idx * cell, 0))
    guide_strip_path = dest / f"guide_anim_strip_{len(shot_list)}f.png"
    strip_img.convert("RGB").save(guide_strip_path)

    return {
        "guide_grid": str(guide_grid_path),
        "guide_strip": str(guide_strip_path),
        "cols": cols,
        "rows": rows,
        "frame_count": len(shot_list),
        "slot_ids": slot_ids[:total_slots],
        "renders_3d_dir": str(rdir),
        "b1_pngs": rendered["b1_pngs"],
        "b1_aseprite": rendered["aseprite"].get("B1_cpu"),
    }


def prepare_reference_guide(
    out_dir: str | Path | None = None,
    *,
    character: str = "orc_brawler",
    anchor_paths: list[str | Path] | None = None,
    renders_3d_dir: str | Path | None = None,
    include_3d_mold: bool = True,
    scale: int = 4,
    pitch_deg: float = 37.5,
) -> dict[str, Any]:
    """Pipeline unificado `pxh shield prep-guide`: gera prancha 4x de âncora + moldes 3D anti-espelhamento."""
    dest = Path(out_dir or (OUTPUTS_DIR / "shield_guides" / character)).resolve()
    dest.mkdir(parents=True, exist_ok=True)

    result: dict[str, Any] = {
        "character": character,
        "out_dir": str(dest),
        "anchor_sheet": None,
        "chassis_guides": None,
    }

    if anchor_paths:
        anchor_out = dest / f"ref_anchor_{len(anchor_paths)}views_{scale}x.png"
        built = build_anchor_reference_sheet(anchor_paths, anchor_out, scale=scale)
        result["anchor_sheet"] = str(built)

    if include_3d_mold:
        result["chassis_guides"] = build_3d_chassis_guides(
            dest,
            character=character,
            renders_3d_dir=renders_3d_dir,
            pitch_deg=pitch_deg,
        )

    (dest / "prep_guide_manifest.json").write_text(json.dumps(result, indent=2), encoding="utf-8")
    return result
