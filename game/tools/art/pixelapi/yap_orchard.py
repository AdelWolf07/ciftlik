#!/usr/bin/env python3
"""ham/orch_<tür>_3_81.png -> ../../../assets/orchard.png sütun 3 (meyveli ağaç, 16x16; satırlar manifest orchard.rows). Diğer kareler mevcut şeritten korunur. --karsilastir <png>: eski/yeni yan yana, orchard.png'ye dokunmaz."""
import os, sys, json
from PIL import Image
from yap import sil, ASSETS
from yap_urun import KOYU
D = os.path.dirname(os.path.abspath(__file__))
SATIRLAR = json.load(open(os.path.join(ASSETS, "manifest.json")))["orchard"]["rows"]
def kare(ad):
    ham = Image.open(os.path.join(D, "ham", f"orch_{ad}_3_81.png")).crop((0, 0, 512, 470))
    im = sil(ham, 60, False, 0.3); im = im.crop(im.getbbox())
    s = min(16 / im.width, 16 / im.height); im = im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.BOX)
    a = im.split()[3].point(lambda v: 255 if v > 110 else 0)
    q = im.convert("RGB").quantize(14, dither=Image.NONE).convert("RGBA"); q.putalpha(a)
    out = Image.new("RGBA", (16, 16)); out.paste(q, ((16 - q.width) // 2, 16 - q.height), q)
    px = out.load(); keep = [(x, y) for y in range(16) for x in range(16) if px[x, y][3]]
    for x, y in keep:
        for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= nx < 16 and 0 <= ny < 16 and not px[nx, ny][3]: px[nx, ny] = KOYU
    return out
def main():
    yol = os.path.join(ASSETS, "orchard.png"); eski = Image.open(yol).convert("RGBA"); sheet = eski.copy()
    if "--karsilastir" in sys.argv:
        sheet = Image.new("RGBA", (16 * 2, 16 * len(SATIRLAR)), (110, 150, 80, 255))
        for r, a in enumerate(SATIRLAR): sheet.alpha_composite(eski.crop((48, 16 * r, 64, 16 * r + 16)), (0, 16 * r)); sheet.alpha_composite(kare(a), (16, 16 * r))
        sheet.resize((sheet.width * 8, sheet.height * 8), Image.NEAREST).save(sys.argv[sys.argv.index("--karsilastir") + 1]); return
    for r, a in enumerate(SATIRLAR):
        sheet.paste(Image.new("RGBA", (16, 16)), (48, 16 * r)); sheet.paste(kare(a), (48, 16 * r))
    sheet.save(yol); print("orchard.png", sheet.size)
if __name__ == "__main__": main()
