#!/usr/bin/env python3
"""ham/evre_<ürün>_<0-3>_1.png -> ../../../assets/crops.png (16x16, 4 büyüme karesi x 14 ürün; satır sırası manifest crops.rows). Ham görseli olmayan kareler mevcut şeritten korunur."""
import os, json
from PIL import Image
from yap import sil, ASSETS
from yap_urun import KOYU
D = os.path.dirname(os.path.abspath(__file__))
SATIRLAR = json.load(open(os.path.join(ASSETS, "manifest.json")))["crops"]["rows"]
BOY = [8, 11, 14, 16]  # evre başına en büyük kenar: bitki büyüdükçe kare dolar
TOHUM = {}
EVRE2 = {"carrot": 32, "strawberry": 31, "potato": 32, "corn": 31, "dragonfruit": 31, "grape": 31, "melon": 32, "pepper": 32, "tomato": 31, "saffron": 62}  # olgun kare (3) ilk üretimde okunaksızdı: istemler_evre2.json ile yeniden üretildi, ham/evre2_*
def kare(ad, evre):
    yol = os.path.join(D, "ham", f"evre2_{ad}_3_{EVRE2[ad]}.png") if evre == 3 and ad in EVRE2 else os.path.join(D, "ham", f"evre_{ad}_{evre}_{TOHUM.get((ad, evre), 1)}.png")
    ham = Image.open(yol).crop((0, 0, 512, 470))
    im = sil(ham, 110 if ad == "saffron" else 60, ad not in ("dragonfruit", "lavender", "saffron"), 0.3); im = im.crop(im.getbbox())
    s = min(BOY[evre] / im.width, BOY[evre] / im.height); im = im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.BOX)
    a = im.split()[3].point(lambda v: 255 if v > 110 else 0)
    q = im.convert("RGB").quantize(12, dither=Image.NONE).convert("RGBA"); q.putalpha(a)
    out = Image.new("RGBA", (16, 16)); out.paste(q, ((16 - q.width) // 2, 15 - q.height), q)
    px = out.load(); keep = [(x, y) for y in range(16) for x in range(16) if px[x, y][3]]
    for x, y in keep:
        for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= nx < 16 and 0 <= ny < 16 and not px[nx, ny][3]: px[nx, ny] = KOYU
    return out
def main():
    yol = os.path.join(ASSETS, "crops.png"); eski = Image.open(yol)
    sheet = Image.new("RGBA", (64, 16 * len(SATIRLAR)))
    for r, ad in enumerate(SATIRLAR):
        for e in range(4):
            var = os.path.exists(os.path.join(D, "ham", f"evre_{ad}_{e}_{TOHUM.get((ad, e), 1)}.png")) or (e == 3 and ad in EVRE2)
            sheet.paste(kare(ad, e) if var else eski.crop((16 * e, 16 * r, 16 * e + 16, 16 * r + 16)), (16 * e, 16 * r))
    sheet.save(yol); print("crops.png", sheet.size)
if __name__ == "__main__": main()
