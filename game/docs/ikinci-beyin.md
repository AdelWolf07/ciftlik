# İkinci Beyin: Çiftlik Tasarım Notları ve Kod Haritası

Amaç: tasarım kararlarını ve hangi kodun ne işe yaradığını tek yerde toplamak. Ayrıntı için ilgili kaynak belgeye bakılır; burada yalnızca özet ve işaretçi vardır.

## 1. Kaynak belgeler
| Belge | İçerik |
|---|---|
| `game/ROADMAP.md` | Adım adım yol haritası ve günlük (K = kodcu, T = tasarımcı görevleri) |
| `game/NOTES.md` | Ajanlar arası pano, öneriler, Y3-Y6 yerleşim notları |
| `game/BOSS.md` | Yaratık (Kraken/Yengeç) ve hero mekaniği |
| `game/design/farm-tasarim.md` | Çekirdek fikir: mevsim, birleştirme, yetenek ağacı |
| `game/design/notlar.md` | Tasarımcı notları (T1-T115) |
| `game/design/yerlesim-plani.md` | Dünya yerleşimi (kopyası proje dosyalarında `tasarim/`) |
| `game/research/` | `arz-talep.md`, `gorev-listesi.md` (denetimler), `uzun-oyun-dengesi.md` |
| `game/tools/balance/README.md` | Denge simülasyonu |
| `CLAUDE.md`, `.claude/agents/` | Çalışma kuralları ve üç ajan (kodcu, piksel sanatçı, araştırmacı) |

## 2. Çekirdek tasarım (özet)
- Boşta (idle) çiftlik oyunu: ek, büyüt, hasat et, sat. Tarayıcıda açılır, derleme yok.
- 4 mevsim; ürünlerin mevsim çarpanı var. Çevrimdışı kazanç %30 verimle, depo 30-90 dk (1 dk altı kazanç yok).
- Birleştirme/evrim: ürünler tarifle evrimleşmiş ürüne dönüşür. Melezleme ile yeni ekin çıkar.
- Yetenek ağacı: 10 dal x 5 kademe. Altın Tohum ağacı doğuşla (prestij) açılır.
- Yeniden doğuş (prestij): 15 tur hedefi; 10. doğuştan sonra Efsane Çiftlik (mühür).
- Arz-talep: aynı ürünü çok satmak fiyatı düşürür, 8 dk'da toparlanır; sipariş panosu, gezgin tüccar, hava olayları ve önlemler.
- Yardımcılar: çiftçi, ekici, satıcı, balıkçı, Koordinatör (siparişi ve piyasayı planlar).
- Yaratık: denizden çıkar, mal ister; hazır değilse saldırır, hero kiralanır. Oturum 1 Kraken, oturum 2 Yengeç. Oturum bitince çiftlik sıfırlanmaz, yalnızca savaş izleri kalır. Yalnızca çevrimiçi işler.
- Karakterler oyunda 32 px (sefer kararı, Pixellab).

## 3. Kod haritası: hangi dosya ne için

### Arayüz ve pencereler
- `core.js` tuval, bildirimler, görseller, düzen sabitleri, giriş durumu
- `main.js` kare döngüsü, fare/dokunma/klavye, oyunun başlatılması (en son yüklenir)
- `hud.js` draw(), hava rozeti, hotbar, depo ızgarası, seçici
- `overlay.js` pencere çerçevesi, Birleştirme/Koleksiyon/Depo
- `overlay-farm.js` Yardımcı, Bahçe, Görevler, Çiftlik sekmeleri
- `overlay-skills.js` yetenek ağacı; `overlay-stats.js` istatistik; `overlay-guide.js` Rehber; `overlay-defense.js` Önlem
- `overlay-click.js` tıklama yönlendirme
- `defter.js` Çiftlik Defteri (günlük giriş, haftalık sezon); `tesis.js` işleme tesisleri sekmesi; `hybrid.js` melezleme penceresi
- `itemcard.js` ürün kartı; `goalchain.js` hedef zinciri arayüzü; `hints.js` ve `tutorial.js` ilk 10 dk ipucu/öğretici
- `a11y.js` klavye odağı ve erişilebilirlik; `format.js` büyük sayı biçimi

