#!/bin/bash
# Çok tohumlu tur dengesi: bash game/tools/balance/turlar.sh [tur=5] [tohum=24]
# Tek tohumlu sim kaotiktir (nakit eşiği rejim sıçratır); tur süreleri/tohum kazancı için medyan ve p10/p90 yazılır.
# Hedefler data/automation.js PRESTIGE.targets içinde (medyan, her biri ±%15). K50'den beri `sim.js --turlar N` aynı şeyi (çok tohumlu, hedef denetimli) kendisi yapar; bu betik p10/p90 ayrıntısı içindir.
cd "$(dirname "$0")/../.." || exit 1
N=${1:-5}; S=${2:-24}; TMP=$(mktemp -d)
for i in $(seq 1 "$S"); do
  ( SEED=$i WSEED=$i MSEED=$i node tools/balance/sim.js 3600 --turlar "$N" 2>&1 | grep '^tur [0-9]' > "$TMP/$i.txt" ) &
done; wait
python3 - "$N" "$S" "$TMP" <<'P'
import re, sys, statistics as st
N, S, tmp = int(sys.argv[1]), int(sys.argv[2]), sys.argv[3]
d = {}
for i in range(1, S + 1):
    for l in open(f"{tmp}/{i}.txt"):
        m = re.match(r"tur (\d+): (\d+) dk.*\+(\d+) tohum", l)
        if m: d.setdefault(int(m[1]), []).append((int(m[2]), int(m[3])))
for r in sorted(d):
    t = sorted(x[0] for x in d[r]); g = [x[1] for x in d[r]]
    print(f"tur {r}: n={len(t)} dk medyan {st.median(t):.0f} p10 {t[len(t)//10]} p90 {t[-1-len(t)//10]} | tohum medyan {st.median(g):.0f}")
P
rm -rf "$TMP"
