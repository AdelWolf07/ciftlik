// Evrimleşmiş ürünler ve birleştirme tarifleri. Evrimleşmiş ürünler ekilmez, yalnızca depoda tutulur,
// daha pahalıya satılır ve başka tariflerde malzeme olabilir.
const EVOLVED = {
  fire_tomato: { name: "Ateş Domatesi", sellPrice: 160, color: "#ff4500" },
  golden_potato: { name: "Altın Patates", sellPrice: 4500, color: "#f4d03f" },
  sweet_apple: { name: "Şeker Elma", sellPrice: 40000, color: "#ff7b9c" },
  royal_pumpkin: { name: "Kral Kabağı", sellPrice: 26000, color: "#e8731a" },
};
// Sıra assets/manifest.json içindeki items.rows ile aynı olmalı.
const EVOLVED_ORDER = ["fire_tomato", "golden_potato", "sweet_apple", "royal_pumpkin"];

// inputs: malzeme -> adet (hem normal hem evrimleşmiş ürün olabilir), output: tek ürün
const RECIPES = [
  { output: "fire_tomato", inputs: { tomato: 2, carrot: 3 } },
  { output: "golden_potato", inputs: { potato: 2, corn: 1 } },
  { output: "sweet_apple", inputs: { strawberry: 2, apple: 1 } },
  { output: "royal_pumpkin", inputs: { pumpkin: 2, fire_tomato: 1 } },
];
