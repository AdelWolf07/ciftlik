# Denetim ve Görev Listesi (Araştırmacı)

Tarih: 2026-10-24. Kaynak: oyunu tarayıcıda (1152x816, farklı durumlarda: yeni oyun, 16 tarla, kış, açık pencereler) açıp inceleme; kod okuma; `smoke.js` ve `sim.js` çalıştırma (smoke geçti, konsolda hata yok).

## Araştırma notları
- Crops & Coops (Steam, çıkış 5 Kasım 2026, henüz yorum yok): tek ya da 4 kişiye kadar ortak çiftlik, ekim/satış, balık tutma, tavuk bakımı, yetenekler açıp yardımcı tutarak kademeli otomasyon. Sayfada prestij bilgisi yok. Bizde bu çizgide olanlar zaten var (yardımcı, tavuk, balık, yetenek). Ortak oynama bizim kapsamımız dışı.
- Genel artımlı oyun pratikleri (sayfadan değil, genel bilgiden): (1) ilk 2 dk içinde sürekli yeni bir şey açılmalı ve bir sonraki hedef ekranda görünmeli; (2) her satın alma/hasat görsel-işitsel geri bildirim vermeli; (3) otomasyon geldikten sonra oyuncuya hâlâ küçük bir aktif görev kalmalı (rastgele olay, bonus); (4) otomasyon asla "takılıp" beklememeli; (5) geç oyunda eski gelir kaynakları anlamsızlaşmamalı (ölçeklenmeli); (6) dönemsel sıfırlama (prestij) ve hedef/başarım listesi uzun vadeyi taşır; (7) kayıt yedeği/dışa aktarma olmalı; (8) çevrimdışı dönüşte ne kazanıldığı belirgin gösterilmeli.

## Bulunan sorunlar (kanıtlı)
1. Tuval 384x272 olarak sabit; 1152x816 pencerede ekranın ~1/3'ünü kaplıyor, yazılar çok küçük (`index.html` yalnızca küçültüyor, büyütmüyor).
2. Taşan/üst üste binen metin: alt ipucu çubuğu "R sıfı..." diye kesiliyor; "Depo: 55 ürün (154." kesiliyor; "GÖLET" etiketi kümesin altına biniyor; çanta sayacı tarlanın üstüne biniyor.
3. Otomasyon mevsim değişince takılıyor: çiftçi, mevsimlik ürünü (çilek/mısır/kabak) mevsim bitince yeniden ekemiyor (`HELPER_WORK.farmer` yalnızca `canPlant` ise eker), ekici de seçili ürün mevsim dışıysa hiçbir şey yapmıyor. Boş tarla kalır, para kazanılmaz.
4. Geç oyun dengesizliği: yumurta 8, balık 6-200, oysa elma 9.500, şeker elma 40.000. 10. dakikadan sonra tavuk ve balık anlamsız; balık yalnızca elle (otomasyon yok); `sim.js` tavuk/balık/yürümeyi hiç modellemiyor, yalnızca ilk saati ölçüyor.
5. Yetenek ağacı okunmuyor: düğümlerde yalnızca kademe rakamı var (simge/ad yok), tüm düğümler gri, başlık "Çekirdek (Çekirdek)" tekrarlı, gen rengi yok.
6. Yardımcı sekmesinde simgeler düz renkli kare (Çiftçi sarı, Satıcı turuncu, Ekici yeşil); ROADMAP 19 bunu zaten istiyor.
7. Birleştirme ve Koleksiyon: sonuç "???" ve boş gri kare; oyuncu ne elde edeceğini ve neden uğraşacağını bilmiyor. Koleksiyon 0/4 boş ekran gibi.
8. Geri bildirim yok: hasat/satışta yüzen sayı, ses, parıltı yok. Olgun ürün yalnızca son sprite karesiyle ayrışıyor, vurgu yok. Çiftçi ekranda görünmüyor, otomasyon "görünmez".
9. Hedef görünmüyor: yeni oyuncu 10 parayla ne yapacağını ve sıradaki hedefi bilmiyor (ipucu yok). Çevrimdışı özeti yalnızca 10 sn alt çubukta tek satır.
10. "Pencere (M)" düğmesi belirsiz; Birleştir/Yetenek/Yardımcı/Depo hepsi tek düğmenin arkasında. Ürün listesinde seçili ürün vurgusu zayıf, mevsim dışı ürün neden kilitli anlaşılmıyor.
11. Kayıt dışa/içe aktarma yok (v10 kayıt, tarayıcı verisi silinirse her şey gider).
12. Otomasyondan sonra aktif oyun anlamsız: tarlaya elle gitmenin getirisi çiftçiye göre ihmal edilebilir.

## Görev kuyruğu (öncelik sırasıyla; her biri ≤1 saat)
Etiket: KODCU = oyun mantığı/hata/denge/giriş-çıkış; TASARIMCI = piksel görsel, arayüz düzeni, okunabilirlik, renk. Aynı dosyada (`main.js` draw) çakışmayı önlemek için KODCU `draw()` düzenine dokunmaz, TASARIMCI oyun mantığına dokunmaz.

### SAAT 1 (şimdi verildi)
- **K1 [KODCU] Tuval tam sayı ölçekleme.** `index.html`/`main.js`: pencereye sığan en büyük tam sayı katında (1x,2x,3x…) büyüt, `image-rendering: pixelated`, ortala. Kabul: 1152x816 pencerede 3x görünür; pencere boyutu değişince güncellenir; tıklama koordinatları (hasat, düğmeler) hâlâ doğru; `smoke.js` geçer.
- **K2 [KODCU] Otomasyon mevsim takılmasını gider.** Çiftçi, ürün mevsim dışıysa tarlayı o an ekilebilen en pahalı (parası yeten) ürünle yeniden eksin; ekici de seçili ürün ekilemiyorsa aynısını yapsın. Kabul: `smoke.js`'e test: 3 çiftçi + 1 ekici, mevsim yaz→sonbahar→kış geçerken 480 sn boyunca boş tarla kalmıyor (parası yettikçe); kayıt sürümü değişmez.
- **T1 [TASARIMCI] Metin taşması ve çakışma düzeltmesi.** Alt ipucu çubuğu kesilmesin (kısalt ya da iki satır), "Depo/Çanta" kutusu sığsın, GÖLET etiketi kümese binmesin (gölet etiketi göletin içine ya da altına), çanta sayacı tarlayla örtüşmesin. Kabul: 16 tarla + 123.5M para + kış durumunda ekran görüntüsü alınır, hiçbir yazı kesilmiyor/örtüşmüyor; önce-sonra görüntü NOTES.md'ye yazılır.
- **T2 [TASARIMCI] Yardımcı simgeleri (ROADMAP 19).** Çiftçi, satıcı, ekici için 16x16 piksel simgeler, Yardımcı sekmesinde ve (varsa) alt düğmede kullanılır. Kabul: düz renkli kare kalmaz, palet.json dışında renk yok.

### SAAT 2
- **K3 [KODCU] Hasat/satış geri bildirimi.** Hasat ve satışta tarlanın/depo'nun üstünde yüzen "+12" yazısı (1 sn yukarı süzülüp söner), satışta para sayacı kısa süre parlar. Kabul: çiftçi hasadı da gösterir; 16 tarlada kare hızı düşmez; metinler en çok 20 eşzamanlı.
- **K4 [KODCU] Çevrimdışı dönüş özeti penceresi.** 10 sn'den uzun yokluktan dönünce ortada kapatılabilir kutu: süre, kazanılan para, toplanan ürünler. Kabul: 8 saat sınırı olduğunda "üst sınıra ulaştı" notu; kutu açıkken oyun girdisi engellenmez.
- **T3 [TASARIMCI] Olgun ürün vurgusu ve boş tarla ipucu.** Olgun tarlada hafif parıltı/çerçeve (2 kare animasyon ya da parlak kenar), boş tarlada küçük "+" ipucu. Kabul: 3 metre uzaktan bile hangi tarlaların hazır olduğu ayırt edilir; kış zemininde de görünür.
- **T4 [TASARIMCI] Yetenek ağacı okunabilirliği.** Düğümlere 8x8 simge (etkiye göre), gen başına renk, 3 durum (kilitli/alınabilir/alınmış) net, başlıkta tekrar yok. Kabul: oyuncu bir düğüme tıklamadan neyin neye bağlı olduğunu anlar; görüntü NOTES.md'de.

### SAAT 3
- **K5 [KODCU] Geç oyun ölçekleme: tavuk ve balık.** Yumurta ve balık fiyatı yaşa/ilerlemeye göre ölçeklensin (örn. en pahalı açılmış ürünün fiyatının bir oranı ya da kümes seviyesi), ya da kümes/gölet seviye satın alma (maliyet katlanır). Kabul: `sim.js` 3 saatlik ilerlemeyi ölçer, tavuk+balık toplam gelirin %5-15'i olur (ne yok ne baskın); sayılar `data/` altında.
- **K6 [KODCU] ROADMAP 20 ile birleştir: sim v2** (tavuk, balık, 3 saat). K5 ile aynı saatte yapılabilir.
- **K7 [KODCU] İlk dakika rehberi.** Ekranda tek satırlık sıradaki hedef ipucu ("Havuç ek", "Olgun tarlayı topla", "Depoya götür", "Çiftçi için 100 para"). Kabul: yeni oyunda 5 adım sırayla ilerler, kayıtlı oyunda ve 3. çiftçiden sonra görünmez; `smoke.js` geçer.
- **T5 [TASARIMCI] Birleştirme ve Koleksiyon silüetleri.** Sonuç ürünü "???" yerine kararmış silüet + ipucu rengi, keşfedilince renkli. Kabul: Birleştir ve Koleksiyon sekmelerinde 4 ürün de silüet olarak görünür.

