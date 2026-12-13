"""Motor de Verniz Pixel Art 128x128 (Caminho B1 CPU + Caminho B2 Híbrido Cel + img2img v10)."""

from __future__ import annotations

import gc
import tempfile
from dataclasses import dataclass
from pathlib import Path
from typing import Any

import numpy as np
from PIL import Image

from pixel_here.aseprite.bridge import check_aseprite, inspect_aseprite_binary, pack_to_aseprite
from pixel_here.chassis3d.materials import (
    CANONICAL_OUTLINE_RGB,
    HAND_FRONT_MAT_IDS,
    MATERIAL_SPECS,
    MaterialSpec,
    decode_mat_id_image,
    get_character_palette_rgb,
)
from pixel_here.hardware import gentle_gpu_cooldown, load_hardware_config, wait_for_safe_gpu_state
from pixel_here.palettes import relative_luminance, save_gpl_palette, srgb_to_oklab
from pixel_here.paths import MODELS_DIR, TMP_DIR
from pixel_here.postproc.cleanup import outer_perimeter_mask
from pixel_here.training.local_sd15 import DEFAULT_SD15_MODEL_ID


@dataclass(frozen=True)
class VernizConfig:
    target_size: int = 128
    ground_y: int = 126
    outline_rgb: tuple[int, int, int] = CANONICAL_OUTLINE_RGB
    depth_line_threshold: float = 0.028
    normal_crease_threshold: float = 0.42
    internal_line_enabled: bool = True
    clean_orphan_1px: bool = True
    # Parâmetros exclusivos da Variante B2 (Híbrido Cel + img2img leve)
    b2_strength: float = 0.28
    b2_steps: int = 32
    b2_guidance_scale: float = 7.5
    b2_seed: int = 1337
    b2_lora_scale: float = 0.90


@dataclass
class VernizResult:
    composite_rgba: np.ndarray
    body_rgba: np.ndarray
    hand_front_rgba: np.ndarray
    mat_id_128: np.ndarray
    shift_dy: int
    variant: str
    raw_b2_512: np.ndarray | None = None


def load_depth_normal_pass(path: str | Path) -> tuple[np.ndarray, np.ndarray]:
    """Lê `depth_normal.png` (8-bit ou 16-bit RGBA) retornando `(normal_xy [H,W,2] in [-1,1], depth [H,W] in [0,1])`."""
    img = Image.open(path)
    arr = np.asarray(img)
    if arr.dtype == np.uint16:
        norm = arr.astype(np.float32) / 65535.0
    else:
        norm = arr.astype(np.float32) / 255.0

    if norm.ndim == 2:
        norm = np.stack([norm, norm, norm], axis=-1)
    nx = norm[..., 0] * 2.0 - 1.0
    ny = norm[..., 1] * 2.0 - 1.0
    depth = norm[..., 2]
    return np.stack([nx, ny], axis=-1), depth


def _snap_rgb_to_palette_oklab(
    rgb: np.ndarray,
    palette_rgb: np.ndarray,
) -> np.ndarray:
    """Mapeia array `(N, 3)` uint8 para a cor mais próxima em `palette_rgb` `(K, 3)` via distância OKLab."""
    if len(rgb) == 0:
        return rgb.copy()
    pix_lab = srgb_to_oklab(rgb)
    pal_lab = srgb_to_oklab(palette_rgb)
    diff = pix_lab[:, None, :] - pal_lab[None, :, :]
    dist2 = np.sum(diff * diff, axis=-1)
    idx = np.argmin(dist2, axis=1)
    return palette_rgb[idx]


