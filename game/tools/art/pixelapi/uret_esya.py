#!/usr/bin/env python3
"""Eşya (işlenmiş ürün, balık) ikonlarını pixelapi ile üretir. Kullanım: uret_esya.py <ad|hepsi> [tohum]. Anahtar: PIXELAPI_KEY ortam değişkeni. Var olan ham görseli atlar."""
import os, sys, json
import uret
D = os.path.dirname(os.path.abspath(__file__))
IST = json.load(open(os.path.join(D, "istemler_esya.json")))
tohum = int(sys.argv[2]) if len(sys.argv) > 2 else 1
for ad in (IST if sys.argv[1] == "hepsi" else [sys.argv[1]]):
    if os.path.exists(os.path.join(uret.OUT, f"{ad}_{tohum}.png")): continue
    if "sorbet" in ad: uret.STIL = uret.STIL.replace("pure magenta #ff00ff", "pure cyan #00ffff")  # pembe ürün magenta zeminle karışmasın
    uret.uret(ad, IST[ad] + ", centered game item icon", tohum, 512, 512)
