"""Masterize OrcArcher V1 representative clips:
1) 5-frame Idle front_r (128x128, groundY=126, 400/450/500/450/400 ms = 2200 ms, idle-balanced-v1),
   preserving approved F00 byte-for-byte.
2) 8-frame AttackBow front_r (256x256, groundY=190, bodyOffset=[64,64], visibleInterval=[1,6],
   durations=[45,70,85,100,130,50,110,90] = 680 ms), with 4 genuine separated layers:
   weaponBack -> body -> weaponFront -> handFront, using modular trail-bow and trail-arrow
   strictly in OrcWarrior_v11.gpl (27 colors)."""
import sys, json, math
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
war = np.array(sorted(set(war_list), key=lambda c: 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]), dtype=np.uint8)
assert len(war) == 27, len(war)
war_set = set(map(tuple, war))
wrgb = war.astype(float)
lum = wrgb @ np.array([0.2126, 0.7152, 0.0722])

INK = (0x0C, 0x0F, 0x12)
ink = np.array(INK, dtype=np.uint8)
ink_idx = int(np.where((war == ink).all(axis=1))[0][0])

green_mask = (wrgb[:, 1] > wrgb[:, 0] * 1.09) & (wrgb[:, 1] > wrgb[:, 2])
neutral_mask = np.ptp(wrgb, axis=1) <= 12
red_mask = (wrgb[:, 0] > wrgb[:, 1] * 1.8) & ~neutral_mask
leather_mask = ~(green_mask | neutral_mask | red_mask)

# Strict V11 weapon material colors (exact match with library/equipment/trail-v1/draw_icons_96.lua)
WOOD_HI  = (0x86, 0x64, 0x45)
WOOD_MID = (0x6B, 0x4E, 0x36)
WOOD_SH  = (0x52, 0x3B, 0x2B)
WOOD_DK  = (0x3A, 0x29, 0x21)
IRON_HI  = (0xA2, 0xA4, 0xA7)
IRON_MID = (0x6F, 0x71, 0x75)
IRON_DK  = (0x46, 0x49, 0x4E)
WINE_HI  = (0x7D, 0x40, 0x3B)
WINE_MID = (0x63, 0x30, 0x2E)
WINE_DK  = (0x36, 0x17, 0x1F)
STR_HI   = (0x87, 0x89, 0x8C)
STR_DK   = (0x46, 0x49, 0x4E)


def map_to_v11(im: Image.Image) -> Image.Image:
    a = np.array(im.convert("RGBA"))
    alpha = a[:, :, 3] > 127
    # Remove any tiny <=3 px disconnected dust speckles
    lbl, n = ndi.label(alpha, np.ones((3, 3), dtype=int))
    if n > 1:
        sizes = np.bincount(lbl.ravel())
        for cid in range(1, n + 1):
            if sizes[cid] <= 3:
                alpha[lbl == cid] = False
    a[~alpha] = 0
    a[alpha, 3] = 255
    y, x = np.where(alpha)
    rgb = a[y, x, :3].astype(float)
    is_ink = (a[y, x, 0] <= 18) & (a[y, x, 1] <= 20) & (a[y, x, 2] <= 24)
    R, G, B = rgb.T
    Y = rgb @ np.array([0.2126, 0.7152, 0.0722])
    green_px = (G > R * 1.04) & (G > B * 1.15) & ~is_ink
    red_px = (R > G * 1.55) & (R > B * 1.25) & ~is_ink
    brown_px = (R > G * 1.08) & (R > B * 1.15) & ~red_px & ~green_px & ~is_ink
    gray_px = ~(green_px | red_px | brown_px | is_ink)

    idx = np.full(len(x), ink_idx, dtype=int)
    for sel, mask in [(gray_px, neutral_mask), (green_px, green_mask), (brown_px, leather_mask), (red_px, red_mask)]:
        if not np.any(sel):
            continue
        opts = np.where(mask)[0]
        diffs = np.linalg.norm(rgb[sel, None, :] - wrgb[None, opts, :], axis=2) * 0.45 + np.abs(Y[sel, None] - lum[None, opts]) * 0.85
        idx[sel] = opts[np.argmin(diffs, axis=1)]
    a[y, x, :3] = war[idx]
    border = alpha & ~ndi.binary_erosion(alpha)
    a[border, :3] = ink
    return Image.fromarray(a)