def _downsample_guided_block(
    cel_rgba: np.ndarray,
    mat_ids_hi: np.ndarray,
    normal_hi: np.ndarray,
    depth_hi: np.ndarray,
    *,
    target_size: int,
    material_specs: dict[int, MaterialSpec],
) -> tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    """Redução `512->128` guiada por Material-ID dominante (zero blur, zero sangramento entre materiais)."""
    h_hi, w_hi = mat_ids_hi.shape
    scale_y = h_hi // target_size
    scale_x = w_hi // target_size
    if scale_y < 1 or scale_x < 1 or h_hi % target_size != 0 or w_hi % target_size != 0:
        raise ValueError(
            f"Resolução de entrada ({w_hi}x{h_hi}) deve ser múltiplo inteiro de target_size={target_size}."
        )

    out_rgba = np.zeros((target_size, target_size, 4), dtype=np.uint8)
    out_mat = np.zeros((target_size, target_size), dtype=np.int32)
    out_norm = np.zeros((target_size, target_size, 2), dtype=np.float32)
    out_depth = np.ones((target_size, target_size), dtype=np.float32)

    preserve_ids = {mid for mid, spec in material_specs.items() if spec.detail_preserve}
    ramp_arrays = {mid: np.asarray(spec.ramp_rgb, dtype=np.uint8) for mid, spec in material_specs.items()}
    ramp_labs = {mid: srgb_to_oklab(arr) for mid, arr in ramp_arrays.items()}

    block_area = scale_y * scale_x
    min_opaque = max(1, int(round(block_area * 0.44)))
    min_preserve = max(1, int(round(block_area * 0.22)))

    # Reshape em blocos (H_lo, sy, W_lo, sx)
    mat_blocks = mat_ids_hi.reshape(target_size, scale_y, target_size, scale_x).transpose(0, 2, 1, 3)
    rgb_blocks = cel_rgba[..., :3].reshape(target_size, scale_y, target_size, scale_x, 3).transpose(0, 2, 1, 3, 4)
    norm_blocks = normal_hi.reshape(target_size, scale_y, target_size, scale_x, 2).transpose(0, 2, 1, 3, 4)
    depth_blocks = depth_hi.reshape(target_size, scale_y, target_size, scale_x).transpose(0, 2, 1, 3)

    opaque_counts = np.sum(mat_blocks > 0, axis=(2, 3))
    ys, xs = np.where(opaque_counts >= min_preserve)

    for y, x in zip(ys.tolist(), xs.tolist()):
        mb = mat_blocks[y, x].reshape(-1)
        valid = mb > 0
        cnt_opaque = int(np.sum(valid))
        vals, counts = np.unique(mb[valid], return_counts=True)

        # Protege micro-detalhes focais (olhos, pupilas, presas, pinos de aço) contra sumiço no downscale 4x
        win_mid: int | None = None
        for p_id in (14, 10, 6, 12):
            if p_id in preserve_ids:
                matches = np.where(vals == p_id)[0]
                if len(matches) > 0 and int(counts[matches[0]]) >= min_preserve:
                    win_mid = int(p_id)
                    break

        if win_mid is None:
            if cnt_opaque < min_opaque:
                continue
            win_mid = int(vals[int(np.argmax(counts))])

        sel = mb == win_mid
        sub_rgb = rgb_blocks[y, x].reshape(-1, 3)[sel]
        ramp = ramp_arrays[win_mid]
        if len(ramp) == 1:
            chosen_rgb = ramp[0]
        else:
            # Mapeia cada subpixel ao degrau exato da rampa do material vencedor e tira a moda/mediana do degrau!
            sub_lab = srgb_to_oklab(sub_rgb)
            rlab = ramp_labs[win_mid]
            d2 = np.sum((sub_lab[:, None, :] - rlab[None, :, :]) ** 2, axis=-1)
            step_idx = np.argmin(d2, axis=1)
            step_vals, step_counts = np.unique(step_idx, return_counts=True)
            best_step = int(step_vals[int(np.argmax(step_counts))])
            chosen_rgb = ramp[best_step]

        out_rgba[y, x, :3] = chosen_rgb
        out_rgba[y, x, 3] = 255
        out_mat[y, x] = win_mid
        out_norm[y, x] = np.median(norm_blocks[y, x].reshape(-1, 2)[sel], axis=0)
        out_depth[y, x] = float(np.median(depth_blocks[y, x].reshape(-1)[sel]))

    return out_rgba, out_mat, out_norm, out_depth


