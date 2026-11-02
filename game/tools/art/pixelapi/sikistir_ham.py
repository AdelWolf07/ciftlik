#!/usr/bin/env python3
"""ham/ altındaki görselleri sıkıştırır (uret.sikistir; tekrar çalıştırmak zararsız)."""
import os, glob, uret
for f in sorted(glob.glob(os.path.join(uret.OUT, "*.png"))): uret.sikistir(f)
