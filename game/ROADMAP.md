# Yol Haritası

Her saat yalnızca ilk işaretlenmemiş adım yapılır. Bitince kutu `[x]` yapılır ve "Günlük" bölümüne bir satır eklenir.

- [x] 1. İskelet: `game/index.html`, Canvas döngüsü, para birimi, büyük sayı biçimlendirici, sürüm numaralı localStorage kaydı
- [x] 2. Küçük çiftlik: 3x3 tarla, ekme / büyüme / hasat / satış, ilk 3 ürün (havuç, domates, patates), `src/data/crops` dosyası
- [x] 3. Piksel görseller v1: palet + ilk 3 ürünün büyüme kareleri + tarla karoları, oyuna bağla
- [x] 4. Mevsim döngüsü: 4 mevsim, mevsim göstergesi, ürünlere mevsim çarpanı
- [x] 5. Çevrimdışı kazanç ve ilk otomasyon (otomatik toplayıcı çiftçi)
- [x] 6. Tarla genişletme (satın alınabilir yeni parseller) ve mevsimlik yeni ürünler (çilek, mısır, kabak, elma vb.)
- [x] 7. Birleştirme / evrim sistemi: tarif verisi, birleştirme arayüzü, ilk 3-4 evrimleşmiş ürün, Koleksiyon listesi
- [x] 8. Yetenek ağacı v1: veri yapısı, çizim, ilk 6 düğüm (büyüme hızı, toplama hızı)
- [x] 9. Yetenek ağacı genişletme: satış fiyatı, tarla sayısı, mevsim bonusları, birleştirme yetenekleri; bağımlılıklar
- [x] 10. Piksel görseller v2: evrimleşmiş ürünler, mevsim arka planları, arayüz simgeleri
- [x] 11. Denge ayarı: ilk 1 saatlik ilerleme hızını gözden geçir, sayıları data dosyalarında düzelt
- [x] 12. Cilalama: hata taraması, kayıt geçişleri, küçük kullanılabilirlik düzeltmeleri
- [x] 13. Hareketli karakter ve depo alanı: WASD/ok ve tıkla-git, çanta (kapasite) ve dünyada depo binası; tuval 384x272
- [x] 14. Yetenek ağacı 6 gen (dal) olarak yeniden tasarım: tek yönlü ilerleme yok, dallar arası çapraz bağlantılar
- [x] 15. Yardımcılar: otomatik satıcı ve diğer yardımcılar (maliyet, hız, yeteneklerle gelişme)
- [x] 16. Tavuk ve kümes: tavuk satın alma, yem, yumurta, satış
- [x] 17. Balık tutma: gölet, olta zamanlaması, balık türleri, satış

### Saatlik döngü planı (her saat başı sıradaki işaretlenmemiş adım yapılır; plan bitince yeni adımlar üretilir)
- [x] 18. Piksel görseller v3: kümes, gölet (world.png), yumurta ve 4 balık simgesi (items.png), depo ve dünyada kullanımı
- [x] 19. Yardımcı simgeleri (çiftçi, satıcı, ekici) piksel olarak ve Yardımcı sekmesinde kullanımı
- [x] 20. Denge simülasyonu v2: tavuk ve balığı kapsasın, 3 saatlik ilerlemeyi ölçsün, sayıları ayarla
- [x] 21. Otomatik balıkçı yardımcısı (yeteneklerle hızlanır) ve balık nadirliğini etkileyen bir yetenek
- [x] 22. Hedefler / başarımlar: ilk hasat, 100 hasat, ilk yumurta, altın balık, tüm tarifler; ödül yetenek puanı
- [x] 23. Kaydı dışa/içe aktarma (metin olarak kopyala/yapıştır)
- [x] 24. Evrimleşmiş ürünler de ekilsin (daha yavaş büyür), ürün seçici kaydırmalı
- [x] 25. Yeniden doğuş (prestij): tüm tarla açıkken sıfırla, kalıcı çarpan