def _clean_orphan_1px_clusters(
    rgba: np.ndarray,
    mat_ids: np.ndarray,
    material_specs: dict[int, MaterialSpec],
) -> np.ndarray:
    """Remove ilhas isoladas de 1x1 px dentro de massas do mesmo material, promovendo clusters >= 2x2 px."""
    out = rgba.copy()
    h, w = mat_ids.shape
    preserve_ids = {mid for mid, spec in material_specs.items() if spec.detail_preserve}

    for y in range(1, h - 1):
        for x in range(1, w - 1):
            mid = int(mat_ids[y, x])
            if mid == 0 or mid in preserve_ids:
                continue
            c = rgba[y, x, :3]
            cardinal = [
                (y - 1, x),
                (y + 1, x),
                (y, x - 1),
                (y, x + 1),
            ]
            same_color = 0
            same_mat_colors: list[tuple[int, int, int]] = []
            for ny, nx in cardinal:
                if int(mat_ids[ny, nx]) == mid:
                    nc = tuple(int(v) for v in rgba[ny, nx, :3])
                    same_mat_colors.append(nc)
                    if nc == (int(c[0]), int(c[1]), int(c[2])):
                        same_color += 1
            if same_color == 0 and len(same_mat_colors) >= 3:
                # Substitui pela cor majoritária dos vizinhos do mesmo material
                vals, counts = np.unique(np.asarray(same_mat_colors, dtype=np.uint8), axis=0, return_counts=True)
                out[y, x, :3] = vals[int(np.argmax(counts))]
    return out


def _apply_internal_separation_lines(
    rgba: np.ndarray,
    mat_ids: np.ndarray,
    normal_xy: np.ndarray,
    depth: np.ndarray,
    material_specs: dict[int, MaterialSpec],
    cfg: VernizConfig,
) -> np.ndarray:
    """Traça separação interna escura de 1 px em oclusões reais de profundidade e fronteiras de materiais."""
    out = rgba.copy()
    h, w = mat_ids.shape
    ink = np.asarray(cfg.outline_rgb, dtype=np.uint8)
    opaque = mat_ids > 0

    # 1. Linhas de oclusão de profundidade (braço/cestus sobre peito, queixo sobre tronco, bota sobre perna)
    # Desenha no pixel de FUNDO (maior depth) adjacente a um pixel de FRENTE (menor depth),
    # preservando 100% da largura de membros estreitos!
    occluded_edge = np.zeros((h, w), dtype=bool)
    for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
        y0 = max(0, -dy)
        y1 = min(h, h - dy)
        x0 = max(0, -dx)
        x1 = min(w, w - dx)
        m_here = opaque[y0:y1, x0:x1]
        m_nb = opaque[y0 + dy : y1 + dy, x0 + dx : x1 + dx]
        both = m_here & m_nb
        # Se o vizinho está significativamente MAIS PERTO da câmera que o pixel atual -> este pixel é ocluso!
        dz = depth[y0:y1, x0:x1] - depth[y0 + dy : y1 + dy, x0 + dx : x1 + dx]
        occluded_edge[y0:y1, x0:x1] |= both & (dz > cfg.depth_line_threshold)

    # 2. Fronteira de materiais com prioridade >= 2 no lado de sombra (baixo-direita) para nitidez 1px TacticsRPG
    mat_sep_dark = np.zeros((h, w), dtype=bool)
    mat_sep_ink = np.zeros((h, w), dtype=bool)
    prio = np.zeros((h, w), dtype=np.int32)
    preserve_mask = np.zeros((h, w), dtype=bool)
    for mid, spec in material_specs.items():
        m = mat_ids == mid
        prio[m] = spec.internal_line_priority
        if spec.detail_preserve:
            preserve_mask |= m

    # Checa vizinho acima e à esquerda (lado iluminado -> sombra cai neste pixel abaixo-direita!)
    for dy, dx in ((-1, 0), (0, -1)):
        y0 = max(0, -dy)
        y1 = min(h, h - dy)
        x0 = max(0, -dx)
        x1 = min(w, w - dx)
        m_here = mat_ids[y0:y1, x0:x1]
        m_nb = mat_ids[y0 + dy : y1 + dy, x0 + dx : x1 + dx]
        diff_mat = (m_here > 0) & (m_nb > 0) & (m_here != m_nb)
        hi_prio = (prio[y0:y1, x0:x1] >= 2) | (prio[y0 + dy : y1 + dy, x0 + dx : x1 + dx] >= 2)
        # Normal crease forte também reforça separação anatômica
        dn = np.linalg.norm(
            normal_xy[y0:y1, x0:x1] - normal_xy[y0 + dy : y1 + dy, x0 + dx : x1 + dx],
            axis=-1,
        )
        mat_sep_ink[y0:y1, x0:x1] |= diff_mat & hi_prio & (dn > cfg.normal_crease_threshold)
        mat_sep_dark[y0:y1, x0:x1] |= diff_mat & hi_prio

    # Aplica linha escura de oclusão (#0C0F12) protegendo micro-detalhes (olhos/presas/pinos)
    ink_mask = (occluded_edge | mat_sep_ink) & (~preserve_mask)
    out[ink_mask, :3] = ink

    # Em fronteiras suaves de material (sem salto de profundidade), rebaixa para o tom mais escuro da própria rampa
    soft_sep = mat_sep_dark & (~ink_mask) & (~preserve_mask)
    ys, xs = np.where(soft_sep)
    for y, x in zip(ys.tolist(), xs.tolist()):
        mid = int(mat_ids[y, x])
        spec = material_specs.get(mid)
        if spec and spec.ramp_rgb:
            out[y, x, :3] = spec.ramp_rgb[0]

    return out


