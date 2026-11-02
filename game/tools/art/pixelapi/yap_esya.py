#!/usr/bin/env python3
"""ham/esya_*_1.png -> ../../../assets/items.png (16x16 eşya ikonları, dikey şerit, sıra = manifest items.rows). Ham görseli olmayan satırlar mevcut şeritten korunur."""
import os, json
from PIL import Image
from yap import sil, ASSETS
from yap_urun import KOYU
D = os.path.dirname(os.path.abspath(__file__))
SATIRLAR = json.load(open(os.path.join(ASSETS, "manifest.json")))["items"]["rows"]
TOHUM = {"dragon_sorbet": 3}
def ikon(ad, onek="esya", pembe=True, delik=False):
    ham = Image.open(os.path.join(D, "ham", f"{onek}_{ad}_{TOHUM.get(ad, 1)}.png")).crop((0, 0, 512, 470))
    im = sil(ham, 60, pembe, 0.3)
    if delik:  # kapalı delikler (çark ortası) kenardan taşırmayla silinmez: zemin rengine yakın her piksel gider
        bg = im.getpixel((2, 2)) if im.getpixel((2, 2))[3] else ham.convert("RGBA").getpixel((2, 2)); px = im.load()
        for y in range(im.height):
            for x in range(im.width):
                c = px[x, y]
                if c[3] and c[0] > 110 and c[2] > 0.3 * c[0] and c[0] - c[1] > 60: px[x, y] = (0, 0, 0, 0)
    # kırıntı temizliği: en büyük parçanın %2'sinden küçük kopuk parçalar (konfeti, filigran artığı) silinir
    px = im.load(); w, h = im.size; etiket = {}; boyut = []
    for y0 in range(h):
        for x0 in range(w):
            if px[x0, y0][3] and (x0, y0) not in etiket:
                k = len(boyut); etiket[(x0, y0)] = k; yig = [(x0, y0)]; n = 0
                while yig:
                    x, y = yig.pop(); n += 1
                    for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                        if 0 <= nx < w and 0 <= ny < h and px[nx, ny][3] and (nx, ny) not in etiket: etiket[(nx, ny)] = k; yig.append((nx, ny))
                boyut.append(n)
    for (x, y), k in etiket.items():
        if boyut[k] < 0.02 * max(boyut): px[x, y] = (0, 0, 0, 0)
    im = im.crop(im.getbbox())
    s = min(13 / im.width, 13 / im.height); im = im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.BOX)
    a = im.split()[3].point(lambda v: 255 if v > 110 else 0)
    q = im.convert("RGB").quantize(12, dither=Image.NONE).convert("RGBA"); q.putalpha(a)
    out = Image.new("RGBA", (16, 16)); out.paste(q, ((16 - q.width) // 2, 14 - q.height), q)
    px = out.load(); keep = [(x, y) for y in range(16) for x in range(16) if px[x, y][3]]
    for x, y in keep:
        for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= nx < 16 and 0 <= ny < 16 and not px[nx, ny][3]: px[nx, ny] = KOYU
    return out
def main():
    yol = os.path.join(ASSETS, "items.png"); eski = Image.open(yol)
    sheet = Image.new("RGBA", (16, 16 * len(SATIRLAR)))
    for i, ad in enumerate(SATIRLAR):
        var = os.path.exists(os.path.join(D, "ham", f"esya_{ad}_{TOHUM.get(ad, 1)}.png"))
        sheet.paste(ikon(ad) if var else eski.crop((0, 16 * i, 16, 16 * i + 16)), (0, 16 * i))
    sheet.save(yol); print("items.png", sheet.size)
if __name__ == "__main__": main()