### Araştırmacı emirleri (öncelikli, önce bunlar)
Ayrıntı ve kabul ölçütleri: `game/research/gorev-listesi.md`. Her saat KODCU bir K görevini, TASARIMCI bir T görevini yapar; sırayla ve bitince buraya `[x]` işaretlenir. Yukarıdaki 19-25 adımları bu görevlerle çakışanlar (19=T2, 20=K6, 21=K10, 22=K11, 23=K8) aynı iştir.
- [x] Saat 1: K1 tuval ölçekleme, K2 otomasyon mevsim takılması (KODCU); T1 metin taşması, T2 yardımcı simgeleri (TASARIMCI)
- [x] Saat 2: K3 hasat/satış geri bildirimi, K4 çevrimdışı özeti (KODCU); T3 olgun ürün vurgusu, T4 yetenek ağacı okunabilirliği (TASARIMCI)
- [x] Saat 3: K5+K6 geç oyun dengesi ve sim v2, K7 ilk dakika rehberi (KODCU); T5 birleştirme silüetleri (TASARIMCI)
- [x] Saat 4+: K8-K11 (KODCU); T6-T10 (TASARIMCI)

### Saat 2 planı (15:17, araştırmacı ikinci denetimi)
Ayrıntı ve kabul ölçütleri: `game/research/gorev-listesi.md` "İKİNCİ DENETİM". K12=tavuk yemi hatası, K13=sera, K14=prestij (25), K15=evrimleşmiş ekim (24), K16=ses, K17=hava, K18=denge, K19=UI testi; T11-T18 tasarım.
- [x] KODCU: K12, K13, K14, K15, K16, K17, K18 (K19 yedek)
- [x] TASARIMCI: T11, T12, T13, T14, T15, T16, T17 (T18 yedek)

### Saat 3 planı (üçüncü denetim)
Ayrıntı ve kabul ölçütleri: `game/research/gorev-listesi.md` "ÜÇÜNCÜ DENETİM". Öncelik oynanış derinliği, hata, denge.
- [x] KODCU: K20 siparişler, K21 Altın Tohum ağacı, K22 içe aktarma sınırı, K23 sim v4 (prestij turları), K24 pazar dalgalanması, K25 yardımcı ayarları, K26 yeni ürün/tarif, K27 inek (K28 yedek)
- [x] TASARIMCI: T19 Çiftlik sekmesi/prestij paneli, T20 ürün seçici, T21 HUD temizliği, T22 sera okunabilirliği, T23 birleştir ekranı, T24 mobil dokunma, T25 sipariş tahtası, T26 yeni görseller (T27 yedek)

### Saat 4 planı (dördüncü denetim)
Ayrıntı: `game/research/gorev-listesi.md` "DÖRDÜNCÜ DENETİM". K26-K29 ve T21-T27 bitince:
- [x] KODCU: K30 sipariş çeşitliliği, K31 sürükle-hasat, K32 rehber v2, K33 hedef çubuğu mantığı, K35 prestij formülü, K36 play.js, K37 ROADMAP/NOTES temizliği
- [x] KODCU: K34 çevrimdışı verim (%30, sefer kararı)
- [ ] TASARIMCI: T28 ürün seçici bilgisi, T29 mobil yazı boyutu, T30 pazar oku/sipariş düğmesi, T31 karşılama kartı, T32 hedef çubuğu, T33 ortam animasyonları, T34 sipariş penceresi (T35 yedek)

### Saat 5 planı (beşinci denetim)
Ayrıntı: `game/research/gorev-listesi.md` "BEŞİNCİ DENETİM".
- [ ] KODCU: K41 çevrimdışı zarar hatası (bitti), K42 hayvan yem akışı/uyarı (bitti), K43 sim v6 (bitti), K44 göç fixture testleri (bitti), K52 günlük görevler (bitti: QUESTS, state.quests, Görevler sekmesi geçici arayüz, kayıt 22), K51 uzun oyun testi (bitti: tools/test/play-uzun.js), K50 tur süreleri hedefi (bitti: PRESTIGE.targets + minSoldScale, sim.js --turlar çok tohumlu), K45 prestij uzun vade (bitti: çarpan azalan getiri, 10 kalıcı yükseltme), K46 Hasat Festivali (bitti: state.festival {left}, state.festivalClock; arayüz T41), K47 meyve bahçesi (bitti: kayıt sürümü 21, Bahçe sekmesi, geçici renkli kareler; görseller T41) (K48 ekran regresyonu (bitti: tools/test/regres.js), K49 yedek)
- [ ] TASARIMCI: T38 ahır/inek ve yapı yerleşimi, T39 yem göstergesi, T40 mobil ikincil metin, T41 festival/bahçe görselleri, T42 erişilebilirlik ayarları

