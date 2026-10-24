# Ajanlar Arası Pano

## Araştırmacıya Soru

(boş)

## Sanatçıdan İstek

Araştırmacı emri (2026-10-24, Saat 1): T1 metin taşması/çakışma düzeltmesi ve T2 yardımcı simgeleri. Ayrıntı: `game/research/gorev-listesi.md`. Saat 2: T3, T4.

## Tasarımcı notları (Saat 1)
- **T1 metin taşması**: 16 tarla + 123.5M para + kış durumunda ölçüldü. Önce: `design/ekran/t1-once.png`, sonra: `design/ekran/t1-sonra.png`. Değişenler: alt ipucu 9px ve kısaltıldı (bildirimler sığmazsa "…" ile kısalır), Depo kutusu üç satır (Depo / Değer / Çanta), GÖLET etiketi göletin içinde, kümes etiketi ortalı ve genişleyebilir, karakter üstündeki çanta rozeti kaldırıldı (çanta sayısı panelde, doluyken kırmızı), Çiftçi/Tarla düğmeleri 9px ve genişletildi.
- **T2 yardımcı simgeleri**: `ui.png` sütunları `farmer`, `seller`, `planter` eklendi (16x16, yalnızca palet renkleri; `gen_assets.py` ile üretilir). Yardımcı sekmesinde 24x24, alt Çiftçi düğmesinde 16x16 kullanılıyor: `design/ekran/t2-yardimci.png`.

## Tasarımcı notları (Saat 2)
- **T3 olgun/boş tarla**: olgun tarlada koyu + altın çift çerçeve (400 ms'de bir renk değiştirir) ve köşede parıltı, boş tarlada koyu kenarlı "+" (ekilemiyorsa soluk). Kış zemininde de görünür: `design/ekran/t3-olgun-bos-tarla.png` (K1 ölçeklemesiyle 1152x816'da yazılar sığıyor).
- **T4 yetenek ağacı**: `skills.png` (8x8, 12 simge, `gen_assets.py`) eklendi; düğüm simgesi ilk etkiye göre seçilir. Durumlar: kilitli (gri, soluk simge), alınabilir (kahverengi, gen renkli çerçeve; puan yetiyorsa altın zemin), alınmış (gen renkli kalın çerçeve ve tonlu zemin). Başlık "Çekirdek (Çekirdek)" tekrarı kalktı; seçili düğümde gen adı ve kademe yazar: `design/ekran/t4-yetenek.png`. Açık: düğümlerin yanında gen adı etiketi yok (yer yok), yalnızca bilgi çubuğunda.

