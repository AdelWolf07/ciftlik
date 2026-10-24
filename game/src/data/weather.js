// Hava olayları: yalnızca çevrimiçi oynarken, her 3-5 dk'da bir 45 sn sürer. Çevrimdışı oynamaz, kaydedilmez.
// mult: büyüme çarpanı. Olumsuz olaylar (mult < 1) sera seviyesi başına mitigation kadar hafifler (ceza = (1 - mult) * (1 - seviye * mitigation)).
const WEATHER = {
  minGap: 180,
  maxGap: 300,
  duration: 45,
  minStart: 480, // oyun saniyesi: ilk çiftçi alınmadan ve bu süre dolmadan olay başlamaz
  mitigation: 0.25,
  types: {
    rain: { name: "Yağmur", mult: 1.5, weight: 40 },
    drought: { name: "Kuraklık", mult: 0.6, weight: 30 },
    frost: { name: "Don", mult: 0.5, weight: 30, season: "winter" }, // yalnızca kışın
  },
};

// Pazar dalgalanması: her ürünün talep çarpanı MARKET.minMult-maxMult arasında, interval saniyede bir kayan yürüyüşle değişir (ortalama ~1).
// Satış fiyatı bu çarpanla çarpılır; saklamak ve doğru zamanda satmak anlamlı olur. Oturuma özeldir, kaydedilmez; çevrimdışıyken 1 sayılır. minSold: bu kadar satıştan önce pazar işlemez (ilk dakikalarda fiyat sabit).
const MARKET = { interval: 180, minMult: 0.7, maxMult: 1.4, step: 0.4, pull: 0.2, minSold: 6000, showHigh: 1.15, showLow: 0.85 };

// Hasat Festivali (K46): çevrimiçi her minGap-maxGap saniyede bir duration saniye sürer. Altın Başak sıklığı x goldenRate, satış x sellMult, siparişler orderMult kat ödül.
// Oturuma özeldir, kaydedilmez; çevrimdışıyken çıkmaz; hava olayı sürerken başlamaz, festival sürerken hava olayı başlamaz.
const FESTIVAL = { minGap: 1200, maxGap: 1500, duration: 180, goldenRate: 3, sellMult: 1.5, orderMult: 2 };
