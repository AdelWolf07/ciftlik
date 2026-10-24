# Denge simülasyonu

`node game/tools/balance/sim.js [saniye]` basit bir oyuncuyu oyunun gerçek mantığıyla (`src/farm.js`) oynatır ve belirli anlardaki para, tarla, çiftçi, yetenek ve hasat sayısını ile yeni ürünlerin ilk ekim zamanını yazar. Sayıları `game/src/data/` altında değiştirip tekrar çalıştır.

Sim v2 (K5/K6): oyuncu ayrıca tavuk alır (parasının %10'u), yem için gerekirse havuç eker, her 20 sn'de bir balık tutar. Sonda gelir payları (ekin / yumurta / balık) yazılır; `node game/tools/balance/sim.js 10800` 3 saatlik ilerlemeyi gösterir. Hedef: tavuk+balık toplam gelirin %5-15'i. Yumurta ve balık fiyatı `PRODUCE_SCALE` (`data/coop.js`) ile satış toplamına göre ölçeklenir. `node sim.js 10800 prestige` yeniden doğuş sonrası ilk saati karşılaştırır (K14: yetenekler kalıcı olduğundan ~5x hızlı). Mevcut sonuç: 1 saatte ~%8, 3 saatte ~%12; 1 saatte ~48K para (çiftçi mevsim düzeltmesi sonrası).

Adım 11 sonrası hedef (1 saatlik ilerleme): ilk yetenek ~30 sn, ilk çiftçi ~4 dk, çilek ~8 dk, mısır ~10 dk, kabak ~20 dk, elma ~30 dk, 16 tarla ~50 dk, 1 saatte ~35-60K para (yetenek ağacı 6 gen olduktan sonra simülasyon ucuz 1. kademeleri dağınık aldığı için alt uca yakın).

Hava olayları (K17) sim'e dahildir (ayrı rastgelelik tohumu). Karşılaştırma için ortam değişkenleri: `NOWEATHER=1` olayları kapatır, `SEED` balık, `WSEED` hava tohumunu değiştirir. Sim tek tohumda çok gürültülüdür (satın alma zamanı kaosu); 24 tohumun ortalaması 3 saatte hava olayı olmadan ~834K, olayla ~912K toplam satış (fark gürültü içinde, standart hata ~±70K).

K18: `node sim.js 21600` 6 saati çalıştırır ve sonda "para/harcama oranı" yazar (son saatteki alışveriş harcamasına göre banka; küçük = oyuncu hâlâ harcıyor). Eski durumda 3. saatte ~20'ydi; yatırımlar (`data/upgrades.js`, sınırsız seviye, maliyet 2x katlanır) sonrası 3 saatte ~0.9, 6 saatte 0.5-2. 1200-1800 sn durgunluğu için tavuk maliyeti `COOP.baseCost` 120 -> 300 yapıldı: 16 tohumun ortalaması 1200. sn 4.7K, 1800. sn 8.8K (x1.88, hedef x1.5; eskiden x1.52 ve tohumların yarısı altında).
- Altın Tohum ağacı karşılaştırması: `node sim.js 10800 prestige` 2. turda yükseltmeleri otomatik alır; `NOPERKS=1` ile yükseltmesiz karşılaştırılır.
