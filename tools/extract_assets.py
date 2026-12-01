"""Képek kinyerése a ChatGPT-s forrásanyagokból (egyszeri futtatás).

Használat:
  python tools/extract_assets.py <forrásmappa>

A forrásmappában kell lennie:
  - "Tabata edzéskártyák mobilitáshoz és erősítéshez.png"  (összesítő, 10 kártya)
  - "tabata_edzeskartyak_11-20.pdf"                         (10 kártya, nagyobb felbontás)
  - "full_body_mobility_illusztralt.pdf"                    (mozgásatlasz, pálcikaábrák)

Kimenet: img/photo/<slug>.jpg és img/fig/<slug>.svg
Kell hozzá: poppler (pdfimages, pdftocairo) és Pillow.
"""
import re
import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
SRC = Path(sys.argv[1])
PHOTO = ROOT / "img" / "photo"
FIG = ROOT / "img" / "fig"
PHOTO.mkdir(parents=True, exist_ok=True)
FIG.mkdir(parents=True, exist_ok=True)

# --- 1. Fotók a PDF-kártyákból (928x1648-as teljes kártyaképek) ---
PDF_CARDS = ["downdog-cobra", "squat-knee-drive", "pushup-rotation", "reverse-lunge-reach",
             "bear-crawl", "glute-bridge-march", "burpee", "mountain-climbers",
             "skater-jumps", "kick-through"]
with tempfile.TemporaryDirectory() as tmp:
    subprocess.run(["pdfimages", "-png", str(SRC / "tabata_edzeskartyak_11-20.pdf"), f"{tmp}/c"], check=True)
    for i, slug in enumerate(PDF_CARDS):
        im = Image.open(f"{tmp}/c-{i:03d}.png").convert("RGB")
        im.crop((53, 729, 875, 1202)).save(PHOTO / f"{slug}.jpg", quality=82, optimize=True)

# --- 2. Fotók az összesítő PNG-ből (felső sor első 5 kártyája) ---
PNG_CARDS = ["worlds-greatest-stretch", "hip-90-90", "deep-squat-pry",
             "thoracic-rotation", "cossack-squat"]
summary = Image.open(SRC / "Tabata edzéskártyák mobilitáshoz és erősítéshez.png").convert("RGB")
for i, slug in enumerate(PNG_CARDS):
    x0 = round(i * 307.2)
    c = summary.crop((x0 + 16, 126, x0 + 292, 261))
    c = c.resize((c.width * 2, c.height * 2), Image.LANCZOS).filter(
        ImageFilter.UnsharpMask(radius=1.2, percent=60, threshold=2))
    c.save(PHOTO / f"{slug}.jpg", quality=84, optimize=True)

