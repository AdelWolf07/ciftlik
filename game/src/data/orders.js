// Pazar siparişleri: aynı anda SLOTS sipariş. Teslim depodan yapılır; ödül = malzeme değeri x ödül çarpanı (1.5-2.5).
// Çevrimdışıyken sayaç işlemez ve yenilenmez. Kaç sipariş açık olduğu ve hangi ürünleri istediği ilerlemeye (soldTotal) bağlıdır.
const ORDERS = {
  slots: 3,
  minSeconds: 240, // bir siparişin süresi 4-6 dk
  maxSeconds: 360,
  refillSeconds: 30, // teslimden sonra yeni sipariş gelene kadar
  warnSeconds: 30, // teslim edilebilir sipariş (ve kabul edilebilir tüccar teklifi) bitmeden bu kadar önce bir kez uyarı
  rewardMin: 1.8, // ödül = güncel satış değeri x 1,8-2,1 (evrimleşmiş istenirse x2,4)
  rewardMax: 2.1,
  evolvedReward: 2.4,
  evolvedChance: 0.08, // açık evrimleşmiş ürün başına olasılık (açılan tarif sayısıyla çarpılır), en çok evolvedMaxChance
  evolvedMaxChance: 0.6,
  pointEvery: 3, // her 3. teslimde 1 yetenek puanı
  // ürün: [istenen adet, açılma için gereken toplam satış]
  crops: {
    carrot: [20, 0], tomato: [12, 300], potato: [10, 3000], strawberry: [10, 20000],
    corn: [8, 80000], pumpkin: [8, 300000], apple: [6, 1000000], lavender: [4, 5000000], saffron: [3, 40000000], dragonfruit: [2, 300000000],
    cabbage: [14, 2000], pepper: [10, 10000], melon: [8, 150000], grape: [6, 500000],
  },
  // K56: balık siparişi: balık: [istenen adet, açılma için gereken toplam satış]; yalnızca balık tutmaya başlamış oyuncuya (fishOrderAfter balık ya da balıkçı) çıkar
  fish: { sardine: [12, 1500], carp: [6, 5000], trout: [4, 20000], perch: [3, 60000], pike: [2, 150000], salmon: [2, 400000] },
  fishChance: 0.15, fishOrderAfter: 5,
  // evrimleşmiş ürün: [istenen adet, açılma için gereken toplam satış] (yetenek puanı verir)
  evolved: { fire_tomato: [1, 2000], golden_potato: [1, 30000], sweet_apple: [1, 600000], royal_pumpkin: [1, 600000],
    pickle: [1, 5000], hot_sauce: [1, 10000], meze: [1, 20000], melon_juice: [1, 150000], feast: [1, 300000], wine: [1, 1500000], fish_soup: [1, 40000], smoked_fish: [1, 500000], honey_cake: [1, 60000], mead: [1, 250000], wool_basket: [1, 90000], wool_cloak: [1, 400000], lavender_tea: [1, 8000000], saffron_rice: [1, 50000000], lavender_wine: [1, 20000000], royal_banquet: [1, 80000000], dragon_sorbet: [1, 400000000] },
};

// Günlük görevler (K52): 3 aktif görev, hiçbiri aynı türde olmaz; yalnızca çevrimiçi ilerler. Tamamlanınca ödül (yetenek puanı) bir kez verilir, kısa beklemeden sonra yenisi gelir;
// tamamlanmasa da lifetime saniye sonra yenilenir. Hedef oyuncunun ilerlemesine göre ölçeklenir (difficulty). Kilitli içerik gerektirmez (ahır yoksa süt yok).
// counter: ilerlemenin ölçüldüğü sayaç; need: görevin verilebilmesi için koşul; target: (zorluk, durum) -> hedef adet; label: arayüz metni
const QUESTS = {
  slots: 3, lifetime: 1800, refillSeconds: 20,
  rewardRate: 0.0008, rewardMin: 100, // ödül: para = toplam satışın %0,08'i (en az 100); yetenek puanı vermez (denge: sim ilk saati ±%5)
  types: {
    harvest: { name: "Hasat", counter: (s) => s.harvests, need: () => true, target: (d, s) => Math.round(30 * d * (1 + 0.15 * s.farmers)), label: (n) => `${n} ürün hasat et` },
    sell: { name: "Satış", counter: (s) => s.soldTotal, need: () => true, target: (d, s) => Math.max(500, Math.round(Math.max(0, s.soldTotal) * 0.01 / 100) * 100), label: (n) => `${formatNumber(n)} değerinde ürün sat` },
    orders: { name: "Sipariş", counter: (s) => s.stats.orders, need: () => true, target: (d) => Math.min(5, 1 + Math.ceil(d)), label: (n) => `${n} sipariş teslim et` },
    eggs: { name: "Yumurta", counter: (s) => s.stats.eggs, need: (s) => s.hens > 0, target: (d, s) => Math.round(6 * d * (1 + 0.3 * s.hens)), label: (n) => `${n} yumurta topla` },
    milk: { name: "Süt", counter: (s) => s.stats.milk, need: (s) => s.barn && s.cows > 0, target: (d, s) => Math.round(4 * d * (1 + 0.3 * s.cows)), label: (n) => `${n} süt topla` },
    fish: { name: "Balık", counter: (s) => s.stats.fish, need: () => true, target: (d) => Math.min(12, Math.round(2 + 2 * d)), label: (n) => `${n} balık tut` },
    golden: { name: "Altın Başak", counter: (s) => s.stats.golden, need: () => true, target: (d) => (d >= 2.5 ? 2 : 1), label: (n) => `${n} Altın Başak yakala` },
    fruit: { name: "Meyve", counter: (s) => s.stats.fruit, need: (s) => s.orchard.some((t, i) => t && t.age >= ORCHARD.trees[i].grow), target: (d) => Math.round(5 * d), label: (n) => `${n} meyve topla` },
  },
};

// Gezgin tüccar (K59): yalnızca çevrimiçi, her minGap-maxGap saniyede bir gelir ve stay saniye kalır (çevrimdışıyken ne gelir ne gider). 2-3 teklif, her biri bir kez kabul edilir:
// swap: eldeki ürünü nadir bir ürünle takas (değer x swapRate), buy: ürünü piyasanın buyPremium katına alır, recipe: henüz birleştirilmemiş bir tarifi yarı malzemeyle (recipeDiscount) bir kez yaptırır.
// Teklifler oyuncunun ilerlemesine göre ölçeklenir (hedef değer = toplam satışın targetRate'i). minSold: bu satıştan önce gelmez.
const TRADER = { maxQty: 12, plotShare: 0.4, minGap: 1200, maxGap: 2400, stay: 180, minSold: 50000, offers: [2, 3], swapRate: [1.0, 1.35], buyPremium: [2.2, 3], recipeDiscount: 0.5, seedMarkup: 1.5, seedPremium: 1.8, seedStock: [10, 30], seedGate: 0.2, seedQtys: [1, 5, 10], targetRate: 0.004, targetMin: 300 };
