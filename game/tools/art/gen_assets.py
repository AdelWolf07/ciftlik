"""Oyun görselleri: palet, ürünlerin büyüme kareleri, tarla karoları.
Çalıştır: python3 game/tools/art/gen_assets.py  (rastgelelik yok, çıktı hep aynı)
"""
import json, os
from PIL import Image, ImageDraw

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
    "springGrass": "#7fcf68", "springGrassLight": "#a2e08a", "springGrassDark": "#5fae4c",
    "summerGrass": "#559e3f", "summerGrassLight": "#6fb757", "summerGrassDark": "#3f7f30",
    "autumnGrass": "#b89b4a", "autumnGrassLight": "#d0b560", "autumnGrassDark": "#8f7634",
    "snow": "#f2f7fa", "snowShade": "#c5d8e6", "ice": "#8fc1e3",
    "pink": "#f6a5c0", "pinkLight": "#ffd1e0", "pinkDark": "#c95b83",
    "skin": "#f2c9a0", "skinDark": "#d49a6a", "shirt": "#3f6fb5", "shirtLight": "#6b97d6", "shirtDark": "#2b4d85",
    "wood": "#a8723a", "woodLight": "#c9955a", "woodDark": "#6b4220",
    "magic": "#8e5bd6", "magicLight": "#b794f0", "magicDark": "#5b3a99",
    "corn": "#f4d03f", "cornLight": "#fbe88a", "cornDark": "#b8941c",
    "water": "#2f6fa8", "waterLight": "#5b9bd5", "waterDark": "#1f4f7f",
    "egg": "#f3ead2", "eggDark": "#cfc3a0", "silver": "#9fb4c7", "silverDark": "#6f8499",
    "gold": "#ffc107", "goldDark": "#c78f00", "red": "#b23a2e", "redDark": "#7f2a22",
    "pumpkin": "#e8731a", "pumpkinLight": "#f59a4a", "pumpkinDark": "#a8480f",
    # T55: yeni balıklar, geç oyun ürünleri ve tüccar
    "lavender": "#9575cd", "lavenderLight": "#c3b1e8", "lavenderDark": "#5e3f9e",
    "saffron": "#ef6c00", "saffronLight": "#ffb74d", "saffronDark": "#a84a00",
    "dragon": "#e91e63", "dragonLight": "#ff80ab", "dragonDark": "#a0124a",
    "teal": "#7fb2a6", "tealDark": "#4e8176", "pike": "#6b8e4e", "pikeDark": "#456b30",
    "salmon": "#f08a6b", "salmonDark": "#b9553a", "eel": "#5c5c7a", "eelDark": "#383852", "smoke": "#b8b0a8",
    "canvas": "#e8dcc0", "canvasBlue": "#3f6fb5",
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


def young_for(crop):
    """2. kare (genç): ortak filiz gövdesine ürüne özel işaret eklenir; bir bakışta ayırt edilsin."""
    i = young(); px = i.load()
    if crop == "carrot":
        for p in ((7, 13), (8, 13), (6, 14)):
            px[p] = RGB["carrot"]
        px[9, 14] = RGB["carrotDark"]
    elif crop == "tomato":
        for p in ((4, 8), (11, 8), (8, 4)):
            px[p] = RGB["tomato"]
        px[8, 5] = RGB["tomatoLight"]
    elif crop == "potato":
        for p in ((4, 7), (11, 8), (8, 4)):
            px[p] = RGB["magicLight"]
    elif crop == "strawberry":
        for p in ((5, 7), (11, 7), (8, 4)):
            px[p] = RGB["flower"]; px[p[0], p[1] + 1] = RGB["pinkLight"]
    elif crop == "corn":
        i = blank(); stem(i, 8, 3, 13); stem(i, 7, 3, 13)
        blob(i, 4.5, 9, 3, 1.4, "leaf"); blob(i, 11.5, 7, 3, 1.4, "leaf")
        px = i.load(); px[7, 2] = px[8, 2] = RGB["corn"]
    elif crop == "pumpkin":
        for x in (2, 3, 12, 13):
            px[x, 12] = RGB["leafDark"]
        px[1, 11] = px[14, 11] = RGB["pumpkin"]; px[1, 12] = px[14, 12] = RGB["pumpkinDark"]
    elif crop == "apple":
        i = blank(); px = i.load()
        for y in range(8, 15):
            px[7, y] = px[8, y] = RGB["potatoDark"]
        blob(i, 8, 6, 3.5, 3, "leaf")
    elif crop == "cabbage":  # geniş, katmanlı açık yeşil yapraklar
        i = blank(); blob(i, 8, 11, 5.5, 3, "leaf"); blob(i, 8, 9.5, 3.5, 2.5, "leaf")
        px = i.load(); px[8, 8] = px[8, 9] = RGB["leafLight"]
    elif crop == "pepper":  # küçük çalı + beyaz çiçek ve kırmızı nokta
        px[5, 7] = px[10, 7] = RGB["egg"]; px[8, 4] = RGB["red"]; px[8, 5] = RGB["redDark"]
    elif crop == "melon":  # yatay sürünen asma ve sarı çiçek
        i = blank(); px = i.load()
        for x in range(2, 14):
            px[x, 12] = RGB["leafDark"]
        blob(i, 4, 11, 2.2, 1.5, "leaf"); blob(i, 11, 11, 2.2, 1.5, "leaf"); blob(i, 8, 9, 2, 1.5, "leaf")
        px[8, 6] = px[7, 7] = px[9, 7] = RGB["corn"]
    elif crop == "lavender":  # ince dikey saplar ve mor uç
        i = blank(); px = i.load()
        for x in (5, 8, 11):
            for y in range(6, 14):
                px[x, y] = RGB["leaf"]
            px[x, 5] = RGB["lavenderLight"]
        blob(i, 8, 13, 5, 1.6, "leaf")
    elif crop == "saffron":  # çimen gibi dar yapraklar ve küçük mor tomurcuk
        i = blank(); px = i.load()
        for x, y0 in ((4, 8), (6, 6), (9, 7), (11, 9)):
            for y in range(y0, 14):
                px[x, y] = RGB["leafLight"]
        px[7, 10] = px[8, 10] = RGB["lavender"]
    elif crop == "dragonfruit":  # küçük kaktüs gövdesi ve pembe tomurcuk
        i = blank(); px = i.load()
        for y in range(6, 14):
            px[7, y] = px[8, y] = RGB["leaf"]
        px[7, 5] = px[8, 5] = RGB["leafLight"]; px[4, 9] = px[11, 8] = RGB["dragonLight"]
    elif crop == "grape":  # çit direği ve asma
        i = blank(); px = i.load()
        for y in range(3, 15):
            px[3, y] = px[12, y] = RGB["woodDark"]
        for x in range(3, 13):
            px[x, 3] = RGB["wood"]
        blob(i, 6, 7, 2.5, 2, "leaf"); blob(i, 10, 9, 2.5, 2, "leaf")
        px[8, 5] = RGB["leafDark"]; px[8, 4] = RGB["leafDark"]
    return i


def bush(i, dy=0):
    blob(i, 5, 10 + dy, 3.5, 3, "leaf"); blob(i, 11, 10 + dy, 3.5, 3, "leaf"); blob(i, 8, 7 + dy, 4, 3.5, "leaf")


def carrot(stage):
    i = blank()
    if stage == 2:
        bush(i, 1)
        px = i.load()
        for x in range(6, 10):  # toprağın üstünde turuncu omuz
            px[x, 12] = RGB["carrot"]
        px[6, 12] = RGB["carrotLight"]; px[9, 12] = RGB["carrotDark"]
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
        for cx, cy in ((5.5, 11.5), (10.5, 10.5), (8, 7.5)):  # henüz yeşil küçük domatesler
            blob(i, cx, cy, 1.5, 1.5, "leaf")
        px = i.load()
        for p in ((5, 11), (10, 10), (8, 7)):
            px[p] = RGB["leafLight"]
    else:
        for cx, cy in ((5.5, 11.5), (10.5, 10.5), (8, 7.5)):
            blob(i, cx, cy, 2.4, 2.4, "tomato")
    return i


def potato(stage):
    i = blank(); bush(i, -1 if stage == 3 else 0)
    px = i.load()
    if stage == 2:
        for p in ((7, 8), (10, 9), (5, 10)):  # mor patates çiçekleri
            px[p] = RGB["magicLight"]; px[p[0] + 1, p[1]] = RGB["magic"]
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
        blob(i, 8, 12, 2.6, 1.8, "pumpkin")  # yeşil yapraklar arasında küçük turuncu kabak
        px = i.load()
        for x in (3, 4, 12, 13):
            px[x, 12] = RGB["leafDark"]
        px[2, 11] = px[13, 11] = RGB["pumpkinLight"]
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
        px[4, 6] = px[11, 5] = px[7, 9] = RGB["pinkLight"]
    return i


def cabbage(stage):
    i = blank()
    blob(i, 4, 11, 3.5, 2.5, "leaf"); blob(i, 12, 11, 3.5, 2.5, "leaf")
    if stage == 2:
        blob(i, 8, 10, 4.5, 3.8, "leaf")
    else:
        blob(i, 8, 9.5, 6.5, 5.5, "leaf")
        px = i.load()
        for p in ((8, 6), (8, 7), (7, 8), (9, 8), (6, 10), (10, 10), (8, 11), (8, 12)):  # yaprak damarları
            px[p] = RGB["leafLight"]
        px[6, 7] = px[10, 7] = RGB["leafLight"]
    return i


def pepper(stage):
    i = blank(); bush(i, 1)
    px = i.load()
    if stage == 2:
        px[6, 9] = px[10, 10] = px[8, 6] = RGB["egg"]
        px[6, 10] = px[10, 11] = RGB["eggDark"]
    else:
        for cx, cy in ((5, 12), (11, 11.5), (8, 13)):
            blob(i, cx, cy, 1.6, 2.8, "tomato")
            px[int(cx), int(cy) - 3] = RGB["leaf"]
    return i


def melon(stage):
    i = blank(); px = i.load()
    for x in range(1, 15):
        px[x, 13] = RGB["leafDark"]
    blob(i, 3, 10, 2.5, 2, "leaf"); blob(i, 13, 10, 2.5, 2, "leaf")
    if stage == 2:
        blob(i, 8, 11, 3, 2.6, "leaf")
        px = i.load(); px[8, 7] = px[7, 8] = px[9, 8] = RGB["corn"]
    else:
        blob(i, 8, 10, 6.5, 5, "leaf")
        px = i.load()
        for x in (5, 8, 11):  # koyu şeritler
            for y in range(6, 14):
                if px[x, y][3] and px[x, y] != RGB["outline"]:
                    px[x, y] = RGB["leafDark"]
        px[6, 7] = px[7, 7] = RGB["leafLight"]
    return i


def grape(stage):
    i = blank(); px = i.load()
    for y in range(3, 15):
        px[2, y] = px[13, y] = RGB["woodDark"]
    for x in range(2, 14):
        px[x, 3] = RGB["wood"]
    blob(i, 5, 6, 3, 2, "leaf"); blob(i, 11, 6, 3, 2, "leaf"); blob(i, 8, 5, 2, 1.5, "leaf")
    if stage == 2:
        for p in ((5, 9), (6, 10), (10, 9), (11, 10), (8, 8)):
            px[p] = RGB["leafLight"]
    else:
        for cx, cy in ((5.5, 11), (10.5, 11)):  # mor salkımlar
            blob(i, cx, cy, 2.4, 3.2, "magic")
        blob(i, 8, 12, 2.2, 2.6, "magic")
        px = i.load(); px[5, 9] = px[10, 9] = px[8, 10] = RGB["magicLight"]
    return i


def item_pickle():
    i = blank(); px = i.load()
    rect(i, 5, 5, 10, 14, "silver"); rect(i, 6, 6, 9, 13, "leafLight")
    rect(i, 5, 3, 10, 4, "woodLight")
    for p in ((7, 8), (8, 11), (6, 12), (9, 9)):
        px[p] = RGB["leaf"]
    px[6, 6] = px[6, 7] = RGB["snow"]
    return outline(i)


def item_hot_sauce():
    i = blank(); px = i.load()
    rect(i, 5, 7, 10, 14, "red"); rect(i, 5, 7, 5, 14, "tomatoLight"); rect(i, 10, 7, 10, 14, "redDark")
    rect(i, 7, 3, 8, 6, "silver"); rect(i, 6, 2, 9, 3, "silverDark")
    rect(i, 6, 9, 9, 12, "egg")
    px[7, 10] = px[8, 11] = RGB["red"]; px[8, 10] = RGB["corn"]
    return outline(i)


def plate(i, y0, y1, body, dark):
    """Yassı tabak/tepsi: elips + alt gölge, konturlu."""
    d = ImageDraw.Draw(i); d.ellipse([1, y0, 14, y1], fill=RGB[dark]); d.ellipse([1, y0, 14, y1 - 1], fill=RGB[body])
    return i


def item_meze():
    i = blank(); plate(i, 8, 14, "egg", "eggDark")
    px = i.load()
    for cx, cy, c in ((5, 10, "tomato"), (8, 9, "leaf"), (11, 10, "corn"), (6.5, 12, "magic"), (10, 12, "carrot")):
        blob(i, cx, cy, 1.6, 1.4, c)
    return outline(i)


def item_melon_juice():
    i = blank(); px = i.load()
    rect(i, 4, 5, 11, 14, "water"); rect(i, 5, 7, 10, 13, "pink"); rect(i, 5, 7, 6, 13, "pinkLight")
    rect(i, 11, 3, 12, 9, "red"); px[12, 3] = RGB["redDark"]
    blob(i, 4, 5, 2.2, 1.8, "leaf"); px[4, 5] = RGB["pink"]
    return outline(i)


def item_feast():
    i = blank(); plate(i, 9, 15, "silver", "silverDark")
    blob(i, 8, 8, 4, 3, "potato"); px = i.load()
    px[7, 6] = px[9, 7] = RGB["potatoLight"]
    for cx, cy, c in ((3.5, 10.5, "tomato"), (12.5, 10.5, "corn"), (5.5, 12.5, "leaf"), (10.5, 12.5, "magic")):
        blob(i, cx, cy, 1.5, 1.3, c)
    return outline(i)


def item_wine():
    i = blank(); px = i.load()
    rect(i, 5, 7, 10, 14, "magicDark"); rect(i, 5, 7, 6, 14, "magic"); rect(i, 6, 3, 9, 6, "magicDark")
    rect(i, 7, 1, 8, 2, "wood")
    rect(i, 6, 9, 9, 12, "egg"); px[7, 10] = px[8, 11] = RGB["magicDark"]
    return outline(i)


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


SEASON_IDS = ["spring", "summer", "autumn", "winter"]


