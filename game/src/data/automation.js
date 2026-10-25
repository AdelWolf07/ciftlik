// Yardımcılar: her biri interval saniyede bir iş yapar. Çiftçi olgun tarlayı toplayıp yeniden eker,
// satıcı depoyu satar (saklananlar hariç), ekici boş tarlaya seçili ürünü eker.
const HELPERS = {
  farmer: { name: "Çiftçi", desc: "Toplar ve yeniden eker", baseCost: 100, costGrowth: 1.7, interval: 6 },
  seller: { name: "Satıcı", desc: "Depoyu satar (saklananlar hariç)", baseCost: 400, costGrowth: 1.9, interval: 20 },
  fisher: { name: "Balıkçı", desc: "Gölde balık tutar", baseCost: 600, costGrowth: 1.9, interval: 25 },
  coord: { name: "Koordinatör", desc: "Sipariş, yem ve teslim yönetir", baseCost: 12000, costGrowth: 3, interval: 15 },
  planter: { name: "Ekici", desc: "Boş tarlaya seçili ürünü eker", baseCost: 250, costGrowth: 1.8, interval: 5 },
};
// Yardımcı davranış ayarları (state.settings içinde, kayıtlı); her ayarın ilk değeri varsayılandır.
const HELPER_SETTINGS = {
  plantMode: { values: ["best", "selected", "season"], names: ["En kârlı", "Seçili ürün", "Mevsimlik"], label: "Ekici modu" }, // varsayılan (ilk değer) "En kârlı": seçili ürün havuçta kalınca ekici ve çiftçi kaybettiriyordu
  harvestOrder: { values: ["first", "value"], names: ["Sırayla", "Değerli önce"], label: "Çiftçi sırası" }, // K64: olgun tarlalar arasında hangisi önce toplanır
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
const PERKS = {
  startMoney: { name: "Başlangıç parası", costs: [1, 2, 4, 7], values: [300, 3000, 30000, 300000], desc: (v) => `Yeni turda ${v} para ile başla` },
  startFarmer: { name: "Hazır çiftçi", costs: [3, 9], values: [1, 3], desc: (v) => `Yeni turda ${v} çiftçiyle başla` },
  offline: { name: "Uzun uyku", costs: [3, 6], values: [15, 30], desc: (v) => `Çevrimdışı depo +${v} dk` }, // dakika; toplam en çok CONFIG.maxOfflineCap
  weather: { name: "Hava kalkanı", costs: [4], values: [0.25], desc: () => "Hava cezası -%25 (seraya ek)" },
  plots: { name: "Geniş arazi", costs: [2, 3, 5], values: [1, 2, 3], desc: (v) => `+${v} başlangıç tarlası` },
  discount: { name: "Yatırım indirimi", costs: [3, 5, 8], values: [0.1, 0.2, 0.3], desc: (v) => `Yatırımlar -%${Math.round(v * 100)}` },
  orders: { name: "Sipariş ustası", costs: [4, 8], values: [0.4, 0.7], desc: (v) => `Sipariş -%${Math.round(v * 100)} sürede yenilenir, ödül +%${Math.round(v * 25)}` },
  golden: { name: "Altın göz", costs: [4, 8], values: [0.25, 0.5], desc: (v) => `Altın Başak +%${Math.round(v * 100)} sık çıkar` },
  hands: { name: "Hızlı eller", costs: [5, 10, 15], values: [0.1, 0.2, 0.3], desc: (v) => `Yardımcılar +%${Math.round(v * 100)} hızlı` },
  gain: { name: "Bereket", costs: [2, 3, 5, 8, 12], values: [0.1, 0.2, 0.3, 0.4, 0.5], desc: (v) => `Yeniden doğuş kazancı +%${Math.round(v * 100)}` },
};
const PERK_ORDER = ["startMoney", "startFarmer", "plots", "gain", "discount", "offline", "weather", "orders", "golden", "hands"];

// Yeniden doğuş (K35): tur başına satış `sold` ise gereken en az minSold * tourGrowth^tur; kazanç = floor(sqrt(sold / divisor) * (1 + tourBonus * tur)).
// Tur arttıkça hem eşik hem tohum kazancı yükselir; Altın Tohum geliri hızlandırdığı için tur süreleri kısalır.
// K45: gelir çarpanı için etkin tohum = seed (knee'ye kadar), sonrası knee + (seed - knee)^softPow (azalan getiri; 8. turda çarpan ~x30'u geçmez).
const PRESTIGE = { minSold: 1750000, divisor: 20000, bonusPerSeed: 0.04, tourGrowth: 1.75, tourBonus: 0.25, knee: 150, softPow: 0.9,
  // K50: tur başına gereken satış = minSold * minSoldScale[tur]; tablo bittikten sonra son değer her tur tourGrowth katına çıkar
  minSoldScale: [1, 2.6, 4.5, 9.5, 22, 42, 70, 100],
  // K50: tur süresi hedefleri (dakika, çok tohumlu medyan; sim.js --turlar bunlara karşı denetler: her biri ±%15, monoton azalan, 8. tur 20-30 dk, çarpan <= maxMult)
  targets: [140, 85, 63, 53, 48, 43, 39, 36], tolerance: 0.15, maxMult: 30 };

// Tarla genişletme: başlangıçta startPlots tarla var, her satın alma bir tarla ekler.
const EXPANSION = {
  startPlots: 9,
  maxPlots: 16,
  baseCost: 150,
  costGrowth: 2.1,
};

// Koordinatör (K40): "Hayvan"/"Dengeli" önceliğinde satılmadan tutulan stok hedefi (yumurta, süt, her balık türü) ve balık stoğu düşükken balıkçı hız çarpanı
const COORD = { stock: { egg: 12, milk: 8, fish: 3 }, fisherBoost: 1.25, satSkip: 0.7, holdBelow: 0.7, holdCap: 2 }; // K76: satSkip: bu çarpanın altına düşecek ürün ekilmez; holdBelow: satıcı bu çarpanın altındaki ürünü bekletir (stok holdCap x kapasiteyi aşarsa satar)
