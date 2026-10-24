// Ürün verisi. Süreler saniye, fiyatlar para birimi. Denge ayarı buradan yapılır.
const CROPS = {
  carrot: { name: "Havuç", seedCost: 1, growSeconds: 5, sellPrice: 3, color: "#e67e22" },
  tomato: { name: "Domates", seedCost: 5, growSeconds: 15, sellPrice: 12, color: "#e74c3c" },
  potato: { name: "Patates", seedCost: 20, growSeconds: 40, sellPrice: 50, color: "#c9a66b" },
};
const CROP_ORDER = ["carrot", "tomato", "potato"];
