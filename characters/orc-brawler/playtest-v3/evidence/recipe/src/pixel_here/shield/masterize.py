"""Modo 2 (Pós-Geração / Blindagem Anti-Slop): limpa saídas brutas 1024x1024 (Nano Banana / externas) para pixel art nativo."""

from __future__ import annotations

import json
import tempfile
from collections import deque
from dataclasses import dataclass
from pathlib import Path
from typing import Any

import numpy as np
from PIL import Image

from pixel_here.aseprite.bridge import check_aseprite, inspect_aseprite_binary, pack_to_aseprite
from pixel_here.chassis3d.materials import CANONICAL_OUTLINE_RGB
from pixel_here.inference.turnaround import relight_flipped_top_left, slice_grid_2x2
from pixel_here.palettes import (
    extract_oklab_palette,
    load_palette,
    parse_hex_color,
    relative_luminance,
    save_gpl_palette,
    srgb_to_oklab,
)
from pixel_here.paths import TMP_DIR, load_profile
from pixel_here.postproc.cleanup import outer_perimeter_mask
from pixel_here.postproc.guardrails import audit_image, check_horizontal_mirror


@dataclass(frozen=True)
class MasterizeConfig:
    target_size: int = 128
    ground_y: int = 126
    target_standing_height: int = 118
    max_colors: int = 34
    outline_hex: str = "#0C0F12"
    profile_name: str = "tactics-128"
    reference_palette_path: Path | None = None
    # Parâmetros de remoção de fundo + cavidades fechadas + franja JPEG
    bg_delta_rgb: int = 18
    fringe_delta_rgb: int = 34
    max_cavity_std: float = 7.5
    max_cavity_chroma: float = 14.0
    min_dark_border_frac: float = 0.52
    # Parâmetros do detector/corretor anti-espelhamento
    mirror_iou_threshold: float = 0.86
    light_dx_threshold_norm: float = 0.015
    auto_relight_mirror: bool = True
    # Retorno de empacotamento
    pack_aseprite: bool = True


def _connected_components_bool(mask: np.ndarray) -> list[list[tuple[int, int]]]:
    """Rotula componentes conexos 4-conectados de uma máscara booleana (100% CPU, zero dependências externas)."""
    h, w = mask.shape
    visited = np.zeros((h, w), dtype=bool)
    comps: list[list[tuple[int, int]]] = []
    ys, xs = np.where(mask)
    for y0, x0 in zip(ys.tolist(), xs.tolist()):
        if visited[y0, x0]:
            continue
        comp: list[tuple[int, int]] = []
        dq: deque[tuple[int, int]] = deque([(y0, x0)])
        visited[y0, x0] = True
        while dq:
            cy, cx = dq.popleft()
            comp.append((cy, cx))
            if cy > 0 and mask[cy - 1, cx] and not visited[cy - 1, cx]:
                visited[cy - 1, cx] = True
                dq.append((cy - 1, cx))
            if cy + 1 < h and mask[cy + 1, cx] and not visited[cy + 1, cx]:
                visited[cy + 1, cx] = True
                dq.append((cy + 1, cx))
            if cx > 0 and mask[cy, cx - 1] and not visited[cy, cx - 1]:
                visited[cy, cx - 1] = True
                dq.append((cy, cx - 1))
            if cx + 1 < w and mask[cy, cx + 1] and not visited[cy, cx + 1]:
                visited[cy, cx + 1] = True
                dq.append((cy, cx + 1))
        comps.append(comp)
    return comps


def remove_bg_with_cavities(
    img_arr: np.ndarray,
    *,
    delta_rgb: int = 18,
    fringe_delta_rgb: int = 34,
    min_cavity_area: int | None = None,
    min_dark_border_frac: float = 0.52,
    max_cavity_std: float = 7.5,
    max_cavity_chroma: float = 14.0,
) -> tuple[np.ndarray, dict[str, Any]]:
    """Remove fundo externo + cavidades internas fechadas (ex.: triângulo cinza sob braço) + franjas JPEG.

    Protege fivelas e placas metálicas reais exigindo simultaneamente:
      1. Cor interna próxima à mediana neutra da borda (`ΔRGB <= delta_rgb`, croma baixo);
      2. Variância interna baixa (`std <= max_cavity_std`, fundo chapado — metais têm gradiente sombreado);
      3. Perímetro majoritariamente cercado pelo contorno escuro do sprite (`lum <= 0.16`, fração `>= min_dark_border_frac`).
    """
    arr = np.asarray(img_arr, dtype=np.uint8)
    if arr.ndim != 3 or arr.shape[2] not in (3, 4):
        raise ValueError(f"Imagem inválida: esperado (H, W, 3|4), recebido {arr.shape}")

    h, w = arr.shape[:2]
    rgb = arr[..., :3]
    has_alpha = arr.shape[2] == 4
    init_alpha = arr[..., 3] >= 128 if has_alpha else np.ones((h, w), dtype=bool)

    # 1. Estima cor mediana do fundo pelas 4 bordas
    border_px = np.concatenate([rgb[0], rgb[-1], rgb[:, 0], rgb[:, -1]], axis=0)
    bg_med = np.median(border_px, axis=0).astype(np.int32)
    rgb_i32 = rgb.astype(np.int32)
    dist_bg = np.max(np.abs(rgb_i32 - bg_med[None, None, :]), axis=-1)
    chroma = np.max(rgb_i32, axis=-1) - np.min(rgb_i32, axis=-1)

    near_bg = (dist_bg <= int(delta_rgb)) & (chroma <= int(max_cavity_chroma + 6))
    if has_alpha:
        near_bg |= ~init_alpha

    # 2. Flood-fill externo partindo das bordas
    exterior = np.zeros((h, w), dtype=bool)
    dq: deque[tuple[int, int]] = deque()
    for x in range(w):
        if near_bg[0, x] and not exterior[0, x]:
            exterior[0, x] = True
            dq.append((0, x))
        if near_bg[h - 1, x] and not exterior[h - 1, x]:
            exterior[h - 1, x] = True
            dq.append((h - 1, x))
    for y in range(h):
        if near_bg[y, 0] and not exterior[y, 0]:
            exterior[y, 0] = True
            dq.append((y, 0))
        if near_bg[y, w - 1] and not exterior[y, w - 1]:
            exterior[y, w - 1] = True
            dq.append((y, w - 1))
    while dq:
        cy, cx = dq.popleft()
        if cy > 0 and near_bg[cy - 1, cx] and not exterior[cy - 1, cx]:
            exterior[cy - 1, cx] = True
            dq.append((cy - 1, cx))
        if cy + 1 < h and near_bg[cy + 1, cx] and not exterior[cy + 1, cx]:
            exterior[cy + 1, cx] = True
            dq.append((cy + 1, cx))
        if cx > 0 and near_bg[cy, cx - 1] and not exterior[cy, cx - 1]:
            exterior[cy, cx - 1] = True
            dq.append((cy, cx - 1))
        if cx + 1 < w and near_bg[cy, cx + 1] and not exterior[cy, cx + 1]:
            exterior[cy, cx + 1] = True
            dq.append((cy, cx + 1))

    # 3. Detecção cirúrgica de cavidades internas fechadas (vãos de fundo presos sob braços/pernas!)
    internal_candidates = near_bg & (~exterior)
    min_area = min_cavity_area if min_cavity_area is not None else max(16, int(round((h * w) * 0.00025)))
    bg_mask = exterior.copy()
    removed_cavities: list[dict[str, Any]] = []
    preserved_internal: list[dict[str, Any]] = []

    lum_full = relative_luminance(rgb)
    for comp in _connected_components_bool(internal_candidates):
        area = len(comp)
        if area < min_area:
            continue
        ys_c = np.array([pt[0] for pt in comp], dtype=np.int32)
        xs_c = np.array([pt[1] for pt in comp], dtype=np.int32)
        comp_rgb = rgb[ys_c, xs_c].astype(np.float64)
        comp_std = float(np.mean(np.std(comp_rgb, axis=0)))
        comp_chroma = float(np.mean(chroma[ys_c, xs_c]))

        # Anel de borda de 2px ao redor da cavidade para verificar se é cercada pelo contorno escuro
        y0, y1 = max(0, int(ys_c.min()) - 2), min(h, int(ys_c.max()) + 3)
        x0, x1 = max(0, int(xs_c.min()) - 2), min(w, int(xs_c.max()) + 3)
        sub_mask = np.zeros((y1 - y0, x1 - x0), dtype=bool)
        sub_mask[ys_c - y0, xs_c - x0] = True
        dil = sub_mask.copy()
        for _ in range(2):
            nxt = dil.copy()
            nxt[1:, :] |= dil[:-1, :]
            nxt[:-1, :] |= dil[1:, :]
            nxt[:, 1:] |= dil[:, :-1]
            nxt[:, :-1] |= dil[:, 1:]
            dil = nxt
        ring = dil & (~sub_mask)
        ring_lums = lum_full[y0:y1, x0:x1][ring]
        dark_frac = float(np.mean(ring_lums <= 0.16)) if len(ring_lums) > 0 else 0.0

        info = {
            "area": area,
            "bbox": [int(xs_c.min()), int(ys_c.min()), int(xs_c.max()), int(ys_c.max())],
            "dark_border_frac": round(dark_frac, 3),
            "color_std": round(comp_std, 2),
            "mean_chroma": round(comp_chroma, 2),
        }

        if dark_frac >= min_dark_border_frac and comp_std <= max_cavity_std and comp_chroma <= max_cavity_chroma:
            bg_mask[ys_c, xs_c] = True
            removed_cavities.append(info)
        else:
            preserved_internal.append(info)

    # 4. Remoção de 1-2 px de franja cinza JPEG tocando o fundo externo OU as cavidades abertas
    # (NUNCA remove contorno escuro lum <= 0.14 nem pixels coloridos de pele/roupa!)
    fringe_removed = 0
    for _ in range(2):
        adj_bg = np.zeros((h, w), dtype=bool)
        adj_bg[1:, :] |= bg_mask[:-1, :]
        adj_bg[:-1, :] |= bg_mask[1:, :]
        adj_bg[:, 1:] |= bg_mask[:, :-1]
        adj_bg[:, :-1] |= bg_mask[:, 1:]
        fringe = (
            adj_bg
            & (~bg_mask)
            & (dist_bg <= int(fringe_delta_rgb))
            & (chroma <= int(max_cavity_chroma + 10))
            & (lum_full > 0.14)
        )
        cnt = int(np.sum(fringe))
        if cnt == 0:
            break
        bg_mask |= fringe
        fringe_removed += cnt

    out = np.zeros((h, w, 4), dtype=np.uint8)
    fg = ~bg_mask
    out[fg, :3] = rgb[fg]
    out[fg, 3] = 255

    report = {
        "bg_median_rgb": [int(bg_med[0]), int(bg_med[1]), int(bg_med[2])],
        "cavities_removed_count": len(removed_cavities),
        "cavities_removed": removed_cavities,
        "internal_preserved_count": len(preserved_internal),
        "fringe_pixels_removed": fringe_removed,
    }
    return out, report


