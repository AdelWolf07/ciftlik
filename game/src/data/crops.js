// Ürün verisi. Süreler saniye, fiyatlar para birimi. Denge ayarı buradan yapılır.
const CROPS = {
  carrot: { name: "Havuç", seedCost: 1, growSeconds: 5, sellPrice: 3, color: "#e67e22",
    seasonMult: { spring: 1.5, summer: 1, autumn: 1, winter: 0.5 } },
  tomato: { name: "Domates", seedCost: 5, growSeconds: 15, sellPrice: 12, color: "#e74c3c",
    seasonMult: { spring: 1, summer: 1.5, autumn: 0.75, winter: 0.25 } },
  potato: { name: "Patates", seedCost: 20, growSeconds: 40, sellPrice: 50, color: "#c9a66b",
    seasonMult: { spring: 1, summer: 0.75, autumn: 1.5, winter: 0.5 } },
};
const CROP_ORDER = ["carrot", "tomato", "potato"];
