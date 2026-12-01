"""Az app ikonjainak elkészítése (Pillow). Használat: python tools/make_icons.py"""
from pathlib import Path
from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parent.parent / "icons"
OUT.mkdir(exist_ok=True)
BG, TRACK, RING = (26, 31, 38), (52, 61, 72), (77, 212, 220)


def icon(size: int) -> Image.Image:
    s = 4  # túlmintavételezés a sima élekért
    big = size * s
    im = Image.new("RGB", (big, big), BG)
    d = ImageDraw.Draw(im)
    r, w = big * 0.30, big * 0.085
    box = [big / 2 - r, big / 2 - r, big / 2 + r, big / 2 + r]
    d.ellipse(box, outline=TRACK, width=int(w))
    d.arc(box, start=-90, end=200, fill=RING, width=int(w))
    # lekerekített ívvégek
    import math
    for ang in (-90, 200):
        a = math.radians(ang)
        cx, cy = big / 2 + (r - w / 2) * math.cos(a), big / 2 + (r - w / 2) * math.sin(a)
        d.ellipse([cx - w / 2, cy - w / 2, cx + w / 2, cy + w / 2], fill=RING)
    return im.resize((size, size), Image.LANCZOS)


for name, size in [("icon-192.png", 192), ("icon-512.png", 512), ("apple-touch-icon.png", 180)]:
    icon(size).save(OUT / name)
print("kész:", sorted(p.name for p in OUT.iterdir()))
