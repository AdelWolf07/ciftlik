#!/usr/bin/env python3
"""ham/urun_*_1.png -> ../../../assets/produce.png (16x16 hasat ikonları, dikey şerit, sıra = SIRA). Eski crops.png çizimi yedek kalır."""
import os
from PIL import Image
from yap import sil, ASSETS
D = os.path.dirname(os.path.abspath(__file__))
SIRA = ["carrot", "tomato", "potato", "strawberry", "corn", "pumpkin", "apple", "cabbage", "pepper", "melon", "grape", "lavender", "saffron", "dragonfruit"]
KOYU = (43, 29, 20, 255)  # oyunun ortak dış çizgi rengi
TOHUM = {"lavender": 2, "saffron": 2, "dragonfruit": 3}
def ikon(ad, tohum=None):
    tohum = tohum or TOHUM.get(ad, 1)
    ham = Image.open(os.path.join(D, "ham", f"urun_{ad}_{tohum}.png")).crop((0, 0, 512, 470))
    im = sil(ham, 60, ad != "dragonfruit", 0.3); im = im.crop(im.getbbox())  # ejder meyvesi pembe: cyan zeminde üretilir, pembe temizliği kapalı
    s = min(13 / im.width, 13 / im.height); im = im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.BOX)
    a = im.split()[3].point(lambda v: 255 if v > 110 else 0)
    q = im.convert("RGB").quantize(12, dither=Image.NONE).convert("RGBA"); q.putalpha(a)
    out = Image.new("RGBA", (16, 16)); out.paste(q, ((16 - q.width) // 2, 14 - q.height), q)
    px = out.load(); keep = [(x, y) for y in range(16) for x in range(16) if px[x, y][3]]
    for x, y in keep:  # 1 px koyu dış çizgi
        for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= nx < 16 and 0 <= ny < 16 and not px[nx, ny][3]: px[nx, ny] = KOYU
    return out
def main():
    sheet = Image.new("RGBA", (16, 16 * len(SIRA)))
    eski = Image.open(os.path.join(ASSETS, "produce.png"))  # ham/ git dışı: ham görseli olmayan ürünler mevcut şeritten korunur
    ESKI = ["carrot", "strawberry", "corn", "cabbage", "pepper", "melon", "grape", "lavender", "saffron", "dragonfruit"]
    for i, ad in enumerate(SIRA):
        var = os.path.exists(os.path.join(D, "ham", f"urun_{ad}_{TOHUM.get(ad, 1)}.png"))
        sheet.paste(ikon(ad) if var else eski.crop((0, 16 * ESKI.index(ad), 16, 16 * ESKI.index(ad) + 16)), (0, 16 * i))
    sheet.save(os.path.join(ASSETS, "produce.png")); print("produce.png", sheet.size)
if __name__ == "__main__": main()
