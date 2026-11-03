#!/usr/bin/env python3
"""ham/dunya_<ad>_<tohum>.png -> ../../../assets/world.png (16x16 dünya süsleri; sütun sırası manifest world.columns). Ham görseli olmayan sütunlar mevcut şeritten korunur.
Kullanım: yap_dunya.py [--karsilastir]: mevcut ve yeni simgeleri yan yana büyütüp ham/../karsilastir.png yazar, world.png'ye dokunmaz."""
import os, sys, json
from PIL import Image
import yap_esya
from yap import ASSETS
D = os.path.dirname(os.path.abspath(__file__))
SUTUN = json.load(open(os.path.join(ASSETS, "manifest.json")))["world"]["columns"]
SEC = {"tree": 41, "tree_autumn": 41, "bush": 41, "stone": 41, "fountain": 42}  # seçilen tohumlar (karşılaştırma: --karsilastir <png>); lamba, kış ağacı, çiçek ve çit okunaksız çıktığı için eski çizimde kalır
def tohumlar(ad): return sorted(int(f.rsplit("_", 1)[1][:-4]) for f in os.listdir(os.path.join(D, "ham")) if f.startswith(f"dunya_{ad}_"))
def main():
    yol = os.path.join(ASSETS, "world.png"); eski = Image.open(yol).convert("RGBA")
    if "--karsilastir" in sys.argv:
        adlar = [a for a in SUTUN if tohumlar(a)]; sheet = Image.new("RGBA", (16 * 4, 16 * len(adlar)), (110, 150, 80, 255))
        for r, a in enumerate(adlar):
            sheet.alpha_composite(eski.crop((16 * SUTUN.index(a), 0, 16 * SUTUN.index(a) + 16, 16)), (0, 16 * r))
            for c, s in enumerate(tohumlar(a)[:3]): yap_esya.TOHUM[a] = s; sheet.alpha_composite(yap_esya.ikon(a, "dunya"), (16 * (c + 1), 16 * r))
        sheet.resize((sheet.width * 6, sheet.height * 6), Image.NEAREST).save(sys.argv[sys.argv.index("--karsilastir") + 1]); return
    yap_esya.TOHUM.update(SEC); sheet = eski.copy()
    for a, s in SEC.items():
        i = SUTUN.index(a); sheet.paste(Image.new("RGBA", (16, 16)), (16 * i, 0)); sheet.paste(yap_esya.ikon(a, "dunya"), (16 * i, 0))
    sheet.save(yol); print("world.png", sheet.size)
if __name__ == "__main__": main()
