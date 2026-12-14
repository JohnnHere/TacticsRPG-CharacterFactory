"""Snap front_l, back_r, back_l strictly to OrcWarrior_v11.gpl (27 colors),
harden mixels (<0.075), balance top-left light on back_r (dx <= 1.2), and cap saturation (<=0.445),
preserving approved front_r byte-for-byte."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ph_src = Path(r"C:\Users\João Orlando\Documents\Pixel Here\src")
sys.path.insert(0, str(ph_src))
from pixel_here.postproc.grid import estimate_mixel_score

d = Path(__file__).resolve().parent
root = d.parents[3]
gpl_path = root / "characters/orc-brawler/playtest-v3/evidence/OrcWarrior_v11.gpl"

war_list = []
for line in gpl_path.read_text(encoding="utf8").splitlines():
    parts = line.strip().split()
    if len(parts) >= 3 and parts[0].isdigit() and parts[1].isdigit() and parts[2].isdigit():
        war_list.append((int(parts[0]), int(parts[1]), int(parts[2])))
war = np.array(sorted(set(war_list), key=lambda c: 0.2126*c[0] + 0.7152*c[1] + 0.0722*c[2]), dtype=np.uint8)
assert len(war) == 27, len(war)
wrgb = war.astype(float)
lum = wrgb @ np.array([0.2126, 0.7152, 0.0722])
ink = np.array([12, 15, 18], dtype=np.uint8)
ink_idx = int(np.where((war == ink).all(axis=1))[0][0])

green = (wrgb[:, 1] > wrgb[:, 0] * 1.09) & (wrgb[:, 1] > wrgb[:, 2])
neutral = np.ptp(wrgb, axis=1) <= 12
red = (wrgb[:, 0] > wrgb[:, 1] * 1.8) & ~neutral
leather = ~(green | neutral | red)

def map_to_v11(im: Image.Image, dir_slope: float = 0.0) -> Image.Image:
    a = np.array(im.convert("RGBA"))
    alpha = a[:, :, 3] > 127
    a[~alpha] = 0
    a[alpha, 3] = 255
    y, x = np.where(alpha)
    rgb = a[y, x, :3].astype(float)
    is_ink = (a[y, x, 0] <= 18) & (a[y, x, 1] <= 20) & (a[y, x, 2] <= 24)
    R, G, B = rgb.T
    Y = rgb @ np.array([0.2126, 0.7152, 0.0722])
    if dir_slope != 0.0:
        loc = (x - x.mean()) / 36.0
        factor = np.clip(1.0 - dir_slope * loc, 0.55, 1.22)
        Y = Y * factor
        rgb = np.clip(rgb * factor[:, None], 0.0, 255.0)
    green_px = (G > R * 1.04) & (G > B * 1.15) & ~is_ink
    red_px = (R > G * 1.55) & (R > B * 1.25) & ~is_ink
    brown_px = (R > G * 1.08) & (R > B * 1.15) & ~red_px & ~green_px & ~is_ink
    gray_px = ~(green_px | red_px | brown_px | is_ink)

    idx = np.full(len(x), ink_idx, dtype=int)
    for sel, mask in [(gray_px, neutral), (green_px, green), (brown_px, leather), (red_px, red)]:
        if not np.any(sel):
            continue
        opts = np.where(mask)[0]
        # Nearest in RGB+Luma within material family
        diffs = np.linalg.norm(rgb[sel, None, :] - wrgb[None, opts, :], axis=2) * 0.45 + np.abs(Y[sel, None] - lum[None, opts]) * 0.85
        idx[sel] = opts[np.argmin(diffs, axis=1)]
    a[y, x, :3] = war[idx]
    # Enforce 1px #0C0F12 outer outline
    border = alpha & ~ndi.binary_erosion(alpha)
    a[border, :3] = ink
    return Image.fromarray(a)

def harden_clusters(im: Image.Image) -> Image.Image:
    a = np.array(im)
    for _ in range(5):
        if estimate_mixel_score(a) <= 0.068:
            break
        rgb = a[:, :, :3].astype(float)
        inside = ndi.binary_erosion(a[:, :, 3] > 0)
        score = np.zeros(inside.shape)
        picked = a.copy()
        for axis in (0, 1):
            low, high = [np.roll(rgb, k, axis) for k in (-1, 1)]
            delta = ((low - high) ** 2).sum(axis=2)
            error = ((rgb - (low + high) * 0.5) ** 2).sum(axis=2)
            mid = inside & (delta > 32 ** 2) & (error < 0.22 ** 2 * delta)
            y, x = np.where(mid)
            if not len(y):
                continue
            around = rgb[y[:, None] + np.repeat([-1, 0, 1], 3), x[:, None] + np.tile([-1, 0, 1], 3)]
            for side in (low, high):
                cand = side[y, x]
                votes = (around == cand[:, None]).all(axis=2).sum(axis=1)
                qual = votes - np.linalg.norm(cand - rgb[y, x], axis=1) / 100.0
                use = (qual > score[y, x]) & (votes >= 2) & (cand != ink).any(axis=1)
                r, c = y[use], x[use]
                picked[r, c, :3] = cand[use].astype(np.uint8)
                score[r, c] = qual[use]
        a = picked
    return Image.fromarray(a)

def cool_shadows(im: Image.Image, target_sat: float = 0.440) -> Image.Image:
    a = np.array(im)
    mask = a[:, :, 3] > 0
    rgb = a[mask, :3].astype(float)
    sats = np.where(rgb.max(axis=1) > 0, np.ptp(rgb, axis=1) / np.maximum(rgb.max(axis=1), 1.0), 0.0)
    budget = sats.sum() - target_sat * len(rgb)
    if budget <= 0:
        return im
    dist = ndi.distance_transform_edt(mask & (a[:, :, :3] != ink).any(axis=2))
    # Map darkest skin/wine/leather adjacent to ink into cool shadow #181A20 / #25282F
    cool_dark = np.array([0x18, 0x1A, 0x20], dtype=np.uint8)
    cool_sat = (0x20 - 0x18) / 0x20
    for hex_src in [(0x1A, 0x29, 0x10), (0x23, 0x0E, 0x16), (0x25, 0x19, 0x16), (0x2A, 0x3F, 0x16), (0x36, 0x17, 0x1F)]:
        src_arr = np.array(hex_src, dtype=np.uint8)
        y, x = np.where(mask & (a[:, :, :3] == src_arr).all(axis=2))
        if not len(y):
            continue
        src_sat = (max(hex_src) - min(hex_src)) / max(hex_src)
        saving = src_sat - cool_sat
        if saving <= 0:
            continue
        order = np.argsort(dist[y, x] - 0.002 * y - 0.001 * x)
        take = order[: int(np.ceil(budget / saving))]
        a[y[take], x[take], :3] = cool_dark
        budget -= len(take) * saving
        if budget <= 0:
            break
    return Image.fromarray(a)

out_pkg = d / "package" / "Idle"
out_pkg.mkdir(parents=True, exist_ok=True)

# 1. Preserve approved front_r byte-for-byte
front_r_src = root / "characters/orc-archer/v1/surgical-v3/Idle.png"
(out_pkg / "orc_archer_idle_front_r_00.png").write_bytes(front_r_src.read_bytes())

# 2. Masterize front_l, back_r, back_l
for v, slope in [("front_l", 0.22), ("back_r", 0.36), ("back_l", 0.0)]:
    src = Image.open(d / f"pass_{v}" / f"orc_archer_idle_{v}_00.png")
    im = map_to_v11(src, dir_slope=slope)
    im = cool_shadows(harden_clusters(cool_shadows(im)))
    arr = np.array(im)
    ms = estimate_mixel_score(arr)
    cols = set(map(tuple, arr[arr[:, :, 3] > 0, :3]))
    assert cols <= set(map(tuple, war)), f"Foreign colors in {v}"
    dst = out_pkg / f"orc_archer_idle_{v}_00.png"
    im.save(dst)
    print(f"{v}: colors={len(cols)}, mixel={ms:.4f}, bbox={im.getbbox()}")