# --- 3. Pálcikaábrák a mozgásatlaszból, sötét háttérhez átszínezve ---
ATLAS = {
    5: ["jumping-jack", "arm-circles", "hip-circles", "squat-to-reach", "inchworm"],
    6: ["worlds-greatest-stretch", "hip-90-90", "deep-squat-pry", "thoracic-rotation",
        "cossack-squat", "downdog-cobra"],
    7: ["squat-knee-drive", "pushup-rotation", "reverse-lunge-reach", "bear-crawl",
        "glute-bridge-march"],
    8: ["burpee", "mountain-climbers", "skater-jumps", "kick-through", "high-knees"],
    9: ["couch-stretch", "pigeon-stretch", "hamstring-stretch", "childs-pose",
        "supine-twist", "deep-breathing"],
}
BG = "rgb(94.900513%, 96.469116%, 96.861267%)"
RECOLOR = {
    BG: "none",
    "rgb(9.01947%, 18.823242%, 26.66626%)": "#e6ebf0",     # test (sötétkék) -> világos
    "rgb(38.430786%, 45.489502%, 50.979614%)": "#7d8995",  # hátsó végtag (szürke)
    "rgb(3.137207%, 49.803162%, 51.371765%)": "#3cc4c2",   # kiemelt végtag (türkiz)
    "rgb(83.528137%, 87.449646%, 89.01825%)": "#3a4450",   # talajvonal
}
atlas_pdf = SRC / "full_body_mobility_illusztralt.pdf"
with tempfile.TemporaryDirectory() as tmp:
    for page, slugs in ATLAS.items():
        full = Path(tmp) / f"p{page}.svg"
        subprocess.run(["pdftocairo", "-svg", "-f", str(page), "-l", str(page), str(atlas_pdf), str(full)], check=True)
        cards = []
        for m in re.finditer(r'<path[^>]*fill="' + re.escape(BG) + r'"[^>]*d="([^"]+)"', full.read_text()):
            nums = [float(n) for n in re.findall(r"-?\d+\.?\d*", m.group(1))]
            ys = nums[1::2]
            cards.append((min(ys), max(ys)))
        cards.sort()
        assert len(cards) == len(slugs), (page, len(cards))
        for (top, bottom), slug in zip(cards, slugs):
            out = Path(tmp) / f"{slug}.svg"
            x, y, w, h = 40, int(top) + 1, 258, int(bottom - top) - 2
            subprocess.run(["pdftocairo", "-svg", "-f", str(page), "-l", str(page),
                            "-x", str(x), "-y", str(y), "-W", str(w), "-H", str(h),
                            str(atlas_pdf), str(out)], check=True)
            svg = out.read_text()
            clip = re.search(r'<clipPath id="clip-0">\s*<path[^>]*d="M ([\d.]+) ([\d.]+) L ([\d.]+) ([\d.]+) L ([\d.]+) ([\d.]+)', svg)
            cx, cy, cx2, _, _, cy2 = map(float, clip.groups())
            # Szoros kivágás: ugyanezt a területet raszterben is kirajzoljuk, és megkeressük,
            # hol van ténylegesen ábra (a háttér és a halvány talajvonal nem számít).
            k = 4  # 288 dpi = 4 pixel / pont
            png = Path(tmp) / f"{slug}"
            subprocess.run(["pdftocairo", "-png", "-singlefile", "-r", str(72 * k), "-f", str(page), "-l", str(page),
                            "-x", str(x * k), "-y", str(y * k), "-W", str(w * k), "-H", str(h * k),
                            str(atlas_pdf), str(png)], check=True)
            ras = Image.open(f"{png}.png").convert("RGB")
            px, (rw, rh) = ras.load(), ras.size
            bg = (242, 246, 247)
            ink = [(xx, yy) for yy in range(0, rh, 2) for xx in range(0, rw, 2)
                   if sum((a - b) ** 2 for a, b in zip(px[xx, yy], bg)) > 60 ** 2]
            pad = 7
            bx0 = max(0, min(p[0] for p in ink) / k - pad)
            by0 = max(0, min(p[1] for p in ink) / k - pad)
            bx1 = min(cx2 - cx, max(p[0] for p in ink) / k + pad)
            by1 = min(cy2 - cy, max(p[1] for p in ink) / k + pad)
            vb = f"{cx + bx0:.2f} {cy + by0:.2f} {bx1 - bx0:.2f} {by1 - by0:.2f}"
            svg = re.sub(r'width="[^"]+" height="[^"]+" viewBox="[^"]+"',
                         f'viewBox="{vb}" preserveAspectRatio="xMidYMid meet"', svg, count=1)
            for old, new in RECOLOR.items():
                svg = svg.replace(old, new)
            svg = svg.replace(f'id="clip-0"', f'id="clip-{slug}"').replace("url(#clip-0)", f"url(#clip-{slug})")
            (FIG / f"{slug}.svg").write_text(svg)

print("fotók:", len(list(PHOTO.glob('*.jpg'))), " ábrák:", len(list(FIG.glob('*.svg'))))
