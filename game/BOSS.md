# Yaratık ve Hero Mekaniği (tasarım)

Durum: sefer ile soru-cevap sonucu onaylandı (2026-10-27). Sayılar `src/data/boss.js` içindedir; burada yalnızca başlangıç değerleri yazılıdır.

## Özet
Denizden bir yaratık çıkar, çiftlikten mal ister. Zamanında teslim edilmezse çiftliğe saldırır. Oyun ilerleyince para karşılığı hero kiralanır ve yaratık kestirilir. Yaratık ölünce idle döngü biter, bir sonraki oturuma geçilir.

## Kurallar
- **Yalnızca çevrimiçi:** Çevrimdışıyken sayaç işlemez, yaratık saldıramaz (çıkış ertelenir).
- **Zamanlama:** İlk bildirim 3-5. dakikada ("denizde bir gölge..."), yaratık 10. dakikada ortaya çıkıp isteğini söyler. Her çıkışta aralık kısalır (çarpan 0,9), alt sınır 8 dk. Geri sayım ekranda sürekli görünür.
- **İstek:** Oyuncunun seviyesindeki (`ORDERS` açılma eşiği, `soldTotal`) mallardan karışık liste. Seviye üstü ürün istenmez. Miktar üretim hızına göre (tarla sayısı ve süre). Pencerede "Teslim et" düğmesi.
- **Eksik teslim:** Eldeki malın tamamı alınır, yaratık sinirlenir; ceza eksik oranıyla ölçeklenir.
- **Ceza (hazır değilse):** tarlaların 1/3'ü dağılır (az parayla onarılır); dağılanların 1/3'ü yok olur (normal fiyat + bekleme süresiyle yükseltme olarak geri alınır); hayvanların ~1/4'ü yenir (en az 1).
- **Hero:** Yaratığın ilk çıkışından 2-3 dk sonra (teslim süresi dolmadan) tüccar köye gelir, hero'dan bahseder, "Hero kirala" seçeneği açılır (Boss penceresinden de kiralanır). Kira para iledir, her kesimde ayrıca ödenir, fiyat her oturumda biraz artar.

## Oturum akışı
**Oturum 1 (kraken):** Yaratık iki kez saldırır.
1. Saldırı: hero birkaç darbe vurur, kraken geri çekilir ("kaçtı" bildirimi). Çiftlik hasar görür.
2. Saldırı: hero öldürür, kraken kaybolur, oturum biter.

**Oturum 2 (yengeç):** Savaşın izleri kalır: birkaç yapı yıkık, birkaç tarla yok. Hepsi para ve bekleme süresiyle yeniden alınır/yükseltilir. Yengeç ilk saldırıda eski hero'ya üstün gelir, hero kaçar; daha güçlü hero kiralama teklifi çıkar (kira daha yüksek). İkinci saldırıda yengeç ölür.

**Oturum 3:** yaratık henüz belirlenmedi. Her oturumda yaratık daha güçlü ve agresif (kısa aralık, büyük istek, ağır ceza).

## Yerleşim
Ekranın üstündeki boş alan deniz olur; yaratık oradan çıkar (kraken dokunaçla vurur). Hayvan ağılı ahıra bitişik yeniden konumlanır (kayıt uyumuna dikkat).

## Oturum geçişi (sefer kararı)
Oturum bitince çiftlik sıfırlanmaz, oyun devam eder. Yalnızca savaş izleri kalır: yıkık yapılar, yok olan tarlalar, yenen hayvanlar; hepsi para ve bekleme süresiyle yeniden alınır/yükseltilir. `state.boss.session` artar, yeni (daha güçlü) yaratık gelir.