12 adım bittiğinde görev yeni özellik fikirlerini `game/NOTES.md` içine "Öneriler" olarak yazar ve yeni adım eklemeden durur. (13-17 kullanıcının isteğiyle sonradan eklendi: Crops & Coops incelemesinden bize uyanlar.)

## Günlük
- 2026-10-24: Adım 1 tamam. index.html, Canvas döngüsü, para, formatNumber, sürümlü localStorage kaydı (src/data/config.js, format.js, save.js, main.js).
- 2026-10-24: Adım 2 tamam. 3x3 tarla, ekme/büyüme/hasat/satış, havuç-domates-patates (src/data/crops.js, src/farm.js). Görseller geçici renkli karelerdir.
- 2026-10-24: Adım 3 tamam. Palet, 3 ürünün 4 büyüme karesi ve tarla karoları (tools/art/gen_step3.py → assets/), oyuna bağlandı.
- 2026-10-24: Adım 4 tamam. 4 mevsim (60 sn), mevsim göstergesi, ürün başına mevsim çarpanı (src/data/seasons.js, crops.js). Kayıt v2: tarlalar growth tutar, v1 kayıtları taşınır.
- 2026-10-24: Adım 5 tamam. Çevrimdışı kazanç (en çok 8 saat, simulateOffline) ve çiftçi otomasyonu (src/data/automation.js, farm.js). Kayıt v3.
- 2026-10-24: Adım 6 tamam. Tarla genişletme (9 -> 16, EXPANSION) ve mevsimlik ürünler: çilek, mısır, kabak, elma (yalnızca kendi mevsiminde ekilir). 4 yeni ürünün görselleri (tools/art/gen_assets.py).
- 2026-10-24: Adım 7 tamam. Birleştirme: tarifler (src/data/recipes.js), Birleştir/Koleksiyon/Depo penceresi (src/overlay.js, M tuşu), 4 evrimleşmiş ürün ve görselleri (assets/items.png). Kayıt v4. Evrimleşmişler ekilmez, yalnızca satılır/malzeme olur.
- 2026-10-24: Adım 8 tamam. Yetenek ağacı v1: veri (src/data/skills.js, requires bağımlılıkları), Yetenek sekmesi, 6 düğüm (büyüme hızı, toplama hızı). Puan: 10 hasat ya da 500 satış = 1. Kayıt v5.
- 2026-10-24: Adım 9 tamam. Yetenek ağacı 21 düğüme çıktı, 4 sayfa: büyüme/toplama, satış fiyatı/tarla maliyeti, mevsim bonusları (kış dahil), birleştirme (malzeme indirimi, çift ürün). Sayfalar arası bağımlılıklar (örn. p3 için s2). Yeni etkiler farm.js içinde.
- 2026-10-24: Adım 10 tamam. Mevsim arka planları ve mevsimlik tarla toprağı (assets/seasons.png), arayüz simgeleri: para, puan, satış, pencere, 4 mevsim (assets/ui.png). Evrimleşmiş ürün görselleri adım 7 ile gelmişti (assets/items.png). Kış zemininde okunur yazı için koyu zemin/yazı rengi.
- 2026-10-24: Adım 11 tamam. Denge simülasyonu eklendi (tools/balance/sim.js). Ürün fiyatları/süreleri, mevsim 120 sn, çiftçi (100, x1.7, 6 sn), tarla (150, x2.1), yetenek puanı (giderek zorlaşan hasat eşiği, 15000 satışta 1) data dosyalarında yeniden ayarlandı; kayıt v6.
- 2026-10-24: Adım 12 tamam. Kayıt sağlamlaştırma (bozuk/eksik/eski kayıt temizlenir), duman testi (tools/test/smoke.js), mevsim dışı/parasız ekimde uyarı, R ile sıfırlamada onay, arka plandan dönünce geçen sürenin oynatılması, çok büyük sayılarda bilimsel gösterim.
- 2026-10-24: Adım 13 tamam. Hareketli karakter (WASD/ok, tıkla-git, E/boşluk eylem), çanta (8 ürün) ve dünyada depo binası: elle hasat çantaya girer, depoya yaklaşınca depoya geçer; çiftçiler doğrudan depoya koyar. Satış tuşu X oldu. Tuval 384x272. Kayıt v7.
- 2026-10-24: Adım 14 tamam. Yetenek ağacı 6 gen (Toprak, Hasat, Ticaret, Mevsim, Birleştirme, Gezgin) çekirdek etrafında halka; 1. kademe çekirdekten ya da komşudan, 2. kademe yanlara geçilerek, 3. kademe komşu 2. kademeyle çaprazlanarak açılır (requiresAny). Yeni etkiler: karakter hızı, çanta kapasitesi. Kayıt v8: eski yeteneklere harcanan puanlar iade edilir.
- 2026-10-24: Adım 15 tamam. Yardımcı sistemi: Çiftçi, Satıcı (depoyu satar, saklananları atlar) ve Ekici (boş tarlaya seçili ürünü eker); 5. sekme "Yardımcı" (H tuşu), maliyet katlanır, hasat yeteneği tüm yardımcıları hızlandırır. Kayıt v9.
- 2026-10-24: Adım 16 tamam. Kümes (dünyada, E/tıkla ile tavuk al, en çok 6): tavuk her 30 sn depodan 1 havuç yer ve 1 yumurta bırakır, yumurta depoya girer ve satılır; yem bitince bekler. Kayıt v10.
- 2026-10-24: Adım 17 tamam. Gölet (dünyada, yanına gidip E/tıkla): olta at, 2-6 sn sonra balık yemler, 1.2 sn içinde E ile çek; erken çekersen ya da geç kalırsan balık yok. Sardalya, sazan, alabalık, altın balık (nadirlik ağırlıklı), depoya girer ve satılır. Olta durumu kaydedilmez, kayıt sürümü değişmedi (v10).
- 2026-10-24: Adım 18 tamam. Piksel görseller v3: kümes ve gölet (world.png), yumurta ve 4 balık simgesi (items.png); kümesin tavuk sayısı etikette. Saatlik döngü planı ROADMAP'a eklendi (18-25).
- 2026-10-24: Adım 20 (K5+K6) tamam. Denge sim v2: tavuk, yem havuçu ve balık dahil, 3 saatlik ilerleme, gelir payları. Yumurta/balık fiyatı satış toplamının kareköküyle ölçeklenir (PRODUCE_SCALE); tavuk+balık geliri 1 saatte ~%8, 3 saatte ~%12.
- 2026-10-24: Adım 23 (K7+K8) tamam. Kayıt dışa/içe aktarma (K: panoya kopyala, L: yapıştır; "CIFTLIK1:" + base64, bozuk/gelecek sürüm reddedilir) ve ilk dakika rehberi (üst çubukta tek satır hedef; 3. çiftçiye ya da 20 hasada kadar).
- 2026-10-24: K9-K11 tamam. Altın Başak (60-120 sn arayla ekili tarlada parlar, tıklayınca 30 sn büyüme x2; çevrimdışı çıkmaz, kaydedilmez), Balıkçı yardımcısı + Gezgin 3. kademede nadir balık şansı (kayıt v11), 14 başarım ve B penceresi, ödül yetenek puanı (kayıt v12).
- 2026-10-24: K12-K13 tamam. Satıcı/Hepsini sat tavuk yemini (tavuk başına 3 havuç) satmaz. Sera 3 seviye (20K/200K/2M, mevsim çarpanı alt sınırı 0.4/0.6/0.8), Yardımcı sekmesinde geçici düğme, kayıt v13.
- 2026-10-24: K14 (ROADMAP 25) tamam. Yeniden doğuş: 16 tarla + son doğuştan beri 100K satış; Altın Tohum = karekök(toplam satış/10000), her tohum +%5 gelir; çiftlik sıfırlanır, yetenek/başarım/koleksiyon kalır. Yardımcı sekmesinde geçici düğme, onay penceresi. sim.js prestige modu. Kayıt v14.
- 2026-10-24: K15 (ROADMAP 24) tamam. Evrimleşmiş ürünler ekilir: tohum depodan 1 adet kendisi, hasat 2 adet verir (net +1), temel ürününden 2-3x yavaş büyür, aynı mevsim kuralı, çiftçi/ekici stoktan yeniden eker. 1-9,0 tuşları 11 ekinden ilk 10unu seçer; seçici arayüzü T12. Kayıt sürümü değişmedi.
- 2026-10-24: K16 tamam. Sentezlenmiş sesler (WebAudio, dosya yok): hasat, satış, başarım, Altın Başak, mevsim değişimi; ilk tıklamada açılır, N tuşu (S yürüme tuşu olduğu için) ve üst çubukta küçük hoparlör simgesiyle aç/kapa; çevrimdışı oynatma sessiz; ayar kayıtta (v15).
- 2026-10-24: K17 tamam. Hava olayları: 3-5 dk arayla 45 sn (yağmur x1.5, kuraklık x0.6, kış-only don x0.5), sera olumsuzu seviye başına %25 hafifletir, rozet + kalan süre, çevrimdışı oynamaz, kaydedilmez. Görsel katmanlar T14.
- 2026-10-24: K18 tamam. Yatırımlar (Gübre Fabrikası, Pazar Tezgâhı, Yardımcı Eğitimi; sınırsız seviye, maliyet 2x, Yardımcı sekmesinde) üst saat para harcama yeri olur; tavuk maliyeti 120 -> 300 ile 1200-1800 sn durgunluğu giderildi (x1.88); sim 6 saat ve para/harcama oranı. Kayıt v16.
- 2026-10-24: K19 tamam. `node game/tools/test/ui.js`: Playwright ile masaüstü ve mobilde sayfa açılır, 5 sekme gezilir, B penceresi ve tarla tıklaması denenir, kare süresi (<40 ms) ve konsol hataları kontrol edilir.
- 2026-10-24: K22 tamam. Kayıt yüklenirken sayılar 1e12 (Altın Tohum 1e6, çiftçi/yardımcı 1000) ile sınırlanır, sayaçlar tamsayıya çevrilir, depo adetleri temizlenir; smoke.js'e 200 rastgele bozuk kayıt testi eklendi.
- 2026-10-24: K20 tamam. Pazar siparişleri (data/orders.js): 3 yuva, 4-6 dk süre, ödül 1.5-2.5x değer, orta oyunda evrimleşmiş ürün isteyen siparişler (+1 yetenek puanı), teslim depodan (tavuk yemi korunur), çevrimdışı işlemez; O tuşu geçici liste penceresi (arayüzü T25 yapar, mobilde açma düğmesi yok). Başarım "10 sipariş". Kayıt v17.
- 2026-10-24: K21 tamam. Altın Tohum harcama ağacı (PERKS, 7 kalıcı yükseltme: başlangıç parası, hazır çiftçi, geniş arazi, Bereket +%10/sv, yatırım indirimi, Uzun uyku +2/+4 sa, Hava kalkanı); toplam tohum çarpanı harcamayla azalmaz; yeniden doğuşta kalır; G tuşu geçici liste (arayüz T19). Sim (3 tohum, 3 tohum seed): 2. turun ilk saati yükseltmesiz ~0.7M, yükseltmeli ~1.4M (+%80). Kayıt v18 (prestige.base ile Bereket formülü).
- 2026-10-24: K23 tamam. sim v4: toplam değer sütunu, 10 dk durgunluk uyarısı, `--turlar 3` modu (tur süreleri 1. ~60, 2. ~30, 3. ~37 dk; hedef 100/60/45; tur içi uyarı 0). Veri ayarı gerekmedi, hedefler tutuyor.
- 2026-10-24: K24 tamam. Pazar dalgalanması (MARKET, data/weather.js): ürün başına talep çarpanı 0.7-1.4, 3 dk'da bir kayan yürüyüş (ortalama ~1), 6000 satıştan sonra başlar, kaydedilmez, çevrimdışı 1; "Pazar: Domates yüksek +%32" etiketi (hedef pill'inin altı); Hepsini sat/satıcı/depo fiyatı çarpanı kullanır. Sim 40-60 tohum: 1 saatte +%1.5, 3 saatte +%2.5 (hedef ±%3). Kayıt sürümü değişmedi.
- 2026-10-24: K25 tamam. Yardımcı davranış ayarları (state.settings, kayıtlı; HELPER_SETTINGS): ekici modu Seçili/En kârlı, satıcı eşiği 1/10/50, kümes yem önceliği; geçici tuşlar P/T/Y (arayüz T19). Varsayılanlar eski davranış. Sim IDLE modunda en kârlı mod seçiliden çok iyi (1 saatte 356K vs 65K). Kayıt sürümü değişmedi (sanitize varsayılanlarla tamamlar).
- 2026-10-24: K26 tamam. 4 yeni ürün (Lahana sonbahar-kış, Biber ilkbahar-yaz, Karpuz yaz, Üzüm sonbahar; CROP_ORDER satır 7-10) ve 6 yeni tarif (Lahana Turşusu, Acı Sos, Meze Tabağı [3 malzeme], Karpuz Suyu, Büyük Şölen [3 malzeme], Şarap): Koleksiyon 10/10; siparişlere ve başarımlara (5 tarif, Şarapçı) eklendi. Görseller T26'da: crops.png satır 7-10, items.png sonuna 6 satır (EVOLVED_ORDER[4:] sırası); o zamana dek renkli kare. Sim 40 tohum: 1 saatte +%0.4, 3 saatte +%1.4 (Lahana güçlü olunca +%27 yapıyordu, kış/sonbahar çarpanı kısıldı).
- 2026-10-24: K27 tamam. Ahır (15K, geçici düğme: depo-kümes arası, world.js BARN_BOX) ve 4 inek (1.5K x1.8); inek 1 mısırı 4 süte çevirir (60 sn/süt), mısır yemi satılmaz (feedReserved); süt (PRODUCE, fiyat satışla ölçeklenir) 4 süt -> Peynir tarifi (Koleksiyon 11); çevrimdışı çalışır, yeniden doğuşta sıfırlanır; kayıt v19. Sim 3 saatte süt+peynir payı ~%10 (hedef %8-18). Not: sim oyuncusu inekler gelince apple rejimine geçip toplam geliri +%50 oynatıyor (sim politikası, K29'da ele alınacak).
- 2026-10-24: K29 tamam. Sim v5: aktif oyuncu ekici ve satıcı alır; ekici modu varsayılanı En kârlı (eski kayıtlarda da). Varsayılan en kârlı modla gelir 3.5-4x arttı (1 saat ~355K, 3 saat ~4.2M); --turlar: 1. tur 50-57, 2. tur 30-35, 3. tur 30-36 dk (hedef 100/60/45), K35 yavaşlatacak.
- 2026-10-24: K30 tamam. Siparişler: yuvalar birbirinden farklı ürün ister, 300 satıştan sonra en az biri havuç dışı, evrimleşmiş sipariş sıklığı açılan tarif sayısıyla artar (en çok %60), ödül güncel satış değerinin x2-3'ü (evrimleşmiş x3), her 3. teslimde 1 yetenek puanı. Kayıt sürümü değişmedi (eski puan alanı 0'a iner).
- 2026-10-24: K31 tamam. Basılı sürükleme: fare ve dokunmatikte üzerinden geçilen her tarlada tek eylem (olgun hasat çantaya, boş ekim; menzil aranmaz, çanta dolunca durur ve bildirir); sürükleme sonrası click yutulur, tek tıklama aynı. Q tuşu: menzildeki olgun tarlaları çanta dolana kadar toplar (ipucu satırına eklendi). ui.js'e 9 test eklendi.
- 2026-10-24: K32 tamam. Rehber v2 (guideText/GUIDE, state.guide kayıtlı): ek, hasat, depo, çiftçi, tavuk, olta, sipariş, birleştirme, yetenek puanı, Altın Tohum (16 tarla); yalnızca kazanılan adım ilerler, pill'e tıklayınca ya da H ile atlanır. Hava olayı ilk çiftçiden ve 8. dakikadan (WEATHER.minStart=480) önce başlamaz. nextGoal şimdilik guideText'e eşit (K33 yeniden tanımlayacak). Kayıt v20.
- 2026-10-24: K33 tamam. `nextGoal(state)` artık sonraki alım hedefi: görünür alımların (çiftçi/satıcı/ekici/balıkçı, tarla, tavuk, ahır/inek, sera, yatırımlar) en ucuzu, `{id,name,cost,progress,ready}` döner (ready = "Al!"). Kilit kuralları `GOAL` (data/upgrades.js): satıcı/ekici 1, balıkçı 2 çiftçi; yatırımlar 100 hasattan sonra. Rehber metni `guideText`te kalır; çizimi T32.
- 2026-10-24: K35 tamam. Prestij formülü (data/automation.js PRESTIGE): tur satışı `sold = soldTotal - soldAtLast`; gereken en az `minSold(1.3M) x 1.65^tur`; kazanç `floor(sqrt(sold/10000) x (1+0.25 x tur) x Bereket)`. Sim `--turlar 5` (24 tohum, medyan): 100 / 52 / 42 / 36 / 30 dk, tohum +11 / +20 / +37 / +64 / +96, durgunluk uyarısı 0. Sim artık sürelerin monoton azalmasını ve tohum kazancının artmasını da denetler. Kayıt değişmedi (prestige.base artık kullanılmaz).
- 2026-10-24: K36 tamam. `tools/test/play.js`: Playwright `page.clock` ile 480 sn tıkla-oyna botu (tarla/depo tıklama, X, F); ölçüm: ilk çiftçi ~122 sn, 253 hasat, kare ~5 ms. ~30 sn sürer.
- 2026-10-24: K37 tamam. ROADMAP'te biten Saat 1-3 kutuları işaretlendi, K34 ayrı açık madde; NOTES.md 17 satır (tasarımcı notları ve eski öneri listesi `design/notlar.md`ye taşındı, hiçbir şey silinmedi); Öneriler güncellendi.
- 2026-10-24: K34 tamam (sefer kararı: %30). `CONFIG.offlineRate = 0.3`: çevrimdışı süre tavanı aynı (Uzun uyku artırmaya devam eder), ama oynatılan süre yokluğun %30'u; ekim, hasat, yardımcılar, tavuk ve inek hepsi aynı oranda. Özet kutusu "verim %30" gösterir. Çevrimiçi sim ve tur süreleri etkilenmez. Kayıt değişmedi.
- 2026-10-24: K38 tamam. Koordinatör (yardımcı 'coord', 12K, x3 fiyat artışı, 3 çiftçiden sonra hedefte): açık siparişlerin ihtiyacını (eksik evrimleşmiş ürün için tarif malzemeleri dahil) okur; ekici/çiftçi ekimi siparişe göre yönlendirilir (stok + çanta + büyüyenler sayılır), çiftçi önce ihtiyaç duyulan ürünü toplar, satıcı siparişlik ürün/malzemeyi (süt, balık, yumurta dahil) satmaz, karşılanan siparişi kendisi teslim eder ve eksik evrimleşmiş ürünü tarifle üretir. Hayvan yemi (tavuk havucu, inek mısırı) için ekim önceliği. Ayarlar (Yardımcı sekmesi): Koordinatör Açık/Kapalı, Öncelik Sipariş/Hayvan/Dengeli; mevcut ayarlarla çakışmaz (koordinatör yalnızca ihtiyaç varsa karışır). Yeniden doğuşta sayısı sıfırlanır, ayarlar kalır, çevrimdışı çalışır. Not: sim siparişleri modellemediği için koordinatörü satın almaz; etkisi ek sipariş geliridir. Yardımcı sekmesi 5 satır + 5 ayar düğmesine sıkıştırıldı (satır 33 px).
- 2026-10-24: K39 tamam. Çevrimdışı kazanç deposu (bar): taban 30 dk (`CONFIG.maxOfflineSeconds`), Hasat dalı üç yeteneği +10 dk'şar (`effect.offline`, sn), Altın Tohum Uzun uyku +15 / +30 dk; toplam en çok 90 dk (`CONFIG.maxOfflineCap`). `offlineBar(state, away)` kapasite, verimli süre (x%30) ve doluluk verir; özet kutusunda "Depo doldu (en çok N dk)" gösterilir. Çizimi tasarımcıya kalır. Kayıt değişmedi (perk seviyeleri aynı, değerleri dakikaya çevrildi). Sim çevrimiçi olduğu için etkilenmez.
- 2026-10-24: K40 tamam. Koordinatör tarif ağacını çözer (`coordPlan`): sipariş -> eksik evrimleşmiş ürün -> tarif malzemesi, zincirleme (Kral Kabağı <- Ateş Domatesi <- domates+havuç) ve çok malzemeli (meze, şölen), peynir (inek sütü). Yaprak malzeme ekin ise ekim/hasat yönlendirilir, hazır olunca ara ürünler önce birleştirilip teslim edilir; sipariş yokken birleştirme yapılmaz. Satıcı ayrılan stoğu satmaz. "Hayvan"/"Dengeli" önceliğinde yumurta 12, süt 8, her balık türünden 3 adet satılmaz (`COORD.stock`); balık stoğu düşükken balıkçı x1.25 hızlanır; hayvan önceliğinde yem ekimi eşiği 3x. Sim koordinatörü satın almaz (siparişleri modellemez), tur süreleri etkilenmez.
- 2026-10-24: K41 tamam (hata). Çevrimdışı oynatmada `canPlant` kalan efektif süreyi denetler (`offlineFits`: mevsim geçişleri ileri hesaplanır, hasat payı eklenir); bitmeyecek ürün ekilmez (ekici/çiftçi/Koordinatör hepsi aynı kapıdan geçer). Özet "tohum harcaması" ve `worthDelta` (para + depo değeri) verir. Smoke: orta/zengin/ekici-yok senaryoları 30 ve 90 dk, para ve değer düşmez. Not: satıcısı olmayan oyuncuda para düşebilir çünkü hasat depoya gider; ölçü değer farkıdır.
- 2026-10-24: K42 tamam. `feedWarning(state)`: yem rezervin altındaysa metin (bitti/azalıyor, mevsimi dışındaysa "Mısır yalnızca Yaz mevsiminde ekilir"); main.js uyarıyı en çok 5 dk'da bir bildirir. Ekici/çiftçi "En kârlı" modda yem ürününü de eker (stok < rezerv; mevsimlik yemde 4x stok), Koordinatör yem kritikken her öncelikte onu ilk sıraya koyar. Arayüz T39.
- 2026-10-24: K43 tamam (sim v6). sim.js: sipariş yenileme/teslimi (oyuncu stoktan teslim eder, Koordinatör 3 çiftçiden sonra alınır ve otomatik teslim eder), gelir payında "sipariş" satırı (deliverOrder olayı `order` bayrağı taşır), yem ekimi K42 kuralıyla. 20000 sn: yumurta ~%5, süt/peynir ~%19.8 (süt fiyatı 150 -> 120), sipariş ~%18. Tur dengesi için `tourGrowth` 1.65 -> 1.75 (24 tohum medyan: 102 / 54 / 43 / 38 / 31 dk). Çok tohumlu `tools/balance/turlar.sh`. Not: tek tohumlu sim kaotik, medyana bakın.
- 2026-10-24: K53 tamam (sim v7). sim.js meyve, görev ve festivali oynar; gelir payı ve %35 uyarısı. Denge: görev ödülü oranı 0.003 -> 0.0008 (görev gelirin ~%2'si), süt 120 -> 90 ve peynir 1800 -> 1500 (süt/peynir %36 -> ~%30). 8 tur medyanı hedefte, tek kaynak <= %35.
- 2026-10-24: K54 tamam. tools/test/akis.js: yeni oyuncunun ilk 10 dk'sı ve yeniden doğuş sonrası ilk 10 dk'sı sahte saatle oynanır. Güncel durum hedefleri tutuyor: ilk satış ~24 sn, ilk yardımcı ~2.4 dk, ilk tarla ~7 dk, en uzun hedef boşluğu ~1.7 dk; doğuştan sonra ilk yardımcı ve tarla ~1 dk.
- 2026-10-24: K49 tamam. main.js (1340 satır) -> core/scene/hud/main, overlay.js (588 satır) -> overlay/overlay-farm/overlay-skills/overlay-click; satırlar bire bir aynı, yalnızca dosya sınırları; davranış değişmedi (smoke, ui, play, play-uzun temiz; regres görüntüleri farksız). Betik sırası README'de ve index.html'de.
- 2026-10-24: K56 tamam. Balıkçılık: 5 nadir balık (RARE_FISH; mevsim/yağmur/yem şartlı), 4 yem seviyesi (FISHING.bait, buyBait; arayüz tasarımcıda), balık çorbası ve füme balık tarifleri, balık siparişleri (ORDERS.fish), Koleksiyon sekmesine nadir balıklar, 3 yeni başarım; kayıt 25 (bait, caught; göç 24→25, fixture v23). Sim: balık payı %1,6 -> ~%4; tur süreleri için PRESTIGE.minSoldScale tur 4-8 yükseltildi (5.6,10.6,16.9,25.9,38 -> 6,11.5,18.5,28.5,41).
