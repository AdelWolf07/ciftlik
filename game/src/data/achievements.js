// Başarımlar: koşul sağlanınca bir kez yetenek puanı verir. stats alanları farm.js'te sayılır.
const ACHIEVEMENTS = [
  { id: "harvest1", name: "İlk hasat", reward: 1, check: (s) => s.harvests >= 1 },
  { id: "harvest100", name: "100 hasat", reward: 2, check: (s) => s.harvests >= 100 },
  { id: "harvest1000", name: "1000 hasat", reward: 3, check: (s) => s.harvests >= 1000 },
  { id: "sell1k", name: "1K satış", reward: 1, check: (s) => s.soldTotal >= 1e3 },
  { id: "sell100k", name: "100K satış", reward: 3, check: (s) => s.soldTotal >= 1e5 },
  { id: "farmers3", name: "3 çiftçi", reward: 1, check: (s) => s.farmers >= 3 },
  { id: "plots16", name: "16 tarla", reward: 2, check: (s) => s.plots.length >= 16 },
  { id: "helpers4", name: "Tüm yardımcılar", reward: 2, check: (s) => s.farmers > 0 && s.helpers.seller > 0 && s.helpers.planter > 0 && s.helpers.fisher > 0 },
  { id: "egg1", name: "İlk yumurta", reward: 1, check: (s) => s.stats.eggs >= 1 },
  { id: "egg100", name: "100 yumurta", reward: 2, check: (s) => s.stats.eggs >= 100 },
  { id: "fish1", name: "İlk balık", reward: 1, check: (s) => s.stats.fish >= 1 },
  { id: "goldfish", name: "Altın balık", reward: 3, check: (s) => s.stats.goldenFish >= 1 },
  { id: "golden1", name: "Altın Başak", reward: 1, check: (s) => s.stats.golden >= 1 },
  { id: "orders10", name: "10 sipariş", reward: 2, check: (s) => s.stats.orders >= 10 },
  { id: "recipes", name: "Tüm tarifler", reward: 3, check: (s) => EVOLVED_ORDER.every((id) => s.crafted[id] > 0) },
];
