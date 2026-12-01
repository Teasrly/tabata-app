"""Kontaktlap képekből, fájlnévvel felcímkézve.

Használat: python tools/contact_sheet.py <kimenet.jpg> <kép1> [<kép2> ...] [--cols 3] [--width 520]
"""
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

args = sys.argv[1:]
cols, width = 3, 520
if "--cols" in args:
    i = args.index("--cols"); cols = int(args[i + 1]); del args[i:i + 2]
if "--width" in args:
    i = args.index("--width"); width = int(args[i + 1]); del args[i:i + 2]
out, files = args[0], args[1:]

thumbs = []
for f in files:
    im = Image.open(f).convert("RGB")
    h = round(im.height * width / im.width)
    thumbs.append((Path(f).stem, im.resize((width, h), Image.LANCZOS)))

label_h, pad = 26, 10
cell_h = max(t.height for _, t in thumbs) + label_h
rows = (len(thumbs) + cols - 1) // cols
sheet = Image.new("RGB", (cols * (width + pad) + pad, rows * (cell_h + pad) + pad), (40, 44, 50))
draw = ImageDraw.Draw(sheet)
try:
    font = ImageFont.truetype("/System/Library/Fonts/Supplemental/Arial.ttf", 17)
except OSError:
    font = ImageFont.load_default()
for i, (name, t) in enumerate(thumbs):
    x = pad + (i % cols) * (width + pad)
    y = pad + (i // cols) * (cell_h + pad)
    draw.text((x + 2, y + 3), name, fill=(235, 238, 242), font=font)
    sheet.paste(t, (x, y + label_h))
sheet.save(out, quality=88)
print(out, sheet.size)