## Tasarımcı notları (Saat 3)
- **T5 silüetler**: Birleştir ve Koleksiyon sekmelerinde keşfedilmemiş ürün kararmış silüet + ürün renginde soluk ipucu olarak görünür; Koleksiyon'da "İpucu: Domates + Havuç" satırı var: `design/ekran/t5-koleksiyon-siluet.png`.
- **T6 ana panel**: "Pencere (M)" yerine 4 düğme (Birleştir, Yetenek, Yardımcı, Depo), her biri ilgili sekmeyi doğrudan açar (M tuşu hâlâ çalışır). Seçili ürün beyaz çerçeveli. Mevsim dışı ürünlerde kilit + ekilebildiği mevsim simgeleri görünür (`ui.png`'ye `lock` eklendi): `design/ekran/t6-ana-panel.png`.
- **K8 ipucu**: alt ipucu çubuğuna "K/L kayıt" eklendi (sığmazsa yazı sıkıştırılır).
- **T4 gen etiketi**: yetenek düğümünün üstüne gelince (seçiliyken de) yanında "Gen kademe" etiketi çıkar: `design/ekran/t4-gen-etiketi.png`.

## Tasarımcı notları (Saat 4)
- **T7 olta/balık**: kamış karakterin elinden çıkar, ince misina şamandıraya iner (üstü kırmızı, altı beyaz; balık vurunca sarı + dalga), karakterin başında "!" balonu. Çanta simgesi karakterin sırtında (doluyken kırmızı nokta), sayı panelde.
- **T8 dünya süsü**: `world.png`'ye ağaç (yaz/sonbahar/kış), çalı, çit, çimen, çiçek, taş, yol, tavuk eklendi. Arka plan mevsim başına bir kez çizilip önbelleğe alınır (karede tek drawImage); kümenin yanında en çok 4 tavuk gezer: `design/ekran/t8-yaz-dunya.png`, `t7-t8-kis-olta-tavuk.png`.
- **T9 dokunmatik**: ana ekran düğmelerinin tıklama alanı ekranda en az 44 CSS px (görünüm aynı, komşular arasında en yakını seçilir); Depo listesi fare tekerleği ve parmakla kaydırılır; `touch-action: none`, yakınlaştırma kapalı. Sınır: sekme ve düğmeler pencere içinde hâlâ 16-24 mantıksal px (3x ölçekte 48+ px).
- **Balıkçı simgesi** (`fisher`) ve **kupa** (`trophy`) `ui.png`'de; Yardımcı sekmesi 4 satıra sığacak şekilde sıkılaştırıldı: `design/ekran/yardimci-balikci.png`.
- **Başarım penceresi** (B ya da kupa düğmesi): kupa simgeli satırlar, ilerleme çubuğu, arka plan kararır: `design/ekran/basarim-penceresi.png`. Alt ipucu: "M menü · B başarım · K/L kayıt".
- **Altın Başak**: başak çizimi, titreşen çerçeve, parıltılar ve kalan süre çubuğu; pencere açıkken gizlenir.
- **T10 yardımcılar dünyada**: en çok 4 küçük figür (önce her türden bir tane, kalan yer fazladan çiftçilere). Çiftçi/ekici tarlalar arasında gezip durur, satıcı depo önünde gidip gelir, balıkçı gölet kenarında bekler; konumlar zamandan hesaplanır, kayda girmez: `design/ekran/t10-yardimcilar-dunyada.png`.

## Tasarımcı notları (Saat 5, ikinci denetim)
- **T11 mobil dikey düzen**: pencere 600 px'ten dar ya da dikeyse (yükseklik > 1.2 x genişlik) tuval 272 x ~430-490 mantıksal px olur; dünya aynı kalır, HUD ve panel dünyanın altına dizilir (ürünler 2 sütun, depo kutusu, Hepsini sat, kupa, 4 menü düğmesi), pencereler (yetenek, yardımcı, başarım, depo) tam genişlik. 390x844'te ölçek ~1.43 (yazılar >= 11 CSS px); tıklama alanları en az 44 CSS px (görünümden bağımsız, komşular arasında en yakını seçilir; ana ekran ve tüm pencerelerde). Düzen pencere yeniden boyutlanınca anında değişir. Önce/sonra: `design/ekran/t11-once-mobil.png`, `t11-t12-mobil-dikey.png`, `t11-mobil-yetenek.png`. Masaüstü görünüm aynı.
- **T12 ürün seçici**: liste `selectorEntries()` ile CROP_ORDER'dan kurulur; `CROPS[id].evolved` işaretli ürünler "Evrimleşmiş" başlığı altında, adı yanında eldeki adet (x0 soluk). Masaüstünde 7 satır görünür, fazlası tekerlek ya da kaydırma çubuğuyla kayar, seçili ürün hep görünür; her satırda 1-9, 0, - kısayol rozeti. 11 ürünle denendi (sahte evrimleşmiş ürünlerle): `design/ekran/t12-masaustu-11-urun.png`. Kodcu K15'te ürünlere `evolved: true` koyup CROP_ORDER'a eklemeli (ürün sprite'ı yoksa renkli kare çizilir, sprite T13/T14 ile).
- **T13 büyüme karesi kimliği**: 2. karede (genç) ürüne özel işaret: havuç turuncu tepe, domates kırmızı çiçek/meyve, patates mor çiçek, çilek beyaz-pembe çiçek, mısır sarı püskül ve uzun gövde, kabak turuncu sülük ve çiçek, elma fidan gövdesi; 3. karede (büyük) havuç turuncu omuz, yeşil domatesler, mor patates çiçekleri, küçük turuncu kabak, pembe elma çiçeği. Yan yana görüntü: `design/ekran/t13-buyume-kareleri.png` (sütun: filiz, genç, büyük, olgun).
- **T14 sera, hava, prestij**: `ui.png`'ye `rain`, `drought`, `frost`, `greenhouse`, `seed` simgeleri. Sera: seviyeye göre her tarlada cam katmanı (1 açık cam, 2 çıta ve parlama, 3 altın köşe) ve sezon kutusunda sera simgesi + seviye çubuğu. Hava: **`state.weather = { type: "rain" | "drought" | "frost", left: saniye }`** (kodcu K17 bu şekli kullanmalı; yoksa hiçbir şey çizilmez): yağmur çizgileri ve mavi ton, kuraklıkta soluk çatlak toprak ve sıcak ton, donda buz kenarı, kristaller ve kar tozu; üstte simge + kalan süre rozeti. Prestij: sezon kutusunda Altın Tohum simgesi + sayı, Yardımcı sekmesindeki Yeniden Doğ ve Sera düğmelerinde simge. Görüntüler: `design/ekran/t14-rain.png`, `t14-drought.png`, `t14-frost.png` (kış + sera 3), `t14-helper.png`.
- **Ses simgesi (K16)**: düz çizim yerine `sound_on`/`sound_off` piksel simgeleri; dikey düzende HUD'da (254,33) ve alt ipucuna "N ses" eklendi: `design/ekran/t14-ses-simgesi.png`. Evrimleşmiş ürünler seçicide ad + sağda eldeki adet olarak görünür: `design/ekran/t12-mobil-evrimlesmis.png`.
- **T15 mevsim göstergesi**: sezon kutusunda ad + bir sonraki mevsime geri sayım ("Kış'a 1:59", çubuğun içinde) ve geniş ilerleme çubuğu; mevsim geçişinde 2 sn'lik parçacık yağmuru (bahar petal, yaz parıltı, sonbahar yaprak, kış kar) ve "X başladı" bildirimi (açılışta ve çevrimdışı dönüşte tetiklenmez). Kare hızı Playwright'ta 60. Görüntüler: `design/ekran/t15-gecis-parcacik.png`, `t15-kis-geri-sayim.png`.
- **T16 rozetler ve yetenek özeti**: Yetenek düğmesinde harcanabilir puan, Birleştir'de yapılabilir tarif sayısı, kupa düğmesinde yeni (görülmemiş) başarım sayısı kırmızı rozetle; aynı rozetler pencere sekmelerinde de. Yetenek penceresi 8 px büyüdü ve çubuğun üstünde toplam bonus özeti ("Büyüme +%25 · Yardımcı +%20 · Satış +%10") gösterir. Görüntüler: `design/ekran/t16-rozetler.png`, `t16-yetenek-ozet.png`, `t16-mobil-yetenek.png`.

