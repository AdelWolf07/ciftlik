#!/usr/bin/env python3
"""ham/agac*_<tohum>.png -> assets/trees.png (24x28 kareler: yaz, sonbahar, kış; alta hizalı). Arka plan silme yap.py'deki sil/kes ile."""
import os, sys, json
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from yap import sil, kes, ASSETS, D
SPRITES = ["agac", "agac_sonbahar", "agac_kis"]; W, H = 24, 28
def main():
    sheet = Image.new("RGBA", (W * len(SPRITES), H))
    for i, ad in enumerate(SPRITES):
        ham = Image.open(os.path.join(D, "ham", f"{ad}_1.png")).crop((0, 0, 768, 700)).convert("RGBA"); px = ham.load(); bg = px[2, 2][:3]
        for y in range(ham.height):
            for x in range(ham.width):
                r, g, b = px[x, y][:3]
                if sum(abs(px[x, y][c] - bg[c]) for c in range(3)) < 90 or (r > 190 and b > g + 15 and r - g > 50): px[x, y] = (0, 0, 0, 0)
        s = kes(sil(ham), W, H); sheet.paste(s, (i * W + (W - s.width) // 2, H - s.height), s)
    sheet.save(os.path.join(ASSETS, "trees.png")); print(json.dumps(SPRITES))
if __name__ == "__main__": main()