def _add_outer_outline_and_ground(
    rgba: np.ndarray,
    mat_ids: np.ndarray,
    cfg: VernizConfig,
) -> tuple[np.ndarray, np.ndarray, int]:
    """Fecha contorno externo contínuo de 1 px em `#0C0F12`, binariza alfa e crava `groundY = 126`."""
    h, w = rgba.shape[:2]
    ink = np.asarray(cfg.outline_rgb, dtype=np.uint8)
    opaque = rgba[..., 3] >= 128

    if not np.any(opaque):
        return rgba.copy(), mat_ids.copy(), 0

    # 1. Dilatação 4-conectada para criar borda externa limpa de 1px sem comer a silhueta interna
    dilated = opaque.copy()
    dilated[1:, :] |= opaque[:-1, :]
    dilated[:-1, :] |= opaque[1:, :]
    dilated[:, 1:] |= opaque[:, :-1]
    dilated[:, :-1] |= opaque[:, 1:]
    outline_ring = dilated & (~opaque)

    out = rgba.copy()
    out_mat = mat_ids.copy()
    out[outline_ring, :3] = ink
    out[outline_ring, 3] = 255
    out[~dilated] = 0

    # Propaga mat_id do vizinho opaco mais próximo para o ring de contorno (útil para separar camada handFront!)
    oy, ox = np.where(outline_ring)
    for y, x in zip(oy.tolist(), ox.tolist()):
        for dy, dx in ((0, -1), (0, 1), (-1, 0), (1, 0)):
            ny, nx = y + dy, x + dx
            if 0 <= ny < h and 0 <= nx < w and out_mat[ny, nx] > 0:
                out_mat[y, x] = out_mat[ny, nx]
                break

    # Garante 100% do perímetro externo final escuro (mesmo se algum pixel tocou a borda do canvas!)
    final_opaque = out[..., 3] >= 128
    perim = outer_perimeter_mask(final_opaque)
    if np.any(perim):
        perim_lum = relative_luminance(out[perim, :3])
        if np.any(perim_lum > 0.10):
            py, px = np.where(perim)
            bright_idx = perim_lum > 0.10
            out[py[bright_idx], px[bright_idx], :3] = ink

    # 2. Crava `groundY` exato por translação inteira (preservando margem superior >= 1px)
    ys, _xs = np.where(out[..., 3] >= 128)
    bottom_y = int(ys.max())
    top_y = int(ys.min())
    dy = int(cfg.ground_y - bottom_y)
    # Protege contra corte no topo caso dy seja negativo
    if dy < 0 and (top_y + dy) < 1:
        dy = -(top_y - 1)

    if dy != 0:
        shifted_rgba = np.zeros_like(out)
        shifted_mat = np.zeros_like(out_mat)
        if dy > 0:
            shifted_rgba[dy:, :] = out[: h - dy, :]
            shifted_mat[dy:, :] = out_mat[: h - dy, :]
        else:
            s = -dy
            shifted_rgba[: h - s, :] = out[s:, :]
            shifted_mat[: h - s, :] = out_mat[s:, :]
        out = shifted_rgba
        out_mat = shifted_mat

    # Binarização estrita de alfa (0 ou 255)
    out[..., 3] = np.where(out[..., 3] >= 128, 255, 0).astype(np.uint8)
    out[out[..., 3] == 0, :3] = 0
    return out, out_mat, dy


