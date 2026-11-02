#!/usr/bin/env python3
"""ham/ui_*_1.png -> ../../../assets/ui.png (16x16 arayüz simgeleri, yatay şerit; sıra = core.js UI_ICONS). Ham görseli olmayan simgeler (karakter ve ses simgeleri) mevcut şeritten korunur."""
import os, re
from PIL import Image
from yap import sil, ASSETS
from yap_esya import ikon as _ikon
D = os.path.dirname(os.path.abspath(__file__))
SIRA = re.search(r"const UI_ICONS = \[(.*?)\]", open(os.path.join(ASSETS, "..", "src", "core.js")).read()).group(1).replace('"', "").replace(" ", "").split(",")
ATLA = {"spring", "drought", "greenhouse", "training", "festival"}  # üretim okunaksız çıktı: eski çizim kalır
def main():
    yol = os.path.join(ASSETS, "ui.png"); eski = Image.open(yol)
    sheet = Image.new("RGBA", (16 * len(SIRA), 16))
    for i, ad in enumerate(SIRA):
        ham = os.path.join(D, "ham", f"ui_{ad}_1.png")
        sheet.paste(_ikon(ad, "ui") if os.path.exists(ham) and ad not in ATLA else eski.crop((16 * i, 0, 16 * i + 16, 16)), (16 * i, 0))
    sheet.save(yol); print("ui.png", sheet.size)
if __name__ == "__main__": main()
