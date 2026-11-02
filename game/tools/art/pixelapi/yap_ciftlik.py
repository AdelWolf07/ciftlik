#!/usr/bin/env python3
"""ham/<ad>_<tohum>.png -> assets/farm.png (çiftlik binaları, 48x48 kareler, alta hizalı). Sıra: SPRITES.
Arka plan silme, küçültme ve renk indirgeme yap.py'deki kes/sil ile aynıdır."""
import os, sys, json
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from yap import sil, kes, ASSETS, D
SPRITES = ["depo", "ev", "sera", "kumes", "ahir", "ev2", "ev3", "sera2", "sera3", "kumes2", "kumes3", "ahir2", "ahir3"]  # farm.png sütun sırası (core.js FARM_ICONS ile aynı sıra: depo, house, greenhouse, coop, barn)
T = int(sys.argv[1]) if len(sys.argv) > 1 else 1
def kar(im):
    """Çatıya kar: her sütunda üstten başlayıp ilk opak pikselden ~4 piksel aşağıya, kırmızı/kahve baskın (çatı) pikselleri beyazlatır."""
    im = im.copy(); px = im.load()
    for x in range(im.width):
        top = next((y for y in range(im.height) if px[x, y][3]), None)
        if top is None: continue
        for y in range(top, min(im.height, top + 5)):
            r, g, b, a = px[x, y]
            if a and r > b + 25 and r >= g: px[x, y] = (236 - (y - top) * 6, 242 - (y - top) * 5, 250, 255)
    return im
def main():
    yol = os.path.join(ASSETS, "farm.png"); eski = Image.open(yol).convert("RGBA") if os.path.exists(yol) else None
    sheet = Image.new("RGBA", (48 * len(SPRITES), 96))  # üst satır: normal, alt satır: kış (çatıya kar)
    for i, ad in enumerate(SPRITES):
        if not os.path.exists(os.path.join(D, "ham", f"{ad}_{T}.png")):  # ham yoksa mevcut sütun korunur
            if eski and eski.width >= 48 * (i + 1): sheet.paste(eski.crop((i * 48, 0, i * 48 + 48, 48)), (i * 48, 0))
            continue
        ham = Image.open(os.path.join(D, "ham", f"{ad}_{T}.png")).crop((0, 0, 768, 700))
        ham = ham.convert("RGBA"); bg = ham.getpixel((2, 2))[:3]; px = ham.load()  # kapı aralığı gibi içeride kalan zemin renkleri de silinir
        for y in range(ham.height):
            for x in range(ham.width):
                r, g_, b_ = px[x, y][:3]
                if sum(abs(px[x, y][c] - bg[c]) for c in range(3)) < 90 or (r > 190 and b_ > g_ + 15 and r - g_ > 50): px[x, y] = (0, 0, 0, 0)  # zemin ve cam arkasından görünen pembe
        s = kes(sil(ham), 48, 48); sheet.paste(s, (i * 48 + (48 - s.width) // 2, 48 - s.height), s)
    for i in range(len(SPRITES)): sheet.paste(kar(sheet.crop((i * 48, 0, i * 48 + 48, 48))), (i * 48, 48))
    sheet.save(yol); print(json.dumps(SPRITES))
if __name__ == "__main__": main()
