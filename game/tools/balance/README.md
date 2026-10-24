# Denge simülasyonu

`node game/tools/balance/sim.js [saniye]` basit bir oyuncuyu oyunun gerçek mantığıyla (`src/farm.js`) oynatır ve belirli anlardaki para, tarla, çiftçi, yetenek ve hasat sayısını ile yeni ürünlerin ilk ekim zamanını yazar. Sayıları `game/src/data/` altında değiştirip tekrar çalıştır.

Adım 11 sonrası hedef (1 saatlik ilerleme): ilk yetenek ~30 sn, ilk çiftçi ~4 dk, çilek ~8 dk, mısır ~10 dk, kabak ~20 dk, elma ~30 dk, 16 tarla ~50 dk, 1 saatte ~35-60K para (yetenek ağacı 6 gen olduktan sonra simülasyon ucuz 1. kademeleri dağınık aldığı için alt uca yakın).