def _split_body_and_hand_front(
    composite_rgba: np.ndarray,
    mat_ids_128: np.ndarray,
    *,
    hand_front_ids: frozenset[int] = HAND_FRONT_MAT_IDS,
) -> tuple[np.ndarray, np.ndarray]:
    """Separa o sprite 128x128 em 2 camadas editáveis (`body` + `handFront`) pelo Material-ID."""
    hand_mask = np.isin(mat_ids_128, list(hand_front_ids)) & (composite_rgba[..., 3] >= 128)
    body_mask = (~hand_mask) & (composite_rgba[..., 3] >= 128)

    body_rgba = np.zeros_like(composite_rgba)
    hand_rgba = np.zeros_like(composite_rgba)
    body_rgba[body_mask] = composite_rgba[body_mask]
    hand_rgba[hand_mask] = composite_rgba[hand_mask]
    return body_rgba, hand_rgba


def apply_verniz_b1_cpu(
    cel_rgba_512: np.ndarray,
    mat_id_512: np.ndarray,
    normal_xy_512: np.ndarray,
    depth_512: np.ndarray,
    *,
    cfg: VernizConfig | None = None,
    material_specs: dict[int, MaterialSpec] | None = None,
) -> VernizResult:
    """Variante B1 — Verniz 100% CPU (Cel Stepped + Material-ID + Oclusão Depth/Normal + Contorno #0C0F12)."""
    vcfg = cfg or VernizConfig()
    specs = material_specs or MATERIAL_SPECS

    mat_hi = decode_mat_id_image(mat_id_512, specs) if mat_id_512.ndim == 3 else mat_id_512.astype(np.int32)

    rgba_128, mat_128, norm_128, depth_128 = _downsample_guided_block(
        cel_rgba_512,
        mat_hi,
        normal_xy_512,
        depth_512,
        target_size=vcfg.target_size,
        material_specs=specs,
    )

    if vcfg.clean_orphan_1px:
        rgba_128 = _clean_orphan_1px_clusters(rgba_128, mat_128, specs)

    if vcfg.internal_line_enabled:
        rgba_128 = _apply_internal_separation_lines(rgba_128, mat_128, norm_128, depth_128, specs, vcfg)

    final_rgba, final_mat, dy = _add_outer_outline_and_ground(rgba_128, mat_128, vcfg)
    body_rgba, hand_rgba = _split_body_and_hand_front(final_rgba, final_mat)

    return VernizResult(
        composite_rgba=final_rgba,
        body_rgba=body_rgba,
        hand_front_rgba=hand_rgba,
        mat_id_128=final_mat,
        shift_dy=dy,
        variant="B1_cpu",
    )