def harden_clusters(im: Image.Image) -> Image.Image:
    a = np.array(im)
    for _ in range(5):
        if estimate_mixel_score(a) <= 0.060:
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


def cool_shadows(im: Image.Image, target_sat: float = 0.438) -> Image.Image:
    a = np.array(im)
    mask = a[:, :, 3] > 0
    rgb = a[mask, :3].astype(float)
    sats = np.where(rgb.max(axis=1) > 0, np.ptp(rgb, axis=1) / np.maximum(rgb.max(axis=1), 1.0), 0.0)
    budget = sats.sum() - target_sat * len(rgb)
    if budget <= 0:
        return im
    dist = ndi.distance_transform_edt(mask & (a[:, :, :3] != ink).any(axis=2))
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


def add_ink_outline(arr: np.ndarray) -> np.ndarray:
    out = arr.copy()
    alpha = out[:, :, 3] > 0
    if not np.any(alpha):
        return out
    dil = ndi.binary_dilation(alpha, structure=np.array([[0, 1, 0], [1, 1, 1], [0, 1, 0]], dtype=bool))
    ring = dil & ~alpha
    out[ring, 0] = INK[0]
    out[ring, 1] = INK[1]
    out[ring, 2] = INK[2]
    out[ring, 3] = 255
    return out


# ==============================================================================
# 1. IDLE FRONT_R 5-FRAME CYCLE (128x128, 400/450/500/450/400 ms, idle-balanced-v1)
# ==============================================================================
idle_dir = d / "package" / "Idle"
idle_work = d / "work" / "idle_layers"
idle_dir.mkdir(parents=True, exist_ok=True)
idle_work.mkdir(parents=True, exist_ok=True)

idle0_path = root / "characters/orc-archer/sprites/Idle/orc_archer_idle_front_r_00.png"
idle0_bytes = idle0_path.read_bytes()
idle0_arr = np.array(Image.open(idle0_path).convert("RGBA"))


def make_idle_breath_frame(base_arr: np.ndarray, lift_px: float, arm_spread_px: float) -> np.ndarray:
    """3D-projected upper-body breathing keeping boots (y >= 78) 100% locked at groundY=126."""
    out = np.zeros_like(base_arr)
    alpha = base_arr[:, :, 3] > 0
    dep = ndi.distance_transform_edt(alpha)
    ys, xs = np.where(alpha)
    zs = dep[ys, xs]
    # Smooth weight: 0 below belt/hips (y >= 76), rising to 1.0 at chest/shoulders/head (y <= 44)
    w = np.clip((76.0 - ys) / 32.0, 0.0, 1.0)
    dy = np.rint(lift_px * w).astype(int)
    # Subtle outward ribcage/arm expansion on inhale
    arm_w = np.clip((np.abs(xs - 60.0) - 16.0) / 18.0, 0.0, 1.0) * np.clip((ys - 34.0) / 10.0, 0.0, 1.0) * np.clip((88.0 - ys) / 12.0, 0.0, 1.0)
    dx = np.rint(arm_spread_px * np.sign(xs - 60.0) * arm_w).astype(int)
    order = np.argsort(zs)
    ny = np.clip(ys - dy, 0, 127)
    nx = np.clip(xs + dx, 0, 127)
    out[ny[order], nx[order]] = base_arr[ys[order], xs[order]]
    # Close any 1px internal seam gap from integer shift
    gaps = ndi.binary_closing(out[:, :, 3] > 0, structure=np.array([[0, 1, 0], [1, 1, 1], [0, 1, 0]])) & (out[:, :, 3] == 0)
    if np.any(gaps):
        take = ndi.distance_transform_edt(out[:, :, 3] == 0, return_distances=False, return_indices=True)
        out[gaps] = out[tuple(take[:, gaps])]
    # Ensure strict 1px #0C0F12 outer border & exact groundY=126
    alpha2 = out[:, :, 3] > 0
    border = alpha2 & ~ndi.binary_erosion(alpha2)
    out[border, :3] = ink
    return out