### SAAT 4+
- **K8 [KODCU] Kaydı dışa/içe aktar (ROADMAP 23).** Kabul: dışa aktarılan metin başka tarayıcıda içe aktarılınca aynı durum; bozuk metin reddedilir, mevcut kayıt bozulmaz.
- **K9 [KODCU] Aktif oyun bonusu: "Altın Başak".** 60-120 sn'de bir rastgele tarlada parlayan başak; tıklanınca 30 sn tüm büyüme x2. Kabul: çevrimdışıyken çıkmaz; kayıtta saklanmaz; smoke testinde süre/etki kontrolü.
- **K10 [KODCU] Otomatik balıkçı + nadirlik yeteneği (ROADMAP 21).**
- **K11 [KODCU] Hedefler/başarımlar (ROADMAP 22).** Sonra: evrimleşmiş ekim (24), prestij (25).
- **T6 [TASARIMCI] Ana panel yeniden düzeni.** "Pencere (M)" yerine ayrı Birleştir/Yetenek/Yardımcı/Depo düğmeleri (sekmeye doğrudan gider), seçili ürün belirgin, mevsim dışı ürünlerde mevsim rozeti ve kilit simgesi.
- **T7 [TASARIMCI] Olta ve balık görseli.** Kırmızı kare yerine olta çizgisi, şamandıra, "!" balonu; çanta simgesi karakterin yanında.
- **T8 [TASARIMCI] Dünya süsü.** Çim çeşitleri, çit, ağaç, yol, gölge; kümes çevresinde gezen tavuk sprite'ı. Kabul: boş yeşil alan yok, çizim süresi artmaz.
- **T9 [TASARIMCI] Dokunmatik uyumu.** Ölçekleme sonrası düğmeler ≥ 44 CSS px, listeler kaydırmalı.
- **T10 [TASARIMCI] Çiftçi/yardımcıların dünyada görünmesi** (tarlada gezen küçük sprite; sayısı kadar, en çok 4).

## Sonraki kontrol
Her saat başı: yapılanları ekran görüntüsüyle doğrula, yeni sorunları bu dosyaya ekle, bir sonraki saatin görevlerini ver.


---

# İKİNCİ DENETİM (2026-10-24, K1-K11 ve T1-T10 birleştikten sonra, main d442270)

Yöntem: oyun yeni oyun, orta oyun, tüm sekmeler, başarım penceresi, 390x844 dokunmatik görünüm ve kare hızı açısından Playwright ile açıldı; `smoke.js` geçti, konsol hatası yok, 60 kare/sn; `sim.js` 1 ve 3 saat çalıştırıldı; kod okundu.

## Doğrulama: ilk görevlerin sonucu
Tümü görsel olarak doğrulandı ve çalışıyor: 3x ölçekleme (K1), metin taşması düzeldi (T1), yardımcı ve balıkçı simgeleri (T2, T10), olgun/boş tarla vurgusu (T3), yetenek ağacı simgeleri (T4), silüetler (T5), ana panel düğmeleri ve kilitli ürün rozetleri (T6), olta/dünya süsü/başarım penceresi (T7-T9), ilk dakika rehberi (K7), sim v2 (K5, K6). Çok iyi ilerleme; aşağıdakiler yeni bulgulardır.

## Yeni bulgular (kanıtlı)
1. **Satıcı tavukları aç bırakıyor (hata).** `sellAll` yalnızca oyuncunun elle "sakla" dediği ürünleri atlıyor (`farm.js` ~371-378). Satıcı yardımcısı depodaki yem havuçlarını da satar, yumurta durur. `sim.js` bunu `s.hold[COOP.feed]` hilesiyle gizliyor (oyuncu bunu Depo sekmesinde bulmak zorunda). Depo satırında sakla işareti de görünmüyor.
2. **Para harcayacak yer ~1,5 saatte bitiyor.** `sim.js 10800`: 5400 sn'de 170K, 7200'de 387K, 10800'de 715K para; 16 tarla ve 8 çiftçi (üstü işe yaramaz çünkü 16 tarlayı 8 çiftçi yetiyor) 3000. sn civarında doluyor, yetenek 19'da duruyor. Sonrası boş bekleme: prestij (ROADMAP 25), sera, daha fazla tarla yok.
3. **Orta oyunda durgunluk:** sim'de 1200 sn 5478 para, 1800 sn 5528 para (tavuk/çiftçi alımları + kış), yani 10 dakika net ilerleme yok; oyuncu "takıldım" hisseder.
4. **Mobil kullanılamaz:** 390x844 dikey ekranda oyun 384 px genişlikte yatay düzen olarak 1x çiziliyor, yazılar ~9 px, üst ve alt büyük boş alan. Dokunma alanı büyütüldü ama düzen masaüstüne göre.
5. **Ürünler büyürken birbirine benziyor:** 2. ve 3. karede havuç, domates, patates, çilek aynı yeşil çalı; hangi ürün olduğu yalnızca olgun karede (ya da liste ile) anlaşılıyor.
6. **Bildirim rozeti yok:** kullanılabilir yetenek puanı (ör. 11 puan), yapılabilir tarif, yeni başarım için üst düğmelerde işaret yok; oyuncu puanı harcamayı unutuyor.
7. **Depo sekmesi gizli özellik:** satıra tıklayınca "sakla" oluyor, ama satırda kilit/etiket yok, satır başı "sat" yok; ipucu yalnızca alt yazıda.
8. **Sera yok:** tasarım belgesi "kış yavaş mevsimdir, seralar hafifletir" diyor; kışta tüm ürünler x0.1-0.5, sera/yetenek dışında yol yok.
9. **Sesi yok ve ayarlar yok:** hasat/satış/başarım sesi, sessize alma, sayı biçimi gibi ayar yok (NOTES önerisi 7).
10. **Evrimleşmiş ürünler ekilemiyor, hava olayı yok, yeni ürün yok** (NOTES önerileri 1, 5, 6; ROADMAP 24 ve 25 açık).
11. **Otomatik UI testi yok:** `smoke.js` mantığı sınıyor ama tuvalde çizim, sekme açılması ve tıklama hiç sınanmıyor; bir görsel/UI gerilemesi fark edilmez.

## Karşılaştırma notu (genel artımlı çiftlik/boşta oyunlar)
Cookie Clicker, Egg Inc., Farm RPG, Idle Farming Empire gibi örneklerde (genel bilgiden): (a) prestij ilk 1-2 saatte açılır ve oyunu tekrar hızlı oynatır, (b) para harcama yeri hiç bitmez (yeni parsel/bina/yükseltme katmanları), (c) rastgele olay ve küçük aktif ödül otomasyondan sonra da oyuncuyu çeker (bizde Altın Başak var), (d) ses/parıltı geri bildirimi sıkıcılığı azaltır, (e) mobilde tek elle oynanır. Bizde (a), (b) ve (e) eksik.

## SAAT 2 PLANI (15:17): her role 7 görev, kabul ölçütlü
Sıra önemlidir; saat başı bir role en az 5 iş verilecek şekilde hepsi ≤1 saatlik. Çakışmayı önlemek için KODCU `draw()`/düzen kodlarına, TASARIMCI oyun mantığına dokunmaz; her iki taraf `smoke.js` geçirir.

