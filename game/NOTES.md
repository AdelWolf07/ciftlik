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

## Tasarımcı notları (Y1: yerleşim sanat paketi)
- world.png'ye 16 yeni sütun eklendi (`WORLD_ICONS` ile aynı sıra): cobble, brick, furrow (döşenebilir karolar), fence_v, fence_post, fountain, lamp, pot_flower, hedge, house, greenhouse, barn, cow, board, stall, tall_grass. Önizleme: `design/ekran/y1_sheet.png` (8x).
- Henüz hiçbiri çizime bağlı değil (Y2'de arka plan/dünya yerleşimiyle bağlanır); eski sütunların sırası değişmedi.

### Yerleşim adımlarında dosya sahipliği (çakışmayı önlemek için)
| Adım | Tasarımcı | Kodcu |
|---|---|---|
| Y1 sanat | `tools/art/gen_assets.py`, `assets/*.png`, `WORLD_ICONS` | - |
| Y2 dünya | `main.js` (buildBackground, drawWorld/Barn/Coop/Pond, drawHens/Helpers çizim yerleri), plan belgesi | `world.js` (PLAY, PLOT, DEPO, COOP_BOX, BARN_BOX, POND, plotRect, worldTargets, yürüme sınırları) |
| Y3 HUD | `main.js` HUD/UI kutuları, `fx.js` çizimleri | - |
| Y4 hotbar | `main.js` drawSelector/çizim | seçici girdi ve `selectorEntries` mantığı, sayı tuşları |
| Y5 ızgara | `main.js`/`overlay.js` çizim | depo ızgarası tıklama (Sakla/Sat) mantığı |
| Y6 meydan | `fx.js` pano çizimi | pano/tezgâh etkileşim hedefleri (`worldTargets`) |
| Y7 dikey | `main.js` applyLayout kutuları | mobil girdi/kamera gerekirse |
Aynı dosyada iki taraf çalışacaksa önce mesajlaşılır; her adım ayrı PR, küçük ve sırayla birleşir.

## Tasarımcı notları (Y2: dünya yerleşimi + T38)
- `world.js` yeni koordinatlar (ayrıntı: `design/yerlesim-plani.md` §7): üstte ev, sera, depo, kümes, ahır (48x48); taş patikalar; parsel A (9 tarla) ve B (7 tarla) 32 px; gölet B'nin son sırasında. `plotRect(state,i)` imzası aynı, kayıt etkilenmedi.
- Arka plan yeniden kuruldu (`buildBackground`): sıralı toprak parselleri, taş patika, çitler, ağaçlar, fener. Sera alınınca sera sprite'ı, alınmadan çit-bitki ve saksı.
- Gerçek ahır sprite'ı (alınmadan soluk) ve inekler (`drawCows`) patikada; tavuklar kümesin altında. Etiketler tek satır ve bina altında (T38: 16 tarla + 8 yardımcıyla da yığılmaz, ekran: `design/ekran/y2_dunya.png`, `y2_kis.png`, `y2t_dunya.png`). Eski geçici `BARN_BOX` düğmesi kalktı; BARN_BOX artık 48x48 tüm bina.
- Parıltı/ilerleme çubuğu: 32 px tarlada zaten ölçekliydi (r.w'ye göre); yeniden ölçeklemeye gerek kalmadı.

## Öneriler
İlk 10 öneri uygulandı (evrimleşmiş ekim, satıcı, başarımlar, prestij, yeni ürünler, hava, ses, mobil, dışa/içe aktarma, denge simi). Güncel fikirler (roadmap'e eklenmedi, karar sefer'de):

3. **İstatistik ve ayar penceresi (K28)**: toplam satış, tur süreleri, ses ve parçacık ayarları.
4. **Tasarımcı notları** artık `design/notlar.md` içinde; NOTES yalnızca pano ve öneriler içindir.

## Y3–Y5 (tasarımcı): HUD, hotbar, envanter ızgarası
- Geniş düzende sağ panel kalktı: para kutusu mevsim kutusunun altında (`MONEY_BOX`), altta 8 ekinlik hotbar + "..." yuvası (ürün seçici penceresi, Tab), sağda 4x3 envanter ızgarası (yuvaya bas: Sat / Sakla; 12'yi aşarsa "+N" Depo'yu açar), menü düğmeleri yalnız simge.
- Hotbar tekerlekle kayar (11 ekin); 1-9/0/- kısayolları aynı. Seçici penceresi dışına basınca ya da Esc ile kapanır.
- Meydan (çeşme, lambalar) sağ sütunda y56-110; Y6'da sipariş panosu ve tezgâh buraya gelir.
- Bildirim şeridi geniş düzende y38'de (hotbar'ı örtmez). Hava rozeti (130,3), pazar etiketi (96,38).
- Kodcuya düşen: yok (tıklama geometrisi main.js'te; mantık değişmedi).

## Y6 (tasarımcı): meydan panosu ve tezgâh
- Meydanda sipariş panosu (`BOARD_BOX`, rozetli, dokununca sipariş penceresi) ve satış tezgâhı (`STALL_BOX`, dokununca hepsini sat, altında satılabilir değer). Meydan oyun alanı dışında olduğu için yürüme hedefi değil, düğme gibi çalışır; kodcudan iş beklenmiyor. Yalnız geniş düzende (dikey düzen Y7).

## Y7 (tasarımcı): dikey düzen
- Dikeyde (272x437) hotbar altında 8x2 envanter ızgarası (`INV`, düzene göre değişir), onun altında depo özeti/Sat-Sakla + "Hepsini sat" + başarım, en altta menü düğmeleri. Geniş düzendeki ızgara ve tıklama kodu aynen kullanılır; mantık değişmedi.

## T43 (tasarımcı): tarla içi bitki yoğunluğu
- Tarla karesi başına 16 px'lik bitki sprite'ı 32 px'lik tarlada çoğaltılır (`drawCropField`, `CROP_FIELD`): filiz 2, genç 3, büyüyen/olgun 4 bitki, kaydırılmış sıralar. `crops.png` ve `gen_assets.py` değişmedi (aynı sprite, yalnız çizim). Büyük (>40 px) tarla boyutunda eski tek bitki çizimi korunur.

## T46 (tasarımcı): kapalı arsa ve gölet
- Satın alınmamış tarla yuvaları (`drawLots`) çimle örtülü çıtalı boş arsa; sıradaki arsada fiyat tabelası (yeşil = alınabilir), arsaya dokununca `buyPlot`; satın alınca genişleyen parıltı. `plotRect` ve çarpışma değişmedi.
- Gölet kumlu kıyıyla çevrili, sağında balıkçı iskelesi; iskele için havuz yanındaki ağaç kaldırıldı. Gölet 16 tarlalık sınırda hiçbir yuvayla örtüşmez (yuva 16-17 yok).

## T45 (tasarımcı): karakter ölçeği
- `PLAYER_SIZE` 32 → 16 (bir karo); karakter artık tarlayı örtmüyor, ayak gölgesi eklendi, çanta simgesi 8 px, olta ucu ve çizgisi yeniden ölçüldü. REACH ve çizim sırası aynı; kaydedilmiş konumlar yeni sınırlara göre kırpılır. Mantık değişmedi (yalnız duvar payı 8 px).

## T44 (tasarımcı): çevre dekoru ve gölgeler
- `buildBackground` (mevsim başına bir kez): ağaç, çalı ve lamba altına yarı saydam gölge ovali; sağ kenarda çalı çiti (dünya ile meydan arasında sınır); ev şeridi altına ve üst şeride (HUD arkası) ek çim tutamı/çiçek kümeleri. Kış ve sonbahar ağaç sprite'ları mevsime göre. Yürüme alanı ve kare süresi değişmedi (ui.js ≈ 16 ms).

## T47 (tasarımcı): mobil üst HUD
- Dikeyde üst şerit yeniden dizildi: para (y2-18), "Puan: n" (y18-34) ve yanında uyku deposu çipi (x68), takviye hapı (x100), mevsim kutusu, altta rehber/hedef çubuğu y34-46 (12 px; çatılara inmez), ses simgesi sağda. Sığmayan bina etiketleri "+" işaretini bırakır (yazı sıkışmaz). `ui.js` mobil kontrolü bu kutuların kesişmediğini ölçer.

## T39 (tasarımcı): hayvan yem göstergesi
- Kümes ve ahırın alt kenarında yem çubuğu (`feedGauge`): dolu = stok ≥ 2x rezerv (yeşil), < 2x amber, < rezerv kırmızı; yarım çizgi rezerv eşiğini gösterir. Stok rezervin altına inince tavan köşesinde "!" rozeti çıkar (turuncu), yem bitince kırmızı ve yanıp söner; yem ürününün simgesi çubuğun solunda. Üzerine gelince ipucu: "Tavuk yemi (Havuç): 5/12 azalıyor". Mantık (K42 `feedWarning`) değişmedi.

## T41 (tasarımcı): festival, bahçe ve ürün görselleri
- `orchard.png` (yeni): 4 tür x 4 aşama (fidan, genç, olgun, meyveli); Bahçe sekmesi 32 px ağaç önizlemesi gösterir (boş yuva soluk meyveli ağaç). `items.png` yeniden sıralandı: `ITEM_ROWS` ile birebir (süt, peynir ve 4 bahçe meyvesi eklendi; eskiden süt satırında turşa görseli çıkıyordu). `ui.png` sonuna "festival" simgesi eklendi.
- Festival (`drawFestivalWorld/drawFestivalHud`): bayrak dizisi, düşen konfeti, sıcak ton, hava rozetinin yerinde geri sayımlı festival rozeti (üstüne gelince ipucu), tezgâhta x1,5 ve panoda x2 etiketi, ilk 5 sn "HASAT FESTİVALİ" başlığı. Hepsi zamandan hesaplanır, durum tutmaz.
- Ekran regresyon temelleri `regres.js --guncelle` ile yenilendi (sekme 6 ve festival ekranları kasıtlı değişti).

## T40 (tasarımcı): mobil ikincil metin ve kısaltmalar
- Mobil yazı boyutu denetimi (`ui.js`) tüm sekmelerde ≥ 11 CSS px'i ölçer (geçiyor). Geniş düzende kısaltılan sekme adları ("Birleş.", "Koleks.", "Yardım", "Görev") simgeyle değişti, adı üstüne gelince ipucunda çıkar; Görevler sekmesine kendi simgesi (siparişler) verildi.
- Görüntüler: `design/ekran/t40-masaustu_ciftlik.png`, `t40-masaustu_yardimci.png`, `t40-mobil_ciftlik.png`, `t40-mobil_yardimci.png`.

## T42 (tasarımcı): erişilebilirlik ayarları
- Dişli düğmesi (geniş: sağ üst, dikey: ses simgesinin altı) Ayarlar penceresini açar: Ses, Yazı boyutu (Normal/Büyük = x1,2), Yüksek kontrast, Renk körü yardımı. Esc ya da dışına basmak kapatır; ayar anında `saveGame` ile kaydedilir.
- Uygulama: `ctx.font` ve `ctx.fillStyle` atamaları main.js başında sarılır (`A11Y`); büyük yazıda px boyutu x1,2, yüksek kontrastta koyu yarı saydam zeminler neredeyse opak olur ve soluk yazılar açılır (`MUTED_TEXT`). Renk körü yardımı: olgun tarlada renkten bağımsız ✓ rozeti. Çizim kodu tek tek değişmedi.
- Kayıt sürümü 23: `settings.bigText/contrast/colorblind` (varsayılan false). `ui.js` büyük yazıda tüm sekmelerin ve pencerelerin kanvas dışına taşmadığını ve ayarların kayda yazıldığını ölçer. Görüntüler: `design/ekran/t42-*.png`.

## T49 (tasarımcı): sol üst HUD yığılması
- Geniş düzende bildirim rehber çubuğunun yerinde (en çok 2 satır, 232 px) gösterilir; bu sürede rehber ve uyku deposu çipi ile pazar etiketi gizlenir, böylece üst üste binmez. Dikeyde bildirim altta kalır. Bildirimler kuyruğa girer (`noticeQueue`: etkin olan en az 1,2 sn görünür, en çok 3 bekler, aynı metin eklenmez).
- Rehber çubuğu 232 px'e genişledi (metin kesilmez, `ui.js` ölçer). Takviye hapı kısa ("x2 30sn") ve üst satıra (208,3) taşındı; dişli ve ses düğmeleri x244'te alt alta; dikeyde hava/festival rozeti x94'e kaydı (para kutusuna binmez). `ui.js` üst sol çakışma, kuyruk ve gizleme testleri iki düzende çalışır. Regres temelleri yenilendi.

## T48 (tasarımcı): günlük görev arayüzü
- Görevler sekmesi yeniden çizildi: görev başına 24 px simge (hasat: havuç, satış: para, sipariş: pano, yumurta, süt, balık, Altın Başak: yıldız, meyve: elma), 10 dilimli ilerleme çubuğu, kalan süre ve ödül kutusu (para simgesi + miktar).
- HUD rozeti (`drawQuestChip`): 3 görevin simgesi ve mini çubuğu; geniş düzende meydanın altında, dikeyde sağ şeritte; dokununca Görevler sekmesi açılır, üstüne gelince ipucu. Görev tamamlanınca rozet yanıp söner, ödül yazısı süzülür (mevcut bildirim ve ses korunur). Meydandaki çeşme ve saksılar rozet için yukarı alındı.
- Görüntüler: `design/ekran/t48-gorevler-*.png`. Regres temelleri yenilendi.

## T50 (tasarımcı): çevrimdışı dönüş penceresi
- Pencere K55 alanlarını gösterir: "Para farkı" (tohum gideri içinde, ayrı satır), "Stoğa eklenen değer", çizgiyle ayrılmış "Net kazanç" (= para farkı + stok değeri; pozitifse yeşil). Satıcı yardımcısı yokken stok değeri varsa "Satıcı yok: ürünler depoda bekliyor, satınca paraya döner." açıklaması çıkar. Toplanan ürünler tek satırda, depo doluluk çubuğu ve "Depo doldu" uyarısı ayrı satırlarda (artık üst üste binmez). Kutu 240x160. `ui.js` iki düzende, büyük yazıda da metnin kutudan taşmadığını ve net kazancın açıklandığını ölçer. Görüntüler: `design/ekran/t50-*.png`.

## K49: dosya bölme
`main.js` artık dört dosya (`core.js` tuval/A11Y/bildirim/düzen/update, `scene.js` dünya çizimi, `hud.js` draw ve arayüz, `main.js` frame/girdi/başlatma); `overlay.js` dört dosya (`overlay.js`, `overlay-farm.js`, `overlay-skills.js`, `overlay-click.js`). Yukarıdaki tablolarda "main.js" geçen yerler bu dosyaların birini ifade eder. Düz betikler olduğu için global paylaşım değişmedi; yükleme sırası index.html'dedir ve bozulmamalıdır.

## T51: mobil sol üst çakışması (#154)
- Dikeyde uyku deposu çipi "Puan: N" metninin sağına (x76,y20, 24x8) alındı; 3 haneli puanda bile takviye rozetiyle (x100) çakışmaz. Yıldız simgesi 14 px'e indi.
- Rehber çubuğu y33, 11 px yüksekliğe indi (alt kenar y44); ev çatılarına değmez.
- `ui.js`: 360x740 görünümü eklendi; puan metninin ölçülü kutusu ile çip/rehber/takviye çakışması ve sağ şerit öğelerinin (ses, dişli, görev, mevsim) tuval dışına taşmaması test edilir.
- Görüntüler: design/ekran/t51-*.png

## T52: ses ve müzik (#155)
- `sound.js` yeniden yazıldı; hâlâ dosyasız (WebAudio). Kablolama: ana kazanç (seviye²) -> efekt kolu + müzik kolu. İlk girdiye (pointerdown/keydown) kadar ses bağlamı yok = sessiz.
- Efektler: 5 eski + 12 yeni (click, plant, buy, cast, bite, catch, order, cluck, moo, birth, quest, merchant). `merchant` T55 tüccarı için hazır, henüz çağrılmıyor. Efekt tanımında `gap` (ms) çok çiftçide yığılmayı önler; `notes` üçüncü eleman = kayma (glissando); `noise` = filtreli gürültü (sıçrama).
- Olaylardan ses: `soundWatch(state)` durum farkına bakar (yumurta, süt, balık, olta, hayvan, ekim, satın alma); mantık koduna dokunmaz. `catchUp()` ssonunda `soundWatchReset()` çağrılır, böylece çevrimdışı/arka plan dönüşünde ses çıkmaz.
- Müzik: 4 ölçülük sakin döngü (pad + bas + seyrek pentatonik çalgı), mevsime göre kök ve dizi; sabit tohumlu üretici (`mrand`). 400 ms'de bir `audioTick` 2 sn ilerisini planlar (≈0,1 ms).
- Ambiyans: rüzgâr yatağı (mevsime göre seviye), yağmurda yağmur yatağı, bahar/yaz kuş, sonbahar esinti, kışın seyrek çan. Hepsi "Müzik, doğa sesi" kolunda.
- Sekme gizlenince `AudioContext.suspend()`, dönünce `resume()`.
- Ayarlar (save v24): `sound` (efekt), `music`, `volume` (0-10). Ayarlar penceresi 6 satır; ses seviyesi satırında [−] %N [+]. HUD simgesi ve N tuşu hepsini susturur/açar.
- Testler: smoke (efekt sayısı, olay sesleri, gap, v23→v24 göçü, ayar doğrulama), ui.js (gerçek tıklama, kayıt, bağlam, gizli sekme).

## T53: gün ışığı ve gölgeler (#156)
- Yeni `src/light.js` (yalnız görsel). Gün saati `seasonClock`tan türer: her mevsim bir gündür ve şafakla başlar; kayıtta yeni alan yok, çevrimdışı süre doğal yansır.
- Işık katmanı: oyun alanına tek yarı saydam dolgu (HUD ve paneller karartılmaz). Renk anahtarları paletten (`LIGHT_KEYS`): şafak `pinkLight`, akşam `pumpkinLight`, alacakaranlık `magicDark`, gece `shirtDark`; ara tonlar karışım. En çok %38; yağmurda `silverDark` ile ek kararma (gece aşılmaz).
- Gölgeler: bina yanında eğik şerit (sabah sola, akşam sağa uzar, öğlen kısa, gece yok), mevcut oval zemin gölgeleri ve karakter gölgesi korunur.
- Gece ışıkları: ev pencereleri parlar (çekirdek, iki halka, zemine ışık) ve fenerler (tek, geniş düzende üç) ısınır; tinten sonra çizilir.
- Ayarlar > "Gün ışığı efekti"; yüksek kontrast açıkken katman kapalıdır (okunurluk önce). Kayıt sürümü değişmedi: eski kayıtlarda alan yoksa açık sayılır.
- Testler: `ui.js` palet içi renk, en çok %38 saydamlık, HUD yazı kontrastı (tüm saatler, yağmurlu da), ayar ve yüksek kontrast, kare süresi (mobil 1 ms). `regres.js` 3 yeni ışık ekranı. Görüntüler: design/ekran/t53-*.png

## T54: meydan alt satırı ve hotbar (#157)
- Görev rozeti geniş düzende meydanın altında kendi satırına alındı (y112-124, tam panel genişliği); envanter ızgarası 14 px aşağı (y126, hücre 28x20). Tezgâh stok değeri etiketi (`stallLabel`) yazıyı ölçüp genişler ve meydanın içinde kalır: 10K, 100K, 1M, 10M, 128M kırpılmaz. Rozetin ödül yazısı artık saksıların üstünden geçmez.
- Hotbar: "…" yuvası sığmayan ürün sayısını "+N" gösterir (`hotbarHidden`). Ürün gezme: `[` `]` ve Shift+Sol/Sağ ok (düz ok yürütmeye ayrılı kalır; `cycleCrop` evrimleşmişler dahil tüm listeyi gezer), tekerlek (önceden vardı), hotbar'da yana sürükleme (dokunmatik, her hotbar adımında bir ürün) ve "…" ile seçici penceresi (iki sekme, kaydırmalı). Tooltip'te kısayollar yazar.
- Testler (`ui.js`): etiket genişliği ve çakışma, 15 ürünün `]` ile gezilmesi, Shift+ok'un karakteri yürütmemesi, seçicide her ürüne ulaşılması, sürükleme. Görüntüler: design/ekran/t54-*.png

## T56: hareketli karakterler (#164)
- Yeni görseller (`gen_assets.py`): `chars.png` (5 rol x 20 kare: down/up/side 0-3 yürüme, dig, pull, give, fish; sağa bakar) ve `animals.png` (tavuk ve inek: duruş, adım, 2 yemleme/otlama karesi). Rol renkleri eski yardımcı simgeleriyle aynı (çiftçi/oyuncu mavi, ekici yeşil, satıcı kırmızı-turuncu, balıkçı mavi, koordinatör mor). `world.png` ve `ui.png` değişmedi (duruş sprite'ları birebir aynı).
- Kare seçimi hızla orantılı: `trackMotion` her karakterin katettiği yolu toplar, her `STRIDE_PX`=4,5 px'te bir kare ilerler (ayak kaymaz). Yön baskın eksenden: yan, ön, arka. Duran karakter geçiş karesinde bekler.
- Eylem: oyuncu `playerDo(kind)` ile ekerken (dig), hasatta (pull), depoya bırakırken ve hayvan alırken (give), olta atarken (fish) 0,36 sn iki kare oynar; yürüyünce kesilir. Yardımcılar durunca işine göre çalışır (ekici kazar, çiftçi çeker, satıcı uzatır, balıkçı olta sallar); koordinatör patika ucunda bekler.
- Hayvanlar: tavuk gagalar, inek otlar ve kuyruk savurur (periyodik), aksi halde adım kareleriyle gezer.
- Testler: `ui.js` boyutlar, yol-kare ilerlemesi, eylem, 15 karakterle kare süresi (0,6 ms) ve tüm `assets/*.png` renklerinin paletten olması. Görüntüler: design/ekran/t56-*.png (kare dizisi: t56-kare-dizisi.png).

## T60: tarla içi bitki yoğunluğu, 2. tur (#168)
- Yeni `assets/cropmini.png` (gen_assets.py, manifest `cropmini.kinds`): büyük bitki karelerinden otomatik indirgenen küçük bitkiler. `sq` 8x8 (havuç, domates, patates, çilek, biber): 4x3 sıra; `tall` 8x16 (mısır, üzüm, elma): 4x2 ince sıra; yayılanlar (kabak, kavun, lahana) eski büyük 2-4 bitkiyle kalır. Yeni ürün satırı eklenince küçük bitkisi otomatik üretilir (JS tarafı `CROP_KIND` ile aynı türleri bilmeli; ui.js manifestle karşılaştırır).
- Doluluk: filiz 6/12, genç 9/12, büyük ve olgun 12/12 (uzun: 4, 6, 8, 8). Gövdenin üst yarısı rüzgârla 1 px sallanır (azaltılmış harekette durur). Her bitkinin y konumu tarla indeksine göre 1 px oynar (düz çizgi hissi kalmaz).
- Kare süresi: 16 olgun tarlayla 0,8 ms (iki `drawImage` x 12 x 16); önbellek gerekmedi. Renk körü ✓ rozeti çalışır (testli).
- Görüntüler: design/ekran/t60-*-{erken,orta,olgun}.png

## T57: tarla etkileşim efektleri (#165)
- Ekme: toprak zerreleri; aşama geçişinde yaprak kıpırtısı; olgunlaşınca yumuşak sinüs nabzı (eski sert yanıp sönme kalktı, renk körü ✓ rozeti duruyor).
- Hasat: yaprak parçacıkları + uçan ürün simgesi (`carry` bayrağı farm.js hasat olayında).
- Bütçe: en çok 60 parçacık, 8 uçan; kare başına en çok 6 tam hasat efekti. Parçacıklar oyun alanına kırpılır.
- Çevrimdışı dönüşte `fxWatchReset()` ile efekt çıkmaz.
- Ekranlar: design/ekran/t57-ekme.png, t57-olgun.png, t57-hasat.png

## T58: çevre zenginliği (#166)
- seasons.png artık 5 satır: 0 düz çim, 1 tarla toprağı, 2-4 çim varyasyonları (`grassRow(tx, ty)`, konumdan türer, arka plan önbelleğinde bir kez çizilir; kapalı arsalarda da kullanılır).
- world.png'ye 8 sütun eklendi (sona, sıra bozulmadı): reed, lily, rocks, flower_bed, leaf_pile, snow_mound, dirt, step. `WORLD_ICONS` (core.js) ve gen_assets.py'deki `world_names` aynı sırada olmalı; ui.js testi manifestle karşılaştırır.
- Ev önü: toprak yol + basamak + iki yanda çiçek öbeği (sonbahar yaprak yığını, kış kar yığını). Sağ şerit ağaç dipleri mevsimlik (çiçek/kaya/yaprak/kar).
- Gölet: kıyıda 3 kamış, suda 3 nilüfer (±1 px sallanır, kışın yok) çalışma zamanında çizilir; tıklama alanı ve olta konumları değişmedi.
- Kapalı arsalar (sıradaki hariç): ortada süs (çiçek/kaya/yığın), arsa alınınca kalkar.
- Dekor bina ve tarla alanlarını örtmez (arka plan katmanı, tıklanabilir öğelerin altında); önbellek: dört mevsimde kare süresi < 1 ms.
- Test: T58 bloğu (manifest uyumu, çim satırları, önbellek, kare süresi). T57 olgunluk testi saate bağlıydı; nabız en açık ana sabitlendi.
- Ekranlar: design/ekran/t58-*.png

## T59: bina aşamaları (#167)
- Aşamalar durumdan türer, kayıt sürümü değişmez: ev (tarla sayısı >=12 → 2. aşama, 16 tarla ya da doğuş → malikâne), sera (seviye 1-3), kümes (tavuk >=3, 6), ahır (inek >=2, 4), depo doluluğu (eşyalar 1-29, 30-149, 150+; kasa ve çuval yığını).
- world.png'ye 24 sütun eklendi (house2/3, greenhouse2/3, coop2/3, barn2/3, depo_fill1-3, snow_<bina>); `WORLD_ICONS` ve manifest aynı sırada. Kar kapakları (`snow_cap`) her bina varyantının üst kenarından üretilir; yalnız kar pikselleri vardır.
- Ev arka plan önbelleğinde çizilir: `bgCache[mevsim] = {stage, c}`; ev aşaması değişince yeniden kurulur.
- Çalışma zamanında: baca dumanı (üç yumuşak tütün, kışın yoğun; malikânede iki baca), kapı önü hayvanları (kümeste en çok 2 tavuk, ahırda en çok 2 inek; yemler), kışın çatı karı.
- Etiketler ve "!" rozeti değişmedi (hayvanlar etiket ve yem çubuğunun üstünde kalır).
- Ekranlar: design/ekran/t59-asama1/2/3.png, t59-asama3-kis.png

## T61: mobil dokunmatik cila (#169)
- Etkin dokunma hedefi: `pickButton` hedefleri 44 CSS px'e genişletir ama komşular payı kısaltır. Dikey düzende (360 px ekran = ölçek 1,32) her ana ekran, ayarlar ve pencere hedefi artık en az 33,3 mantıksal px; ui.js bunu merkezden geçen doğrularda 0,25 px adımla ölçer (ana ekran + ayarlar + 8 sekme + tohum listesi, 360x740 ve 390x844).
- Dikey düzen değişiklikleri: hotbar 7 ekin + "…" (yuva 32x34), envanter ızgarası 32x32, çiftçi/tarla/sipariş ve menü düğmeleri 32-34 yüksek, ayar/ses/görev rozeti sağ kenarda 34 geniş dokunma alanı (görünür düğme 22x22), tuval yüksekliği 437 → 460. Ayarlar satırı 34; Yetenek düğümleri 30, sekmeler 33, Depo satırları 36, yatırım ve tohum satırları 34.
- Güvenli alan: `viewport-fit=cover`, body dolgusu `env(safe-area-inset-*)`; `fitCanvas` dolgunun içindeki alana sığar (ui.js dolguyu elle verip denetler).
- Yatay telefon (844x390): geniş düzen kesirli ölçekle (1,43) ekranı doldurur. Dar yerlerdeki ayar/ses düğmeleri etkin 23-32 CSS px'te kalır; geri kalan hedefler >= 32. Yatayda 44 px için ayrı düzen gerekir (açık sınır).
- Uzun basış: hotbar yuvası (tohum fiyatı, süre, mevsim çarpanı) ve envanter yuvası (adet, birim fiyat) ipucu açar; hint alanları hud.js `hintAreas`.
- Titreşim: `buzz(ad)` (sound.js), yalnız dokunmatik algılandıktan sonra ve Ayarlar > "Dokunma titreşimi" açıkken; ses kapalıyken de çalışır. Ayar `settings.haptic` (kayıt sürümü değişmedi, eksik değer açık sayılır).
- Sürükleyerek ekme/hasat izi: geçilen tarlalar altın çerçeve, merkezleri kesikli çizgiyle bağlanır, parmak halkası ve "+N" sayacı (`drawDragTrail`).
- Rehber çubuğu: ölçümlü test, üç mobil çözünürlükte bina ve etiketleri örtmediğini doğrular.
- Ekranlar: design/ekran/t61-*.png

## T62: ekran regresyonu genişletme (#171)
- regres.js: 32 → 69 ekran, 3 çözünürlük (masaüstü, mobil, dar mobil 360x740; dar mobilde 13 kritik ekran). Yeni ekranlar: öğle ışığı, 4 mevsim, ayarlar, erişilebilirlik (büyük yazı + kontrast + renk körü), çevrimdışı dönüş, uzun basış ipucu, gelişmiş bina (yaz/kış), olgun tarlalar. Görevler sekmesi sekme7 olarak zaten vardı.
- Eşik tablosu (`out/regres-tablo.md`: ekran, fark, eşik, durum) ve fark görselleri; eşik varsayılan %2, ekrana özel `LIMITS`.
- `--tekrar`: ekranları iki geçişte üretip SHA-1 özetlerini karşılaştırır (belirlenimlilik; 69/69 aynı).
- README'de güncelleme adımları yazılı. Tüccar penceresi (T55) K59 sonrası eklenecek.

## T63: mobil sağ şerit (#187)
- Kök neden: görev rozeti dikeyde 20x40'lık koyu kutuydu ve ödül yazısı (+2.4K) ayar/ses düğmelerinin yanına süzülüyordu. Rozetin dokunma alanı 34x68 kaldı (T61), görünen kutu içeri çekildi (`questChipVis`), ödül yazısı dikeyde rozetin altına iner, geniş düzende rozetin içinde belirir, uzun yazı tuval kenarında kısıtlanır (`questFlashPos`).
- ui.js `t63Check`: 360x740, 390x844 ve 844x390'da hedefler ve rozetler tuval içinde, ayar/ses/rozet/ödül yazısı kutuları çakışmaz.
- Ekranlar: design/ekran/t63-*.png

## T66: ilk 10 dakika öğreticisi (#191)
- Mantık `src/tutorial.js`: 6 adım (ekim, hasat, hepsini sat, çiftçi al, tarla aç, sipariş); her adımın bitişi oyun durumundan türer (`TUTORIAL_STEPS[i].done`), `tutorialTick` her karede ilerletir. Kayıt: `state.tutorial = { step, done, manual }` (kayıt sürümü 27 (K58 26 almıştı); v26 → eski oyuncular bitmiş sayılır, yeni oyun 0. adımda). Yeniden doğuş öğreticiyi korur. Tüm metin rehberi bitmişse (ya da testlerdeki `guide = 99`) öğretici çıkmaz.
- Görsel `fx.js`: hedef altın nabızlı çerçeve + iç parıltı, hedefe bakan zıplayan ok, hedefin karşı yanında kart (adım adı, 6 ilerleme noktası, en çok 3 satır metin, Atla / İleri). Vurgu yalnız çizimdir: tıklama hedefe geçer, yalnız kart düğmeleri tıklamayı tüketir. Hoş geldin kartı açıkken, pencere/ayar/sipariş açıkken ve çevrimdışı raporda gizlenir; öğretici varken üstteki rehber hapı çıkmaz.
- Mobil metni "dokun", masaüstü "tıkla"; Atla düğmesi mobilde etkin 44 CSS px (ölçümlü).
- Ayarlar > "Öğreticiyi tekrarla": elle kip (koşullar sağlanmış olsa da adımlar "İleri" ile geçilir). Ayarlar penceresi 9 satır (geniş düzende satır aralığı 24).
- Testler: smoke (mantık, kayıt, göç), ui.js T66 bloğu (altı adımda yerleşim, tıklama geçişi, Atla, tekrarla), akis.js (ilk satış 24 sn), regres "ogretici".
- Ekranlar: design/ekran/t66-*.png

## T64: mevsim paletleri ve geçiş
- `light.js` `drawSeasonTint`: yaz sıcak (cornLight .09), sonbahar turuncu (pumpkinLight .17), kış soğuk mavi (ice .15), ilkbahar yalın. Yalnız oyun alanı; HUD karartılmaz; yüksek kontrastta kapalı.
- `hud.js` `seasonWatch/seasonBlend/seasonBlendBg`: mevsim değişince eski arka plan ve ton 2 sn'de sönerek yenisine karışır; "X başladı" şeridi 2,6 sn; açılışta ve çevrimdışı dönüşte tetiklenmez.
- Sonbaharda 10 düşen yaprak, kışta 12 kar tanesi (ortam animasyonu, parçacık havuzunun dışında). Geçiş parçacıkları havuzla birlikte en çok 60 (`PART_MAX`).
- Kışın gölet donar (`scene.js` `drawPond`, yalnız palet renkleri).
- Ayarlar > "Hareketi azalt" (`settings.reduceMotion`, sürüm artışı yok; sistem "hareketi azalt"ı da sayılır): `reducedMotion()` T65/T68 de bunu kullanmalı. Geniş düzende ayar satır aralığı 22 (10 satır).
- Sınama: ui.js T64 bloğu, regres 72 ekran güncellendi.

## T65: para ve satış geri bildirimi
- `fx.js` `sellFx`: satışta depodan para sayacına uçan sikkeler (karede ≤12, havuz bütçesi 60 içinde); sayaç sikkeler inene dek bekler (`moneyHold`), sonra akıcı sayar (`stepMoney`, `shownMoney()` HUD'da kullanılır) ve kısa büyüyüp parlar (`moneyPop`).
- Sipariş teslimi: "✓ TESLİM" damgası (1,1 sn) ve ≤16 konfeti. Yumurta ve süt toplanınca (`fxPush({kind:"collect"})`, farm.js) ürün envanter yuvasına uçar.
- "Hareketi azalt" (T64 ayarı): sikke, konfeti ve uçuş yok, sayaç anında güncellenir, damga sabit görünür.
- Sınama: ui.js T65 bloğu.

## T67: ürün ayrıntı kartı
- `src/itemcard.js` `itemCard(state, id)`: ad, satış fiyatı ve stok, tohum fiyatı ve büyüme süresi, sezon çarpanları (güncel mevsim *), ekim mevsimi sınırı, tarif ("Tarif:") ve girdiği tarifler ("Girer:"). Hepsi `src/data` ve `itemPrice` üzerinden okunur; sabit metin yok.
- `hud.js` `hintAreas` girişlerindeki `card: id` kartı açar: hotbar yuvası, envanter yuvası ve açık seçicideki her ürün. Masaüstünde üzerine gelme, mobilde uzun basış (3,5 sn). `itemCardBox` kartı yazıdan ölçer, tuvale sığdırır (altta yer yoksa üstte).
- "…+N" yuvası mevcut seçiciyi açar (gruplu sekmeler); seçicideki her ürün de kart verir.
- Sınama: smoke itemCard, ui.js T67 bloğu (tüm ürün türleri, hover, uzun basış).

## T68: sahne anları
- Yeniden Doğuş sinematiği (`fx.js` `cineStart/drawCine`): oyun durumu önce değişir, 3 sn'lik kaplama yalnız görsel (ekran solar, altın halkalar ve kıvılcımla tohum parlaması, "YENİ DÖNGÜ" ve kazanılan tohum). Tık ya da tuş atlar. "Hareketi azalt": halkasız sade kart, 1,4 sn.
- Festival (`scene.js` `drawFestivalWorld`): bayraklara ek olarak ipte sarkan fenerler (akşam parlar) ve patikada üç yemek masası; konfeti hareketi azaltta kapalı. Müzik (`sound.js` `scheduleBar`): festivalde üç nota daha ve tiz oktav.
- Altın Başak: gökyüzünden başağa inen üç kuşaklı ışık huzmesi (`drawGolden`); hareketi azaltta sabit.
- Sezon bandı T64'te yapıldı.
- Sınama: ui.js T68 bloğu.

## T69: öğretici kartı oyun alanını örtmez
- `fx.js` `tutorialLayout`: kart yalnız kenar şeritlerinde durur (geniş: üst bant y 18-42; mobil: bina şeridi y 48 ya da, hedef binalardaysa, envanter şeridi y 300) ve hedefi, tüm tarlaları, açılacak tarlayı ve göleti kesmeyen ilk yuvayı seçer. Metin en çok 2 satır (9 px, sığmazsa 8 px), başında adım numarası (1/6); Atla (ve elle kipte İleri) kartın sağında hep durur.
- Ok hedefe bakar: kart hedefin üstündeyse ve yer varsa araya, yoksa hedefin öbür yanına konur.
- Sınama: ui.js T66 bloğu artık kartın hedef/tarla/gölet/açılacak tarla ile kesişmediğini ve elle kipte de sığdığını her adımda, 3 görünümde ölçer.

## T70: başarım ve koleksiyon ekranı
- Veri `data/achievements.js`: her başarımda `cat` (hasat, para, hayvan, balık, sipariş, doğuş, gizli; gizliler yalnız "Gizli"), sayısal eşiklerde `goal: [mevcut, hedef]`; `ACH_CATS` ve `achProgress(state, a)`. Yeni başarım eklerken `cat` zorunlu.
- `fx.js`: `achGeo()` yerleşimi (7 sekme, 3 sütunlu rozet ızgarası; mobilde sekmeler ve kapat ≥ 44 CSS px), kazanılan renkli/kazanılmayan soluk, gizli "?" ve "???", rozette ilerleme çubuğu, "cur/hedef" ve ödül, sol üstte n/56, sekmede kazanılan/toplam.
- Yeni kazanılanlar kimlikle izlenir (`achNewIds`): panel açılınca ilk ilgili sekme seçilir, sekme ve rozette altın nokta; açılışta görülmüş sayılır; HUD rozeti açıkken sıfırlanır.
- Gezinme: sol/sağ ok sekme, yukarı/aşağı ve tekerlek/sürükleme satır kaydırır.
- Sınama: ui.js T70 bloğu (56 başarım tek kategoride ve hepsi görünür, ilerleme, gizli maske, yeni vurgusu, klavye/tıklama).

## T73: öğretici kartı ayar ve ses düğmelerini örtmez
- Geniş düzende kart genişliği 246 → 236 (sağ ucu x 240; ayar/ses düğmeleri x 244'te). Mobilde kart x 236'da biter (düğmeler 238'de).
- ui.js T66 bloğu artık kartın ayar, ses, sezon paneli, para sayacı ve görev rozetiyle de kesişmediğini ölçer.

## T74: piyasa göstergesi ve canlı meydan
- `src/plaza.js` (yalnız görsel, kayda yazılmaz): tezgâh üstünde seçili ürünün piyasa farkı çipi (▲/▼/— oku + işaretli yüzde + renk; veri `state.market` / `marketMult`), envanter yuvalarında yüksek/düşük ok (`MARKET.showHigh/showLow`) ve en iyi satılacak ürünün (saklananlar hariç) nabız çerçevesi.
- Geniş düzende meydanda 3 köylü (chars.png) gezer; satış olayında en yakını tezgâha gelir, verir ve döner (`plazaVisit`, 3 sn). Çeşmede su damlaları. Dikeyde köylü ve çeşme gizli (yer yok); oklar dikeyde de var.
- "Hareketi azalt": köylüler durur, damlalar yok, vurgu nabızsız. Pano rozeti (sipariş sayısı) zaten vardı.
- Sınama: ui.js T74 bloğu.

## T75: hava efektleri
- `hud.js` `drawWeatherOverlay`: yağmur (su birikintisi ve halkalar), fırtına (eğik yağmur, kararma, ~7 sn'de şimşek ve yıldırım), kuraklık (çatlak toprak, yükselen toz), don (köşe buz kristali, mavi ton), dolu (sekerek düşen parçacık). K62 türleri `WEATHER.types`'a (`storm`, `hail`) eklenince adı ve çarpanı veriden gelir; `weatherNow` artık veri tabanlı, bilinmeyen simge yağmura düşer.
- Parçacık bütçesi: ambient hava parçacıkları havuzla birlikte en çok `WX_BUDGET` = 80 (`wxCount`). "Hareketi azalt": sabit ton ve sabit çizgiler, şimşek ve hareket yok.
- Olay bandı: olay başlayınca 3 sn ("Yağmur başladı"); olaya ≤ 30 sn kala "Hava! 25s" uyarı çipi (tür önceden bilinmez; `weatherWarning`).
- Rüzgârda bitki sallanması yapılmadı (K62 rüzgâr olayı yok; eklenirse `drawWeatherOverlay`'a türü eklenir).
- regres.js: hava-yagmur, hava-kurak, hava-don, hava-firtina, hava-dolu (fırtına ve dolu için türler görsel amaçlı geçici eklenir).

## T76: büyük ekran, keskinlik, tam ekran
- `fitCanvas`: geniş düzende ölçek aygıt pikselinde tam sayı (`floor(fit*dpr)/dpr`); 1x ekranda 2x, 3x… , 2x ekranda 2,5x gibi yarım adımlar da keskin kalır. Yatay telefon ve dikey düzen kesirli ölçek kuralı aynı.
- Yan boşluklar: `index.html` gövdesi çim dokusu, tuval ahşap çerçeve (box-shadow). 21:9 ve kare ekranda tuval ortada, çerçeveli.
- Tam ekran: `V` tuşu (F çiftçi almaya ayrıdır) veya Ayarlar'da "Tam ekran (V)" satırı (`toggleFullscreen`, main.js). Satır yalnız geniş düzende (`syncSetRows`, dikeyde yer yok). Geniş ayar penceresi satır aralığı 22 → 20 (11 satır 272 px'e sığar).
- Boyutlanma yalnız CSS ölçeğini değiştirir; oyun durumu etkilenmez.
- Sınama: ui.js T76 bloğu (1920x1080, 2560x1440, 3840x2160, 1366x768, 1024x768, 2560x1080, 900x900: tam sayı ölçek, merkez tıklama geri dönüşümü, gerçek fare tıklaması, yeniden boyutlandırma, kare ≤ 25 ms). regres.js: fhd, qhd, uhd4k (oyun, ayarlar).

## T77: boş durumlar
- Görevler: bekleyen kutuda saat simgesi, `Yeni görev geliyor: m:ss` (gerçek veri `state.quests[i].wait`), `QUESTS.refillSeconds`'a göre dolan çubuk ve ipucu satırı. Hareketi azalt: ibre sabit. Sipariş panosunun geri sayımı zaten vardı.
- Depo boşken ortalı kutu: çanta simgesi ve "olgun ürünü topla, çantan dolunca depoya git" ipucu.
- Yardımcı sekmesinde kilitli kart yok (hepsi satın alınabilir); "Al" düğmesinde eksik tutar T71'de.
- regres.js: bos-depo, bos-gorev (masaüstü, mobil, mobil-dar). ui.js T77 bloğu.

## T71: pencere ve sekme cilası
- `ovBtn(rect, etiket, tür, alt)` (overlay.js): tüm pencerelerde ortak düğme. Durumlar normal / üzerine gelme / basılı (1 px aşağı, düz) / devre dışı; türler ok, no (para yetmiyor), off, max, blue, plain. Birleştir, Sakla/Sat, yardımcı Al, çiftlik (sera, yükseltmeler), bahçe Dik ve Altın Tohum Al düğmeleri bunu kullanır. Tıklama alanı (`pickButton`) değişmedi.
- Parası yetmeyen düğmede ikinci satırda `eksik 3.2K` yazar (Altın Tohum için tohum cinsinden). Sekmeler ve X düğmesi de hover/basılı renk alır; `ovDown` main.js'te fare/dokunma ile tutulur.
- Açılış/kapanış: `drawOverlayAnimated` 120 ms solma ve 10 px kayma; "Hareketi azalt" açıksa anında. regres.js `ovAnimSnap()` ile animasyonu bitmiş yakalar.
- Bilinen: `play.js` "ilk çiftçi alınamadı" hatası main'de de var (K60 sonrası denge), T71'den bağımsız.

## T72: tıklanabilir dünya
- `src/animals.js`: tavuk ve inek tıklanınca zıplar (0,45 sn, hareketi azalt: yok), kalp çıkar, `cluck`/`moo` sesi, mini kart (`drawItemCard` bileşeni: yem stoğu, sonraki yumurta/süt süresi, toplam). Hayvan konumu zamandan hesaplanır (`roamerXY`, scene.js ile ortak), hareket halindeyken de tıklanır; dokunma alanı `pickButton` ile ≥ 44 CSS px.
- Baloncuklar: yumurta/süt yeni çıkınca 1,2 sn ürün baloncuğu; yem bitip üretim beklerken kırmızı uyarı baloncuğu (yem simgesi + !).
- Ev ve seraya tıklayınca Çiftlik sekmesi açılır. Kümes ve ahıra tıklama eskisi gibi hayvan satın alır; depo ve tezgâh davranışı değişmedi.
- Not: yumurta/süt kümesde birikmez, üretimde doğrudan envantere gider (`runCoop`/`runBarn`). Bu yüzden "baloncuğa tıkla topla" yapılmadı; birikim istenirse kodcudan stok mantığı gerekir.
- Hayvan kartı `drawItemCard` ile ürün kimliği olmayan öğelerde de çalışsın diye `spriteRow` yalnız ekin ise çağrılır.
- Sınama: ui.js T72 bloğu; regres.js hayvan-karti, hayvan-baloncuk.

## T55: gezgin tüccar, yeni balık ve ürün görselleri
- `gen_assets.py`: crops.png satır 11-13 (lavanta, safran, ejder meyvesi; 4 büyüme karesi), items.png satır 21-32 (balık çorbası, füme balık, levrek, turna, somon, yılan balığı, koi, lavanta çayı, safranlı pilav, lavanta şarabı, kraliyet ziyafeti, ejder şerbeti; sıra `ITEM_ROWS` ile aynı), chars.png `trader` satırı, world.png `trader_cart`, ui.png `merchant`. Yeni palet renkleri palette.json'a girdi; elle PNG yok.
- `src/trader.js`: dünyada patikanın sağ ucunda mavi tentli araba ve tüccar (gelirken/giderken 3 sn yürür), kalan süre etiketi, yapılabilir teklif sayısıyla baloncuk; tıklayınca teklif penceresi (Takas / Alım / Tarif, verilecekler yeşil-kırmızı, alınacak mavi, Kabul düğmesi ortak `ovBtn`). Mantık farm.js K59 (`canAcceptOffer`, `acceptOffer`). Esc ve dışına basma kapatır. Mobilde aynı (dünya koordinatı aynı).
- Doğuş kilidi (K60): kilitli ürünler hotbar ve seçicide kilit simgesi alır, ipucu "N. yeniden doğuştan sonra açılır" der.
- Olta yemi: Koleksiyon sekmesinin başlığında "Yem: Solucan" + sonraki yemi alma düğmesi (`buyBait`). Balık koleksiyonu sekmesi zaten K56'dan vardı.
- regres.js: tuccar-dunya, tuccar-pencere, balik-koleksiyon, yeni-urunler. ui.js T55 bloğu.

## T78: erişilebilirlik 2
- `src/a11y.js`: klavye odağı. Tab (tuvaldeyken) hedefleri gezer: ana ekranda düğmeler, hotbar, tarlalar (ad ve olgunluk), depo, gölet, kümes, ahır, tüccar; pencere açıkken yalnız o pencerenin hedefleri (Çiftlik, ayarlar, sipariş, başarım, tüccar, karşılama). Ok tuşları odağı yöne taşır, Enter/Boşluk tıklar (aynı tıklama yolundan, davranış aynı), Esc kapatır. Son hedeften sonra Tab odağı sayfaya bırakır (tuzak yok). Fare/dokunma odağı kapatır. Odak halkası: sarı çift kenarlık, siyah dış çerçeve (`drawFocusRing`).
- Tuval: `tabindex=0`, `role=application`, `aria-label` (kısa kullanım). Gizli `#live` (aria-live=polite): her `notify()` oraya da yazılır; aynı metin 4 sn tekrarlanmaz, kuyruk en çok 3. Odak değişince hedef adı okunur.
- Kısayol değişikliği: ürün seçici Tab'dan I tuşuna taşındı (Tab artık odak gezintisi). 1-9, O, M, H, E/Boşluk, F, G, X, Q aynen.
- Sınama: ui.js T78 bloğu (yalnız klavye ile tarla hedefleme/ekme, pencere, tuzak yok, canlı bölge). regres.js odak-halkasi.

## T81: tüccar tohum teklifleri (arayüz)
- Tüccar penceresi satır yükseklikleri türe göre (`trdRow`): tohum satırı 52, diğerleri 48; pencere yüksekliği satırlardan hesaplanır ve dikey ortalanır.
- Tohum satırı: ürün simgesi ve adı, birim fiyat, stok, "Nadir xN satış" rozeti (yıldız simgesi + metin, renge bağlı değil) ve 1/5/10 adet düğmeleri (altında toplam fiyat; parası ya da stoğu yetmeyen pasif). Alım `buySeeds`, adetler `TRADER.seedQtys`.
- Arabada tohum teklifi varken (hazır takas yoksa) filiz simgeli baloncuk çıkar. Ürün kartında "Nadir ürün: satış xN" ve elde tüccar tohumu satırı.
- Klavye hedefleri: her tohum adet düğmesi ayrı hedef. Düzeltme: pencere açıkken görev çipi tıklamayı yutuyordu (fx.js).
## T79: performans ve pil
- `src/perf.js`: kare aralığı kayan ortalaması (120 kare). 22 ms üstü olursa `PERF.auto` kalıcı açılır ve bir kez "Yavaş cihaz: efektler azaltıldı" bildirilir. `perfLite()` açıkken parçacık bütçesi 1/3, hava parçacıkları 1/3, ortam ışıkları (drawAmbient) kapalı.
- Ayarlar > "Düşük güç modu" (`settings.lowPower`, kayıtlı): çizim 30 kare/sn, güncelleme her karede sürer (oyun hızı değişmez). Ayar kutusu 12 satır: geniş satır aralığı 18, dikeyde kutu `446 - h` ile yukarı kayar.
- Sekme gizliyken `frame()` yeniden `requestAnimationFrame` istemez; `visibilitychange` dönüşte `last` sıfırlanır, `catchUp()` geçen süreyi oynatır, döngü yeniden başlar (K65 saat güvenliği aynen).
- Testler (ui.js T79): gizli sekmede rAF yok, otomatik azaltma eşiği, 30 kare/sn, 4x CPU kısıtında çizim maliyeti (normal <= 33 ms, düşük güç <= 20 ms), düşük güçte sahne okunur.

## T85: doygunluk göstergesi
- Envanter yuvasının sağ üstünde 3 küçük kutu: dolu kutu sayısı ve renk kademeyi verir (1 sarı hafif, 2 turuncu doygun, 3 kırmızı çok doygun; taze/dengeli gösterilmez). Veri `supplyInfo(state, id).sat`; kademe eşikleri 0,1 / 0,35 / 0,65.
- Tezgâh ipucu: doygun (kademe >= 2) ve saklanmamış ürün sayısını yazar ("N ürün doygun, bekletirsen fiyatı toparlanır").
- Koordinatör satırında Plan düğmesi varken "sn/iş" yazısı yok (yer yok).
- ui.js: dolaşan inek bazen bir düğmenin dokunma alanına denk gelip testi kararsız yapıyordu; her inek denenir ve açılan pencere kapatılır. Tüccar tohum alımında başarım ödülü parayı artırabilir, test `>=` ile bakar.

## T83: Yeniden Doğuş kartı
- Çiftlik sekmesindeki doğuş paneli iki ince ilerleme çizgisi (tarla, satış) gösterir; düğme "Doğuş durumu >" (hazırken parlayan "DOĞUŞ HAZIR +N") ayrıntı kartını açar (`overlay.farmView = 2`).
- Kart: tarla ve satış çubukları (veri `rebirthProgress`), tahmini süre (bu turdaki ortalama satış hızından; hız bilinmiyorsa "biraz oyna"), şimdi kazanılacak Altın Tohum ve gelir çarpanı geçişi, iki sütun "- Sıfırlanır / + Kalır" (simge + işaret, renk körü güvenli), büyük düğme.
- Doğuş artık `window.confirm` kullanmaz: tuval içi onay penceresi (`rebirthAsk`, fx.js). Enter onaylamaz; yalnız "Doğ +N" düğmesi. Esc ve dışına basmak vazgeçer. Klavye hedefleri a11y'ye bağlı.

## T84: Rehber sekmesi
- Menüde 11. sekme "Rehber" (`src/overlay-guide.js`); Z ya da ? tuşuyla açılır/kapanır (K dışa aktarma, H eğitim adımını atlama olduğu için kullanılmadı).
- Beş bölüm: Ürünler, Tarifler, Yardımcı, Pazar (doygunluk, pazar, hava, festival, çevrimdışı), Doğuş. Metinler `CROPS`, `RECIPES`, `HELPERS`, `SUPPLY`, `MARKET`, `WEATHER`, `PRESTIGE`, `PERKS` verisinden üretilir; denge değişince Rehber kendiliğinden güncellenir.
- Satırlar genişliğe göre sarılır; fare tekerleği, sürükleme ve yukarı/aşağı ok kaydırır, sol/sağ ok bölüm değiştirir; bölüm düğmeleri klavye odağında ("rehber ...").
- Simge yok: sekmede çizilen "?" işareti (`ovTabIcon`). Yeni sekme eklerken `OV_TAB_SHORT` ve `OV_TAB_ICONS` dizilerini de güncelle.

## T80: Fotoğraf modu ve "Çiftliğim" kartı
- `src/photo.js`: `photoMode` açıkken `draw()` yalnız sahneyi çizer (para/mevsim kutusu, hotbar, paneller, hava başlığı yok); `photoScene()` bunu bir kez çizip kırpar (geniş 384x240, dikey 272x340).
- Fotoğraf: İstatistik sekmesi > "Fotoğraf". Geniş 1280x720, dikey 720x1280; sahne en büyük TAMSAYI ölçekle (en yakın komşu) çerçeve içine konur, köşede "Çiftliğim · gg.aa.yyyy".
- Kart: İstatistik sekmesi > "Çiftliğim kartı" (iki düğme yan yana): küçük sahne + yeniden doğuş, toplam kazanç, en iyi tur, başarım sayısı. Kayıt kodu ve kişisel veri yok.
- İndirme `canvas.toBlob` + geçici `<a download>`; file:// tuvali kirli olduğundan ui.js `toBlob` ve `click` casus eder.
- Örnek çıktılar: `design/ekran/foto-ornek-*.png`, `kart-ornek-*.png`.

## T82: mobil dikey düzende boş şeritler
- Dikey tuval artık ekranı doldurur: ölçek genişliğe göre sabit (272 mantıksal px), yükseklik `TALL_BASE (460) + tallExtra()` (en çok +170). Artan yer alttaki envanter ızgarasına satır olarak eklenir (8 sütun, 2 + n satır), kalan pikseller satır aralığına (`INV.vgap`) dağılır; dünya görünümü ve hotbar'a dokunulmadı.
- Ekran yüksekliği değişince (adres çubuğu, döndürme) `resize` tuvali yeniden boyutlandırır. Kutular ve overlay `canvas.height` kullanır; sabit 446 yerine `canvas.height - 14` kullanan Ayarlar kutusu dahil.
- 390x844, 360x740, 412x915'te boş şerit < 1 px. Tarla hücresi büyütme (>= 56 px) bu işte yapılmadı: dünyayı yakınlaştırmak ayrı bir tasarım kararı.

## T86: sekme çubuğu (4 grup)
- Pencerenin üstünde iki satırlı şerit: grup düğmeleri (Çiftlik: Çiftlik/Bahçe/Önlem, Üretim: Birleştir/Depo/Yardımcı, İlerleme: Yetenek/Görevler/İstatistik, Bilgi: Koleksiyon/Rehber; sağda kapat) ve etkin grubun sekmeleri (simge + tam ad). `OV_GROUPS`, `ovGroupRect`, `ovTabRect`, `ovVisibleTabs`, `ovSetTab`.
- `overlay.tab` numaraları aynı kaldı; yalnızca yerleşim ve gezinme gruba göre. Gruba tıklayınca o grubun son açık sekmesi gelir (`overlay.lastTab`). Sol/sağ ok `OV_TAB_ORDER` sırasıyla sekmeler arası gezer (Rehber bölümleri artık `[` ve `]`).
- Geniş düzende pencere y=34'e indi (şerit 34 px); mobilde şerit 74 px, her düğme >= 34 mantıksal px (en dar ekranda >= 44 CSS px), etiketler kısaltılmaz.
- Yeni sekme eklerken `OV_TABS`, `OV_TAB_ICONS` ve `OV_GROUPS` üçünü de güncelle.

## T87: İstatistik grafikleri
- `src/overlay-stats.js`: rekor listesi (geniş tek sütun, dikey iki sütun), gelir/dk çizgi grafiği (son 60 dk), gelir kaynağı yığılmış çubuğu ve yüzde dizelgesi, tur süreleri çubukları (sarı çizgi: `PRESTIGE.targets` hedefi, kırmızı: hedefi aşan), ürün başına hasat ızgarası (simge + sayı).
- Veri `state.records` içinden: `rateHist` (60 dk), `srcSold` ({crop, craft, animal, fruit, order, other}), `tourHist` (saniye), `harvests`. Alan yoksa ya da boşsa "Henüz veri yok / doğuş yok / hasat yok" yazısı çizilir.
- Kare maliyeti ölçülür (ui.js, <= 25 ms); "PNG indir" alt yazısı mobilde >= 11 CSS px.

## T88: Önlem sekmesi görselleştirme
- `src/overlay-defense.js`: önlem kartları (simge, seviye çubuğu, "korur: Don · Dolu", Al düğmesi), üstte tahmin/özet şeridi ("✓ Hazır" / "! Eksik n/m", "Sonraki hava olayı ~m:ss") ve "Son olaylar (bu oturum)" listesi ("x0,5 yerine x0,7 | önlem +20%").
- Olay günlüğü `defLog` yalnızca oturumluk (kayda yazılmaz); `core.js` yeni hava olayında `defLogPush(state, tip)` çağırır.
- Eski Önlem çizimi `overlay-farm.js`'ten kaldırıldı; betik `overlay-skills.js`'ten sonra yüklenir.

## T89: Rehber okunurluğu
- Ürünler: tablo satırı (simge, ad, tohum→satış, süre, dört mevsim çipi); en iyi mevsim sarı çerçeveli, mevsimlik ürünün ekilebildiği mevsimde yeşil nokta. Dikey düzende iki satır (ad+fiyat, altında çipler). Veri `CROPS`'tan; yeni ürün otomatik gelir.
- Pazar: `satCurve` ile çizilen doygunluk eğrisi (yatay satış/kapasite, kesikli çizgi taban `SUPPLY.floor`). Başlıklarda ayırıcı çizgi, tarif başlıklarında ürün simgesi.
- Masaüstünde Tarifler/Yardımcı/Doğuş iki sütun; bölüm sekmeleri `OV.y+4`'e çıktı (boş şerit yok); kaydırma çubuğu 5 px sarı. Çok satırlı öğeler (`n` birim) kaydırmada öğe başına oturur (`guideSnap`).

## T91: Altın Tohum ağacı arayüzü
- `perkRows()`: dal başlığı + dalın güçleri, ön koşula göre iç içe (`depth`, `parent`); kaydırma satır sırasıyla. Ön koşul çizgisi üst satırın altından iner; kilitli satırda kilit simgesi ve "Önce: X", alınmış (Maks) satır yeşilimsi.
- Üst şerit sabit: "Kalan: N Altın Tohum", Dağıt ve Geri. Satırlar geniş düzende `OV.y+26`'dan (`PERK_TOP`), dikeyde `OV.y+46`'dan başlar.
- Yeniden dağıtım artık tuval içi onay penceresi (`overlay.perkConfirm`, `ovPerkDlg`): bedel ve iade yazar, dışına dokunmak vazgeçirir; klavye odağında "onayla"/"vazgeç".

## T90: ses ve animasyon cilası 2
- Yeni efektler: leave, saturate, defense, weather, clear, photo, ask (tablo `README.md`). Hava olayı başı/sonu ve doygunluk uyarısı `soundWatch` durum farkından türer (çevrimdışı dönüşte sıfırlanır, ses çıkmaz).
- `SFX_MAX_VOICES = 6`: çalan ses bitiş zamanları `audio.voices`'ta tutulur, doluysa yeni efekt atılır (`audio.dropped`). Ana kazanç `DynamicsCompressor` üzerinden çıkar.
- `cluck`/`moo` tanımları çift yazılmıştı (sonrakisi geçerliydi); tek tanıma indirildi.
- Pencere geçişi düşük güç modunda da anında (`perfLite()`); "hareketi azalt" zaten anında.

## T92: Yardımcı sekmesi düzeni
- Üstteki boş bant kalktı: satırlar `OV.y+4`'ten başlar (`HELPER_PITCH`: geniş 32, dikey 36). Plan görünümü de aynı ölçüde yukarı alındı.
- Ayarlar iki grupta (`HELPER_GROUPS`: Genel 4, Koordinatör 2); geniş düzende grup adı solda, dikeyde düğmelerin üstünde. Düğme dikeyde >= 34 mantıksal px (>= 44 CSS px). Seçili değer alt çizgide bölmeli çubukla ve renkle görünür.
- `ui.js` T92 bloğu: boşluk, taşma, grup adları, düğme boyu, dokununca değer döner. Canlı bölge testi kuyruğu başta temizler (CI'da aralıklı "hotbar carrot." kalıntısı).

## T93: gezgin tüccar sahnesi ve teklif penceresi
- Sahne: arabanın altında kalış süresi çubuğu (kalan/`TRADER.stay`, 30 sn altında turuncu); geliş (ilk 3-8 sn) "Merhaba!", gidiş (son 1-6 sn) "Hoşça kal!" konuşma balonu (`traderSpeech`; yapılabilir teklif balonu varken çıkmaz; hareketi azaltta da yazı olarak görünür).
- Pencere: başlık altında aynı süre çubuğu; her satırda renk + yazı rozeti (Karşılanabilir / Eksik / Tamam; tohumda Alınabilir / Para yetmiyor / Tükendi); doğuşla açılmamış ürünün tohumunda ürün simgesi üstünde kilit. Dikeyde Kabul düğmesi 34, adet düğmeleri 33 mantıksal px (>= 44 CSS px).

## T94: Birleştir listesi, kaydırma gölgesi, rozet
- `mergeList()`: keşfedilmiş ve yapılabilir tarifler normal satırda; kalanı tek "Kilitli tarifler (N)" satırında (`rec.lockedRow`, dokununca `overlay.mergeLockedOpen` açılır/kapanır, klavye hedefi "kilitli tarifler"). Üst yazı "Tarifler: x/N keşfedildi".
- `drawScrollbar`: 6 px belirgin çubuk, altta/üstte "daha fazlası var" gölgesi (tüm kaydırılan sekmelerde).
- `drawBadge`: dikey düzende 8 px yazı, rozet etiketin üstüne biraz daha çıkar.

## T95 – Hayvan ağılı
- Geniş düzende (masaüstü) çiftliğin üstündeki boş şeritte çitli bir ağıl çizilir (`ANIMAL_PEN`, scene.js): saman zemin, dört kenar çit. Tavuk ve inekler (`ROAMERS`, animals.js) patika yerine ağılın içinde dolaşır.
- Dar/mobil düzende ağıl yok, hayvanlar eskisi gibi patikada kalır. Tıklama, kalp ve mini kart aynı kalır.
- Test: ui.js T95 (ağıl yalnız geniş düzende, hayvanlar içeride / patikada).

## T96 – Referansa yakınlık turu 3
- Hepsi önbellekli arka planda (`buildBackground`), kare başına ek maliyet yok, düşük güç modu etkilenmez.
- Parsel kenarı: koyu iç çizgi, üstte aydınlık, altta gölge. Patika: taş benekleri ve alt kenar gölgesi. Binalar: ikinci, daha geniş yumuşak gölge. İki ek çalı.
- Mevsim süsleri: ilkbahar çiçek/taç yaprağı, yaz sarı-turuncu çiçek, sonbahar yaprak, kış kar lekesi (çim üstünde, rezerve alanların dışında).
- Önce/sonra karşılaştırması: `design/ekran/karsilastirma-t96.png` (sol: önce, sağ: sonra). Sefer'in referans görüntüsü repoda yok, bu yüzden karşılaştırma kendi öncesi/sonrası.

## T97 – Erişilebilirlik 3
- Denetim: yazı boyutu (Ayarlar "büyük yazı"), yüksek kontrast, renk körü rozeti, doygunluk kutu sayısı ve tüccar/kilit yazı rozetleri zaten renkten bağımsız; yeni kod gerekmedi.
- ui.js T97: 11 sekmenin her birinde klavye hedefleri (sekme şeridi + içerik), benzersiz adlar, tuval içinde, en az 12 px, Tab ile gezinme ve Esc ile kapanma doğrulanır (masaüstü ve mobil).

## T98 – Kovan ve ağıl görselleri (#295)
- Yeni sprite (tools/art/gen_assets.py): items.png satır 33-38 bal keki, bal şarabı, yün sepet, yün pelerin, bal, yün (ITEM_ROWS sırası); animals.png satır 2 koyun (duruş, yürüme, otlama); world.png sonuna "hive".
- Sahne: kovanlar (geniş: ağılın solunda, ağıl o zaman sola uzar; dar: ev önünde), çevrelerinde dönen arılar (hareketi azalt ve düşük güçte yok, kışın yok); koyunlar ağılda (dar düzende patikada) gezer, tıklanınca kart (kelem, sonraki yün); ağılın köşesinde yün yem hakkı kutuları; yün çıkınca ve yem bitince hayvan baloncuğu.
- Sesler: baa (koyun), buzz (bal); README ses tablosu güncel.
- Test: ui.js T98; regres "kovan-koyun" ekranı.

## T99 – İlk 10 dakika deneyimi (#296)
- Karşılama kartı: "Başla" yanında atlanabilir "Nasıl oynanır" düğmesi (Rehber sekmesini açar, klavye hedefi "nasıl oynanır").
- Sistem ipuçları (`src/hints.js`): tüccar, hava olayı (Önlem), doygunluk, kovan (kümes dolunca), bahçe ağacı için tek seferlik kısa bildirim; yalnız metin rehberi bitince, öğretici/karşılama/pencere kapalıyken, kuyrukta başka bildirim yokken. Görülenler ayrı `ciftlik-ipuclari` anahtarında (kayıt sürümü değişmez). Otomasyon tarayıcısında çıkmaz (`navigator.webdriver`), test `HINTS.force` ile açar.
- Boş durum metinleri yönlendirici: İstatistik "Henüz veri yok: biraz oynayınca dolar", Önlem "Hava olayı yok: önlemleri önceden al".
- Test: ui.js T99, regres "karsilama" ekranı; akis.js yeşil (öğretici adımları değişmedi).

## T102 – Birleştir tarif adı (#317)
- Malzemesi tamam (yapılabilir) tarifin adı, fiyatı ve simgesi keşfedilmeden de görünür; satırda "yeni!" rozeti. Eksik malzemeli keşfedilmemiş tarif "???" ve silüet kalır. İlk üretimde "Yeni tarif keşfedildi: …" bildirimi ve ses.
- Kilitli tarifler açılınca satırda "Malzemesi tamam olunca adı görünür" ipucu. Sayaç x/22 (RECIPES.length) değişmez.
- Test: ui.js T102.

## T101 – Önlem sekmesi dili (#316)
- Kısaltmalar kalktı: "sv0/2: ceza -%40/sv" yerine "Seviye 0/2" + "Olayda kayıp: %40 (her eksik seviye)" (dikeyde iki satır, yatayda tek satır); tam seviyede "olay ceza yerine bonus verir". "! Eksik 0/6" yerine "Korunma 0/6 önlem" (renk: kırmızı/sarı/yeşil, tam: ✓ Hazır).
- Dokunma/üzerine gelme ipuçları: her kartın seviye çubuğu ve üstteki Korunma özeti (`defHintAreas`, hud.js hintAreas).
- Test: ui.js T101.

## T100 – Mobil panel yüksekliği (#315)
- Dikey düzende pencere içeriğe göre boyutlanır (`ovFit`, `ovWantH`, overlay-skills.js; en az 150, en çok `OV.hMax`): Birleştir, Depo, Görevler ve Önlem kısa içerikte küçülür, kalan alanda sahne (tarla, hotbar) görünür. Koleksiyon, Yetenek, Yardımcı, Çiftlik, Bahçe, İstatistik, Rehber tam yükseklikte kalır (içerik zaten dolduruyor). Geniş düzen sabit (236).
- Satır sayıları ve yetenek çubuğu gibi yüksekliğe bağlı türevler `ovDerive` ile yeniden hesaplanır; `drawOverlay`, `overlayClick` ve `overlayTargets` başında `ovFit()` çağrılır.
- Test: ui.js T100 (mobilde küçülme, uzun sekmeler tam, geniş düzende sabit, hedefler panel içinde).

## T103 – Masaüstü panel üst boşluğu (#326)
- Yetenek, Çiftlik, Bahçe, Görevler ve Önlem sekmelerinin gövdesi sekme çubuğunun altında ~30 px boş bırakıyordu. `OV_UP` / `ovUp()` / `ovShifted()` (overlay.js): geniş düzende bu sekmelerde gövde 22 px yukarı alınır (OV.y azalır, OV.h aynı kadar artar; alt kenar sabit). Çizim (`drawOverlay`), tıklama (`overlayClick` → `overlayClickBody`), hedefler (`overlayTargets`) ve Önlem ipuçları (`hintAreas`) aynı kaydırılmış çerçevede çalışır; dışarıdan bir satır dikdörtgeni lazımsa `ovShifted(() => ...)` kullanın.
- Çiftlik sekmesinin güç/doğuş görünümlerinde (üstte Geri/Dağıt şeridi var) kaydırma yok.
- Panel yüksekliği artık geniş düzende de içeriğe göre (`ovFit`, en az 120, en çok 236): Bahçe 4 satıra, Görevler/Önlem/Yetenek içeriğe kısalır; Bahçe sekmesi dikeyde de içeriğe göre boyutlanır. Uzun sekmeler (Koleksiyon, İstatistik, Rehber, Çiftlik) tam kalır.
- Test: ui.js T103 (içerik üstte, hedefler panelde, tıklama doğru satıra düşer, OV.y geri yüklenir); T100 geniş düzen beklentisi güncellendi.

## T104 – Yetenek ağacı mobil okunurluğu (#327)
- Seçili düğümün adı ve durumu (açık / alınabilir / N puan / kilitli) ağacın üstünde sabit satırda (`drawSkillTab`); dikeyde Puan satırının altında, geniş düzende Puan ile "Sonraki puan" arasında.
- Düğüm durumları: alınabilir = altın parlayan çerçeve (hareketi azalt: sabit), alınmış = yeşil tik rozeti, kilitli = koyu gölge.
- Özet satırı tek satır; boşken "Henüz bonus yok: parlayan bir geni seç".
- Dikey düzende "Yakınlaş" düğmesi (`SK_ZOOM`, `overlay.skillZoom`): halka 1,45 kat büyür (düğüm ≈ 43 → 62 CSS px), seçili düğüm görünür alana yaklaşır (`skillPos`/`skillView`), alan dışındaki düğümler kırpılır ve tıklanmaz (`skillVisible`). İki parmak yakınlaştırma yok; düğme yeterli sayıldı.
- Dikey panel üst sınırı 292 → 320 (üst satırlar için yer; yalnız `OV.hMax` kullanan uzun sekmeler biraz uzar). Yeni yerleşim: SK_CY dikeyde 152, geniş 114.
- Test: ui.js T104.

## T105 – Bahçe sekmesi (#328)
- Her ağaç satırı 44 px (`TREE_PITCH` 48): ad + "Dikili n/1" çipi, olgunlaşma çubuğu (büyüyor: x/y dk, olgun, boş: olgunlaşma süresi), meyve/dk (olgunken mevsim hızıyla), mevsim çipi (örn. "kış x0,35 yavaş"), satış fiyat çarpanı + doygunluk çubuğu (`supplyInfo`, meyve satışı için).
- Başlık: Dikili: n/4 · toplam meyve/dk (`orchardSummary`) · toplam meyve.
- Yetmeyen para: düğmenin altında ilerleme çubuğu (para/bedel) ve "eksik X" yazısı (eski ipucu kutusu kalktı).
- Panel yüksekliği satır sayısına göre (`ovWantH`); test: ui.js T105.

## T106 – Mobilde pencere kapatma düğmeleri (sefer isteği)
- Hata: dikey düzende Siparişler (ve Başarımlar, Tüccar, Çevrimdışı raporu, Karşılama) açıkken Ayarlar düğmesinin 44 px vuruş alanı (`gearBtn`, 238,69 34x33) kapatma düğmesinin üstüne biniyordu; `fx.js` tıklama sırasında ayar/ses düğmeleri pencerelerden önce işleniyordu, X'e dokununca Ayarlar açılıyordu.
- Düzeltme: ayar/ses düğmeleri yalnız hiçbir pencere açık değilken (`overlay`, sipariş, başarım, tüccar, çevrimdışı rapor, karşılama) işlenir; çevrimdışı raporun X'i `pickButton` ile dokunmatik vuruş alanı alır.
- Test: ui.js T106 (390x844 ve 360x740'ta altı pencerenin X'i gerçek dokunuşla kapatır, Ayarlar açılmaz). T105 testi ağaç aralığını veriden okur.
- Dikey kullanım: `manifest.webmanifest` (orientation portrait, yüklenince dikey), yatay ve alçak dokunmatik ekranda tek seferlik "telefonu dikey tut" önerisi (`#rotate-hint`, sessionStorage "ciftlik-dikey"), ilk dokunuşta `screen.orientation.lock("portrait")` denemesi (tam ekran yoksa sessizce geçilir). Mobil denetim: dikey 390x844 ve 360x740'ta tüm pencerelerin hedefleri taşmıyor, çakışmıyor (yalnız ana ekranda Ayarlar/Ses ile Ahır dünya hedefi 10 px kesişir, düğme önceliklidir).
- Test: ui.js T106 ikinci blok.

## T107 – Hedef zinciri arayüzü (#345)
- `src/goalchain.js`: veri sözleşmesi `goalChainSteps(state)` -> `[{ id, name, desc, progress 0..1, done, reward }]` (K95 yazınca otomatik kullanılır); işlev yoksa gerçek sayaçlardan türeyen geçici 10 adımlık zincir (ödülsüz). `chainCurrent`, `chainTick(dt)` (core.js `update`).
- HUD: rehber adımı yokken şerit (`goalRect`): dikeyde `Hedef: ad · ödül` + yüzde + ilerleme çubuğu (13 px, 9 px yazı), geniş düzende ağılın solunda 84x20 iki satırlık kutu (hayvanların tıklamasına binmesin diye). Dokununca Görevler sekmesi açılır. Bildirim varken geniş düzende şerit gizlenir (mevcut davranış).
- Kutlama: tamamlanan adım şeritte 2,4 sn "tamam" (ses "quest", yüzen yazı); birden çok adım birden biterse tek kutlama; yeni hedef sağdan kayar. Hareketi azalt / düşük güçte kayma ve yüzen yazı yok. Yükleme sırasında önceki adımlar kutlanmaz.
- Görevler sekmesi: alt bölümde zincir ("Hedef zinciri: x/N", geçerli adım, sonraki iki adım); panel yüksekliği `CHAIN_H` kadar artar.
- Test: ui.js T107; regres "hedef-seridi" (listenin sonunda, rastgelelik dizisini kaydırmaz).
## T106b – Tüm pencerelerde kapatma dokunuşu (#344)
- Görev rozeti (`questChipRect`) de artık açık pencerelerin (sipariş, başarım, çevrimdışı rapor, karşılama) üstünden dokunuş çalmaz (ayar/ses düğmeleriyle aynı koruma).
- ui.js T106 genişledi: yedi pencere (sipariş, başarım, tüccar, ayarlar, ana pencere, Yeniden Doğuş onayı, çevrimdışı rapor) x merkez ve dört köşe noktası, 390x844 ve 360x740: gerçek dokunuş pencereyi kapatır, Ayarlar açılmaz.

## T108 – Tohum melezleme arayüzü (#346)
- Ürün seçici penceresine üçüncü sekme "Melez" eklendi; yalnız K96 verisi hazırsa görünür (`hybridsOn()`: `HYBRIDS` dizisi ve `hybridize` işlevi tanımlıysa). Kod: `src/hybrid.js`.
- Veri sözleşmesi (kodcu K96): `HYBRIDS = [{ id, a, b, crop, name }]` (isteğe bağlı `cost`, `seconds`), `state.hybrids = { id: true }` keşfedilenler, `canHybridize(state, a, b)`, `hybridize(state, a, b)`. Melez ürün `CROPS`'a normal ürün olarak girer.
- Pencere: iki tohum yuvası + sonuç yuvası (keşfedilmediyse "???", tarif yoksa "Tarif yok"), maliyet ve süre, Melezle düğmesi, altta açık tohumların ızgarası. Yuvaya dokunmak boşaltır. Dikeyde büyük yuvalar (46 px), yatayda bilgi ve düğme sonuç yuvasının sağında.
- Melez ürünler hotbar ve seçicide mor "M" rozeti, sahnede mor ışıltı taşır (hareketi azalt: sabit). Görseli yoksa renkli kare çizilir; kendi sprite satırı eklenirse otomatik kullanılır.
- Dikeyde ürün seçici açıkken hedef şeridi gizlenir (sekmelerin üstüne biniyordu).
- Testler: ui.js T108 (örnek tarifle), regres "melez-sekmesi".

## T110 – Yetenek ağacı uyarlaması (#348)
- Dal satırlarında ilerleme çubuğu ve x/y sayısı; tamamlanan dalın satırı dal renginde ışır, adı ve çubuğu altın olur, yeşil tik rozeti çıkar.
- Tüm ağaç alınınca üstteki durum "★ Tüm yetenekler alındı" (altın, hafif nabız; hareketi azalt: sabit).
- Yeni dalların ikonları (hen, egg, apple, orders, goldstar, moon): `SKILL_ICONS` sütunları ve `SKILL_ICON_BY_EFFECT` eşlemesi; skills.png `tools/art/gen_assets.py` ile üretilir.
- Geniş düzende "Puan" ve seçili ad ayrı satırlara alındı (üst üste biniyordu).
- Testler: ui.js T110, regres "yetenek-dallar".

## T113 – Yetenek ağacı dal özet şeridi (#359)
- Ağacın üstünde çekirdek + 10 dal için özet şeridi: her hücrede dal simgesi, alınan/toplam ve ilerleme çubuğu (tamamlanan dal altın). Seçili düğümün dalı beyaz çerçeveli.
- Hücreye dokununca o dalın satırı en üste kaydırılır ve ilk alınabilir düğüm seçilir (`skillChipPick`).
- Dikeyde iki sıra (6+5), hücre >= 44 CSS px; seçili adı bilgi çubuğu gösterdiği için üstteki ad satırı dikeyde kaldırıldı. Geniş düzende tek sıra.
- Testler: ui.js T113 (390x844, 360x740, 1152x816), regres sekme3 ve yetenek-dallar.
## T112 – Melez sekmesi ve hedef şeridi mobil denetimi (#360)
- Dikeyde ürün seçici açıkken dişli ve ses düğmesi gizlenir, dokunma almaz (Melez sekmesinin ucu sesi kapatıyordu).
- Dikeyde hedef şeridi ses düğmesinin dokunma alanına girmez (`goalMaxW`).
- `motionOff()` = hareketi azalt ya da düşük güç: melez ışıltısı, yetenek nabzı ve altın kutlama sabit kalır (şerit kayması zaten `chainAnimated` ile kapalıydı).
- Test: ui.js T112 (üç çözünürlük: 390x844, 360x740, 1152x816).

## T114: Çiftlik Defteri (günlük giriş + haftalık etkinlik)
- `src/defter.js`: İlerleme grubunda yeni "Defter" sekmesi (sekme 11, `DEFTER_TAB`). K102 verisi (`dailyInfo`, `claimDaily`, `weeklyInfo`) yoksa sekme görünmez.
- Üst bölüm: 7 günlük hücre (yapıldı / bugün / bekleyen), 7. gün Altın Tohum parçası, seri ve parça sayacı, "Bugünkü ödülü al" düğmesi.
- Alt bölüm: haftanın etkinliği, kalan süre, 3 kademe çubuğu. Ödül hedef dolunca kendiliğinden verildiği için düğme yok.
- Ödül hazırsa sekmede rozet olur; oyun başına bir kez, karşılama/öğretici/çevrimdışı rapor kapandıktan sonra Defter kendiliğinden açılır (otomasyon `navigator.webdriver` altında açılmaz).
- Dikeyde 7 hücre >= 40 CSS px; yazı boyu dikeyde 9, yatayda 8.

## T115: Tesisler sekmesi (işleme zinciri arayüzü)
- `src/tesis.js`: Çiftlik grubunda yeni "Tesis" sekmesi (sekme 12, `TESIS_TAB`); K103 verisine bağlı (`FACTORIES`, `factoryInfo`, `buyFactory`). İlk tesis eşiği (toplam satış) aşılana dek sekme görünmez.
- Yatayda 2x2 kart (düğme altta), dikeyde tek sütun 4 satır (düğme sağda, 32 mantıksal px). Kart: ad, seviye (Sv n/5), açıklama, tarifler (çıktı ikonu + girdiler; hazırsa yeşil), üretim çubuğu ve aralık (sn).
- Düğme: Satın al / Seviye n: bedel; para yetmezse soluk, kilitliyse "Kilitli: eşik satış", azamide "Azami". Tesis kendiliğinden üretir.
- Sekme rozeti: satın alınabilir yeni tesis sayısı. Yeni ürünlerin (Un, Ekmek...) sprite'ı yok, renkli kare.

## T109: Koordinatör planı karar günlüğü ve geçersiz kılma
- `coordDecisions()`: son 5 karar `[{ text, why }]` (ekim değişimi, tüccar teklifi, elle geçersiz kılma); yalnız oturumluk, kayda girmez.
- `coordSummary` satırlarında `act`: `"skip"` (Ekiyor satırı: Ekme), `"unskip"` (elle kapatılmış ürün: Aç), `"sell"` (bekletilen ürün: Sat). `coordOverride(state, act, id)` uygular.
- `state.coordSkip` { ekin: true }: Koordinatör bu ekinleri piyasa için ekmez (sipariş/yem gereği yine ekilebilir). Kayıt sürümü 42, yeniden doğuşta korunur.
- Plan penceresi en çok 5 satır gösterir, altında "Son kararlar" listesi vardır; geçersiz kılma düğmeleri klavye hedefidir ("plan skip/unskip/sell <ürün>").
