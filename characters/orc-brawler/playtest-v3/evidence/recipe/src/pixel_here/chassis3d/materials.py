"""Definição de materiais, rampas TacticsRPG (master-materials.json) e chaves Material-ID."""

from __future__ import annotations

import json
from dataclasses import dataclass
from pathlib import Path
from typing import Any

import numpy as np

from pixel_here.palettes import parse_hex_color

CANONICAL_OUTLINE_HEX = "#0C0F12"
CANONICAL_OUTLINE_RGB: tuple[int, int, int] = parse_hex_color(CANONICAL_OUTLINE_HEX)

# Caminho somente-leitura padrão do master-materials.json (usado se existir; fallback embutido abaixo).
DEFAULT_TACTICS_MASTER_MATERIALS_PATH = Path(
    r"C:\Users\João Orlando\Documents\Projetos Unity\TacticsRPG-CharacterFactory\config\master-materials.json"
)

# Rampas canônicas idênticas ao config/master-materials.json + "Verde Warcraft" extraído do OrcWarrior v11.
EMBEDDED_MASTER_RAMPS: dict[str, list[str]] = {
    "ink": ["#020203", "#060608", "#0C0F12"],
    "orcSkinWarcraft": ["#1A2910", "#2A3F16", "#3A541E", "#4D6B26", "#5E7B2C", "#748B36"],
    "darkIron": ["#14141A", "#212228", "#313337", "#4A4C50", "#656669"],
    "forgedSteel": ["#252B2F", "#535558", "#757678", "#8D8E8F", "#B0B2B4"],
    "restrainedBronzeGold": ["#4A371C", "#7A5C2A", "#A68440", "#C7AB62"],
    "leather": ["#1D1919", "#352824", "#3F302A", "#553E35", "#705C49"],
    "wood": ["#312019", "#392A20", "#533622", "#74502D"],
    "stone": ["#373837", "#45423E", "#514E48", "#69645A", "#84827D"],
    "crimsonClothReference": ["#240C16", "#33131C", "#482126", "#5D2E2C"],
    "handwrapLinen": ["#383229", "#595043", "#7C715E", "#A3967E"],
    "fighterTrousers": ["#181A1F", "#252930", "#363B42", "#4D5259"],
    "hairDark": ["#121014", "#221E24", "#363038", "#4D4650"],
    "tuskIvory": ["#5A5243", "#9E9580", "#DBD4BE"],
}


@dataclass(frozen=True)
class MaterialSpec:
    mat_id: int
    name: str
    key_rgb: tuple[int, int, int]
    ramp_hex: tuple[str, ...]
    layer_group: str = "body"  # "body" | "handFront"
    internal_line_priority: int = 1  # >0 gera contorno interno 1px ao encostar em outro material
    detail_preserve: bool = False  # True protege micro-detalhes (olhos/presas/fivelas) de limpeza 1px

    @property
    def ramp_rgb(self) -> list[tuple[int, int, int]]:
        return [parse_hex_color(h) for h in self.ramp_hex]


def load_tactics_master_materials(path: str | Path | None = None) -> dict[str, list[str]]:
    """Carrega rampas de `master-materials.json` em modo somente-leitura, com fallback embutido."""
    ramps = {k: list(v) for k, v in EMBEDDED_MASTER_RAMPS.items()}
    candidate = Path(path) if path else DEFAULT_TACTICS_MASTER_MATERIALS_PATH
    if candidate.is_file():
        try:
            data: dict[str, Any] = json.loads(candidate.read_text(encoding="utf-8"))
            for key, vals in (data.get("ramps") or {}).items():
                if isinstance(vals, list) and vals:
                    ramps[str(key)] = [str(x).upper() for x in vals]
        except Exception:
            pass
    return ramps


