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
    drought: { name: "Kuraklık", mult: 0.6, weight: 30, defense: "well" },
    frost: { name: "Don", mult: 0.5, weight: 30, season: "winter", defense: "cover" }, // yalnızca kışın
    storm: { name: "Fırtına", mult: 0.7, weight: 20, defense: "scarecrow" }, // K62
    hail: { name: "Dolu", mult: 0.55, weight: 15, defense: "cover" },
  },
};
// K62: karşı önlemler (kayıtlı, state.defenses; yeniden doğuşta sıfırlanır). Her biri 2 seviye; ilgili olumsuz olayın cezasını seviye başına perLevel kadar azaltır
// (sera ve Altın Tohum azaltımıyla toplanır, en çok 1). Son seviyede ilgili olay ceza yerine küçük bonus verir (readyBonus). Ürün hiçbir zaman yok olmaz; çevrimdışıyken hava oynamaz.
const DEFENSES = {
  cover: { name: "Örtü", desc: "Don ve dolu cezasını azaltır", costs: [4000, 40000] },
  scarecrow: { name: "Korkuluk", desc: "Fırtına cezasını azaltır", costs: [6000, 60000] },
  well: { name: "Sulama kuyusu", desc: "Kuraklık cezasını azaltır", costs: [5000, 50000] },
};
const DEFENSE_ORDER = ["cover", "scarecrow", "well"];
const DEFENSE = { perLevel: 0.4, readyBonus: 1.1 };

// Pazar dalgalanması: her ürünün talep çarpanı MARKET.minMult-maxMult arasında, interval saniyede bir kayan yürüyüşle değişir (ortalama ~1).
// Satış fiyatı bu çarpanla çarpılır; saklamak ve doğru zamanda satmak anlamlı olur. Oturuma özeldir, kaydedilmez; çevrimdışıyken 1 sayılır. minSold: bu kadar satıştan önce pazar işlemez (ilk dakikalarda fiyat sabit).
// K74: arz-talep dengesi. Her ürünün bir doygunluk yükü L vardır (state.supply); her satılan adet L'yi 1/kapasite artırır, zamanla L *= exp(-dt/tau) ile boşalır.
// Fiyat çarpanı f(L) = floor + (1-floor) * exp(-L^1.5): taze piyasa x1, aynı ürünü sürekli satmak floor'a yaklaşır, çeşitli ürün satmak kârlıdır.
// Kapasite = tarla sayısı (en az minPlots) x tarla başına dakikalık verim (60/büyüme süresi) x minutes dk; evrimleşmiş ürünlerde evolvedCap katı; ekin olmayanlarda (yumurta, süt, meyve, balık) tarla başına otherPerPlot adet.
// Tek ürünle 4 dk'lık üretim kapasiteye eşit, tau 8 dk: tek ürün ~x0,39, 2 ürün ~x0,59, 4 ürün ~x0,82, 8 ürün ~x0,92 (araştırma: research/arz-talep.md).
const SUPPLY = { seedCover: 1.0, minutes: 4, tau: 480, floor: 0.40, evolvedCap: 0.25, minPlots: 9, otherPerPlot: 6 };
const MARKET = { interval: 180, minMult: 0.7, maxMult: 1.4, step: 0.4, pull: 0.2, minSold: 6000, showHigh: 1.15, showLow: 0.85 };

// Hasat Festivali (K46): çevrimiçi her minGap-maxGap saniyede bir duration saniye sürer. Altın Başak sıklığı x goldenRate, satış x sellMult, siparişler orderMult kat ödül.
// Oturuma özeldir, kaydedilmez; çevrimdışıyken çıkmaz; hava olayı sürerken başlamaz, festival sürerken hava olayı başlamaz.
const FESTIVAL = { minGap: 1200, maxGap: 1500, duration: 180, goldenRate: 3, sellMult: 1.5, orderMult: 2 };
