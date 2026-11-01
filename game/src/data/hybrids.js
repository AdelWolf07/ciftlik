// Tohum melezleme (K96): iki ürünün tohumu karıştırılır, yeni bir melez ekin çıkar. Tasarımcı arayüzü (hybrid.js) bu sözleşmeyi okur:
// HYBRIDS = [{ id, a, b, crop, name, cost, seconds }], state.hybrids = { id: true } (keşfedilenler), canHybridize(state, a, b), hybridize(state, a, b).
// Melez ekin, evrimleşmiş ekinler gibi çalışır: tohum = depodan 1 adet kendisi, ekin 2 adet verir (net +1), ürün aynı kimlikle depoda satılır (EVOLVED'e girer, EVOLVED_ORDER'e girmez: tarif değil, görsel satırı yok).
// Fiyat ve süre ebeveynlerden türetilir: süre = ebeveyn ortalaması x 1,5; fiyat = ebeveynin en iyi dakika başı kazancından %30 fazlası (sim'e girmez, dengeyi bozmasın diye sınırlı).
// Her melezleme HYBRID_QTY adet melez tohum verir; bedel = ebeveyn tohum bedellerinin toplamı x 3.
const HYBRID_QTY = 4;
const HYBRID_RECIPES = [ // [id, a, b, ad, ingilizce ad]
  ["h_sunroot", "carrot", "tomato", "Güneş Havucu", "Sun Carrot"],
  ["h_redspud", "tomato", "potato", "Kızıl Patates", "Red Spud"],
  ["h_berrycorn", "strawberry", "corn", "Çilekli Mısır", "Berry Corn"],
  ["h_pumpcorn", "corn", "pumpkin", "Mısır Kabağı", "Corn Squash"],
  ["h_firecabbage", "cabbage", "pepper", "Acı Lahana", "Fire Cabbage"],
  ["h_berrymelon", "strawberry", "melon", "Çilekli Karpuz", "Berry Melon"],
  ["h_grapple", "apple", "grape", "Elmalı Üzüm", "Grapple"],
  ["h_spudkin", "potato", "pumpkin", "Kabaklı Patates", "Spudkin"],
  ["h_pepmelon", "pepper", "melon", "Biberli Karpuz", "Pepper Melon"],
  ["h_lavgrape", "lavender", "grape", "Lavanta Üzümü", "Lavender Grape"],
  ["h_saffpepper", "saffron", "pepper", "Safranlı Biber", "Saffron Pepper"],
  ["h_dragonmelon", "dragonfruit", "melon", "Ejder Karpuzu", "Dragon Melon"],
  // Genişletme: her mevsime (kış dahil) uygun seçenek olsun diye 18 tarif daha; yeni tarifler hep sona eklenir (sıra arayüz testlerinde sabit)
  ["h_carrotpepper", "carrot", "pepper", "Acı Havuç", "Spicy Carrot"],
  ["h_cabcarrot", "cabbage", "carrot", "Havuçlu Lahana", "Carrot Cabbage"],
  ["h_tomcabbage", "tomato", "cabbage", "Domatesli Lahana", "Tomato Cabbage"],
  ["h_cabspud", "cabbage", "potato", "Lahanalı Patates", "Cabbage Spud"],
  ["h_strawpepper", "strawberry", "pepper", "Çilekli Biber", "Berry Pepper"],
  ["h_applestraw", "apple", "strawberry", "Çilekli Elma", "Berry Apple"],
  ["h_cornmelon", "corn", "melon", "Karpuz Mısırı", "Melon Corn"],
  ["h_pumpgrape", "pumpkin", "grape", "Kabaklı Üzüm", "Pumpkin Grape"],
  ["h_applekin", "apple", "pumpkin", "Elmalı Kabak", "Apple Squash"],
  ["h_cabgrape", "cabbage", "grape", "Üzümlü Lahana", "Grape Cabbage"],
  ["h_saffcabbage", "saffron", "cabbage", "Safranlı Lahana", "Saffron Cabbage"],
  ["h_saffspud", "saffron", "potato", "Safranlı Patates", "Saffron Spud"],
  ["h_saffpump", "saffron", "pumpkin", "Safranlı Kabak", "Saffron Squash"],
  ["h_saffgrape", "saffron", "grape", "Safranlı Üzüm", "Saffron Grape"],
  ["h_lavstraw", "lavender", "strawberry", "Lavantalı Çilek", "Lavender Berry"],
  ["h_lavpepper", "lavender", "pepper", "Lavanta Biberi", "Lavender Pepper"],
  ["h_dragoncorn", "dragonfruit", "corn", "Ejder Mısırı", "Dragon Corn"],
  ["h_dragonpepper", "dragonfruit", "pepper", "Ejder Biberi", "Dragon Pepper"],
];
const HYBRIDS = [];
const hybridMix = (a, b) => { const n = (h) => parseInt(h, 16); const m = (i) => Math.round((n(a.slice(i, i + 2)) + n(b.slice(i, i + 2))) / 2).toString(16).padStart(2, "0"); return "#" + m(1) + m(3) + m(5); };
for (const [id, a, b, name, en] of HYBRID_RECIPES) {
  const ca = CROPS[a], cb = CROPS[b], seconds = Math.round((ca.growSeconds + cb.growSeconds) / 2 * 1.5);
  const rate = Math.max(ca.sellPrice / ca.growSeconds, cb.sellPrice / cb.growSeconds), color = hybridMix(ca.color, cb.color);
  const seasons = ca.plantSeasons && cb.plantSeasons ? (ca.plantSeasons.filter((s) => cb.plantSeasons.includes(s)).length ? ca.plantSeasons.filter((s) => cb.plantSeasons.includes(s)) : ca.plantSeasons.concat(cb.plantSeasons.filter((s) => !ca.plantSeasons.includes(s)))) : undefined;
  const seasonMult = {}; for (const s of ["spring", "summer", "autumn", "winter"]) seasonMult[s] = (ca.seasonMult[s] + cb.seasonMult[s]) / 2;
  HYBRIDS.push({ id, a, b, crop: id, name, en, cost: (ca.seedCost + cb.seedCost) * 3, seconds });
  EVOLVED[id] = { name, sellPrice: Math.round(rate * 1.3 * seconds), color, hybrid: true };
  EVOLVED_CROPS[id] = { base: a, name, color, growSeconds: seconds, seasonMult, plantSeasons: seasons, yield: 2, evolved: true, hybrid: true };
  AD_EN[id] = en; METIN.tr["ad." + id] = name; METIN.en["ad." + id] = en; yerel(EVOLVED[id], "ad." + id, { name: "" }); yerel(EVOLVED_CROPS[id], "ad." + id, { name: "" });
}
// Seçilebilir ekinler: yalnızca keşfedilmiş melezler listede olur (SELECTABLE_CROPS yerinde güncellenir; kayıt yüklenince ve melezleyince çağrılır)
const SELECTABLE_BASE = SELECTABLE_CROPS.length;
function syncHybridCrops(state) {
  SELECTABLE_CROPS.length = SELECTABLE_BASE;
  for (const h of HYBRIDS) if (state.hybrids[h.id]) SELECTABLE_CROPS.push(h.crop);
}
