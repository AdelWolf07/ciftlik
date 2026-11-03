// Evrimleşmiş ürünler ve birleştirme tarifleri. Evrimleşmiş ürünler depoda tutulur, daha pahalıya satılır, başka tariflerde malzeme olabilir
// ve (aşağıdaki EVOLVED_CROPS ile) tohum olarak kendilerinden 1 adet harcanarak ekilebilir.
const EVOLVED = {
  fire_tomato: { name: "Ateş Domatesi", sellPrice: 160, color: "#ff4500" },
  golden_potato: { name: "Altın Patates", sellPrice: 4500, color: "#f4d03f" },
  sweet_apple: { name: "Şeker Elma", sellPrice: 40000, color: "#ff7b9c" },
  royal_pumpkin: { name: "Kral Kabağı", sellPrice: 26000, color: "#e8731a" },
  // K26: yeni tarif ürünleri (ekilemez, yalnızca satılır ya da başka tarife girer). Görselleri T26'da items.png sonuna eklenir.
  pickle: { name: "Lahana Turşusu", sellPrice: 800, color: "#9ccc65" },
  hot_sauce: { name: "Acı Sos", sellPrice: 2400, color: "#b71c1c" },
  meze: { name: "Meze Tabağı", sellPrice: 2700, color: "#ff8f00" },
  melon_juice: { name: "Karpuz Suyu", sellPrice: 17000, color: "#f06292" },
  feast: { name: "Büyük Şölen", sellPrice: 22000, color: "#ffb300" },
  wine: { name: "Şarap", sellPrice: 100000, color: "#4a148c" },
  cheese: { name: "Peynir", sellPrice: 950, color: "#ffd54f", scaled: true }, // süt gibi satış toplamına göre ölçeklenir (itemPrice)
  // K60: doğuşa bağlı ürünlerin tarifleri (fiyatlar malzeme değerinin 2.5-5 katı)
  lavender_tea: { name: "Lavanta Çayı", sellPrice: 90000, color: "#b39ddb" },
  saffron_rice: { name: "Safranlı Pilav", sellPrice: 110000, color: "#ffb300" },
  lavender_wine: { name: "Lavanta Şarabı", sellPrice: 340000, color: "#6a1b9a" },
  royal_banquet: { name: "Kraliyet Ziyafeti", sellPrice: 420000, color: "#d4af37" },
  dragon_sorbet: { name: "Ejder Şerbeti", sellPrice: 320000, color: "#f06292" },
  // K56: balık tarifleri (satış toplamıyla ölçeklenir). Görselleri henüz yok: renkli kare; ITEM_ROWS'ta sonda.
  fish_soup: { name: "Balık Çorbası", sellPrice: 900, color: "#e0a458", scaled: true },
  smoked_fish: { name: "Füme Balık", sellPrice: 2100, color: "#a1633a", scaled: true },
  // K66: bal ve yün zincirleri (satış toplamıyla ölçeklenir). Görselleri henüz yok: renkli kare; ITEM_ROWS'ta sonda.
  honey_cake: { name: "Bal Keki", sellPrice: 105, color: "#e0a030", scaled: true },
  mead: { name: "Hidromel", sellPrice: 170, color: "#c77d1a", scaled: true },
  wool_basket: { name: "Yün Sepet", sellPrice: 72, color: "#c9b99a", scaled: true },
  wool_cloak: { name: "Yün Pelerin", sellPrice: 125, color: "#8d6e63", scaled: true },
  // Günlük giriş ödülü tarifleri (daily: true): yalnızca Defter'deki giriş serisiyle açılır (DAILY.recipes), başka yoldan alınmaz. Görseli yok: renkli kare; ITEM_ROWS'ta sonda.
  village_soup: { name: "Köy Çorbası", sellPrice: 460, color: "#d2691e" },
  corn_bread: { name: "Mısır Ekmeği", sellPrice: 6200, color: "#e6b422" },
};
// Sıra assets/manifest.json içindeki items.rows ile aynı olmalı.
const EVOLVED_ORDER = ["fire_tomato", "golden_potato", "sweet_apple", "royal_pumpkin", "pickle", "hot_sauce", "meze", "melon_juice", "feast", "wine", "cheese", "fish_soup", "smoked_fish", "lavender_tea", "saffron_rice", "lavender_wine", "royal_banquet", "dragon_sorbet", "honey_cake", "mead", "wool_basket", "wool_cloak", "village_soup", "corn_bread"];

