"""Check V3 against the installed Warrior and preserve the inputs for the Factory."""
import json
import shutil
from collections import Counter
from hashlib import sha256
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont
from pixel_here.paths import load_profile
from pixel_here.postproc.guardrails import audit_image
from brawler_playtest import (colors, ev, guide, luma, names, o, pilot, pkg, png,
                              root, src, timings, views, war)

qa = ev / "qa"
qa.mkdir(exist_ok=True)
ref_hash = "e2a4a55cc2bf00e21369f2988c5b5bd5203d886fb6dd83d25e4c3e27861c426e"


def archive():
    files = [p for p in o.rglob("*") if p.suffix == ".png" or p.name == "factory-manifest.json"]
    entries = sorted(f"{p.relative_to(o).as_posix()}:{sha256(p.read_bytes()).hexdigest()}\n" for p in files)
    assert len(files) == 292 and sha256("".join(entries).encode()).hexdigest() == ref_hash
    assert len(list(guide.rglob("cel_rgba.png"))) == 128
    assert len(list((ev / "nano").glob("*_raw.png"))) == 8
    shutil.copytree(guide, ev / "blender/guides", dirs_exist_ok=True)
    prior = ev / "prior"
    for folder in ["mode2_nano_banana_3d_guided", "mode2_guides", "anim_surgical_attack_unarmed_v3"]:
        shutil.copytree(src / folder, prior / folder, dirs_exist_ok=True)
    for path in [src / "mode2_nano_banana_shielded/OrcBrawler_NB_portrait_96.png",
                 root / "outputs/nano_banana_test/raw/brawler_portrait_raw.png"]:
        shutil.copy2(path, prior)
    for path in [*root.glob("tools/brawler*.py"), *root.glob("src/pixel_here/chassis3d/*.py"),
                 *root.glob("src/pixel_here/shield/*.py"), root / "src/pixel_here/aseprite/bridge.py",
                 root / "src/pixel_here/palettes.py", root / "pyproject.toml"]:
        dest = ev / "recipe" / path.relative_to(root)
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(path, dest)


def audit():
    profile = load_profile("tactics-128")
    reports, lumas = {}, {}
    observed = set()
    for path in sorted(pkg.rglob("*.png")):
        im = Image.open(path)
        portrait = path.name == "portrait.png"
        assert im.mode == "RGBA" and im.size == ((96, 96) if portrait else (128, 128))
        assert set(np.unique(np.asarray(im)[:, :, 3])) == {0, 255}
        if not portrait:
            assert im.getbbox()[3] == 127
        observed.update(colors(im))
        reports[path.relative_to(pkg).as_posix()] = audit_image(np.array(im), None if portrait else profile).to_dict()
    assert observed == set(map(tuple, war)) and len(observed) == 27 and len(reports) == 129
    for action in names:
        pairs = [(luma(pilot(action, v, i)), luma(Image.open(png(action, v, i))))
                 for v in views for i in range(len(timings(action, v)))]
        lumas[action] = np.mean(pairs, axis=0).round(3).tolist()
    summary = dict(warriorTree=ref_hash, paletteRGB=war.tolist(), foreignColors=0,
                   counts=Counter(r["status"] for r in reports.values()),
                   meanLumaOrder=["OrcWarrior", "OrcBrawler"], meanLuma255=lumas)
    print(summary["counts"], lumas)
    (qa / "pixel-here.json").write_text(json.dumps(dict(summary=summary, frames=reports), indent=2,
                                                  ensure_ascii=False, default=float), encoding="utf8")


def compare():
    tiles = ["grass", "courtyard", "mud", "ice"]
    atlas = Image.new("RGB", (8 * 256, 16 * 128))
    board = Image.new("RGB", (1088, 702), "#161c24")
    pen = ImageDraw.Draw(board)
    bold = ImageFont.truetype("C:/Windows/Fonts/segoeuib.ttf", 18)
    small = ImageFont.truetype("C:/Windows/Fonts/segoeui.ttf", 15)
    pen.text((22, 12), "ORC WARRIOR   /   ORC BRAWLER", font=bold, fill="#f6ebce")
    pen.text((1066, 15), "PLAYTEST V3     •     1×     /     PROVING GROUNDS", anchor="ra", font=small, fill="#b3bfc9")
    for k, v in enumerate(views):
        pen.text((148 + 264*k, 46), ["Frente direita", "Frente esquerda", "Costas direita", "Costas esquerda"][k],
                 anchor="ma", font=small, fill="#dee6ec")
    seq = {}
    n = 0
    for action in names:
        for k, v in enumerate(views):
            tile = Image.open(o.parents[1] / f"Environment/ProvingGrounds/tile_{tiles[k]}_a.png").convert("RGB")
            ms = timings(action, v)
            seq[action + "/" + v] = [n, ms]
            for i in range(len(ms)):
                pair = Image.new("RGB", (256, 128))
                for x in range(0, 256, 64):
                    for y in (0, 64):
                        pair.paste(tile, (x, y))
                for x, im in [(0, pilot(action, v, i)), (128, Image.open(png(action, v, i)))]:
                    pair.paste(im, (x, 0), im)
                atlas.paste(pair, (256 * (n % 8), 128 * (n // 8)))
                n += 1
                for j, key in enumerate([("Idle", 0), ("Walk", 3), ("AttackUnarmed", 2), ("Defeat", 4)]):
                    if key == (action, i):
                        board.paste(pair, (20 + k*264, 72 + 148*j))
                        pen.text((20 + k*264, 202 + j*148), f"{action}   F{i:02}", font=small, fill="#a5bac9")
    assert n == 128
    pen.text((22, 669), "Em cada par, Warrior à esquerda e Brawler à direita.  •  27 tons do Idle V11  •  prévia sem efeitos do Unity", font=small, fill="#f6ebce")
    board.save(qa / "comparison.png")
    atlas.save(qa / "atlas.png")
    (qa / "timings.json").write_text(json.dumps(seq), encoding="utf8")


if __name__ == "__main__":
    audit()
    compare()
    archive()

