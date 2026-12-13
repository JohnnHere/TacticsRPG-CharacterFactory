"""Utilitários de cor perceptual (OKLab), paletas .gpl/.hex e Palette Locking."""

from __future__ import annotations

from pathlib import Path
from typing import Iterable

import numpy as np


def parse_hex_color(value: str) -> tuple[int, int, int]:
    """Converte '#RRGGBB' ou 'RRGGBB' ou '#RGB' em tupla (R, G, B)."""
    cleaned = value.strip().lstrip("#")
    if len(cleaned) == 3:
        cleaned = "".join(ch * 2 for ch in cleaned)
    if len(cleaned) != 6:
        raise ValueError(f"Cor hex inválida: '{value}'")
    return (int(cleaned[0:2], 16), int(cleaned[2:4], 16), int(cleaned[4:6], 16))


def rgb_to_hex(rgb: tuple[int, int, int] | np.ndarray) -> str:
    r, g, b = int(rgb[0]), int(rgb[1]), int(rgb[2])
    return f"#{r:02X}{g:02X}{b:02X}"


def srgb_to_oklab(rgb: np.ndarray) -> np.ndarray:
    """Converte array sRGB (..., 3) em [0..255] para OKLab perceptual (..., 3).

    Implementação exata da transformação de Björn Ottosson, totalmente vetorizada
    em NumPy (CPU, milissegundos mesmo para imagens grandes).
    """
    c = np.asarray(rgb, dtype=np.float64) / 255.0
    linear = np.where(c <= 0.04045, c / 12.92, np.power((c + 0.055) / 1.055, 2.4))

    r, g, b = linear[..., 0], linear[..., 1], linear[..., 2]
    l = 0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b
    m = 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b
    s = 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b

    l_ = np.cbrt(np.maximum(l, 0.0))
    m_ = np.cbrt(np.maximum(m, 0.0))
    s_ = np.cbrt(np.maximum(s, 0.0))

    L = 0.2104542553 * l_ + 0.7936177850 * m_ - 0.0040720468 * s_
    a = 1.9779984951 * l_ - 2.4285922050 * m_ + 0.4505937099 * s_
    b_out = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.8086757660 * s_
    return np.stack([L, a, b_out], axis=-1)


def oklab_to_srgb(lab: np.ndarray) -> np.ndarray:
    """Converte array OKLab (..., 3) de volta para sRGB uint8 [0..255]."""
    lab = np.asarray(lab, dtype=np.float64)
    L, a, b = lab[..., 0], lab[..., 1], lab[..., 2]

    l_ = L + 0.3963377774 * a + 0.2158037573 * b
    m_ = L - 0.1055613458 * a - 0.0638541728 * b
    s_ = L - 0.0894841775 * a - 1.2914855480 * b

    l = l_ * l_ * l_
    m = m_ * m_ * m_
    s = s_ * s_ * s_

    r_lin = +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s
    g_lin = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s
    b_lin = -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s

    lin = np.clip(np.stack([r_lin, g_lin, b_lin], axis=-1), 0.0, 1.0)
    srgb = np.where(
        lin <= 0.0031308,
        12.92 * lin,
        1.055 * np.power(lin, 1.0 / 2.4) - 0.055,
    )
    return np.clip(np.round(srgb * 255.0), 0, 255).astype(np.uint8)


def relative_luminance(rgb: np.ndarray) -> np.ndarray:
    """Luminância relativa Rec. 709 [0..1] a partir de RGB uint8."""
    c = np.asarray(rgb, dtype=np.float64) / 255.0
    return 0.2126 * c[..., 0] + 0.7152 * c[..., 1] + 0.0722 * c[..., 2]


def hsv_saturation(rgb: np.ndarray) -> np.ndarray:
    """Saturação HSV [0..1] a partir de RGB uint8."""
    c = np.asarray(rgb, dtype=np.float64) / 255.0
    cmax = np.max(c, axis=-1)
    cmin = np.min(c, axis=-1)
    delta = cmax - cmin
    return np.where(cmax > 1e-8, delta / np.maximum(cmax, 1e-8), 0.0)


