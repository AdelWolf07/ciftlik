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

// Ürün olmayan satılabilir şeyler (itemInfo bunlara da bakar)
const PRODUCE = {
  egg: { name: "Yumurta", sellPrice: 8, color: "#f3ead2" },
  sardine: { name: "Sardalya", sellPrice: 6, color: "#9fb4c7" },
  carp: { name: "Sazan", sellPrice: 18, color: "#c98a3a" },
  trout: { name: "Alabalık", sellPrice: 45, color: "#d9728a" },
  goldfish: { name: "Altın balık", sellPrice: 200, color: "#ffc107" },
  milk: { name: "Süt", sellPrice: 120, color: "#f5f5f5" }, // inek (BARN); görseli items.png'de goldfish'ten sonra
};

// Yumurta ve balık fiyatı satış toplamıyla büyür: çarpan = max(1, sqrt(toplam satış) / divisor).
// Böylece geç oyunda tavuk ve balık anlamsızlaşmaz (sim.js ile gelirin ~%5-15'i hedeflenir).
const PRODUCE_SCALE = { divisor: 140 };

// Altın Başak: rastgele bir ekili tarlada parlar; tıklayınca boostSeconds boyunca tüm büyüme x2.
const GOLDEN = { minGap: 60, maxGap: 120, lifetime: 15, boostSeconds: 30, boostMult: 2 };

// Balık tutma: oltayı at, rastgele bir süre sonra balık yemler, biteWindow saniye içinde çekersen tutarsın.
const FISHING = {
  waitMin: 2,
  waitMax: 6,
  biteWindow: 1.2,
  fish: [ // ağırlık: ne kadar büyükse o kadar sık çıkar
    { id: "sardine", weight: 60 },
    { id: "carp", weight: 30 },
    { id: "trout", weight: 9 },
    { id: "goldfish", weight: 1 },
  ],
};
