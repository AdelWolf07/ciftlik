#!/usr/bin/env python3
"""İstem listesinden toplu üretim (sırayla, var olanı atlar, hatada yeniden dener). Kullanım: uret_liste.py <istemler_x.json> [tohum]. Anahtar: PIXELAPI_KEY ortam değişkeni."""
import os, sys, json, time
import uret
D = os.path.dirname(os.path.abspath(__file__))
IST = json.load(open(os.path.join(D, sys.argv[1])))
STIL0 = uret.STIL
tohum = int(sys.argv[2]) if len(sys.argv) > 2 else 1
for ad, istem in IST.items():
    if os.path.exists(os.path.join(uret.OUT, f"{ad}_{tohum}.png")): continue
    uret.STIL = STIL0.replace("pure magenta #ff00ff", "pure cyan #00ffff") if ("dragonfruit" in ad or ad == "ui_spring" or ad.startswith(("evre2_lavender", "evre2_saffron"))) else STIL0  # pembe ürün magenta zeminle karışmasın
    for _ in range(5):
        try: uret.uret(ad, istem + ", centered game sprite", tohum, 512, 512); break
        except (Exception, SystemExit) as e: print("hata", ad, e); time.sleep(10)