def downsample_medoid_grid(
    rgba_hi: np.ndarray,
    *,
    target_size: int = 128,
    ground_y: int = 126,
    target_standing_height: int = 118,
    scale_override: float | None = None,
    is_portrait: bool = False,
) -> tuple[np.ndarray, float]:
    """Converte sprite de alta resolução (ex.: 512/1024) para grade 1:1 nativa via medoide OKLab por célula.

    Retorna `(rgba_out, used_scale)` onde `used_scale` (`hi_px_per_lo_px`) pode ser reaproveitado nas demais vistas/poses
    para travar uma única densidade de pixel (zero mixels entre poses!).
    """
    alpha_hi = rgba_hi[..., 3] >= 128
    if not np.any(alpha_hi):
        return np.zeros((target_size, target_size, 4), dtype=np.uint8), 1.0

    ys, xs = np.where(alpha_hi)
    x0, y0, x1, y1 = int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1
    crop = rgba_hi[y0:y1, x0:x1]
    ch, cw = crop.shape[:2]

    max_w = target_size - 4  # margem segura >= 2px para contorno externo 1px
    max_h = (ground_y - 2) if not is_portrait else (target_size - 4)

    if scale_override is not None and scale_override > 0:
        scale = float(scale_override)
        # Se a largura/altura com escala compartilhada exceder o canvas (ex.: Defeat muito largo), ajusta o mínimo necessário
        out_w = max(1, int(round(cw / scale)))
        out_h = max(1, int(round(ch / scale)))
        if out_w > max_w:
            scale = cw / float(max_w)
            out_w = max_w
            out_h = max(1, int(round(ch / scale)))
        if out_h > max_h:
            scale = ch / float(max_h)
            out_h = max_h
            out_w = max(1, int(round(cw / scale)))
    else:
        if is_portrait:
            target_span = target_size - 6
            scale = max(cw, ch) / float(target_span)
        else:
            scale = ch / float(min(target_standing_height, max_h))
            if (cw / scale) > max_w:
                scale = cw / float(max_w)
        out_w = max(1, min(max_w, int(round(cw / scale))))
        out_h = max(1, min(max_h, int(round(ch / scale))))

    # Downsample medoide por célula (escolhe a cor real existente na célula mais próxima da mediana OKLab -> zero blur!)
    small = np.zeros((out_h, out_w, 4), dtype=np.uint8)
    y_edges = np.linspace(0, ch, out_h + 1)
    x_edges = np.linspace(0, cw, out_w + 1)

    for dy in range(out_h):
        sy0 = int(np.floor(y_edges[dy]))
        sy1 = max(sy0 + 1, int(np.ceil(y_edges[dy + 1])))
        sy1 = min(ch, sy1)
        for dx in range(out_w):
            sx0 = int(np.floor(x_edges[dx]))
            sx1 = max(sx0 + 1, int(np.ceil(x_edges[dx + 1])))
            sx1 = min(cw, sx1)
            block = crop[sy0:sy1, sx0:sx1]
            b_alpha = block[..., 3] >= 128
            cov = float(np.mean(b_alpha))
            if cov < 0.45:
                continue
            pix = block[b_alpha, :3]
            if len(pix) == 1:
                small[dy, dx, :3] = pix[0]
            else:
                # Medoide em RGB/OKLab (rápido e 100% livre de cores inventadas por interpolação!)
                med = np.median(pix.astype(np.float32), axis=0)
                d2 = np.sum((pix.astype(np.float32) - med[None, :]) ** 2, axis=1)
                small[dy, dx, :3] = pix[int(np.argmin(d2))]
            small[dy, dx, 3] = 255

    # Posiciona no canvas alvo com groundY cravado (deixando 1px abaixo para o contorno externo alcançar ground_y!)
    canvas = np.zeros((target_size, target_size, 4), dtype=np.uint8)
    paste_x = (target_size - out_w) // 2
    if is_portrait:
        paste_y = max(2, target_size - out_h - 2)
    else:
        paste_y = max(2, (ground_y - 1) - out_h + 1)
    paste_y = min(target_size - out_h - 1, max(1, paste_y))
    canvas[paste_y : paste_y + out_h, paste_x : paste_x + out_w] = small
    return canvas, scale


