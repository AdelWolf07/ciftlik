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
// Yeni ürünler (K26): görselleri gelene kadar (T26) geçici renkli karelerle çizilir.
Object.assign(CROPS, {
  cabbage: { name: "Lahana", seedCost: 25, growSeconds: 75, sellPrice: 52, color: "#8bc34a",
    plantSeasons: ["autumn", "winter"], seasonMult: { spring: 0.5, summer: 0.25, autumn: 1.25, winter: 0.75 } },
  pepper: { name: "Biber", seedCost: 110, growSeconds: 150, sellPrice: 260, color: "#d84315",
    plantSeasons: ["spring", "summer"], seasonMult: { spring: 1.5, summer: 1.5, autumn: 0.5, winter: 0.1 } },
  melon: { name: "Karpuz", seedCost: 700, growSeconds: 400, sellPrice: 1800, color: "#66bb6a",
    plantSeasons: ["summer"], seasonMult: { spring: 1, summer: 2, autumn: 0.5, winter: 0.1 } },
  grape: { name: "Üzüm", seedCost: 2000, growSeconds: 600, sellPrice: 5000, color: "#7b1fa2",
    plantSeasons: ["autumn"], seasonMult: { spring: 0.5, summer: 1, autumn: 2, winter: 0.25 } },
});
// Yeniden doğuşa bağlı geç oyun ürünleri (K60): unlockRebirth kadar doğuştan sonra ekilebilir (state.prestige.count; kayıtta ayrı bayrak yok).
// Görselleri henüz yok: renkli kare (tasarımcı işi; crops.png satır 11-13).
Object.assign(CROPS, {
  lavender: { name: "Lavanta", seedCost: 5000, growSeconds: 1200, sellPrice: 15000, color: "#9575cd", unlockRebirth: 2,
    plantSeasons: ["spring", "summer"], seasonMult: { spring: 1.5, summer: 1.75, autumn: 0.5, winter: 0.1 } },
  saffron: { name: "Safran", seedCost: 13000, growSeconds: 1800, sellPrice: 38000, color: "#ef6c00", unlockRebirth: 4,
    plantSeasons: ["autumn", "winter"], seasonMult: { spring: 0.5, summer: 0.5, autumn: 2, winter: 1 } },
  dragonfruit: { name: "Ejder Meyvesi", seedCost: 35000, growSeconds: 2700, sellPrice: 100000, color: "#e91e63", unlockRebirth: 6,
    plantSeasons: ["summer"], seasonMult: { spring: 1, summer: 2.25, autumn: 0.75, winter: 0.1 } },
});
// Sıra assets/manifest.json içindeki crops.rows ile aynı olmalı (yeni 4 ürün satır 7-10; görseller T26'da eklenir; doğuş ürünleri 11-13).
const CROP_ORDER = ["carrot", "tomato", "potato", "strawberry", "corn", "pumpkin", "apple", "cabbage", "pepper", "melon", "grape", "lavender", "saffron", "dragonfruit"];
