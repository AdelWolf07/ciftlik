# Maden sahnesi görselleri: SpriteCook çıktıları (tools/art/spritecook/) -> assets/mine.png (200x40, 5 kare 40x40, alta hizalı).
# Kareler: 0 bakır cevher damarı, 1 sandık, 2 varil, 3 fener, 4 çit. Kullanım: python3 game/tools/art/build_mine.py
import os
import numpy as np
from PIL import Image
here = os.path.dirname(os.path.abspath(__file__))
src = lambda n: Image.open(os.path.join(here, "spritecook", n)).convert("RGBA")
out = Image.new("RGBA", (200, 40))
def put(i, im):
    bb = im.getbbox(); im = im.crop(bb)
    im = im.resize((max(1, round(im.width / 2)), max(1, round(im.height / 2))), Image.BOX)
    a = np.array(im); a[:, :, 3] = np.where(a[:, :, 3] >= 128, 255, 0); im = Image.fromarray(a)
    out.paste(im, (i * 40 + (40 - im.width) // 2, 40 - im.height), im)
put(0, src("cevher_bakir.png"))
sheet = src("koy_susleri.png")
for i, (x0, x1) in enumerate([(0, 45), (53, 93), (110, 138), (151, 197)]):
    put(i + 1, sheet.crop((x0, 0, x1, sheet.height)))
out.save(os.path.join(here, "..", "..", "assets", "mine.png"))