### KODCU
- **K12 Tavuk yemini koru.** `sellAll` ve satıcı, tavukların yemi için gereken havucu (örn. `hens * 3` adet) satmasın; manuel "sakla" kalır. Kabul: `smoke.js`'e test: 3 tavuk, depoda 10 havuç, satıcı çalışınca ≥ 9 havuç kalır ve yumurta üretimi devam eder; `sim.js`'ten `s.hold[COOP.feed]` hilesi kalkar ve gelir payları ±%3 içinde aynı kalır.
- **K13 Sera yükseltmesi (3 seviye).** Seviye 1-3: ürünlerin mevsim çarpanı alt sınırını yükseltir (ör. sınır 0.4 / 0.6 / 0.8; 1'den büyük çarpanlar değişmez). Maliyet `data/` içinde (örn. 20K / 200K / 2M). Alt kısımdaki "Çiftçi/Tarla" satırına ya da Yardımcı sekmesine alım düğmesi (arayüzü TASARIMCI T14 yapar; K13 mantığı ve geçici düğmeyi ekler). Kabul: kış büyümesi seviye 3'te yaza göre ≥ %60; kayıt sürümü artar ve eski kayıt taşınır; sim 3 saatte sera alır.
- **K14 Yeniden doğuş / prestij (ROADMAP 25).** Tüm tarlalar açıkken ve ≥ 100K kazanılmışken "Yeniden Doğ" düğmesi: para, tarla, çiftçi, yardımcı, tavuk sıfırlanır; yetenek puanları, başarımlar, koleksiyon ve "Altın Tohum" kalıcı kalır; Altın Tohum = toplam satışın kareköküyle orantılı, her tohum kalıcı +%5 gelir çarpanı. Onay penceresi ve kazanılacak tohum önizlemesi. Kabul: sim ile ikinci turun ilk saati birincisinden ≥ %40 hızlı; kayıt dışa/içe aktarma bozulmaz; kayıt sürümü artar.
- **K15 Evrimleşmişler ekilsin (ROADMAP 24, mantık).** `CROPS`'a 4 evrimleşmiş ürün eklenir (ekim = 1 adet kendi ürünü, 2-3x yavaş büyür, satış fiyatı mevcut değerin üzerinde); ürün seçici mantığı `selectedCrop` listesini genişletir, tohum için depodan eksilir. Kabul: depoda yoksa ekilemez ve neden bildirilir; çiftçi/ekici de aynı kurala uyar; sim bozulmaz; arayüz seçicisi T12 yapar.
- **K16 Ses ve ayarlar.** WebAudio ile kısa sentezlenmiş sesler (hasat, satış, başarım, altın başak, mevsim değişimi); varsayılan açık ama ilk kullanıcı tıklamasından sonra çalar; `S` tuşu ve panelde küçük bir ses simgesi ile aç/kapa; ayar kayıtta tutulur. Kabul: sessize alınca hiç ses çıkmaz; çevrimdışı oynatma ses çıkarmaz; ses dosyası eklenmez; `smoke.js` geçer.
- **K17 Hava olayları (yağmur/kuraklık/don).** Çevrimiçiyken 3-5 dk arayla 45 sn'lik olay: yağmur (büyüme x1.5), kuraklık (x0.6), don (yalnızca kış, x0.5); sera seviyesi olumsuzları hafifletir (K13 sonrası); üstte rozet + kalan süre; çevrimdışı oynamaz; kayıtlanmaz. Kabul: `smoke.js`'te olayın büyümeyi doğru çarptığı testi; dengede ortalama etki ±0 civarı.
- **K18 Denge: durgunluğu ve 1,5 saat sonrasını düzelt.** `sim.js`'e 6 saat (21600 sn) seçeneği ve "para harcama oranı" çıktısı ekle; 1200-1800 sn arası net para artışını ≥ %50 yap (tavuk/çiftçi alım sırasını ya da maliyetleri `data/` içinde ayarla); K13-K14 sonrası 3. saatte harcanabilir hedef kalsın. Kabul: sim çıktısında 1200-1800 sn net artış ≥ %50, 3 saatte para/harcama oranı ≤ 6 (şimdi ~20).
- (yedek) **K19 Tarayıcı duman testi.** Playwright'lı betik (`tools/test/ui.js`): sayfayı aç, 5 sekmeyi gez, başarım penceresini aç, bir tarlaya tıkla, konsol hatası ve kare süresi kontrolü, ekran görüntüsü kaydı. Kabul: `node game/tools/test/ui.js` hatasız çıkar; CI'sız ama README'ye yazılır.

### TASARIMCI
- **T11 Mobil dikey düzen.** Genişlik < 600 CSS px ya da dikeyse mantıksal tuvali dikey düzene çevir (ör. 272 geniş x 480 yüksek): tarlalar üstte, dünya ortada, panel ve düğmeler altta; yetenek/başarım pencereleri tam genişlik. Kabul: 390x844'te en küçük yazı ≥ 10 CSS px, tüm düğmeler ≥ 44 px, tek elle oynanır; masaüstü düzeni değişmez; önce/sonra görüntüsü NOTES'ta.
- **T12 Ürün seçici (11 ürün).** Kaydırmalı ya da 2 sütunlu liste; her satırda tuş kısayol rozeti (1-9, 0), evrimleşmişler ayrı başlıkta (K15 ile); tohumu olmayan evrimleşmişler soluk ve "x0" rozetli. Kabul: 11 ürün panele sığar ve seçili ürün net; dokunmatikte kaydırılır.
- **T13 Büyüme karelerinde ürün kimliği.** 7 ürünün 2. ve 3. karesine ayırt edici işaret (havuç turuncu tepe, domates kırmızı çiçek/meyve, patates mor çiçek, çilek beyaz çiçek, mısır sarı püskül, kabak turuncu kıvrım, elma ağaç). Kabul: 7 ürünün 3 büyüme karesi yan yana görüntüsü NOTES'ta; 3 metreden hangi ürün olduğu anlaşılır; palet dışına çıkılmaz.
- **T14 Sera, hava ve prestij görselleri.** Sera simgesi/binası (world.png) ve tarla üstü cam efekti seviyeye göre; yağmur, kuraklık (soluk toprak), don (buz kenarı) parçacık/katman; prestij düğmesi ve "Altın Tohum" simgesi (ui.png). Kabul: üç hava olayı bir bakışta ayırt edilir; kış/yaz zeminlerinde okunur; çizim süresi artmaz.
- **T15 Mevsim ve zaman göstergesi.** Mevsim çubuğunu genişlet, "Yaz'a 0:42" geri sayımı, geçişte 2 sn'lik yaprak/kar/çiçek parçacıkları. Kabul: mevsim değişimi kaçırılmaz; kış zemininde okunur; kare hızı 55 altına düşmez.
- **T16 Bildirim rozetleri ve yetenek özeti.** Yetenek düğmesinde harcanabilir puan sayısı, Birleştir düğmesinde yapılabilir tarif sayısı, başarım düğmesinde yeni başarım rozeti (kırmızı nokta + sayı); Yetenek penceresinde toplam bonus özeti ("Büyüme +%25 · Satış +%10 · Yardımcı +%20..."). Kabul: puan varken düğmede rozet görünür, harcanınca kaybolur; özet satırı sığar.
- **T17 Depo sekmesi okunabilirliği.** Satırlarda kilit ("SAKLA") rozeti ve satır başı "Sat" düğmesi, üstte toplam satılabilir değer, alt yazıda açıklama. Kabul: yeni oyuncu bile sakla/sat seçeneğini bulur; K12'den sonra "yem" satırında "tavuk yemi" ipucu.
- (yedek) **T18 Yardımcı sekmesi bilgi artırma.** Satırda sahip olunan sayı, saniyede iş, toplam bonus, sonraki maliyet; yetmeyen para kırmızı. Kabul: 4 yardımcı aynı ölçülerle ve okunur.

## Bir sonraki kontrol
Saat başı 15:17 sonrası: K12-K18 ve T11-T17'yi aynı yöntemle (ekran görüntüsü, smoke, sim, 390x844, kare hızı) doğrula.


---

# ÜÇÜNCÜ DENETİM (2026-10-24, K12-K19 ve T11-T18 birleştikten sonra, main fa194f6)

Yöntem: Playwright ile 1152x816 ve 390x844 (dokunmatik) açıldı: yeni oyun, orta oyun, prestij sonrası, tüm 5 sekme; v10 kaydı yüklenip göç denendi (v10 → v16 temiz, tarla/para/çiftçi korundu); 9 saatlik çevrimdışı (43 ms, NaN yok); bozuk kayıt içe aktarma; sim 10800; `smoke.js` ve `ui.js` geçti, konsolda hata yok, 60 kare/sn.

## Doğrulanan (çalışıyor)
Tavuk yemi korunuyor ve Depo'da "tavuk yemi: 12 ayrıldı" yazıyor (K12/T17); sera, prestij (+9 tohum, sıfırlama doğru, yetenek/başarım korunuyor), hava rozeti, yatırımlar, ses ve ayar simgesi, mevsim geri sayımı, bildirim rozetleri, 11 ürünlü seçici ve mobil dikey düzen çalışıyor. Sim: para harcama oranı 0.7, tavuk+balık geliri %13.

## Yeni bulgular (kanıtlı)
1. **İçerik 1,5 saatte bitiyor (en büyük sorun):** yalnızca 7 ürün, 4 tarif (Koleksiyon 4/4), 14 başarım, 19 yetenek, 1 hayvan türü. Prestij tek tek %5 çarpan; tur başına yeni bir şey açılmıyor. Prestijin harcayacağı bir şey yok (Altın Tohum yalnızca pasif çarpan).
2. **Oyuncu kararı az:** otomasyon geldikten sonra seçim yok: ekici hep "seçili ürün", fiyat hiç değişmiyor, saklama kararının anlamı yok, hedef/sipariş yok.
3. **Kayıt içe aktarma sınırı eksik:** `importSave`, `prestige.seeds = 1e300` kabul ediyor (sonsuz çarpan); diğer alanlar (para, yatırım 200, sera 3, tavuk 6) sınırlanıyor. Kayıt bozma testi smoke'ta yok.
4. **Sim "para" ölçüsü yanıltıcı:** 1800-2400 sn arası para 9.5K→10.7K (harcamalar dahil) ilerleme yokmuş gibi görünüyor; sim toplam değer (para + harcanan) göstermiyor ve prestij turu simüle edilmiyor, tur hızları bilinmiyor.
5. **Ekici seçili ürüne bağlı:** oyuncu ürünü değiştirince ekici ürünü değişir; mevsim dışı ürün seçiliyse K2 yedeği devrede ama "en kârlı otomatik" modu yok.
6. **Yardımcı sekmesi aşırı yüklü (tasarım):** 4 yardımcı + 3 yatırım + sera + Yeniden Doğ düğmesi tek ekranda, aralarında boşluk yok; yatırım satırlarında simge yok; prestij, bu oyunun en önemli kararı iken köşede küçük bir düğme ve kazanç önizlemesi/açıklaması yok.
7. **Ürün seçici:** masaüstünde 11 üründen yalnızca 7'si görünüyor, evrimleşmişler kaydırma gerektirir (kaydırma çubuğu ince sarı çizgi); yeni ürünler eklenince daha da kötüleşecek.
8. **Mevsim paneli ve parçacıklar:** "Sonbahar'a 1:55" yazısı mevsim çubuğuyla ve konfeti parçacıklarıyla üst üste; parçacıklar para/başlık/panel üstüne biniyor. Sera ve ses simgeleri açıklamasız.
9. **Sera cam çizgileri** (sv2+ beyaz çapraz/dikey çizgiler) tarlayı bozuyor, olgun tarla çerçevesi seçilmiyor.
10. **Birleştir ekranı:** malzemeler yalnızca metin ("Domates 0/2"), simge yok; 4 satır, kaydırma yok (yeni tarifler eklenince sığmaz).
11. **Mobil:** dikey düzen çalışıyor ama yetenek ağacı düğümleri ve sekme başlıkları ~20 px; pencerede dokunma hedefleri küçük.
12. **Çevrimdışı modal ve sekme penceresi aynı anda:** modal sekmenin üstüne biniyor ve arkada sekme içeriği okunuyor; modal açıkken sekme kapatılamaz hissi (görsel karışıklık).

## Karşılaştırma notu (genel bilgiden)
İyi artımlı çiftlik oyunlarında (Egg Inc., Farm RPG, AdVenture serisi): (a) prestij para birimi harcanır ve yeni mekanik açar; (b) siparişler/görevler orta oyunda yön verir; (c) çeşitli hayvan/ürün zincirleri 3-5 saatlik içerik üretir; (d) piyasa dalgalanması saklama ile satmayı gerçek bir seçim yapar; (e) yardımcıların davranış ayarı vardır. Bizde (a), (b), (c), (d) eksik.

## SAAT 3 PLANI (öncelik: oynanış derinliği, hata, denge; sonra tasarım)

### KODCU (öncelik sırasıyla)
- **K20 Pazar siparişleri.** Aynı anda 3 aktif sipariş ("12 domates + 1 ateş domatesi teslim et → X para + 1 yetenek puanı"), her sipariş 4-6 dk sonra yenilenir ya da teslimle biter; ödül ürün değerinin 1.5-2.5 katı; çevrimdışı yenilenmez; teslim depodan, tavuk yemi korunur. Kabul: `smoke.js`'te teslim/yenilenme/malzeme eksik testi; kayıt sürümü artar ve eski kayıt taşınır; en az 2 sipariş evrimleşmiş ürün ister (birleştirmeyi anlamlı kılar); arayüzü T19/T25 yapar, K20 geçici basit liste gösterir.
- **K21 Altın Tohum harcama ağacı (kalıcı yükseltmeler).** 6-8 kalıcı yükseltme (tohumla alınır): başlangıç parası, ilk çiftçi hazır, çevrimdışı sınırı +2/+4 saat, hava cezası -%25, +1 başlangıç tarlası, yatırım indirimi, yeniden doğuş kazancı +%10; seviye başına artan maliyet. Yeniden doğuşta kalır. Kabul: sim'de 2. tur ilk saatinde ≥ %60 daha fazla toplam değer; kayıt sürümü artar; içe aktarma sınırlı.
- **K22 Kayıt içe aktarma sağlamlaştırma.** `prestige.seeds`, `soldTotal`, `harvests`, `skillPoints` vb. makul üst sınıra (ör. 1e12) ve tamsayıya zorlanır; NaN/Infinity/negatif temizlenir. Kabul: `smoke.js`'e 200 rastgele bozuk kayıt testi (hata yok, NaN yok, güvenli alanlar sınır içinde); mevcut geçerli kayıt değişmez.
- **K23 Sim v4: toplam değer ve prestij turları.** `sim.js`'e "toplam değer = para + harcananlar" sütunu, ilk 3 yeniden doğuşu otomatik oynayan mod (`--turlar 3`), tur süresi çıktısı. Kabul: hedef tur süreleri (1. tur ≤ 100 dk, 2. ≤ 60 dk, 3. ≤ 45 dk) sayılar `data/` içinde ayarlanarak tutturulur; sim çıktıda "durgunluk" (10 dk toplam değer artışı < %10) uyarısı verir ve ilk 3 saatte sıfır uyarı olur.
- **K24 Pazar dalgalanması.** Her ürün ve hayvansal ürün için talep çarpanı 0.7-1.4, 3 dk'da bir kayar yürüyüşle değişir; üstte "Pazar: Domates yüksek" etiketi; satış, "Hepsini sat" ve satıcı güncel çarpanı kullanır, saklama anlamlı olur. Kabul: ortalama çarpan ≈ 1 (sim gelirini ±%3 oynatır); çevrimdışı ortalama 1 alınır; `smoke.js` testi.
- **K25 Yardımcı davranış ayarları.** Ekici modu: "Seçili ürün" / "En kârlı ekilebilir"; satıcı eşiği: "depoda en az N ürün olunca sat" (1, 10, 50); kümes yem önceliği. Ayarlar kayıtta, Yardımcı sekmesinden seçilir (arayüz T19). Kabul: sim'de "en kârlı" modu bırakınca oyuncu müdahalesiz ilerleme ≥ eski; test.
- **K26 Yeni ürünler ve tarifler.** 4 yeni ürün (örn. biber/ilkbahar-yaz, lahana/sonbahar-kış, üzüm/sonbahar, karpuz/yaz) ve en az 6 yeni tarif (3'lü malzeme dahil), Koleksiyon ≥ 10, her mevsim ≥ 3 ekilebilir ürün; yeni başarımlar. Kabul: `CROP_ORDER`/manifest satırları görseller gelene kadar geçici renkli karelerle çalışır (görselleri T26 yapar); sim bozulmaz (denge dosyada), kayıt göçü sorunsuz.
- **K27 İkinci hayvan: inek ve süt.** Ahır (büyük maliyet), inek yemi mısır, süt ve peynir (tarif); tavuğun yapısı örnek alınır. Kabul: `smoke.js` testi; gelir payı hedefi toplam gelirin %8-18'i; çevrimdışı çalışır; kayıt göçü.
- (yedek) **K28 İstatistik ve ayarlar penceresi:** oynama süresi, toplam hasat/satış/yeniden doğuş, parçacıkları azalt, ses seviyesi, "kaydı sıfırla" onaylı. Kabul: ayarlar kayıtta, `ui.js` ile açılır.

### TASARIMCI (öncelik sırasıyla)
- **T19 "Çiftlik" sekmesi ve Yeniden Doğuş paneli.** Yardımcı sekmesini böl: Yardımcı sekmesi yalnızca yardımcı + davranış ayarları; yeni "Çiftlik" sekmesi: sera, yatırımlar (simgeli satırlar, seviye çubuğu, sonraki etki), Yeniden Doğuş paneli (mevcut/kazanılacak Altın Tohum, kalıcı bonus %, "korunur/sıfırlanır" listesi, büyük düğme, Altın Tohum yükseltmeleri için K21 alanı). Kabul: hiçbir sekmede 6'dan fazla satır sıkışmaz; satırlar arası ≥ 4 px boşluk; masaüstü ve 390x844 görüntüsü NOTES'ta.
- **T20 Ürün seçici yeniden düzeni.** İki grup sekmesi ("Ekin" / "Evrim", ya da mevsim filtresi) ve kaydırma çubuğu belirgin; masaüstünde 11+4 ürün kaydırmadan sekmeyle erişilir; mobilde 2 sütun. Kabul: tüm ürünlere ≤ 1 dokunuşla erişilir, seçili ürün net, tuş rozetleri okunur.
- **T21 HUD temizliği.** Mevsim geri sayımı ve çubuğu üst üste binmesin (iki satır), parçacıklar HUD'un arkasına ve düşük opaklıkla çizilsin, sera/ses/hava simgelerine kısa etiket ya da üzerine gelince ipucu (dokunmatikte uzun basma). Kabul: mevsim geçişinde hiçbir yazı parçacıkla kapanmaz; ekran görüntüsü NOTES'ta.
- **T22 Sera ve hava katmanlarının okunabilirliği.** Sera çizgilerini ince/soluk yap ya da yalnızca köşe parıltısına indir; olgun tarla vurgusu sera sv3 + yağmur/don altında da ayırt edilsin. Kabul: sv3 + don + kış durumunda 16 tarlanın hangileri olgun 3 metreden anlaşılır; görüntü NOTES'ta.
- **T23 Birleştir ekranı simgeli ve kaydırmalı.** Malzemeler simge + "adet/gereken", sonuç silüeti büyük, karşılanan malzeme yeşil/eksik kırmızı; 6-10 tarif için kaydırma ve "yapılabilir" filtresi. Kabul: 10 tarifle sığar/kaydırılır; mobilde düğme ≥ 44 px.
- **T24 Mobil dokunma hedefleri.** Mobilde sekme başlıkları, X, yetenek düğümleri (büyütülmüş ya da yakınlaştır/kaydır), pencere satır düğmeleri ≥ 44 CSS px. Kabul: `ui.js`'e mobilde tüm tıklanabilir alanların boyutunu ölçen kontrol eklenir (kodcu işi: 15 dk), ölçüm geçer.
- **T25 Sipariş tahtası arayüzü.** K20 için 3 satırlık pano (istenen ürünlerin simgeleri, ödül, kalan süre, "Teslim et" düğmesi), ana ekranda küçük sipariş rozeti. Kabul: bir bakışta hangi siparişin teslim edilebildiği anlaşılır; mobil uyumlu.
- **T26 Yeni ürün/hayvan görselleri.** K26 ve K27 için 4 yeni ürünün 4'er büyüme karesi (ürün kimliği T13 kuralıyla), yeni evrimleşmiş ürün simgeleri, inek, ahır, süt/peynir simgesi; `gen_assets.py` ve manifest güncellenir. Kabul: palet dışında renk yok; ürün sırası `CROP_ORDER` ile aynı; görüntü NOTES'ta.
- (yedek) **T27 Başarım ve istatistik penceresi:** kategori grupları, tamamlananlar altta, yeni ödül önizlemesi; K28 ile istatistik sayfası.

## Bir sonraki kontrol
K20-K27 ve T19-T26 birleşince aynı yöntem (ekran görüntüsü, smoke, ui, sim --turlar 3, 390x844, kayıt göçü).


---

# DÖRDÜNCÜ DENETİM (2026-10-24 ~15:30, K20-K25 ve T19-T23 birleştikten sonra, main 1a48e36)

Yöntem: Playwright (1152x816 ve 390x844 dokunmatik); `smoke.js` ve `ui.js` geçti, konsol temiz; `sim.js 20000 --turlar 3`; Playwright saati ile **gerçek tıklamalı 8 dakikalık oyun** (600 tıklama: tarla/depo/satış, ilk çiftçi alımı); Sipariş, Çiftlik, Yardımcı, Birleştir sekmeleri masaüstü ve mobil.

## Doğrulanan
Siparişler (O), Çiftlik sekmesi ve Yeniden Doğuş paneli (önizleme, "Sıfırlanır/Kalır" listesi), sekmeli ürün seçici, simgeli Birleştir (Yapılabilir filtresi), hava ve pazar mantığı, kayıt göçü (v18), sim v4 çalışıyor; `--turlar 3`: tur 1 = 59 dk, tur 2 = 27 dk, tur 3 = 45 dk, durgunluk uyarısı 0. Gerçek oyunda ilk çiftçi ~170. sn'de alınıyor, 8 dk'da 166 hasat ve 11 yetenek puanı, hata yok, 16,6 ms/kare.

## Yeni bulgular (kanıtlı)
1. **Siparişler aynı ve ucuz:** soldTotal=50K iken üç sipariş de "Havuç 20" (domates/patates/evrimleşmiş hiç yok), ödül 120-144 para (satış değeri ~60), yetenek puanı 0. Sipariş sistemi ilk saatte anlamsız, çeşitliliği yok; ana ekranda sipariş düğmesi/ipucu da yok (yalnız `O` tuşu).
2. **Prestij tur süreleri tutarsız:** tur 1 = 59 dk (hedef ≤ 100), tur 2 = 27 dk (hedef ≤ 60), tur 3 = 45 dk; her tur +3 tohum (soldTotal toplam satışa bağlı kareköküyle, tur başına sabit): tur 2 aşırı hızlı, tur 3 yavaşlıyor. Beklenen: tur süresi yumuşak azalsın, tohum kazancı turla artsın.
3. **Çevrimdışı = çevrimiçi:** 8 saatlik çevrimdışı tam hızla çalışıyor (zengin durumda ~+985K), yani sekmeyi kapatmak oynamaktan hiç kötü değil; aktif oynamanın nedeni yok (Altın Başak ve elle hasat da çiftçilerin altında).
4. **İlk 10 dakika:** gerçek oyunda dakika 0-3 yalnızca havuç + 9 tarlaya tek tek tıklama (hasat ve depoya yürüme döngüsü ~8 sn'de bir); 600 tıklamanın çoğu aynı eylem. Sürükleyerek ekme/hasat yok; mobilde daha da yorucu. İlk hava olayı 2-3. dakikada (yağmur/kuraklık) çıkıyor, yeni oyuncuyu kafa karıştırıyor. Rehber yalnızca 3. çiftçiye kadar; tavuk, balık, sipariş, birleştirme, yetenek puanı harcama hiç anlatılmıyor (11 puan 8 dakika harcanmadan duruyor).
5. **Sonraki hedef görünmüyor:** HUD'da "bir sonraki alacağın şey ve ne kadar kaldı" yok; oyuncu her seferinde sekmelere bakıp maliyet karşılaştırıyor.
6. **Ürün seçici bilgisi azaldı (tasarım):** yeni sekmeli seçicide yalnızca seçili ürünün tohum fiyatı ve mevsim çarpanı görünüyor ("Havuç: tohum 2 · mevsim x1.5"); diğer ürünlerde fiyat ve çarpan yok, karar vermek için her ürüne tıklamak gerekiyor.
7. **Mobil yazı boyutu:** 390x844'te sekme, satır ve açıklama yazıları 6-8 CSS px (ör. Çiftlik sekmesi); Birleştir/Çiftlik 7 satırlık sekme çubuğu 390 px'e sığmak için sıkışmış. Düzen çalışıyor ama okunmuyor.
8. **Ana ekran sakin:** gölet, ağaçlar ve gökyüzü durağan; oyuncu boşta beklerken (çoğu zaman) ekranda hareket yok (yalnızca tavuklar ve çiftçiler).
9. **ROADMAP/NOTES şişti:** ROADMAP onay kutuları işaretlenmemiş kalmış (Saat 1-3 `[ ]`), NOTES 170+ satır; yeni ajanlar bağlam kaybediyor.

## Araştırma notu (genel bilgiden, benzer oyunlar)
Cookie Clicker, Egg Inc., Adventure Capitalist, Idle Farming Empire gibi örnekler: (a) HUD'da "sonraki hedef" çubuğu, (b) ilk 10 dakikada her 30-60 sn yeni bir şey açılır ve rehber 8-10 adım sürer, (c) çevrimdışı kazanç çevrimiçinin bir oranıdır (genelde %50-70) ve yükseltmeyle artar, aktif oyuna küçük bir ek bonus verir, (d) basılı tut/sürükle ile toplu eylem, (e) prestij tur başına artan kazanç verir, (f) boşta ekran hareketli ve canlıdır. Bizde (a), (c), (d), (f) eksik.

## SAAT 4 PLANI (K26-K29 ve T21-T27 devam ediyor; aşağıdakiler onların ardından)

### KODCU
- **K30 Sipariş çeşitliliği ve ödül dengesi.** Üç sipariş birbirinden farklı ürün ister; açık ürünlerden en az biri havuç dışı (soldTotal≥300'den sonra), evrimleşmiş siparişler ilerledikçe artar; ödül = malzeme değeri x 2-3 (evrimleşmiş x3) ve her 3. sipariş 1 yetenek puanı verir; ana ekranda küçük "Sipariş" düğmesi/rozeti (yalnızca mantık: kabul edilebilir/tamamlanabilir sayısı, çizimi T25/T28). Kabul: `smoke.js` testi (1000 sipariş üret → hiç aynı üç sipariş yok, hepsi açık ürünlerden, ödül ≥ 2x satış değeri); kayıt göçü gerekmez ya da sürüm artar.
- **K31 Sürükleyerek toplu ekim/hasat.** Fareyle/parmakla tarlalar üzerinde basılı sürükleme her tarlada tek eylem yapar (olgunsa hasat, boşsa ekim); `Q` tuşu: karakter erişimindeki tüm olgun tarlaları çantaya kadar toplar. Kabul: `ui.js`'e testler: 9 tarlada tek sürüklemede 9 eylem; çanta dolunca durur ve "Çanta dolu" bildirir; tıklama davranışı aynı kalır; dokunmatikte de çalışır.
- **K32 İlk 10 dakika rehberi v2.** Rehber 9-10 adıma uzar ve yalnızca kazanılan adımı ilerletir: havuç ek → hasat → depoya götür → 1. çiftçi → tavuk → olta → sipariş (O) → birleştirme → yetenek puanı harca → Altın Tohum bilgisi (ilk kez 16 tarla); her adım tek satır, atlanabilir, kayıtta ilerler. Hava olayları oyuncunun ilk çiftçisinden ya da 8. dakikadan (hangisi sonra) önce başlamaz. Kabul: `smoke.js`: yeni oyunda 10 adım sırayla tamamlanır, kayıtlı oyunda rehber kaybolmaz/tekrar etmez; hava testi 0-480 sn arası olay üretmez.
- **K33 Sonraki hedef çubuğu (mantık).** `nextGoal(state)`: en ucuz sıradaki alım (çiftçi/tarla/yardımcı/yetenek/sera/yatırım/tavuk) ve ilerleme yüzdesi, gizli olanları (kilitli) hariç tutar; her 1 sn güncellenir. Kabul: test: durum örneklerinde doğru hedef seçilir; para yetince "Al!" durumu; çizimini T32 yapar.
- **K34 Çevrimdışı verim ve aktif bonus (karar sefer'de önerilir: varsayılan %60).** Çevrimdışı gelir/büyüme `offlineRate = 0.6` ile çarpılır; Altın Tohum yükseltmesi (K21) ve yetenekle %100'e kadar çıkar; çevrimiçi ilk dakikada "Hoş geldin bonusu" (yokluk süresinin %5'i kadar para). Kabul: sim: 8 saat çevrimdışı = 8 saat çevrimiçinin yaklaşık %60'ı (±%5); kayıt göçü gerekmez; çevrimdışı özeti yeni oranı gösterir.
- **K35 Prestij formülü ve tur dengesi.** Tohum kazancı tur başına satışa bağlı olsun ve tur arttıkça yükselsin (örn. `sqrt((soldTotal - soldAtLast)/divisor)` ya da tur çarpanı), tur 1 ≈ 90-100 dk, tur 2 ≈ 50-60, tur 3 ≈ 35-45 dk. Kabul: `sim.js --turlar 5`: süreler hedef aralıkta monoton azalır, tohum kazancı tur başına artar, sıfır durgunluk uyarısı; formül `data/` içinde.
- **K36 Gerçek oyun regresyon testi.** Bu denetimdeki 8 dakikalık tıklamalı oynanışı `tools/test/play.js` olarak ekle (Playwright `page.clock`): ilk çiftçi ≤ 240 sn, 480 sn'de ≥ 100 hasat, konsolda hata yok, kare süresi ≤ 25 ms. Kabul: `node game/tools/test/play.js` 2 dk içinde geçer; README'de.
- **K37 Kayıt ve not temizliği.** ROADMAP'te biten Saat 1-3 kutularını `[x]` yap, NOTES.md'yi (Tasarımcı notlarını `game/design/notlar.md` içine taşıyarak) 40 satırın altına indir; "Öneriler" bölümünü güncelle. Kabul: ROADMAP'te açık kutu yalnızca gerçekten bekleyenlerdir; NOTES 40 satır altı; hiçbir bilgi silinmez (taşınır).

### TASARIMCI
- **T28 Ürün seçici bilgisi.** Her ürün satırında tohum fiyatı (küçük) ve mevsim çarpanı rozeti (↑ yeşil / ↓ kırmızı, çarpan sayısıyla) görünsün; seçili ürünün ayrıntı çubuğu kalsın; mevsim dışıysa kilit + mevsim simgesi. Kabul: tek bakışta 7 ürünün fiyatı ve mevsim çarpanı okunur; mobilde 2 sütunda sığar; yazı ≥ 9 mantıksal px.
- **T29 Mobil yazı boyutu ve sekme çubuğu.** 390x844'te tüm yazılar ≥ 11 CSS px (gerekirse mantıksal tuvali dar tut ve ölçeği 1.5x yap ya da pencereleri mobilde tam ekran/kaydırmalı çiz); 7 sekme için simgeli, iki satırlı ya da kaydırmalı sekme çubuğu, sekme/düğme ≥ 44 CSS px. Kabul: `ui.js`'e mobilde `ctx.font` boyutu x ölçek ≥ 11 kontrolü (ya da ekran görüntüsü ölçümü) ve sekme boyutları ölçümü eklenir; Çiftlik ve Birleştir sekmesi görüntüsü NOTES'ta.
- **T30 Pazar oku ve sipariş düğmesi.** Pazar dalgalanması (K24) için ürün satırı, Depo satırı ve ürün seçicide ↑/↓ oku ve renkli fiyat; ana ekranda "Sipariş" düğmesi (rozetli, K30 sayacı) ve ayar düğmesi. Kabul: fiyatı yüksek ürün Depo'da yeşil okla görünür; yeni oyuncu `O` tuşunu bilmeden siparişe ulaşır.
- **T31 Karşılama kartı ve kontrol ipucu.** İlk açılışta bir kez kısa kart: oyunun adı, 3 madde ("Tarlaya dokun/tıkla: ek ve topla", "Ürünleri depoya götür", "Çiftçi alarak otomasyona geç"), "Başla" düğmesi, mobilde dokunma ipuçları; kayıtlı oyunda gösterilmez. Kabul: yeni oyunda 1 kez, dokunmatikte ve klavyede kapanır, çevrimdışı modalıyla çakışmaz (sıraya girer).
- **T32 Hedef çubuğu arayüzü (K33).** HUD'da para sayacının altında ince bir çubuk: simge + "Çiftçi 170" + ilerleme; alınabilirken parlar. Kabul: kış/yaz zeminlerinde ve mobilde okunur, diğer HUD öğeleriyle üst üste binmez.
- **T33 Canlı ortam animasyonları.** Gölet dalgası ve su parıltısı, ağaç/çalı sallanması, bulut gölgesi ya da kuş, kümes bacası dumanı (mevsime göre kar/yaprak); hepsi önbellekli ve ucuz. Kabul: ≥ 4 ortam animasyonu, boşta bakınca ekran hareketli; kare süresi ≤ 17 ms (`ui.js` ölçümü); "parçacıkları azalt" ayarında (K28) kapanır.
- **T34 Sipariş penceresi düzeni (T25 sonrası).** Sipariş satırları 2 satır: istenen ürünlerin simgeleri + adetler (yeşil/kırmızı), sağda ödül (para + puan simgesi) ve kalan süre çubuğu, "Teslim et" düğmesi; boş/bekleyen slot "Yeni sipariş 0:20". Kabul: şimdiki "Havuç 20/20 ... 144" düz yazı satırı kalmaz; 3 farklı sipariş birbirinden bir bakışta ayrılır.
- (yedek) **T35 UI stil rehberi:** `game/design/ui-stil.md` ve ortak çizim yardımcıları (panel, düğme, satır, rozet) ve tüm pencerelerde tek aralık/renk kuralı. Kabul: 7 sekme aynı başlık yüksekliği, aynı satır aralığı, aynı düğme renk dili.

## Bir sonraki kontrol
Saat 4 sonunda: K30-K37 ve T28-T34'ü aynı yöntemle (gerçek oyun testi, sim `--turlar 5`, ekran görüntüleri, mobil ölçüm) doğrula.


---

# BEŞİNCİ DENETİM (2026-10-24 ~16:00, K20-K40 ve T21-T36 sonrası, main ae8d649)

Yöntem: Playwright (1152x816 ve 390x844); `smoke.js`, `ui.js`, `play.js` geçti, konsol temiz; `sim.js 20000 --turlar 5`; v10, v13, v16, v17, v18, v19 kayıtları yüklenip göç denendi; 9 saatlik çevrimdışı; ağır durum (16 tarla, tüm yardımcılar, ahır, sera 3) performans ölçümü; Çiftlik/Yardımcı sekmeleri masaüstü ve mobil.

## Doğrulanan
- **Kayıt göçleri:** v10, v13, v16, v17, v18, v19 → v20 temiz (para, tarla, çiftçi, tavuk korunur, 44 alan, NaN yok).
- **Performans:** ağır durumda 60 kare/sn, en uzun kare 21 ms; `play.js` ortalama kare 2,2 ms; ilk çiftçi 129. sn'de; 480 sn'de 239 hasat.
- **Prestij:** `--turlar 5`: 95 / 53 / 46 / 36 / 28 dk, durgunluk uyarısı 0; Koordinatör, ayar düğmeleri, sipariş düğmesi ve rozeti, ürün seçici fiyat/mevsim rozetleri, ana HUD temiz.

## Yeni bulgular (kanıtlı)
1. **Çevrimdışı dönüşte para KAYBEDİLİYOR (hata).** Elma ekili 16 tarla, 8 çiftçi, 1 ekici, 30 dk çevrimdışı: orta durumda −14.850, zengin durumda −23.925 para, hiç ürün toplanmadı (ekici yoksa fark 0). Sebep: yardımcılar çevrimdışıyken uzun büyüyen ve pahalı tohumlu ürünü (%30 verimle 900 sn'lik elma bitmeden) yeniden ekip tohum parasını harcıyor. Oyuncu dönünce daha fakir.
2. **Sim yumurta ve tavuğu kaybetti:** `sim.js` 6 tavukla "yumurta 0, gelir payı %0.0" veriyor (K23'te %5-8 idi); oyunda tavuk yumurtluyor (elle test: 120 sn'de 12 yumurta), yani ya sim politikası ya da gerçek yem akışı bozuk. Ekici varsayılanı "En kârlı" havuç ekmediği için tavuk yemi tükeniyor olabilir: oyunda tavuk/inek yemi bitince uyarı ve görsel işaret yok, oyuncu yumurtanın neden durduğunu anlayamaz.
3. **Sim siparişleri, Koordinatör'ü ve (kısmen) kalıcı yükseltmeleri modellemiyor:** `sim.js` içinde sipariş teslimi ve Koordinatör yok (grep: yalnızca dosya listesinde), bu yüzden gelir payı ve tur süreleri gerçeği yansıtmıyor; süt/peynir payı %31 (K27 hedefi %8-18).
4. **Eski kayıt testi elle:** göç bu denetimde elle sınandı; `smoke.js`'te sabit eski sürüm dosyaları ve yeni alanları (siparişler, ahır, inek, Koordinatör, kalıcı yükseltmeler) kapsayan bozuk kayıt testi yok. Kayıt sürümü 20'ye çıktı ve her saat artıyor.
5. **Uzun vade:** Altın Tohum her turda 11 → 20 → 38 → 68 → 94 artıyor, gelir çarpanı 5. turda yaklaşık x12 (1+0.05x231); tur süresi her turda düşüyor (28 dk), tabanı yok. 8-10. turda oyun anlamsızlaşır; harcama kalemi (Tohum harca) sınırlı.
6. **İçerik kıtlığı sürüyor:** 3 saat sonrası yeni açılan bir şey yok (11 ürün, 10 tarif, 2 hayvan, 19 yetenek); tur 2'den sonra yeni hedef ancak aynı şeyin hızlanması. Zamana bağlı, oyuncuyu geri çağıran etkinlik yok; çevrimdışı %30/30 dk tavan olduğu için çevrimiçi kalmanın da bir "festival" gibi ödülü olmalı.
7. **Ahır ve inekler dünyada görünmüyor (tasarım):** ahırın görseli yok, yalnızca "Ahır x4" etiketi var; etiket DEPO ve "Tavuk 6" etiketleriyle yığılıyor ve gezen yardımcı sprite'ı etiketi örtüyor.
8. **Mobil ikincil yazılar hâlâ küçük:** 390x844'te Çiftlik sekmesindeki açıklama satırları ("Sıfırlanır: ...", "Alınca: ...") ~7-8 CSS px, sekme "Koleks." kısaltıldı; yönlendirme çubuğu ("> Ürün büyüyor, bekle") ilk tarla sırasını örtüyor. T29 hedefi (≥ 11 px) ikincil metinlerde tutmuyor.
9. **Erişilebilirlik:** olgun/hazır yalnızca renk ve altın çerçeve; yazı boyutu ayarı ve yüksek kontrast yok; yalnızca parçacık/ses ayarı var.
10. **Büyük dosyalar:** `main.js` 63 KB, `overlay.js` 36 KB, `farm.js` 39 KB; değişikliklerin çakışma riski ve gözden geçirme zorluğu artıyor (bakım, acil değil).

## Araştırma notu (genel bilgiden)
Egg Inc., Idle Farming Empire, Kittens Game ve AdVenture serisi gibi oyunlarda 2-6. saat için: (a) çok yıllık/yavaş yatırım nesneleri (meyve bahçesi/ağaç), (b) zamanlı etkinlik/festival ve haftalık görevler, (c) prestij çarpanının log ya da azalan getiri ile sınırlanması, (d) çevrimdışı hesabın "zararsız" olması (asla geriye gitmez), (e) hayvan/ürün zincirinde net hata/uyarı göstergeleri kullanılır.

## SAAT 5 PLANI (T34, T36, T37 ve devam eden K işleri tekrarlanmaz)

### KODCU (öncelik sırasıyla)
- **K41 Çevrimdışı zararı gider (hata, önce bunu).** Çevrimdışı oynatmada yardımcılar (çiftçi/ekici/Koordinatör) yalnızca kalan çevrimdışı süre içinde bitebilecek ürünü eker (kalan efektif süre ≥ büyüme süresi / mevsim çarpanı), aksi hâlde en uygun daha kısa ürünü seçer ya da ekmeden bekler; çevrimdışı boyunca net para asla düşmez (başlangıçtan düşük bitmez). Kabul: `smoke.js` testleri bu denetimdeki 3 senaryo (orta, zengin, ekici yok) için `moneyDelta >= 0`; 8 saat/30 dk/90 dk tavan testlerinde de; çevrimiçi davranış değişmez; çevrimdışı özeti "tohum harcaması" satırını gösterir.
- **K42 Hayvan yem akışı ve uyarısı.** Tavuk/inek yemi (havuç/mısır) stoku `reserve x hayvan` altına inince (1) oyun içi uyarı (bildirim bir kez ve her 5 dk'da bir en çok), (2) Ekici "En kârlı" modu yem ürününü de eker (stok eşiğinin altındaysa, mevsimi uygunsa), (3) Koordinatör yem önceliği bunu ilk sıraya koyar. Kabul: `smoke.js`: 3 tavuk + ekici En kârlı + 600 sn → yumurta > 0 ve yem stoku hiçbir zaman 0'da kalıcı kalmaz; mevsim dışı yem ürününde net uyarı metni; arayüz T39 yapar.
- **K43 Sim v6 ve sim/oyun uyumu.** `sim.js`: sipariş teslimi (stoktan, Koordinatör varsa otomatik), Koordinatör alımı, hayvan yemi ekimi (K42 kuralıyla), kalıcı yükseltme (Tohum harca) alımı; "yumurta 0" sorununu çöz; gelir payı çıktısına sipariş payı ekle. Kabul: `sim.js 20000 --turlar 5` çıktısında yumurta payı ≥ %2, süt/peynir payı ≤ %20 (denge dosyasında ayarlanır), sipariş payı raporlanır, tur süreleri hâlâ hedefte (tek tek ±%15), sim ile `play.js` ilk saat toplam değeri ±%25.
- **K44 Kayıt göç ve bozuk kayıt test seti.** `tools/test/fixtures/` altında save-v10, v14, v17, v19 sabit dosyaları; `smoke.js` her birini yükleyip v20'ye göçü, korunan alanları (para, tarla, çiftçi, tavuk, yetenek) ve NaN yokluğunu sınar; 300 rastgele bozuk kayıt testine yeni alanlar (siparişler, ahır/inek, Koordinatör, kalıcı yükseltmeler, çevrimdışı çubuğu) eklenir. Kabul: dosyalar eksiksiz, test 10 sn altında; bir sonraki kayıt sürümü artışında fixture eklenmesi README'de kural olarak yazılır.
- **K45 Prestij uzun vade dengesi.** `--turlar 8`: tur başına tohum kazancı azalan getiriyle (örn. kareköke ek yumuşatma ya da çarpan tavanı) sınırlanır, gelir çarpanı 8. turda ≤ x30, tur süreleri 20-30 dk tabanında durur (28 dk altına inmez), "Tohum harca" listesine en az 4 yeni kalıcı yükseltme (ör. tur başı otomatik ilk 3 çiftçi, çevrimdışı tavan +30 dk, sipariş yenilenme hızı, festival süresi) eklenir. Kabul: sim `--turlar 8` çıktısında süreler tabana yaklaşır, uyarı yok; eski kayıtlarda tohum/çarpan kaybolmaz (göç testi).
- **K46 Hasat Festivali (zamanlı etkinlik).** Çevrimiçi her 20-25 dk'da bir 3 dk'lık festival (Altın Başak sıklığı x3, satış x1.5, siparişler çift ödül; çevrimdışı çalışmaz, kaydedilmez, hava olayıyla çakışmaz); bildirim ve geri sayım için durum alanı (arayüzü T41 yapar). Kabul: `smoke.js` testi (süre, çarpan, çevrimdışı sızmama); sim ve `play.js` ilk saati ±%5 oynatır (ilk festival 20. dk'dan sonra).
- **K47 Meyve bahçesi (çok yıllık ağaç).** 4 ağaç slotu (elma, armut, kiraz, şeftali ya da mevcut ürünler), dikim pahalı (örn. 20K+) ve olgunlaşması uzun (15-30 dk), sonra her 90-120 sn bir meyve verir (sonsuz, mevsime bağlı hız), kış yavaşlar; ağaç yeteneği/başarımı; sim'e dahil. Kabul: `smoke.js` testleri (dikim/olgunlaşma/meyve/mevsim); bahçe gelirinin payı %5-12; kayıt sürümü artar ve göç testi (K44) geçer; yeni görselleri T41 yapar (geçici renkli karelerle çalışır).
- (yedek) **K48 Ekran görüntüsü regresyonu.** `ui.js` her sekmeyi/pencereyi 1152x816 ve 390x844'te kaydeder; bir önceki temel görüntüyle piksel farkı > %2 ise uyarır (kasıtlı değişiklikte `--guncelle`). Kabul: 12+ ekranda çalışır, `design/ekran/regres/` altında, CI olmadan elle.
- (yedek) **K49 Büyük dosyaları böl.** `main.js` (çizim, girdi, rehber/hedef, ses) ve `overlay.js` (her sekme ayrı dosya) davranış değişmeden bölünür. Kabul: `smoke.js`, `ui.js`, `play.js` geçer; K48 görüntüleri farksız; `index.html` betik sırası belgeli.

### TASARIMCI
- **T38 Ahır ve inek dünyada, yapı yerleşimi.** Ahır binası (world.png), 1-4 inek sprite'ı (mevsime göre), 4 yapı (Depo, Kümes, Ahır, Gölet) için çakışmasız yerleşim ve etiket düzeni; yardımcı sprite'ları etiketi örtmesin. Kabul: 4 yapının etiketi hiçbir durumda üst üste binmez (16 tarla + 8 yardımcı); önce/sonra görüntüsü NOTES'ta.
- **T39 Hayvan yem göstergesi.** Kümes ve ahırın üstünde yem çubuğu ya da boş yemlik/uyarı simgesi (K42 durumu: yem yok), tavuk/inek sayısı ve üretim hızı ipucu. Kabul: yem bitince 2 metreden fark edilir; kış/yaz zeminlerinde ve mobilde okunur.
- **T40 Mobil ikincil metin ve rehber çubuğu (T29 düzeltmesi).** Tüm ikincil/açıklama satırları (Çiftlik, Yardımcı, Sipariş, Birleştir) 390x844'te ≥ 11 CSS px (satırlar kısaltılır ya da çok satıra bölünür); "Koleks." gibi kısaltmalar simgeyle değiştirilir; yönlendirme çubuğu tarlaları örtmez (HUD'a oturur ya da alta alınır). Kabul: `ui.js` mobil ölçümü ikincil metni (≥ 11 px, çizilen boyut x ölçek) kontrol eder; Çiftlik ve Yardımcı sekmesi görüntüsü NOTES'ta.
- **T41 Festival ve bahçe görselleri (K46, K47).** Festival bandı/bayrak ve ışık süsü, HUD'da festival geri sayım rozeti; 4 ağaç türü x 4 büyüme aşaması ve meyve simgeleri, bahçe slot çerçevesi. Kabul: palet dışında renk yok; festival sırasında 6+ yeni görsel öğe; `gen_assets.py` ve manifest güncel; mobil düzende sığar.
- **T42 Erişilebilirlik ayarları.** Ayarlar penceresinde "Yazı boyutu: normal/büyük", "Yüksek kontrast", "Hazır tarlayı şekille göster (renk körü)" (olgun tarlada renkten bağımsız ✓ simgesi/desen); parçacık ve ses ayarlarıyla aynı panelde. Kabul: büyük yazıda hiçbir pencere taşmaz; ayar kayıtta tutulur (K ile, kayıt alanı yeni sürüm).

## Bir sonraki kontrol
Saat 5 sonunda: K41-K47 ve T38-T42'yi aynı yöntemle doğrula (özellikle çevrimdışı net para, sim yumurta/sipariş payı, fixture göçleri, `--turlar 8`).


---

# ALTINCI DENETİM (2026-10-24 ~16:30, K41-K46, Y1-Y2 ve T37-T38 sonrası, main d044cba)

Yöntem: Playwright (1152x816 ve 390x844); `smoke.js`, `ui.js`, `play.js` geçti (konsol temiz, 2,3 ms/kare, ağır durumda 60 kare/sn ve en uzun kare 17 ms); çevrimdışı 30 dk senaryoları; `sim.js 20000 --turlar 8`; Koordinatör ile 600 sn; yeni dünya yerleşimi referans görselle yan yana karşılaştırıldı (referans: kullanıcının gönderdiği çiftlik düzeni).

**İş takibi artık GitHub Issues'ta** (README): bu denetimin yeni görevleri #110-#117 olarak açıldı; açık Y3-Y7 (#99-#103), T39-T42 (#94-#97), K47-K49 (#91-#93) tekrarlanmadı.

## Doğrulananlar
- **K41 (çevrimdışı zarar) düzeldi:** aynı üç senaryo (orta, zengin, ekici yok) artık +4.680 / +13.812 / 0 (önceden −14.850 / −23.925 / 0); yardımcılar yalnızca bitebilecek ürünü ekiyor, 9 havuç toplandı.
- **Koordinatör çalışıyor:** 600 sn içinde 40 havuçla 2 siparişi otomatik teslim etti (+354 para), stok düşüyor, hata yok.
- **Sim v6:** yumurta ve sipariş artık modelleniyor; gelir payı ekin %51, süt/peynir %20, sipariş %23,9, yumurta %4,7 (önceden yumurta %0).
- **Festival, Uyku deposu çipi, ahır ve inekler dünyada görünüyor (Y2), bina etiketleri yığılmıyor.**

## Yeni bulgular
1. **K45 hedefi tutmuyor (#110):** `--turlar 8` süreleri 94/50/49/39/29/33/24/31 dk; sim kendisi "HEDEF TUTMADI" yazıyor, monoton değil, tur 3 (49 dk) hedefin üstünde.
2. **Orta/uzun oyun için regresyon testi yok (#111):** `play.js` yalnızca 8 dk; K41 türü hata ancak elle bulundu.
3. **Kısa vadeli hedef yok (#112):** otomasyondan sonra oyuncuya günlük görev/ödül yok.
4. **Referans görsele yakınlık ≈ %40-45** (aşağıdaki tablo): kalan farklar tarla içi bitki yoğunluğu (#113), çevre dekoru ve gölgeler (#114), karakter ölçeği (#115), kapalı parsel ve gölet yerleşimi (#116); mobil üst HUD çakışmaları (#117). Sağ menü paneli, hotbar, envanter, takvim/altın ve meydan Y3-Y6'da (#99-#102) sürüyor.

## Referans görsele yakınlık
| Öğe | Referans | Şimdi | Durum |
|---|---|---|---|
| Bina sırası (ev, sera, depo) üstte | Ev ve sera üstte, çevrede çiçek ve çit | Beş bina üstte tek sırada (ev, sera, depo, kümes, ahır), etiket altında | Yakın |
| Taş patika, çit, parsel | Taş patikalarla bölünmüş çitli parseller | Yatay/dikey taş patika, çit, parsel A/B | Yakın |
| Parsel içi | Sıra sıra çok sayıda küçük bitki | Tarla başına tek büyük bitki | Uzak (#113) |
| Çevre | Uzun çim, çiçek, çalı, büyük ağaçlar, gölgeler, alttan toprak yol | Düz yeşil, seyrek nokta, küçük ağaçlar, gölge yok | Uzak (#114) |
| Karakter oranı | ≈1 karo yüksekliğinde, gölgeli | 32 px (bir tarla kadar) | Uzak (#115) |
| Su | Parseller arasında kenarlı gölet | Parsel B altında tek gölet, kapalı parsellerle karışıyor | Orta (#116) |
| HUD (takvim, altın, hotbar, çanta ızgarası, barlar) | Sağ üst takvim + altın, altta hotbar, sağda ızgara, sol barlar | Sağda geniş menü paneli, sol üstte para, uyku deposu çipi | Uzak (Y3-Y5: #99-#101) |
| Meydan (çeşme, fener, pano) | Sağ üstte tuğla meydan | Yok; sipariş düğmesi altta | Uzak (Y6: #102) |
| Mobil | (referansta yok) | Çalışıyor, üst HUD çakışıyor | #117, Y7 (#103) |

## Bir sonraki kontrol
K50-K52, T43-T47 ve açık Y/K/T işleri birleşince aynı yöntem (özellikle `--turlar 8`, uzun regresyon testi, referans yakınlık tablosu).

---

# YEDİNCİ DENETİM (2026-10-24, saat 7)

**Yöntem:** main (21f9d29, kayıt sürümü 22) çekildi; smoke, ui, play, play-uzun testleri ve sim çalıştırıldı; masaüstü (1152x816) ve mobil (390x844) ekran görüntüleri alındı. Açık K49, T40-T42, T48, Y3-Y7 işleri tekrarlanmadı.

## Doğrulananlar
- Tüm testler geçiyor, kare süresi ≈2,5 ms; sim turları hedefte (K50).
- Yeni HUD yerinde: sağda sezon paneli, altın sayacı, meydan (sipariş panosu, çeşme, tezgâh), 4x3 envanter ızgarası, altta hotbar ve menü simgeleri.
- Günlük görevler (K52) kayıtta var (`state.daily`: bekleme, tür, hedef, ilerleme); arayüzü geçici (T48 açık).
- Mobil üst HUD çakışması (T47) kısmen düzeldi, sol üst yığılma sürüyor (aşağıda).

## Yeni bulgular
1. **Sim yeni içeriği modellemiyor (#134, K53):** meyve bahçesi, günlük görev ödülü ve festival sim dışında; tur süreleri bu yüzden güvenilir değil.
2. **İlk 10 dakika ve doğuş sonrası için otomatik hedef testi yok (#135, K54).**
3. **Çevrimdışı özeti yanıltıcı (#136 K55, #138 T50):** satıcı yokken para farkı negatif görünüyor, toplam değer artıyor.
4. **Sol üst HUD yığılması (#137, T49):** uyku deposu çipi, rehber çubuğu ve başarım bildirimi üst üste biniyor; masaüstünde rehber metni kesiliyor; mobilde "Puan" satırı çipe çarpıyor.
5. Not: hotbar 8 ürün gösterip "…" ile kalanı gizliyor; ürün sayısı artarsa kaydırma/sayfa gerekecek (şimdilik görev açılmadı).

## Kodcu önceliği (main.js/overlay.js'e dokunmayan)
K53 (sim v7), K54 (akış testi), K55 (çevrimdışı alanlar). Tasarımcı: T49, T50 (T48 ve açık Y işleriyle birlikte).

## Bir sonraki kontrol
K53-K55, T48-T50 ve Y3-Y7 birleşince aynı yöntem.

---

# SEKİZİNCİ DENETİM (2026-10-24, saat 8)

**Yöntem:** main (5b8ba46, kayıt sürümü 23) çekildi; smoke, ui, play, akis testleri ve `sim.js 20000 --turlar 8` çalıştırıldı (hepsi geçti, kare 2,4 ms); masaüstü ve mobil ekran görüntüleri alındı. Açık iş kalmamıştı (K49-K60 öncesi tüm Issue'lar kapalı).

## Doğrulananlar
- K49 (dosyalar bölündü), K53-K55, T39-T42, T48-T50 birleşti; akış testi doğuş sonrası ilk 10 dk'da 44 yeni hedef, en uzun boşluk 80 sn.
- Sim tur süreleri hedefte (106/59/46/38/32/30/30/28 dk).
- Referansa yakınlık: **≈ %60-65** (önce %40-45). Meydan, envanter, hotbar, takvim/altın sağ panelde; taş patikalı çitli parseller, bina sırası. Kalan fark: tarla içi bitki yoğunluğu hâlâ az (parselde 2-4 bitki), ışık/gölge yok, çevre dekoru seyrek.

## Bulgular
1. Gelir payı dengesiz: ekin %4,6, birleştirme %34,6, balık %0,2 (#149 K56, #150 K57).
2. Başarım sayısı 19; ses yalnızca 5 efekt, müzik yok; gece-gündüz ve ışık yok.
3. Rastgele olay (gezgin tüccar) ve doğuşa bağlı yeni içerik yok (#152 K59, #153 K60).
4. Mobil sol üst "Puan" ve "30 dk" çipi hâlâ çakışıyor (#154 T51); meydan alt çubuğu ve hotbar "…" (#157 T54).

## Yeni işler
Kodcu: K56 #149, K57 #150, K58 #151, K59 #152, K60 #153. Tasarımcı: T51 #154, T52 #155 (ses/müzik), T53 #156 (ışık/gölge), T54 #157, T55 #158 (tüccar ve yeni içerik görselleri, K56/K59/K60 sonrası).

## Benzer oyunlarda eksik kalanlar (genel gözlem)
Müzik ve ambiyans, günün saati, kademeli başarımlar, rastgele ziyaretçi/takas, doğuş katmanında yeni oyuncaklar; bunlar yukarıdaki işlere dağıtıldı. İstatistik ekranı ve rekor takibi sonraki denetime bırakıldı.

---

# DOKUZUNCU DENETİM (2026-10-24, sürekli mod)

**Çalışma modu:** sefer saatlik sınırı kaldırdı; kodcu ve tasarımcı için her zaman en az 5 açık Issue tutulur. Yöntem: main (d60f041) çekildi, ui ve sim çalıştırıldı (geçti; tur süreleri hedefte), masaüstü ve mobil görüntüler alındı.

## Doğrulananlar
- T51-T54 birleşti (mobil çakışma, ses/müzik, gün ışığı, meydan çubuğu); hotbar artık "+7" ile kalan ürünleri gösteriyor.
- Gelir payı K57 öncesi: ekin %5,8, birleştirme %29,6, süt/peynir %29,0, sipariş %17,8, balık %0,4 (K56-K57 hâlâ açık).
- Mobilde rehber çubuğu hâlâ çatıların hemen üstünde; T61'e eklendi.

## Yeni işler (öncelik sırasıyla)
Tasarımcı: T56 #164 karakter animasyonu (yüksek), T60 #168 tarla içi yoğunluk (yüksek), T57 #165 etkileşim efektleri (yüksek), T58 #166 çevre zenginliği, T59 #167 bina aşamaları, T61 #169 mobil cila, T62 #171 regresyon genişletme; T55 #158 kodcu işlerine bağlı.
Kodcu: K65 #176 kayıt güvenliği (yüksek), K61 #172 istatistik/rekor, K62 #173 hava derinliği, K63 #174 Altın Tohum ağacı, K64 #175 yardımcı ayarları, K66 #177 arı/koyun; açık K56-K60 (#149-#153) sürüyor.

---

# ONUNCU DENETİM (2026-10-24, sürekli mod)

**Yöntem:** main (427d15c, kayıt sürümü 25): smoke, ui, play, akis ve sim geçti; masaüstü ve mobil görüntüler alındı.

## Doğrulananlar
- T56-T61 ve K56-K57, K65 birleşti: karakterler hareketli, parsel içi 4x3 sıralı bitkiler, ekme/hasat efektleri, ev/bina aşamaları, çim varyasyonu, gölet kamışı, mobil dokunmatik cila.
- Referansa yakınlık: **≈ %75-80** (önce %60-65). Kalan: mevsim farkının görünürlüğü, sahne anları, öğretici, mobil sağ şerit.
- Sim gelir payı: ekin %12,6, birleştirme %22,8, süt/peynir %23,0, sipariş %29,2 (eşikte), balık %2,7, meyve %2,5; tur 8 = 23 dk (hedef alt sınırı 22,1).

## Yeni işler
Tasarımcı: T63 #187 mobil sağ şerit kırpılması (yüksek), T66 #190 ilk 10 dk öğretici (yüksek), T64 #189 mevsim paletleri, T65 #191 para/satış geri bildirimi, T67 #192 ürün ayrıntı kartı, T68 #193 sahne anları; açık T55 #158, T62 #171.
Kodcu: K67 #194 gelir dengesi 2; açık K58-K64, K66 (#151-#153, #172-#175, #177).

---

# ON BİRİNCİ DENETİM (2026-10-24, sürekli mod)

**Yöntem:** main (fee1372, kayıt sürümü 28): smoke, ui, play, akis geçti; sim iki kez çalıştırıldı; masaüstü ve mobil görüntüler.

## Doğrulananlar
- T62-T66, K58, K59 birleşti: öğretici, mevsim tonları, para geri bildirimi, mobil sağ şerit, başarımlar 56, tüccar mantığı. Referansa yakınlık ≈ %80.

## Bulgular
1. Sim: tur 6 = 24 dk (hedef 31, alt sınır 26,4), tur 7 (30) > tur 6, tur 4 bir çalıştırmada 30 dk; aynı komutun çıktısı değişiyor (#203 K68). Tüccar payı %0,0 (#204 K69).
2. Depoda CI yok (#205 K70).
3. Öğretici paneli tarla ve gölet bölümünü örtüyor (#208 T69).

## Yeni işler
Kodcu: K68 #203 (yüksek), K70 #205 (yüksek), K69 #204, K71 #206, K72 #207. Tasarımcı: T69 #208 (yüksek), T70 #209, T71 #210, T72 #211.

---

# ON İKİNCİ DENETİM (2026-10-24, sürekli mod)

**Yöntem:** main (0e61a8b): smoke, ui, play, akis geçti; sim belirlenimli (K68 doğrulandı: 8 tur da hedefte, monoton). Masaüstü ekran görüntüleri.

## Doğrulananlar
- T67-T69, K68 birleşti: ürün kartı, doğuş sinematiği, öğretici şeridi, yardımcı ayarları (ekici modu, satıcı eşiği, Koordinatör önceliği) arayüzde görünüyor.
- Gelir payı: sipariş %30,4 (eşik %30'u aştı; K67 açık), tüccar %0,0 (K69 açık), meyve %3,2.
- CI hâlâ yok (K70 açık).

## Yeni işler (tasarımcı)
T73 #217 öğretici kartı ayar/ses düğmelerini örtüyor, T74 #218 piyasa göstergesi ve canlı meydan, T75 #219 hava efektleri, T76 #220 büyük ekran/4K/tam ekran, T77 #221 boş durumlar. Açık: T55, T70-T72.
Kodcu açıkları (10): K60-K64, K66, K67, K69-K72; yeni kodcu işi bu turda gerekmedi.

---

# ON ÜÇÜNCÜ DENETİM (2026-10-24, sürekli mod)

**Yöntem:** main (9afd299): smoke, ui, akis geçti; **play.js başarısız** ("ilk çiftçi alınamadı (<= 240)", 8 dk sonunda 0 çiftçi, para 941; iki çalıştırmada aynı). Önceki turda geçiyordu.

## Doğrulananlar
- T70, T73, T75-T77, K60, K67 birleşti (başarım ekranı, hava efektleri, büyük ekran, boş durumlar, doğuşa bağlı ürünler, gelir dengesi).

## Yeni işler
Kodcu: **K74 #233 (hata, en yüksek öncelik) play.js kırık, kök neden bulunsun.**
Tasarımcı: T78 #234 klavye ve ekran okuyucu, T79 #235 performans/pil, T80 #236 fotoğraf modu ve paylaşım kartı; açık T55, T71, T72.
