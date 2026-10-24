# Farm Incremental: Tasarım Özeti

Piksel görünümlü, tarayıcıda çalışan (HTML + JavaScript, Canvas) farm odaklı incremental oyun.

## Çekirdek fikir
- Küçük bir çiftlikle başlanır (3x3 tarla), yavaş yavaş büyür.
- Sebze ve meyve ekilir, büyür, toplanır, satılır; gelir tarlayı ve yetenekleri geliştirmeye gider.
- Tempo yavaş ve tatmin edici olmalı: ilk dakikalarda küçük kazançlar, sonra otomasyon.

## Mevsim döngüsü
- 4 mevsim (ilkbahar, yaz, sonbahar, kış), oyun içi sabit süreyle döner.
- Her ürünün tercih ettiği mevsim vardır: o mevsimde büyüme hızı/verim artar, ters mevsimde düşer.
- Kış yavaş mevsimdir; seralar ve yetenekler kışı hafifletir.

## Birleştirme / evrim
- İki (veya daha fazla) ürün birleştirilerek evrimleşmiş sebze/meyve elde edilir (ör. domates + biber = ateş domatesi).
- Evrimleşmiş ürünler daha pahalı satılır, daha yavaş büyür, kendi birleştirme tarifleri vardır.
- Keşfedilen tarifler bir "Koleksiyon" listesinde tutulur.

## Yetenek ağacı
- Ağaçta düğümler birbirine bağlıdır; bir düğüm açılınca bağlı olanlar açılabilir.
- Etki alanları: büyüme hızı, toplama hızı, satış fiyatı, tarla sayısı, otomatik toplama, mevsim bonusları, birleştirme şansı/maliyeti.
- Yetenek puanı hasat/satış ile kazanılır.

## Teknik kurallar
- Denge verisi (ürünler, maliyetler, yetenekler, tarifler) koddan ayrı `game/src/data/` altında.
- Kayıt localStorage, sürüm numaralı. Büyük sayı kısaltma (1.2K, 3.4M).
- Görseller 16x16 temelli piksel sanat, tek palet (`game/assets/palette.json`). Görsel gelene kadar geçici renkli kareler kullanılır.
- Her adım sonunda oyun açılır durumda olmalı.
