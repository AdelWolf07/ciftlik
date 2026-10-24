# Yerleşim planı (referans görsele göre)

Referans: üstten görünüşlü piksel çiftlik. Birebir kopya değil; düzen ilkeleri alınır, çizimler bizim paletimizle.
Tuval geniş düzende 384x272 (16 px ızgara = 24x17 kare), dikeyde 272xH. Oyun mantığı ve kayıt değişmez; yalnız koordinatlar, çizim ve düğme yerleri.

## 1. Şimdiki ekran ile referansın farkı
| Konu | Şimdi | Referans | Karar |
|---|---|---|---|
| Dünya | Tarlalar tek blok, sağda geniş menü paneli | Evin altında çitli parseller, taş patikalar, gölet ve ağaçlarla çevrili | Parsel + patika + çit düzeni |
| Bina | Depo, kümes, ahır sağ kolonda alt alta | Ev ve sera üstte, yapılar çevrede | Ev + sera üstte, kümes/ahır sağda |
| Pazar/sipariş | Pencere (O) | Sağ üstte meydan (çeşme, fener, çit) | Meydan: sipariş panosu ve satıcı tezgâhı dünyada |
| Para / mevsim | Sol üst para, sağ üst mevsim | Sağ üstte takvim kadranı, altında altın sayacı | Para sayacı mevsim kutusunun altına |
| Ürün seçimi | Sağ panelde liste | Altta hotbar (yuvalar) | 9 yuvalı hotbar |
| Depo / çanta | Metin satırları + pencere | Sağda 4 sütunlu envanter ızgarası | 4 sütunlu ızgara |
| Barlar | Yok | Solda su çubuğu, altta enerji çubuğu | Solda dikey "uyku deposu" (T37), altta büyüme-hızlandırıcı süresi |