def season_tiles():
    """Satır 0: mevsimlik zemin, satır 1: mevsimlik tarla toprağı; sütunlar SEASON_IDS sırası."""
    t = Image.new("RGBA", (S * 4, S * 5), (0, 0, 0, 0)); px = t.load()
    specks = [(2, 3), (9, 2), (13, 6), (5, 9), (11, 12), (3, 14), (14, 14), (7, 6), (12, 1)]
    grass = {
        "spring": ("springGrass", "springGrassDark", "springGrassLight"),
        "summer": ("summerGrass", "summerGrassDark", "summerGrassLight"),
        "autumn": ("autumnGrass", "autumnGrassDark", "autumnGrassLight"),
        "winter": ("snow", "snowShade", "ice"),
    }
    for col, sid in enumerate(SEASON_IDS):
        base, dark, light = grass[sid]
        for y in range(S):
            for x in range(S):
                px[col * S + x, y] = RGB[base]
        for k, (x, y) in enumerate(specks):
            px[col * S + x, y] = RGB[dark if k % 2 == 0 else light]
        deco = {"spring": [((4, 5), "flower"), ((12, 10), "pink"), ((8, 13), "flower")],
                "summer": [((6, 4), "summerGrassLight"), ((13, 12), "summerGrassLight")],
                "autumn": [((5, 6), "carrot"), ((11, 4), "pumpkinDark"), ((9, 11), "carrotDark"), ((2, 12), "carrot")],
                "winter": [((6, 7), "snow"), ((10, 13), "snowShade")]}[sid]
        for (x, y), c in deco:
            px[col * S + x, y] = RGB[c]
        # tarla toprağı
        for y in range(S):
            for x in range(S):
                px[col * S + x, S + y] = RGB["soil"]
        # T58: çim varyasyonları (satır 2-4): aynı zemin rengi, farklı benek/yama düzeni; döşeme tekrarı belli olmaz
        for v, pts in enumerate([
            [((1, 2), dark), ((2, 2), dark), ((10, 5), light), ((11, 5), light), ((6, 12), dark), ((7, 12), dark), ((13, 13), light), ((4, 7), light)],
            [((3, 3), light), ((4, 3), light), ((3, 4), light), ((11, 9), dark), ((12, 9), dark), ((11, 10), dark), ((7, 14), light), ((14, 2), dark)],
            [((8, 1), dark), ((8, 2), dark), ((2, 10), light), ((3, 10), light), ((13, 7), dark), ((12, 8), dark), ((13, 8), dark), ((6, 6), light), ((10, 14), dark)],
        ]):
            for y in range(S):
                for x in range(S):
                    px[col * S + x, (2 + v) * S + y] = RGB[base]
            for (x, y), c in pts:
                px[col * S + x, (2 + v) * S + y] = RGB[c]
            if sid == "spring" and v == 1:
                px[col * S + 9, (2 + v) * S + 3] = RGB["flower"]
        for k, (x, y) in enumerate(specks):
            px[col * S + x, S + y] = RGB["soilDark" if k % 2 == 0 else "soilLight"]
        for x in range(S):
            px[col * S + x, S + S - 1] = RGB["soilDark"]
        if sid == "autumn":
            for x, y in ((3, 4), (10, 9), (6, 13)):
                px[col * S + x, S + y] = RGB["carrotDark"]
        if sid == "winter":  # kırağı
            for x in range(S):
                px[col * S + x, S] = RGB["snow"]
                if x % 3 != 1:
                    px[col * S + x, S + 1] = RGB["snowShade"]
            for x, y in ((4, 8), (11, 11)):
                px[col * S + x, S + y] = RGB["snowShade"]
    return t


def outline(img):
    """Şekillerin dışına 1 piksel koyu kontur ekle."""
    px = img.load(); add = []
    for y in range(S):
        for x in range(S):
            if px[x, y][3] == 0 and any(0 <= x + dx < S and 0 <= y + dy < S and px[x + dx, y + dy][3] > 0
                                        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                add.append((x, y))
    for p in add:
        px[p] = RGB["outline"]
    return img


def poly(img, pts, color):
    ImageDraw.Draw(img).polygon(pts, fill=RGB[color])


def icon_coin():
    i = blank(); blob(i, 8, 8, 5.5, 5.5, "corn"); px = i.load()
    for y in range(5, 11):
        px[8, y] = RGB["cornDark"]
    px[7, 5] = px[9, 10] = RGB["cornDark"]
    return i


def icon_star():
    i = blank()
    pts = [(8, 1.5), (10, 6), (14.5, 6.3), (11, 9.5), (12.3, 14), (8, 11.5), (3.7, 14), (5, 9.5), (1.5, 6.3), (6, 6)]
    poly(i, pts, "corn")
    px = i.load()
    for p in ((7, 5), (8, 4), (6, 7)):
        px[p] = RGB["cornLight"]
    return outline(i)


def icon_bag():
    i = blank(); blob(i, 8, 10, 5, 4.5, "potato"); px = i.load()
    for x in range(6, 10):
        px[x, 4] = px[x, 5] = RGB["potatoDark"]
    px[5, 3] = px[10, 3] = RGB["potatoDark"]
    px[7, 9] = px[8, 9] = px[8, 10] = px[8, 11] = px[7, 11] = RGB["corn"]
    return i


def icon_merge():
    i = blank()
    poly(i, [(8, 0.5), (9.5, 6.5), (15.5, 8), (9.5, 9.5), (8, 15.5), (6.5, 9.5), (0.5, 8), (6.5, 6.5)], "magicLight")
    poly(i, [(8, 3), (9, 7), (13, 8), (9, 9), (8, 13), (7, 9), (3, 8), (7, 7)], "magic")
    px = i.load(); px[8, 8] = RGB["flower"]; px[2, 2] = px[13, 13] = px[13, 2] = RGB["magicLight"]
    return outline(i)


def icon_farmer():
    """Çiftçi: hasır şapkalı baş ve omuzda orak."""
    i = blank(); px = i.load()
    rect(i, 5, 2, 10, 3, "corn"); rect(i, 3, 4, 12, 4, "cornDark")        # şapka
    rect(i, 5, 5, 10, 9, "skin"); rect(i, 5, 9, 10, 9, "skinDark")
    px[6, 6] = px[9, 6] = RGB["outline"]; px[7, 8] = px[8, 8] = RGB["skinDark"]
    rect(i, 3, 10, 12, 15, "shirt"); rect(i, 3, 10, 3, 15, "shirtLight"); rect(i, 12, 10, 12, 15, "shirtDark")
    rect(i, 6, 10, 9, 12, "woodDark")                                       # tulum askısı
    return outline(i)


def icon_seller():
    """Satıcı: kırmızı kasketli baş ve elde altın para."""
    i = blank(); px = i.load()
    rect(i, 4, 2, 10, 3, "red"); rect(i, 4, 4, 12, 4, "redDark")           # kasket
    rect(i, 5, 5, 10, 9, "skin"); rect(i, 5, 9, 10, 9, "skinDark")
    px[6, 6] = px[9, 6] = RGB["outline"]; px[7, 8] = px[8, 8] = RGB["skinDark"]
    rect(i, 2, 10, 9, 15, "carrot"); rect(i, 2, 10, 2, 15, "carrotLight"); rect(i, 9, 10, 9, 15, "carrotDark")
    blob(i, 12, 12, 2.5, 2.5, "corn"); px[12, 11] = px[12, 13] = RGB["cornDark"]
    return outline(i)


def icon_planter():
    """Ekici: yeşil eldiven (kolsuz bluz) ve elinde filiz."""
    i = blank(); px = i.load()
    rect(i, 4, 2, 9, 3, "leafDark"); rect(i, 3, 4, 10, 4, "leafDark")      # yeşil bere
    rect(i, 4, 5, 9, 9, "skin"); rect(i, 4, 9, 9, 9, "skinDark")
    px[5, 6] = px[8, 6] = RGB["outline"]; px[6, 8] = px[7, 8] = RGB["skinDark"]
    rect(i, 2, 10, 9, 15, "leaf"); rect(i, 2, 10, 2, 15, "leafLight"); rect(i, 9, 10, 9, 15, "leafDark")
    rect(i, 12, 9, 12, 13, "leafDark"); rect(i, 10, 7, 11, 8, "leafLight"); rect(i, 13, 7, 14, 8, "leaf")  # filiz
    rect(i, 11, 14, 14, 15, "soil")
    return outline(i)


SKILL_COLORS = {"w": "flower", "s": "snowShade", "g": "leafLight", "G": "leaf", "D": "leafDark", "k": "wood", "K": "woodDark", "y": "corn",
                "Y": "cornDark", "p": "pink", "P": "pinkDark", "c": "carrot", "C": "carrotDark", "i": "ice", "m": "magic", "M": "magicLight",
                "v": "silver", "V": "silverDark", "d": "soil", "e": "tomato", "b": "waterLight", "B": "water",
                "E": "egg", "o": "eggDark", "r": "red", "a": "gold", "A": "goldDark"}
SKILL_ART = {  # 6x6 renkli siluetler (SKILL_COLORS harfleri); 8x8'e kontur eklenerek çizilir
    "core": ["..yy..", ".yyyy.", "yywwyy", "yywwyy", ".yyYY.", "..YY.."],
    "growth": ["g....g", "gG..Gg", ".GggG.", "..GG..", "..GG..", "dddddd"],
    "harvest": ["..vvv.", ".v..vV", ".v...V", "k.....", "k.....", "K....."],
    "sell": [".yyyy.", "yyYYyY", "yYyyYY", "yYyyYY", "yyYYYY", ".YYYY."],
    "plot": ["..cc..", "..cc..", "cccccc", ".cccc.", "..cc..", "dddddd"],
    "flower": ["..pp..", ".pppp.", "ppyypp", ".pppp.", "..GG..", "..GG.."],
    "leaf": ["...ccc", "..cccc", ".ccccC", "ccccC.", "cCC...", "K....."],
    "snow": ["..ii..", "i.ii.i", ".iiii.", ".iiii.", "i.ii.i", "..ii.."],
    "cauldron": ["m....m", "KKKKKK", "KmMMmK", "KKKKKK", ".KKKK.", ".K..K."],
    "double": ["mm..mm", "mM..Mm", "..mm..", "..mm..", "mM..Mm", "mm..mm"],
    "boot": ["kk....", "kk....", "kk....", "kkkkk.", "kkkkkk", "KKKKKK"],
    "bag": [".k..k.", "..kk..", ".kkkk.", "kkyykk", "kkyykk", ".kkkk."],
    # T107: yeni yetenek dalları (hayvan, bahçe, şans, dinlenme) ve etkiler için
    "hen": ["..rr..", ".EEE..", "EEEEEy", "EEEEE.", ".EEEo.", "..yy.."],
    "egg": ["..EE..", ".EEEE.", "EEEEEE", "EEEEEo", ".EEEo.", "..oo.."],
    "apple": ["...G..", ".eeGe.", "eeeeee", "eeeeee", ".eeee.", "..ee.."],
    "orders": ["kkkkk.", "kEEEk.", "kEyEk.", "kEEEk.", "kEEEk.", "kkkkk."],
    "goldstar": ["..aa..", "aaaaaa", ".aaaa.", ".aaaa.", "aa..aa", "a....a"],
    "moon": [".MMM..", "MM....", "MM....", "MM....", ".MMM..", "...MMM"],
}
SKILL_ICON_NAMES = list(SKILL_ART)


def skill_icon(name):
    i = Image.new("RGBA", (8, 8), (0, 0, 0, 0)); px = i.load()
    for y, row in enumerate(SKILL_ART[name]):
        for x, ch in enumerate(row):
            if ch != ".":
                px[x + 1, y + 1] = RGB[SKILL_COLORS[ch]]
    add = [(x, y) for y in range(8) for x in range(8) if px[x, y][3] == 0 and any(
        0 <= x + dx < 8 and 0 <= y + dy < 8 and px[x + dx, y + dy][3] > 0 for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))]
    for q in add:
        px[q] = RGB["outline"]
    return i


def icon_lock():
    """Kilit: gümüş gövde, anahtar deliği, üstte kanca (mevsim dışı ürün)."""
    i = blank(); px = i.load()
    rect(i, 5, 2, 10, 3, "silver"); rect(i, 5, 4, 6, 6, "silver"); rect(i, 9, 4, 10, 6, "silver")
    rect(i, 3, 7, 12, 14, "gold"); rect(i, 3, 7, 12, 8, "corn"); rect(i, 3, 14, 12, 14, "goldDark")
    rect(i, 7, 10, 8, 12, "outline")
    return outline(i)


def deco_tree(crown, light, dark, snow=False):
    i = blank(); d = ImageDraw.Draw(i)
    rect(i, 7, 10, 8, 14, "woodDark"); rect(i, 7, 10, 7, 14, "wood")
    d.ellipse([1, 0, 14, 11], fill=RGB[crown])
    d.ellipse([3, 1, 8, 5], fill=RGB[light]); rect(i, 4, 9, 11, 10, dark)
    if snow:
        rect(i, 4, 1, 10, 2, "snow"); rect(i, 3, 3, 5, 3, "snow"); rect(i, 9, 4, 12, 4, "snowShade")
    return outline(i)


def deco_bush():
    i = blank(); d = ImageDraw.Draw(i)
    d.ellipse([1, 7, 14, 14], fill=RGB["leaf"]); d.ellipse([3, 8, 7, 11], fill=RGB["leafLight"]); rect(i, 3, 13, 12, 13, "leafDark")
    i.load()[10, 9] = RGB["tomato"]; i.load()[6, 12] = RGB["tomato"]
    return outline(i)


def deco_fence():
    i = blank()
    rect(i, 0, 6, 15, 7, "woodLight"); rect(i, 0, 11, 15, 12, "woodLight"); rect(i, 0, 7, 15, 7, "wood"); rect(i, 0, 12, 15, 12, "wood")
    for x in (1, 11):
        rect(i, x, 4, x + 2, 14, "wood"); rect(i, x, 4, x, 14, "woodLight"); rect(i, x + 2, 4, x + 2, 14, "woodDark")
    return outline(i)


def deco_tuft():
    i = blank(); px = i.load()
    for x, y in ((5, 9), (5, 10), (6, 8), (6, 9), (6, 10), (8, 7), (8, 8), (8, 9), (8, 10), (10, 9), (10, 10), (11, 8)):
        px[x, y] = RGB["leafLight"] if y < 9 else RGB["leaf"]
    return i


def deco_flower():
    i = blank(); px = i.load()
    for (cx, cy, c) in ((5, 6, "flower"), (10, 10, "pink"), (11, 5, "corn")):
        for dx, dy in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1)):
            px[cx + dx, cy + dy] = RGB[c]
        px[cx, cy] = RGB["corn"] if c != "corn" else RGB["red"]
    return i


def deco_stone():
    i = blank(); d = ImageDraw.Draw(i)
    d.ellipse([4, 8, 11, 13], fill=RGB["silver"]); rect(i, 5, 12, 10, 12, "silverDark"); rect(i, 5, 9, 7, 9, "flower")
    return outline(i)


def deco_path():
    i = blank(); d = ImageDraw.Draw(i); d.rectangle([0, 0, 15, 15], fill=RGB["potato"]); px = i.load()
    for x, y in ((2, 3), (9, 2), (13, 7), (5, 10), (11, 13), (1, 14)):
        px[x, y] = RGB["potatoDark"]
    for x, y in ((6, 5), (12, 11), (3, 7), (8, 14)):
        px[x, y] = RGB["potatoLight"]
    return i


