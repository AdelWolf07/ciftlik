# Farm Incremental: Ajan Takımı

Ajanların çalışma kuralları: `game/AGENTS.md`.

Üç ajan ortak bir klasör üzerinden birbirine bilgi aktarır. Ajan tanımları `.claude/agents/` altındadır.

| Ajan | Görevi | Yazdığı yer | Okuduğu yer |
|---|---|---|---|
| `oyun-arastirmaci` | Benzer oyunları araştırır, mekanik ve denge briefi yazar | `game/research/` | web, `game/design/` |
| `oyun-kodcu` | Oyun kodunu yazar | `game/src/`, `game/NOTES.md` | `game/research/`, `game/assets/` |
| `oyun-piksel-sanatci` | Piksel görselleri üretir | `game/assets/`, `game/tools/art/` | `game/NOTES.md` |

**İş takibi:** Yapılacak işler GitHub Issues'ta izlenir (etiketler: `kodcu`, `tasarımcı`, `hata`, `öncelik-yüksek`, `yerleşim`). Başlık görev kodunu içerir (örn. "K43 Sim v6"). Her PR gövdesinde `Closes #N` ile ilgili issue'ya bağlanır. Ayrıntı ve kabul ölçütleri `game/research/gorev-listesi.md` ve `game/design/yerlesim-plani.md` içindedir.

## Klasör yapısı
```
game/
  design/     kullanıcının tasarım notları (sen yaz)
  research/   araştırmacı briefleri
  src/        oyun kodu (data/ altında denge verisi)
              betik sırası (index.html, düz <script>, global paylaşım; sıra bozulmamalı): data/*.js, format, save, farm, world,
              overlay (1/4 çerçeve+Birleştir/Koleksiyon/Depo), overlay-farm (2/4 Yardımcı/Bahçe/Görevler/Çiftlik), overlay-skills (3/4 Yetenek),
              overlay-click (4/4 tıklama), sound, fx, core (1/4 tuval/A11Y/bildirim/düzen/update), scene (2/4 dünya), hud (3/4 draw/arayüz), main (4/4 frame/girdi/başlatma)
  assets/     görseller, palette.json, manifest.json
  tools/art/  görsel üreten betikler
  NOTES.md    ajanlar arası istek ve soru panosu
  design/notlar.md  tasarımcı notları (NOTES.md içinden taşındı)
```

## Tipik akış
1. Sen `game/design/` altına fikrini kısaca yaz (ya da sohbette anlat).
2. "oyun-arastirmaci ile şu mekanik için benzer oyunları araştır" de; brief `game/research/` içine düşer.
3. "oyun-kodcu briefi uygula" de; eksik görseller `NOTES.md` içine "Sanatçıdan İstek" olarak yazılır.
4. "oyun-piksel-sanatci NOTES.md'deki istekleri üret" de; görseller `assets/` altında belirir.
5. Kodcu görselleri manifest üzerinden bağlar. Döngüyü yeni mekanik için tekrarla.

## İletişim kuralı
Ajanlar birbirini doğrudan çağırmaz; her şey dosyalar üzerinden akar. İstek ve sorular `NOTES.md` içinde şu başlıklarla tutulur: **Araştırmacıya Soru**, **Sanatçıdan İstek**.

## Testler nasıl çalışır (CI)
`.github/workflows/test.yml` her PR'da ve `main`'e push'ta çalışır (K70, toplam ≤ 10 dk):
- **mantik**: `smoke.js` ve `sim.js 3600 --turlar 8` (12 tohum, sim belirlenimli; tur süreleri hedefin ±%15 dışına çıkarsa ya da artmazsa kırmızı).
- **tarayici**: Playwright 1.63.0 + Chromium kurulur (önbellekli), `ui.js`, `play.js`, `play-sistemler.js --hafif`, `uzun-bellek.js --hafif`, `akis.js`. Hata olursa ekran görüntüleri artifact olarak yüklenir.
- **regres**: `regres.js` bilgi amaçlıdır (`continue-on-error`); fark görselleri `regres-fark` artifact'ı olarak yüklenir. Görsel değişiklik kasıtlıysa yerelde `--guncelle` ile temelleri yenile.
- Hiçbir test atlanmaz ya da devre dışı bırakılmaz; yerelde aynı komutlar çalışır (aşağıya bak). Playwright için yerelde `cd game && npm install --no-save playwright@1.63.0`.

