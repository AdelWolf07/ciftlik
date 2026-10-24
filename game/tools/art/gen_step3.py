"""Adım 3 görselleri: palet, ilk 3 ürünün büyüme kareleri, tarla karoları.
Çalıştır: python3 game/tools/art/gen_step3.py  (rastgelelik yok, çıktı hep aynı)
"""
import json, os
from PIL import Image

ROOT = os.path.join(os.path.dirname(__file__), "..", "..")
ASSETS = os.path.join(ROOT, "assets")
S = 16

PALETTE = {
    "outline": "#2b1d14",
    "soil": "#8b5a2b", "soilDark": "#6b4220", "soilLight": "#a8723a",
    "grass": "#6aa84f", "grassDark": "#4c8a3a", "grassLight": "#86c264",
    "leaf": "#3f9b3a", "leafLight": "#7bc74d", "leafDark": "#2d6e2f",
    "carrot": "#e67e22", "carrotLight": "#f5a54a", "carrotDark": "#b85c12",
    "tomato": "#e74c3c", "tomatoLight": "#ff8f7d", "tomatoDark": "#a8281f",
    "potato": "#c9a66b", "potatoLight": "#e3c791", "potatoDark": "#8f6f3f",
    "flower": "#f4f1de",
}
RGB = {k: tuple(int(v[i:i + 2], 16) for i in (1, 3, 5)) + (255,) for k, v in PALETTE.items()}


def blank():
    return Image.new("RGBA", (S, S), (0, 0, 0, 0))


def blob(img, cx, cy, rx, ry, base):
    """Dolgulu elips + 1px kontur, ışık sol üstten (base: palet öneki)."""
    px = img.load()
    mask = {(x, y) for y in range(S) for x in range(S)
            if ((x + .5 - cx) / rx) ** 2 + ((y + .5 - cy) / ry) ** 2 <= 1}
    for x, y in mask:
        d = (x - cx) / rx + (y - cy) / ry
        px[x, y] = RGB[base + "Light"] if d < -.7 else RGB[base + "Dark"] if d > .7 else RGB[base]
    for x, y in mask:
        for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if (nx, ny) not in mask and 0 <= nx < S and 0 <= ny < S:
                px[nx, ny] = RGB["outline"]


def stem(img, x, y0, y1):
    px = img.load()
    for y in range(y0, y1 + 1):
        px[x, y] = RGB["leafDark"]


def sprout():
    i = blank(); stem(i, 8, 10, 13)
    blob(i, 6, 9, 2, 1.5, "leaf"); blob(i, 10, 9, 2, 1.5, "leaf")
    return i


def young():
    i = blank(); stem(i, 8, 8, 13)
    blob(i, 5.5, 8, 3, 2, "leaf"); blob(i, 10.5, 8, 3, 2, "leaf"); blob(i, 8, 5.5, 2, 2.5, "leaf")
    return i


def bush(i, dy=0):
    blob(i, 5, 10 + dy, 3.5, 3, "leaf"); blob(i, 11, 10 + dy, 3.5, 3, "leaf"); blob(i, 8, 7 + dy, 4, 3.5, "leaf")