def hen_frame(pose="stand"):
    """Tavuk: sağa bakar; beyaz gövde, kırmızı ibik, sarı gaga ve bacaklar. pose: stand, walk (adım), peck0/peck1 (yemleme: baş yere iner)."""
    i = blank(); d = ImageDraw.Draw(i)
    dy = 1 if pose == "walk" else 0
    d.ellipse([3, 6 + dy, 11, 12 + dy], fill=RGB["flower"]); rect(i, 3, 8 + dy, 5, 9 + dy, "eggDark")
    px = i.load()
    if pose.startswith("peck"):
        down = 1 if pose == "peck1" else 0
        d.ellipse([9, 6 + down * 2, 13, 10 + down * 2], fill=RGB["flower"]); rect(i, 10, 5 + down * 2, 12, 5 + down * 2, "red")
        px[13, 9 + down * 2] = RGB["corn"]; px[14, 10 + down * 2] = RGB["corn"]; px[11, 8 + down * 2] = RGB["outline"]
        rect(i, 6, 13, 6, 14, "corn"); rect(i, 9, 13, 9, 14, "corn")
        if down: px[14, 13] = px[13, 14] = RGB["cornLight"]                       # yenen tane
    else:
        d.ellipse([9, 3 + dy, 13, 7 + dy], fill=RGB["flower"]); rect(i, 10, 2 + dy, 12, 2 + dy, "red"); px[13, 5 + dy] = RGB["corn"]; px[14, 5 + dy] = RGB["corn"]
        px[11, 4 + dy] = RGB["outline"]
        if pose == "walk": rect(i, 5, 13, 5, 14, "corn"); rect(i, 4, 14, 4, 14, "corn"); rect(i, 10, 13, 10, 14, "corn"); rect(i, 11, 14, 11, 14, "corn")
        else: rect(i, 6, 13, 6, 14, "corn"); rect(i, 9, 13, 9, 14, "corn")
    return outline(i)


def deco_hen():
    return hen_frame("stand")


def icon_fisher():
    """Balıkçı: mavi şapkalı baş, elinde gümüş balık."""
    i = blank(); px = i.load()
    rect(i, 4, 2, 9, 3, "waterDark"); rect(i, 3, 4, 10, 4, "water")        # şapka
    rect(i, 4, 5, 9, 9, "skin"); rect(i, 4, 9, 9, 9, "skinDark")
    px[5, 6] = px[8, 6] = RGB["outline"]; px[6, 8] = px[7, 8] = RGB["skinDark"]
    rect(i, 2, 10, 9, 15, "waterLight"); rect(i, 2, 10, 2, 15, "flower"); rect(i, 9, 10, 9, 15, "water")
    ImageDraw.Draw(i).ellipse([10, 9, 15, 12], fill=RGB["silver"]); rect(i, 15, 8, 15, 13, "silverDark"); px[11, 10] = RGB["outline"]
    return outline(i)


def icon_trophy():
    """Kupa: altın kadeh, iki kulp, ayak."""
    i = blank(); d = ImageDraw.Draw(i)
    d.rectangle([4, 2, 11, 8], fill=RGB["gold"]); d.ellipse([4, 5, 11, 11], fill=RGB["gold"])
    rect(i, 5, 3, 6, 6, "corn"); rect(i, 10, 5, 10, 8, "goldDark")
    rect(i, 2, 3, 3, 4, "goldDark"); rect(i, 12, 3, 13, 4, "goldDark"); rect(i, 2, 5, 2, 6, "goldDark"); rect(i, 13, 5, 13, 6, "goldDark")
    rect(i, 7, 11, 8, 12, "goldDark"); rect(i, 5, 13, 10, 14, "wood"); rect(i, 5, 13, 10, 13, "woodLight")
    return outline(i)


def icon_rain():
    """Yağmur: gri-mavi bulut ve düşen damlalar."""
    i = blank(); d = ImageDraw.Draw(i)
    d.ellipse([2, 3, 9, 9], fill=RGB["silver"]); d.ellipse([6, 1, 13, 8], fill=RGB["silver"]); rect(i, 3, 6, 12, 9, "silver")
    rect(i, 3, 9, 12, 9, "silverDark")
    for x, y in ((4, 11), (7, 12), (10, 11), (5, 14), (9, 14)):
        rect(i, x, y, x, y + 1, "waterLight")
    return outline(i)


def icon_drought():
    """Kuraklık: kavurucu güneş ve çatlak toprak."""
    i = blank(); d = ImageDraw.Draw(i)
    d.ellipse([4, 1, 11, 8], fill=RGB["corn"]); d.ellipse([5, 2, 9, 5], fill=RGB["cornLight"])
    for x, y in ((7, 0), (2, 4), (13, 4), (3, 1), (12, 1)):
        i.load()[x, y] = RGB["gold"]
    rect(i, 1, 10, 14, 14, "soilLight"); rect(i, 1, 14, 14, 14, "soil")
    for x, y in ((4, 10), (5, 11), (4, 12), (9, 10), (10, 11), (9, 12), (10, 13)):
        i.load()[x, y] = RGB["soilDark"]
    return outline(i)


def icon_frost():
    """Don: buz mavisi kar tanesi."""
    i = blank(); px = i.load()
    rect(i, 7, 1, 8, 14, "ice"); rect(i, 1, 7, 14, 8, "ice")
    for k in range(1, 6):
        for (x, y) in ((7 - k, 7 - k), (8 + k, 7 - k), (7 - k, 8 + k), (8 + k, 8 + k)):
            if 0 <= x < 16 and 0 <= y < 16:
                px[x, y] = RGB["ice"]
    rect(i, 6, 6, 9, 9, "snow"); px[7, 1] = px[8, 1] = px[7, 14] = px[8, 14] = RGB["snow"]
    return outline(i)


def icon_storm():
    """Fırtına: koyu bulut ve sarı şimşek."""
    i = blank(); d = ImageDraw.Draw(i)
    d.ellipse([2, 2, 9, 8], fill=RGB["silverDark"]); d.ellipse([6, 1, 13, 7], fill=RGB["silverDark"]); rect(i, 3, 5, 12, 8, "silverDark")
    rect(i, 4, 3, 11, 5, "silver")
    poly(i, [(8, 7), (5, 11), (8, 11), (6, 15), (11, 10), (8, 10)], "cornLight")
    i.load()[7, 11] = RGB["gold"]; i.load()[8, 9] = RGB["gold"]
    return outline(i)


def icon_hail():
    """Dolu: soğuk bulut ve düşen iri buz taneleri."""
    i = blank(); d = ImageDraw.Draw(i)
    d.ellipse([2, 2, 9, 8], fill=RGB["silver"]); d.ellipse([6, 1, 13, 7], fill=RGB["silver"]); rect(i, 3, 5, 12, 8, "silver")
    rect(i, 3, 7, 12, 8, "silverDark")
    for x, y in ((3, 10), (8, 10), (11, 11), (5, 13), (10, 14)):
        rect(i, x, y, x + 1, y + 1, "ice"); i.load()[x, y] = RGB["snow"]
    return outline(i)


def icon_cover():
    """Örtü önlemi: tarla üzerinde kavisli koruma brandası."""
    i = blank(); d = ImageDraw.Draw(i)
    rect(i, 1, 12, 14, 14, "soil"); rect(i, 2, 12, 13, 12, "soilLight")
    d.pieslice([1, 4, 14, 18], 180, 360, fill=RGB["snow"])
    d.arc([1, 4, 14, 18], 180, 360, fill=RGB["ice"])
    rect(i, 4, 8, 11, 11, "ice"); rect(i, 5, 9, 10, 11, "snow")
    rect(i, 2, 10, 2, 13, "woodDark"); rect(i, 13, 10, 13, 13, "woodDark")
    return outline(i)


def icon_scarecrow():
    """Korkuluk önlemi: hasır şapkalı, açık kollu korkuluk."""
    i = blank()
    rect(i, 7, 6, 8, 14, "woodDark")
    rect(i, 2, 7, 13, 8, "wood"); rect(i, 4, 7, 11, 11, "red"); rect(i, 5, 8, 10, 10, "carrot")
    rect(i, 6, 4, 9, 6, "cornLight")
    rect(i, 4, 3, 11, 3, "cornDark"); rect(i, 5, 1, 10, 2, "corn")
    return outline(i)


def icon_well():
    """Sulama kuyusu önlemi: taş gövde, mavi su ve ahşap çatı."""
    i = blank()
    poly(i, [(2, 6), (8, 1), (13, 6)], "wood"); rect(i, 3, 5, 12, 5, "woodDark")
    rect(i, 3, 6, 4, 9, "woodDark"); rect(i, 11, 6, 12, 9, "woodDark")
    rect(i, 7, 5, 8, 9, "silverDark")
    rect(i, 3, 9, 12, 14, "silver"); rect(i, 3, 13, 12, 14, "silverDark")
    rect(i, 5, 9, 10, 10, "waterLight"); rect(i, 6, 10, 9, 10, "ice")
    return outline(i)


def icon_greenhouse():
    """Sera: cam çatılı küçük ev, içinde yeşil fide."""
    i = blank(); d = ImageDraw.Draw(i)
    rect(i, 2, 7, 13, 14, "waterLight"); rect(i, 3, 8, 12, 13, "snow")
    poly(i, [(1, 7), (8, 1), (14, 7)], "ice")
    for x in (5, 8, 11):
        rect(i, x, 3, x, 14, "silverDark")
    rect(i, 2, 14, 13, 14, "silverDark"); rect(i, 2, 7, 13, 7, "silverDark")
    rect(i, 6, 10, 7, 13, "leaf"); rect(i, 9, 11, 10, 13, "leafLight")
    return outline(i)


def icon_seed():
    """Altın Tohum: parlayan altın tohum."""
    i = blank(); d = ImageDraw.Draw(i)
    d.ellipse([4, 3, 11, 13], fill=RGB["gold"]); rect(i, 6, 4, 7, 7, "corn"); rect(i, 10, 8, 10, 12, "goldDark"); rect(i, 7, 12, 9, 12, "goldDark")
    rect(i, 7, 1, 8, 2, "leaf")
    for x, y in ((2, 4), (13, 5), (12, 12), (3, 11)):
        i.load()[x, y] = RGB["flower"]
    return outline(i)


def icon_fertilizer():
    """Gübre Fabrikası: bağlı çuval ve filiz."""
    i = blank()
    rect(i, 4, 6, 12, 14, "woodLight"); rect(i, 4, 6, 12, 7, "wood"); rect(i, 11, 8, 12, 14, "woodDark")
    rect(i, 6, 4, 10, 5, "woodLight"); rect(i, 7, 3, 9, 3, "woodDark")
    rect(i, 7, 9, 9, 11, "leaf"); rect(i, 8, 8, 8, 8, "leafLight")
    return outline(i)


def icon_stall():
    """Pazar Tezgâhı: çizgili tente ve tezgâh."""
    i = blank()
    for k, x in enumerate(range(2, 14, 2)):
        rect(i, x, 3, x + 1, 6, "red" if k % 2 == 0 else "snow")
    rect(i, 2, 7, 13, 7, "redDark")
    rect(i, 3, 8, 3, 13, "woodDark"); rect(i, 12, 8, 12, 13, "woodDark")
    rect(i, 3, 10, 12, 11, "wood"); rect(i, 3, 10, 12, 10, "woodLight")
    rect(i, 5, 8, 6, 9, "tomato"); rect(i, 8, 8, 9, 9, "carrot")
    return outline(i)


def icon_training():
    """Yardımcı Eğitimi: mezuniyet şapkası."""
    i = blank()
    poly(i, [(8, 3), (15, 7), (8, 11), (1, 7)], "shirt")
    rect(i, 4, 9, 11, 12, "shirtDark"); rect(i, 5, 9, 10, 10, "shirt")
    rect(i, 13, 8, 13, 13, "gold"); rect(i, 12, 13, 14, 14, "goldDark")
    return outline(i)


def icon_orders():
    """Sipariş panosu: tahta, kâğıt, satırlar ve altın."""
    i = blank()
    rect(i, 3, 2, 12, 14, "woodDark"); rect(i, 4, 3, 11, 13, "wood")
    rect(i, 4, 4, 11, 13, "egg"); rect(i, 4, 13, 11, 13, "eggDark")
    for y in (6, 8, 10):
        rect(i, 5, y, 8 if y < 10 else 7, y, "silverDark")
    rect(i, 6, 1, 9, 2, "silver"); rect(i, 7, 1, 8, 1, "silverDark")
    rect(i, 10, 10, 12, 12, "gold"); rect(i, 11, 11, 11, 11, "goldDark")
    return outline(i)


def icon_coord():
    """Koordinatör: mor kasketli baş, elinde kâğıt tahta ve altın onay işareti."""
    i = blank(); px = i.load()
    rect(i, 4, 2, 10, 3, "magicLight"); rect(i, 3, 4, 12, 4, "magicDark")  # kasket
    rect(i, 5, 5, 10, 9, "skin"); rect(i, 5, 9, 10, 9, "skinDark")
    px[6, 6] = px[9, 6] = RGB["outline"]; px[7, 8] = px[8, 8] = RGB["skinDark"]
    rect(i, 2, 10, 9, 15, "magic"); rect(i, 2, 10, 2, 15, "magicLight"); rect(i, 9, 10, 9, 15, "magicDark")
    rect(i, 10, 8, 14, 14, "woodDark"); rect(i, 11, 9, 13, 13, "egg"); rect(i, 11, 13, 13, 13, "eggDark")  # kâğıt tahta
    px[11, 11] = px[12, 12] = px[13, 10] = RGB["gold"]
    return outline(i)


def item_milk():
    """Süt şişesi: beyaz süt, mavi kapak ve etiket."""
    i = blank(); px = i.load()
    rect(i, 5, 6, 10, 14, "snow"); rect(i, 5, 6, 5, 14, "egg"); rect(i, 10, 6, 10, 14, "snowShade")
    rect(i, 6, 3, 9, 5, "snow"); rect(i, 6, 2, 9, 2, "waterLight")
    rect(i, 6, 9, 9, 11, "waterLight"); px[7, 10] = px[8, 10] = RGB["water"]
    return outline(i)


def item_cheese():
    """Peynir dilimi: sarı kama, üst yüzü açık, delikler."""
    i = blank(); px = i.load()
    poly(i, [(2, 12), (13, 12), (13, 6), (2, 9)], "corn")
    rect(i, 2, 9, 13, 9, "cornLight"); rect(i, 2, 12, 13, 12, "cornDark"); rect(i, 13, 6, 13, 12, "cornDark")
    for p in ((5, 10), (9, 11), (11, 8), (4, 11)):
        px[p] = RGB["cornDark"]
    return outline(i)