def load_palette(path: str | Path) -> np.ndarray:
    """Carrega paleta de arquivo .gpl (GIMP/Aseprite), .hex (Lospec) ou .png (cores únicas)."""
    p = Path(path)
    if not p.is_file():
        raise FileNotFoundError(f"Arquivo de paleta não encontrado: {p}")

    suffix = p.suffix.lower()
    colors: list[tuple[int, int, int]] = []

    if suffix == ".gpl":
        for line in p.read_text(encoding="utf-8", errors="ignore").splitlines():
            stripped = line.strip()
            if (
                not stripped
                or stripped.startswith("#")
                or stripped.startswith("GIMP Palette")
                or stripped.startswith("Name:")
                or stripped.startswith("Columns:")
                or stripped.startswith("Channels:")
            ):
                continue
            parts = stripped.split()
            if len(parts) >= 3:
                try:
                    r, g, b = int(parts[0]), int(parts[1]), int(parts[2])
                    if 0 <= r <= 255 and 0 <= g <= 255 and 0 <= b <= 255:
                        colors.append((r, g, b))
                except ValueError:
                    continue
    elif suffix in {".hex", ".txt"}:
        for line in p.read_text(encoding="utf-8", errors="ignore").splitlines():
            stripped = line.strip()
            if not stripped or stripped.startswith("#") and len(stripped) not in {4, 7}:
                continue
            if stripped.startswith(";"):
                continue
            token = stripped.split()[0]
            try:
                colors.append(parse_hex_color(token))
            except ValueError:
                continue
    elif suffix in {".png", ".webp", ".bmp"}:
        from PIL import Image

        arr = np.asarray(Image.open(p).convert("RGBA"))
        opaque = arr[arr[..., 3] >= 128][..., :3]
        if len(opaque) > 0:
            uniq = np.unique(opaque.reshape(-1, 3), axis=0)
            colors = [tuple(int(x) for x in row) for row in uniq]
    else:
        raise ValueError(f"Formato de paleta não suportado: '{suffix}' (use .gpl, .hex ou .png)")

    if not colors:
        raise ValueError(f"Nenhuma cor válida encontrada em {p}")

    # Deduplica preservando ordem
    deduped = list(dict.fromkeys(colors))
    return np.asarray(deduped, dtype=np.uint8)


def save_gpl_palette(
    colors: Iterable[tuple[int, int, int]] | np.ndarray,
    output_path: str | Path,
    name: str = "PixelHere Palette",
) -> Path:
    """Salva uma paleta RGB em formato .gpl compatível com Aseprite e GIMP."""
    out = Path(output_path)
    out.parent.mkdir(parents=True, exist_ok=True)
    lines = [
        "GIMP Palette",
        f"Name: {name}",
        "Columns: 8",
        "# Generated by Pixel Here (OKLab)",
    ]
    for idx, rgb in enumerate(colors):
        r, g, b = int(rgb[0]), int(rgb[1]), int(rgb[2])
        lines.append(f"{r:3d} {g:3d} {b:3d}\tColor_{idx:02d}_{r:02X}{g:02X}{b:02X}")
    out.write_text("\n".join(lines) + "\n", encoding="utf-8")
    return out


