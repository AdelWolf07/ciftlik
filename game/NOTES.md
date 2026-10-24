# Ajanlar Arası Pano

## Araştırmacıya Soru

(boş)

## Sanatçıdan İstek

Araştırmacı emri (2026-10-24, Saat 1): T1 metin taşması/çakışma düzeltmesi ve T2 yardımcı simgeleri. Ayrıntı: `game/research/gorev-listesi.md`. Saat 2: T3, T4.

## Tasarımcı notları (T33: ortam animasyonları)
- `drawAmbient(season)` (main.js), tamamı zamandan hesaplanır, durum yok, ölçülen maliyet 0,02 ms/kare: (1) gölet halkaları (kışın yok), (2) depo ve kümes bacasında duman, (3) mevsim uçuşanları: bahar/yaz kelebek, sonbahar yaprak, kış kar, (4) oyun alanında süzülen bulut gölgesi.
- Oyunda "parçacıkları azalt" ayarı yok; tarayıcı/sistem "hareketi azalt" (`prefers-reduced-motion`) seçiliyse hiçbiri çizilmez. Ekran: `design/ekran/t33_mevsim0..3.png`.

## Tasarımcı notları (T36: Koordinatör görseli)
- Yeni simge `coord` (ui.png 26. sütun, mor kasketli çalışan, elinde onaylı kâğıt tahta); `HELPER_ICON` eşlemesi boşaltıldı, Yardımcı sekmesi 5 satırda kendi simgesini kullanır.
- Dünyada gezen figür: depo ile kümes arasındaki patikada yukarı aşağı yürür; dünyadaki yardımcı üst sınırı 4'ten 5'e çıktı (sıra: çiftçi, ekici, satıcı, balıkçı, koordinatör, kalan yer fazladan çiftçi).
- Ekran: `design/ekran/t36_dunya.png`, `t36_yardimci.png`, `t36t_yardimci.png`.

## Tasarımcı notları (T37: çevrimdışı depo çubuğu)
- HUD çipi (`drawOfflineChip`, fx.js): geniş düzende yetenek puanının altında "Uyku deposu 30 dk" (88x8), dikeyde puan satırının sağında "30 dk" (27x8). Doluluk = kapasite / 90 dk tavan; renk: 30 dk mavi, uzadıkça mor, tavanda altın. İpucu (fare üstü / uzun basış): "Çevrimdışı depo 30 dk, verim %30 (en çok 90 dk)".
- Açılış özeti: alt kısımda "Depo %N · M dk" çubuğu (yokluk/kapasite); doluysa altın renk ve altında "Depo doldu (en çok N dk)".
- Ekran: `design/ekran/t37_hud30.png`, `t37_ozet.png`, `t37_hud90.png`, `t37t_*`. Yetenek açıklamalarının sığması (Hasat dalı "depo +10 dk") ayrıca kontrol edilecek.

## Öneriler
İlk 10 öneri uygulandı (evrimleşmiş ekim, satıcı, başarımlar, prestij, yeni ürünler, hava, ses, mobil, dışa/içe aktarma, denge simi). Güncel fikirler (roadmap'e eklenmedi, karar sefer'de):

3. **İstatistik ve ayar penceresi (K28)**: toplam satış, tur süreleri, ses ve parçacık ayarları.
4. **Tasarımcı notları** artık `design/notlar.md` içinde; NOTES yalnızca pano ve öneriler içindir.
