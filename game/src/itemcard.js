// T67: ürün ayrıntı kartı: ad, fiyat, süre, sezon çarpanları, stok ve tarif bağlantıları. Yalnız veri okur (src/data); çizim hud.js'te.
const cardTime = (s) => (s < 60 ? `${s} sn` : s % 60 ? `${Math.floor(s / 60)} dk ${s % 60} sn` : `${s / 60} dk`);
const cardName = (id) => (itemInfo(id) || { name: id }).name;
const cardList = (ids, max) => (ids.length > max ? ids.slice(0, max).concat([`+${ids.length - max}`]) : ids).join(", ");
// { title, lines: [metin], ids } ; id bilinmiyorsa null
function itemCard(state, id) {
  const c = itemInfo(id);
  if (!c) return null;
  const lines = [], season = currentSeason(state).id, crop = cropInfo(id), plantable = !!(crop && (crop.seedCost !== undefined || crop.evolved));
  const stock = state.inventory[id] || 0, hold = state.hold && state.hold[id];
  const sup = supplyInfo(state, id); // K74: doygunluk (taze piyasada gösterilmez)
  lines.push(`Satış: ${formatNumber(Math.round(itemPrice(state, id) * sup.mult))}${sup.sat >= 0.1 ? ` (${sup.label.toLowerCase()}, x${sup.mult.toFixed(2).replace(".", ",")})` : ""}  Stok: ${formatNumber(stock)}${hold ? " (saklanıyor)" : ""}`);
  if (crop && seedPremium(state, id) > 1) lines.push(`Nadir ürün: satış x${String(seedPremium(state, id).toFixed(1)).replace(".", ",")}${(state.seedBag[id] || 0) > 0 ? `  Tüccar tohumu: ${state.seedBag[id]}` : ""}`);
  if (plantable) {
    lines.push(crop.evolved ? `Ekim: 1 adet harcanır  Süre: ${cardTime(crop.growSeconds)}` : `Tohum: ${formatNumber(crop.seedCost)}  Süre: ${cardTime(crop.growSeconds)}`);
    if (crop.seasonMult) lines.push("Sezon: " + SEASONS.map((s) => `${s.id === season ? "*" : ""}${s.name.slice(0, 3)} x${crop.seasonMult[s.id]}`).join(" "));
    if (crop.plantSeasons) lines.push("Yalnız ekilir: " + crop.plantSeasons.map((s) => SEASONS.find((x) => x.id === s).name).join(", "));
  } else lines.push("Ekilmez; satılır ya da tarifte kullanılır");
  const made = RECIPES.find((r) => r.output === id), uses = RECIPES.filter((r) => id in r.inputs).map((r) => r.output);
  if (made) lines.push("Tarif: " + Object.entries(made.inputs).map(([k, n]) => `${n} ${cardName(k)}`).join(" + "));
  if (uses.length) lines.push("Girer: " + cardList(uses.map(cardName), 3));
  return { title: c.name, lines, ids: [id] };
}