def _apply_palette_and_outline(
    rgba: np.ndarray,
    shared_palette: np.ndarray,
    *,
    outline_hex: str = "#0C0F12",
    ground_y: int = 126,
    is_portrait: bool = False,
) -> np.ndarray:
    """Trava paleta OKLab compartilhada, fecha contorno externo 1px `#0C0F12`, binariza alfa e crava groundY."""
    h, w = rgba.shape[:2]
    out = rgba.copy()
    ink = np.asarray(parse_hex_color(outline_hex), dtype=np.uint8)
    opaque = out[..., 3] >= 128
    if not np.any(opaque):
        return np.zeros((h, w, 4), dtype=np.uint8)

    # 1. Quantiza todos os pixels opacos para a paleta OKLab compartilhada
    pix = out[opaque, :3]
    pix_lab = srgb_to_oklab(pix)
    pal_lab = srgb_to_oklab(shared_palette)
    d2 = np.sum((pix_lab[:, None, :] - pal_lab[None, :, :]) ** 2, axis=-1)
    nearest = np.argmin(d2, axis=1)
    out[opaque, :3] = shared_palette[nearest]
    out[opaque, 3] = 255
    out[~opaque] = 0

    # 2. Fecha perímetro externo em tinta escura `#0C0F12` (se pixel de borda externa já é escuro <= 0.10, padroniza para ink;
    # caso contrário, desenha 1px externo em ink se houver folga no canvas, e fecha qualquer pixel claro tocando o alfa!)
    perim = outer_perimeter_mask(opaque)
    perim_lum = relative_luminance(out[perim, :3])
    # Se menos de 85% do perímetro já tiver contorno escuro embutido, dilata 1px externo em ink
    if len(perim_lum) > 0 and float(np.mean(perim_lum <= 0.12)) < 0.85:
        dil = opaque.copy()
        dil[1:, :] |= opaque[:-1, :]
        dil[:-1, :] |= opaque[1:, :]
        dil[:, 1:] |= opaque[:, :-1]
        dil[:, :-1] |= opaque[:, 1:]
        ring = dil & (~opaque)
        out[ring, :3] = ink
        out[ring, 3] = 255
        opaque = dil

    # Fecha 100% do perímetro externo em tinta escura (zero pixels claros/coloridos expostos ao alfa!)
    perim_final = outer_perimeter_mask(opaque)
    if np.any(perim_final):
        py, px = np.where(perim_final)
        plums = relative_luminance(out[py, px, :3])
        need_ink = plums > 0.10
        out[py[need_ink], px[need_ink], :3] = ink

    # 3. Crava groundY exato (ou margem inferior limpa em portrait) por translação inteira
    ys, _xs = np.where(out[..., 3] >= 128)
    target_gy = ground_y if not is_portrait else min(h - 2, ground_y)
    dy = int(target_gy - int(ys.max()))
    if dy < 0 and (int(ys.min()) + dy) < 1:
        dy = -(int(ys.min()) - 1)
    if dy != 0:
        shifted = np.zeros_like(out)
        if dy > 0:
            shifted[dy:, :] = out[: h - dy, :]
        else:
            s = -dy
            shifted[: h - s, :] = out[s:, :]
        out = shifted

    out[..., 3] = np.where(out[..., 3] >= 128, 255, 0).astype(np.uint8)
    out[out[..., 3] == 0, :3] = 0
    return out


def _measure_light_dx_norm(rgba: np.ndarray) -> tuple[float | None, float | None, float | None]:
    """Retorna `(light_dx_px, light_dy_px, light_dx_norm)` usando o mesmo critério de `audit_image`."""
    rep = audit_image(rgba)
    alpha = rgba[..., 3] >= 128
    if not np.any(alpha) or rep.light_offset_dx is None:
        return rep.light_offset_dx, rep.light_offset_dy, None
    _ys, xs = np.where(alpha)
    bw = max(1, int(xs.max() - xs.min() + 1))
    return rep.light_offset_dx, rep.light_offset_dy, float(rep.light_offset_dx) / float(bw)


def _force_relight_top_left_if_needed(
    rgba: np.ndarray,
    shared_palette: np.ndarray,
    *,
    outline_hex: str = "#0C0F12",
) -> np.ndarray:
    """Aplica `relight_flipped_top_left` e, se o centróide ainda ficar > 0, reforça 1 degrau nas rampas OKLab."""
    relit = relight_flipped_top_left(rgba, shared_palette, outline_hex=outline_hex)
    dx_after, _dy_after, dx_norm = _measure_light_dx_norm(relit)
    if dx_after is None or dx_after <= 0.0:
        return relit

    # Reforço suave: desloca +1 degrau de rampa na metade superior-esquerda e -1 degrau na metade inferior-direita
    # preservando 100% silhueta, contorno #0C0F12 e paleta compartilhada!
    from pixel_here.inference.turnaround import _build_oklab_color_ramps

    out = relit.copy()
    pal = np.asarray(shared_palette, dtype=np.uint8).reshape(-1, 3)
    pal_lab = srgb_to_oklab(pal)
    pal_L = pal_lab[:, 0]
    ramps = _build_oklab_color_ramps(pal, outline_l_max=0.19)
    alpha = out[..., 3] >= 128
    ys, xs = np.where(alpha)
    if len(xs) < 16:
        return out
    cx = float(np.mean(xs))
    cy = float(np.mean(ys))
    perim = outer_perimeter_mask(alpha)
    ink_rgb = parse_hex_color(outline_hex)

    pal_lookup = {(int(pal[i, 0]), int(pal[i, 1]), int(pal[i, 2])): i for i in range(len(pal))}
    color_to_ramp: dict[int, tuple[int, int]] = {}
    for r_id, ramp in enumerate(ramps):
        if len(ramp) >= 2:
            for pos, pidx in enumerate(ramp):
                color_to_ramp[pidx] = (r_id, pos)

    for py, px in zip(ys.tolist(), xs.tolist()):
        if perim[py, px]:
            continue
        rgb_t = (int(out[py, px, 0]), int(out[py, px, 1]), int(out[py, px, 2]))
        if rgb_t == ink_rgb:
            continue
        pidx = pal_lookup.get(rgb_t)
        if pidx is None or float(pal_L[pidx]) < 0.19 or pidx not in color_to_ramp:
            continue
        r_id, pos = color_to_ramp[pidx]
        ramp = ramps[r_id]
        if px < cx and py <= cy + 6 and pos < len(ramp) - 1:
            out[py, px, :3] = pal[ramp[pos + 1]]
        elif px > cx + 2 and pos > 0:
            out[py, px, :3] = pal[ramp[pos - 1]]
    return out