# 5 distinct phases: F00 (0px), F01 (+1px chest/head), F02 (+2px peak inhale + arm spread), F03 (+1px exhale), F04 (+0.65px upper chest/arm settle)
idle_specs = [
    None,           # F00: exact byte-for-byte copy of approved Idle front_r_00
    (1.15, 0.4),    # F01: 450ms inhale onset (+1px head)
    (2.05, 1.05),   # F02: 500ms peak inhale (+2px head + 1px arm breadth)
    (1.15, 0.0),    # F03: 450ms exhale descent (+1px head, arms relaxed)
    (0.55, 0.85),   # F04: 400ms subtle shoulder/arm settle before F00
]

for idx, sp in enumerate(idle_specs):
    out_p = idle_dir / f"orc_archer_idle_front_r_{idx:02d}.png"
    if sp is None:
        out_p.write_bytes(idle0_bytes)
        arr = idle0_arr
    else:
        arr = make_idle_breath_frame(idle0_arr, sp[0], sp[1])
        Image.fromarray(arr).save(out_p)
    # Save 4-layer cels for idle_cycle_front_r.aseprite (weaponBack, body, weaponFront, handFront)
    empty = Image.new("RGBA", (128, 128), (0, 0, 0, 0))
    empty.save(idle_work / f"weaponBack_{idx:02d}.png")
    Image.fromarray(arr).save(idle_work / f"body_{idx:02d}.png")
    empty.save(idle_work / f"weaponFront_{idx:02d}.png")
    empty.save(idle_work / f"handFront_{idx:02d}.png")
    ys, xs = np.where(arr[:, :, 3] > 0)
    cols = set(map(tuple, arr[arr[:, :, 3] > 0, :3]))
    assert cols <= war_set
    assert ys.max() == 126, (idx, ys.max())
    print(f"Idle F{idx:02d}: top={ys.min()} bottom={ys.max()} height={ys.max()-ys.min()+1} colors={len(cols)}")


# ==============================================================================
# 2. ATTACKBOW FRONT_R 8-FRAME CLIP (256x256, groundY=190, 4 INDEPENDENT LAYERS)
# ==============================================================================
bow_pkg = d / "package" / "AttackBow"
bow_body_only_dir = d / "package_body_only"
bow_weapons_only_dir = d / "package_weapons_only"
bow_work = d / "work" / "bow_layers"
for p in (bow_pkg, bow_body_only_dir, bow_weapons_only_dir, bow_work):
    p.mkdir(parents=True, exist_ok=True)


def place_body_256(im_128: Image.Image, shift_x: int = 0, crouch_px: float = 0.0) -> np.ndarray:
    arr128 = np.array(im_128.convert("RGBA"))
    if crouch_px != 0.0:
        arr128 = make_idle_breath_frame(arr128, -crouch_px, 0.0)
    canvas = np.zeros((256, 256, 4), dtype=np.uint8)
    ys, xs = np.where(arr128[:, :, 3] > 0)
    # Verify exact bottom = 126 -> +64 = 190
    dy_ground = 126 - int(ys.max())
    ny = ys + 64 + dy_ground
    nx = xs + 64 + shift_x
    valid = (ny >= 0) & (ny < 256) & (nx >= 0) & (nx < 256)
    canvas[ny[valid], nx[valid]] = arr128[ys[valid], xs[valid]]
    return canvas


k1_128 = cool_shadows(harden_clusters(map_to_v11(Image.open(d / "pass_k1/body_k1_nock.png"))))
k2_128 = cool_shadows(harden_clusters(map_to_v11(Image.open(d / "pass_k2/body_k2_half_draw.png"))))
k3_128 = cool_shadows(harden_clusters(map_to_v11(Image.open(d / "pass_k3/body_k3_full_draw.png"))))
k4_128 = cool_shadows(harden_clusters(map_to_v11(Image.open(d / "pass_k4/body_k4_release.png"))))

