# Uzun oyun dengesi (K83, #292): tur 9-15

Ölçüm: `SIMTOHUM=12 node tools/balance/sim.js 3600 --turlar 15` (12 tohum, medyan). Perk politikaları: varsayılan karışık liste, `PERKBRANCH=0|1|2` (yalnızca o dal + Temel), `NOPERKS=1` (hiç perk almaz).

## Tur süreleri (dk, medyan)
| Politika | tur 4 | tur 8 | tur 12 | tur 15 |
|---|---|---|---|---|
| Varsayılan (karışık) | 54 | 36 | 36 | 33 |
| Perk yok | 63 | 46 | 45 | 43 |
| Yalnızca Ekin (0) | 54 | 35 | 35 | 34 |
| Yalnızca Hayvan (1), ayardan sonra | 51 | 32 | 32 | 32 |
| Yalnızca Otomasyon (2) | 53 | 36 | 36 | 34 |

- Tüm perkler birlikte turu yaklaşık %22 kısaltıyor (36 yerine 46 dk, tur 8): tek başına zorunlu bir dal yok, ama ağaç anlamlı.
- Hayvan dalı ilk ölçümde en güçlüydü (tur 15'te 26 dk, perksiz farkın %24'ü, 30 dk tabanının altı, süt/peynir payı %44). `animalSpeed` +%10/20/30 değerleri +%4/8/12'ye, `animalSell` +%5/10/15 değerleri +%2/4/6'ya indirildi. Sonuç: tur 15'te 32 dk, tabanın üstünde.
- Ekin ve Otomasyon dalları varsayılandan en çok 1-2 dk sapıyor: dengeli.

## Tur 9-15 hedefleri
`PRESTIGE.targets`: 36, 36, 36, 36, 35, 35, 34, 33 (tur 8'den sonra; tur 8 = 36). Gerekçe: ölçülen medyan 33-37 dk, gelir çarpanı tur 15'te x239 ama eşik (`minSoldScale` son değeri x1,75 katlanarak) turu yatay tutuyor. Taban 30 dk (sim bunun altını hata sayar); sim monoton azalma kontrolüne 1 dk gürültü payı verir.

## Bulgular
- Süt/peynir geliri 15 tur boyunca %37 (ilk 8 turda %27): tek kaynak %30 eşiğini geç oyunda aşıyor. Perk dallarıyla ilgisi yok (perksiz de aynı); ayrı bir konu olarak izlenmeli (yumurta %12, meyve %18, arı/yün %12 geri kalıyor).
- Altın Tohum 15 turda 15 bini aşıyor; `softPow` 0,9 ile çarpan x239. K71 Efsane katmanı bu birikimi sıfırlamak için var; tur 9+ hedefleri Efsane sonrası turlar için ayrı ayarlanmalı.
