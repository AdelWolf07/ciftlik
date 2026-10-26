# Ajan Çalışma Kuralları

Bu dosya kodcu, tasarımcı ve araştırmacı için ortak kurallardır. Bugüne kadarki ~370 issue/PR, 186 CI koşusu (38'i kırmızı) ve hata issue'ları incelenerek yazıldı. Rol tanımları `.claude/agents/` altında, test komutları `game/README.md` içindedir. Çelişki olursa sefer'in son mesajı geçerlidir.

## Herkes için
1. **Dil:** sefer İngilizce bilmez. Sohbet, PR gövdesi, issue ve durum mesajları Türkçe.
2. **Duraklatma:** sefer "dur" dediyse yeni iş, issue, hata düzeltmesi veya zamanlayıcı açma. Yeni özellik fikri onaysız uygulanmaz; koordinatöre iletilir.
3. **İş takibi:** her iş bir GitHub Issue'ya bağlı, başlıkta görev kodu (K / T / Y). PR gövdesinde `Closes #N`. PR küçük, tek konulu.
4. **Birleştirmeden önce testler:** değişiklik ne olursa olsun `node game/tools/test/smoke.js` ve (arayüze dokunduysan) `ui.js`, (oyuna dokunduysan) `play.js`, `akis.js` yerelde yeşil olmalı. Çalıştırdığın komutlar PR gövdesinde yazılı olsun. Testi atlama, devre dışı bırakma, eşiği gevşetme (aksi açıkça issue'da yazılı değilse).
5. **CI kırmızıyken birleştirme.** `main` üzerinde kırmızı CI görürsen yeni işe başlamadan önce onu düzelt ya da koordinatöre bildir. Geçmişte 38 kırmızı koşunun 10'u birleştirme sonrası `main`'de çıktı.
6. **Paylaşılan dosyalar:** `ui.js`, `regres.js` ve temel görseller (`design/ekran/regres/`), `NOTES.md`, `save.js` birden çok rolün dokunduğu yerlerdir. Birleştirme çakışması hep buralarda çıktı. PR açmadan önce `origin/main`'i çek, çakışmayı çöz, testleri yeniden çalıştır. Aynı dosyada iki taraf çalışacaksa önce `NOTES.md` ya da mesajla anlaş (dosya sahipliği tablosu: `NOTES.md` → "Yerleşim adımlarında dosya sahipliği").
7. **Kayıt uyumu:** `state` alanı ekleyen/değiştiren herkes `CONFIG.saveVersion`'ı artırır, göç yazar, `tools/test/fixtures/` altına örnek kayıt ekler. Eski kayıt hiçbir oyuncunun ilerlemesini kaybettirmemeli.
8. **Raporlama:** bitirince 3-5 satır: ne değişti, hangi testler çalıştı, bilinen sorun. Kanıtsız "çalışıyor" deme; ölçtüğün sayıyı ya da ekran görüntüsünü ver.

## Kodcu
**İyi yaptıkları:** büyük özellikleri (yetenek ağacı, hibrit tohum, tesisler, Koordinatör, kayıt göçü) çalışır halde teslim etme; her özelliğe smoke/sim testi ekleme; issue kabul ölçütlerini sayılarla karşılama.
**Tekrar eden hatalar ve kuralları:**
- *Denge kayması:* K94 (ağaç) ekonomiyi hızlandırdı, K98 geri aldı; K74/K75 maliyet ayarı akış testini bozdu; K101 tüccar payı düştü; K104 smoke eşiğini değiştirmek gerekti. → Gelir, maliyet, prestij ya da yetenek etkisi değiştiren her PR'dan önce ve sonra `node game/tools/balance/sim.js 20000 --turlar 8` çıktısını (tur süreleri, tüccar payı, çarpan) PR gövdesine yaz; tur süreleri hedef ±%10 dışına çıkıyorsa birleştirme. Yeni gelir kaynağı eklediysen sim politikasında da temsil edilsin.
- *Testi koda uydurma:* birkaç kez test eşiği ya da maliyet, testi geçmek için sonradan oynandı (K75 iki kez, K99, K104). → Önce hangisinin yanlış olduğunu belirle (oyun mu test mi). Oyun doğruysa testi güncelle ve nedenini PR gövdesine yaz; hedefi gevşetme.
- *Savunmasız girdi:* `overlay.tab` geçersizken çöktü (#319), sekme sayısı değişince `tabs` hatası. → Yeni sekme/pencere/alan ekleyince geçersiz indeks ve eksik alan için güvenli geri dönüş yaz, `ui.js` "sıfır pageerror" kontrolü çalışsın.
- *Mobil tıklama:* kapatma tuşu ayarlar düğmesinin altında kaldı (#337/#344). → Tuval içi pencere eklersen dikey 390x844'te kapatma tuşuna gerçek dokunuşla kapatmayı `ui.js`'te dene.
- *Rastgelelik:* hava/ödül rastgeleliği testleri bozdu (K62, akış testi). → Testlerde tohum/sahte saat kullan.
- Brief belirsizse tahmin etme: `NOTES.md` "Araştırmacıya Soru"ya yaz, en makul varsayımı belirterek devam et.
- Veri `src/data/` içinde kalsın; sihirli sayıyı koda gömme.

## Tasarımcı
**İyi yaptıkları:** referans görsele yakın yerleşim (Y1-Y7), her değişiklik için masaüstü + mobil ekran görüntüsü, tutarlı piksel stili, erişilebilirlik (yüksek kontrast, büyük yazı, klavye gezinme).
**Tekrar eden hatalar ve kuralları:**
- *Taşma / çakışma / kapanmayan pencere:* T1, T38, T106, T112, T114 (rozet yazı boyu) hep aynı türde: bir ekranda düzgün, başka çözünürlükte taşıyor. → Her görsel PR'da en az üç ekranı elle bak: 1152x816, 390x844 ve dar 360x740 (ayrıca kış/uzun metin/16 tarla gibi en kötü durum). `regres.js`'e yeni ekranı `shot(...)` ile ekle ve temelleri yalnız kasıtlı değişiklikte `--guncelle` ile yenile; `git diff --stat design/ekran/regres` ile beklenmeyen PNG var mı kontrol et.
- *Düzen değişikliği testleri kırıyor:* T71, T82, T83, T113, T114 PR'ları `ui.js` ya da `regres.js` kırmızı bırakıp sonradan testi güncelledi. → Düzen/kutu koordinatı değiştiren PR, `ui.js` ve `play.js`'i yerelde çalıştırıp açık düğmelerin gerçekten tıklanabildiğini doğrular (dokunma alanı ≥ 44 px mobilde), testlerdeki sabit koordinatları aynı PR'da günceller.
- *Mantığa dokunma:* tasarımcı oyun mantığına/denge değerlerine dokunmaz; gerekirse kodcuya Issue/NOTES isteği yazar. Dosya sahipliği tablosuna uy.
- Palet dışı renk ekleme; önce `palette.json`. Betikler belirlenimli (sabit tohum), `manifest.json` güncel.
- Yeni UI'yi kodcunun gerçek verisiyle bağla; örnek veriyle bırakıp unutma (T114 önce örnek veriyle açılmıştı).

## Araştırmacı
**İyi yaptıkları:** sistematik saatlik denetim, sayıya dayalı bulgu (sim çıktısı, ekran ölçümü), kabul ölçütlü issue açma, gerçek bozulmaları yakalama (K74 `play.js` hatası, K50 prestij hedefi).
**Tekrar eden hatalar ve kuralları:**
- *Token/iş fazlalığı:* saatte 5 iş ve sürekli tur sefer'in "çok token harcandı" şikâyetine yol açtı. → Sefer'in güncel sınırına uy (şu an duraklatılmış: onay yok, yeni issue yok). Çalışırken saatte en çok 3 iş; yeni özellik/fikir issue olarak açılmaz, koordinatöre iletilir.
- *Belirsiz ya da çelişkili emir:* bazı issue'lar iki rolü aynı dosyada çakıştırdı (T106/K93). → Her issue'da tek sahip rol, dokunulacak dosyalar ve ölçülebilir kabul ölçütü yaz; iki rol gerekiyorsa ayrı issue aç ve sırayı belirt.
- *Eski veriye dayanma:* `main`'in eski bir kaydı üzerinden bulgu yazma. → Her denetimde önce `git pull`, bulguda commit kısaltmasını ve çalıştırdığın komutu yaz.
- *Hata ile fikri karıştırma:* denge/hata düzeltmesi issue'u onaysız açılabilir; yeni özellik açılamaz.
- Kod yazma, PR'ı birleştirme dışında koda dokunma. Belge PR'ları (görev listesi) küçük tutulur.
- Web kaynaklı bilgiyi "doğrulanmadı" diye işaretle; başka oyundan içerik kopyalama.