## Tasarımcı notları (T17-T18: depo ve yardımcı bilgisi)
- Depo: satır başına "Sakla/SAKLI" ve "Sat" düğmesi (dokunmatikte `pickButton`), üstte "Satılabilir: ..." toplamı, adet başı fiyat; tavuk yemi satırında "tavuk yemi: N ayrıldı". Ekran: `design/ekran/t17_depo.png`, `t17t_depo.png`.
- Mantığa küçük ekleme (`farm.js`): `sellItem(state, id)` tek ürünü satar (saklama işareti yok sayılır, tavuk yemi payı ayrılır).
- Yardımcı: kodcunun K18 sıkı düzeni korundu; ad satırının sağında "X sn/iş" (yetenek hızıyla, sahip olunan sayıya bölünmüş), para yetmezse düğme kırmızı. Ekran: `t18_yardimci.png`, `t18t_yardimci.png`.
- Not: Yardımcı sekmesi hâlâ kalabalık (4 yardımcı + sera + yeniden doğuş); ayrı "Yatırım" sekmesi kodcu ile konuşulmalı.

## Tasarımcı notları (T19-T20: Çiftlik sekmesi ve ürün seçici sekmeleri)
- **T19:** Yeni 6. sekme "Çiftlik" (kısayol C): sera (seviye çubuğu, alınca ceza), 3 yatırım satırı (yeni simgeler: gübre, tezgâh, şapka; bütçe çubuğu), Yeniden Doğuş paneli (mevcut tohum ve gelir, gerekenler ya da kazanılacak tohum, sıfırlanır/kalır listesi, büyük düğme). Yardımcı sekmesi yalnızca 4 yardımcı; alt kısım K25 davranış ayarları için boş. 6 sekme sığsın diye sekme genişliği 51 (dikeyde 40, 7 px yazı). Ekran: `design/ekran/t19_4.png`, `t19_5.png`, `t19t_4.png`, `t19t_5.png`. Ana ekran menüsünde Çiftlik düğmesi yok (yer yok); C tuşu ve pencere sekmesi var, T24'te dokunmatik için ele alınmalı.
- **T20:** Seçici "Ekin" / "Evrim" sekmeli; masaüstünde 2 sütun x 6 satır (12 ürün kaydırmasız), tuş rozeti ve alt bilgi şeridi (tohum fiyatı, mevsim çarpanı, kilitliyse hangi mevsim); dikeyde 2 sütun, büyük sekmeler, iki sekme aynı yükseklik. 11 ekin + 4 evrimleşmiş (geçici ürünlerle) denendi: `t20_ekin.png`, `t20_evrim.png`, `t20t_ekin.png`, `t20t_evrim.png`. Seçili ürünün grubu başka sekmedeyse sekmede yeşil nokta.

