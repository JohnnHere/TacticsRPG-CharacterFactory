"""Caminho B — Chassi/Manequim 3D Headless (Blender) -> Verniz Pixel Art 128x128."""

from __future__ import annotations

from typing import Any

from pixel_here.chassis3d.blender_bridge import (
    BlenderStatus,
    check_blender,
    find_blender,
    run_blender_script,
)
from pixel_here.chassis3d.materials import (
    CANONICAL_OUTLINE_HEX,
    CANONICAL_OUTLINE_RGB,
    HAND_FRONT_MAT_IDS,
    MATERIAL_SPECS,
    MaterialSpec,
    decode_mat_id_image,
    get_character_palette_rgb,
    load_tactics_master_materials,
)

__all__ = [
    "BlenderStatus",
    "CANONICAL_OUTLINE_HEX",
    "CANONICAL_OUTLINE_RGB",
    "HAND_FRONT_MAT_IDS",
    "HybridB2Engine",
    "MATERIAL_SPECS",
    "MaterialSpec",
    "VernizConfig",
    "VernizResult",
    "apply_verniz_b1_cpu",
    "apply_verniz_b2_hybrid",
    "check_blender",
    "decode_mat_id_image",
    "find_blender",
    "get_character_palette_rgb",
    "load_tactics_master_materials",
    "pack_surgical_aseprite",
    "run_blender_script",
    "run_poc_orc_brawler",
]


def __getattr__(name: str) -> Any:
    """Importação preguiçosa dos módulos que dependem de PIL/diffusers (mantém Blender Python 100% compatível)."""
    if name in {
        "HybridB2Engine",
        "VernizConfig",
        "VernizResult",
        "apply_verniz_b1_cpu",
        "apply_verniz_b2_hybrid",
        "pack_surgical_aseprite",
    }:
        from pixel_here.chassis3d import verniz

        return getattr(verniz, name)
    if name == "run_poc_orc_brawler":
        from pixel_here.chassis3d.poc_orc_brawler import run_poc_orc_brawler

        return run_poc_orc_brawler
    raise AttributeError(f"module {__name__!r} has no attribute {name!r}")