def carrot(stage):
    i = blank()
    if stage == 2:
        bush(i, 1)
        px = i.load(); px[7, 12] = px[8, 12] = RGB["carrot"]
    else:
        blob(i, 5, 5, 2.5, 3, "leaf"); blob(i, 11, 5, 2.5, 3, "leaf"); blob(i, 8, 4, 2.5, 3.5, "leaf")
        px = i.load()
        for y in range(8, 15):  # havuç gövdesi, aşağı doğru daralır
            w = max(1, 4 - (y - 8) // 2)
            for x in range(8 - w, 8 + w):
                px[x, y] = RGB["carrotLight"] if x < 8 - w + 1 and w > 1 else RGB["carrotDark"] if x >= 8 + w - 1 and w > 1 else RGB["carrot"]
            for x in (8 - w - 1, 8 + w):
                px[x, y] = RGB["outline"]
        for x in range(4, 12):
            px[x, 7] = RGB["outline"] if px[x, 7][3] == 0 else px[x, 7]
        px[7, 15] = px[8, 15] = RGB["outline"]
    return i


def tomato(stage):
    i = blank(); bush(i)
    if stage == 2:
        px = i.load()
        for p in ((6, 11), (10, 9), (8, 12)):
            px[p] = RGB["leafLight"]
    else:
        for cx, cy in ((5.5, 11.5), (10.5, 10.5), (8, 7.5)):
            blob(i, cx, cy, 2.4, 2.4, "tomato")
    return i


def potato(stage):
    i = blank(); bush(i, -1 if stage == 3 else 0)
    px = i.load()
    if stage == 2:
        px[7, 8] = px[10, 9] = RGB["flower"]
    else:
        px[7, 5] = px[10, 6] = px[5, 7] = RGB["flower"]
        for cx, cy in ((5, 13.5), (8.5, 14), (12, 13.5)):
            blob(i, cx, cy, 2.2, 1.6, "potato")
    return i


def tiles():
    t = Image.new("RGBA", (S * 3, S), (0, 0, 0, 0)); px = t.load()
    # 0 toprak, 1 çimen, 2 toprak (sürülmüş, hasat bitti vurgusu için hafif farklı)
    for tx in range(3):
        base, dark, light = ("soil", "soilDark", "soilLight") if tx != 1 else ("grass", "grassDark", "grassLight")
        for y in range(S):
            for x in range(S):
                px[tx * S + x, y] = RGB[base]
        specks = [(2, 3), (9, 2), (13, 6), (5, 9), (11, 12), (3, 14), (14, 14)]
        for k, (x, y) in enumerate(specks):
            px[tx * S + x, y] = RGB[dark if k % 2 == 0 else light]
        if tx != 1:
            for x in range(S):
                px[tx * S + x, S - 1] = RGB["soilDark"]
            if tx == 2:
                for x in range(1, S, 3):
                    px[tx * S + x, 5] = px[tx * S + x, 10] = RGB["soilDark"]
    return t


def main():
    os.makedirs(ASSETS, exist_ok=True)
    with open(os.path.join(ASSETS, "palette.json"), "w") as f:
        json.dump(PALETTE, f, indent=2); f.write("\n")
    crops = ["carrot", "tomato", "potato"]
    makers = {"carrot": carrot, "tomato": tomato, "potato": potato}
    sheet = Image.new("RGBA", (S * 4, S * len(crops)), (0, 0, 0, 0))
    for r, c in enumerate(crops):
        frames = [sprout(), young(), makers[c](2), makers[c](3)]
        for k, fr in enumerate(frames):
            sheet.paste(fr, (k * S, r * S))
    sheet.save(os.path.join(ASSETS, "crops.png"))
    tiles().save(os.path.join(ASSETS, "tiles.png"))
    manifest = {
        "crops": {"file": "crops.png", "frameSize": S, "frames": 4, "rows": crops,
                  "description": "Satır = ürün (carrot, tomato, potato), sütun = büyüme: 0 filiz, 1 genç, 2 büyük, 3 olgun"},
        "tiles": {"file": "tiles.png", "frameSize": S, "frames": 3,
                  "description": "Kare 0 toprak, 1 çimen, 2 sürülmüş toprak"},
    }
    with open(os.path.join(ASSETS, "manifest.json"), "w") as f:
        json.dump(manifest, f, indent=2, ensure_ascii=False); f.write("\n")
    # önizleme (x8, kontrol için; repoya girmez)
    prev = os.environ.get("ART_PREVIEW")
    if prev:
        w = Image.new("RGBA", (S * 4, S * 3 + S), (255, 255, 255, 255))
        w.alpha_composite(tiles(), (0, S * 3))
        for r in range(3):
            for k in range(4):
                w.alpha_composite(tiles().crop((0, 0, S, S)), (k * S, r * S))
        w.alpha_composite(sheet, (0, 0))
        w.resize((w.width * 8, w.height * 8), Image.NEAREST).save(prev)


if __name__ == "__main__":
    main()