def _composite_over_neutral_gray(cel_rgba: np.ndarray, bg_gray: int = 128) -> Image.Image:
    alpha = (cel_rgba[..., 3:4].astype(np.float32)) / 255.0
    bg = np.full_like(cel_rgba[..., :3], bg_gray, dtype=np.float32)
    comp = cel_rgba[..., :3].astype(np.float32) * alpha + bg * (1.0 - alpha)
    return Image.fromarray(np.clip(np.round(comp), 0, 255).astype(np.uint8), mode="RGB")


def build_b2_prompt(view: str, pose: str) -> str:
    """Prompt enxuto (< 65 tokens CLIP) alinhado ao [FIXED STYLE BLOCK] do TacticsRPG para `pixelhere_local_v10`."""
    view_desc = {
        "front_r": "front right 3/4 view",
        "front_l": "front left 3/4 view",
        "back_r": "back right dorsal view",
        "back_l": "back left dorsal view",
    }.get(view, "3/4 view")
    pose_desc = {
        "idle": "martial brawler stance",
        "attack_unarmed_peak": "cross punch attack",
        "defeat_ground": "defeated prone on ground",
    }.get(pose, "combat stance")
    return (
        f"pxlhr, [domain:character], [size:128x128], [outline:dark_1px], "
        f"2D tactical RPG pixel art orc brawler, {view_desc}, {pose_desc}, "
        f"green orc skin, leather harness, wrapped fists, forged iron, "
        f"crisp pixel clusters, top-left lighting, gray background"
    )


B2_NEGATIVE_PROMPT = (
    "blurry, anti-aliased, smooth 3d render, plastic specular, glossy, photorealistic, "
    "pillow shading, mixels, weapon, sword, axe, shield, neon, checkerboard, text, frame"
)


class HybridB2Engine:
    """Pipeline SD1.5 `img2img` (`pixelhere_local_v10`) reutilizável em carga única respeitando a RTX 3050 6GB."""

    def __init__(
        self,
        *,
        lora_path: Path | None = None,
        model_id: str = DEFAULT_SD15_MODEL_ID,
        lora_scale: float = 0.85,
    ) -> None:
        self.lora_path = (lora_path or (MODELS_DIR / "core" / "pixelhere_local_v10")).resolve()
        self.model_id = model_id
        self.lora_scale = lora_scale
        self._pipe: Any = None
        self._device: Any = None
        self._step_counter = 0
        self._hw_cfg = load_hardware_config()

    def _ensure_loaded(self) -> None:
        if self._pipe is not None:
            return
        if not self.lora_path.exists():
            raise FileNotFoundError(
                f"LoRA core `pixelhere_local_v10` não encontrado em {self.lora_path}. "
                "Variante B2 exige pixelhere_local_v10 (nunca grid_v2)."
            )
        import diffusers  # type: ignore[import-not-found]
        import torch  # type: ignore[import-not-found]

        wait_for_safe_gpu_state(self._hw_cfg)
        self._device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
        dtype = torch.float16 if self._device.type == "cuda" else torch.float32

        pipe = diffusers.StableDiffusionImg2ImgPipeline.from_pretrained(
            self.model_id,
            dtype=dtype,
            use_safetensors=True,
            safety_checker=None,
            requires_safety_checker=False,
        )
        pipe.scheduler = diffusers.DPMSolverMultistepScheduler.from_config(
            pipe.scheduler.config,
            use_karras_sigmas=True,
        )
        if hasattr(pipe, "enable_attention_slicing"):
            pipe.enable_attention_slicing()
        if hasattr(pipe, "enable_vae_slicing"):
            pipe.enable_vae_slicing()
        elif hasattr(pipe, "vae") and hasattr(pipe.vae, "enable_slicing"):
            pipe.vae.enable_slicing()

        if self.lora_path.is_dir():
            pipe.load_lora_weights(str(self.lora_path))
        else:
            pipe.load_lora_weights(str(self.lora_path.parent), weight_name=self.lora_path.name)

        self._pipe = pipe.to(self._device)

    def stylize_512(
        self,
        cel_rgba_512: np.ndarray,
        *,
        prompt: str,
        strength: float = 0.25,
        steps: int = 24,
        guidance_scale: float = 7.0,
        seed: int = 1337,
    ) -> np.ndarray:
        """Aplica micro-textura artesanal via img2img leve preservando 100% da silhueta alfa 3D."""
        import torch  # type: ignore[import-not-found]

        self._ensure_loaded()
        wait_for_safe_gpu_state(self._hw_cfg)

        init_rgb = _composite_over_neutral_gray(cel_rgba_512, bg_gray=128)
        generator = torch.Generator(device=self._device.type).manual_seed(int(seed))

        with torch.inference_mode():
            out_img = self._pipe(
                prompt=prompt,
                negative_prompt=B2_NEGATIVE_PROMPT,
                image=init_rgb,
                strength=float(strength),
                num_inference_steps=int(steps),
                guidance_scale=float(guidance_scale),
                generator=generator,
                cross_attention_kwargs={"scale": float(self.lora_scale)},
            ).images[0]

        out_rgb = np.asarray(out_img.convert("RGB").resize((cel_rgba_512.shape[1], cel_rgba_512.shape[0]), Image.Resampling.BILINEAR))
        # Máscara rígida da silhueta 3D (SD1.5 não pode alterar 1 pixel fora do manequim!)
        out_rgba = np.zeros_like(cel_rgba_512)
        opaque = cel_rgba_512[..., 3] >= 128
        out_rgba[opaque, :3] = out_rgb[opaque]
        out_rgba[opaque, 3] = 255

        gentle_gpu_cooldown(self._hw_cfg, step_index=self._step_counter)
        self._step_counter += 1
        return out_rgba

    def close(self) -> None:
        if self._pipe is not None:
            del self._pipe
            self._pipe = None
        gc.collect()
        try:
            import torch  # type: ignore[import-not-found]

            if torch.cuda.is_available():
                torch.cuda.empty_cache()
        except Exception:
            pass


