"""A kiválasztott generált képek végleges formára hozása.

Használat: python tools/finalize_photos.py <választás.json>

A választás-fájl gyakorlat-azonosítónként megadja a forrásképet, pl.
  {"burpee": "tools/out/full1/burpee-1.png", ...}
Kimenet: img/photo/<id>.webp, 1280x720 (16:9 középre vágva), WebP 80-as minőséggel.
"""
import json
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "img" / "photo"
OUT.mkdir(parents=True, exist_ok=True)
W, H = 1280, 720

choice = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
total = 0
for ex_id, src in choice.items():
    im = Image.open(ROOT / src).convert("RGB")
    # középre vágás 16:9-re
    target = W / H
    if im.width / im.height > target:
        nw = round(im.height * target)
        x0 = (im.width - nw) // 2
        im = im.crop((x0, 0, x0 + nw, im.height))
    else:
        nh = round(im.width / target)
        y0 = (im.height - nh) // 2
        im = im.crop((0, y0, im.width, y0 + nh))
    im = im.resize((W, H), Image.LANCZOS)
    dst = OUT / f"{ex_id}.webp"
    im.save(dst, "WEBP", quality=80, method=6)
    total += dst.stat().st_size
    print(f"{ex_id:26s} {dst.stat().st_size // 1024:4d} KB  <- {src}")
print(f"{len(choice)} kép, összesen {total // 1024} KB")
