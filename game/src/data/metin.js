// Dil altyapısı (K72): metinler anahtar-değer tablosunda, t(anahtar, değişkenler) ile okunur. TR varsayılandır; EN yalnız çevrilen anahtarlarda vardır.
// Eksik anahtar TR'ye, o da yoksa anahtarın kendisine düşer (konsol hatası yok). {ad} yer tutucuları değişkenlerle doldurulur.
// İlk adımda taşınanlar: ayarlar, öğretici, görevler, başarımlar. Veri dosyalarındaki ad alanları aşağıda getter'a çevrilir; çağıran kod değişmez.
let LANG = "tr";
const LANGS = ["tr", "en"];
function setLang(l) { LANG = LANGS.includes(l) ? l : "tr"; }
// [anahtar, TR, EN]
const METIN_SATIRLARI = [
  ["ayar.title", "Ayarlar", "Settings"],
  ["ayar.on", "Açık", "On"], ["ayar.off", "Kapalı", "Off"],
  ["ayar.sound", "Efekt sesi", "Sound effects"],
  ["ayar.music", "Müzik, doğa sesi", "Music, nature"],
  ["ayar.volume", "Ses seviyesi", "Volume"],
  ["ayar.daylight", "Gün ışığı efekti", "Daylight effect"],
  ["ayar.bigText", "Yazı boyutu", "Text size"], ["ayar.bigText.on", "Büyük", "Large"], ["ayar.bigText.off", "Normal", "Normal"],
  ["ayar.contrast", "Yüksek kontrast", "High contrast"],
  ["ayar.colorblind", "Renk körü yardımı", "Colorblind aid"],
  ["ayar.reduceMotion", "Hareketi azalt", "Reduce motion"],
  ["ayar.haptic", "Dokunma titreşimi", "Haptic feedback"],
  ["ayar.lowPower", "Düşük güç modu", "Low power mode"],
  ["ayar.tutorial", "Öğreticiyi tekrarla", "Replay tutorial"], ["ayar.tutorial.on", "Başlat", "Start"],
  ["ayar.fullscreen", "Tam ekran (V)", "Fullscreen (V)"], ["ayar.fullscreen.on", "Aç/Kapat", "Toggle"],
  ["ayar.lang", "Dil / Language", "Language / Dil"],
  ["ogr.plant", "Boş bir tarlaya {tap}: tohum ekilir", "{tap} an empty plot to plant a seed"],
  ["ogr.harvest", "Olgun ürüne {tap}: toplanır", "{tap} the ripe crop to pick it"],
  ["ogr.growing", "Ürün büyüyor, birazdan olgunlaşır", "The crop is growing, it ripens soon"],
  ["ogr.deposit", "Depoya {tap}: ürünü bırak", "{tap} the barn to drop your crops"],
  ["ogr.sellall", "\"Hepsini sat\" düğmesine {tap}", "{tap} the \"Sell all\" button"],
  ["ogr.farmer", "Çiftçi al: kendi kendine ekip biçer", "Hire a farmer: plants and harvests by itself"],
  ["ogr.farmerSave", "Çiftçi için {n} para biriktir", "Save {n} coins for a farmer"],
  ["ogr.plotBuy", "Tarla aç ({n}): daha çok ürün", "Open a plot ({n}): more crops"],
  ["ogr.plotNew", "Yeni tarla aç: daha çok ürün", "Open a new plot: more crops"],
  ["ogr.order", "Siparişe {tap}: teslim et, bonus kazan", "{tap} an order: deliver it for a bonus"],
  ["ogr.orderStock", "Sipariş {n} {item} istiyor (depoda {have}): satma, biriktir", "An order wants {n} {item} ({have} in barn): don't sell, stockpile"],
  ["ogr.tapWide", "tıkla", "Click"], ["ogr.tapTall", "dokun", "Tap"],
  ["ogr.step.plant", "Ekim", "Planting"], ["ogr.step.harvest", "Hasat", "Harvest"], ["ogr.step.sell", "Satış", "Selling"],
  ["ogr.step.farmer", "Çiftçi", "Farmer"], ["ogr.step.plot", "Tarla", "Plot"], ["ogr.step.order", "Sipariş", "Order"],
  ["gorev.harvest", "Hasat", "Harvest"], ["gorev.harvest.label", "{n} ürün hasat et", "Harvest {n} crops"],
  ["gorev.sell", "Satış", "Sales"], ["gorev.sell.label", "{n} değerinde ürün sat", "Sell goods worth {n}"],
  ["gorev.orders", "Sipariş", "Orders"], ["gorev.orders.label", "{n} sipariş teslim et", "Deliver {n} orders"],
  ["gorev.eggs", "Yumurta", "Eggs"], ["gorev.eggs.label", "{n} yumurta topla", "Collect {n} eggs"],
  ["gorev.milk", "Süt", "Milk"], ["gorev.milk.label", "{n} süt topla", "Collect {n} milk"],
  ["gorev.fish", "Balık", "Fish"], ["gorev.fish.label", "{n} balık tut", "Catch {n} fish"],
  ["gorev.golden", "Altın Başak", "Golden Ear"], ["gorev.golden.label", "{n} Altın Başak yakala", "Catch {n} Golden Ears"],
  ["gorev.fruit", "Meyve", "Fruit"], ["gorev.fruit.label", "{n} meyve topla", "Pick {n} fruit"],
  ["basarim.harvest1", "İlk hasat", "First harvest"], ["basarim.harvest100", "100 hasat", "100 harvests"], ["basarim.harvest1000", "1000 hasat", "1000 harvests"],
  ["basarim.sell1k", "1K satış", "1K sales"], ["basarim.sell100k", "100K satış", "100K sales"], ["basarim.farmers3", "3 çiftçi", "3 farmers"],
  ["basarim.plots16", "16 tarla", "16 plots"], ["basarim.helpers4", "Tüm yardımcılar", "All helpers"], ["basarim.egg1", "İlk yumurta", "First egg"],
  ["basarim.egg100", "100 yumurta", "100 eggs"], ["basarim.orchard1", "Bahçıvan", "Gardener"], ["basarim.fruit100", "100 meyve", "100 fruit"],
  ["basarim.fish1", "İlk balık", "First fish"], ["basarim.goldfish", "Altın balık", "Goldfish"], ["basarim.rarefish1", "Nadir av", "Rare catch"],
  ["basarim.rarefish", "Denizin sırrı", "Sea secret"], ["basarim.bait3", "Yem ustası", "Bait master"], ["basarim.golden1", "Altın Başak", "Golden Ear"],
  ["basarim.orders10", "10 sipariş", "10 orders"], ["basarim.recipes5", "5 tarif", "5 recipes"], ["basarim.wine", "Şarapçı", "Winemaker"],
  ["basarim.recipes", "Tüm tarifler", "All recipes"], ["basarim.harvest10k", "10K hasat", "10K harvests"], ["basarim.harvest100k", "100K hasat", "100K harvests"],
  ["basarim.sell1m", "1M satış", "1M sales"], ["basarim.sell100m", "100M satış", "100M sales"], ["basarim.sell10b", "10B satış", "10B sales"],
  ["basarim.farmers6", "6 çiftçi", "6 farmers"], ["basarim.plots12", "12 tarla", "12 plots"], ["basarim.plots24", "24 tarla", "24 plots"],
  ["basarim.egg1000", "1000 yumurta", "1000 eggs"], ["basarim.egg5000", "5000 yumurta", "5000 eggs"], ["basarim.hens6", "Tam kümes", "Full coop"], ["basarim.barn", "Ahır sahibi", "Barn owner"],
  ["basarim.cows4", "Tam ahır", "Full barn"], ["basarim.milk100", "100 süt", "100 milk"], ["basarim.milk1000", "1000 süt", "1000 milk"], ["basarim.milk5000", "5000 süt", "5000 milk"], ["basarim.cheese100", "Peynir ustası", "Cheese master"], ["basarim.sheepfull", "Tam sürü", "Full flock"], ["basarim.wool100", "100 yün", "100 wool"], ["basarim.wool1000", "1000 yün", "1000 wool"], ["basarim.wool5000", "5000 yün", "5000 wool"], ["basarim.honey500", "500 bal", "500 honey"], ["basarim.honey5000", "5000 bal", "5000 honey"], ["basarim.kraken", "Kraken avcısı", "Kraken hunter"], ["basarim.hives3", "Tam kovan", "Full hives"], ["basarim.tools20", "Alet ustası", "Tool master"], ["basarim.orefull", "Dolu ocak", "Full mine"], ["basarim.friend5", "Köy dostu", "Village friend"], ["basarim.cheese10", "Peynirci", "Cheesemaker"],
  ["basarim.fruit1000", "1000 meyve", "1000 fruit"], ["basarim.orchard4", "Tam bahçe", "Full orchard"], ["basarim.fish100", "100 balık", "100 fish"],
  ["basarim.fish1000", "1000 balık", "1000 fish"], ["basarim.orders100", "100 sipariş", "100 orders"], ["basarim.orders1000", "1000 sipariş", "1000 orders"],
  ["basarim.quests10", "10 görev", "10 quests"], ["basarim.quests100", "100 görev", "100 quests"], ["basarim.festival1", "İlk festival", "First festival"],
  ["basarim.festival10", "10 festival", "10 festivals"], ["basarim.golden10", "10 Altın Başak", "10 Golden Ears"], ["basarim.golden100", "100 Altın Başak", "100 Golden Ears"],
  ["basarim.rebirth1", "İlk doğuş", "First rebirth"], ["basarim.rebirth5", "5 doğuş", "5 rebirths"], ["basarim.rebirth10", "10 doğuş", "10 rebirths"],
  ["basarim.greenhouse3", "Cam saray", "Glass palace"], ["basarim.recipes10", "10 tarif", "10 recipes"], ["basarim.miser", "Cimri", "Miser"],
  ["basarim.allfish", "Balık ustası", "Fish master"], ["basarim.seeds500", "Tohum bolluğu", "Seed abundance"],
  ["basarim.trades1", "İlk takas", "First trade"], ["basarim.trades10", "Tüccar dostu", "Trader's friend"], ["basarim.trades50", "Büyük takasçı", "Grand trader"], ["basarim.daily7", "Haftalık seri", "Weekly streak"], ["basarim.hybrid1", "İlk melez", "First hybrid"], ["basarim.hybridall", "Melez ustası", "Hybrid master"], ["basarim.factory1", "Fabrikatör", "Industrialist"], ["basarim.factoryall", "Sanayi kenti", "Industrial town"], ["basarim.factorymax", "Tam kapasite", "Full capacity"], ["basarim.defense1", "Tedbirli", "Prepared"], ["basarim.defenseall", "Hava kalesi", "Weather fortress"], ["basarim.upgrade10", "Yatırımcı", "Investor"], ["basarim.perk1", "Altın güç", "Golden power"], ["basarim.boss2", "Yengeç avcısı", "Crab hunter"], ["basarim.legend1", "Efsane çiftlik", "Legend farm"],
  ["sekme.0", "Birleştir", "Craft"], ["sekme.1", "Koleksiyon", "Collection"], ["sekme.2", "Depo", "Storage"], ["sekme.3", "Yetenek", "Skills"], ["sekme.4", "Yardımcı", "Helpers"], ["sekme.5", "Çiftlik", "Farm"],
  ["sekme.6", "Bahçe", "Orchard"], ["sekme.7", "Görevler", "Quests"], ["sekme.8", "İstatistik", "Stats"], ["sekme.9", "Önlem", "Defense"], ["sekme.10", "Rehber", "Guide"], ["sekme.11", "Defter", "Journal"], ["sekme.12", "Tesis", "Factory"], ["sekme.13", "Melezlik", "Hybrids"],
  ["grup.0", "Çiftlik", "Farm"], ["grup.1", "Üretim", "Production"], ["grup.2", "İlerleme", "Progress"], ["grup.3", "Bilgi", "Info"],
  ["tuccar.title", "Gezgin tüccar", "Traveling merchant"], ["tuccar.leaves", "Gider: {t}", "Leaves in: {t}"], ["tuccar.seed", "Tohum", "Seed"], ["tuccar.rare", "Nadir x{n} satış", "Rare x{n} sale"],
  ["tuccar.soldOut", "Tükendi", "Sold out"], ["tuccar.canBuy", "Alınabilir", "Available"], ["tuccar.noMoney", "Para yetmiyor", "Not enough coins"],
  ["tuccar.perUnit", "{n}/adet", "{n}/unit"], ["tuccar.stock", "Stok {n}", "Stock {n}"],
  ["tuccar.seedHave", "Elde {n} tohum; ekilince ürün daha pahalı satılır", "You have {n} seeds; planted crops sell for more"], ["tuccar.seedNote", "Ekilince ürün normalden pahalı satılır", "Planted crops sell above the normal price"],
  ["tuccar.swap", "Takas", "Swap"], ["tuccar.buy", "Alım", "Purchase"], ["tuccar.recipe", "Tarif", "Recipe"], ["tuccar.offer", "Teklif", "Offer"],
  ["tuccar.noteRecipe", "Tarif yarı malzemeyle, ürün koleksiyona yazılır", "Recipe costs half the ingredients and is added to your collection"], ["tuccar.noteBuy", "Piyasanın ~{x}x fiyatına", "At ~{x}x the market price"], ["tuccar.noteSwap", "Nadir ürünle takas", "Swap for a rare item"],
  ["tuccar.done", "Tamam", "Done"], ["tuccar.ok", "Karşılanabilir", "Affordable"], ["tuccar.missing", "Eksik", "Missing"], ["tuccar.accept", "Kabul", "Accept"], ["tuccar.request", "Talep et", "Request"], ["tuccar.reqOn", "Talep aktif", "Requested"], ["tuccar.reqChip", "Talep edildi", "Requested"], ["tuccar.reqNote", "Koordinatör bu ürünleri satmaz, tamamlanınca takası yapar", "Coordinator holds these items and trades when ready"], ["tuccar.reqOff", "Talep iptal edildi", "Request cancelled"], ["tuccar.none", "Bugün teklifi yok.", "No offers today."],
  ["tuccar.boughtSeed", "{n} {name} tohumu alındı", "Bought {n} {name} seeds"], ["tuccar.seedFallback", "tohum", "seed"], ["tuccar.outOfStock", "Stok bitti", "Out of stock"], ["tuccar.maxQty", "En çok {n} adet alınır", "You can buy at most {n}"],
  ["tuccar.swapDone", "Takas tamam", "Trade complete"], ["tuccar.missingItems", "Eksik ürün var", "Missing items"],
  ["hud.skillPts", "Yetenek puanı: {n}", "Skill points: {n}"], ["hud.pts", "Puan: {n}", "Pts: {n}"], ["hud.depot", "Depo: {n} ürün", "Stock: {n} items"], ["hud.value", "Değer: {n}", "Value: {n}"], ["hud.bag", "Çanta: {a}/{b}", "Bag: {a}/{b}"],
  ["hud.sellAll", "Hepsini sat", "Sell all"], ["hud.farmer", "Çiftçi {n} x{c}", "Farmer {n} x{c}"], ["hud.order", "Sipariş", "Orders"], ["hud.sell", "Sat", "Sell"], ["hud.have", "elde {n}", "have {n}"], ["hud.weatherStart", "{name} başladı", "{name} started"],
  ["menu.mine", "Maden", "Mine"], ["menu.0", "Birleştir", "Craft"], ["menu.3", "Yetenek", "Skills"], ["menu.4", "Yardımcı", "Helpers"], ["menu.2", "Depo", "Storage"],
  ["mevsim.spring", "İlkbahar", "Spring"], ["mevsim.summer", "Yaz", "Summer"], ["mevsim.autumn", "Sonbahar", "Autumn"], ["mevsim.winter", "Kış", "Winter"],
  ["mevsimTo.spring", "İlkbahar'a", "to Spring"], ["mevsimTo.summer", "Yaz'a", "to Summer"], ["mevsimTo.autumn", "Sonbahar'a", "to Autumn"], ["mevsimTo.winter", "Kış'a", "to Winter"],
  ["hava.rain", "Yağmur", "Rain"], ["hava.drought", "Kuraklık", "Drought"], ["hava.frost", "Don", "Frost"], ["hava.storm", "Fırtına", "Storm"], ["hava.hail", "Dolu", "Hail"],
  ["onlem.cover", "Örtü", "Cover"], ["onlem.cover.desc", "Don ve dolu cezasını azaltır", "Reduces frost and hail penalties"],
  ["onlem.scarecrow", "Korkuluk", "Scarecrow"], ["onlem.scarecrow.desc", "Fırtına cezasını azaltır", "Reduces the storm penalty"],
  ["onlem.well", "Sulama kuyusu", "Irrigation well"], ["onlem.well.desc", "Kuraklık cezasını azaltır", "Reduces the drought penalty"],
];
const METIN = { tr: {}, en: {} };
for (const [k, tr, en] of METIN_SATIRLARI) { METIN.tr[k] = tr; METIN.en[k] = en; }
function t(anahtar, v) {
  let s = METIN[LANG][anahtar];
  if (s === undefined) s = METIN.tr[anahtar];
  if (s === undefined) return anahtar;
  return v ? s.replace(/\{(\w+)\}/g, (m, k) => (v[k] === undefined ? m : v[k])) : s;
}
// nesnenin alanlarını getter'a çevirir: yerel(obj, "ayar.sound", { name: "", on: ".on" }) -> obj.name = t("ayar.sound"), obj.on = t("ayar.sound.on")
function yerel(obj, anahtar, alanlar) {
  for (const f in alanlar) {
    const k = anahtar + alanlar[f];
    Object.defineProperty(obj, f, { get: () => (METIN[LANG][k] !== undefined || METIN.tr[k] !== undefined || !alanlar[f] ? t(k) : t("ayar" + alanlar[f])), enumerable: true, configurable: true }); // açık/kapalı yoksa genel "ayar.on/off"
  }
  return obj;
}
for (const a of ACHIEVEMENTS) yerel(a, "basarim." + a.id, { name: "" });
for (const id in QUESTS.types) {
  const q = QUESTS.types[id];
  yerel(q, "gorev." + id, { name: "" });
  q.label = (n) => t("gorev." + id + ".label", { n: id === "sell" ? formatNumber(n) : n });
}

