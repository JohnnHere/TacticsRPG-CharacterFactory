"""Modo 2 — Apoio Pré-Geração (`prep_guide`) e Blindagem Anti-Slop Pós-Geração (`masterize`) para Nano Banana / geradores externos."""

from __future__ import annotations

from pixel_here.shield.masterize import (
    MasterizeConfig,
    audit_and_fix_mirror_cheat,
    downsample_medoid_grid,
    masterize_external_art,
    masterize_external_batch,
    remove_bg_with_cavities,
)
from pixel_here.shield.prep_guide import (
    build_3d_chassis_guides,
    build_anchor_reference_sheet,
    prepare_reference_guide,
)

__all__ = [
    "MasterizeConfig",
    "audit_and_fix_mirror_cheat",
    "build_3d_chassis_guides",
    "build_anchor_reference_sheet",
    "downsample_medoid_grid",
    "masterize_external_art",
    "masterize_external_batch",
    "prepare_reference_guide",
    "remove_bg_with_cavities",
]
