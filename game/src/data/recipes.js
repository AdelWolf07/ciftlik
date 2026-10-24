// Evrimleşmiş ürünler ve birleştirme tarifleri. Evrimleşmiş ürünler depoda tutulur, daha pahalıya satılır, başka tariflerde malzeme olabilir
// ve (aşağıdaki EVOLVED_CROPS ile) tohum olarak kendilerinden 1 adet harcanarak ekilebilir.
const EVOLVED = {
  fire_tomato: { name: "Ateş Domatesi", sellPrice: 160, color: "#ff4500" },
  golden_potato: { name: "Altın Patates", sellPrice: 4500, color: "#f4d03f" },
  sweet_apple: { name: "Şeker Elma", sellPrice: 40000, color: "#ff7b9c" },
  royal_pumpkin: { name: "Kral Kabağı", sellPrice: 26000, color: "#e8731a" },
};
// Sıra assets/manifest.json içindeki items.rows ile aynı olmalı.
const EVOLVED_ORDER = ["fire_tomato", "golden_potato", "sweet_apple", "royal_pumpkin"];

// Ekilebilen evrimleşmişler: tohum = depodan 1 adet kendisi, ekin 2 adet verir (net +1), temel ürününden daha yavaş büyür.
// Görsel olarak temel ürünün sprite'ı kullanılır. base: temel ürün, slow: büyüme süresi çarpanı.
const EVOLVED_CROPS = {};
for (const [id, base, slow] of [["fire_tomato", "tomato", 3], ["golden_potato", "potato", 3], ["sweet_apple", "apple", 2], ["royal_pumpkin", "pumpkin", 2]]) {
  const b = CROPS[base];
  EVOLVED_CROPS[id] = { base, name: EVOLVED[id].name, color: EVOLVED[id].color, growSeconds: b.growSeconds * slow, seasonMult: b.seasonMult, plantSeasons: b.plantSeasons, yield: 2, evolved: true };
}
// Seçilebilen ekin sırası: önce normal ürünler, sonra evrimleşmişler (arayüz bunu kullanır)
const SELECTABLE_CROPS = CROP_ORDER.concat(EVOLVED_ORDER);

// inputs: malzeme -> adet (hem normal hem evrimleşmiş ürün olabilir), output: tek ürün
const RECIPES = [
  { output: "fire_tomato", inputs: { tomato: 2, carrot: 3 } },
  { output: "golden_potato", inputs: { potato: 2, corn: 1 } },
  { output: "sweet_apple", inputs: { strawberry: 2, apple: 1 } },
  { output: "royal_pumpkin", inputs: { pumpkin: 2, fire_tomato: 1 } },
];