## 2. Geniş düzen (384x272) yeni yerleşim
```
y0   +--------------------------------------------------------------+
     | para / yetenek puanı | hedef hapı |        mevsim kadranı      |
y34  +-------------------------------------------+------------------+
     | EV     SERA    DEPO |   MEYDAN (x232-380, y36-96)           |
y36  |  [ev]  [sera] [depo]|  çeşme, sipariş panosu, satıcı tezgâhı |
y88  |== taş patika (yatay, y88-96) ==============+------------------+
y96  | PARSEL A | patika | PARSEL B     | KÜMES  | ENVANTER IZGARASI |
     | 3x3      |        | 3x3 (7 tarla)| AHIR   | 4 sütun x 5 sıra  |
y216 | GÖLET + ağaçlar  | ağaçlar / çit |        | (x304-380)        |
y246 +--------------------------------------------------------------+
     | menü ikonları | HOTBAR 9 yuva | Hepsini sat/çöp | B | N ses  |
y272 +--------------------------------------------------------------+
```
Bölgeler (mantıksal px, ızgaraya oturur):
- **Üst şerit y0-34:** sol para ve yetenek puanı (şimdiki gibi), orta hedef hapı, sağ üst mevsim kadranı (x292-380) ve altında altın/para sayacı (referanstaki gibi sağ üst). Çevrimdışı depo çipi solda dikey şerite taşınır.
- **Ev + sera + depo (y36-84):** Ev dekor (48x48), sera seviyesine göre cam duvar çizilir (şimdiki sera katmanı), Depo binası etkileşimli, evin sağında.
- **Taş patika y88-96:** üstte yatay, parseller arasında dikey (x120-136). Yürüme hızı patikada aynı, sadece görsel.
- **Parsel A (x12-120, y104-212):** ilk 9 tarla, 3x3, tarla 32 px (2x ölçek), 4 px boşluk, çevresi çit. Satır furrow'lu toprak karosu.
- **Parsel B (x136-244, y104-212):** 7 genişleme tarlası (3x3 içinde sıra sıra açılır, kapalı kareler çitli boş toprak). Plot sayısı 9 → 16 mantığı aynı, yalnız `plotRect` yerleri değişir.
- **Kümes + ahır (x252-300, y100-200):** kümes üstte, ahır altta (gerçek 48x48 ahır sprite'ı; geçici BARN_BOX kalkar).
- **Gölet (x12-120, y216-244):** parsel altında, kenarında ağaç ve çalı; balıkçı figürü kıyıda.
- **Meydan (x232-380, y36-96):** tuğla zemin, ortada çeşme, iki fener, saksılı çiçek; sipariş panosu ve satıcı tezgâhı burada: panoya yaklaşıp E ya da dokunuşla Sipariş penceresi açılır (O kısayolu kalır). Satıcı figürü tezgâhta durur.
- **Envanter ızgarası (x304-380, y100-244):** 4 sütun x 5 sıra, 18 px yuva; ürün simgesi + adet. Dokununca Sakla/Sat mini menüsü. Depo penceresi (M) tam liste olarak kalır.
- **Hotbar (y246-270):** 9 yuva x 22 px, ortada; sayı tuşları 1-9 ile aynı. Seçili yuva çerçeveli, tohum fiyatı ve mevsim ok rozeti yuvanın altında. "Daha fazla" yuvası mevcut seçici panelini açılır pencere olarak gösterir (evrim ürünleri orada).
- **Sol dikey çubuk (x2-8, y100-210):** çevrimdışı depo doluluğu (T37 çipi buraya taşınır). Alt çubuk: büyüme hızlandırıcı süresi (varsa).
- **Alt köşeler:** solda menü ikonları (Birleştir, Yetenek, Yardımcı, Depo; 20 px), sağda Hepsini sat (çöp/çuval simgesi), Başarım, Ses.

## 2b. T38 (ahır/inek görünmüyor, etiketler yığılıyor) bu plana dahil
- Gerçek ahır sprite'ı (48x48) ve inekler kümesin altındaki otlakta (en çok 4 inek, tavuklar gibi zamandan hesaplanan gezinme); geçici `BARN_BOX` kalkar.
- Bina etiketleri yığılmaz: "DEPO / Ahır 15K / +Tavuk 300" üst üste yerine her binanın altında tek rozet; satın alma fiyatı yalnızca yetince ya da üzerine gelince/yaklaşınca görünür, ahırın ve kümesin alım düğmeleri bina yanında 20 px'lik küçük "+" rozeti olur (dokunma alanı 44 px).

## 3. Dikey düzen (272xH, mobil)
Üstten: HUD (para solda, mevsim sağda) → ev/sera şeridi → Parsel A (3x3) ve yanında dar patika → Parsel B → kümes/ahır/gölet satırı → hotbar (9 yuva, 28 px, dokunmaya uygun) → envanter ızgarası (8 sütun x 2 sıra) → menü ikonları. Meydan kaybolmaz: sipariş panosu ev şeridinin sağına küçülür. Ölçek k≈1,43 ile 11 px yazı tabanı geçerli.

## 4. Gereken yeni çizimler (hepsi gen_assets.py, palet içi)
Taş patika karosu (düz + köşe), çit (yatay, dikey, köşe), furrow'lu toprak karosu, tuğla meydan zemini, çeşme, fener, çiçek saksısı, çit-bitki (şimşir), ev (48x48), sera (48x40, seviye 1-3 cam), gerçek ahır (48x48), inek sprite'ı, üç mevsim ağacı çeşidi (zaten 3), meyveli çalı, uzun çimen tutamı, hotbar yuvası (normal/seçili), envanter yuvası, mevsim kadranı çerçevesi. Süt/peynir satırları (items.png) ve inek bu işle birlikte yapılır.

## 5. İş sırası (öneri) ve bağımlılıklar
1. **Y1 Sanat paketi** (tasarımcı): yukarıdaki karolar ve binalar; arka plan `buildBackground` önbelleği yeni karolarla.
2. **Y2 Dünya yerleşimi** (tasarımcı + kodcu desteği): `world.js` içinde `PLAY`, `PLOT`, `DEPO`, `COOP_BOX`, `BARN_BOX`, `POND`, `plotRect` (parsel A/B), yeni `PLAZA`, `ORDER_BOARD` kutuları; yürüme sınırları. Kodcudan beklenen: `worldTargets` ve yürüme çarpışması yeni kutularla uyumlu, `plotRect(state,i)` imzası aynı kalsın, kayıt etkilenmesin.
3. **Y3 HUD yeniden yerleşimi** (tasarımcı): para sağ üstte, mevsim kadranı, hedef hapı, sol çevrimdışı çubuğu; `HUD`/`UI` kutuları.
4. **Y4 Hotbar** (tasarımcı + kodcu): seçici `drawSelector`/`selectorRects` yerine yuva düzeni; sayı tuşları aynı; "daha fazla" penceresi mevcut seçiciyi kullanır.
5. **Y5 Envanter ızgarası ve alt düğmeler** (tasarımcı).
6. **Y6 Meydan ve sipariş panosu** (tasarımcı + kodcu): panoya yaklaşınca etkileşim, satıcı tezgâhı.
7. **Y7 Dikey düzen** ve mobil dokunma testleri (`tools/test/ui.js` hedef boyutları).
Her adım ayrı PR; her adımda masaüstü + 390x844 ekran görüntüsü ve ui.js testi. Oyun mantığına ve kayda dokunulmaz.

## 6. Riskler
- 384x272 tuvalde 32 px tarla, mevcut 48 px tarla çiziminden küçük: olgun parıltı ve ilerleme çubuğu yeniden ölçeklenmeli (mobilde dokunma alanı 44 CSS px kuralı pickButton ile korunur).
- Meydan ve envanter ızgarası sağ kolonu paylaşır; dikeyde sığmazsa meydan küçük pano simgesine iner.
- Yeni arka plan önbelleği mevsim başına 1 kez üretilir; maliyet şimdiki ile aynı.

## 7. Y2'de uygulanan koordinatlar (sağ panel Y4/Y5'e kadar yerinde olduğu için dünya 252 px genişlikte)
Dünya x 0-252, y 40-226. Üst sıra y46-94 (48x48): ev x4, sera x54 (alınınca; alınmadan çit-bitki ve saksı), depo x104, kümes x152, ahır x200; bina altı etiketi y94-105 (tek satır). Yatay taş patika y106-118, dikey patika x116-128. Parsel A: tarlalar x8/44/80 (3x3, 32 px), parsel B: x128/164/200, ilk tarla y118, adım 36 px; B'nin son sırasında yalnız ilk tarla, yanında gölet x164 y190 68x32. Tavuklar ve inekler patikada (y102-108) gezer: tavuklar kümesin altında, inekler ahırın altında. Sağ dış şerit x236-252 ağaçlar. Plan §2'deki meydan, envanter ızgarası ve hotbar için gereken genişlik (x300+) panel kalkınca Y4-Y6'da açılır.


## 5. T58 sonrası referans yakınlığı (çevre zenginliği)
Yan yana ekran: `design/ekran/t58-yan-yana.png` (solda referans, sağda oyun, ilkbahar). Mevsimler: `t58-ilkbahar/yaz/sonbahar/kis.png`.
| Öğe | Referans | Şimdi | Durum |
|---|---|---|---|
| Çim | Uzun çim, doku var | 3 ek çim karosu (benek düzeni) karışık döşenir, uzun çim ve çiçek serpiştirilir | Yakın |
| Ev önü / bina altı | Toprak yol, basamak, çiçek | Kapıdan taş patikaya toprak yol, basamak, iki yanda çiçek öbeği (sonbahar yaprak, kış kar) | Yakın |
| Gölet kenarı | Kamış, nilüfer | Kıyıda üç kamış, suda sallanan üç nilüfer (kışın nilüfer yok) | Yakın |
| Ağaç dipleri | Çalı, taş, çiçek | Sağ şeritte ağaç dibinde mevsimlik öbek: çiçek, kaya, yaprak yığını, kar yığını | Orta |
| Kapalı arsa | Boş çim | Çim varyasyonu + küçük süs (tıklanamaz; sıradaki arsada yalnız tabela) | Yakın |
| Genel tahmin | | **≈ %68-72** (önce %60-65); kalan fark: bina şeridinin yoğunluğu (yer yok), geniş açık çimenlik | |