def apply_verniz_b2_hybrid(
    cel_rgba_512: np.ndarray,
    mat_id_512: np.ndarray,
    normal_xy_512: np.ndarray,
    depth_512: np.ndarray,
    *,
    engine: HybridB2Engine,
    view: str,
    pose: str,
    cfg: VernizConfig | None = None,
    material_specs: dict[int, MaterialSpec] | None = None,
    seed_offset: int = 0,
) -> VernizResult:
    """Variante B2 — Cel 3D 512 -> img2img leve (`pixelhere_local_v10`) + Máscara 3D -> Fechamento B1 128x128."""
    vcfg = cfg or VernizConfig()
    specs = material_specs or MATERIAL_SPECS
    prompt = build_b2_prompt(view=view, pose=pose)

    stylized_512 = engine.stylize_512(
        cel_rgba_512,
        prompt=prompt,
        strength=vcfg.b2_strength,
        steps=vcfg.b2_steps,
        guidance_scale=vcfg.b2_guidance_scale,
        seed=vcfg.b2_seed + seed_offset,
    )

    # Na Variante B2 preservamos a micro-textura artesanal do img2img no downscale 128x128 usando
    # a paleta OKLab travada do personagem (respeitando micro-detalhes e contorno #0C0F12 + groundY=126!)
    mat_hi = decode_mat_id_image(mat_id_512, specs) if mat_id_512.ndim == 3 else mat_id_512.astype(np.int32)
    rgba_b1, mat_128, norm_128, depth_128 = _downsample_guided_block(
        cel_rgba_512,
        mat_hi,
        normal_xy_512,
        depth_512,
        target_size=vcfg.target_size,
        material_specs=specs,
    )
    # Amostra a cor estilizada do img2img em 128x128 (box/area dentro da máscara 3D) e trava na paleta OKLab mestre!
    sty_128 = np.asarray(
        Image.fromarray(stylized_512, mode="RGBA").resize((vcfg.target_size, vcfg.target_size), Image.Resampling.BOX)
    )
    full_palette = get_character_palette_rgb(specs, include_outline=False)
    rgba_128 = rgba_b1.copy()
    preserve_ids = {mid for mid, sp in specs.items() if sp.detail_preserve}
    body_texturable = (mat_128 > 0) & (~np.isin(mat_128, list(preserve_ids)))
    if np.any(body_texturable):
        # Mapeia cada pixel texturizado de B2 para a paleta OKLab travada do personagem,
        # preservando o contraste/desgaste artesanal gerado pelo LoRA v10!
        rgba_128[body_texturable, :3] = _snap_rgb_to_palette_oklab(
            sty_128[body_texturable, :3],
            full_palette,
        )
        rgba_128[body_texturable, 3] = 255

    if vcfg.clean_orphan_1px:
        rgba_128 = _clean_orphan_1px_clusters(rgba_128, mat_128, specs)
    if vcfg.internal_line_enabled:
        rgba_128 = _apply_internal_separation_lines(rgba_128, mat_128, norm_128, depth_128, specs, vcfg)

    final_rgba, final_mat, dy = _add_outer_outline_and_ground(rgba_128, mat_128, vcfg)
    body_rgba, hand_rgba = _split_body_and_hand_front(final_rgba, final_mat)

    return VernizResult(
        composite_rgba=final_rgba,
        body_rgba=body_rgba,
        hand_front_rgba=hand_rgba,
        mat_id_128=final_mat,
        shift_dy=dy,
        variant="B2_hybrid",
        raw_b2_512=stylized_512,
    )