# F04 peak draw body: subtle +1px horizontal stretch on extended left arm & -1px coil on right elbow while boots stay locked!
def make_k3_peak_256(base256: np.ndarray) -> np.ndarray:
    out = np.zeros_like(base256)
    ys, xs = np.where(base256[:, :, 3] > 0)
    dx = np.zeros_like(xs)
    # Left bow-arm (x >= 152, y <= 122) stretches +1px right in peak brace
    dx[(xs >= 152) & (ys <= 122)] = 1
    # Right draw-elbow/arm (x <= 108, y <= 122) coils -1px left at peak tension
    dx[(xs <= 108) & (ys <= 122)] = -1
    out[ys, xs + dx] = base256[ys, xs]
    gaps = ndi.binary_closing(out[:, :, 3] > 0, structure=np.array([[0, 1, 0], [1, 1, 1], [0, 1, 0]])) & (out[:, :, 3] == 0)
    if np.any(gaps):
        take = ndi.distance_transform_edt(out[:, :, 3] == 0, return_distances=False, return_indices=True)
        out[gaps] = out[tuple(take[:, gaps])]
    a2 = out[:, :, 3] > 0
    out[a2 & ~ndi.binary_erosion(a2), :3] = ink
    return out


bodies_256 = [
    place_body_256(Image.fromarray(idle0_arr), shift_x=0, crouch_px=1.0),  # F00 (45ms): unarmed onset crouch
    place_body_256(k1_128, shift_x=1),                                      # F01 (70ms): raise bow & nock
    place_body_256(k2_128, shift_x=4),                                      # F02 (85ms): half draw
    place_body_256(k3_128, shift_x=7),                                      # F03 (100ms): full draw anchor
    None,                                                                   # F04 (130ms): peak tension hold (filled below)
    place_body_256(k4_128, shift_x=5),                                      # F05 (50ms): loose / shot release
    place_body_256(k1_128, shift_x=1, crouch_px=0.6),                       # F06 (110ms): lower bow follow-through
    place_body_256(Image.fromarray(idle0_arr), shift_x=0),                  # F07 (90ms): unarmed return to Idle
]
bodies_256[4] = make_k3_peak_256(bodies_256[3])


def put_px(buf: np.ndarray, x: int, y: int, col: tuple[int, int, int]):
    if 0 <= x < 256 and 0 <= y < 256:
        buf[y, x, 0] = col[0]
        buf[y, x, 1] = col[1]
        buf[y, x, 2] = col[2]
        buf[y, x, 3] = 255


def draw_line_px(buf: np.ndarray, x0: float, y0: float, x1: float, y1: float, col_a: tuple[int, int, int], col_b: tuple[int, int, int] | None = None):
    ix0, iy0, ix1, iy1 = int(round(x0)), int(round(y0)), int(round(x1)), int(round(y1))
    steps = max(abs(ix1 - ix0), abs(iy1 - iy0), 1)
    for s in range(steps + 1):
        px = int(round(ix0 + (ix1 - ix0) * s / steps))
        py = int(round(iy0 + (iy1 - iy0) * s / steps))
        c = col_a if (col_b is None or (s % 2 == 0)) else col_b
        put_px(buf, px, py, c)