def item_fruit(kind):
    """Bahçe meyveleri: elma, armut, kiraz, şeftali (palet renkleriyle)."""
    i = blank(); px = i.load()
    if kind == "apple":
        blob(i, 8, 9, 5, 4.7, "tomato"); px[8, 3] = px[8, 4] = RGB["woodDark"]; rect(i, 9, 2, 11, 3, "leaf")
    elif kind == "pear":
        blob(i, 8, 11, 4.5, 3.8, "springGrass"); blob(i, 8, 6.5, 3, 3.2, "springGrass"); px[8, 2] = px[8, 3] = RGB["woodDark"]; px[10, 3] = RGB["leaf"]
    elif kind == "cherry":
        blob(i, 5, 11, 3, 3, "tomato"); blob(i, 11, 11, 3, 3, "tomato"); px[4, 10] = px[10, 10] = RGB["pinkLight"]
        for p in ((5, 8), (6, 6), (7, 4), (8, 3), (11, 8), (10, 6), (9, 4)):
            px[p] = RGB["leafDark"]
        rect(i, 8, 2, 10, 3, "leaf")
    else:  # peach
        blob(i, 8, 9, 5, 4.7, "pink"); rect(i, 8, 5, 8, 12, "pinkDark"); px[8, 3] = RGB["woodDark"]; rect(i, 9, 2, 11, 3, "leaf")
    return i if kind == "cherry" else outline(i)


def orchard_tree(kind, stage):
    """Bahçe ağacı (16x16): 0 fidan, 1 genç, 2 olgun (meyvesiz), 3 meyveli. Tür: apple, pear, cherry, peach."""
    i = blank(); px = i.load(); d = ImageDraw.Draw(i)
    crown = {"apple": ("leaf", "leafLight"), "pear": ("leafLight", "grassLight"), "cherry": ("leafDark", "leaf"), "peach": ("grassDark", "leafLight")}[kind]
    fruit = {"apple": "tomato", "pear": "corn", "cherry": "redDark", "peach": "pink"}[kind]
    if stage == 0:
        rect(i, 8, 9, 8, 14, "woodDark"); blob(i, 6, 8, 2, 1.5, "leaf"); blob(i, 10, 7, 2, 1.5, "leaf")
        return i
    if stage == 1:
        rect(i, 7, 8, 8, 14, "woodDark"); rect(i, 7, 8, 7, 14, "wood")
        d.ellipse([3, 2, 12, 9], fill=RGB[crown[0]]); d.ellipse([4, 3, 7, 5], fill=RGB[crown[1]])
        return outline(i)
    rect(i, 7, 9, 8, 14, "woodDark"); rect(i, 7, 9, 7, 14, "wood")
    d.ellipse([1, 0, 14, 10], fill=RGB[crown[0]]); d.ellipse([3, 1, 8, 5], fill=RGB[crown[1]]); rect(i, 4, 9, 11, 9, "leafDark")
    if stage == 2:
        for p in ((5, 4), (10, 3), (8, 6)):
            px[p] = RGB["flower"]
        return outline(i)
    for p in ((4, 5), (10, 3), (8, 7), (11, 6), (6, 2)):  # meyveler: 2 px'lik nokta + parlak vurgu
        px[p] = RGB[fruit]; px[p[0] + 1, p[1]] = RGB[fruit]; px[p[0], p[1] + 1] = RGB[fruit]
    px[4, 5] = px[10, 3] = px[8, 7] = RGB["snow"]
    return outline(i)


def icon_gear():
    """Ayarlar dişlisi: gri dişli, ortada delik."""
    i = blank(); px = i.load(); d = ImageDraw.Draw(i)
    for x, y in ((7, 1), (7, 12), (1, 7), (12, 7), (3, 3), (11, 3), (3, 11), (11, 11)):
        rect(i, x, y, x + 2, y + 2, "silverDark")
    d.ellipse([3, 3, 12, 12], fill=RGB["silver"]); d.ellipse([5, 5, 10, 10], fill=RGB["silverDark"]); rect(i, 7, 7, 8, 8, "snowShade")
    rect(i, 4, 5, 5, 6, "snow")
    return outline(i)


def icon_festival():
    """Festival rozeti: renkli bayrak dizisi ve altın yıldız."""
    i = blank(); px = i.load()
    rect(i, 1, 3, 14, 3, "woodDark")
    for x0, c in ((2, "tomato"), (6, "corn"), (10, "waterLight")):
        poly(i, [(x0, 4), (x0 + 3, 4), (x0 + 1, 8)], c)
    blob(i, 8, 12, 3, 3, "corn"); px[8, 10] = px[8, 14] = px[6, 12] = px[10, 12] = RGB["cornLight"]
    return outline(i)


def icon_sound(on):
    """Hoparlör: gövde ve koni; açıkta ses dalgaları, kapalıda kırmızı çarpı."""
    i = blank(); px = i.load()
    rect(i, 2, 6, 4, 9, "silver"); rect(i, 5, 4, 6, 11, "silver"); rect(i, 7, 2, 8, 13, "silver"); rect(i, 2, 9, 4, 9, "silverDark"); rect(i, 7, 12, 8, 13, "silverDark")
    if on:
        for x, y0, y1 in ((10, 6, 9), (12, 4, 11), (14, 2, 13)):
            rect(i, x, y0, x, y1, "gold")
    else:
        for k in range(5):
            px[10 + k, 4 + k * 2 if k < 4 else 12] = RGB["red"]; px[14 - k, 4 + k * 2 if k < 4 else 12] = RGB["red"]
    return outline(i)


def icon_spring():
    i = blank()
    for cx, cy in ((8, 4.5), (11.5, 7.5), (10, 11.5), (6, 11.5), (4.5, 7.5)):
        blob(i, cx, cy, 2.2, 2.2, "pink")
    blob(i, 8, 8, 1.8, 1.8, "corn")
    return i


def icon_summer():
    i = blank(); px = i.load()
    for dx, dy in ((0, -1), (0, 1), (1, 0), (-1, 0), (1, 1), (-1, -1), (1, -1), (-1, 1)):
        for k in (6, 7):
            x, y = int(8 + dx * k), int(8 + dy * k)
            if 0 <= x < S and 0 <= y < S:
                px[x, y] = RGB["corn"]
    blob(i, 8, 8, 4.5, 4.5, "corn")
    return outline(i)


def icon_autumn():
    i = blank()
    blob(i, 8, 8, 4, 5.5, "pumpkin"); px = i.load()
    for y in range(3, 14):
        px[8, y] = RGB["pumpkinDark"]
    for x, y in ((6, 6), (10, 6), (6, 9), (10, 9)):
        px[x, y] = RGB["pumpkinDark"]
    px[8, 14] = px[8, 15] = RGB["potatoDark"]
    return i


def icon_winter():
    i = blank(); px = i.load()
    for k in range(-6, 7):
        px[8 + k, 8] = px[8, 8 + k] = px[8 + k, 8 + k] = px[8 + k, 8 - k] = RGB["snow"]
    for x, y in ((8, 2), (8, 14), (2, 8), (14, 8)):
        px[x, y] = RGB["ice"]
    blob_px = [(7, 7), (9, 7), (7, 9), (9, 9)]
    for p in blob_px:
        px[p] = RGB["ice"]
    return outline(i)


def rect(img, x0, y0, x1, y1, color):
    px = img.load()
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            px[x, y] = RGB[color]


def player_frame(step):
    """Çiftçi karakter: step 0 duruş, 1 adım (bacaklar açık). Sağa bakar; oyun sola çevirir."""
    i = blank()
    rect(i, 5, 2, 10, 3, "corn"); rect(i, 4, 4, 11, 4, "cornDark")   # hasır şapka
    rect(i, 6, 5, 9, 8, "skin"); px = i.load(); px[9, 6] = RGB["outline"]  # yüz, göz
    px[6, 8] = px[7, 8] = RGB["skinDark"]
    rect(i, 5, 9, 10, 12, "shirt"); rect(i, 5, 9, 5, 12, "shirtLight"); rect(i, 10, 9, 10, 12, "shirtDark")
    rect(i, 3, 9, 4, 11, "skin"); rect(i, 11, 9, 12, 11, "skin")      # kollar
    rect(i, 6, 11, 9, 12, "woodDark")                                  # kemer/tulum
    if step == 0:
        rect(i, 6, 13, 7, 15, "woodDark"); rect(i, 8, 13, 9, 15, "woodDark")
    else:
        rect(i, 5, 13, 6, 14, "woodDark"); rect(i, 9, 13, 10, 15, "woodDark"); rect(i, 4, 15, 6, 15, "woodDark")
    return outline(i)


# T56: hareketli karakterler. Satır = rol (CHAR_ROLES), sütun = CHAR_FRAMES sırası. Hepsi sağa bakar (yan kareler); oyun sola çevirir.
CHAR_ROLES = {  # şapka, siperlik, gövde (orta, açık, koyu), alt
    "farmer": ("corn", "cornDark", ("shirt", "shirtLight", "shirtDark"), "potatoDark"),
    "planter": ("leafDark", "leafDark", ("leaf", "leafLight", "leafDark"), "potatoDark"),
    "seller": ("red", "redDark", ("carrot", "carrotLight", "carrotDark"), "potatoDark"),
    "fisher": ("waterDark", "water", ("waterLight", "flower", "water"), "potatoDark"),
    "coord": ("magicLight", "magicDark", ("magic", "magicLight", "magicDark"), "potatoDark"),
    "trader": ("canvasBlue", "shirtDark", ("saffron", "saffronLight", "saffronDark"), "woodDark"),  # T55: gezgin tüccar (mavi şapka, turuncu önlük)
}
CHAR_FRAMES = ["down0", "down1", "down2", "down3", "up0", "up1", "up2", "up3", "side0", "side1", "side2", "side3",
               "dig0", "dig1", "pull0", "pull1", "give0", "give1", "fish0", "fish1"]


def person(role, kind, n):
    """Karakter karesi. kind: down/up/side (yürüme, n 0-3: 0 ve 2 adım, 1 ve 3 geçiş), dig (eğilip kazma), pull (çekip kaldırma), give (uzatma), fish (olta)."""
    hat, brim, (sh, shl, shd), low = CHAR_ROLES[role]
    i = blank(); px = i.load()
    walk = kind in ("down", "up", "side")
    passing = walk and n in (1, 3)
    by = -1 if passing else 0                                   # geçişte gövde bir piksel yükselir
    lean = 1 if kind == "dig" else 0                            # eğilirken baş ve gövde öne/aşağı
    hy = 2 + by + lean
    rect(i, 5, hy, 10, hy + 1, hat); rect(i, 4, hy + 2, 11, hy + 2, brim)       # şapka
    if kind == "up":
        rect(i, 6, hy + 3, 9, hy + 6, "woodDark")                                 # ense (saç)
    else:
        rect(i, 6, hy + 3, 9, hy + 6, "skin")
        if kind == "down":
            px[6, hy + 4] = px[9, hy + 4] = RGB["outline"]; px[7, hy + 6] = px[8, hy + 6] = RGB["skinDark"]
        else:
            px[9, hy + 4] = RGB["outline"]; px[6, hy + 6] = px[7, hy + 6] = RGB["skinDark"]
    ty = 9 + by + lean
    rect(i, 5, ty, 10, ty + 3, sh); rect(i, 5, ty, 5, ty + 3, shl); rect(i, 10, ty, 10, ty + 3, shd)
    rect(i, 5, ty + 3, 10, ty + 3, "woodDark")                                    # kemer
    if kind == "up":
        px[7, ty] = px[8, ty + 1] = RGB["woodDark"]                              # askı çaprazı
    # kollar: yürürken ters sallanır, eylemde role göre
    a = n % 2 == 0
    if kind in ("down", "up"):
        ay = ty + (0 if passing else 1)
        rect(i, 3, ay + (1 if (n == 0) else 0), 4, ay + 2 + (1 if n == 0 else 0), "skin"); rect(i, 11, ay + (1 if n == 2 else 0), 12, ay + 2 + (1 if n == 2 else 0), "skin")
    elif kind == "side":
        rect(i, 7, ty + (0 if n == 0 else 1), 8, ty + 2 + (1 if n == 0 else 0), "skin") if not passing else rect(i, 7, ty + 1, 8, ty + 3, "skin")
        rect(i, 9 if n != 2 else 8, ty + 1, 10 if n != 2 else 9, ty + 3, "skinDark")        # uzak kol (gövdeye yakın, koyu)
    elif kind == "dig":
        rect(i, 10, ty + 1, 11, ty + 2, "skin"); rect(i, 11, ty + 2, 12, 12 + n, "skin")
        if n: rect(i, 12, 14, 14, 14, "soilLight"); px[13, 13] = RGB["corn"]
        else: px[13, 13] = RGB["soilDark"]
    elif kind == "pull":
        if n == 0:
            rect(i, 11, ty - 5, 12, ty + 1, "skin"); rect(i, 11, ty - 8, 13, ty - 6, "leafLight"); rect(i, 12, ty - 6, 12, ty - 6, "leaf")   # kolu kaldırıp ürünü çeker
        else:
            rect(i, 11, ty + 1, 12, ty + 3, "skin"); rect(i, 12, ty + 3, 14, ty + 5, "carrot"); px[13, ty + 2] = RGB["leafLight"]; px[14, ty + 2] = RGB["leaf"]
    elif kind == "give":
        rect(i, 11, ty + 1, 13, ty + 2, "skin")
        if n == 0:
            rect(i, 14, ty, 15, ty + 1, "corn"); px[14, ty] = RGB["cornLight"]   # elde para / yem
        else:
            rect(i, 11, ty + 1, 12, ty + 3, "skin"); px[14, ty + 2] = px[15, ty + 3] = px[13, ty + 4] = RGB["cornLight"]    # saçılan taneler
    elif kind == "fish":
        rect(i, 11, ty + 1, 12, ty + 2, "skin")
        if n == 0:
            for k in range(5): px[12 + min(k, 3), ty - k] = RGB["woodLight"]; 
            px[15, ty - 4] = RGB["silverDark"]
        else:
            for k in range(5): px[12 + min(k, 3), ty + k - 1] = RGB["woodLight"]
            px[15, ty + 5] = RGB["silverDark"]
    # bacaklar
    ly = 13 if not passing else 12
    if lean:
        rect(i, 6, ly + 1, 7, 15, low); rect(i, 8, ly + 1, 9, 15, low)
    elif kind in ("down", "up"):
        if passing:
            rect(i, 6, 12, 7, 15, low); rect(i, 8, 12, 9, 15, low)
        else:
            rect(i, 6, 13, 7, 15 if n == 0 else 14, low); rect(i, 8, 13, 9, 14 if n == 0 else 15, low)
    elif kind == "side":
        if passing:
            rect(i, 6, 12, 8, 14, low); rect(i, 7, 15, 9, 15, low) if n == 1 else rect(i, 5, 15, 7, 15, low)
        else:
            near, far = (9, 4) if n == 0 else (4, 9)
            rect(i, far, 13, far + 1, 14, "outline"); rect(i, far - 1 if far < 8 else far, 15, far + 1 if far < 8 else far + 2, 15, "outline")
            rect(i, near, 13, near + 1, 14, low); rect(i, near if near > 8 else near - 1, 15, near + 2 if near > 8 else near + 1, 15, low)
    else:
        rect(i, 6, 13, 7, 15, low); rect(i, 8, 13, 9, 15, low)
    return outline(i)


def chars_sheet():
    sheet = Image.new("RGBA", (S * len(CHAR_FRAMES), S * len(CHAR_ROLES)), (0, 0, 0, 0))
    for r, role in enumerate(CHAR_ROLES):
        for c, name in enumerate(CHAR_FRAMES):
            kind, n = name[:-1], int(name[-1])
            sheet.paste(person(role, kind, n), (c * S, r * S))
    return sheet



