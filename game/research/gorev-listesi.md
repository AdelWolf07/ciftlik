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