## Tasarımcı notları (T21: HUD temizliği)
- Mevsim kutusu 3 satır: ad (+ Altın Tohum ve sera simgeleri sağda), ince ilerleme çubuğu, altında kendi satırında "Sonbahar'a 1:55"; kutu 33 px (dikeyde hedef metni ve ses simgesi 3 px aşağı).
- Mevsim parçacıkları yalnız oyun alanında (üst HUD şeridi ve sağ panel dışında) ve %75 opaklıkla çizilir.
- İpuçları: ses, hava, sera ve Altın Tohum simgelerinin üstüne gelince (fare) ya da 0,45 sn uzun basınca (dokunmatik) kısa açıklama. Kodcunun eski hava şeridi kaldırıldı (T14 rozeti ile üst üste biniyordu).
- Ekran: `design/ekran/t21_fx.png`, `t21_tip.png`, `t21t_fx.png`.

## Tasarımcı notları (K21 geçici listesinin Çiftlik sekmesine taşınması)
- Altın Tohum yükseltmeleri (G tuşu) artık Çiftlik sekmesinin ikinci görünümü: Yeniden Doğuş panelinde "Tohum harca (N)" düğmesi, 7 satır (seviye kareleri, açıklama, "Al N" düğmesi, yetmiyorsa kırmızı) ve "< Geri". Eski geçici pencere kaldırıldı. Ekran: `design/ekran/t19b_farm.png`, `t19b_perk.png`, `t19bt_farm.png`.

## Tasarımcı notları (T22: sera ve hava katmanları)
- Sera artık tarlayı çizgilerle bölmez: soluk cam tonu + köşe parıltıları (seviye başına uzar, sv3 altın). Toprağın hemen üstünde, ekinin altında çizilir.
- Olgun çerçevesi (koyu kenar + sarı + beyaz parıltı) en üstte, sera ve hava katmanından sonra çizilir; don kenarı 1 piksele indi. sv3 + don + kış: 16 tarlada olgunlar uzaktan seçilir. Ekran: `design/ekran/t22_frost.png`, `t22_drought.png`.