def render_modular_bow_and_arrow(
    body: np.ndarray,
    grip_xy: tuple[float, float],
    nock_xy: tuple[float, float] | None,
    aim_dir: tuple[float, float],
    bend: float,
    cant_deg: float,
    has_arrow: bool,
    flying_arrow_start: tuple[float, float] | None = None,
) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    """Renders modular trail-bow & trail-arrow into (weaponBack, weaponFront, handFront) on 256x256.
    - Upper limb tilts slightly into 3D far plane -> occluded behind forearm/body in weaponBack!
    - Riser, lower limb, drawn front string across chest, and arrow shaft -> weaponFront!
    - Left gripping fingers & right draw fingers copied from body -> handFront!"""
    w_back = np.zeros((256, 256, 4), dtype=np.uint8)
    w_front = np.zeros((256, 256, 4), dtype=np.uint8)
    h_front = np.zeros((256, 256, 4), dtype=np.uint8)

    dx, dy = aim_dir
    mag = math.hypot(dx, dy)
    ux, uy = dx / mag, dy / mag  # forward aiming unit vector (toward front_r target)
    # Limb axis perpendicular to aim_dir, tilted by cant_deg in 2.5D perspective
    rad_cant = math.radians(cant_deg)
    # Upward limb vector (points up and slightly left for 3D perspective cant)
    lx = uy * math.cos(rad_cant) - ux * math.sin(rad_cant)
    ly = -ux * math.cos(rad_cant) - uy * math.sin(rad_cant)
    if ly > 0:
        lx, ly = -lx, -ly

    gx, gy = grip_xy
    half_len = 37.0
    brace_back = 9.0 + 9.0 * max(0.0, bend)

    # Bow stave curve s in [-1.0 .. +1.0]: s < 0 is UPPER limb (far 3D plane -> weaponBack near arm),
    # s > 0 is LOWER limb (near 3D plane -> weaponFront)
    samples = 96
    top_tip = None
    bot_tip = None
    for i in range(samples + 1):
        s = -1.0 + 2.0 * i / samples  # -1 = top tip, 0 = grip, +1 = bottom tip
        ab = abs(s)
        # Recurve hunting bow profile: belly curves forward (+u), tips recurve slightly forward at ends,
        # flexing backward (-u) cleanly under draw tension `bend`!
        arch_back = brace_back * (ab ** 1.55) - 2.2 * (1.0 - max(0.0, bend) * 0.5) * (max(0.0, ab - 0.78) / 0.22) ** 2
        # Add +3px forward belly offset at riser so grip sits snugly inside fist
        cx = gx + (-lx * s * half_len) - ux * arch_back + ux * 2.0 * (1.0 - ab)
        cy = gy + (-ly * s * half_len) - uy * arch_back + uy * 2.0 * (1.0 - ab)
        # Note: s = -1 -> gx + lx*half_len (UP), s = +1 -> gx - lx*half_len (DOWN)
        if i == 0:
            top_tip = (cx, cy)
        if i == samples:
            bot_tip = (cx, cy)

        iron_band = (0.70 <= ab <= 0.78) or (0.16 <= ab <= 0.23)
        grip_wrap = ab < 0.16
        thick = 1 if ab > 0.88 else 2

        # Upper limb beyond grip (s < -0.18) sits in far 3D plane (weaponBack); riser & lower limb sit in weaponFront!
        target_buf = w_back if s < -0.18 else w_front

        for t in range(-thick, thick + 1):
            px = int(round(cx + ux * t * 0.8))
            py = int(round(cy + uy * t * 0.8))
            if iron_band:
                col = IRON_HI if t < 0 else (IRON_MID if t == 0 else IRON_DK)
            elif grip_wrap:
                col = WINE_HI if t < 0 else (WINE_MID if t == 0 else WINE_DK)
            else:
                # Top-left screen lighting: upper/left edge gets highlight, lower/right gets shadow
                col = WOOD_HI if t < 0 else (WOOD_MID if t == 0 else (WOOD_SH if t == 1 else WOOD_DK))
            put_px(target_buf, px, py, col)

    assert top_tip is not None and bot_tip is not None
    # Bowstring: always passes unbroken in front of bicep/chest (weaponFront) from top_tip -> nock -> bot_tip!
    if nock_xy is not None and bend > 0.05:
        nx, ny = nock_xy
        draw_line_px(w_front, top_tip[0], top_tip[1], nx, ny, STR_HI, STR_DK)
        draw_line_px(w_front, nx, ny, bot_tip[0], bot_tip[1], STR_HI, STR_DK)
    else:
        draw_line_px(w_front, top_tip[0], top_tip[1], bot_tip[0], bot_tip[1], STR_HI, STR_DK)

    # Modular trail-arrow!
    def draw_arrow(buf: np.ndarray, tail_x: float, tail_y: float, dir_ux: float, dir_uy: float, shaft_len: int = 62):
        # Perpendicular vector (pointing up-right for top-left lighting)
        px_u, py_u = dir_uy, -dir_ux
        if py_u > 0:
            px_u, py_u = -px_u, -py_u
        # Wine feather fletching near nock (0..10 px along shaft)
        for s in range(1, 11):
            bx = tail_x + dir_ux * s
            by = tail_y + dir_uy * s
            span = min(3, (s + 1) // 2, 12 - s)
            for k in range(1, span + 1):
                put_px(buf, int(round(bx + px_u * k)), int(round(by + py_u * k)), WINE_HI if k == span else WINE_MID)
                put_px(buf, int(round(bx - px_u * k)), int(round(by - py_u * k)), WINE_DK)
        # Wooden arrow shaft (2px crisp stepped thickness)
        for s in range(0, shaft_len):
            bx = tail_x + dir_ux * s
            by = tail_y + dir_uy * s
            put_px(buf, int(round(bx)), int(round(by)), WOOD_HI)
            put_px(buf, int(round(bx - px_u * 0.9)), int(round(by - py_u * 0.9)), WOOD_SH)
        # Forged steel leaf broadhead at tip (shaft_len .. shaft_len + 10)
        for s in range(0, 11):
            bx = tail_x + dir_ux * (shaft_len + s)
            by = tail_y + dir_uy * (shaft_len + s)
            span = 2 if s <= 3 else (1 if s <= 7 else 0)
            for k in range(-span, span + 1):
                col = IRON_HI if k > 0 else (IRON_MID if k == 0 else IRON_DK)
                put_px(buf, int(round(bx + px_u * k)), int(round(by + py_u * k)), col)

    if has_arrow and nock_xy is not None:
        nx, ny = nock_xy
        # Arrow passes from nock_xy right over the bow shelf (gx, gy - 2) and extends past the bow!
        shelf_x, shelf_y = gx + ux * 2.0, gy - 2.0
        adx, ady = shelf_x - nx, shelf_y - ny
        amag = max(math.hypot(adx, ady), 1.0)
        aux, auy = adx / amag, ady / amag
        # Total arrow length is fixed 64px (matching trail-arrow modular asset!) so as he draws back, the tip pulls closer to the bow shelf!
        draw_arrow(w_front, nx, ny, aux, auy, shaft_len=64)

    if flying_arrow_start is not None:
        fx, fy = flying_arrow_start
        draw_arrow(w_front, fx, fy, ux, uy, shaft_len=50)

    # Apply crisp 1px #0C0F12 dark perimeter outline to BOTH weapon layers
    w_back = add_ink_outline(w_back)
    w_front = add_ink_outline(w_front)

    # Build handFront directly from exact body pixels at the left bow-fist grip (and right nocking fingers when drawing)
    # so fingers genuinely wrap in front of the bow grip & string, and --layers-off has ZERO floating pixels!
    igx, igy = int(round(gx)), int(round(gy))
    rgb_b = body[:, :, :3].astype(float)
    alpha_b = body[:, :, 3] > 0
    is_green_b = alpha_b & (rgb_b[:, :, 1] > rgb_b[:, :, 0] * 1.04) & (rgb_b[:, :, 1] > rgb_b[:, :, 2] * 1.12)
    # Left bow-hand fingers wrapping over the front of the riser
    y_lo, y_hi = max(0, igy - 5), min(256, igy + 6)
    x_lo, x_hi = max(0, igx - 5), min(256, igx + 5)
    grip_mask = np.zeros((256, 256), dtype=bool)
    grip_mask[y_lo:y_hi, x_lo:x_hi] = is_green_b[y_lo:y_hi, x_lo:x_hi]
    # Include 1px dark outline of those fingers from body so the finger wrap reads crisply against the wooden riser!
    grip_dil = ndi.binary_dilation(grip_mask) & alpha_b
    grip_mask = grip_mask | (grip_dil & ((body[:, :, :3] == ink).all(axis=2)))

    if nock_xy is not None and has_arrow:
        inx, iny = int(round(nock_xy[0])), int(round(nock_xy[1]))
        ny_lo, ny_hi = max(0, iny - 5), min(256, iny + 6)
        nx_lo, nx_hi = max(0, inx - 6), min(256, inx + 4)
        nock_mask = np.zeros((256, 256), dtype=bool)
        nock_mask[ny_lo:ny_hi, nx_lo:nx_hi] = alpha_b[ny_lo:ny_hi, nx_lo:nx_hi]
        grip_mask = grip_mask | nock_mask

    h_front[grip_mask] = body[grip_mask]
    return w_back, w_front, h_front


# Exact 3D-guided weapon parameters for each of the 8 frames (F00..F07)
# visibleInterval = [1, 6]: F00 and F07 are 100% unarmed (0 weapon pixels!)
shot_params = [
    None,  # F00: unarmed onset
    dict(grip_xy=(160, 141), nock_xy=(126, 114), aim_dir=(1.0, 0.52), bend=0.22, cant_deg=18.0, has_arrow=True,  flying_arrow_start=None),        # F01: raise & nock
    dict(grip_xy=(176, 131), nock_xy=(110, 121), aim_dir=(1.0, 0.16), bend=0.50, cant_deg=14.0, has_arrow=True,  flying_arrow_start=None),        # F02: half draw
    dict(grip_xy=(180, 104), nock_xy=(118, 105), aim_dir=(1.0, -0.02), bend=0.88, cant_deg=11.0, has_arrow=True, flying_arrow_start=None),        # F03: full draw anchor
    dict(grip_xy=(181, 104), nock_xy=(117, 105), aim_dir=(1.0, -0.02), bend=1.00, cant_deg=11.0, has_arrow=True, flying_arrow_start=None),        # F04: peak tension hold
    dict(grip_xy=(183, 104), nock_xy=None,       aim_dir=(1.0, -0.02), bend=-0.08, cant_deg=11.0, has_arrow=False, flying_arrow_start=(191, 102)), # F05: LOOSE / arrow launched!
    dict(grip_xy=(160, 142), nock_xy=None,       aim_dir=(1.0, 0.55), bend=0.0,  cant_deg=20.0, has_arrow=False, flying_arrow_start=None),        # F06: lower bow follow-through
    None,  # F07: unarmed settle
]


def alpha_over(bottom: np.ndarray, top: np.ndarray) -> np.ndarray:
    out = bottom.copy()
    m = top[:, :, 3] > 0
    out[m] = top[m]
    return out


for idx in range(8):
    body = bodies_256[idx]
    sp = shot_params[idx]
    if sp is None:
        w_back = np.zeros((256, 256, 4), dtype=np.uint8)
        w_front = np.zeros((256, 256, 4), dtype=np.uint8)
        h_front = np.zeros((256, 256, 4), dtype=np.uint8)
    else:
        w_back, w_front, h_front = render_modular_bow_and_arrow(body, **sp)

    # Save 4 individual layer PNGs for Aseprite batch packing
    Image.fromarray(w_back).save(bow_work / f"weaponBack_{idx:02d}.png")
    Image.fromarray(body).save(bow_work / f"body_{idx:02d}.png")
    Image.fromarray(w_front).save(bow_work / f"weaponFront_{idx:02d}.png")
    Image.fromarray(h_front).save(bow_work / f"handFront_{idx:02d}.png")

    # Save unarmed body-only (--layers-off) and weapons-only composites for QA & interactive layer toggle
    body_only = alpha_over(body, h_front)
    assert np.array_equal(body_only, body), f"Frame {idx}: handFront drifted outside body!"
    Image.fromarray(body_only).save(bow_body_only_dir / f"orc_archer_bow_body_front_r_{idx:02d}.png")

    weapons_only = alpha_over(w_back, w_front)
    Image.fromarray(weapons_only).save(bow_weapons_only_dir / f"orc_archer_bow_weapon_front_r_{idx:02d}.png")

    # Full 4-layer composite (weaponBack -> body -> weaponFront -> handFront)
    comp = alpha_over(alpha_over(alpha_over(w_back, body), w_front), h_front)
    Image.fromarray(comp).save(bow_pkg / f"orc_archer_bow_front_r_{idx:02d}.png")

    ys, xs = np.where(comp[:, :, 3] > 0)
    bys, bxs = np.where(body[170:191, :, 3] > 0)
    cols = set(map(tuple, comp[comp[:, :, 3] > 0, :3]))
    assert cols <= war_set, f"Foreign colors in F{idx:02d}: {cols - war_set}"
    assert ys.max() == 190, f"F{idx:02d} groundY={ys.max()} != 190"
    wb_px = int((w_back[:, :, 3] > 0).sum())
    wf_px = int((w_front[:, :, 3] > 0).sum())
    hf_px = int((h_front[:, :, 3] > 0).sum())
    print(f"AttackBow F{idx:02d}: bbox=({xs.min()},{ys.min()})..({xs.max()},{ys.max()}) | boots_x={bxs.min()}..{bxs.max()} | colors={len(cols)} | weaponBack={wb_px}px weaponFront={wf_px}px handFront={hf_px}px")