def build_orc_brawler_materials(master_materials_path: str | Path | None = None) -> dict[int, MaterialSpec]:
    """Monta a tabela de materiais do Orc Brawler usando rampas reais do TacticsRPG (36-40 cores máx)."""
    ramps = load_tactics_master_materials(master_materials_path)

    # Cores-chave bem separadas no cubo RGB (distância >= 80 entre quaisquer duas)
    # para decodificação determinística 100% exata do passe mat_id.png.
    specs = [
        MaterialSpec(
            mat_id=1,
            name="skin_body",
            key_rgb=(40, 220, 40),
            ramp_hex=tuple(ramps["orcSkinWarcraft"]),
            layer_group="body",
            internal_line_priority=1,
        ),
        MaterialSpec(
            mat_id=2,
            name="headband_crimson",
            key_rgb=(220, 40, 60),
            ramp_hex=tuple(ramps["crimsonClothReference"]),
            layer_group="body",
            internal_line_priority=2,
        ),
        MaterialSpec(
            mat_id=3,
            name="leather_dark",
            key_rgb=(160, 90, 30),
            ramp_hex=tuple(ramps["leather"]),
            layer_group="body",
            internal_line_priority=2,
        ),
        MaterialSpec(
            mat_id=4,
            name="leather_warm",
            key_rgb=(230, 150, 40),
            ramp_hex=tuple(ramps["wood"]),
            layer_group="body",
            internal_line_priority=2,
        ),
        MaterialSpec(
            mat_id=5,
            name="dark_iron",
            key_rgb=(60, 100, 220),
            ramp_hex=tuple(ramps["darkIron"]),
            layer_group="body",
            internal_line_priority=2,
            detail_preserve=True,
        ),
        MaterialSpec(
            mat_id=6,
            name="forged_steel",
            key_rgb=(160, 210, 250),
            ramp_hex=tuple(ramps["forgedSteel"][:4]),
            layer_group="body",
            internal_line_priority=2,
            detail_preserve=True,
        ),
        MaterialSpec(
            mat_id=7,
            name="cloth_pants",
            key_rgb=(120, 40, 200),
            ramp_hex=tuple(ramps["fighterTrousers"]),
            layer_group="body",
            internal_line_priority=1,
        ),
        MaterialSpec(
            mat_id=8,
            name="handwrap_back",
            key_rgb=(220, 210, 130),
            ramp_hex=tuple(ramps["handwrapLinen"]),
            layer_group="body",
            internal_line_priority=2,
        ),
        MaterialSpec(
            mat_id=9,
            name="handwrap_front",
            key_rgb=(250, 240, 60),
            ramp_hex=tuple(ramps["handwrapLinen"]),
            layer_group="handFront",
            internal_line_priority=3,
        ),
        MaterialSpec(
            mat_id=10,
            name="tusk_eye",
            key_rgb=(250, 250, 250),
            ramp_hex=tuple(ramps["tuskIvory"]),
            layer_group="body",
            internal_line_priority=0,
            detail_preserve=True,
        ),
        MaterialSpec(
            mat_id=11,
            name="hair_dark",
            key_rgb=(70, 50, 90),
            ramp_hex=tuple(ramps["hairDark"]),
            layer_group="body",
            internal_line_priority=2,
        ),
        MaterialSpec(
            mat_id=12,
            name="cestus_iron_front",
            key_rgb=(40, 220, 220),
            ramp_hex=tuple(ramps["darkIron"]),
            layer_group="handFront",
            internal_line_priority=3,
            detail_preserve=True,
        ),
        MaterialSpec(
            mat_id=13,
            name="hand_front_skin",
            key_rgb=(130, 250, 110),
            ramp_hex=tuple(ramps["orcSkinWarcraft"]),
            layer_group="handFront",
            internal_line_priority=2,
        ),
        MaterialSpec(
            mat_id=14,
            name="eye_pupil",
            key_rgb=(250, 60, 220),
            ramp_hex=("#0C0F12", "#181A20"),
            layer_group="body",
            internal_line_priority=0,
            detail_preserve=True,
        ),
    ]
    return {s.mat_id: s for s in specs}


MATERIAL_SPECS: dict[int, MaterialSpec] = build_orc_brawler_materials()
HAND_FRONT_MAT_IDS: frozenset[int] = frozenset(
    spec.mat_id for spec in MATERIAL_SPECS.values() if spec.layer_group == "handFront"
)


def decode_mat_id_image(
    mat_rgba: np.ndarray,
    material_specs: dict[int, MaterialSpec] | None = None,
) -> np.ndarray:
    """Converte um render RGBA de Material-ID em matriz int32 `(H, W)` (0 = fundo transparente)."""
    specs = material_specs or MATERIAL_SPECS
    h, w = mat_rgba.shape[:2]
    out = np.zeros((h, w), dtype=np.int32)
    alpha = mat_rgba[..., 3] >= 128
    if not np.any(alpha):
        return out

    ids = np.array(sorted(specs.keys()), dtype=np.int32)
    keys = np.array([specs[i].key_rgb for i in ids], dtype=np.int32)  # (M, 3)

    pix = mat_rgba[alpha, :3].astype(np.int32)  # (N, 3)
    # Distância quadrática RGB para chave mais próxima (exata em render sem AA)
    diff = pix[:, None, :] - keys[None, :, :]
    dist2 = np.sum(diff * diff, axis=-1)
    nearest = np.argmin(dist2, axis=1)
    out[alpha] = ids[nearest]
    return out


def get_character_palette_rgb(
    material_specs: dict[int, MaterialSpec] | None = None,
    *,
    include_outline: bool = True,
) -> np.ndarray:
    """Retorna a paleta deduplicada `(K, 3)` uint8 do personagem (compatível com budget 24-48 cores)."""
    specs = material_specs or MATERIAL_SPECS
    colors: list[tuple[int, int, int]] = []
    if include_outline:
        colors.append(CANONICAL_OUTLINE_RGB)
    for mid in sorted(specs.keys()):
        for rgb in specs[mid].ramp_rgb:
            if rgb not in colors:
                colors.append(rgb)
    return np.asarray(colors, dtype=np.uint8)