// Ürün, balık, meyve, ağaç ve yem adları: TR veri dosyasındaki addan okunur, EN burada; nesnelerin name alanı getter olur
const AD_EN = {
  carrot: "Carrot", tomato: "Tomato", potato: "Potato", strawberry: "Strawberry", corn: "Corn", pumpkin: "Pumpkin", apple: "Apple", cabbage: "Cabbage", pepper: "Pepper", melon: "Watermelon", grape: "Grape", lavender: "Lavender", saffron: "Saffron", dragonfruit: "Dragon Fruit",
  egg: "Egg", sardine: "Sardine", carp: "Carp", trout: "Trout", goldfish: "Goldfish", milk: "Milk", honey: "Honey", wool: "Wool",
  fruit_apple: "Orchard apple", fruit_pear: "Orchard pear", fruit_cherry: "Cherry", fruit_peach: "Peach",
  perch: "Perch", pike: "Pike", salmon: "Salmon", eel: "Eel", koi: "Koi",
  fire_tomato: "Fire Tomato", golden_potato: "Golden Potato", sweet_apple: "Candy Apple", royal_pumpkin: "Royal Pumpkin", pickle: "Cabbage Pickles", hot_sauce: "Hot Sauce", meze: "Meze Platter", melon_juice: "Watermelon Juice", feast: "Grand Feast", wine: "Wine", cheese: "Cheese",
  fish_soup: "Fish Soup", smoked_fish: "Smoked Fish", lavender_tea: "Lavender Tea", saffron_rice: "Saffron Rice", lavender_wine: "Lavender Wine", royal_banquet: "Royal Banquet", dragon_sorbet: "Dragon Sorbet", honey_cake: "Honey Cake", mead: "Mead", wool_basket: "Wool Basket", wool_cloak: "Wool Cloak", village_soup: "Village Soup", corn_bread: "Corn Bread",
};
const AGAC_EN = { apple: "Apple tree", pear: "Pear tree", cherry: "Cherry tree", peach: "Peach tree" };
const YEM_EN = ["Worm", "Dough bait", "Live bait", "Golden bait"];
function adlandir(tablo) {
  for (const id in tablo) if (AD_EN[id] && tablo[id].name) { METIN.tr["ad." + id] = tablo[id].name; METIN.en["ad." + id] = AD_EN[id]; yerel(tablo[id], "ad." + id, { name: "" }); }
}
[CROPS, PRODUCE, FRUITS, RARE_FISH, EVOLVED].forEach(adlandir);
for (const id in EVOLVED_CROPS) yerel(EVOLVED_CROPS[id], "ad." + id, { name: "" });
ORCHARD.trees.forEach((a) => { METIN.tr["agac." + a.id] = a.name; METIN.en["agac." + a.id] = AGAC_EN[a.id]; yerel(a, "agac." + a.id, { name: "" }); });
FISHING.bait.forEach((b, i) => { METIN.tr["yem." + i] = b.name; METIN.en["yem." + i] = YEM_EN[i]; yerel(b, "yem." + i, { name: "" }); });
// dizi öğelerini (sekme adları) getter yapar: yerelDizi(OV_TABS, "sekme.")
function yerelDizi(dizi, onek) { dizi.forEach((_, i) => Object.defineProperty(dizi, i, { get: () => t(onek + i), enumerable: true, configurable: true })); return dizi; }
SEASONS.forEach((q) => yerel(q, "mevsim." + q.id, { name: "" }));
for (const id in WEATHER.types) yerel(WEATHER.types[id], "hava." + id, { name: "" });
for (const id in DEFENSES) yerel(DEFENSES[id], "onlem." + id, { name: "", desc: ".desc" });
