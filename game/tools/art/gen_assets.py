"""Oyun görselleri: palet, ürünlerin büyüme kareleri, tarla karoları.
Çalıştır: python3 game/tools/art/gen_assets.py  (rastgelelik yok, çıktı hep aynı)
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
    "corn": "#f4d03f", "cornLight": "#fbe88a", "cornDark": "#b8941c",
    "pumpkin": "#e8731a", "pumpkinLight": "#f59a4a", "pumpkinDark": "#a8480f",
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


def strawberry(stage):
    i = blank(); bush(i, 1)
    px = i.load()
    if stage == 2:
        px[6, 9] = px[10, 10] = px[8, 12] = RGB["flower"]
    else:
        for cx, cy in ((4.5, 12.5), (8, 13), (11.5, 12.5), (7, 9.5)):
            blob(i, cx, cy, 1.7, 1.9, "tomato")
        for p in ((4, 12), (8, 12), (11, 12), (7, 9)):
            px[p] = RGB["flower"]
    return i


def corn(stage):
    i = blank(); stem(i, 8, 3, 14); stem(i, 7, 3, 14)
    blob(i, 4.5, 9, 3, 1.4, "leaf"); blob(i, 11.5, 7, 3, 1.4, "leaf"); blob(i, 4.5, 5, 2.6, 1.3, "leaf")
    px = i.load()
    if stage == 2:
        px[7, 2] = px[8, 2] = RGB["cornDark"]
    else:
        blob(i, 11, 10, 1.8, 3.2, "corn")
        blob(i, 5, 11, 1.8, 3.2, "corn")
        px[7, 2] = px[8, 2] = px[7, 1] = RGB["corn"]
    return i


def pumpkin(stage):
    i = blank()
    if stage == 2:
        bush(i, 1)
        px = i.load(); px[7, 12] = px[8, 12] = RGB["pumpkin"]
    else:
        blob(i, 4, 9, 3, 2.2, "leaf"); blob(i, 12, 9, 3, 2.2, "leaf")
        blob(i, 8, 11, 6, 4, "pumpkin")
        px = i.load()
        for x in (6, 10):
            for y in range(8, 14):
                px[x, y] = RGB["pumpkinDark"]
        px[8, 6] = px[8, 7] = RGB["leafDark"]; px[9, 6] = RGB["outline"]
    return i


def apple(stage):
    i = blank()
    px = i.load()
    for y in range(8, 15):
        px[7, y] = px[8, y] = RGB["potatoDark"]
    blob(i, 8, 6, 6, 4.5, "leaf")
    if stage == 3:
        for cx, cy in ((5, 7), (11, 6), (8, 9)):
            blob(i, cx, cy, 1.6, 1.6, "tomato")
    else:
        px[5, 5] = px[10, 4] = px[8, 8] = RGB["flower"]
    return i


def item_fire_tomato():
    i = blank(); blob(i, 8, 9, 5.5, 5, "tomato"); px = i.load()
    for p in ((7, 3), (8, 3), (9, 3), (8, 4)):
        px[p] = RGB["leaf"]
    for p in ((8, 7), (7, 9), (9, 9), (8, 11), (8, 10)):  # alev işareti
        px[p] = RGB["corn"]
    px[8, 9] = RGB["cornLight"]
    return i


def item_golden_potato():
    i = blank(); blob(i, 8, 9, 6, 4.5, "corn"); px = i.load()
    for p in ((5, 10), (9, 11), (11, 9), (7, 8)):
        px[p] = RGB["cornDark"]
    for p in ((4, 6), (12, 5), (11, 12)):  # parıltı
        px[p] = RGB["flower"]
    return i


def item_sweet_apple():
    i = blank(); blob(i, 8, 9.5, 5.5, 5, "tomato"); px = i.load()
    for y in range(2, 5):
        px[8, y] = RGB["potatoDark"]
    px[9, 3] = px[10, 3] = px[10, 2] = RGB["leaf"]
    for p in ((5, 7), (5, 8), (11, 10), (7, 12)):  # şeker serpintisi
        px[p] = RGB["flower"]
    return i


def item_royal_pumpkin():
    i = blank(); blob(i, 8, 10, 6, 4.5, "pumpkin"); px = i.load()
    for x in (6, 10):
        for y in range(7, 14):
            px[x, y] = RGB["pumpkinDark"]
    for x in range(5, 12):  # taç
        px[x, 5] = RGB["corn"]
    for x in (5, 8, 11):
        px[x, 4] = px[x, 3] = RGB["corn"]
    px[8, 2] = RGB["cornLight"]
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
    crops = ["carrot", "tomato", "potato", "strawberry", "corn", "pumpkin", "apple"]
    makers = {"carrot": carrot, "tomato": tomato, "potato": potato,
              "strawberry": strawberry, "corn": corn, "pumpkin": pumpkin, "apple": apple}
    sheet = Image.new("RGBA", (S * 4, S * len(crops)), (0, 0, 0, 0))
    for r, c in enumerate(crops):
        frames = [sprout(), young(), makers[c](2), makers[c](3)]
        for k, fr in enumerate(frames):
            sheet.paste(fr, (k * S, r * S))
    sheet.save(os.path.join(ASSETS, "crops.png"))
    tiles().save(os.path.join(ASSETS, "tiles.png"))
    evolved = ["fire_tomato", "golden_potato", "sweet_apple", "royal_pumpkin"]
    item_makers = [item_fire_tomato, item_golden_potato, item_sweet_apple, item_royal_pumpkin]
    items = Image.new("RGBA", (S, S * len(evolved)), (0, 0, 0, 0))
    for r, mk in enumerate(item_makers):
        items.paste(mk(), (0, r * S))
    items.save(os.path.join(ASSETS, "items.png"))
    manifest = {
        "crops": {"file": "crops.png", "frameSize": S, "frames": 4, "rows": crops,
                  "description": "Satır = ürün (rows sırası), sütun = büyüme: 0 filiz, 1 genç, 2 büyük, 3 olgun"},
        "items": {"file": "items.png", "frameSize": S, "frames": 1, "rows": evolved,
                  "description": "Satır = evrimleşmiş ürün (rows sırası), tek kare"},
        "tiles": {"file": "tiles.png", "frameSize": S, "frames": 3,
                  "description": "Kare 0 toprak, 1 çimen, 2 sürülmüş toprak"},
    }
    with open(os.path.join(ASSETS, "manifest.json"), "w") as f:
        json.dump(manifest, f, indent=2, ensure_ascii=False); f.write("\n")
    # önizleme (x8, kontrol için; repoya girmez)
    prev = os.environ.get("ART_PREVIEW")
    if prev:
        w = Image.new("RGBA", (S * 4, S * len(crops) + S), (255, 255, 255, 255))
        w.alpha_composite(tiles(), (0, S * len(crops)))
        for r in range(len(crops)):
            for k in range(4):
                w.alpha_composite(tiles().crop((0, 0, S, S)), (k * S, r * S))
        w.alpha_composite(sheet, (0, 0))
        w.resize((w.width * 8, w.height * 8), Image.NEAREST).save(prev)


if __name__ == "__main__":
    main()