# T60: tarla içi yoğun bitki sırası için küçük bitkiler. Büyük kareden otomatik indirgenir (renkler aynı paletten, yeni ürün satırı otomatik gelir).
# "sq": 8x8 (iki kat küçük, sıra sıra dikilir); "tall": 8x16 (yalnız yatayda yarıya iner; mısır, üzüm, elma gibi uzun bitkiler); diğer ürünler (kabak, kavun, lahana) yayılan bitki: büyük kare kullanılır
MINI_KIND = {"carrot": "sq", "tomato": "sq", "potato": "sq", "strawberry": "sq", "pepper": "sq", "corn": "tall", "grape": "tall", "apple": "tall",
             "pumpkin": "big", "melon": "big", "cabbage": "big", "lavender": "tall", "saffron": "sq", "dragonfruit": "big"}


def mini_plant(cell, tall):
    from collections import Counter
    out = Image.new("RGBA", (8, 16 if tall else 8), (0, 0, 0, 0)); px = cell.load(); o = out.load(); ol = RGB["outline"][:3]
    for y in range(16 if tall else 8):
        for x in range(8):
            blk = [(2 * x, y), (2 * x + 1, y)] if tall else [(2 * x, 2 * y), (2 * x + 1, 2 * y), (2 * x, 2 * y + 1), (2 * x + 1, 2 * y + 1)]
            cols = [px[a, b][:3] for a, b in blk if px[a, b][3] > 0]
            if len(cols) < (1 if tall else 2):
                continue
            non = [c for c in cols if c != ol]
            c = Counter(non).most_common(1)[0][0] if non else ol
            if non and not tall and len(non) <= 1 and len(cols) - len(non) >= 2:
                c = ol                                                   # çoğu kontur: kontur kalır
            o[x, y] = c + (255,)
    return out


def minis_sheet(crops_img, crops):
    sheet = Image.new("RGBA", (64, 16 * len(crops)), (0, 0, 0, 0))
    for r in range(len(crops)):
        for st in range(4):
            cell = crops_img.crop((st * S, r * S, st * S + S, r * S + S))
            sheet.paste(mini_plant(cell, False), (st * 8, r * 16)); sheet.paste(mini_plant(cell, True), (32 + st * 8, r * 16))
    return sheet


def tile_cobble():
    """Taş döşeme patika karosu (yan yana döşenebilir): gri taşlar, açık orta, koyu derz."""
    i = blank(); d = ImageDraw.Draw(i); d.rectangle([0, 0, 15, 15], fill=RGB["silverDark"])
    rows = [(0, 3, [(0, 5), (6, 10), (11, 15)]), (4, 7, [(0, 2), (3, 8), (9, 13), (14, 15)]), (8, 11, [(0, 5), (6, 10), (11, 15)]), (12, 15, [(0, 2), (3, 8), (9, 13), (14, 15)])]
    for y0, y1, cells in rows:
        for x0, x1 in cells:
            rect(i, x0, y0, x1 - 1, y1 - 1, "silver"); rect(i, x0, y0, x1 - 1, y0, "egg")
    return i


def tile_brick():
    """Meydan tuğla zemini (döşenebilir): sıcak kum tuğlalar, koyu derz, kayık sıralar."""
    i = blank(); d = ImageDraw.Draw(i); d.rectangle([0, 0, 15, 15], fill=RGB["potatoDark"])
    for r, y in enumerate((0, 4, 8, 12)):
        off = 0 if r % 2 == 0 else 4
        for k in range(-1, 3):
            x0 = off + k * 8
            for x in range(max(0, x0), min(15, x0 + 6) + 1):
                for yy in range(y, y + 3):
                    i.load()[x, yy] = RGB["potatoLight"] if yy == y else RGB["potato"]
    return i


def tile_furrow():
    """Parsel toprağı (döşenebilir): yatay ekim sıraları, koyu oluk ve açık sırt."""
    i = blank(); d = ImageDraw.Draw(i); d.rectangle([0, 0, 15, 15], fill=RGB["soil"]); px = i.load()
    for y in (2, 6, 10, 14):
        rect(i, 0, y, 15, y, "soilDark")
        rect(i, 0, y - 1, 15, y - 1, "soilLight") if y > 2 else None
    for x, y in ((3, 4), (10, 4), (6, 8), (13, 8), (2, 12), (9, 12), (14, 0)):
        px[x, y] = RGB["soilLight"]
    return i


def deco_fence_v():
    i = blank()
    rect(i, 5, 0, 6, 15, "woodLight"); rect(i, 10, 0, 11, 15, "woodLight"); rect(i, 6, 0, 6, 15, "wood"); rect(i, 11, 0, 11, 15, "wood")
    for y in (1, 9):
        rect(i, 4, y, 12, y + 2, "wood"); rect(i, 4, y, 12, y, "woodLight"); rect(i, 4, y + 2, 12, y + 2, "woodDark")
    return outline(i)


def deco_fence_post():
    i = blank()
    rect(i, 6, 3, 9, 14, "wood"); rect(i, 6, 3, 6, 14, "woodLight"); rect(i, 9, 3, 9, 14, "woodDark"); rect(i, 5, 2, 10, 3, "woodLight")
    return outline(i)


def world_fountain():
    """Meydan çeşmesi: taş havuz, mavi su, ortada su fıskiyesi."""
    i = blank(); d = ImageDraw.Draw(i)
    d.ellipse([0, 4, 15, 15], fill=RGB["silverDark"]); d.ellipse([1, 5, 14, 13], fill=RGB["silver"]); d.ellipse([2, 6, 13, 12], fill=RGB["waterLight"])
    rect(i, 4, 8, 6, 8, "flower"); rect(i, 9, 10, 11, 10, "water")
    rect(i, 6, 4, 9, 9, "silver"); rect(i, 7, 1, 8, 4, "waterLight"); i.load()[6, 2] = RGB["waterLight"]; i.load()[9, 2] = RGB["waterLight"]
    rect(i, 6, 9, 9, 9, "silverDark")
    return outline(i)


def deco_lamp():
    i = blank()
    rect(i, 7, 5, 8, 14, "silverDark"); rect(i, 6, 14, 9, 15, "silver")
    rect(i, 5, 1, 10, 5, "cornDark"); rect(i, 6, 2, 9, 4, "cornLight"); rect(i, 5, 0, 10, 0, "silverDark")
    return outline(i)


def deco_pot_flower():
    i = blank(); px = i.load()
    rect(i, 4, 9, 11, 14, "carrotDark"); rect(i, 3, 8, 12, 9, "carrot"); rect(i, 5, 14, 10, 14, "soilDark")
    for (cx, cy, c) in ((5, 5, "pink"), (8, 3, "corn"), (11, 5, "flower")):
        for dx, dy in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1)):
            px[cx + dx, cy + dy] = RGB[c]
        px[cx, cy] = RGB["red"] if c != "corn" else RGB["carrot"]
    rect(i, 5, 7, 11, 8, "leaf")
    return outline(i)


def deco_hedge():
    i = blank(); d = ImageDraw.Draw(i)
    d.rounded_rectangle([1, 3, 14, 14], radius=3, fill=RGB["leaf"]); rect(i, 3, 4, 7, 6, "leafLight"); rect(i, 2, 13, 13, 13, "leafDark")
    for x, y in ((9, 6), (5, 9), (11, 10), (3, 11)):
        i.load()[x, y] = RGB["leafDark"]
    return outline(i)


def recolor(img, src, dst):
    px = img.load()
    for y in range(S):
        for x in range(S):
            if px[x, y][:3] == RGB[src] and px[x, y][3] > 0:
                px[x, y] = RGB[dst]


def world_house(stage=0):
    """Çiftlik evi: iki katlı tahta ev, koyu kırmızı çatı, pencere, kapı ve baca.
    stage 1 (T59): panjur ve çiçek sandığı; stage 2: malikâne (taş kaide, mavi kiremit çatı, altın şerit, ikinci baca, ışıklı pencere)."""
    i = blank()
    rect(i, 1, 7, 14, 14, "wood"); rect(i, 1, 7, 14, 8, "woodLight")
    for x in range(2, 14, 2):
        rect(i, x, 9, x, 14, "woodDark")
    poly(i, [(0, 7), (8, 0), (15, 7)], "redDark"); rect(i, 2, 4, 13, 7, "redDark"); rect(i, 5, 2, 10, 3, "red")
    rect(i, 11, 0, 12, 3, "silverDark")                                           # baca
    rect(i, 6, 10, 9, 14, "woodDark"); i.load()[8, 12] = RGB["corn"]              # kapı
    rect(i, 2, 10, 4, 12, "waterLight"); rect(i, 3, 10, 3, 12, "woodDark")        # pencere
    rect(i, 11, 10, 13, 12, "waterLight"); rect(i, 12, 10, 12, 12, "woodDark")
    px = i.load()
    if stage >= 1:
        for x in (1, 5, 10, 14):
            rect(i, x, 10, x, 12, "leaf")
        rect(i, 2, 13, 4, 13, "pink"); rect(i, 11, 13, 13, 13, "tomatoLight")
    if stage >= 2:
        poly(i, [(0, 7), (8, 0), (15, 7)], "shirtDark"); rect(i, 2, 4, 13, 7, "shirtDark"); rect(i, 5, 2, 10, 3, "shirt")
        rect(i, 0, 7, 15, 7, "corn")                                              # altın saçak
        rect(i, 11, 0, 12, 3, "silverDark"); rect(i, 3, 1, 4, 4, "silverDark")      # iki baca
        rect(i, 1, 12, 14, 14, "silver"); rect(i, 1, 12, 14, 12, "silverDark")       # taş kaide
        rect(i, 6, 10, 9, 14, "woodDark"); px[8, 12] = RGB["corn"]
        rect(i, 2, 10, 4, 12, "cornLight"); rect(i, 3, 10, 3, 12, "woodDark")
        rect(i, 11, 10, 13, 12, "cornLight"); rect(i, 12, 10, 12, 12, "woodDark")
        for x in (1, 5, 10, 14):
            rect(i, x, 10, x, 11, "leaf")
    return outline(i)


def world_greenhouse(stage=0):
    """Sera: tahta çerçeveli cam duvar ve eğik cam çatı, içinde yeşil fide. stage 1: domates ve havalandırma; stage 2: altın çerçeve ve çiçek."""
    i = blank()
    poly(i, [(0, 6), (3, 2), (12, 2), (15, 6)], "ice"); rect(i, 0, 6, 15, 14, "waterLight")
    rect(i, 0, 6, 15, 6, "woodDark"); rect(i, 0, 14, 15, 14, "woodDark")
    for x in (0, 5, 10, 15):
        rect(i, x, 6, x, 14, "woodDark")
    rect(i, 3, 2, 12, 2, "woodDark")
    for x in (2, 7, 12):
        rect(i, x, 10, x + 1, 13, "leaf"); rect(i, x, 9, x, 9, "leafLight")
    rect(i, 1, 7, 3, 8, "flower"); rect(i, 6, 7, 8, 8, "flower")
    px = i.load()
    if stage >= 1:
        for x in (2, 7, 12):
            px[x, 11] = RGB["tomato"]; px[x + 1, 12] = RGB["tomato"]
        rect(i, 6, 1, 9, 1, "woodDark")
    if stage >= 2:
        recolor(i, "woodDark", "goldDark"); rect(i, 5, 0, 10, 0, "gold")
        for x, y in ((4, 7), (9, 7), (13, 9)):
            px[x, y] = RGB["pink"]
    return outline(i)


def world_barn(stage=0):
    """Ahır: kırmızı tahta duvar, beyaz çarpı çerçeveli büyük kapı, kırma çatı. stage 1: saman balyaları; stage 2: yel değirmeni ve altın pencere."""
    i = blank()
    rect(i, 1, 6, 14, 14, "red"); rect(i, 1, 6, 14, 7, "tomato")
    for x in range(2, 14, 2):
        rect(i, x, 8, x, 14, "redDark")
    poly(i, [(0, 6), (3, 1), (12, 1), (15, 6)], "woodDark"); rect(i, 3, 1, 12, 2, "wood")
    rect(i, 4, 8, 11, 14, "egg"); rect(i, 4, 8, 4, 14, "eggDark"); rect(i, 11, 8, 11, 14, "eggDark")
    for k in range(7):
        i.load()[4 + k, 8 + k if 8 + k <= 14 else 14] = RGB["red"]; i.load()[11 - k, 8 + k if 8 + k <= 14 else 14] = RGB["red"]
    rect(i, 7, 3, 8, 4, "corn")                                                  # çatı penceresi
    if stage >= 1:
        rect(i, 0, 12, 2, 14, "corn"); rect(i, 0, 14, 2, 14, "cornDark"); rect(i, 13, 12, 15, 14, "corn"); rect(i, 13, 14, 15, 14, "cornDark")
    if stage >= 2:
        rect(i, 7, 0, 8, 0, "silverDark"); i.load()[6, 0] = RGB["gold"]; i.load()[9, 0] = RGB["gold"]
        rect(i, 6, 3, 9, 4, "cornLight"); recolor(i, "wood", "woodLight")
    return outline(i)


def cow_frame(pose="stand"):
    """İnek: sağa bakar; beyaz gövde, koyu lekeler, pembe burun, boynuz ve dört bacak. pose: stand, walk (bacak çiftleri çapraz), graze0/graze1 (baş otlamaya iner, kuyruk sallanır)."""
    i = blank(); d = ImageDraw.Draw(i); px = i.load()
    d.rounded_rectangle([2, 5, 12, 11], radius=2, fill=RGB["flower"]); rect(i, 2, 10, 12, 11, "eggDark")
    rect(i, 4, 6, 6, 8, "soilDark"); rect(i, 9, 8, 11, 10, "soilDark")
    if pose.startswith("graze"):
        d.rounded_rectangle([11, 7, 15, 12], radius=1, fill=RGB["flower"]); rect(i, 13, 11, 15, 12, "pink"); px[13, 9] = RGB["outline"]
        rect(i, 11, 6, 11, 7, "corn"); rect(i, 14, 6, 14, 7, "corn")
        if pose == "graze1": px[15, 13] = px[14, 13] = RGB["leafLight"]           # ot çiğniyor
    else:
        d.rounded_rectangle([11, 3, 15, 9], radius=1, fill=RGB["flower"]); rect(i, 13, 7, 15, 9, "pink"); px[13, 5] = RGB["outline"]
        rect(i, 11, 2, 11, 3, "corn"); rect(i, 14, 2, 14, 3, "corn")
    legs = (3, 5, 9, 11) if pose in ("stand", "graze0", "graze1") else (4, 6, 8, 10)
    for k, x in enumerate(legs):
        up = 1 if pose == "walk" and k in (1, 2) else 0
        rect(i, x, 12, x, 14 - up, "eggDark"); px[x, 14 - up] = RGB["outline"]
    if pose == "graze1": rect(i, 0, 7, 1, 10, "eggDark")                         # kuyruk savruldu
    else: rect(i, 1, 6, 1, 9, "eggDark")                                         # kuyruk
    return outline(i)


