// Kümes: tavuklar depodaki havucu yer ve yumurta bırakır. Yumurta depoya girer ve satılır.
const COOP = {
  baseCost: 300,
  costGrowth: 1.6, // her yeni tavuk bir öncekinin 1.6 katı
  maxHens: 6,
  layInterval: 30, // bir tavuğun iki yumurtası arası (saniye)
  feed: "carrot", // her yumurta için 1 yem harcanır
  feedReserve: 3, // satış, tavuk başına bu kadar yem havucunu satmadan bırakır
};

// Ahır ve inek (K27): ahır büyük bir yatırımdır, inekler mısırla beslenir (1 mısır = milkPerFeed süt) ve süt bırakır. Süt peynire birleştirilir (RECIPES).
const BARN = {
  barnCost: 15000,
  cowBase: 1500,
  cowGrowth: 1.8, // her yeni inek bir öncekinin 1.8 katı
  maxCows: 4,
  milkInterval: 60, // bir ineğin iki sütü arası (saniye)
  feed: "corn",
  feedReserve: 2, // satış, inek başına bu kadar mısırı satmadan bırakır
  milkPerFeed: 4, // 1 mısır kaç süte yeter
};

// K66: arı kovanı (yem istemez; ilkbahar ve yaz bol bal verir, kışın durur) ve koyun ağılı (kelemle beslenir, kırkım mevsimine göre yün verir).
// rate: mevsim çarpanı (0 = durur). Kümes dolunca kümese, ahır dolunca ahıra tıklayınca satın alınır (core.js).
const HIVE = { cost: 6000, growth: 2.2, max: 3, interval: 200, rate: { spring: 1.5, summer: 1.5, autumn: 0.75, winter: 0 } };
const PEN = { cost: 30000, growth: 2.4, max: 3, interval: 260, feed: "cabbage", feedReserve: 2, woolPerFeed: 3, rate: { spring: 1.5, summer: 0.5, autumn: 1, winter: 0 } };

// Ürün olmayan satılabilir şeyler (itemInfo bunlara da bakar)
const PRODUCE = {
  egg: { name: "Yumurta", sellPrice: 8, color: "#f3ead2" },
  sardine: { name: "Sardalya", sellPrice: 6, color: "#9fb4c7" },
  carp: { name: "Sazan", sellPrice: 18, color: "#c98a3a" },
  trout: { name: "Alabalık", sellPrice: 45, color: "#d9728a" },
  goldfish: { name: "Altın balık", sellPrice: 200, color: "#ffc107" },
  milk: { name: "Süt", sellPrice: 52, color: "#f5f5f5" }, // inek (BARN); görseli items.png'de goldfish'ten sonra
  honey: { name: "Bal", sellPrice: 8, color: "#f2b632" }, // K66 kovan; görseli yok: renkli kare, ITEM_ROWS'ta sonda (PRODUCE_NEW)
  wool: { name: "Yün", sellPrice: 5, color: "#e8e0d0" }, // K66 koyun; görseli yok
};

// Yumurta ve balık fiyatı satış toplamıyla büyür: çarpan = max(1, sqrt(toplam satış) / divisor).
// Böylece geç oyunda tavuk ve balık anlamsızlaşmaz (sim.js ile gelirin ~%5-15'i hedeflenir).
const PRODUCE_NEW = ["honey", "wool"]; // items.png satır sırasını bozmamak için sprite sırasında sona alınır (overlay.js ITEM_ROWS)
const PRODUCE_SCALE = { divisor: 140 };

// Taze ürün primi (K57): ham ekinin satış fiyatı toplam satış from..full arasında (logaritmik) 1'den 1+bonus'a çıkar. Erken oyun etkilenmez;
// orta/geç oyunda ekim-hasat, birleştirme ve hayvan gelirinin gölgesinde kalmaz. Siparişler ve satış aynı fiyatı kullanır.
const CROP_PREMIUM = { from: 1.5e6, full: 1e8, bonus: 2.8 };

