#!/usr/bin/env python3
"""ham/<ad>_<tohum>.png -> assets/farm.png (çiftlik binaları, 48x48 kareler, alta hizalı). Sıra: SPRITES.
Arka plan silme, küçültme ve renk indirgeme yap.py'deki kes/sil ile aynıdır."""
import os, sys, json
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from yap import sil, kes, ASSETS, D
SPRITES = ["depo", "ev", "sera", "kumes", "ahir"]  # farm.png sütun sırası (core.js FARM_ICONS ile aynı sıra: depo, house, greenhouse, coop, barn)
T = int(sys.argv[1]) if len(sys.argv) > 1 else 1
def main():
    sheet = Image.new("RGBA", (48 * len(SPRITES), 48))
    for i, ad in enumerate(SPRITES):
        ham = Image.open(os.path.join(D, "ham", f"{ad}_{T}.png")).crop((0, 0, 768, 700))
        ham = ham.convert("RGBA"); bg = ham.getpixel((2, 2))[:3]; px = ham.load()  # kapı aralığı gibi içeride kalan zemin renkleri de silinir
        for y in range(ham.height):
            for x in range(ham.width):
                r, g_, b_ = px[x, y][:3]
                if sum(abs(px[x, y][c] - bg[c]) for c in range(3)) < 90 or (r > 190 and b_ > g_ + 15 and r - g_ > 50): px[x, y] = (0, 0, 0, 0)  # zemin ve cam arkasından görünen pembe
        s = kes(sil(ham), 48, 48); sheet.paste(s, (i * 48 + (48 - s.width) // 2, 48 - s.height), s)
    sheet.save(os.path.join(ASSETS, "farm.png")); print(json.dumps(SPRITES))
if __name__ == "__main__": main()
