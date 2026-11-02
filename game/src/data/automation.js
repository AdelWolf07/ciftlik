// Yardımcılar: her biri interval saniyede bir iş yapar. Çiftçi olgun tarlayı toplar (Ekici varsa ekimi Ekici yapar; yoksa Çiftçi yeniden eker),
// satıcı depoyu satar (saklananlar hariç), ekici boş tarlaya seçili ürünü eker.
const HELPERS = {
  farmer: { name: "Çiftçi", desc: "Olgun ürünü toplar (Ekici yoksa yeniden eker)", baseCost: 100, costGrowth: 1.7, interval: 6 },
  seller: { name: "Satıcı", desc: "Depoyu satar (saklananlar hariç)", baseCost: 400, costGrowth: 1.9, interval: 20 },
  fisher: { name: "Balıkçı", desc: "Gölde balık tutar", baseCost: 600, costGrowth: 1.9, interval: 25 },
  coord: { name: "Koordinatör", desc: "Sipariş, yem ve teslim yönetir", baseCost: 12000, costGrowth: 3, interval: 15 },
  planter: { name: "Ekici", desc: "Boş tarlaya seçili ürünü eker", baseCost: 250, costGrowth: 1.8, interval: 5 },
};
// Yardımcı davranış ayarları (state.settings içinde, kayıtlı); her ayarın ilk değeri varsayılandır.
const HELPER_SETTINGS = {
  plantMode: { values: ["best", "selected", "season"], names: ["En kârlı", "Seçili ürün", "Mevsimlik"], label: "Ekici modu" }, // varsayılan (ilk değer) "En kârlı": seçili ürün havuçta kalınca ekici ve çiftçi kaybettiriyordu
  harvestOrder: { values: ["first", "value"], names: ["Sırayla", "Değerli önce"], label: "Çiftçi sırası" }, // K64: olgun tarlalar arasında hangisi önce toplanır
  sellerOn: { values: [true, false], names: ["Açık", "Kapalı"], label: "Satıcı" }, // kapalıyken satıcı yardımcısı satış yapmaz (elle satış etkilenmez)
  sellMin: { values: [1, 10, 50], names: ["1+", "10+", "50+"], label: "Satıcı eşiği (depoda en az)" },
  feedFirst: { values: [false, true], names: ["Kapalı", "Açık"], label: "Kümes yem önceliği" },
  coordOn: { values: [true, false], names: ["Açık", "Kapalı"], label: "Koordinatör" }, // K38: kapalıyken koordinatör hiçbir şeye karışmaz
  coordFocus: { values: ["orders", "animals", "balanced"], names: ["Sipariş", "Hayvan", "Dengeli"], label: "Koordinatör önceliği" },
};
const BEST_CROP_RESERVE = 3; // "en kârlı" mod: parası en az bu kadar tohumluğa yetmiyorsa bir üst ürüne geçmez
const HELPER_ORDER = ["farmer", "seller", "planter", "fisher", "coord"];
const FARMER = HELPERS.farmer;

// Sera: seviye başına ürünlerin mevsim çarpanı en az floors[seviye-1] olur (1'den büyük çarpanlar değişmez).
const GREENHOUSE = {
  costs: [20000, 200000, 2000000],
  floors: [0.4, 0.6, 0.8],
};

