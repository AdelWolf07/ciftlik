// Başarımlar: koşul sağlanınca bir kez yetenek puanı verir. stats alanları farm.js'te sayılır. hint: sayısal hedefi olmayanlarda kısa "nasıl açılır" ipucu (başarım ekranında gösterilir). hidden: true olanlar kazanılana kadar "???" görünür (K58).
// mine: true olanlar CONFIG.mineEnabled kapalıyken görünmez ve kazanılmaz (kayıttaki hâlleri korunur)
const ACHIEVEMENTS = [
  { id: "harvest1", name: "İlk hasat", reward: 1, cat: "hasat", goal: [(s) => s.harvests, () => 1], check: (s) => s.harvests >= 1 },
  { id: "harvest100", name: "100 hasat", reward: 2, cat: "hasat", goal: [(s) => s.harvests, () => 100], check: (s) => s.harvests >= 100 },
  { id: "harvest1000", name: "1000 hasat", reward: 3, cat: "hasat", goal: [(s) => s.harvests, () => 1000], check: (s) => s.harvests >= 1000 },
  { id: "sell1k", name: "1K satış", reward: 1, cat: "para", goal: [(s) => s.soldTotal, () => 1e3], check: (s) => s.soldTotal >= 1e3 },
  { id: "sell100k", name: "100K satış", reward: 3, cat: "para", goal: [(s) => s.soldTotal, () => 1e5], check: (s) => s.soldTotal >= 1e5 },
  { id: "farmers3", name: "3 çiftçi", reward: 1, cat: "hasat", goal: [(s) => s.farmers, () => 3], check: (s) => s.farmers >= 3 },
  { id: "plots16", name: "16 tarla", reward: 2, cat: "hasat", goal: [(s) => s.plots.length, () => 16], check: (s) => s.plots.length >= 16 },
  { id: "helpers4", name: "Tüm yardımcılar", reward: 2, hint: "4 yardımcı al", cat: "hasat", check: (s) => s.farmers > 0 && s.helpers.seller > 0 && s.helpers.planter > 0 && s.helpers.fisher > 0 },
  { id: "egg1", name: "İlk yumurta", reward: 1, cat: "hayvan", goal: [(s) => s.stats.eggs, () => 1], check: (s) => s.stats.eggs >= 1 },
  { id: "egg100", name: "100 yumurta", reward: 2, cat: "hayvan", goal: [(s) => s.stats.eggs, () => 100], check: (s) => s.stats.eggs >= 100 },
  { id: "orchard1", name: "Bahçıvan", reward: 2, hint: "Ağaç dik", cat: "hasat", check: (s) => s.orchard.some((t) => t) },
  { id: "fruit100", name: "100 meyve", reward: 2, cat: "hasat", goal: [(s) => s.stats.fruit, () => 100], check: (s) => s.stats.fruit >= 100 },
  { id: "fish1", name: "İlk balık", reward: 1, cat: "balik", goal: [(s) => s.stats.fish, () => 1], check: (s) => s.stats.fish >= 1 },
  { id: "goldfish", name: "Altın balık", reward: 3, cat: "balik", goal: [(s) => s.stats.goldenFish, () => 1], check: (s) => s.stats.goldenFish >= 1 },
  { id: "rarefish1", name: "Nadir av", reward: 1, hint: "Nadir balık tut", cat: "balik", check: (s) => FISHING.fish.some((f) => f.rare && s.caught[f.id] > 0) },
  { id: "rarefish", name: "Denizin sırrı", reward: 2, hint: "Tüm nadir balık", cat: "balik", check: (s) => FISHING.fish.filter((f) => f.rare).every((f) => s.caught[f.id] > 0) },
  { id: "bait3", name: "Yem ustası", reward: 2, cat: "balik", goal: [(s) => s.bait, () => FISHING.bait.length - 1], check: (s) => s.bait >= FISHING.bait.length - 1 },
  { id: "golden1", name: "Altın Başak", reward: 1, cat: "hasat", goal: [(s) => s.stats.golden, () => 1], check: (s) => s.stats.golden >= 1 },
  { id: "orders10", name: "10 sipariş", reward: 2, cat: "siparis", goal: [(s) => s.stats.orders, () => 10], check: (s) => s.stats.orders >= 10 },
  { id: "recipes5", name: "5 tarif", reward: 2, hint: "5 tarif yap", cat: "siparis", check: (s) => EVOLVED_ORDER.filter((id) => s.crafted[id] > 0).length >= 5 },
  { id: "wine", name: "Şarapçı", reward: 2, hint: "Şarap üret", cat: "siparis", check: (s) => s.crafted.wine > 0 },
  { id: "recipes", name: "Tüm tarifler", reward: 3, hint: "Tüm tarifler", cat: "siparis", check: (s) => EVOLVED_ORDER.every((id) => s.crafted[id] > 0) },
  // K58: kademeli seriler ve yeni hedefler (ödüller küçük; geç oyun eşikleri büyük)
  { id: "harvest10k", name: "10K hasat", reward: 4, cat: "hasat", goal: [(s) => s.harvests, () => 1e4], check: (s) => s.harvests >= 1e4 },
  { id: "harvest100k", name: "100K hasat", reward: 6, cat: "hasat", goal: [(s) => s.harvests, () => 1e5], check: (s) => s.harvests >= 1e5 },
  { id: "sell1m", name: "1M satış", reward: 3, cat: "para", goal: [(s) => s.soldTotal, () => 1e6], check: (s) => s.soldTotal >= 1e6 },
  { id: "sell100m", name: "100M satış", reward: 4, cat: "para", goal: [(s) => s.soldTotal, () => 1e8], check: (s) => s.soldTotal >= 1e8 },
  { id: "sell10b", name: "10B satış", reward: 6, cat: "para", goal: [(s) => s.soldTotal, () => 1e10], check: (s) => s.soldTotal >= 1e10 },
  { id: "farmers6", name: "6 çiftçi", reward: 2, cat: "hasat", goal: [(s) => s.farmers, () => 6], check: (s) => s.farmers >= 6 },
  { id: "plots12", name: "12 tarla", reward: 1, cat: "hasat", goal: [(s) => s.plots.length, () => 12], check: (s) => s.plots.length >= 12 },
  { id: "plots24", name: "24 tarla", reward: 2, cat: "hasat", goal: [(s) => s.plots.length, () => 24], check: (s) => s.plots.length >= 24 },
  { id: "egg1000", name: "1000 yumurta", reward: 3, cat: "hayvan", goal: [(s) => s.stats.eggs, () => 1000], check: (s) => s.stats.eggs >= 1000 },
  { id: "egg5000", name: "5000 yumurta", reward: 2, cat: "hayvan", goal: [(s) => s.stats.eggs, () => 5000], check: (s) => s.stats.eggs >= 5000 },
  { id: "hens6", name: "Tam kümes", reward: 2, cat: "hayvan", goal: [(s) => s.hens, () => COOP.maxHens], check: (s) => s.hens >= COOP.maxHens },
  { id: "barn", name: "Ahır sahibi", reward: 2, hint: "Ahır kur", cat: "hayvan", check: (s) => s.barn },
  { id: "cows4", name: "Tam ahır", reward: 1, cat: "hayvan", goal: [(s) => s.cows, () => BARN.maxCows], check: (s) => s.cows >= BARN.maxCows },
  { id: "milk100", name: "100 süt", reward: 2, cat: "hayvan", goal: [(s) => s.stats.milk, () => 100], check: (s) => s.stats.milk >= 100 },
  { id: "milk1000", name: "1000 süt", reward: 3, cat: "hayvan", goal: [(s) => s.stats.milk, () => 1000], check: (s) => s.stats.milk >= 1000 },
  { id: "milk5000", name: "5000 süt", reward: 2, cat: "hayvan", goal: [(s) => s.stats.milk, () => 5000], check: (s) => s.stats.milk >= 5000 },
  { id: "sheepfull", name: "Tam sürü", reward: 1, cat: "hayvan", goal: [(s) => s.sheep, () => PEN.max], check: (s) => s.sheep >= PEN.max },
  { id: "wool100", name: "100 yün", reward: 1, cat: "hayvan", goal: [(s) => s.stats.wool, () => 100], check: (s) => (s.stats.wool || 0) >= 100 },
  { id: "hives3", name: "Tam kovan", reward: 2, cat: "hayvan", goal: [(s) => s.hives, () => HIVE.max], check: (s) => s.hives >= HIVE.max },
  { id: "wool1000", name: "1000 yün", reward: 2, cat: "hayvan", goal: [(s) => s.stats.wool, () => 1000], check: (s) => (s.stats.wool || 0) >= 1000 },
  { id: "wool5000", name: "5000 yün", reward: 3, cat: "hayvan", goal: [(s) => s.stats.wool, () => 5000], check: (s) => (s.stats.wool || 0) >= 5000 },
  { id: "honey500", name: "500 bal", reward: 1, cat: "hayvan", goal: [(s) => s.stats.honey, () => 500], check: (s) => (s.stats.honey || 0) >= 500 },
  { id: "honey5000", name: "5000 bal", reward: 2, cat: "hayvan", goal: [(s) => s.stats.honey, () => 5000], check: (s) => (s.stats.honey || 0) >= 5000 },
  { id: "kraken", name: "Kraken avcısı", reward: 3, hint: "Kraken'i yen", cat: "dogus", check: (s) => s.boss.session > 1 },
  { mine: true, id: "tools20", name: "Alet ustası", reward: 1, hint: "Depoda 20 alet biriktir", cat: "hasat", goal: [(s) => s.village.tool, () => 20], check: (s) => s.village.tool >= 20 },
  { mine: true, id: "orefull", name: "Dolu ocak", reward: 1, hint: "Maden ocağında cevher deposunu doldur", cat: "hasat", goal: [(s) => s.village.ore, () => VILLAGE.cap], check: (s) => s.village.ore >= VILLAGE.cap },
  { id: "friend5", name: "Köy dostu", reward: 1, hint: "Bir köyle 5. dostluk seviyesine ulaş", cat: "siparis", goal: [(s) => Math.max(0, ...PAZAR.villages.map(([n]) => friendLevel(s, n))), () => PAZAR.friendMax], check: (s) => PAZAR.villages.some(([n]) => friendLevel(s, n) >= PAZAR.friendMax) },
  { id: "cheese10", name: "Peynirci", reward: 2, cat: "hayvan", goal: [(s) => s.crafted.cheese, () => 10], check: (s) => s.crafted.cheese >= 10 },
  { id: "cheese100", name: "Peynir ustası", reward: 2, cat: "hayvan", goal: [(s) => s.crafted.cheese, () => 100], check: (s) => s.crafted.cheese >= 100 },
  { id: "cheese1000", name: "Peynir baronu", reward: 3, cat: "hayvan", goal: [(s) => s.crafted.cheese, () => 1000], check: (s) => s.crafted.cheese >= 1000 },
  { id: "wine100", name: "Şarap ustası", reward: 2, cat: "siparis", goal: [(s) => s.crafted.wine, () => 100], check: (s) => s.crafted.wine >= 100 },
  { id: "fruit1000", name: "1000 meyve", reward: 3, cat: "hasat", goal: [(s) => s.stats.fruit, () => 1000], check: (s) => s.stats.fruit >= 1000 },
  { id: "orchard4", name: "Tam bahçe", reward: 3, hint: "4 ağaç dik", cat: "hasat", check: (s) => s.orchard.every((t) => t) },
  { id: "fish100", name: "100 balık", reward: 2, cat: "balik", goal: [(s) => s.stats.fish, () => 100], check: (s) => s.stats.fish >= 100 },
  { id: "fish1000", name: "1000 balık", reward: 3, cat: "balik", goal: [(s) => s.stats.fish, () => 1000], check: (s) => s.stats.fish >= 1000 },
  { id: "orders100", name: "100 sipariş", reward: 3, cat: "siparis", goal: [(s) => s.stats.orders, () => 100], check: (s) => s.stats.orders >= 100 },
  { id: "orders1000", name: "1000 sipariş", reward: 5, cat: "siparis", goal: [(s) => s.stats.orders, () => 1000], check: (s) => s.stats.orders >= 1000 },
  { id: "quests10", name: "10 görev", reward: 2, cat: "siparis", goal: [(s) => s.stats.quests, () => 10], check: (s) => s.stats.quests >= 10 },
  { id: "quests100", name: "100 görev", reward: 4, cat: "siparis", goal: [(s) => s.stats.quests, () => 100], check: (s) => s.stats.quests >= 100 },
  { id: "festival1", name: "İlk festival", reward: 1, cat: "siparis", goal: [(s) => s.stats.festivals, () => 1], check: (s) => s.stats.festivals >= 1 },
  { id: "festival10", name: "10 festival", reward: 3, cat: "siparis", goal: [(s) => s.stats.festivals, () => 10], check: (s) => s.stats.festivals >= 10 },
  { id: "golden10", name: "10 Altın Başak", reward: 2, cat: "hasat", goal: [(s) => s.stats.golden, () => 10], check: (s) => s.stats.golden >= 10 },
  { id: "golden100", name: "100 Altın Başak", reward: 3, cat: "hasat", goal: [(s) => s.stats.golden, () => 100], check: (s) => s.stats.golden >= 100 },
  { id: "rebirth1", name: "İlk doğuş", reward: 3, cat: "dogus", goal: [(s) => s.prestige.count, () => 1], check: (s) => s.prestige.count >= 1 },
  { id: "rebirth5", name: "5 doğuş", reward: 4, cat: "dogus", goal: [(s) => s.prestige.count, () => 5], check: (s) => s.prestige.count >= 5 },
  { id: "rebirth10", name: "10 doğuş", reward: 5, cat: "dogus", goal: [(s) => s.prestige.count, () => 10], check: (s) => s.prestige.count >= 10 },
  { id: "greenhouse3", name: "Cam saray", reward: 2, cat: "hasat", goal: [(s) => s.greenhouse, () => 3], check: (s) => s.greenhouse >= 3 },
  { id: "recipes10", name: "10 tarif", reward: 3, hint: "10 tarif yap", cat: "siparis", check: (s) => EVOLVED_ORDER.filter((id) => s.crafted[id] > 0).length >= 10 },
  // gizli: kazanılana kadar adı görünmez
  { id: "miser", name: "Cimri", reward: 2, hidden: true, cat: "gizli", goal: [(s) => s.money, () => 1e6], check: (s) => s.money >= 1e6 },
  { id: "allfish", name: "Balık ustası", reward: 3, hidden: true, cat: "gizli", check: (s) => FISHING.fish.every((f) => s.caught[f.id] > 0) },
  { id: "seeds500", name: "Tohum bolluğu", reward: 5, hidden: true, cat: "gizli", goal: [(s) => s.prestige.seeds, () => 500], check: (s) => s.prestige.seeds >= 500 },
];

// T70: başarım ekranı kategorileri (sekme sırası). Her başarımda cat; sayısal eşikli olanlarda goal: [mevcut değer, hedef] (ilerleme çubuğu için)
const ACH_CATS = [["hasat", "Hasat"], ["para", "Para"], ["hayvan", "Hayvan"], ["balik", "Balık"], ["siparis", "Sipariş"], ["dogus", "Doğuş"], ["gizli", "Gizli"]];
// { cur, target, pct, got }: goal yoksa yalnız kazanıldı/kazanılmadı (cur/target null)
function achProgress(s, a) {
  const got = !!s.achievements[a.id];
  if (!a.goal) return { cur: null, target: null, pct: got ? 1 : 0, got };
  const target = a.goal[1](), cur = Math.max(0, Math.min(target, Number(a.goal[0](s)) || 0));
  return { cur: got ? target : cur, target, pct: got ? 1 : target > 0 ? cur / target : 0, got };
}

const achActive = () => ACHIEVEMENTS.filter((a) => !a.mine || CONFIG.mineEnabled); // oyunda görünen ve kazanılabilen başarımlar