def extract_oklab_palette(
    rgba: np.ndarray,
    max_colors: int,
    *,
    seed: int = 42,
    max_iters: int = 18,
    preserve_darkest: bool = True,
) -> np.ndarray:
    """Extrai paleta otimizada de até `max_colors` cores em espaço OKLab via k-means++ ponderado.

    Trabalha sobre o histograma único de cores opacas, preservando acentos raros
    (olhos, brilhos) e contornos escuros sem diluir tudo na média.
    """
    if max_colors < 1:
        raise ValueError("max_colors deve ser >= 1")

    opaque = rgba[rgba[..., 3] >= 128][..., :3]
    if len(opaque) == 0:
        return np.zeros((0, 3), dtype=np.uint8)

    unique_rgb, counts = np.unique(opaque.reshape(-1, 3), axis=0, return_counts=True)
    if len(unique_rgb) <= max_colors:
        order = np.argsort(relative_luminance(unique_rgb))
        return unique_rgb[order].astype(np.uint8)

    lab = srgb_to_oklab(unique_rgb)
    # Peso sublinear sqrt(count) impede que fundo/corpo grande apague detalhes pequenos como olhos!
    weights = np.sqrt(counts.astype(np.float64))

    rng = np.random.default_rng(seed)
    chosen_indices: list[int] = []

    if preserve_darkest:
        darkest_idx = int(np.argmin(lab[:, 0]))
        chosen_indices.append(darkest_idx)
    else:
        chosen_indices.append(int(np.argmax(weights)))

    # K-means++ determinístico em OKLab
    min_dist_sq = np.sum((lab - lab[chosen_indices[0]]) ** 2, axis=1)
    while len(chosen_indices) < max_colors:
        scores = min_dist_sq * weights
        total = float(np.sum(scores))
        if total <= 1e-12:
            break
        # Escolhe o ponto mais distante ponderado (determinístico e estável para pixel art)
        next_idx = int(np.argmax(scores))
        if next_idx in chosen_indices:
            probs = scores / total
            next_idx = int(rng.choice(len(lab), p=probs))
        chosen_indices.append(next_idx)
        d_new = np.sum((lab - lab[next_idx]) ** 2, axis=1)
        min_dist_sq = np.minimum(min_dist_sq, d_new)

    centers = lab[chosen_indices].copy()
    k = len(centers)

    for _ in range(max_iters):
        # Distância quadrada de cada cor única aos centróides
        diffs = lab[:, None, :] - centers[None, :, :]
        dist_sq = np.sum(diffs * diffs, axis=2)
        labels = np.argmin(dist_sq, axis=1)

        new_centers = centers.copy()
        for ci in range(k):
            mask = labels == ci
            if np.any(mask):
                w = weights[mask][:, None]
                new_centers[ci] = np.sum(lab[mask] * w, axis=0) / np.sum(w)
        if np.max(np.abs(new_centers - centers)) < 1e-4:
            centers = new_centers
            break
        centers = new_centers

    # Snapping de cada centróide para a cor real mais próxima (medoide) evita cores "lavadas"
    diffs = lab[:, None, :] - centers[None, :, :]
    dist_sq = np.sum(diffs * diffs, axis=2)
    labels = np.argmin(dist_sq, axis=1)

    medoids: list[np.ndarray] = []
    for ci in range(k):
        mask = np.where(labels == ci)[0]
        if len(mask) == 0:
            continue
        sub_dist = dist_sq[mask, ci]
        best_local = mask[int(np.argmin(sub_dist))]
        medoids.append(unique_rgb[best_local])

    palette = np.unique(np.asarray(medoids, dtype=np.uint8), axis=0)
    order = np.argsort(relative_luminance(palette))
    return palette[order].astype(np.uint8)


def quantize_to_palette_oklab(rgba: np.ndarray, palette_rgb: np.ndarray) -> np.ndarray:
    """Mapeia todos os pixels opacos de `rgba` para a cor mais próxima em `palette_rgb` via OKLab."""
    out = rgba.copy()
    if len(palette_rgb) == 0:
        return out

    opaque_mask = out[..., 3] >= 128
    if not np.any(opaque_mask):
        return out

    opaque_rgb = out[opaque_mask][..., :3]
    unique_rgb, inverse = np.unique(opaque_rgb.reshape(-1, 3), axis=0, return_inverse=True)

    uniq_lab = srgb_to_oklab(unique_rgb)
    pal_lab = srgb_to_oklab(palette_rgb)

    # Cálculo em blocos para manter baixo pico de memória
    mapped_unique = np.empty_like(unique_rgb)
    chunk_size = 2048
    for start in range(0, len(uniq_lab), chunk_size):
        chunk = uniq_lab[start : start + chunk_size]
        diffs = chunk[:, None, :] - pal_lab[None, :, :]
        dist_sq = np.sum(diffs * diffs, axis=2)
        nearest = np.argmin(dist_sq, axis=1)
        mapped_unique[start : start + chunk_size] = palette_rgb[nearest]

    out_rgb = out[..., :3]
    out_rgb[opaque_mask] = mapped_unique[inverse]
    out[..., :3] = out_rgb
    return out