def world_cow():
    return cow_frame("stand")


def item_honey():
    """Bal kavanozu: altın bal, ahşap kapak, parlak yan."""
    i = blank(); px = i.load()
    rect(i, 4, 6, 11, 14, "corn"); rect(i, 4, 6, 5, 14, "cornLight"); rect(i, 11, 6, 11, 14, "cornDark")
    rect(i, 5, 3, 10, 5, "woodLight"); rect(i, 5, 3, 10, 3, "wood")
    rect(i, 6, 9, 9, 11, "egg"); px[7, 10] = RGB["cornDark"]; px[8, 10] = RGB["corn"]
    px[5, 8] = RGB["snow"]
    return outline(i)


def item_wool():
    """Yün: krem renkli yumuşak yumak ve üstünde sarılı iplik."""
    i = blank(); px = i.load()
    ImageDraw.Draw(i).ellipse([2, 4, 14, 14], fill=RGB["egg"]); rect(i, 5, 13, 11, 13, "eggDark")
    for x, y in ((5, 7), (8, 6), (11, 8), (6, 11), (10, 11), (8, 9)):
        px[x, y] = RGB["snow"]
    for x, y in ((4, 10), (7, 12), (11, 10), (9, 5)):
        px[x, y] = RGB["eggDark"]
    return outline(i)


def item_honey_cake():
    """Bal keki: kahverengi dilim, üstünde akan altın bal."""
    i = blank(); px = i.load()
    rect(i, 3, 8, 12, 13, "pumpkinDark"); rect(i, 3, 8, 12, 9, "pumpkin"); rect(i, 3, 12, 12, 13, "woodDark")
    rect(i, 3, 6, 12, 8, "corn"); rect(i, 3, 6, 12, 6, "cornLight")
    for x in (4, 7, 10):
        rect(i, x, 8, x, 10 + (x % 3), "corn")
    px[6, 4] = RGB["red"]; px[7, 3] = RGB["leaf"]
    rect(i, 6, 4, 7, 5, "red")
    return outline(i)


def item_mead():
    """Bal şarabı: kehribar şişe, mantar tıpa, küçük bal damlası etiketi."""
    i = blank(); px = i.load()
    rect(i, 5, 7, 10, 14, "corn"); rect(i, 5, 7, 5, 14, "cornLight"); rect(i, 10, 7, 10, 14, "pumpkinDark")
    rect(i, 7, 3, 8, 6, "cornDark"); rect(i, 6, 2, 9, 2, "woodLight")
    rect(i, 6, 10, 9, 12, "egg"); px[7, 11] = RGB["corn"]; px[8, 11] = RGB["cornDark"]
    return outline(i)


def item_wool_basket():
    """Yün sepet: örgülü ahşap sepet, içinde krem yün yumakları."""
    i = blank(); px = i.load()
    rect(i, 2, 8, 13, 13, "wood"); rect(i, 2, 13, 13, 13, "woodDark")
    for x in range(2, 14, 3):
        rect(i, x, 9, x, 12, "woodDark")
    rect(i, 2, 8, 13, 8, "woodLight")
    ImageDraw.Draw(i).ellipse([2, 3, 7, 8], fill=RGB["egg"]); ImageDraw.Draw(i).ellipse([8, 3, 13, 8], fill=RGB["egg"])
    px[5, 5] = px[10, 5] = RGB["snow"]
    return outline(i)


def item_wool_cloak():
    """Yün pelerin: kahverengi omuz örtüsü, krem yaka ve toka."""
    i = blank(); px = i.load()
    poly(i, [(8, 2), (13, 5), (14, 14), (2, 14), (3, 5)], "woodDark")
    poly(i, [(8, 3), (12, 6), (12, 13), (4, 13), (4, 6)], "wood")
    rect(i, 5, 3, 10, 4, "egg"); rect(i, 5, 3, 10, 3, "snow")
    rect(i, 7, 4, 8, 5, "gold"); px[7, 4] = RGB["cornLight"]
    for y in (8, 11):
        rect(i, 5, y, 10, y, "woodLight")
    return outline(i)


def sheep_frame(pose="stand"):
    """Koyun: sağa bakar; yumuşak krem yün gövde, koyu yüz, dört ince bacak."""
    i = blank(); d = ImageDraw.Draw(i); px = i.load()
    d.rounded_rectangle([2, 4, 11, 11], radius=3, fill=RGB["egg"]); rect(i, 3, 10, 10, 11, "eggDark")
    for x, y in ((4, 5), (7, 4), (9, 6), (5, 8), (8, 8)):
        px[x, y] = RGB["snow"]
    if pose.startswith("graze"):
        rect(i, 11, 8, 14, 11, "soilDark"); px[13, 9] = RGB["snow"]
        if pose == "graze1": px[14, 12] = px[13, 12] = RGB["leafLight"]
    else:
        rect(i, 11, 5, 14, 9, "soilDark"); px[13, 6] = RGB["snow"]; rect(i, 11, 4, 12, 4, "egg")
    legs = (3, 5, 8, 10) if pose in ("stand", "graze0", "graze1") else (4, 6, 7, 9)
    for k, x in enumerate(legs):
        up = 1 if pose == "walk" and k in (1, 2) else 0
        rect(i, x, 12, x, 14 - up, "soilDark"); px[x, 14 - up] = RGB["outline"]
    return outline(i)


def world_hive():
    """Kovan: sarı-ahşap katlı arı kovanı, giriş deliği ve küçük çatı."""
    i = blank(); px = i.load()
    rect(i, 3, 13, 12, 14, "woodDark")
    for k, y in enumerate((11, 8, 5)):
        rect(i, 3, y, 12, y + 2, "corn" if k % 2 == 0 else "cornLight"); rect(i, 3, y + 2, 12, y + 2, "cornDark")
    rect(i, 2, 3, 13, 4, "wood"); rect(i, 2, 3, 13, 3, "woodLight"); rect(i, 5, 2, 10, 2, "woodDark")
    rect(i, 7, 12, 8, 13, "outline")
    return outline(i)


def dog_frame(pose="stand"):
    """Köpek: sağa bakar; sıcak kahverengi tüy, kırmızı tasma, sallanan kuyruk."""
    i = blank(); px = i.load()
    rect(i, 3, 7, 10, 11, "wood"); rect(i, 4, 7, 9, 8, "woodLight"); rect(i, 4, 11, 9, 11, "woodDark")
    # kafa ve sarkık kulak
    hy = 1 if pose.startswith("act") else 0
    rect(i, 9, 4 + hy, 13, 8 + hy, "wood"); rect(i, 10, 4 + hy, 12, 5 + hy, "woodLight")
    rect(i, 13, 6 + hy, 14, 7 + hy, "woodLight"); px[14, 6 + hy] = RGB["outline"]  # burun
    rect(i, 9, 5 + hy, 10, 8 + hy, "woodDark")  # kulak
    px[12, 5 + hy] = RGB["outline"]  # göz
    rect(i, 9, 8, 11, 9, "red")  # kırmızı tasma
    # kuyruk
    ty = 5 if pose in ("walk", "act1") else 6
    rect(i, 2, ty, 3, ty + 1, "woodLight"); px[1, ty] = RGB["wood"]
    legs = (4, 6, 8, 10) if pose != "walk" else (3, 6, 9, 11)
    for k, x in enumerate(legs):
        up = 1 if pose == "walk" and k in (0, 3) else 0
        rect(i, x, 12, x, 14 - up, "woodDark")
    return outline(i)


def cat_frame(pose="stand"):
    """Kedi: sağa bakar; tarçın turuncu tüy, sivri kulaklar, dik kuyruk."""
    i = blank(); px = i.load()
    rect(i, 4, 8, 10, 11, "carrot"); rect(i, 5, 8, 9, 9, "carrotLight"); rect(i, 5, 11, 9, 11, "carrotDark")
    hy = 1 if pose.startswith("act") else 0
    rect(i, 9, 5 + hy, 13, 8 + hy, "carrot"); rect(i, 10, 5 + hy, 12, 6 + hy, "carrotLight")
    px[9, 4 + hy] = px[12, 4 + hy] = RGB["carrotDark"]  # sivri kulaklar
    px[12, 6 + hy] = RGB["outline"]; px[13, 7 + hy] = RGB["pink"]  # göz ve burun
    # dik kıvrık kuyruk
    tx = 2 if pose in ("walk", "act1") else 3
    rect(i, 3, 5, 3, 8, "carrotDark"); px[tx, 4] = RGB["carrotLight"]
    legs = (4, 6, 8, 10) if pose != "walk" else (5, 7, 9, 10)
    for k, x in enumerate(legs):
        up = 1 if pose == "walk" and k in (1, 2) else 0
        rect(i, x, 12, x, 14 - up, "carrotDark")
    return outline(i)


def animals_sheet():
    sheet = Image.new("RGBA", (S * 4, S * 5), (0, 0, 0, 0))
    for c, pose in enumerate(["stand", "walk", "peck0", "peck1"]): sheet.paste(hen_frame(pose), (c * S, 0))
    for c, pose in enumerate(["stand", "walk", "graze0", "graze1"]): sheet.paste(cow_frame(pose), (c * S, S))
    for c, pose in enumerate(["stand", "walk", "graze0", "graze1"]): sheet.paste(sheep_frame(pose), (c * S, 2 * S))
    for c, pose in enumerate(["stand", "walk", "act0", "act1"]): sheet.paste(dog_frame(pose), (c * S, 3 * S))
    for c, pose in enumerate(["stand", "walk", "act0", "act1"]): sheet.paste(cat_frame(pose), (c * S, 4 * S))
    return sheet


def world_board():
    """Sipariş panosu: iki direk, tahta pano ve üzerinde kâğıtlar."""
    i = blank()
    rect(i, 2, 13, 3, 15, "woodDark"); rect(i, 12, 13, 13, 15, "woodDark")
    rect(i, 1, 2, 14, 13, "woodDark"); rect(i, 2, 3, 13, 12, "wood")
    rect(i, 3, 4, 7, 8, "egg"); rect(i, 9, 4, 12, 7, "egg"); rect(i, 4, 9, 9, 11, "egg"); rect(i, 10, 9, 12, 11, "cornLight")
    for (x, y) in ((5, 5), (10, 5), (6, 10), (11, 10)):
        i.load()[x, y] = RGB["tomato"]
    for y in (6, 7):
        rect(i, 4, y, 6, y, "silverDark")
    return outline(i)


def world_stall():
    """Satıcı tezgâhı: kırmızı beyaz çizgili tente, ahşap tezgâh, üzerinde sepet."""
    i = blank()
    for x in range(0, 16, 4):
        rect(i, x, 1, x + 1, 5, "red"); rect(i, x + 2, 1, x + 3, 5, "flower")
    rect(i, 0, 5, 15, 5, "redDark"); rect(i, 1, 6, 2, 14, "woodDark"); rect(i, 13, 6, 14, 14, "woodDark")
    rect(i, 1, 10, 14, 14, "wood"); rect(i, 1, 10, 14, 10, "woodLight")
    rect(i, 4, 8, 7, 10, "carrot"); rect(i, 9, 8, 12, 10, "tomato"); rect(i, 5, 7, 6, 7, "leaf")
    return outline(i)


def deco_tall_grass():
    i = blank(); px = i.load()
    for x0 in (3, 7, 11):
        for k in range(7):
            px[x0, 14 - k] = RGB["leafLight"] if k > 3 else RGB["leaf"]
            if k > 4:
                px[x0 + (1 if x0 < 8 else -1), 14 - k] = RGB["leafDark"]
    return i


def deco_reed():
    """Kamış: gölet kıyısında üç sap ve kahverengi başak."""
    i = blank(); px = i.load()
    for x0, h in ((4, 11), (8, 14), (11, 9)):
        for k in range(h):
            px[x0, 15 - k] = RGB["leafLight"] if k > h // 2 else RGB["leaf"]
        rect(i, x0, 15 - h - 2, x0, 15 - h, "woodDark"); px[x0 + 1, 15 - h - 1] = RGB["wood"]
    for x, y in ((2, 14), (6, 13), (10, 14), (13, 13)):
        px[x, y] = RGB["leafDark"]
    return i


def deco_lily():
    """Nilüfer yaprağı: suyun üstünde yeşil yaprak ve küçük çiçek."""
    i = blank(); d = ImageDraw.Draw(i)
    d.ellipse([3, 6, 12, 11], fill=RGB["leaf"]); rect(i, 5, 7, 9, 8, "leafLight")
    px = i.load(); px[8, 9] = RGB["waterLight"]; px[9, 9] = RGB["waterLight"]
    rect(i, 7, 4, 8, 6, "pink"); px[7, 3] = RGB["pinkLight"]; px[8, 4] = RGB["pinkDark"]
    for x in (4, 11):
        px[x, 11] = RGB["leafDark"]
    return i


def deco_rocks():
    """Kaya öbeği: büyük, orta ve küçük taş, yosun lekesi."""
    i = blank(); d = ImageDraw.Draw(i)
    d.ellipse([1, 6, 9, 13], fill=RGB["silver"]); rect(i, 2, 12, 8, 12, "silverDark"); rect(i, 3, 7, 5, 7, "flower")
    d.ellipse([8, 9, 14, 14], fill=RGB["silver"]); rect(i, 9, 13, 13, 13, "silverDark"); i.load()[10, 10] = RGB["flower"]
    d.ellipse([5, 12, 8, 15], fill=RGB["silverDark"]); i.load()[3, 9] = RGB["leaf"]; i.load()[4, 9] = RGB["leaf"]
    return outline(i)


def deco_flower_bed():
    """Çiçek öbeği: yaprak tabanında beş renkli çiçek."""
    i = blank(); px = i.load()
    for x in range(2, 14):
        px[x, 14] = RGB["leafDark"]
    for x, y in ((3, 12), (5, 13), (8, 12), (11, 13), (13, 12), (6, 11), (10, 11)):
        px[x, y] = RGB["leaf"]
    for (x, y), c in (((3, 9), "pink"), ((6, 7), "flower"), ((9, 9), "cornLight"), ((12, 8), "pink"), ((8, 6), "tomatoLight")):
        px[x, y] = RGB[c]; px[x, y + 1] = RGB["leafLight"]; px[x, y + 2] = RGB["leaf"]
        if x not in (3, 12):
            px[x - 1, y] = RGB[c]; px[x + 1, y] = RGB[c]
    for x, y in ((6, 7), (9, 9)):
        px[x, y] = RGB["corn"]
    return i


def deco_leaf_pile():
    """Sonbahar yaprak yığını."""
    i = blank(); d = ImageDraw.Draw(i)
    d.ellipse([1, 8, 14, 15], fill=RGB["carrot"]); d.ellipse([4, 6, 11, 11], fill=RGB["carrotLight"])
    px = i.load()
    for x, y in ((3, 12), (6, 10), (9, 13), (12, 11), (5, 14), (10, 9)):
        px[x, y] = RGB["carrotDark"]
    for x, y in ((7, 8), (4, 10), (11, 12)):
        px[x, y] = RGB["corn"]
    return i