## Savaş izleri (uygulandı: Boss 2 ve 3)
`state.boss.broken[tarlaIndeksi] = { t, left }`: t=1 dağılmış (tarla fiyatının %10'u ile onarılır), t=2 yok olmuş (normal fiyat, dokununca 60 sn yeniden kurulur), t=3 yeniden kuruluyor. Yıkık tarlaya ekilemez, ekici yardımcı onu atlar. Yeniden doğuşta temizlenir. Hayvanlar yenince sayı düşer; mevcut satın alma düğmeleriyle yeniden alınır.

## Hero savaşı (uygulandı: Boss 6)
Saldırı anında istek eksikse ve hero kiralıksa savaş olur (`tickBoss`). Oturum 1: 1. kesimde yaratık kaçar (hasar yarıya iner), tüccar hero'yu yeniden kiralatmaya gelir; 2. kesimde ölür. Oturum ≥2: önceki oturumdan kalan hero (seviye = o oturum) yaratığa yetmez, kaçar (tam ceza) ve daha güçlü hero teklifi çıkar (kira oturumla artar); güçlü hero tek kesimde öldürür. Ölünce `session` artar, yeni yaratık 10 dk sonra çıkar (aralık oturumla daha hızlı kısalır). Savaş izleri: en az 2 (ya da 1/6) tarla yok olur, sera/kovan seviyesi bir düşer, bir meyve ağacı gider, hayvanların ~%20'si yenir; hepsi mevcut satın alma ve onarım akışıyla geri alınır. Yalnızca bildirimler var, sahne Boss 7'de.

## Savaş sahnesi (uygulandı: Boss 7)
`drawBossScene` (boss.js) deniz şeridinde çizer: istek aşamasında yaratık denizde bekler; saldırı, kesim ve ölüm anlarında kısa bir animasyon oynar (saldırı: yaratık öne atılır, ekran kızarır; kesim: hero kılıç vurur, yaratık denize çekilir; eski hero yetmezse hero kaçar; ölümde yaratık silinir). Oturum bitince "Oturum N tamamlandı, yeni yaratık" şeridi 5 sn görünür. Animasyon yalnızca ekranda yaşar, kayda girmez. Görseller şimdilik kodla çizilen yer tutucudur; Boss 8'de Pixellab ile değişir.

## Denge (Boss 9)
`node game/tools/balance/boss.js` tablo verir. Bulgular: istek değeri ilerlemeyle büyür ama kira oransal daha yavaş artar; ileri aşamada kira istek değerinin ~%10-20'sidir, yani hero kiralamak teslim etmekten ucuzdur (amaç: para karşılığı döngüyü bitirmek). Erken aşamada (satış < 400) kira isteği aşar, ama hero ilk çıkıştan sonra gelir ve oyuncu o zamana kadar teslim edebilir. Aralık 12 dk'dan 8 dk'ya iner, oturum başına daha hızlı kısalır. Tuş sayıları `data/boss.js`'tedir.

## Uygulama adımları (her biri bir GitHub Issue)
1. **Zamanlayıcı + geri sayım + istek/teslim penceresi** (`state.boss`, kayıt v43). Ceza yok; zaman dolunca yaratık istek karşılanmışsa gider, karşılanmamışsa yalnızca bildirim verir.
2. **Ceza:** tarla dağılma/yok olma, hayvan yenmesi, eksik teslimde öfke.
3. **Onarım:** dağılan tarla onarımı, yok olanın yükseltme olarak geri alınması.
4. **Deniz ve yerleşim:** üst alan deniz, ağılı ahıra bitiştir.
5. **Tüccar ve hero kiralama:** tüccar zorunlu gelişi, kira, oturum başına zam.
6. **Hero savaşı:** 1. saldırıda geri çekilme, 2.de ölüm, oturum sonu, savaş izleri (yıkık yapı/yok tarla), güçlü hero teklifi.
7. **Savaş sahnesi/animasyonu** ve oturum geçişi ekranı.
8. **Görseller (Pixellab):** kraken (yapıldı, PR #397), yengeç, hero (iki seviye), deniz karoları. Günlük hak kıt, parça parça.
9. **Denge ve testler:** `sim.js` boss modeli, fixture, ui/play testleri.
