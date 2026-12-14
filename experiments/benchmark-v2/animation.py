"""Reúne cinco sequências históricas num único relógio, sem interpolação."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

root = Path(__file__).resolve().parent
times = [400, 450, 500, 450, 400]
codes = dict(K4="v2", M8="external", Q2="b1", R6="anchor", T9="hybrid")
for variant in ("common", "native"):
    frames = []
    for n in range(5):
        canvas = Image.new("RGB", (720, 176), "#17232c")
        draw = ImageDraw.Draw(canvas)
        tile = Image.open(root / "floors/courtyard.png").convert("RGBA")
        for col, (label, route) in enumerate(codes.items()):
            x = 8 + 144 * col
            for u in (0,64):
                for v in (0,64):
                    canvas.paste(tile, (x+u,8+v), tile)
            sprite = Image.open(root / variant / route / f"Idle_front_r_0{n}.png").convert("RGBA")
            canvas.paste(sprite, (x,8), sprite)
            draw.text((x+64,154),label,fill="#e9f7ef",anchor="mm",font=ImageFont.load_default(size=16))
        frames.append(canvas)
    dest = root / f"idle-{variant}.apng"
    frames[0].save(dest,format="PNG",save_all=True,append_images=frames[1:],duration=times,loop=0)
    with Image.open(dest) as clip:
        assert clip.n_frames == 5
        for i, frame in enumerate(frames):
            clip.seek(i)
            assert clip.info["duration"] == times[i]
            assert clip.convert("RGB").tobytes() == frame.tobytes()
