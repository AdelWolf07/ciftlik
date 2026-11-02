#!/usr/bin/env python3
"""ham/damar_*.png -> assets/damarlar.png (4 kare 40x40, alta hizalı): demir, kömür, gümüş, altın cevher damarı."""
import os
from PIL import Image
from yap import sil, kes, D, ASSETS
AD = ["demir", "komur", "gumus", "altin"]
out = Image.new("RGBA", (40 * len(AD), 40))
for i, ad in enumerate(AD):
    s = kes(sil(Image.open(os.path.join(D, "ham", f"damar_{ad}_{2 if ad == "demir" else 1}.png")).crop((0, 0, 768, 700))), 38, 36)
    out.paste(s, (i * 40 + (40 - s.width) // 2, 40 - s.height), s)
out.save(os.path.join(ASSETS, "damarlar.png"))