def audit_and_fix_mirror_cheat(
    sprites_by_view: dict[str, np.ndarray],
    shared_palette: np.ndarray,
    *,
    mirror_iou_threshold: float = 0.86,
    light_dx_threshold_norm: float = 0.015,
    auto_relight: bool = True,
    outline_hex: str = "#0C0F12",
) -> tuple[dict[str, np.ndarray], dict[str, Any]]:
    """Audita pares `(front_r, front_l)` e `(back_r, back_l)` contra trapaça de espelhamento e re-ilumina topo-esquerda."""
    out_sprites = {k: v.copy() for k, v in sprites_by_view.items()}
    report: dict[str, Any] = {"alerts": [], "pairs": {}}

    pairs = [
        ("front", "front_r", "front_l"),
        ("back", "back_r", "back_l"),
    ]
    for label, right_k, left_k in pairs:
        if right_k not in out_sprites or left_k not in out_sprites:
            continue
        img_r = out_sprites[right_k]
        img_l = out_sprites[left_k]
        mirror_stats = check_horizontal_mirror(img_r, img_l)
        dx_before, dy_before, dx_norm_before = _measure_light_dx_norm(img_l)
        dx_r, dy_r, _ = _measure_light_dx_norm(img_r)

        iou = float(mirror_stats.get("flipped_mask_iou", 0.0))
        mirror_by_iou = iou >= float(mirror_iou_threshold)
        mirror_by_light = dx_norm_before is not None and dx_norm_before > float(light_dx_threshold_norm)
        cheat_detected = bool(mirror_by_iou or mirror_by_light)
        _, _, dx_r_norm = _measure_light_dx_norm(img_r)
        right_light_inverted = dx_r_norm is not None and dx_r_norm > float(light_dx_threshold_norm)

        pair_info: dict[str, Any] = {
            "right_view": right_k,
            "left_view": left_k,
            "flipped_mask_iou": iou,
            "flipped_rgb_match": float(mirror_stats.get("flipped_rgb_match", 0.0)),
            "right_light_dx": dx_r,
            "right_light_dy": dy_r,
            "left_light_dx_before": dx_before,
            "left_light_dy_before": dy_before,
            "left_light_dx_norm_before": round(dx_norm_before, 4) if dx_norm_before is not None else None,
            "mirror_cheat_detected": cheat_detected,
            "relit_applied": False,
            "right_relit_applied": False,
        }

        if right_light_inverted and auto_relight:
            relit_r = _force_relight_top_left_if_needed(img_r, shared_palette, outline_hex=outline_hex)
            dx_r_after, dy_r_after, _ = _measure_light_dx_norm(relit_r)
            out_sprites[right_k] = relit_r
            pair_info["right_relit_applied"] = True
            pair_info["right_light_dx_after"] = dx_r_after
            pair_info["right_light_dy_after"] = dy_r_after

        if cheat_detected:
            report["alerts"].append(
                {
                    "code": "MIRROR_CHEAT_DETECTED",
                    "pair": label,
                    "view": left_k,
                    "flipped_mask_iou": iou,
                    "left_light_dx_before": dx_before,
                    "reason": (
                        f"{left_k} apresentou indício de espelhamento horizontal "
                        f"(IoU={iou:.3f}, light_dx={dx_before})"
                    ),
                }
            )
            if auto_relight:
                relit_l = _force_relight_top_left_if_needed(img_l, shared_palette, outline_hex=outline_hex)
                dx_after, dy_after, dx_norm_after = _measure_light_dx_norm(relit_l)
                out_sprites[left_k] = relit_l
                pair_info["relit_applied"] = True
                pair_info["left_light_dx_after"] = dx_after
                pair_info["left_light_dy_after"] = dy_after
                pair_info["left_light_dx_norm_after"] = round(dx_norm_after, 4) if dx_norm_after is not None else None

        report["pairs"][label] = pair_info

    return out_sprites, report


def _build_shared_palette(
    sprites_list: list[np.ndarray],
    *,
    max_colors: int = 34,
    outline_hex: str = "#0C0F12",
    reference_palette_path: Path | None = None,
) -> np.ndarray:
    """Extrai paleta OKLab única compartilhada entre todas as vistas/poses (com trava opcional em master-materials)."""
    opaque_chunks = [sp[sp[..., 3] >= 128, :3] for sp in sprites_list if np.any(sp[..., 3] >= 128)]
    if not opaque_chunks:
        return np.asarray([parse_hex_color(outline_hex)], dtype=np.uint8)

    all_rgb = np.concatenate(opaque_chunks, axis=0)
    # `extract_oklab_palette` recebe array RGBA (H, W, 4)
    all_rgba = np.concatenate(
        [all_rgb.reshape(-1, 1, 3), np.full((len(all_rgb), 1, 1), 255, dtype=np.uint8)],
        axis=-1,
    )
    # Reserva 1 slot para contorno canônico #0C0F12
    extracted = extract_oklab_palette(all_rgba, max_colors=max(4, int(max_colors) - 1))

    # Se referência master-materials.gpl/.png for informada, aproxima tons neutros muito próximos (dOKLab < 0.045)
    # mantendo intactas as rampas raciais (ex.: verde Orc)
    if reference_palette_path is not None and Path(reference_palette_path).is_file():
        ref_pal = load_palette(reference_palette_path)
        ref_lab = srgb_to_oklab(ref_pal)
        ext_lab = srgb_to_oklab(extracted)
        snapped = extracted.copy()
        for idx in range(len(extracted)):
            dists = np.linalg.norm(ref_lab - ext_lab[idx : idx + 1], axis=1)
            best_i = int(np.argmin(dists))
            if float(dists[best_i]) <= 0.045:
                snapped[idx] = ref_pal[best_i]
        extracted = np.unique(snapped, axis=0)

    ink = np.asarray([parse_hex_color(outline_hex)], dtype=np.uint8)
    combined = np.vstack([ink, extracted])
    # Deduplica mantendo #0C0F12 primeiro
    uniq_rows: list[tuple[int, int, int]] = []
    for row in combined:
        t = (int(row[0]), int(row[1]), int(row[2]))
        if t not in uniq_rows:
            uniq_rows.append(t)
    return np.asarray(uniq_rows[: max(4, int(max_colors))], dtype=np.uint8)