def deco_snow_mound():
    """Kış kar yığını: gölgeli beyaz tümsek ve buz parıltısı."""
    i = blank(); d = ImageDraw.Draw(i)
    d.ellipse([1, 7, 14, 15], fill=RGB["snow"]); rect(i, 2, 13, 13, 14, "snowShade")
    px = i.load(); px[5, 9] = RGB["ice"]; px[9, 10] = RGB["ice"]; px[7, 8] = RGB["flower"]
    return i


def tile_dirt():
    """Toprak yol karosu: tarla toprağından açık, taş çakıllı."""
    i = blank(); d = ImageDraw.Draw(i); d.rectangle([0, 0, 15, 15], fill=RGB["soilLight"]); px = i.load()
    for x, y in ((2, 2), (9, 3), (13, 8), (5, 11), (11, 13), (1, 8)):
        px[x, y] = RGB["soil"]
    for x, y in ((6, 6), (12, 12), (3, 14), (14, 3)):
        px[x, y] = RGB["potatoLight"]
    for x in range(16):
        px[x, 0] = RGB["soil"]
    return i


def deco_step():
    """Basamak: iki yassı taş, kapının önüne konur."""
    i = blank()
    rect(i, 1, 3, 14, 7, "silver"); rect(i, 1, 7, 14, 8, "silverDark"); rect(i, 2, 4, 6, 4, "flower")
    rect(i, 3, 9, 12, 12, "silver"); rect(i, 3, 12, 12, 13, "silverDark"); rect(i, 4, 10, 8, 10, "flower")
    return outline(i)


def depo_fill(n):
    """Depo doluluğu (T59), depo karesinin üstüne biner: 1 tek kasa, 2 üst üste kasalar, 3 kasalar ve çuval yığını."""
    i = blank()
    def crate(x0, y0):
        rect(i, x0, y0, x0 + 4, y0 + 3, "woodLight"); rect(i, x0, y0 + 3, x0 + 4, y0 + 3, "woodDark"); rect(i, x0 + 2, y0, x0 + 2, y0 + 3, "woodDark")
    def sack(x0, y0):
        ImageDraw.Draw(i).ellipse([x0, y0 + 1, x0 + 4, y0 + 5], fill=RGB["potatoLight"]); rect(i, x0 + 1, y0, x0 + 3, y0, "potatoDark"); rect(i, x0 + 1, y0 + 5, x0 + 3, y0 + 5, "potatoDark")
    crate(0, 12)
    if n >= 2:
        crate(0, 8); crate(5, 12)
    if n >= 3:
        crate(1, 4); sack(9, 10); sack(12, 10); sack(10, 6)
    return outline(i)


def snow_cap(base):
    """Kış çatı karı (T59): binanın üst kenarındaki her sütunda dış çizginin altına kar ve gölge pikseli; yalnız bu pikseller, kalanı saydam."""
    out = blank(); src = base.load(); dst = out.load()
    for x in range(S):
        top = next((y for y in range(S) if src[x, y][3] > 0), None)
        if top is None:
            continue
        for k, c in ((1, "snow"), (2, "snowShade")):
            y = top + k
            if y < S and src[x, y][3] > 0 and src[x, y][:3] != RGB["outline"]:
                dst[x, y] = RGB[c]
    return out


def world_depo():
    """Depo binası: tahta kulübe, kapı ve yanında sandık."""
    i = blank()
    rect(i, 2, 7, 12, 14, "wood"); rect(i, 2, 7, 12, 8, "woodLight")          # duvar
    for x in range(3, 12, 2):
        rect(i, x, 9, x, 14, "woodDark")                                       # tahta çizgileri
    poly(i, [(1, 7), (7, 1), (13, 7)], "carrotDark"); rect(i, 3, 5, 11, 7, "carrotDark")  # çatı
    rect(i, 6, 3, 8, 4, "carrot")
    rect(i, 5, 10, 8, 14, "woodDark"); i.load()[7, 12] = RGB["corn"]           # kapı
    rect(i, 10, 12, 14, 15, "woodLight"); rect(i, 10, 12, 14, 12, "woodDark"); rect(i, 12, 12, 12, 15, "woodDark")  # sandık
    return outline(i)


def world_coop(stage=0):
    """Kümes: kırmızı çatılı tahta kulübe, kapı ve yanında tavuk. stage 1: saman ve yumurta tabelası; stage 2: rüzgâr gülü ve çit."""
    i = blank()
    rect(i, 1, 7, 11, 14, "wood"); rect(i, 1, 7, 11, 8, "woodLight")
    for x in range(2, 11, 2):
        rect(i, x, 9, x, 14, "woodDark")
    poly(i, [(0, 7), (6, 2), (12, 7)], "red"); rect(i, 2, 5, 10, 7, "red"); rect(i, 5, 3, 7, 4, "redDark")
    rect(i, 4, 10, 7, 14, "woodDark"); i.load()[6, 12] = RGB["corn"]
    rect(i, 12, 11, 14, 13, "flower"); i.load()[14, 10] = RGB["red"]; i.load()[13, 10] = RGB["red"]  # tavuk (gövde, ibik)
    rect(i, 12, 14, 12, 15, "corn"); rect(i, 14, 14, 14, 15, "corn")
    if stage >= 1:
        rect(i, 0, 14, 2, 15, "corn"); rect(i, 8, 9, 10, 10, "egg")
    if stage >= 2:
        rect(i, 6, 0, 6, 2, "woodDark"); i.load()[5, 1] = RGB["gold"]; i.load()[7, 1] = RGB["gold"]
        rect(i, 0, 11, 0, 14, "woodDark"); rect(i, 12, 8, 12, 9, "woodDark")
    return outline(i)


def world_pond():
    """Gölet: yuvarlak su, kenarında taş ve nilüfer."""
    i = blank()
    ImageDraw.Draw(i).ellipse([0, 3, 15, 14], fill=RGB["waterDark"])
    ImageDraw.Draw(i).ellipse([1, 4, 14, 12], fill=RGB["water"])
    rect(i, 3, 6, 6, 6, "waterLight"); rect(i, 9, 9, 12, 9, "waterLight")
    rect(i, 10, 5, 12, 6, "leaf"); i.load()[11, 4] = RGB["pink"]
    rect(i, 0, 12, 2, 13, "potatoDark"); rect(i, 13, 3, 15, 4, "potato")
    return outline(i)


def item_egg():
    i = blank()
    ImageDraw.Draw(i).ellipse([4, 3, 11, 13], fill=RGB["egg"])
    rect(i, 5, 11, 10, 12, "eggDark"); rect(i, 6, 5, 6, 6, "flower")
    return outline(i)


def fish(body, dark, tail=None):
    i = blank()
    ImageDraw.Draw(i).ellipse([2, 5, 11, 11], fill=RGB[body])
    poly(i, [(10, 8), (15, 4), (15, 12)], tail or dark)
    rect(i, 3, 9, 9, 10, dark); i.load()[4, 7] = RGB["outline"]
    return outline(i)


# T55: yeni balıklar (K56), geç oyun ürünleri (K60) ve tarifleri, gezgin tüccar
def fish_long(body, dark, belly=None, tail=None):
    """Uzun gövdeli balık (turna, yılan balığı): ince elips."""
    i = blank(); d = ImageDraw.Draw(i)
    d.ellipse([1, 6, 12, 10], fill=RGB[body]); poly(i, [(11, 8), (15, 5), (15, 11)], tail or dark)
    if belly:
        rect(i, 3, 9, 10, 9, belly)
    rect(i, 3, 6, 9, 6, dark); i.load()[3, 7] = RGB["outline"]
    return outline(i)


def item_perch():
    i = fish("teal", "tealDark"); px = i.load()
    for x in (5, 7, 9):
        px[x, 6] = RGB["tealDark"]; px[x, 7] = RGB["tealDark"]
    px[6, 4] = px[7, 4] = RGB["tealDark"]
    return i


def item_pike():
    return fish_long("pike", "pikeDark", "egg")


def item_salmon():
    i = fish("salmon", "salmonDark"); px = i.load()
    px[5, 8] = px[6, 8] = RGB["pinkLight"]; px[8, 7] = RGB["pinkLight"]
    return i


def item_eel():
    i = blank(); px = i.load()
    for k, (x, y) in enumerate([(1, 9), (2, 8), (3, 7), (4, 7), (5, 8), (6, 9), (7, 9), (8, 8), (9, 7), (10, 7), (11, 8), (12, 9), (13, 9)]):
        px[x, y] = RGB["eel"]; px[x, y + 1] = RGB["eelDark"]
    px[2, 8] = RGB["flower"]; px[14, 9] = px[14, 10] = RGB["eelDark"]
    return outline(i)


def item_koi():
    i = fish("flower", "silverDark", "carrot"); px = i.load()
    for p in ((4, 6), (5, 6), (8, 8), (7, 9)):
        px[p] = RGB["carrot"]
    px[6, 7] = RGB["tomato"]
    return i


def item_fish_soup():
    i = blank(); px = i.load()
    d = ImageDraw.Draw(i); d.ellipse([2, 6, 13, 14], fill=RGB["woodDark"]); d.ellipse([2, 6, 13, 12], fill=RGB["wood"])
    d.ellipse([3, 7, 12, 11], fill=RGB["carrotLight"])
    rect(i, 5, 8, 8, 9, "silver"); px[9, 8] = RGB["silverDark"]; px[6, 7] = RGB["leaf"]; px[10, 9] = RGB["leaf"]
    px[6, 3] = px[8, 2] = px[10, 3] = RGB["snow"]; px[7, 4] = px[9, 4] = RGB["snow"]  # buhar
    return outline(i)


def item_smoked_fish():
    i = fish("woodLight", "woodDark", "wood"); px = i.load()
    px[3, 7] = RGB["outline"]
    for p in ((5, 2), (6, 3), (5, 4), (9, 1), (10, 2), (9, 3)):
        px[p] = RGB["smoke"]
    return i


def item_lavender_tea():
    i = blank(); px = i.load()
    rect(i, 3, 7, 11, 13, "snow"); rect(i, 4, 8, 10, 9, "lavender"); rect(i, 3, 12, 11, 13, "snowShade")
    rect(i, 12, 8, 13, 11, "snowShade"); px[13, 9] = px[13, 10] = RGB["outline"]
    px[5, 4] = px[8, 3] = px[10, 4] = RGB["snow"]
    px[6, 5] = px[7, 5] = RGB["lavenderLight"]; px[9, 5] = RGB["lavender"]
    return outline(i)


def item_saffron_rice():
    i = blank(); plate(i, 8, 14, "snow", "snowShade")
    blob(i, 8, 9, 4.5, 3, "saffron"); px = i.load()
    for p in ((5, 8), (7, 7), (9, 8), (11, 9), (6, 10), (9, 10), (8, 9)):
        px[p] = RGB["saffron"]
    px[7, 6] = px[9, 6] = RGB["saffronDark"]
    return outline(i)


def item_lavender_wine():
    i = blank(); px = i.load()
    rect(i, 5, 7, 10, 14, "lavenderDark"); rect(i, 5, 7, 6, 14, "lavender"); rect(i, 6, 3, 9, 6, "lavenderDark")
    rect(i, 7, 1, 8, 2, "wood")
    rect(i, 6, 9, 9, 12, "egg"); px[7, 10] = px[8, 11] = RGB["lavender"]; px[7, 9] = RGB["lavenderLight"]
    return outline(i)


def item_royal_banquet():
    i = blank(); plate(i, 9, 15, "gold", "goldDark")
    blob(i, 8, 9, 4, 2.5, "potato"); px = i.load()
    px[7, 8] = px[9, 9] = RGB["potatoLight"]
    for cx, cy, c in ((3.5, 11, "tomato"), (12.5, 11, "magic"), (6, 12.5, "leaf"), (10, 12.5, "saffron")):
        blob(i, cx, cy, 1.4, 1.2, c)
    rect(i, 5, 2, 10, 4, "gold"); px[5, 1] = px[8, 1] = px[10, 1] = RGB["gold"]; px[8, 3] = RGB["tomato"]  # taç
    return outline(i)


def item_dragon_sorbet():
    i = blank(); px = i.load()
    rect(i, 4, 8, 11, 12, "snow"); rect(i, 5, 12, 10, 14, "snowShade")
    blob(i, 8, 6, 4, 3.2, "dragon")
    for p in ((6, 6), (9, 5), (8, 7), (10, 7), (5, 7)):
        px[p] = RGB["dragon"]
    px[8, 3] = px[5, 4] = px[11, 4] = RGB["leaf"]
    rect(i, 4, 9, 11, 9, "dragon")
    return outline(i)


def lavender(stage):
    i = blank(); px = i.load()
    for x in (4, 7, 11):
        for y in range(8 if stage == 2 else 3, 14):
            px[x, y] = RGB["leafDark"]
    blob(i, 8, 12, 5, 2.2, "leaf")
    tops = ((4, 5), (7, 3), (11, 5)) if stage == 3 else ()
    for cx, cy in tops:
        for k in range(4):
            px[cx, cy + k] = RGB["lavender"]
            if k % 2 == 0:
                px[cx - 1, cy + k] = RGB["lavenderLight"]; px[cx + 1, cy + k] = RGB["lavenderDark"]
    if stage == 2:
        for p in ((4, 8), (7, 7), (11, 8)):
            px[p] = RGB["lavenderLight"]
    return i


def saffron(stage):
    i = blank(); px = i.load()
    for x in (4, 8, 12):
        px[x, 13] = px[x, 12] = RGB["leafDark"]
    blob(i, 8, 12, 5.5, 2, "leaf")
    for cx in (4.5, 8, 11.5):
        if stage == 2:
            blob(i, cx, 9, 1.6, 2.2, "lavender")
        else:
            blob(i, cx, 8.5, 2.4, 3, "lavender"); blob(i, cx, 10, 1.6, 1.5, "lavender")
            ix = int(cx); px[ix, 7] = RGB["saffron"]; px[ix, 6] = RGB["saffronLight"]; px[ix + 1, 7] = RGB["saffronDark"]
    return i


def dragonfruit(stage):
    i = blank(); px = i.load()
    for y in range(3, 14):
        px[7, y] = px[8, y] = RGB["leaf"]
    for y in range(6, 9):
        px[5, y] = px[4, y] = RGB["leaf"]
    px[5, 8] = px[4, 8] = RGB["leaf"]
    for y in range(5, 8):
        px[10, y] = px[11, y] = RGB["leaf"]
    px[10, 5] = px[11, 5] = RGB["leaf"]
    px[8, 13] = px[7, 13] = RGB["leafDark"]
    if stage == 3:
        blob(i, 13, 8, 2.2, 2.8, "dragon"); blob(i, 3, 10, 2.2, 2.8, "dragon")
        px[13, 7] = px[3, 9] = RGB["dragonLight"]; px[14, 10] = px[2, 12] = RGB["leaf"]; px[13, 5] = px[3, 7] = RGB["leaf"]
    else:
        px[3, 10] = px[13, 8] = RGB["dragonLight"]; px[2, 9] = px[14, 7] = RGB["leafLight"]
    return outline(i) if stage == 3 else i


