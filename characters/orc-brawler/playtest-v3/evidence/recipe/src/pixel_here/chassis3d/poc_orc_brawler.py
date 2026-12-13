"""Orquestrador do Gate Cirúrgico Anti-Frustração: Caminho B (B1 CPU vs B2 Híbrido) para Orc Brawler vs OrcWarrior."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

import numpy as np
from PIL import Image, ImageDraw

from pixel_here.chassis3d.blender_bridge import check_blender, run_blender_script
from pixel_here.chassis3d.materials import (
    DEFAULT_TACTICS_MASTER_MATERIALS_PATH,
    build_orc_brawler_materials,
)
from pixel_here.chassis3d.verniz import (
    HybridB2Engine,
    VernizConfig,
    VernizResult,
    apply_verniz_b1_cpu,
    apply_verniz_b2_hybrid,
    load_depth_normal_pass,
    pack_surgical_aseprite,
)
from pixel_here.paths import MODELS_DIR, OUTPUTS_DIR, load_profile
from pixel_here.postproc.guardrails import audit_image, check_horizontal_mirror

DEFAULT_TACTICS_ORC_WARRIOR_DIR = Path(
    r"C:\Users\João Orlando\Documents\Projetos Unity\TacticsRPG\Assets\Resources\Characters\OrcWarrior"
)
DEFAULT_PROVING_GROUNDS_DIR = Path(
    r"C:\Users\João Orlando\Documents\Projetos Unity\TacticsRPG\Assets\Resources\Environment\ProvingGrounds"
)
BLENDER_RUNNER_SCRIPT = Path(__file__).resolve().parent / "blender_runner.py"

SURGICAL_SHOTS: list[dict[str, str]] = [
    {"id": "idle_front_r", "pose": "idle", "view": "front_r", "anchor_rel": "Idle/orc_idle_front_r_00.png"},
    {"id": "idle_front_l", "pose": "idle", "view": "front_l", "anchor_rel": "Idle/orc_idle_front_l_00.png"},
    {"id": "idle_back_r", "pose": "idle", "view": "back_r", "anchor_rel": "Idle/orc_idle_back_r_00.png"},
    {"id": "idle_back_l", "pose": "idle", "view": "back_l", "anchor_rel": "Idle/orc_idle_back_l_00.png"},
    {
        "id": "attack_unarmed_front_r_02",
        "pose": "attack_unarmed_peak",
        "view": "front_r",
        "anchor_rel": "AttackUnarmed/orc_unarmed_front_r_02.png",
    },
    {
        "id": "defeat_front_r_04",
        "pose": "defeat_ground",
        "view": "front_r",
        "anchor_rel": "Defeat/orc_defeat_front_r_04.png",
    },
]


def measure_sprite_metrics(rgba: np.ndarray, profile: dict[str, Any] | None = None) -> dict[str, Any]:
    """Mede métricas objetivas anti-AI-slop e dimensões/groundY de um sprite RGBA 128x128."""
    report = audit_image(rgba, profile=profile)
    alpha = rgba[..., 3] >= 128
    if np.any(alpha):
        ys, xs = np.where(alpha)
        bbox = [int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())]
        bbox_w = int(xs.max() - xs.min() + 1)
        bbox_h = int(ys.max() - ys.min() + 1)
        ground_y = int(ys.max())
    else:
        bbox = [0, 0, 0, 0]
        bbox_w = 0
        bbox_h = 0
        ground_y = -1

    return {
        "width": report.width,
        "height": report.height,
        "bbox": bbox,
        "bbox_width": bbox_w,
        "bbox_height": bbox_h,
        "ground_y": ground_y,
        "unique_colors": report.unique_colors,
        "binary_alpha": report.partial_alpha_pixels == 0,
        "partial_alpha_pixels": report.partial_alpha_pixels,
        "bright_halo_pixels": report.bright_halo_pixels,
        "mixel_score": report.mixel_score,
        "outline_dark_coverage": report.outline_dark_coverage,
        "avg_luminance": report.avg_luminance,
        "avg_saturation": report.avg_saturation,
        "light_offset_dx": report.light_offset_dx,
        "light_offset_dy": report.light_offset_dy,
        "audit_status": report.status,
    }


def _make_tiled_background(
    width: int,
    height: int,
    *,
    tile_path: Path | None,
    fallback_rgb: tuple[int, int, int] = (58, 61, 66),
    tile_scale: int = 1,
) -> Image.Image:
    bg = Image.new("RGBA", (width, height), (*fallback_rgb, 255))
    if tile_path is None or not tile_path.is_file():
        return bg
    tile = Image.open(tile_path).convert("RGBA")
    if tile_scale != 1:
        tile = tile.resize((tile.width * tile_scale, tile.height * tile_scale), Image.Resampling.NEAREST)
    tw, th = tile.size
    for y in range(0, height, th):
        for x in range(0, width, tw):
            bg.paste(tile, (x, y))
    return bg


def _composite_sprite_cell(
    sprite_rgba: np.ndarray,
    *,
    scale: int,
    tile_path: Path | None,
    neutral_rgb: tuple[int, int, int] = (58, 61, 66),
    draw_ground_guide: bool = False,
    ground_y: int = 126,
) -> Image.Image:
    """Compoe uma célula com o sprite sobre piso Proving Grounds (ou neutro #3A3D42) e linha guia opcional."""
    h, w = sprite_rgba.shape[:2]
    cw, ch = w * scale, h * scale
    bg = _make_tiled_background(cw, ch, tile_path=tile_path, fallback_rgb=neutral_rgb, tile_scale=scale)
    sp = Image.fromarray(sprite_rgba, mode="RGBA")
    if scale != 1:
        sp = sp.resize((cw, ch), Image.Resampling.NEAREST)
    bg.alpha_composite(sp, (0, 0))
    if draw_ground_guide:
        draw = ImageDraw.Draw(bg)
        gy = ground_y * scale + (scale - 1)
        # Linha guia sutil ciano semi-translúcida em groundY=126
        for x in range(0, cw, 6):
            draw.line([(x, gy), (min(cw - 1, x + 3), gy)], fill=(80, 220, 255, 190), width=1)
    return bg


def build_surgical_comparison_board(
    anchor_imgs: dict[str, np.ndarray],
    b1_imgs: dict[str, np.ndarray],
    b2_imgs: dict[str, np.ndarray],
    output_path: str | Path,
    *,
    proving_grounds_dir: Path | None = None,
) -> Path:
    """Gera `surgical_gate_vs_orc_warrior.png` com 1x e 3x sobre Proving Grounds + neutro #3A3D42 e linha groundY=126."""
    pg_dir = proving_grounds_dir or DEFAULT_PROVING_GROUNDS_DIR
    tile_courtyard = pg_dir / "tile_courtyard_a.png"
    tile_grass = pg_dir / "tile_grass_a.png"
    tile_main = tile_courtyard if tile_courtyard.is_file() else (tile_grass if tile_grass.is_file() else None)

    pad = 16
    header_h = 54
    sub_h = 26

    # ---- Seção A: 3x Zoom (3 colunas x 3 poses cirúrgicas principais sobre Proving Grounds + linha groundY=126) ----
    s3 = 3
    cell3 = 128 * s3  # 384
    col_w3 = cell3 + pad
    main_poses = [
        ("idle_front_r", "Idle front_r (F00)"),
        ("attack_unarmed_front_r_02", "AttackUnarmed front_r (F02)"),
        ("defeat_front_r_04", "Defeat front_r (F04)"),
    ]
    col_titles = [
        "COL 0: OrcWarrior (Ancora v11)",
        "COL 1: OrcBrawler B1 (Cel+MatID CPU)",
        "COL 2: OrcBrawler B2 (Cel+img2img v10)",
    ]

    # ---- Seção B: 1x Tamanho Real (sobre Proving Grounds E sobre Neutro #3A3D42) ----
    # ---- Seção C: Strip 4 Vistas Idle (front_r, front_l, back_r, back_l) em 2x sobre Neutro #3A3D42 ----
    s2 = 2
    cell2 = 128 * s2  # 256
    views_4 = ["idle_front_r", "idle_front_l", "idle_back_r", "idle_back_l"]

    board_w = max(pad + 3 * col_w3 + 120, pad + 4 * (cell2 + 8) + 220)
    sec_1x_h = sub_h + 128 + 20 + sub_h + 128 + 20  # Proving Grounds 1x + Neutro 1x (3 poses x 3 cols)
    sec_3x_h = sub_h + len(main_poses) * (cell3 + 28)
    sec_4v_h = sub_h + 3 * (cell2 + 28)
    board_h = header_h + sec_1x_h + sec_3x_h + sec_4v_h + pad * 2

    canvas = Image.new("RGBA", (board_w, board_h), (24, 26, 30, 255))
    draw = ImageDraw.Draw(canvas)

    draw.text(
        (pad, 12),
        "GATE CIRURGICO CAMINHO B (3D Headless -> Verniz 128x128) — OrcWarrior vs OrcBrawler B1 (CPU) vs B2 (Hibrido v10)",
        fill=(240, 244, 248, 255),
    )
    draw.text(
        (pad, 32),
        "Linha guia ciano = groundY 126 | Luz travada topo-esquerda ~45 deg nas 4 cameras reais (zero flipX) | Piso real: Proving Grounds",
        fill=(155, 205, 225, 255),
    )

    y_cur = header_h

    # -------- SEÇÃO 1: ESCALA REAL 1x (Proving Grounds + Neutro #3A3D42) --------
    for bg_label, tile_opt in (
        ("ESCALA REAL 1x — Piso Proving Grounds (Idle | Attack F02 | Defeat F04)", tile_main),
        ("ESCALA REAL 1x — Fundo Neutro #3A3D42 (Idle | Attack F02 | Defeat F04)", None),
    ):
        draw.text((pad, y_cur), bg_label, fill=(235, 210, 130, 255))
        y_cur += sub_h
        x_cur = pad
        for c_idx, (cname, bucket) in enumerate(
            [("OrcWarrior", anchor_imgs), ("B1 CPU", b1_imgs), ("B2 Hibrido", b2_imgs)]
        ):
            draw.rectangle([x_cur - 2, y_cur - 2, x_cur + 3 * 128 + 10, y_cur + 128 + 18], outline=(70, 74, 82, 255))
            draw.text((x_cur + 4, y_cur + 128 + 3), cname, fill=(210, 215, 222, 255))
            for p_idx, (sid, _plabel) in enumerate(main_poses):
                img_arr = bucket.get(sid)
                if img_arr is not None:
                    cell = _composite_sprite_cell(img_arr, scale=1, tile_path=tile_opt, draw_ground_guide=False)
                    canvas.paste(cell, (x_cur + p_idx * 130, y_cur))
            x_cur += 3 * 130 + 24
        y_cur += 128 + 26

    # -------- SEÇÃO 2: ZOOM 3x NEAREST-NEIGHBOR SOBRE PROVING GROUNDS + LINHA groundY=126 --------
    draw.text(
        (pad, y_cur),
        "INSPECAO 3x NEAREST-NEIGHBOR — Proving Grounds + Linha groundY=126",
        fill=(235, 210, 130, 255),
    )
    y_cur += sub_h
    left_label_w = 110
    for c_idx, title in enumerate(col_titles):
        draw.text((pad + left_label_w + c_idx * col_w3, y_cur), title, fill=(220, 230, 240, 255))
    y_cur += 20

    for sid, plabel in main_poses:
        draw.text((pad, y_cur + cell3 // 2 - 10), plabel.replace(" ", "\n"), fill=(195, 202, 212, 255))
        for c_idx, bucket in enumerate((anchor_imgs, b1_imgs, b2_imgs)):
            img_arr = bucket.get(sid)
            if img_arr is not None:
                cell = _composite_sprite_cell(
                    img_arr,
                    scale=s3,
                    tile_path=tile_main,
                    draw_ground_guide=True,
                    ground_y=126,
                )
                cx = pad + left_label_w + c_idx * col_w3
                canvas.paste(cell, (cx, y_cur))
                draw.rectangle([cx, y_cur, cx + cell3 - 1, y_cur + cell3 - 1], outline=(85, 92, 102, 255))
        y_cur += cell3 + 22

    # -------- SEÇÃO 3: STRIP DAS 4 VISTAS IDLE (2x SOBRE NEUTRO #3A3D42, ZERO flipX) --------
    draw.text(
        (pad, y_cur),
        "4 CAMERAS REAIS (Idle F00 — front_r, front_l, back_r, back_l) em 2x sobre #3A3D42 (Luz fixa topo-esquerda)",
        fill=(235, 210, 130, 255),
    )
    y_cur += sub_h
    strip_label_w = 165
    for row_label, bucket in (
        ("OrcWarrior\n(Ancora v11)", anchor_imgs),
        ("OrcBrawler B1\n(Cel+MatID CPU)", b1_imgs),
        ("OrcBrawler B2\n(Cel+img2img v10)", b2_imgs),
    ):
        draw.text((pad, y_cur + cell2 // 2 - 14), row_label, fill=(210, 216, 224, 255))
        for v_idx, sid in enumerate(views_4):
            img_arr = bucket.get(sid)
            if img_arr is not None:
                cell = _composite_sprite_cell(
                    img_arr,
                    scale=s2,
                    tile_path=None,
                    neutral_rgb=(58, 61, 66),
                    draw_ground_guide=True,
                    ground_y=126,
                )
                cx = pad + strip_label_w + v_idx * (cell2 + 8)
                canvas.paste(cell, (cx, y_cur))
                draw.rectangle([cx, y_cur, cx + cell2 - 1, y_cur + cell2 - 1], outline=(80, 86, 96, 255))
                draw.text((cx + 6, y_cur + 4), sid.replace("idle_", ""), fill=(235, 240, 245, 255))
        y_cur += cell2 + 24

    out = Path(output_path).resolve()
    out.parent.mkdir(parents=True, exist_ok=True)
    canvas.convert("RGB").save(out)
    return out


def run_poc_orc_brawler(
    out_dir: str | Path | None = None,
    *,
    skip_b2: bool = False,
    b2_strength: float = 0.28,
    b2_seed: int = 1337,
    master_materials_path: str | Path | None = None,
    orc_warrior_dir: str | Path | None = None,
    proving_grounds_dir: str | Path | None = None,
    lora_v10_path: str | Path | None = None,
) -> dict[str, Any]:
    """Executa o Gate Cirúrgico completo (6 quadros × B1 e B2 + .aseprite + prancha QA + métricas)."""
    dest = Path(out_dir or (OUTPUTS_DIR / "caminho_b_surgical_poc" / "OrcBrawler")).resolve()
    dest.mkdir(parents=True, exist_ok=True)

    bstatus = check_blender()
    if not bstatus.available:
        raise RuntimeError(f"Blender headless indisponível: {bstatus.error}")

    mat_path = Path(master_materials_path) if master_materials_path else DEFAULT_TACTICS_MASTER_MATERIALS_PATH
    mat_specs = build_orc_brawler_materials(mat_path if mat_path.is_file() else None)
    profile = load_profile("tactics-128")

    # 1. Render 3D Headless em 1 única sessão Blender (6 shots × 3 passes = 18 PNGs 512x512)
    renders_dir = dest / "renders_3d"
    renders_dir.mkdir(parents=True, exist_ok=True)
    job = {
        "out_dir": str(renders_dir),
        "master_materials_path": str(mat_path) if mat_path.is_file() else None,
        "shots": [{"id": s["id"], "pose": s["pose"], "view": s["view"]} for s in SURGICAL_SHOTS],
    }
    job_path = renders_dir / "job.json"
    job_path.write_text(json.dumps(job, indent=2), encoding="utf-8")
    run_blender_script(BLENDER_RUNNER_SCRIPT, [str(job_path)], timeout_sec=360)

    vcfg = VernizConfig(b2_strength=float(b2_strength), b2_seed=int(b2_seed))

    b1_dir = dest / "b1_cpu"
    b2_dir = dest / "b2_hybrid"
    b1_dir.mkdir(parents=True, exist_ok=True)
    b2_dir.mkdir(parents=True, exist_ok=True)

    b1_results: list[tuple[str, VernizResult]] = []
    b2_results: list[tuple[str, VernizResult]] = []
    b1_imgs: dict[str, np.ndarray] = {}
    b2_imgs: dict[str, np.ndarray] = {}

    # Carrega passes 512x512
    loaded_passes: dict[str, tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]] = {}
    for shot in SURGICAL_SHOTS:
        sid = shot["id"]
        sdir = renders_dir / sid
        cel_512 = np.asarray(Image.open(sdir / "cel_rgba.png").convert("RGBA"))
        mat_512 = np.asarray(Image.open(sdir / "mat_id.png").convert("RGBA"))
        norm_512, depth_512 = load_depth_normal_pass(sdir / "depth_normal.png")
        loaded_passes[sid] = (cel_512, mat_512, norm_512, depth_512)

        # 2. Variante B1 (100% CPU)
        res_b1 = apply_verniz_b1_cpu(cel_512, mat_512, norm_512, depth_512, cfg=vcfg, material_specs=mat_specs)
        b1_results.append((sid, res_b1))
        b1_imgs[sid] = res_b1.composite_rgba
        Image.fromarray(res_b1.composite_rgba, mode="RGBA").save(b1_dir / f"{sid}.png")

    # 3. Variante B2 (Cel 512 -> img2img leve pixelhere_local_v10 + Máscara 3D -> Postproc B1)
    if not skip_b2:
        engine = HybridB2Engine(lora_path=Path(lora_v10_path) if lora_v10_path else (MODELS_DIR / "core" / "pixelhere_local_v10"))
        try:
            for idx, shot in enumerate(SURGICAL_SHOTS):
                sid = shot["id"]
                cel_512, mat_512, norm_512, depth_512 = loaded_passes[sid]
                res_b2 = apply_verniz_b2_hybrid(
                    cel_512,
                    mat_512,
                    norm_512,
                    depth_512,
                    engine=engine,
                    view=shot["view"],
                    pose=shot["pose"],
                    cfg=vcfg,
                    material_specs=mat_specs,
                    seed_offset=idx * 37,
                )
                b2_results.append((sid, res_b2))
                b2_imgs[sid] = res_b2.composite_rgba
                Image.fromarray(res_b2.composite_rgba, mode="RGBA").save(b2_dir / f"{sid}.png")
                if res_b2.raw_b2_512 is not None:
                    Image.fromarray(res_b2.raw_b2_512, mode="RGBA").save(b2_dir / f"{sid}_raw512.png")
        finally:
            engine.close()

    # 4. Empacota `.aseprite` editáveis (2 camadas `body` + `handFront`, round-trip verificado)
    ase_b1 = pack_surgical_aseprite(b1_results, b1_dir / "OrcBrawler_surgical_B1.aseprite", material_specs=mat_specs)
    ase_b2 = (
        pack_surgical_aseprite(b2_results, b2_dir / "OrcBrawler_surgical_B2.aseprite", material_specs=mat_specs)
        if b2_results
        else {"packed": False, "reason": "skip_b2=True"}
    )

    # 5. Carrega âncora OrcWarrior (SOMENTE LEITURA!) para métricas e prancha comparativa
    anchor_dir = Path(orc_warrior_dir or DEFAULT_TACTICS_ORC_WARRIOR_DIR)
    anchor_imgs: dict[str, np.ndarray] = {}
    for shot in SURGICAL_SHOTS:
        p = anchor_dir / shot["anchor_rel"]
        if p.is_file():
            anchor_imgs[shot["id"]] = np.asarray(Image.open(p).convert("RGBA"))

    # 6. Monta prancha de decisão `surgical_gate_vs_orc_warrior.png`
    board_path = build_surgical_comparison_board(
        anchor_imgs,
        b1_imgs,
        b2_imgs if b2_imgs else b1_imgs,
        dest / "surgical_gate_vs_orc_warrior.png",
        proving_grounds_dir=Path(proving_grounds_dir) if proving_grounds_dir else DEFAULT_PROVING_GROUNDS_DIR,
    )

    # 7. Métricas objetivas anti-AI-slop (`surgical_metrics.json`)
    metrics: dict[str, Any] = {
        "character_id": "OrcBrawler",
        "gate_scope": "SURGICAL_GATE_ONLY_6_FRAMES",
        "technicalStatus": "TECHNICALLY_COMPLETE",
        "artisticStatus": "VISUAL_REVIEW_REQUIRED",
        "creatorApproval": "PENDING_CREATOR",
        "unityAuthorized": False,
        "blender": bstatus.to_dict(),
        "aseprite": {"B1_cpu": ase_b1, "B2_hybrid": ase_b2},
        "board_png": str(board_path),
        "shots": {},
        "non_mirror_checks": {},
    }

    for shot in SURGICAL_SHOTS:
        sid = shot["id"]
        entry: dict[str, Any] = {}
        if sid in anchor_imgs:
            entry["OrcWarrior_anchor"] = measure_sprite_metrics(anchor_imgs[sid], profile)
        if sid in b1_imgs:
            entry["B1_cpu"] = measure_sprite_metrics(b1_imgs[sid], profile)
        if sid in b2_imgs:
            entry["B2_hybrid"] = measure_sprite_metrics(b2_imgs[sid], profile)
        metrics["shots"][sid] = entry

    for variant_name, bucket in (("B1_cpu", b1_imgs), ("B2_hybrid", b2_imgs)):
        if not bucket:
            continue
        metrics["non_mirror_checks"][variant_name] = {
            "front_r_vs_front_l": check_horizontal_mirror(bucket["idle_front_r"], bucket["idle_front_l"]),
            "back_r_vs_back_l": check_horizontal_mirror(bucket["idle_back_r"], bucket["idle_back_l"]),
        }

    metrics_path = dest / "surgical_metrics.json"
    metrics_path.write_text(json.dumps(metrics, indent=2), encoding="utf-8")
    return metrics
