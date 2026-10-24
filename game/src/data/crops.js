// Ürün verisi. Süreler saniye, fiyatlar para birimi. Denge ayarı buradan yapılır.
const CROPS = {
  carrot: { name: "Havuç", seedCost: 2, growSeconds: 12, sellPrice: 3, color: "#e67e22",
    seasonMult: { spring: 1.5, summer: 1, autumn: 1, winter: 0.5 } },
  tomato: { name: "Domates", seedCost: 10, growSeconds: 40, sellPrice: 22, color: "#e74c3c",
    seasonMult: { spring: 1, summer: 1.5, autumn: 0.75, winter: 0.25 } },
  potato: { name: "Patates", seedCost: 40, growSeconds: 90, sellPrice: 100, color: "#c9a66b",
    seasonMult: { spring: 1, summer: 0.75, autumn: 1.5, winter: 0.5 } },
};
// Mevsimlik ürünler: plantSeasons varsa yalnızca o mevsimlerde ekilebilir (büyüme sonra da sürer).
Object.assign(CROPS, {
  strawberry: { name: "Çilek", seedCost: 150, growSeconds: 180, sellPrice: 400, color: "#ff5c7a",
    plantSeasons: ["spring"], seasonMult: { spring: 2, summer: 1, autumn: 0.5, winter: 0.1 } },
  corn: { name: "Mısır", seedCost: 350, growSeconds: 300, sellPrice: 1000, color: "#f4d03f",
    plantSeasons: ["summer"], seasonMult: { spring: 1, summer: 2, autumn: 0.75, winter: 0.1 } },
  pumpkin: { name: "Kabak", seedCost: 1100, growSeconds: 480, sellPrice: 3100, color: "#e8731a",
    plantSeasons: ["autumn"], seasonMult: { spring: 0.5, summer: 1, autumn: 2, winter: 0.25 } },
  apple: { name: "Elma", seedCost: 3500, growSeconds: 900, sellPrice: 9500, color: "#c0392b",
    plantSeasons: ["spring", "autumn"], seasonMult: { spring: 1.5, summer: 1, autumn: 1.5, winter: 0.25 } },
});
// Sıra assets/manifest.json içindeki crops.rows ile aynı olmalı.
const CROP_ORDER = ["carrot", "tomato", "potato", "strawberry", "corn", "pumpkin", "apple"];