### Simülasyon ve oyun mantığı
- `farm.js` (en büyük dosya): ekme, büyüme, hasat, satış, arz-talep, siparişler, tüccar, hava, doğuş, yardımcılar, `tickBoss`/`deliverBoss`, hedef kontrolü
- `world.js` dünya yerleşimi, koordinatlar (tuval 384x272), yürüme sınırları
- `animals.js` hayvan tıklama ve mini kart
- `save.js` sürüm numaralı localStorage kaydı, göç, bozuk kayıt yedeği

### Dünya çizimi ve efektler
- `scene.js` arka plan, yardımcılar, hayvanlar, tarlalar, festival
- `fx.js` yüzen sayılar, çevrimdışı özet, HUD çipleri; `light.js` gün ışığı; `plaza.js` meydan ve piyasa göstergesi
- `trader.js` tüccar görseli ve teklif penceresi; `photo.js` fotoğraf modu ve "Çiftliğim" kartı
- `sound.js` WebAudio ses ve müzik (dosya yok); `perf.js` kare süresine göre efekt azaltma

### Yaratık (Kraken/Yengeç)
- `boss.js` geri sayım rozeti, istek penceresi, `drawBossScene` sahnesi; mantık `farm.js` içinde
- `data/boss.js` ayarlar; tasarım `BOSS.md`; denge tablosu `tools/balance/boss.js`

### Denge verisi (`src/data/`, kod değiştirmeden ayarlanır)
`config.js` (genel ayar, `saveVersion`), `crops.js`, `recipes.js`, `hybrids.js`, `seasons.js`, `weather.js`, `orders.js`, `automation.js`, `skills.js`, `upgrades.js`, `achievements.js`, `goals.js`, `coop.js`, `factory.js`, `metin.js` (TR/EN dil tablosu, `t(anahtar)`).

### Araçlar (`game/tools/`)
- `balance/sim.js` (tur süreleri, `--turlar 8`), `balance/boss.js`, `balance/turlar.sh`
- `test/smoke.js` hızlı; `ui.js`, `play.js`, `akis.js` Playwright; `play-sistemler.js`, `play-uzun.js`, `uzun-bellek.js`; `regres.js` görsel regresyon (bilgi amaçlı, `--guncelle`); `fixtures/` eski kayıt örnekleri
- `art/gen_assets.py` kodla üretilen görseller; `art/build_chars32.py` Pixellab karakterlerinden `assets/chars.png`; `art/pixellab/` kaynaklar (farmer, planter, seller, fisher, coord, trader, kraken, yengec)

## 4. Önemli kararlar ve kurallar
- Her kod değişikliği öncesi/sonrası: `node game/tools/test/smoke.js` ve `node game/tools/balance/sim.js 3600 --turlar 8`. Test atlanmaz.
- `CONFIG.saveVersion` artarsa `tools/test/fixtures/` altına yeni örnek kayıt eklenir.
- Tur hedefi (dk): 140/85/63/53/48/43/39/36; sim her turda ±%10 içinde kalmalı.
- Pixellab hakkı kıt (günlük); çiftçi dışındaki rollerin yürüme kareleri duruştan türetilmiş yer tutucu. Anahtar repoya yazılmaz.
- İş takibi GitHub Issues, PR gövdesinde `Closes #N`. Belge, PR ve yanıtlar Türkçe.
- Dosya sahipliği: aynı dosyada iki taraf çalışacaksa önce `NOTES.md` üzerinden haberleşilir; ajanlar birbirini doğrudan çağırmaz.

## 5. Açık konular
- Oturum 3 yaratığı belirlenmedi.
- Bekleyen: daha büyük deniz, depo 3 sıra, gölet kalkıp balıkçı iskeleden denizde balık tutsun; Kraken aşama kuralları (aşama 1 tüccar/hero yok, 2-3 hero savaşıp kaçar, 4 Kraken yenilir).
- Pixellab: kalan yürüme animasyonları, 2 hero seviyesi, deniz karoları.
