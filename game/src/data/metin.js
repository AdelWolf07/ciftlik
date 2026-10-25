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
  ["basarim.rarefish", "Göletin sırrı", "Pond secret"], ["basarim.bait3", "Yem ustası", "Bait master"], ["basarim.golden1", "Altın Başak", "Golden Ear"],
  ["basarim.orders10", "10 sipariş", "10 orders"], ["basarim.recipes5", "5 tarif", "5 recipes"], ["basarim.wine", "Şarapçı", "Winemaker"],
  ["basarim.recipes", "Tüm tarifler", "All recipes"], ["basarim.harvest10k", "10K hasat", "10K harvests"], ["basarim.harvest100k", "100K hasat", "100K harvests"],
  ["basarim.sell1m", "1M satış", "1M sales"], ["basarim.sell100m", "100M satış", "100M sales"], ["basarim.sell10b", "10B satış", "10B sales"],
  ["basarim.farmers6", "6 çiftçi", "6 farmers"], ["basarim.plots12", "12 tarla", "12 plots"], ["basarim.plots24", "24 tarla", "24 plots"],
  ["basarim.egg1000", "1000 yumurta", "1000 eggs"], ["basarim.hens6", "Tam kümes", "Full coop"], ["basarim.barn", "Ahır sahibi", "Barn owner"],
  ["basarim.milk100", "100 süt", "100 milk"], ["basarim.milk1000", "1000 süt", "1000 milk"], ["basarim.cheese10", "Peynirci", "Cheesemaker"],
  ["basarim.fruit1000", "1000 meyve", "1000 fruit"], ["basarim.orchard4", "Tam bahçe", "Full orchard"], ["basarim.fish100", "100 balık", "100 fish"],
  ["basarim.fish1000", "1000 balık", "1000 fish"], ["basarim.orders100", "100 sipariş", "100 orders"], ["basarim.orders1000", "1000 sipariş", "1000 orders"],
  ["basarim.quests10", "10 görev", "10 quests"], ["basarim.quests100", "100 görev", "100 quests"], ["basarim.festival1", "İlk festival", "First festival"],
  ["basarim.festival10", "10 festival", "10 festivals"], ["basarim.golden10", "10 Altın Başak", "10 Golden Ears"], ["basarim.golden100", "100 Altın Başak", "100 Golden Ears"],
  ["basarim.rebirth1", "İlk doğuş", "First rebirth"], ["basarim.rebirth5", "5 doğuş", "5 rebirths"], ["basarim.rebirth10", "10 doğuş", "10 rebirths"],
  ["basarim.greenhouse3", "Cam saray", "Glass palace"], ["basarim.recipes10", "10 tarif", "10 recipes"], ["basarim.miser", "Cimri", "Miser"],
  ["basarim.allfish", "Balık ustası", "Fish master"], ["basarim.seeds500", "Tohum bolluğu", "Seed abundance"],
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
