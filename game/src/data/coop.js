// Kümes: tavuklar depodaki havucu yer ve yumurta bırakır. Yumurta depoya girer ve satılır.
const COOP = {
  baseCost: 120,
  costGrowth: 1.6, // her yeni tavuk bir öncekinin 1.6 katı
  maxHens: 6,
  layInterval: 30, // bir tavuğun iki yumurtası arası (saniye)
  feed: "carrot", // her yumurta için 1 yem harcanır
};

// Ürün olmayan satılabilir şeyler (itemInfo bunlara da bakar)
const PRODUCE = {
  egg: { name: "Yumurta", sellPrice: 8, color: "#f3ead2" },
};
