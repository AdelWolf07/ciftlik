# Arz-talep, ekonomi hızı ve Koordinatör: araştırma ve parametre önerisi

Kaynak: sefer'in isteği (ekonomi çok hızlı; aynı üründen çok satılırsa fiyat düşsün; Koordinatör planlı olsun ve arz-talebi izlesin). İlgili işler: K74 (#239), K75 (#240), K76 (#242). Mevcut durum: `farm.js` içinde `itemPrice` = taban fiyat × `marketMult` (rastgele dalgalanma 0,7-1,4, K24) × ürün primi; satış miktarı fiyatı etkilemiyor.

## 1. Tür örnekleri (genel bilgi, sayı vermiyorum)
- Ticaret oyunlarında (Patrician, Port Royale gibi) fiyat stoğa bağlıdır: çok satan fiyatı düşürür, beklenince toparlanır. Burada aynı fikir "doygunluk sayacı" ile uygulanır.
- Artımlı oyunlarda genel çözüm: her satış ürünün doygunluğunu artırır, zamanla üstel azalır; fiyat çarpanı yumuşak ve alt sınırlıdır. Böylece oyuncu cezalandırılmaz, çeşitlendirmeye yönlendirilir.

## 2. Model önerisi (K74)
Her ürün için `sat[id]` (yük, L ≥ 0).
- **Satışta:** her satılan birim L'yi `1 / kap[id]` artırır.
- **Zamanla toparlanma:** `L(t) = L0 · exp(-dt / tau)`, `tau` = 8 dk (yarı ömür ≈ 5,5 dk). Çevrimdışı: aynı formül, süre 30 dk tavanıyla (çevrimdışı satış yok, yalnızca toparlanma). Yeniden doğuşta sıfırlanır.
- **Fiyat çarpanı:** `f(L) = taban + (1 - taban) · exp(-L^1.5)`, `taban = 0,35`. Pazar dalgalanması ile çarpılır: `fiyat = sellPrice × marketMult × f(L) × prim`.
- **Toplu satış** (Hepsini sat, Satıcı): birim birim ilerlet; kapalı form: `n` birimin toplamı için sayaç başına döngü yeterli (n ≤ 500, performans sorun değil); sınır: tek satışta fiyat tabana inmez, `f` alt sınırı korunur.
- **Kapasite `kap[id]`:** ürünün bir tarlasının dakikadaki verimi × 8 tarla. Yani 8 tarla aynı ürünü sürekli satarsa denge fiyatı ≈ %59 (L = 1). Evrimleşmiş/işlenmiş ürünlerde (peynir, tarifler) kapasite küçük (taban kapasitenin 1/4'ü) çünkü birim fiyat yüksek; yumurta/süt hayvan sayısıyla ölçeklenir.
- **Ölçek:** kapasite tarla sayısı, çiftçi hızı ve "Pazar Tezgâhı" yükseltmesiyle büyür (`kap × (1 + 0,08 × Tezgâh seviyesi)`), aksi hâlde geç oyunda her şey tabana yapışır.

### Hedef davranış (sim ile ayarlanacak)
| Durum (16 tarla, sürekli satış) | Beklenen fiyat çarpanı |
|---|---|
| Tek ürün | ≈ 0,39 (taban yakını) |
| 2 ürün | ≈ 0,59 |
| 4 ürün | ≈ 0,81 |
| 8 ürün | ≈ 0,92 |
| Bekleyince | 5-10 dk içinde %90'a geri |

Hesap: L = (tarla sayısı / ürün sayısı) / 8; f = 0,35 + 0,65 · exp(-L^1,5).

## 3. Ekonomi hızı (K75)
- **Sıra önemli:** önce K74'ü birleştir; doygunluk zaten turları uzatır. Hedefleri K74'ten sonra yeniden kalibre et, yoksa çift yavaşlatma olur.
- **Önerilen yeni tur hedefleri** (şimdiki 100/60/45/38/34/31/28/26 dk yerine yaklaşık ×1,4): **140 / 85 / 63 / 53 / 48 / 43 / 39 / 36 dk**, ±%15. K74 sonrası sim bu değerin altında kalırsa çarpan gevşetilir.
- **İlk saat kilometre taşları** (`akis.js`): ilk satış ≤ 60 sn kalsın; ilk yardımcı 6 → **8 dk**, ilk tarla genişlemesi 10 → **14 dk**, ilk Yeniden Doğuş hedefi ≈ 140 dk.
- Ayar kolu sırası: (1) K74 doygunluk, (2) `PRESTIGE.targets` ve `minSoldScale`, (3) ürün primi (`CROP_PREMIUM.bonus`), (4) yardımcı maliyet büyümesi. Hızı fiyatları genel düşürmekle değil, doygunluk ve hedeflerle yavaşlat (oyuncuya "ceza" gibi görünmez).
- Sim'de gerçek oyuncu hızı: gerçek oynanış simdeki politikadan hızlı olabilir (tıklama, el ile satış). K75'te `play.js` 8 dk ölçümleri (hasat, para) önce/sonra kayda geçsin.

## 4. Koordinatör (K76)
`coordPlan` şu an yalnızca sipariş ihtiyacını (rezerv, ekilecek, üretilecek) hesaplıyor. Öneri, öncelik sırasıyla:
1. **Ekim kararı** `coordCrop`: sipariş açığı varsa onu ek; yoksa her ürün için `değer = verim × fiyat × f(L + planlanan arz) / (büyüme süresi / sezon çarpanı) − tohum`; en yüksek değeri seç. "Planlanan arz" = tarlada büyüyen aynı ürünler (yolda olan arz sayılır, böylece çeşitlenir).
2. **Satış kararı** (Satıcı ile birlikte): `f < 0,75` olan ürünü beklet (sipariş rezervi ve depo %90 doluluk istisna), `f ≥ 0,9` olanı sat; bekletme üst sınırı 10 dk; fazla stoğu tarife (birleştirme) yönlendir.
3. **Sipariş sırası:** kalan süre ve ödül/maliyet oranına göre; teslim edilemeyecek siparişi önceden "eksik: X" olarak işaretle.
4. **Plan özeti** (arayüz için veri): `state.coordLog` son 5 karar `{zaman, eylem, neden}`; örnek: "Havuç doygun (%62): domates ekiliyor", "Süt bekletiliyor: fiyat %68", "Sipariş #2 için 4 havuç ayrıldı". Tasarımcı bu alanı Yardımcı sekmesinde "Plan" olarak gösterir (T-işi açılacak).
5. Çevrimdışı: aynı karar mantığı `simulateOffline` içinde çalışır, sonuç özeti dönüş penceresinde.

## 5. Kabul ölçütleri (özet, issue'lara da yazıldı)
- Aynı ürünü art arda satınca birim fiyat düşer, beklenince toparlanır (smoke: L, f, toplu satış toplamı, çevrimdışı toparlanma, doğuş sıfırlama, kayıt göçü).
- Sim: tek ürün stratejisi çeşitli stratejiden en az %25 daha az kazanır; her tur hedefte; hiçbir kaynak payı > %30.
- Koordinatör açıkken, kapalıyken yapılan aynı oyunun gelirinden ≥ %10 fazladır (sim) ve plan nedenleri doludur.
- Hiçbir şey oyuncuya negatif sürpriz yaşatmaz: fiyat çarpanı arayüzde görünür (envanter öğesinde ↓ ve yüzde; T74 ile uyumlu).
