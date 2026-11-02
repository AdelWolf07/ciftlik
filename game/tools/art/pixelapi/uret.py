#!/usr/bin/env python3
"""pixelapi.dev (FLUX schnell) ile hareketsiz obje üretir; küçük piksel sprite'a indirger.
Anahtar yalnız ortam değişkeninden okunur: PIXELAPI_KEY. Kullanım: uret.py <ad> [tohum]"""
import os, sys, json, time, io, urllib.request, urllib.error
from PIL import Image
API = "https://api.pixelapi.dev"
KEY = os.environ["PIXELAPI_KEY"]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "ham")
STIL = "pixel art, 16-bit style, clean hard edges, limited palette, front view, centered, single object, flat solid pure magenta #ff00ff background, no shadow, no text"
def istek(yol, veri=None):
    r = urllib.request.Request(API + yol, data=json.dumps(veri).encode() if veri else None, headers={"Authorization": "Bearer " + KEY, "Content-Type": "application/json"})
    for _ in range(8):  # hız sınırında (429) bekleyip yeniden dener
        try: return json.load(urllib.request.urlopen(r, timeout=60))
        except urllib.error.HTTPError as e:
            if e.code != 429: raise
            time.sleep(10)
    raise SystemExit("hız sınırı aşıldı")
def sikistir(yol):  # ham görseller repoda saklanır (deneme bitince kaybolmasın): 256 renge, kayıpsız denecek kadar yakın
    im = Image.open(yol).convert("RGB"); im.quantize(256, dither=Image.NONE).save(yol, optimize=True)
def uret(ad, istem, tohum=1, w=768, h=768):
    os.makedirs(OUT, exist_ok=True)
    g = istek("/v1/image/generate", {"prompt": istem + ", " + STIL, "width": w, "height": h, "seed": tohum, "enhance_prompt": False, "negative_prompt": "blurry, photo, realistic, text, watermark, gradient background"})
    for _ in range(60):
        time.sleep(2)
        d = istek("/v1/image/" + g["generation_id"])
        if d.get("status") in ("completed", "succeeded", "done") or d.get("output_url") or d.get("image_url"):
            break
    url = d.get("output_url") or d.get("image_url") or (d.get("outputs") or [None])[0]
    if not url: raise SystemExit(json.dumps(d)[:500])
    data = urllib.request.urlopen(urllib.request.Request(url, headers={"Authorization": "Bearer " + KEY}), timeout=60).read()
    yol = os.path.join(OUT, f"{ad}_{tohum}.png"); open(yol, "wb").write(data); sikistir(yol); print(yol, d.get("status")); return yol
if __name__ == "__main__":
    ISTEMLER = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "istemler.json")))
    uret(sys.argv[1], ISTEMLER[sys.argv[1]], int(sys.argv[2]) if len(sys.argv) > 2 else 1)