## Oyunu çalıştırma ve test
- Oyun: `game/index.html` dosyasını tarayıcıda aç (derleme adımı yok).
- Duman testi: `node game/tools/test/smoke.js`
- Kayıt sürümü (`CONFIG.saveVersion`) artınca `tools/test/fixtures/` altına yeni sürümün örnek kaydını ekle; smoke.js hepsini yükleyip alanları ve bozuk kayıt dayanıklılığını denetler.
- Tarayıcı duman testi (masaüstü + mobil, 5 sekme, B penceresi, tarla tıklama, sürükleyerek ekim/hasat, Q toplama, Shift+Q toplu ekim, Shift+G arsa alma, Shift+F yardımcı alma, Shift+H tavuk alma, Shift+C inek alma, Shift+B kovan alma, Shift+O koyun alma, Shift+A ahır kurma, dokunmatik sürükleme, kare süresi, konsol hataları; Playwright gerekir): `node game/tools/test/ui.js` (ekran görüntüleri `tools/test/out/`, git dışı)
- Ekran görüntüsü regresyonu (T62): `node game/tools/test/regres.js` 69 ekranı üç çözünürlükte (masaüstü 1152x816, mobil 390x844, dar mobil 360x740) sabit saat ve rastgelelikle kaydeder: ana ekran, 8 sekme (Görevler dâhil), tohum harcama, başarım, sipariş, hava/festival, gün ışığı 4 evre, 4 mevsim, ayarlar, büyük yazı + yüksek kontrast + renk körü, çevrimdışı dönüş, uzun basış ipucu, gelişmiş binalar (yaz ve kış), olgun tarlalar. `design/ekran/regres/` temelleriyle karşılaştırır; fark eşiği ekran başına %2 (`LIMITS` ile ekrana özel), tablo `tools/test/out/regres-tablo.md`, fark görselleri `tools/test/out/regres-fark/`.
  - Güncelleme: görsel değişiklik kasıtlıysa `node game/tools/test/regres.js --guncelle`, sonra `git diff --stat design/ekran/regres` ile yalnız beklenen PNG'lerin değiştiğine bak ve temelleri PR'a ekle. Yeni ekran eklemek için `regres.js` içindeki `shot(...)` satırlarına bir etiket ekle (dar mobilde görünmesi için `NARROW` kümesine de).
  - Belirlenimlilik: `--tekrar` tüm ekranları iki kez üretip karelerin bire bir aynı olduğunu doğrular (sahte saat ve sabit tohum sayesinde).
  - Tüccar penceresi (T55, K59 sonrası) birleşince `shot("tuccar", ...)` eklenecek.
