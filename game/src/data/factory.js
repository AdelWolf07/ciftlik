// İşleme tesisleri (K103): hammaddeyi otomatik işler. Zincir: Mısır -> Un -> Ekmek -> Makarna, Süt -> Tereyağı, Çilek + Elma -> Reçel.
// Tesis satın alınır (seviye 1), sonra seviye atlatılır (en çok maxLevel): her seviye üretimi hızlandırır. Tesis hammaddeyi yem payına ve koordinatör ayırdığı stoğa dokunmadan kullanır.
// Ürün fiyatı malzemelerin değerinin markup katıdır (ekin tabanlı 1,25; ürün tabanlı 1,15): tesis ekonomiyi hızlandırmasın, yalnızca depoyu değerli ürüne çevirsin. Görselleri henüz yok: renkli kare (melezler gibi EVOLVED_ORDER'e girmez).
// Arayüz sözleşmesi (tasarımcı): FACTORIES = [{ id, name, desc, unlock (toplam satış), baseCost, recipes: [{ output, inputs }] }], state.factories = { id: seviye },
// factoryInfo(state, id) -> { id, name, level, maxLevel, unlocked, cost (sonraki seviye), canBuy, interval (sn), clock (0..1 ilerleme), recipes: [{ output, name, inputs, ready }] }, buyFactory(state, id) (ilk alma ve seviye atlatma).
const FACTORY = { maxLevel: 5, costGrowth: 2.2, speedPerLevel: 0.5, interval: 30 };
const FACTORIES = [
  { id: "mill", name: "Değirmen", en: "Mill", desc: "Mısırı una öğütür", unlock: 2e5, baseCost: 4e5, recipes: [{ output: "flour", inputs: { corn: 3 } }] },
  { id: "bakery", name: "Fırın", en: "Bakery", desc: "Undan ekmek, ekmekten makarna yapar", unlock: 4e5, baseCost: 8e5, recipes: [{ output: "pasta", inputs: { bread: 2, egg: 1 } }, { output: "bread", inputs: { flour: 2, egg: 1 } }] },
  { id: "dairy", name: "Süthane", en: "Dairy", desc: "Sütten tereyağı çalkalar", unlock: 3e5, baseCost: 6e5, recipes: [{ output: "butter", inputs: { milk: 3 } }] },
  { id: "lab", name: "Melezlik", en: "Hybrid Lab", desc: "İki tohumu melezler, yeni ekin keşfeder", unlock: 2.5e5, baseCost: 5e5, maxLevel: 1, lab: true, recipes: [] }, // tek seferlik bina: işleme yapmaz, alınca Üretim penceresinde Melezlik sekmesi açılır (hybrid.js)
  { id: "jam", name: "Reçelhane", en: "Jam Kitchen", desc: "Çilek ve elmadan reçel kaynatır", unlock: 3.5e5, baseCost: 7e5, recipes: [{ output: "jam", inputs: { strawberry: 3, apple: 1 } }] },
];
for (const f of FACTORIES) { METIN.tr["tesis." + f.id] = f.name; METIN.en["tesis." + f.id] = f.en; yerel(f, "tesis." + f.id, { name: "" }); }
// [id, ad, ingilizce ad, renk, ölçekli mi (hayvan ürününden mi), markup]
for (const [id, name, en, color, scaled, markup] of [
  ["flour", "Un", "Flour", "#efe6cf", false, 1.25], ["bread", "Ekmek", "Bread", "#c98a3f", false, 1.15], ["pasta", "Makarna", "Pasta", "#e8c96b", false, 1.15],
  ["butter", "Tereyağı", "Butter", "#f6e08a", true, 1.15], ["jam", "Reçel", "Jam", "#a8324f", false, 1.25],
]) {
  const rec = FACTORIES.flatMap((f) => f.recipes).find((r) => r.output === id);
  const price = (m) => { let v = 0; for (const k in m) v += m[k] * (CROPS[k] ? CROPS[k].sellPrice : PRODUCE[k] ? PRODUCE[k].sellPrice : EVOLVED[k] ? EVOLVED[k].sellPrice : 0); return v; };
  EVOLVED[id] = { name, sellPrice: Math.round(price(rec.inputs) * markup), color, factory: true };
  if (scaled) EVOLVED[id].scaled = true;
  AD_EN[id] = en; METIN.tr["ad." + id] = name; METIN.en["ad." + id] = en; yerel(EVOLVED[id], "ad." + id, { name: "" });
}