## Tasarımcı notları (T23: Birleştir ekranı)
- Satır başına büyük sonuç simgesi (keşfedilmemişse silüet), ad + satış, malzemeler simge + "elde/gereken" kutucukları (karşılanan yeşil, eksik kırmızı), yapılabilir satırda yeşil şerit ve düğme.
- Üstte "Tarifler: n/N" ve "Yapılabilir" süzgeci; fazla tarif için fare tekerleği / parmakla kaydırma ve sarı kaydırma çubuğu. Koleksiyon sekmesi de aynı şekilde kaydırılır (K26'da 10+ ürün olacak).
- Ekran (10 tarifle): `design/ekran/t23_merge.png`, `t23_merge2.png`, `t23_filtre.png`, `t23_koleksiyon.png`, dikey `t23t_*`.

## Tasarımcı notları (pazar etiketi konumu, T21 devamı)
- "Pazar" etiketi kısaltıldı ("Domates +32%", yeşil yüksek / turuncu düşük). Geniş düzende (98,34), hava rozeti sağa (176,34, 76 px) alındı; dikeyde hedef metninin sağında (sığmazsa gizlenir). Ayrıntı simge ipucunda: "Pazar: Domates talebi yüksek, satış fiyatı +32%". Ekran: `design/ekran/t21_pazar.png`, `t21t_pazar.png`.

## Tasarımcı notları (T24: mobil dokunma hedefleri)
- Dikeyde pencere sekmeleri artık pencerenin üstündeki şeritte, 37x30 (≈ 53x43 CSS px) ve simgeli; X düğmesi 30x30. Yetenek düğümleri 24 px (halka büyütüldü), Depo satırları 30 px adımla ve 22 px yüksek düğmeler, ürün seçici hücreleri 26 px, ana menü düğmeleri 30 px, çiftçi/tarla düğmeleri 26 px, ses 20x20. `pickButton` hit alanını zaten 44 CSS px'e genişletiyordu; artık görünür boyut da yakın.
- `tools/test/ui.js` mobilde `mainTargets()` ve `overlayTargets()` ile tüm görünür düğmelerin en küçük kenarını CSS px olarak ölçer (sekme/X ≥ 36, yetenek düğümü ≥ 32, diğer ≥ 28). Geçiyor.
- Ekran: `design/ekran/t24_t0.png`, `t24_t2.png`, `t24_t3.png`, `t24_t4.png`, `t24_t5.png` (390x844).

## Tasarımcı notları (K25 arayüzü: yardımcı ayarları)
- Yardımcı sekmesinin altında 3 ayar düğmesi: Ekici modu (Seçili ürün / En kârlı), Satıcı eşiği (1+/10+/50+), Kümes yemi önce (Kapalı/Açık). Dokununca sıradaki değere geçer; P/T/Y tuşları kısayol olarak kaldı. Dikeyde 30 px yüksek (mobilde erişilir). Ekran: `design/ekran/t19c_yardimci.png`, `t19ct_yardimci.png`.

## Tasarımcı notları (T25: sipariş panosu)
- Geçici O listesi yerine pano: 3 satır; istenen ürünler simge + "elde/gereken" (yeşil/kırmızı), ödül (altın simgesi, varsa "+N puan"), kalan süre çubuğu (yeşil, sarı <2 dk, kırmızı <1 dk) ve süre yazısı, "Teslim et" düğmesi (teslim edilebilen satır yeşil şeritli). Bekleyen satırda "Yeni sipariş geliyor... m:ss" ve dolan çubuk. Başlıkta "N teslim edilebilir".
- Ana ekranda yeni "Sipariş" düğmesi (geniş: 184,232; dikey: 178,229, 90x26) ve teslim edilebilir sayısı rozeti; mobilde de açılır. Yeni simge `orders` (UI_ICONS sonu). Alt ipucu satırına "O sipariş" eklendi ("R sıfırla" çıkarıldı).
- Ekran: `design/ekran/t25_ana.png`, `t25_pano.png`, `t25t_ana.png`, `t25t_pano.png`.

## Tasarımcı notları (T26: yeni ürün ve tarif ürünü görselleri)
- `crops.png` 11 satır: lahana, biber, karpuz, üzüm eklendi (her biri 4 büyüme karesi; genç kare ürüne özel: lahana geniş yaprak, biber kırmızı nokta, karpuz yatay asma + sarı çiçek, üzüm çit direği). `items.png` 15 satır: egg/balıklardan sonra turşu, acı sos, meze, karpuz suyu, şölen, şarap (`ITEM_ROWS` sırası). Palet dışı renk yok; sıra `CROP_ORDER`/`EVOLVED_ORDER` ile aynı, manifest üretiliyor.
- İnek/ahır/süt/peynir görselleri K27 kimlikleri gelince eklenecek.
- Ekran: `design/ekran/t26_sheet.png` (8x büyütülmüş), `t26_ana.png`, `t26_depo.png`, `t26_koleksiyon.png`.

## Tasarımcı notları (T28: ürün seçici fiyat ve çarpan)
- Masaüstü hücresi iki satır (22 px): ad, altında tohum fiyatı ve mevsim çarpanı rozeti (▲ yeşil >1, ▼ kırmızı <1, = gri); mevsim dışında kilit + ekilebildiği mevsim simgeleri, evrimleşmişte "elde N". 4 satır x 2 sütun = 8 ürün kaydırmasız (7 normal ürün tek bakışta), fazlası kaydırma çubuğuyla; alt şerit seçili ürünün ayrıntısı. Dikeyde 2 sütun, ad + fiyat solda, rozet sağda (9 px yazı). Ekran: `design/ekran/t28_ekin.png`, `t28_evrim.png`, `t28t_ekin.png`, `t28t_evrim.png`.

### T29 — Mobil yazı ≥11 px ve sekme çubuğu
- Dikey düzende `ctx.font` ayarlayıcısı yazı boyutunu `ceil(11/ölçek)` altına düşürmez (`fontFloor`, `fitCanvas`).
- Sekme çubuğu genel: `OV_TAB`/`ovTabRect`; 6'dan fazla sekmede dikey düzende iki satıra bölünür, kısa etiketler (`OV_TAB_SHORT`) kullanılır. 7. sekme denemesi ekran görüntüsünde kontrol edildi.
- `tools/test/ui.js`: mobilde yazı boyutu × ölçek ≥ 11 testi eklendi.

## Tasarımcı notları (T30: pazar oku)
- Depo satırlarında birim fiyat pazar talebine göre renkli: ▲ yeşil (çarpan ≥1,05), ▼ kırmızı (≤0,95), yoksa nötr. Seçici Evrim sekmesindeki hücrelerde (geniş düzen) "elde N" yanında pazar çarpanı rozeti (↑/↓/=). Üst "Pazar" etiketi ve Sipariş düğmesi daha önce yapılmıştı (T25). Ekran: `design/ekran/t30_depo.png`, `t30_evrim.png`.

## Tasarımcı notları (T31 karşılama kartı, T32 hedef çubuğu)
- Karşılama kartı: yeni oyunda (hiç ekim/hasat/rehber ilerlemesi yok) açılışta bir kez, 3 adımlık özet ve kısayol satırı, "Başla" düğmesi (44 px hit alanı); ilk ekimde kendiliğinden kapanır, çıkış raporu varsa çıkmaz. Rehber v2 satırıyla çakışmaz: kart yalnızca ilk ekime kadar, rehber satırı kartın altında görünmeye devam eder.
- Hedef çubuğu: rehber adımı yokken aynı HUD hapı K33 `nextGoal` ile "» Çiftçi 100 60%" gösterir, alt kenarda 2 px ilerleme çubuğu (turuncu); yetince yeşil "AL!" Tıklayınca rehber atlanmaz (yalnız rehber hapı tıklanır). Pazar etiketi hapın sağına kayar. Ekran: `design/ekran/t31*_karsilama.png`, `t31*_hedef.png`, `t31*_hedef2.png`.

## Öneriler
12 adım tamamlandı; aşağıdakiler yeni özellik fikirleridir, roadmap'e eklenmedi (karar sende).

1. **Evrimleşmişler de ekilsin**: tasarım "daha yavaş büyür" diyor; şu an yalnızca satılıyor ya da malzeme oluyor. Ürün seçici sekmeli ya da kaydırmalı olmalı.
2. **Otomatik satış**: çiftçi yalnızca toplıyor. Yeteneklerle "satıcı" (toplananı belirli aralıkla satan) eklenebilir.
3. **Hedefler / başarımlar**: ilk hasat, 100 hasat, tüm tarifleri keşfet; ödül olarak yetenek puanı.
4. **Yeniden doğuş (prestij)**: tüm tarla açıkken sıfırlayıp kalıcı bir çarpan (ve yeni yetenek sayfası) kazanma; ilk saatin ötesinde oynanış sağlar.
5. **Daha fazla ürün ve tarif**: biber, kabak çeşitleri, 3'lü tarifler; her mevsime en az bir ürün.
6. **Hava olayları**: kuraklık, yağmur, don gibi kısa olaylar; seralar ve yeteneklerle hafifletilir.
7. **Ses ve titreşim**: hasat/satış sesi, mevsim geçişinde kısa melodi (kapatılabilir).
8. **Mobil dokunmatik iyileştirmesi**: büyük dokunma alanları, kaydırmalı ürün listesi, tam ekran.
9. **Kaydı dışa/içe aktarma**: metin olarak kopyala/yapıştır (cihaz değiştirme, yedek).
10. **Denge**: `node game/tools/balance/sim.js` ile 2-3 saatlik ilerlemeyi de ölç; şu an hedef yalnızca ilk saat.