def pack_surgical_aseprite(
    results: list[tuple[str, VernizResult]],
    output_aseprite: str | Path,
    *,
    material_specs: dict[int, MaterialSpec] | None = None,
    durations_ms: list[int] | None = None,
) -> dict[str, Any]:
    """Empacota os quadros cirúrgicos em `.aseprite` editável com 2 camadas reais (`body` + `handFront`) e valida round-trip."""
    status = check_aseprite()
    if not status.available:
        return {"packed": False, "reason": status.error or "Aseprite indisponível"}

    out_path = Path(output_aseprite).resolve()
    out_path.parent.mkdir(parents=True, exist_ok=True)
    TMP_DIR.mkdir(parents=True, exist_ok=True)

    palette = get_character_palette_rgb(material_specs or MATERIAL_SPECS, include_outline=True)
    durs = durations_ms or [300] * len(results)

    with tempfile.TemporaryDirectory(dir=str(TMP_DIR), prefix="ch3d_ase_") as td:
        td_path = Path(td)
        gpl_path = save_gpl_palette(palette, td_path / "orc_brawler.gpl", name="OrcBrawler CaminhoB")
        body_paths: list[str] = []
        hand_paths: list[str] = []
        tags: list[dict[str, Any]] = []

        for idx, (label, vres) in enumerate(results):
            bp = td_path / f"body_{idx:02d}.png"
            hp = td_path / f"hand_{idx:02d}.png"
            Image.fromarray(vres.body_rgba, mode="RGBA").save(bp)
            Image.fromarray(vres.hand_front_rgba, mode="RGBA").save(hp)
            body_paths.append(str(bp))
            hand_paths.append(str(hp))
            tags.append({"name": label, "from": idx + 1, "to": idx + 1, "direction": "forward"})

        pack_meta = pack_to_aseprite(
            out_path,
            layers=[
                {"name": "body", "frames": body_paths},
                {"name": "handFront", "frames": hand_paths},
            ],
            durations_ms=durs,
            width=128,
            height=128,
            palette_gpl=gpl_path,
            tags=tags,
            pivot=(64, 126),
        )

    header = inspect_aseprite_binary(out_path)
    round_trip_ok = (
        header.width == 128
        and header.height == 128
        and header.frames == len(results)
        and header.durations_ms == durs
    )
    return {
        "packed": True,
        "aseprite_path": str(out_path),
        "frames": header.frames,
        "width": header.width,
        "height": header.height,
        "durations_ms": header.durations_ms,
        "layers": ["body", "handFront"],
        "round_trip_ok": round_trip_ok,
        "pack_meta": pack_meta,
    }