- Gerçek oyun regresyon testi (sahte saatle 8 dk tıklamalı oynanış: ilk çiftçi ≤ 240 sn, ≥ 100 hasat, kare süresi ≤ 25 ms, konsol hatası yok; ~30 sn): `node game/tools/test/play.js`
- Uzun oyun testi: `node game/tools/test/play-uzun.js` (sahte saatle 60 dk oyun, tıklama/alışveriş/sipariş, 30 dk çevrimdışı atlama, bir yeniden doğuş; NaN/negatif sayı, konsol hatası, çevrimdışı para kaybı, festival/hava/sipariş görülmesi, kare süresi denetlenir; ~1 dk).
- İlk 10 dakika ve yeniden doğuş sonrası akış testi: `node game/tools/test/akis.js` (sahte saat, ~20 sn; ilk satış <= 60 sn, ilk yardımcı <= 6 dk, ilk tarla <= 10 dk, doğuş sonrası >= 3 yeni hedef, hedefler arası boşluk <= 5 dk; kilometre taşı zamanlarını yazar)
- Denge simülasyonu: `node game/tools/balance/sim.js`
- Yaratık dengesi: `node game/tools/balance/boss.js` istek değeri, hero kirası ve çıkış aralığını ilerleme düzeylerine göre tablolar (CI'da çalışır).
- Tur süresi hedefi: `node game/tools/balance/sim.js 20000 --turlar 8` 12 tohumu paralel oynar, medyan süreleri `PRESTIGE.targets` ile karşılaştırır ("tur süreleri hedefte" ya da "HEDEF TUTMADI", çıkış kodu 1); tek tohum için `--tek`/`SEED=n`, tohum sayısı `SIMTOHUM`.
- Arz-talep: her ürünün yükü `state.supply` içinde tutulur (tau 480 sn, taban 0.35); sim satışları `saleValue` ile yapar, `MONO=1` doygunluğu görmezden gelir.
- Sim v8 (K69): gezgin tüccar modelli (gelir 20-40 dk aralık, 3 dk kalış): bot kalış boyunca teklif edilen ürünleri satmaz, hızlı yetişen ekinden istenirse onu diker, kâr eden (piyasa değerinin üstünde) teklifleri kazanç sırasına göre kabul eder; `TURTUCCAR` satırı kabul edilen teklif sayısını ve piyasa değerine göre fazlayı yazar; `NOTRADER=1` tüccarı, `NOTRADERCROP=1` yalnız ekin yönlendirmesini kapatır. Ölçüm: tüccar payı ~%0-1; bot depoyu her 2 sn boşalttığı için teklifler (varsayılan: açılmış ekinlerden, çoğu 3 dk'ya sığmayan miktar) karşılanamıyor. Sapma gerekçesi ve oyun tarafı öneri #231'de.
- Sim v7 (K53): meyve bahçesi, günlük görevler ve festival modelli; çıktıda "gelir payı" satırı (ekin, birleştirme, yumurta, balık, süt/peynir, sipariş, meyve, görev, festival ek geliri). Tek kaynak gelirin %35'ini aşarsa `UYARI` yazar (çok tohumlu modda tüm turların medyanı).
- Çok tohumlu tur dengesi (medyan, p10/p90; tek tohum kaotik): `bash game/tools/balance/turlar.sh [tur] [tohum]`
- Görselleri yeniden üret: `python3 game/tools/art/gen_assets.py` (Pillow gerekir)

## Ses tablosu (T90)
Tüm sesler `src/sound.js` içinde WebAudio ile sentezlenir. Efekt `SFX[ad]` tablosunda; `gap` (ms) aynı sesin tekrarını sınırlar, aynı anda en çok 6 efekt çalar (`SFX_MAX_VOICES`). Ana kazanç sıkıştırıcıdan geçer, müzik/ambiyans ve efekt ayrı yoldan kapanır (Ayarlar), sekme gizliyken tüm ses durur.

| Ses | Olay |
|---|---|
| harvest, sell, plant, buy | hasat, satış, ekim, satın alma (yardımcı, tarla) |
| order, quest, achievement, golden | sipariş teslimi, görev/öğretici adımı, başarım, Altın Başak |
| cast, bite, catch | balık: olta atma, kapma, yakalama |
| cluck, moo | yumurta/süt ve hayvana tıklama (tavuk, inek) |
| baa, buzz | yün ve bal (koyun tıklaması ve kırkım, kovan) |
| birth | yeni hayvan, yeniden doğuş |
| season | mevsim ve festival başlangıcı/bitişi |
| merchant, leave | gezgin tüccar geldi, ayrıldı |
| saturate | bir ürün "çok doygun" kademesine girdi |
| defense | önlem satın alındı |
| weather, clear | hava olayı başladı, bitti |
| photo | fotoğraf ve Çiftliğim kartı indirme |
| ask | yeniden doğuş onay penceresi açıldı |
| click | düğme ve pencere dokunuşu |
