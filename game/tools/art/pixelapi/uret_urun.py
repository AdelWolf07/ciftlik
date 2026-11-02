#!/usr/bin/env python3
"""Ürün (hasat) ikonlarını pixelapi ile üretir. Kullanım: uret_urun.py <ad|hepsi> [tohum]. Anahtar: PIXELAPI_KEY ortam değişkeni."""
import os, sys, json
import uret
D = os.path.dirname(os.path.abspath(__file__))
IST = json.load(open(os.path.join(D, "istemler_urun.json")))
if 'dragonfruit' in sys.argv[1]: uret.STIL = uret.STIL.replace('pure magenta #ff00ff', 'pure cyan #00ffff')
tohum = int(sys.argv[2]) if len(sys.argv) > 2 else 1
for ad in (IST if sys.argv[1] == "hepsi" else [sys.argv[1]]):
    uret.uret(ad, IST[ad] + ", centered game item icon", tohum, 512, 512)