def world_trader_cart():
    """Gezgin tüccarın arabası: mavi-beyaz çizgili tente, tekerlek ve sandıklar (16x16)."""
    i = blank(); px = i.load()
    rect(i, 1, 10, 14, 12, "wood"); rect(i, 1, 12, 14, 12, "woodDark")
    for k in range(7):
        rect(i, 1 + k * 2, 3, 2 + k * 2, 5, "canvasBlue" if k % 2 == 0 else "canvas")
    rect(i, 1, 6, 14, 6, "shirtDark"); rect(i, 2, 7, 2, 10, "woodDark"); rect(i, 13, 7, 13, 10, "woodDark")
    rect(i, 4, 8, 6, 9, "pumpkin"); rect(i, 8, 8, 10, 9, "tomato"); px[5, 8] = RGB["pumpkinLight"]; px[9, 8] = RGB["tomatoLight"]
    ImageDraw.Draw(i).ellipse([2, 11, 5, 14], fill=RGB["woodDark"]); ImageDraw.Draw(i).ellipse([10, 11, 13, 14], fill=RGB["woodDark"])
    px[3, 12] = px[11, 12] = RGB["woodLight"]
    return outline(i)


def icon_merchant():
    i = blank(); px = i.load()
    for k in range(6):
        rect(i, 2 + k * 2, 3, 3 + k * 2, 6, "canvasBlue" if k % 2 == 0 else "canvas")
    rect(i, 2, 7, 13, 7, "shirtDark"); rect(i, 3, 8, 3, 13, "woodDark"); rect(i, 12, 8, 12, 13, "woodDark")
    rect(i, 4, 11, 11, 13, "wood"); rect(i, 6, 9, 9, 10, "gold")
    return outline(i)


def icon_mine():
    i = blank(); px = i.load()
    for k in range(10):  # sap: sol alttan sağ üste
        px[3 + k, 13 - k] = RGB["woodDark"]; px[4 + k, 13 - k] = RGB["wood"]
    for (x, y) in [(3, 3), (4, 2), (5, 2), (6, 1), (7, 1), (8, 1), (9, 1), (10, 2), (11, 2), (12, 3), (13, 4), (13, 5), (14, 6), (4, 3), (5, 3), (6, 2), (7, 2), (8, 2), (9, 2), (10, 3), (11, 3), (12, 4), (12, 5)]:
        px[x, y] = RGB["silver"]
    for (x, y) in [(6, 1), (7, 1), (8, 1), (9, 1)]:
        px[x, y] = RGB["silverDark"]
    px[3, 3] = RGB["silverDark"]; px[14, 6] = RGB["silverDark"]
    rect(i, 7, 3, 8, 3, "silver")
    return outline(i)


def main():
    os.makedirs(ASSETS, exist_ok=True)
    with open(os.path.join(ASSETS, "palette.json"), "w") as f:
        json.dump(PALETTE, f, indent=2); f.write("\n")
    crops = ["carrot", "tomato", "potato", "strawberry", "corn", "pumpkin", "apple", "cabbage", "pepper", "melon", "grape", "lavender", "saffron", "dragonfruit"]
    makers = {"carrot": carrot, "tomato": tomato, "potato": potato,
              "strawberry": strawberry, "corn": corn, "pumpkin": pumpkin, "apple": apple,
              "cabbage": cabbage, "pepper": pepper, "melon": melon, "grape": grape,
              "lavender": lavender, "saffron": saffron, "dragonfruit": dragonfruit}
    sheet = Image.new("RGBA", (S * 4, S * len(crops)), (0, 0, 0, 0))
    for r, c in enumerate(crops):
        frames = [sprout(), young_for(c), makers[c](2), makers[c](3)]
        for k, fr in enumerate(frames):
            sheet.paste(fr, (k * S, r * S))
    sheet.save(os.path.join(ASSETS, "crops.png"))
    minis_sheet(sheet, crops).save(os.path.join(ASSETS, "cropmini.png"))
    tiles().save(os.path.join(ASSETS, "tiles.png"))
    evolved = ["fire_tomato", "golden_potato", "sweet_apple", "royal_pumpkin", "egg", "sardine", "carp", "trout", "goldfish", "milk", "pickle", "hot_sauce", "meze", "melon_juice", "feast", "wine", "cheese", "fruit_apple", "fruit_pear", "fruit_cherry", "fruit_peach", "fish_soup", "smoked_fish", "perch", "pike", "salmon", "eel", "koi", "lavender_tea", "saffron_rice", "lavender_wine", "royal_banquet", "dragon_sorbet", "honey_cake", "mead", "wool_basket", "wool_cloak", "honey", "wool"]  # ITEM_ROWS (overlay.js) ile aynı sıra
    item_makers = [item_fire_tomato, item_golden_potato, item_sweet_apple, item_royal_pumpkin, item_egg,
                   lambda: fish("silver", "silverDark"), lambda: fish("carrot", "carrotDark"),
                   lambda: fish("pink", "pinkDark"), lambda: fish("gold", "goldDark", "corn"),
                   item_milk, item_pickle, item_hot_sauce, item_meze, item_melon_juice, item_feast, item_wine, item_cheese,
                   lambda: item_fruit("apple"), lambda: item_fruit("pear"), lambda: item_fruit("cherry"), lambda: item_fruit("peach"),
                   item_fish_soup, item_smoked_fish, item_perch, item_pike, item_salmon, item_eel, item_koi,
                   item_lavender_tea, item_saffron_rice, item_lavender_wine, item_royal_banquet, item_dragon_sorbet,
                   item_honey_cake, item_mead, item_wool_basket, item_wool_cloak, item_honey, item_wool]
    items = Image.new("RGBA", (S, S * len(evolved)), (0, 0, 0, 0))
    for r, mk in enumerate(item_makers):
        items.paste(mk(), (0, r * S))
    items.save(os.path.join(ASSETS, "items.png"))
    orch_kinds = ["apple", "pear", "cherry", "peach"]
    orch = Image.new("RGBA", (S * 4, S * len(orch_kinds)), (0, 0, 0, 0))
    for r, kd in enumerate(orch_kinds):
        for k in range(4):
            orch.paste(orchard_tree(kd, k), (k * S, r * S))
    orch.save(os.path.join(ASSETS, "orchard.png"))
    ui_names = ["coin", "star", "bag", "merge", "spring", "summer", "autumn", "winter", "farmer", "seller", "planter", "lock", "fisher", "trophy", "rain", "drought", "frost", "greenhouse", "seed", "sound_on", "sound_off", "fertilizer", "stall", "training", "orders", "coord", "festival", "gear", "merchant", "mine", "storm", "hail", "cover", "scarecrow", "well"]
    ui_makers = [icon_coin, icon_star, icon_bag, icon_merge, icon_spring, icon_summer, icon_autumn, icon_winter, icon_farmer, icon_seller, icon_planter, icon_lock, icon_fisher, icon_trophy, icon_rain, icon_drought, icon_frost, icon_greenhouse, icon_seed, lambda: icon_sound(True), lambda: icon_sound(False), icon_fertilizer, icon_stall, icon_training, icon_orders, icon_coord, icon_festival, icon_gear, icon_merchant, icon_mine, icon_storm, icon_hail, icon_cover, icon_scarecrow, icon_well]
    ui = Image.new("RGBA", (S * len(ui_names), S), (0, 0, 0, 0))
    for k, mk in enumerate(ui_makers):
        ui.paste(mk(), (k * S, 0))
    ui.save(os.path.join(ASSETS, "ui.png"))
    sk = Image.new("RGBA", (8 * len(SKILL_ICON_NAMES), 8), (0, 0, 0, 0))
    for k, n in enumerate(SKILL_ICON_NAMES):
        sk.paste(skill_icon(n), (k * 8, 0))
    sk.save(os.path.join(ASSETS, "skills.png"))
    season_tiles().save(os.path.join(ASSETS, "seasons.png"))
    pl = Image.new("RGBA", (S * 2, S), (0, 0, 0, 0))
    pl.paste(player_frame(0), (0, 0)); pl.paste(player_frame(1), (S, 0))
    pl.save(os.path.join(ASSETS, "player.png"))
    chars = Image.open(os.path.join(ASSETS, "chars.png")).convert("RGBA")  # 32 px Pixellab sayfası: tools/art/build_chars32.py üretir, burada yeniden çizilmez
    animals_sheet().save(os.path.join(ASSETS, "animals.png"))
    world_names = ["depo", "coop", "pond", "tree", "tree_autumn", "tree_winter", "bush", "fence", "tuft", "flower", "stone", "path", "hen", "cobble", "brick", "furrow", "fence_v", "fence_post", "fountain", "lamp", "pot_flower", "hedge", "house", "greenhouse", "barn", "cow", "board", "stall", "tall_grass", "reed", "lily", "rocks", "flower_bed", "leaf_pile", "snow_mound", "dirt", "step"]
    # T59: bina aşamaları, depo doluluğu ve kış çatı karı (sona eklenir; sıra WORLD_ICONS ile aynı)
    stage_sprites = [("house2", lambda: world_house(1)), ("house3", lambda: world_house(2)), ("greenhouse2", lambda: world_greenhouse(1)), ("greenhouse3", lambda: world_greenhouse(2)),
                     ("coop2", lambda: world_coop(1)), ("coop3", lambda: world_coop(2)), ("barn2", lambda: world_barn(1)), ("barn3", lambda: world_barn(2)),
                     ("depo_fill1", lambda: depo_fill(1)), ("depo_fill2", lambda: depo_fill(2)), ("depo_fill3", lambda: depo_fill(3))]
    snow_of = {"house": world_house(0), "house2": world_house(1), "house3": world_house(2), "greenhouse": world_greenhouse(0), "greenhouse2": world_greenhouse(1), "greenhouse3": world_greenhouse(2),
               "depo": world_depo(), "coop": world_coop(0), "coop2": world_coop(1), "coop3": world_coop(2), "barn": world_barn(0), "barn2": world_barn(1), "barn3": world_barn(2)}
    world_names += [n for n, _ in stage_sprites] + ["snow_" + n for n in snow_of] + ["trader_cart", "hive"]
    wd = Image.new("RGBA", (S * len(world_names), S), (0, 0, 0, 0))
    wd.paste(world_depo(), (0, 0)); wd.paste(world_coop(), (S, 0)); wd.paste(world_pond(), (2 * S, 0))
    for k, mk in enumerate([lambda: deco_tree("leaf", "leafLight", "leafDark"), lambda: deco_tree("carrot", "carrotLight", "carrotDark"),
                            lambda: deco_tree("leafDark", "leaf", "outline", True), deco_bush, deco_fence, deco_tuft, deco_flower,
                            deco_stone, deco_path, deco_hen, tile_cobble, tile_brick, tile_furrow, deco_fence_v, deco_fence_post, world_fountain, deco_lamp, deco_pot_flower, deco_hedge, world_house, world_greenhouse, world_barn, world_cow, world_board, world_stall, deco_tall_grass, deco_reed, deco_lily, deco_rocks, deco_flower_bed, deco_leaf_pile, deco_snow_mound, tile_dirt, deco_step]):
        wd.paste(mk(), ((3 + k) * S, 0))
    extra = [mk() for _, mk in stage_sprites] + [snow_cap(img) for img in snow_of.values()] + [world_trader_cart(), world_hive()]
    for k, img in enumerate(extra):
        wd.paste(img, ((37 + k) * S, 0))
    wd.save(os.path.join(ASSETS, "world.png"))
    manifest = {
        "crops": {"file": "crops.png", "frameSize": S, "frames": 4, "rows": crops,
                  "description": "Satır = ürün (rows sırası), sütun = büyüme: 0 filiz, 1 genç, 2 büyük, 3 olgun"},
        "cropmini": {"file": "cropmini.png", "frameSize": 8, "frames": 4, "rows": crops, "kinds": MINI_KIND,
                     "description": "T60: satır = ürün (crops sırası, satır yüksekliği 16); x 0-31: 8x8 küçük bitki (4 büyüme karesi), x 32-63: 8x16 uzun bitki; kinds: sq / tall / big (yayılan: büyük kare)"},
        "items": {"file": "items.png", "frameSize": S, "frames": 1, "rows": evolved,
                  "description": "Satır = evrimleşmiş ürün (rows sırası), tek kare"},
        "orchard": {"file": "orchard.png", "frameSize": S, "frames": 4, "rows": orch_kinds,
                    "description": "Bahçe ağaçları: satır = tür (rows sırası), sütun = 0 fidan, 1 genç, 2 olgun, 3 meyveli"},
        "ui": {"file": "ui.png", "frameSize": S, "frames": len(ui_names), "columns": ui_names,
               "description": "Tek satır simge: sütun sırası columns"},
        "skills": {"file": "skills.png", "frameSize": 8, "frames": len(SKILL_ICON_NAMES), "columns": SKILL_ICON_NAMES,
                   "description": "Yetenek düğümü simgeleri (8x8, açık renkli siluet): sütun sırası columns"},
        "player": {"file": "player.png", "frameSize": S, "frames": 2,
                   "description": "Karakter, sağa bakar: kare 0 duruş, kare 1 adım (sola bakarken oyun çevirir)"},
        "chars": {"file": "chars.png", "frameSize": 32, "frames": len(CHAR_FRAMES), "rows": list(CHAR_ROLES), "columns": CHAR_FRAMES,
                  "description": "T56/T118: 32 px Pixellab karakterleri (tools/art/build_chars32.py); satır = rol (rows), sütun = kare (columns): down/up/side 0-3 yürüme (0,2 adım, 1,3 geçiş), dig kazma, pull çekme, give uzatma, fish olta; sağa bakar"},
        "animals": {"file": "animals.png", "frameSize": S, "frames": 4, "rows": ["hen", "cow", "sheep", "dog", "cat"], "columns": ["stand", "walk", "act0", "act1"],
                    "description": "T56: satır = hayvan (tavuk, inek, koyun, köpek, kedi); sütun: duruş, adım, 2 kare yemleme/otlama; sağa bakar"},
        "world": {"file": "world.png", "frameSize": S, "frames": len(world_names), "columns": world_names,
                  "description": "Dünya nesneleri: sütun sırası columns"},
        "seasons": {"file": "seasons.png", "frameSize": S, "frames": 4, "columns": SEASON_IDS,
                    "description": "Satır 0 mevsimlik zemin, satır 1 mevsimlik tarla toprağı, satır 2-4 çim varyasyonları (T58); sütun = mevsim (columns sırası)"},
        "tiles": {"file": "tiles.png", "frameSize": S, "frames": 3,
                  "description": "Kare 0 toprak, 1 çimen, 2 sürülmüş toprak"},
        "mine": {"file": "mine.png", "frameSize": 40, "frames": 5, "columns": ["copper_vein", "crate", "barrel", "lantern", "fence"],
                 "description": "SpriteCook ile üretilen maden sahnesi nesneleri (40x40, alta hizalı); kaynaklar tools/art/spritecook, derleme tools/art/build_mine.py"},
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
        for name, img in (("seasons", season_tiles()), ("ui", ui), ("player", pl), ("chars", chars), ("world", wd)):
            bg = Image.new("RGBA", img.size, (90, 90, 90, 255)); bg.alpha_composite(img)
            bg.resize((bg.width * 8, bg.height * 8), Image.NEAREST).save(prev.replace(".png", "_" + name + ".png"))


if __name__ == "__main__":
    main()