def _pack_sprites_aseprite(
    named_sprites: list[tuple[str, np.ndarray]],
    output_aseprite: Path,
    shared_palette: np.ndarray,
    *,
    width: int,
    height: int,
    ground_y: int,
) -> dict[str, Any]:
    status = check_aseprite()
    if not status.available:
        return {"packed": False, "reason": status.error or "Aseprite indisponível"}

    out_path = output_aseprite.resolve()
    out_path.parent.mkdir(parents=True, exist_ok=True)
    TMP_DIR.mkdir(parents=True, exist_ok=True)
    durs = [300] * len(named_sprites)

    with tempfile.TemporaryDirectory(dir=str(TMP_DIR), prefix="shield_ase_") as td:
        td_p = Path(td)
        gpl = save_gpl_palette(shared_palette, td_p / "shared.gpl", name="PixelHere Shield")
        frame_paths: list[str] = []
        tags: list[dict[str, Any]] = []
        for idx, (label, sp) in enumerate(named_sprites):
            fp = td_p / f"frame_{idx:02d}.png"
            Image.fromarray(sp, mode="RGBA").save(fp)
            frame_paths.append(str(fp))
            tags.append({"name": label, "from": idx + 1, "to": idx + 1, "direction": "forward"})

        pack_meta = pack_to_aseprite(
            out_path,
            layers=[{"name": "body", "frames": frame_paths}],
            durations_ms=durs,
            width=width,
            height=height,
            palette_gpl=gpl,
            tags=tags,
            pivot=(width // 2, ground_y),
        )

    hdr = inspect_aseprite_binary(out_path)
    return {
        "packed": True,
        "aseprite_path": str(out_path),
        "width": hdr.width,
        "height": hdr.height,
        "frames": hdr.frames,
        "durations_ms": hdr.durations_ms,
        "round_trip_ok": hdr.width == width and hdr.height == height and hdr.frames == len(named_sprites),
        "pack_meta": pack_meta,
    }


def masterize_external_art(
    input_path: str | Path,
    out_dir: str | Path,
    *,
    mode: str = "single",  # "single" | "grid2x2" | "portrait"
    name: str | None = None,
    cfg: MasterizeConfig | None = None,
    shared_palette: np.ndarray | None = None,
    scale_override: float | None = None,
) -> dict[str, Any]:
    """Masteriza 1 imagem externa (`1024x1024` individual, grade `2x2` ou portrait `96x96`) em sprite técnico + `.aseprite`."""
    mcfg = cfg or MasterizeConfig()
    src = Path(input_path).resolve()
    if not src.is_file():
        raise FileNotFoundError(f"Imagem externa não encontrada: {src}")

    dest = Path(out_dir).resolve()
    dest.mkdir(parents=True, exist_ok=True)
    asset_name = name or src.stem
    m = mode.strip().lower()
    if m not in {"single", "grid2x2", "portrait"}:
        raise ValueError(f"mode inválido: {mode!r}. Use 'single', 'grid2x2' ou 'portrait'.")

    is_portrait = m == "portrait"
    target_size = 96 if is_portrait and mcfg.target_size == 128 else mcfg.target_size
    ground_y = (target_size - 2) if is_portrait else mcfg.ground_y
    profile = load_profile(mcfg.profile_name)

    raw_arr = np.asarray(Image.open(src).convert("RGBA"))
    cavity_reports: dict[str, Any] = {}
    raw_sprites_128: dict[str, np.ndarray] = {}
    used_scale: float = float(scale_override) if scale_override else 0.0

    if m == "grid2x2":
        quads = slice_grid_2x2(raw_arr)
        q_order = [("front_r", "tl"), ("front_l", "tr"), ("back_r", "bl"), ("back_l", "br")]
        for view_name, qk in q_order:
            clean_hi, crep = remove_bg_with_cavities(
                quads[qk],
                delta_rgb=mcfg.bg_delta_rgb,
                fringe_delta_rgb=mcfg.fringe_delta_rgb,
                min_dark_border_frac=mcfg.min_dark_border_frac,
                max_cavity_std=mcfg.max_cavity_std,
                max_cavity_chroma=mcfg.max_cavity_chroma,
            )
            cavity_reports[view_name] = crep
            sp, sc = downsample_medoid_grid(
                clean_hi,
                target_size=target_size,
                ground_y=ground_y,
                target_standing_height=mcfg.target_standing_height,
                scale_override=used_scale if used_scale > 0 else None,
                is_portrait=False,
            )
            if used_scale <= 0:
                used_scale = sc
            raw_sprites_128[view_name] = sp
    else:
        clean_hi, crep = remove_bg_with_cavities(
            raw_arr,
            delta_rgb=mcfg.bg_delta_rgb,
            fringe_delta_rgb=mcfg.fringe_delta_rgb,
            min_dark_border_frac=mcfg.min_dark_border_frac,
            max_cavity_std=mcfg.max_cavity_std,
            max_cavity_chroma=mcfg.max_cavity_chroma,
        )
        cavity_reports[asset_name] = crep
        sp, sc = downsample_medoid_grid(
            clean_hi,
            target_size=target_size,
            ground_y=ground_y,
            target_standing_height=mcfg.target_standing_height,
            scale_override=scale_override,
            is_portrait=is_portrait,
        )
        used_scale = sc
        raw_sprites_128[asset_name] = sp

    pal = (
        shared_palette
        if shared_palette is not None
        else _build_shared_palette(
            list(raw_sprites_128.values()),
            max_colors=mcfg.max_colors,
            outline_hex=mcfg.outline_hex,
            reference_palette_path=mcfg.reference_palette_path,
        )
    )

    final_sprites: dict[str, np.ndarray] = {}
    for k, sp in raw_sprites_128.items():
        final_sprites[k] = _apply_palette_and_outline(
            sp,
            pal,
            outline_hex=mcfg.outline_hex,
            ground_y=ground_y,
            is_portrait=is_portrait,
        )

    mirror_report: dict[str, Any] = {"alerts": [], "pairs": {}}
    if m == "grid2x2":
        final_sprites, mirror_report = audit_and_fix_mirror_cheat(
            final_sprites,
            pal,
            mirror_iou_threshold=mcfg.mirror_iou_threshold,
            light_dx_threshold_norm=mcfg.light_dx_threshold_norm,
            auto_relight=mcfg.auto_relight_mirror,
            outline_hex=mcfg.outline_hex,
        )

    out_pngs: dict[str, str] = {}
    audits: dict[str, Any] = {}
    for k, sp in final_sprites.items():
        fname = f"{asset_name}_{k}.png" if m == "grid2x2" else f"{asset_name}.png"
        p_out = dest / fname
        Image.fromarray(sp, mode="RGBA").save(p_out)
        out_pngs[k] = str(p_out)
        rep = audit_image(sp, profile=profile)
        ys, xs = np.where(sp[..., 3] >= 128)
        audits[k] = {
            "status": rep.status,
            "width": rep.width,
            "height": rep.height,
            "bbox_w": int(xs.max() - xs.min() + 1) if len(xs) else 0,
            "bbox_h": int(ys.max() - ys.min() + 1) if len(ys) else 0,
            "ground_y": int(ys.max()) if len(ys) else -1,
            "unique_colors": rep.unique_colors,
            "partial_alpha": rep.partial_alpha_pixels,
            "bright_halo": rep.bright_halo_pixels,
            "mixel_score": rep.mixel_score,
            "outline_dark_coverage": rep.outline_dark_coverage,
            "light_dx": rep.light_offset_dx,
            "light_dy": rep.light_offset_dy,
        }

    ase_info: dict[str, Any] = {"packed": False}
    if mcfg.pack_aseprite:
        ase_info = _pack_sprites_aseprite(
            list(final_sprites.items()),
            dest / f"{asset_name}_shield.aseprite",
            pal,
            width=target_size,
            height=target_size,
            ground_y=ground_y,
        )

    gpl_path = save_gpl_palette(pal, dest / f"{asset_name}_palette.gpl", name=f"{asset_name} Shield")
    report = {
        "mode": m,
        "input_path": str(src),
        "out_dir": str(dest),
        "target_size": target_size,
        "used_scale": round(used_scale, 4),
        "shared_palette_colors": int(len(pal)),
        "palette_gpl": str(gpl_path),
        "outputs": out_pngs,
        "cavity_reports": cavity_reports,
        "mirror_audit": mirror_report,
        "audits": audits,
        "aseprite": ase_info,
    }
    (dest / f"{asset_name}_shield_report.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
    return report


def masterize_external_batch(
    *,
    grid_2x2_path: str | Path,
    out_dir: str | Path,
    name: str = "OrcBrawler",
    extra_poses: dict[str, str | Path] | None = None,
    portrait_path: str | Path | None = None,
    cfg: MasterizeConfig | None = None,
) -> dict[str, Any]:
    """Masteriza o conjunto completo do Gate Cirúrgico (grade 2x2 + poses extras + portrait) em paleta e escala únicas."""
    mcfg = cfg or MasterizeConfig()
    dest = Path(out_dir).resolve()
    dest.mkdir(parents=True, exist_ok=True)
    profile = load_profile(mcfg.profile_name)

    # 1. Processa grade 2x2 (deriva escala mestra de front_r!)
    grid_arr = np.asarray(Image.open(Path(grid_2x2_path).resolve()).convert("RGBA"))
    quads = slice_grid_2x2(grid_arr)
    q_order = [("idle_front_r", "tl"), ("idle_front_l", "tr"), ("idle_back_r", "bl"), ("idle_back_l", "br")]

    cavity_reports: dict[str, Any] = {}
    pre_quant_sprites: dict[str, np.ndarray] = {}
    master_scale: float | None = None

    for sid, qk in q_order:
        clean_hi, crep = remove_bg_with_cavities(
            quads[qk],
            delta_rgb=mcfg.bg_delta_rgb,
            fringe_delta_rgb=mcfg.fringe_delta_rgb,
            min_dark_border_frac=mcfg.min_dark_border_frac,
            max_cavity_std=mcfg.max_cavity_std,
            max_cavity_chroma=mcfg.max_cavity_chroma,
        )
        cavity_reports[sid] = crep
        sp, sc = downsample_medoid_grid(
            clean_hi,
            target_size=mcfg.target_size,
            ground_y=mcfg.ground_y,
            target_standing_height=mcfg.target_standing_height,
            scale_override=master_scale,
            is_portrait=False,
        )
        if master_scale is None:
            master_scale = sc
        pre_quant_sprites[sid] = sp

    # 2. Processa poses extras (ex.: attack_unarmed_front_r_02, defeat_front_r_04)
    # Nota: se a imagem extra for 1024x1024 (2x a célula 512x512 da grade 2x2), ajusta master_scale proporcionalmente!
    quad_h = grid_arr.shape[0] // 2
    for sid, p_raw in (extra_poses or {}).items():
        p = Path(p_raw).resolve()
        if not p.is_file():
            continue
        arr = np.asarray(Image.open(p).convert("RGBA"))
        clean_hi, crep = remove_bg_with_cavities(
            arr,
            delta_rgb=mcfg.bg_delta_rgb,
            fringe_delta_rgb=mcfg.fringe_delta_rgb,
            min_dark_border_frac=mcfg.min_dark_border_frac,
            max_cavity_std=mcfg.max_cavity_std,
            max_cavity_chroma=mcfg.max_cavity_chroma,
        )
        cavity_reports[sid] = crep
        # Para Defeat (deitado) usa escala proporcional ao canvas; para poses em pé (Attack) usa target_standing_height
        ys_c, xs_c = np.where(clean_hi[..., 3] >= 128)
        is_prone = len(xs_c) > 0 and (int(xs_c.max() - xs_c.min() + 1) > int(ys_c.max() - ys_c.min() + 1) * 1.35)
        if is_prone:
            # Escala proporcional à largura máxima 121px preservando altura natural ~41-46px!
            prone_scale = max(1.0, (int(xs_c.max() - xs_c.min() + 1)) / 120.0)
            sp, _ = downsample_medoid_grid(
                clean_hi,
                target_size=mcfg.target_size,
                ground_y=mcfg.ground_y,
                scale_override=prone_scale,
                is_portrait=False,
            )
        else:
            sp, _ = downsample_medoid_grid(
                clean_hi,
                target_size=mcfg.target_size,
                ground_y=mcfg.ground_y,
                target_standing_height=mcfg.target_standing_height,
                scale_override=None,
                is_portrait=False,
            )
        pre_quant_sprites[sid] = sp

    # 3. Extrai paleta OKLab única compartilhada entre TODAS as vistas e ações!
    shared_palette = _build_shared_palette(
        list(pre_quant_sprites.values()),
        max_colors=mcfg.max_colors,
        outline_hex=mcfg.outline_hex,
        reference_palette_path=mcfg.reference_palette_path,
    )

    final_sprites: dict[str, np.ndarray] = {}
    for sid, sp in pre_quant_sprites.items():
        final_sprites[sid] = _apply_palette_and_outline(
            sp,
            shared_palette,
            outline_hex=mcfg.outline_hex,
            ground_y=mcfg.ground_y,
            is_portrait=False,
        )

    # 4. Audita e re-ilumina espelhamento nas 4 vistas Idle!
    views_subset = {
        "front_r": final_sprites["idle_front_r"],
        "front_l": final_sprites["idle_front_l"],
        "back_r": final_sprites["idle_back_r"],
        "back_l": final_sprites["idle_back_l"],
    }
    fixed_views, mirror_report = audit_and_fix_mirror_cheat(
        views_subset,
        shared_palette,
        mirror_iou_threshold=mcfg.mirror_iou_threshold,
        light_dx_threshold_norm=mcfg.light_dx_threshold_norm,
        auto_relight=mcfg.auto_relight_mirror,
        outline_hex=mcfg.outline_hex,
    )
    final_sprites["idle_front_r"] = fixed_views["front_r"]
    final_sprites["idle_front_l"] = fixed_views["front_l"]
    final_sprites["idle_back_r"] = fixed_views["back_r"]
    final_sprites["idle_back_l"] = fixed_views["back_l"]

    # 5. Portrait opcional (96x96 usando a mesma paleta compartilhada!)
    portrait_info: dict[str, Any] | None = None
    if portrait_path is not None and Path(portrait_path).is_file():
        p_arr = np.asarray(Image.open(Path(portrait_path).resolve()).convert("RGBA"))
        clean_p, crep_p = remove_bg_with_cavities(
            p_arr,
            delta_rgb=mcfg.bg_delta_rgb,
            fringe_delta_rgb=mcfg.fringe_delta_rgb,
            min_dark_border_frac=mcfg.min_dark_border_frac,
            max_cavity_std=mcfg.max_cavity_std,
            max_cavity_chroma=mcfg.max_cavity_chroma,
        )
        cavity_reports["portrait_96"] = crep_p
        p_small, _ = downsample_medoid_grid(clean_p, target_size=96, ground_y=94, is_portrait=True)
        p_final = _apply_palette_and_outline(p_small, shared_palette, outline_hex=mcfg.outline_hex, ground_y=94, is_portrait=True)
        p_out = dest / f"{name}_portrait_96.png"
        Image.fromarray(p_final, mode="RGBA").save(p_out)
        rep_p = audit_image(p_final, profile=profile)
        portrait_info = {
            "png_path": str(p_out),
            "status": rep_p.status,
            "unique_colors": rep_p.unique_colors,
            "partial_alpha": rep_p.partial_alpha_pixels,
            "mixel_score": rep_p.mixel_score,
            "outline_dark_coverage": rep_p.outline_dark_coverage,
            "light_dx": rep_p.light_offset_dx,
            "light_dy": rep_p.light_offset_dy,
        }

    # 6. Salva PNGs 128x128, audita cada um e empacota .aseprite mestre!
    out_pngs: dict[str, str] = {}
    audits: dict[str, Any] = {}
    for sid, sp in final_sprites.items():
        p_out = dest / f"{sid}.png"
        Image.fromarray(sp, mode="RGBA").save(p_out)
        out_pngs[sid] = str(p_out)
        rep = audit_image(sp, profile=profile)
        ys, xs = np.where(sp[..., 3] >= 128)
        audits[sid] = {
            "status": rep.status,
            "width": rep.width,
            "height": rep.height,
            "bbox_w": int(xs.max() - xs.min() + 1) if len(xs) else 0,
            "bbox_h": int(ys.max() - ys.min() + 1) if len(ys) else 0,
            "ground_y": int(ys.max()) if len(ys) else -1,
            "unique_colors": rep.unique_colors,
            "partial_alpha": rep.partial_alpha_pixels,
            "bright_halo": rep.bright_halo_pixels,
            "mixel_score": rep.mixel_score,
            "outline_dark_coverage": rep.outline_dark_coverage,
            "light_dx": rep.light_offset_dx,
            "light_dy": rep.light_offset_dy,
        }

    ase_info: dict[str, Any] = {"packed": False}
    if mcfg.pack_aseprite:
        ase_info = _pack_sprites_aseprite(
            list(final_sprites.items()),
            dest / f"{name}_shield_master.aseprite",
            shared_palette,
            width=mcfg.target_size,
            height=mcfg.target_size,
            ground_y=mcfg.ground_y,
        )

    gpl_path = save_gpl_palette(shared_palette, dest / f"{name}_shared_palette.gpl", name=f"{name} Shield")
    report = {
        "mode": "external_shield_batch",
        "name": name,
        "out_dir": str(dest),
        "master_scale_from_front_r": round(float(master_scale or 1.0), 4),
        "shared_palette_colors": int(len(shared_palette)),
        "palette_gpl": str(gpl_path),
        "outputs": out_pngs,
        "portrait": portrait_info,
        "cavity_reports": cavity_reports,
        "mirror_audit": mirror_report,
        "audits": audits,
        "aseprite": ase_info,
    }
    (dest / "shield_batch_report.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
    return report


def _best_dx_by_lower_body_iou(
    ref_rgba: np.ndarray,
    cur_rgba: np.ndarray,
    *,
    ground_y: int = 126,
    band_h: int = 36,
    max_shift: int = 24,
) -> int:
    """Encontra o deslocamento inteiro `dx` que maximiza o IoU da base/pernas (`ground_y - band_h .. ground_y`) contra `ref_rgba`."""
    y0 = max(0, int(ground_y) - int(band_h))
    y1 = min(ref_rgba.shape[0], int(ground_y) + 1)
    ref_m = ref_rgba[y0:y1, :, 3] >= 128
    cur_m = cur_rgba[y0:y1, :, 3] >= 128
    if not np.any(ref_m) or not np.any(cur_m):
        return 0

    w = ref_rgba.shape[1]
    best_dx = 0
    best_iou = -1.0
    for dx in range(-max_shift, max_shift + 1):
        shifted = np.zeros_like(cur_m)
        if dx == 0:
            shifted = cur_m
        elif dx > 0:
            shifted[:, dx:] = cur_m[:, : w - dx]
        else:
            s = -dx
            shifted[:, : w - s] = cur_m[:, s:]
        inter = int(np.sum(ref_m & shifted))
        union = int(np.sum(ref_m | shifted))
        iou = inter / float(union) if union > 0 else 0.0
        if iou > best_iou + 1e-6 or (abs(iou - best_iou) <= 1e-6 and abs(dx) < abs(best_dx)):
            best_iou = iou
            best_dx = dx
    return best_dx


def _shift_sprite_x(rgba: np.ndarray, dx: int) -> np.ndarray:
    """Desloca o sprite horizontalmente por inteiro `dx` garantindo que nenhum pixel opaco seja cortado nas bordas."""
    if dx == 0:
        return rgba
    h, w = rgba.shape[:2]
    alpha = rgba[..., 3] >= 128
    if not np.any(alpha):
        return rgba
    _ys, xs = np.where(alpha)
    min_x, max_x = int(xs.min()), int(xs.max())
    # Clampa dx para manter margem mínima de 1px na borda
    if min_x + dx < 1:
        dx = 1 - min_x
    if max_x + dx > w - 2:
        dx = (w - 2) - max_x
    if dx == 0:
        return rgba
    out = np.zeros_like(rgba)
    if dx > 0:
        out[:, dx:] = rgba[:, : w - dx]
    else:
        s = -dx
        out[:, : w - s] = rgba[:, s:]
    return out


def slice_grid_rc(img_arr: np.ndarray, cols: int, rows: int) -> list[np.ndarray]:
    """Fatia uma spritesheet em grade uniforme `cols x rows` (ordem row-major)."""
    h, w = img_arr.shape[:2]
    cells: list[np.ndarray] = []
    for r in range(rows):
        y0 = int(round(r * h / rows))
        y1 = int(round((r + 1) * h / rows))
        for c in range(cols):
            x0 = int(round(c * w / cols))
            x1 = int(round((c + 1) * w / cols))
            cells.append(img_arr[y0:y1, x0:x1].copy())
    return cells


def save_animated_gif(
    frames_rgba: list[np.ndarray],
    output_gif: str | Path,
    *,
    durations_ms: list[int] | int = 120,
    scale: int = 1,
    bg_rgb: tuple[int, int, int] = (58, 61, 66),
) -> Path:
    """Salva GIF animado pixel-perfect (`NEAREST`, zero blur) sobre fundo sólido limpo para inspeção de movimento."""
    out = Path(output_gif).resolve()
    out.parent.mkdir(parents=True, exist_ok=True)
    durs = [int(durations_ms)] * len(frames_rgba) if isinstance(durations_ms, int) else [int(d) for d in durations_ms]
    pil_frames: list[Image.Image] = []
    for arr in frames_rgba:
        im = Image.fromarray(arr, mode="RGBA")
        if scale > 1:
            im = im.resize((im.width * scale, im.height * scale), Image.Resampling.NEAREST)
        bg = Image.new("RGBA", im.size, (*bg_rgb, 255))
        bg.alpha_composite(im)
        pil_frames.append(bg.convert("RGB").quantize(colors=64, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE))
    pil_frames[0].save(
        out,
        save_all=True,
        append_images=pil_frames[1:],
        duration=durs,
        loop=0,
        disposal=2,
        optimize=False,
    )
    return out


def masterize_animation_sheet(
    input_path: str | Path,
    out_dir: str | Path,
    *,
    cols: int = 3,
    rows: int = 2,
    frame_count: int = 5,
    clip_name: str = "AttackUnarmed",
    name: str = "OrcBrawler",
    durations_ms: list[int] | None = None,
    lock_palette_path: str | Path | None = None,
    anchor_foot_x: float | None = None,
    static_base_y: int | None = None,
    cfg: MasterizeConfig | None = None,
) -> dict[str, Any]:
    """Masteriza uma grade animada. Em poses plantadas, static_base_y reaproveita
    as linhas de F00 abaixo do movimento, inclusive a linha indicada (base zero).
    """
    mcfg = cfg or MasterizeConfig()
    if static_base_y is not None and not 0 < static_base_y <= mcfg.ground_y < mcfg.target_size:
        raise ValueError("static_base_y deve ficar entre 1 e ground_y dentro do canvas.")
    src = Path(input_path).resolve()
    if not src.is_file():
        raise FileNotFoundError(f"Spritesheet animada não encontrada: {src}")

    dest = Path(out_dir).resolve()
    dest.mkdir(parents=True, exist_ok=True)
    profile = load_profile(mcfg.profile_name)

    raw_arr = np.asarray(Image.open(src).convert("RGBA"))
    cells = slice_grid_rc(raw_arr, cols=cols, rows=rows)[: int(frame_count)]
    if not cells:
        raise ValueError("Nenhuma célula válida extraída da spritesheet.")

    cavity_reports: dict[str, Any] = {}
    pre_quant: list[np.ndarray] = []
    master_scale: float | None = None

    for idx, cell in enumerate(cells):
        fid = f"{name}_{clip_name}_{idx:02d}"
        clean_hi, crep = remove_bg_with_cavities(
            cell,
            delta_rgb=mcfg.bg_delta_rgb,
            fringe_delta_rgb=mcfg.fringe_delta_rgb,
            min_dark_border_frac=mcfg.min_dark_border_frac,
            max_cavity_std=mcfg.max_cavity_std,
            max_cavity_chroma=mcfg.max_cavity_chroma,
        )
        cavity_reports[fid] = crep
        sp, sc = downsample_medoid_grid(
            clean_hi,
            target_size=mcfg.target_size,
            ground_y=mcfg.ground_y,
            target_standing_height=mcfg.target_standing_height,
            scale_override=master_scale,
            is_portrait=False,
        )
        if master_scale is None:
            master_scale = sc
        pre_quant.append(sp)

    # Trava paleta compartilhada (se lock_palette_path for fornecido, trava 100% nos tons do personagem aprovado!)
    if lock_palette_path is not None and Path(lock_palette_path).is_file():
        loaded_pal = load_palette(lock_palette_path)
        ink = np.asarray([parse_hex_color(mcfg.outline_hex)], dtype=np.uint8)
        rows_u: list[tuple[int, int, int]] = [(int(ink[0, 0]), int(ink[0, 1]), int(ink[0, 2]))]
        for row in loaded_pal:
            t = (int(row[0]), int(row[1]), int(row[2]))
            if t not in rows_u:
                rows_u.append(t)
        shared_palette = np.asarray(rows_u, dtype=np.uint8)
    else:
        shared_palette = _build_shared_palette(
            pre_quant,
            max_colors=mcfg.max_colors,
            outline_hex=mcfg.outline_hex,
            reference_palette_path=mcfg.reference_palette_path,
        )

    final_frames: list[np.ndarray] = []
    for sp in pre_quant:
        final_frames.append(
            _apply_palette_and_outline(
                sp,
                shared_palette,
                outline_hex=mcfg.outline_hex,
                ground_y=mcfg.ground_y,
                is_portrait=False,
            )
        )

    # Alinha horizontalmente todos os frames pelo encaixe máximo da base/pernas contra F00,
    # e aplica um único deslocamento global se necessário para garantir folga [1, target_size - 2] em 100% dos frames!
    rel_dxs = [0] + [
        _best_dx_by_lower_body_iou(final_frames[0], sp, ground_y=mcfg.ground_y, band_h=36, max_shift=24)
        for sp in final_frames[1:]
    ]
    # Calcula deslocamento global ótimo `global_dx` para centralizar o clipe inteiro sem nenhum frame tocar na borda
    min_req_dx = -10**6
    max_req_dx = 10**6
    for sp, rdx in zip(final_frames, rel_dxs):
        _ys, xs = np.where(sp[..., 3] >= 128)
        if len(xs) == 0:
            continue
        cur_min = int(xs.min()) + rdx
        cur_max = int(xs.max()) + rdx
        min_req_dx = max(min_req_dx, 1 - cur_min)
        max_req_dx = min(max_req_dx, (mcfg.target_size - 2) - cur_max)

    if anchor_foot_x is not None:
        _ys0, xs0 = np.where(final_frames[0][max(0, mcfg.ground_y - 36) : mcfg.ground_y + 1, :, 3] >= 128)
        cur_c0 = float(np.mean(xs0)) if len(xs0) else mcfg.target_size * 0.5
        desired_g = int(round(float(anchor_foot_x) - cur_c0))
    else:
        desired_g = 0
    if min_req_dx <= max_req_dx:
        global_dx = max(min_req_dx, min(max_req_dx, desired_g))
    else:
        global_dx = int(round(0.5 * (min_req_dx + max_req_dx)))

    aligned_frames: list[np.ndarray] = []
    foot_xs: list[float] = []
    for sp, rdx in zip(final_frames, rel_dxs):
        sp_al = _shift_sprite_x(sp, rdx + global_dx)
        if static_base_y is not None and aligned_frames:
            y = static_base_y
            sp_al[y:] = aligned_frames[0][y:]
            # Fecha apenas a borda recém-exposta no lado móvel da junção.
            exposed = (sp_al[y - 1, :, 3] == 255) & (sp_al[y, :, 3] == 0)
            sp_al[y - 1, exposed, :3] = parse_hex_color(mcfg.outline_hex)
        aligned_frames.append(sp_al)
        _ys_f, xs_f = np.where(sp_al[max(0, mcfg.ground_y - 36) : mcfg.ground_y + 1, :, 3] >= 128)
        foot_xs.append(round(float(np.mean(xs_f)) if len(xs_f) else mcfg.target_size * 0.5, 2))

    # Salva PNGs + calcula auditoria por quadro + métricas temporais anti-flicker
    durs = list(durations_ms) if durations_ms and len(durations_ms) == len(aligned_frames) else [110] * len(aligned_frames)
    out_pngs: list[str] = []
    audits: dict[str, Any] = {}
    f0_legs = (aligned_frames[0][max(0, mcfg.ground_y - 36) : mcfg.ground_y + 1, :, 3] >= 128)
    lower_body_ious: list[float] = []
    bbox_heights: list[int] = []
    ground_ys: list[int] = []

    for idx, sp in enumerate(aligned_frames):
        fid = f"{name}_{clip_name}_{idx:02d}"
        p_out = dest / f"{fid}.png"
        Image.fromarray(sp, mode="RGBA").save(p_out)
        out_pngs.append(str(p_out))
        rep = audit_image(sp, profile=profile)
        ys, xs = np.where(sp[..., 3] >= 128)
        bh = int(ys.max() - ys.min() + 1) if len(ys) else 0
        gy = int(ys.max()) if len(ys) else -1
        bbox_heights.append(bh)
        ground_ys.append(gy)
        legs_cur = (sp[max(0, mcfg.ground_y - 36) : mcfg.ground_y + 1, :, 3] >= 128)
        inter = int(np.sum(f0_legs & legs_cur))
        union = int(np.sum(f0_legs | legs_cur))
        legs_iou = round(inter / float(union), 4) if union > 0 else 1.0
        lower_body_ious.append(legs_iou)
        audits[fid] = {
            "status": rep.status,
            "bbox_w": int(xs.max() - xs.min() + 1) if len(xs) else 0,
            "bbox_h": bh,
            "ground_y": gy,
            "foot_centroid_x": foot_xs[idx],
            "lower_body_iou_vs_f00": legs_iou,
            "unique_colors": rep.unique_colors,
            "partial_alpha": rep.partial_alpha_pixels,
            "bright_halo": rep.bright_halo_pixels,
            "mixel_score": rep.mixel_score,
            "outline_dark_coverage": rep.outline_dark_coverage,
            "light_dx": rep.light_offset_dx,
            "light_dy": rep.light_offset_dy,
        }

    # Empacota .aseprite animado com tag real do clipe + durações reais
    ase_info: dict[str, Any] = {"packed": False}
    if mcfg.pack_aseprite and check_aseprite().available:
        ase_path = dest / f"{name}_{clip_name}_shield.aseprite"
        TMP_DIR.mkdir(parents=True, exist_ok=True)
        with tempfile.TemporaryDirectory(dir=str(TMP_DIR), prefix="shield_anim_ase_") as td:
            td_p = Path(td)
            gpl_tmp = save_gpl_palette(shared_palette, td_p / "shared.gpl", name=f"{name} {clip_name}")
            pack_meta = pack_to_aseprite(
                ase_path,
                layers=[{"name": "body", "frames": out_pngs}],
                durations_ms=durs,
                width=mcfg.target_size,
                height=mcfg.target_size,
                palette_gpl=gpl_tmp,
                tags=[{"name": clip_name, "from": 1, "to": len(out_pngs), "direction": "forward"}],
                pivot=(mcfg.target_size // 2, mcfg.ground_y),
            )
        hdr = inspect_aseprite_binary(ase_path)
        ase_info = {
            "packed": True,
            "aseprite_path": str(ase_path),
            "width": hdr.width,
            "height": hdr.height,
            "frames": hdr.frames,
            "durations_ms": hdr.durations_ms,
            "round_trip_ok": hdr.width == mcfg.target_size and hdr.height == mcfg.target_size and hdr.frames == len(out_pngs),
            "pack_meta": pack_meta,
        }

    gif_1x = save_animated_gif(aligned_frames, dest / f"{name}_{clip_name}_1x.gif", durations_ms=durs, scale=1)
    gif_3x = save_animated_gif(aligned_frames, dest / f"{name}_{clip_name}_3x.gif", durations_ms=durs, scale=3)
    gpl_path = save_gpl_palette(shared_palette, dest / f"{name}_{clip_name}_palette.gpl", name=f"{name} {clip_name}")

    temporal_metrics = {
        "frame_count": len(aligned_frames),
        "foot_centroid_x_per_frame": foot_xs,
        "foot_x_drift_px": round(max(foot_xs) - min(foot_xs), 2) if foot_xs else 0.0,
        "ground_y_drift_px": int(max(ground_ys) - min(ground_ys)) if ground_ys else 0,
        "height_range_px": [int(min(bbox_heights)), int(max(bbox_heights))] if bbox_heights else [0, 0],
        "height_drift_px": int(max(bbox_heights) - min(bbox_heights)) if bbox_heights else 0,
        "min_lower_body_iou_vs_f00": round(min(lower_body_ious), 4) if lower_body_ious else 1.0,
        "cavities_removed_total": int(sum(int(c.get("cavities_removed_count", 0)) for c in cavity_reports.values())),
        "fringe_pixels_removed_total": int(sum(int(c.get("fringe_pixels_removed", 0)) for c in cavity_reports.values())),
        "max_mixel_score": round(max(float(a["mixel_score"]) for a in audits.values()), 4),
        "min_outline_dark_coverage": round(min(float(a["outline_dark_coverage"]) for a in audits.values()), 4),
        "all_frames_binary_alpha": all(int(a["partial_alpha"]) == 0 for a in audits.values()),
        "all_frames_top_left_light": all(
            (a["light_dx"] is not None and float(a["light_dx"]) < 0 and a["light_dy"] is not None and float(a["light_dy"]) < 0)
            for a in audits.values()
        ),
    }

    report = {
        "mode": "external_shield_animation_sheet",
        "name": name,
        "clip_name": clip_name,
        "input_path": str(src),
        "out_dir": str(dest),
        "grid": {"cols": cols, "rows": rows, "frame_count": len(aligned_frames)},
        "master_scale_from_f00": round(float(master_scale or 1.0), 4),
        "static_base_y": static_base_y,
        "shared_palette_colors": int(len(shared_palette)),
        "palette_gpl": str(gpl_path),
        "durations_ms": durs,
        "frames_png": out_pngs,
        "gif_1x": str(gif_1x),
        "gif_3x": str(gif_3x),
        "aseprite": ase_info,
        "temporal_metrics": temporal_metrics,
        "cavity_reports": cavity_reports,
        "audits": audits,
    }
    (dest / f"{name}_{clip_name}_shield_report.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
    return report
