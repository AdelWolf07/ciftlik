#!/usr/bin/env python3
"""ham/*.png -> ../../../assets/village.png (köy objeleri, yatay şerit) + manifest girdisi için ölçüler.
Arka plan: kenardan taşırma (tolerans) ile şeffaflaşır; filigran şeridi kırpılır; küçültme + 24 renk."""
import os, sys, json
from PIL import Image
from collections import deque
D = os.path.dirname(os.path.abspath(__file__))
ASSETS = os.path.join(D, "..", "..", "..", "assets")
SPRITES = [("maden", 64, 56), ("oduncu", 64, 56), ("demirci", 64, 56), ("tezgah", 48, 48)]  # ad, en, boy
def sil(im, tol=70, pembe=True, oran=0.5):
    im = im.convert("RGBA"); w, h = im.size; px = im.load()
    bg = px[2, 2][:3]
    d = lambda c: sum(abs(c[i] - bg[i]) for i in range(3))
    seen = [[False] * w for _ in range(h)]; q = deque((x, y) for x in (0, w - 1) for y in range(h)); q.extend((x, y) for y in (0, h - 1) for x in range(w))
    while q:
        x, y = q.popleft()
        if not (0 <= x < w and 0 <= y < h) or seen[y][x]: continue
        seen[y][x] = True
        if d(px[x, y]) > tol: continue
        px[x, y] = (0, 0, 0, 0)
        q.extend(((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)))
    # gölge ve kenar kalıntısı: şeffafa bitişik pembe tonlu pikseller de silinir (dış kenardan taşırma)
    pink = lambda c: c[0] > 110 and c[2] > oran * c[0] and c[0] - c[1] > 60
    q = deque((x, y) for y in range(h) for x in range(w) if pembe and px[x, y][3] == 0)
    while q:
        x, y = q.popleft()
        for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= nx < w and 0 <= ny < h and px[nx, ny][3] and pink(px[nx, ny]):
                px[nx, ny] = (0, 0, 0, 0); q.append((nx, ny))
    return im
def kes(im, en, boy):
    bb = im.getbbox(); im = im.crop(bb)
    s = min(en / im.width, boy / im.height); im = im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)
    a = im.split()[3].point(lambda v: 255 if v > 128 else 0)
    q = im.convert("RGB").quantize(24, dither=Image.NONE).convert("RGBA"); q.putalpha(a)
    return q
def main():
    sheet_w = sum(w for _, w, _ in SPRITES); sheet = Image.new("RGBA", (sheet_w, 56)); x = 0; meta = {}
    for ad, w, h in SPRITES:
        ham = Image.open(os.path.join(D, "ham", f"{ad}_1.png")).crop((0, 0, 768, 700))
        s = kes(sil(ham), w, h); sheet.paste(s, (x + (w - s.width) // 2, h - s.height + (56 - h)), s); meta[ad] = {"x": x, "w": w, "h": h}; x += w
    sheet.save(os.path.join(ASSETS, "village.png")); print(json.dumps(meta))
if __name__ == "__main__": main()