// Meyve bahçesi (K47): 4 ağaç yuvası; ağaç pahalıdır, grow saniyede olgunlaşır, sonra mevsim hızıyla her interval saniyede 1 meyve verir (sonsuz).
// Meyve fiyatı yumurta/balık gibi satış toplamıyla ölçeklenir. Yeniden doğuşta sıfırlanır. Görselleri henüz yok: renkli kare (T41).
const ORCHARD = {
  rate: { spring: 1, summer: 1.25, autumn: 1.5, winter: 0.35 },
  trees: [
    { id: "apple", name: "Elma ağacı", cost: 20000, grow: 900, interval: 108, fruit: "fruit_apple" },
    { id: "pear", name: "Armut ağacı", cost: 40000, grow: 1200, interval: 120, fruit: "fruit_pear" },
    { id: "cherry", name: "Kiraz ağacı", cost: 80000, grow: 1500, interval: 132, fruit: "fruit_cherry" },
    { id: "peach", name: "Şeftali ağacı", cost: 150000, grow: 1800, interval: 144, fruit: "fruit_peach" },
  ],
};
const FRUITS = {
  fruit_apple: { name: "Bahçe elması", sellPrice: 68, color: "#d9453b" },
  fruit_pear: { name: "Bahçe armudu", sellPrice: 90, color: "#b9c94a" },
  fruit_cherry: { name: "Kiraz", sellPrice: 130, color: "#a3142f" },
  fruit_peach: { name: "Şeftali", sellPrice: 180, color: "#f5a66b" },
};

// Altın Başak: rastgele bir ekili tarlada parlar; tıklayınca boostSeconds boyunca tüm büyüme x2.
const GOLDEN = { minGap: 60, maxGap: 120, lifetime: 15, boostSeconds: 30, boostMult: 2 };

// Balık tutma: oltayı at, rastgele bir süre sonra balık yemler, biteWindow saniye içinde çekersen tutarsın.
// K56: nadir balıklar mevsime, havaya ve yem seviyesine bağlıdır (seasons / weather / minBait); yem seviyesi (bait) nadir balıkların ağırlığını çarpar.
const FISHING = {
  waitMin: 2,
  waitMax: 6,
  biteWindow: 1.2,
  fish: [ // ağırlık: ne kadar büyükse o kadar sık çıkar
    { id: "sardine", weight: 60 },
    { id: "carp", weight: 30 },
    { id: "trout", weight: 9 },
    { id: "goldfish", weight: 1 },
    { id: "perch", weight: 14, rare: true, seasons: ["spring", "summer"] },
    { id: "pike", weight: 9, rare: true, seasons: ["autumn", "winter"] },
    { id: "salmon", weight: 7, rare: true, seasons: ["autumn"], minBait: 1 },
    { id: "eel", weight: 8, rare: true, weather: "rain" },
    { id: "koi", weight: 3, rare: true, seasons: ["summer"], minBait: 2 },
  ],
  // Yem seviyeleri (satın alınır, kalıcıdır): mult nadir balıkların ağırlık çarpanı
  bait: [
    { name: "Solucan", cost: 0, mult: 1 },
    { name: "Hamur yemi", cost: 8000, mult: 1.6 },
    { name: "Canlı yem", cost: 120000, mult: 2.6 },
    { name: "Altın yem", cost: 1500000, mult: 4 },
  ],
};
// Nadir balıklar (K56): fiyat satış toplamıyla ölçeklenir (yumurta/balık gibi). Görselleri henüz yok: renkli kare (tasarımcı işi).
const RARE_FISH = {
  perch: { name: "Levrek", sellPrice: 150, color: "#7fb2a6" },
  pike: { name: "Turna", sellPrice: 300, color: "#6b8e4e" },
  salmon: { name: "Somon", sellPrice: 600, color: "#f08a6b" },
  eel: { name: "Yılan balığı", sellPrice: 900, color: "#5c5c7a" },
  koi: { name: "Koi", sellPrice: 2600, color: "#ff7043" },
};