// Ekilebilen evrimleşmişler: tohum = depodan 1 adet kendisi, ekin 2 adet verir (net +1), temel ürününden daha yavaş büyür.
// Görsel olarak temel ürünün sprite'ı kullanılır. base: temel ürün, slow: büyüme süresi çarpanı.
const EVOLVED_CROPS = {};
for (const [id, base, slow] of [["fire_tomato", "tomato", 3], ["golden_potato", "potato", 3], ["sweet_apple", "apple", 2], ["royal_pumpkin", "pumpkin", 2]]) {
  const b = CROPS[base];
  EVOLVED_CROPS[id] = { base, name: EVOLVED[id].name, color: EVOLVED[id].color, growSeconds: b.growSeconds * slow, seasonMult: b.seasonMult, plantSeasons: b.plantSeasons, yield: 2, evolved: true };
}
// Seçilebilen ekin sırası: önce normal ürünler, sonra evrimleşmişler (arayüz bunu kullanır)
const SELECTABLE_CROPS = CROP_ORDER.concat(Object.keys(EVOLVED_CROPS)); // yalnızca ekilebilen evrimleşmişler

// inputs: malzeme -> adet (hem normal hem evrimleşmiş ürün olabilir), output: tek ürün
const RECIPES = [
  { output: "fire_tomato", inputs: { tomato: 2, carrot: 3 } },
  { output: "golden_potato", inputs: { potato: 2, corn: 1 } },
  { output: "sweet_apple", inputs: { strawberry: 2, apple: 1 } },
  { output: "royal_pumpkin", inputs: { pumpkin: 2, fire_tomato: 1 } },
  { output: "pickle", inputs: { cabbage: 3, carrot: 5 } },
  { output: "hot_sauce", inputs: { pepper: 2, fire_tomato: 1 } },
  { output: "meze", inputs: { pepper: 2, cabbage: 2, potato: 1 } }, // 3 çeşit malzeme
  { output: "melon_juice", inputs: { melon: 2, strawberry: 2 } },
  { output: "feast", inputs: { pumpkin: 1, corn: 1, melon: 1 } }, // 3 çeşit malzeme
  { output: "wine", inputs: { grape: 3, apple: 1 } },
  { output: "cheese", inputs: { milk: 4 } },
  { output: "fish_soup", inputs: { sardine: 8, carp: 3, potato: 2 } },
  { output: "smoked_fish", inputs: { trout: 2, salmon: 1 } },
  { output: "honey_cake", inputs: { honey: 3, egg: 2 } },
  { output: "mead", inputs: { honey: 6, carrot: 5 } },
  { output: "wool_basket", inputs: { wool: 3, carrot: 4 } },
  { output: "wool_cloak", inputs: { wool: 5, honey: 2 } },
  { output: "lavender_tea", inputs: { lavender: 2, melon: 1 } },
  { output: "saffron_rice", inputs: { saffron: 1, corn: 2, pepper: 1 } },
  { output: "lavender_wine", inputs: { wine: 1, lavender: 2 } },
  { output: "royal_banquet", inputs: { feast: 1, wine: 1, saffron: 1 } },
  { output: "dragon_sorbet", inputs: { dragonfruit: 1, melon_juice: 1, strawberry: 2 } },
  { output: "village_soup", inputs: { potato: 1, carrot: 3, tomato: 2 }, daily: true }, // giriş serisi 3. gün
  { output: "corn_bread", inputs: { corn: 2, egg: 6 }, daily: true }, // giriş serisi 5. gün
];
