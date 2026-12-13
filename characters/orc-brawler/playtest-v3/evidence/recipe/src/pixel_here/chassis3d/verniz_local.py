"""Modo 1 — Verniz Pixel Art Local (B1 100% CPU + B2 Híbrido `pixelhere_local_v10`) sobre Chassi 3D."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

import numpy as np
from PIL import Image

from pixel_here.chassis3d.blender_bridge import check_blender, run_blender_script
from pixel_here.chassis3d.materials import (
    DEFAULT_TACTICS_MASTER_MATERIALS_PATH,
    build_orc_brawler_materials,
)
from pixel_here.chassis3d.verniz import (
    B2_NEGATIVE_PROMPT,
    HybridB2Engine,
    VernizConfig,
    VernizResult,
    apply_verniz_b1_cpu,
    apply_verniz_b2_hybrid,
    build_b2_prompt,
    load_depth_normal_pass,
    pack_surgical_aseprite,
)
from pixel_here.paths import MODELS_DIR, OUTPUTS_DIR, load_profile
from pixel_here.postproc.guardrails import audit_image, check_horizontal_mirror

BLENDER_RUNNER_SCRIPT = Path(__file__).resolve().parent / "blender_runner.py"

DEFAULT_SURGICAL_SHOTS: list[dict[str, str]] = [
    {"id": "idle_front_r", "pose": "idle", "view": "front_r"},
    {"id": "idle_front_l", "pose": "idle", "view": "front_l"},
    {"id": "idle_back_r", "pose": "idle", "view": "back_r"},
    {"id": "idle_back_l", "pose": "idle", "view": "back_l"},
    {"id": "attack_unarmed_front_r_02", "pose": "attack_unarmed_peak", "view": "front_r"},
    {"id": "defeat_front_r_04", "pose": "defeat_ground", "view": "front_r"},
]


def render_3d_chassis(
    out_dir: str | Path | None = None,
    *,
    character: str = "orc_brawler",
    variant: str = "both",  # "b1" | "b2" | "both"
    shots: list[dict[str, str]] | None = None,
    b2_strength: float = 0.24,
    b2_seed: int = 1337,
    pitch_deg: float = 37.5,
    pack_aseprite: bool = True,
    master_materials_path: str | Path | None = None,
    lora_v10_path: str | Path | None = None,
) -> dict[str, Any]:
    """Executa o Modo 1 (100% Independente Offline): Chassi 3D Headless + Verniz Local B1/B2 + `.aseprite`."""
    var = variant.strip().lower()
    if var not in {"b1", "b2", "both"}:
        raise ValueError(f"variant inválido: {variant!r}. Use 'b1', 'b2' ou 'both'.")

    bstatus = check_blender()
    if not bstatus.available:
        raise RuntimeError(f"Blender headless indisponível: {bstatus.error}")

    dest = Path(out_dir or (OUTPUTS_DIR / "chassis3d" / character)).resolve()
    dest.mkdir(parents=True, exist_ok=True)
    renders_dir = dest / "renders_3d"
    renders_dir.mkdir(parents=True, exist_ok=True)

    shot_list = shots or DEFAULT_SURGICAL_SHOTS
    mat_path = Path(master_materials_path) if master_materials_path else DEFAULT_TACTICS_MASTER_MATERIALS_PATH
    mat_specs = build_orc_brawler_materials(mat_path if mat_path.is_file() else None)
    profile = load_profile("tactics-128")

    job = {
        "character": character,
        "out_dir": str(renders_dir),
        "pitch_deg": float(pitch_deg),
        "master_materials_path": str(mat_path) if mat_path.is_file() else None,
        "shots": [{"id": s["id"], "pose": s["pose"], "view": s["view"]} for s in shot_list],
    }
    job_path = renders_dir / "job.json"
    job_path.write_text(json.dumps(job, indent=2), encoding="utf-8")
    run_blender_script(BLENDER_RUNNER_SCRIPT, [str(job_path)], timeout_sec=360)

    vcfg = VernizConfig(b2_strength=float(b2_strength), b2_seed=int(b2_seed))
    loaded_passes: dict[str, tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]] = {}
    for shot in shot_list:
        sid = shot["id"]
        sdir = renders_dir / sid
        cel_512 = np.asarray(Image.open(sdir / "cel_rgba.png").convert("RGBA"))
        mat_512 = np.asarray(Image.open(sdir / "mat_id.png").convert("RGBA"))
        norm_512, depth_512 = load_depth_normal_pass(sdir / "depth_normal.png")
        loaded_passes[sid] = (cel_512, mat_512, norm_512, depth_512)

    b1_dir = dest / "b1_cpu"
    b2_dir = dest / "b2_hybrid"
    b1_results: list[tuple[str, VernizResult]] = []
    b2_results: list[tuple[str, VernizResult]] = []
    b1_paths: dict[str, str] = {}
    b2_paths: dict[str, str] = {}
    audits: dict[str, dict[str, Any]] = {}

    if var in {"b1", "both"}:
        b1_dir.mkdir(parents=True, exist_ok=True)
        for shot in shot_list:
            sid = shot["id"]
            cel_512, mat_512, norm_512, depth_512 = loaded_passes[sid]
            res = apply_verniz_b1_cpu(cel_512, mat_512, norm_512, depth_512, cfg=vcfg, material_specs=mat_specs)
            b1_results.append((sid, res))
            out_png = b1_dir / f"{sid}.png"
            Image.fromarray(res.composite_rgba, mode="RGBA").save(out_png)
            b1_paths[sid] = str(out_png)
            rep = audit_image(res.composite_rgba, profile=profile)
            ys, xs = np.where(res.composite_rgba[..., 3] >= 128)
            audits.setdefault(sid, {})["B1_cpu"] = {
                "status": rep.status,
                "bbox_w": int(xs.max() - xs.min() + 1) if len(xs) else 0,
                "bbox_h": int(ys.max() - ys.min() + 1) if len(ys) else 0,
                "ground_y": int(ys.max()) if len(ys) else -1,
                "unique_colors": rep.unique_colors,
                "partial_alpha": rep.partial_alpha_pixels,
                "mixel_score": rep.mixel_score,
                "outline_dark_coverage": rep.outline_dark_coverage,
                "light_dx": rep.light_offset_dx,
                "light_dy": rep.light_offset_dy,
            }

    if var in {"b2", "both"}:
        b2_dir.mkdir(parents=True, exist_ok=True)
        engine = HybridB2Engine(
            lora_path=Path(lora_v10_path) if lora_v10_path else (MODELS_DIR / "core" / "pixelhere_local_v10")
        )
        try:
            for idx, shot in enumerate(shot_list):
                sid = shot["id"]
                cel_512, mat_512, norm_512, depth_512 = loaded_passes[sid]
                res = apply_verniz_b2_hybrid(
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
                b2_results.append((sid, res))
                out_png = b2_dir / f"{sid}.png"
                Image.fromarray(res.composite_rgba, mode="RGBA").save(out_png)
                b2_paths[sid] = str(out_png)
                rep = audit_image(res.composite_rgba, profile=profile)
                ys, xs = np.where(res.composite_rgba[..., 3] >= 128)
                audits.setdefault(sid, {})["B2_hybrid"] = {
                    "status": rep.status,
                    "bbox_w": int(xs.max() - xs.min() + 1) if len(xs) else 0,
                    "bbox_h": int(ys.max() - ys.min() + 1) if len(ys) else 0,
                    "ground_y": int(ys.max()) if len(ys) else -1,
                    "unique_colors": rep.unique_colors,
                    "partial_alpha": rep.partial_alpha_pixels,
                    "mixel_score": rep.mixel_score,
                    "outline_dark_coverage": rep.outline_dark_coverage,
                    "light_dx": rep.light_offset_dx,
                    "light_dy": rep.light_offset_dy,
                }
        finally:
            engine.close()

    ase_info: dict[str, Any] = {}
    if pack_aseprite:
        if b1_results:
            ase_info["B1_cpu"] = pack_surgical_aseprite(
                b1_results, b1_dir / f"{character}_B1.aseprite", material_specs=mat_specs
            )
        if b2_results:
            ase_info["B2_hybrid"] = pack_surgical_aseprite(
                b2_results, b2_dir / f"{character}_B2.aseprite", material_specs=mat_specs
            )

    non_mirror: dict[str, Any] = {}
    for label, res_list in (("B1_cpu", b1_results), ("B2_hybrid", b2_results)):
        by_id = {sid: r.composite_rgba for sid, r in res_list}
        if {"idle_front_r", "idle_front_l"}.issubset(by_id):
            non_mirror[label] = {
                "front_r_vs_front_l": check_horizontal_mirror(by_id["idle_front_r"], by_id["idle_front_l"]),
            }
            if {"idle_back_r", "idle_back_l"}.issubset(by_id):
                non_mirror[label]["back_r_vs_back_l"] = check_horizontal_mirror(
                    by_id["idle_back_r"], by_id["idle_back_l"]
                )

    summary = {
        "mode": "local_independent_3d",
        "character": character,
        "variant": var,
        "out_dir": str(dest),
        "renders_3d_dir": str(renders_dir),
        "blender": bstatus.to_dict(),
        "b1_pngs": b1_paths,
        "b2_pngs": b2_paths,
        "aseprite": ase_info,
        "audits": audits,
        "non_mirror_checks": non_mirror,
    }
    (dest / "chassis3d_manifest.json").write_text(json.dumps(summary, indent=2), encoding="utf-8")
    return summary


__all__ = [
    "B2_NEGATIVE_PROMPT",
    "DEFAULT_SURGICAL_SHOTS",
    "HybridB2Engine",
    "VernizConfig",
    "VernizResult",
    "apply_verniz_b1_cpu",
    "apply_verniz_b2_hybrid",
    "build_b2_prompt",
    "load_depth_normal_pass",
    "pack_surgical_aseprite",
    "render_3d_chassis",
]