// Yeniden doğuş: tüm tarlalar açıkken ve son doğuştan beri minSold kazanılmışken yapılır.
// Altın Tohum toplamı = floor(sqrt(toplam satış / divisor)); her tohum kalıcı +bonusPerSeed gelir.
// Altın Tohum harcama ağacı (kalıcı yükseltmeler, yeniden doğuşta kalır). costs[i] = (i+1). seviyenin tohum bedeli, values[i] = o seviyedeki etki.
// Toplam tohum (gelir çarpanı) harcamayla azalmaz; harcanabilir = toplam - harcanan.
// K63: ağaç 3 dal (ekin, hayvan, otomasyon) x 4 düğüm + dal dışı 2 temel güç. requires: bu güç en az 1 seviye alınmadan açılmaz.
const PERK_BRANCHES = [
  { id: "ekin", name: "Ekin", color: "#6aa84f" },
  { id: "hayvan", name: "Hayvan", color: "#ec7063" },
  { id: "otomasyon", name: "Otomasyon", color: "#5dade2" },
  { id: "temel", name: "Temel", color: "#e6c36a" },
];
const PERK_RESPEC = { feeRate: 0.2 }; // yeniden dağıtımda harcanan tohumun bu oranı (en az 1) kalıcı kaybolur, kalanı iade edilir
const PERKS = {
  plots: { name: "Geniş arazi", branch: 0, requires: null, costs: [2, 3, 5], values: [1, 2, 3], desc: (v) => `+${v} başlangıç tarlası` },
  golden: { name: "Altın göz", branch: 0, requires: "plots", costs: [4, 8], values: [0.25, 0.5], desc: (v) => `Altın Başak +%${Math.round(v * 100)} sık çıkar` },
  cropSell: { name: "Ekin pazarı", branch: 0, requires: "plots", costs: [4, 8, 12], values: [0.1, 0.2, 0.3], desc: (v) => `Ekin satış fiyatı +%${Math.round(v * 100)}` },
  weather: { name: "Hava kalkanı", branch: 0, requires: "golden", costs: [4], values: [0.25], desc: () => "Hava cezası -%25 (seraya ek)" },
  animalSpeed: { name: "Besi ustası", branch: 1, requires: null, costs: [3, 6, 10], values: [0.04, 0.08, 0.12], desc: (v) => `Tavuk ve inekler +%${Math.round(v * 100)} hızlı üretir` },
  animalSell: { name: "Çiftlik markası", branch: 1, requires: "animalSpeed", costs: [4, 8, 12], values: [0.02, 0.04, 0.06], desc: (v) => `Yumurta, süt ve balık fiyatı +%${Math.round(v * 100)}` },
  orders: { name: "Sipariş ustası", branch: 1, requires: "animalSpeed", costs: [4, 8], values: [0.4, 0.7], desc: (v) => `Sipariş -%${Math.round(v * 100)} sürede yenilenir, ödül +%${Math.round(v * 25)}` },
  fishLuck: { name: "Olta şansı", branch: 1, requires: "animalSell", costs: [4, 8], values: [0.25, 0.5], desc: (v) => `Nadir balık şansı +%${Math.round(v * 100)}` },
  startFarmer: { name: "Hazır çiftçi", branch: 2, requires: null, costs: [3, 9], values: [1, 3], desc: (v) => `Yeni turda ${v} çiftçiyle başla` },
  hands: { name: "Hızlı eller", branch: 2, requires: "startFarmer", costs: [5, 10, 15], values: [0.15, 0.3, 0.45], desc: (v) => `Yardımcılar +%${Math.round(v * 100)} hızlı` },
  offline: { name: "Uzun uyku", branch: 2, requires: "startFarmer", costs: [3, 6], values: [15, 30], desc: (v) => `Çevrimdışı depo +${v} dk` }, // dakika; toplam en çok CONFIG.maxOfflineCap
  discount: { name: "Yatırım indirimi", branch: 2, requires: "hands", costs: [3, 5, 8], values: [0.1, 0.2, 0.3], desc: (v) => `Yatırımlar -%${Math.round(v * 100)}` },
  startMoney: { name: "Başlangıç parası", branch: 3, requires: null, costs: [1, 2, 4, 7], values: [300, 3000, 30000, 300000], desc: (v) => `Yeni turda ${v} para ile başla` },
  gain: { name: "Bereket", branch: 3, requires: null, costs: [2, 3, 5, 8, 12], values: [0.1, 0.2, 0.3, 0.4, 0.5], desc: (v) => `Yeniden doğuş kazancı +%${Math.round(v * 100)}` },
};
const PERK_ORDER = ["plots", "golden", "cropSell", "weather", "animalSpeed", "animalSell", "orders", "fishLuck", "startFarmer", "hands", "offline", "discount", "startMoney", "gain"];

// Yeniden doğuş (K35): tur başına satış `sold` ise gereken en az minSold * tourGrowth^tur; kazanç = floor(sqrt(sold / divisor) * (1 + tourBonus * tur)).
// Tur arttıkça hem eşik hem tohum kazancı yükselir; Altın Tohum geliri hızlandırdığı için tur süreleri kısalır.
// K45: gelir çarpanı için etkin tohum = seed (knee'ye kadar), sonrası knee + (seed - knee)^softPow (azalan getiri; 8. turda çarpan ~x30'u geçmez).
const PRESTIGE = { minSold: 1750000, divisor: 20000, bonusPerSeed: 0.046, tourGrowth: 1.75, tourBonus: 0.25, knee: 150, softPow: 0.9,
  // K50: tur başına gereken satış = minSold * minSoldScale[tur]; tablo bittikten sonra son değer her tur tourGrowth katına çıkar
  minSoldScale: [1.07, 2.2, 4.2, 8.4, 20.5, 39, 64, 103],
  // K50: tur süresi hedefleri (dakika, çok tohumlu medyan; sim.js --turlar bunlara karşı denetler: her biri ±%15, monoton azalan, 8. tur 20-30 dk, çarpan <= maxMult)
  targets: [130, 82, 63, 53, 48, 43, 39, 36, 36, 36, 36, 35, 35, 34, 33], tolerance: 0.15, maxMult: 31 };

// Efsane Çiftlik (K71): 10. doğuştan sonra tüm Altın Tohum Efsane Mührüne dönüşür. Mühür gelir çarpanına kalıcı bonus verir (seal başına +%bonusPerSeal).
// Sıfırlanan: çiftlik, Altın Tohum, doğuş sayısı ve harcanan güçler. Kalan: mühür, yetenek, başarım, koleksiyon, istatistik, kayıtlar.
const LEGEND = { minCount: 10, seedsPerSeal: 400, bonusPerSeal: 0.25 };

// Tarla genişletme: başlangıçta startPlots tarla var, her satın alma bir tarla ekler.
const EXPANSION = {
  startPlots: 9,
  maxPlots: 16,
  baseCost: 150,
  costGrowth: 2.1,
};

// Koordinatör (K40): "Hayvan"/"Dengeli" önceliğinde satılmadan tutulan stok hedefi (yumurta, süt, her balık türü) ve balık stoğu düşükken balıkçı hız çarpanı
const COORD = { stock: { egg: 12, milk: 8, fish: 3, honey: 6, wool: 6 }, fisherBoost: 1.25, satSkip: 0.7, holdBelow: 0.7, holdCap: 2 }; // K76: satSkip: bu çarpanın altına düşecek ürün ekilmez; holdBelow: satıcı bu çarpanın altındaki ürünü bekletir (stok holdCap x kapasiteyi aşarsa satar)
