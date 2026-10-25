// Yetenek ağacı (K94): 10 dal x 5 kademe, çekirdekten dallanır; arayüzde dal başına bir satır. Bağ komşuluğu dalların sırasına göre (halka). İlerleme tek yönlü değildir:
//  - 1. kademe: çekirdekten ya da komşu genin 1. kademesinden girilir
//  - 2. kademe: kendi 1. kademesinden ya da komşu genlerin 2. kademesinden (yanlara geçiş)
//  - 3. ve sonraki kademeler: kendi bir önceki kademesi VE komşu genlerden birinin aynı kademesi gerekir (çaprazlama)
// Etki anahtarları (0.1 = %10): growth büyüme hızı, harvest çiftçi toplama hızı, sell satış fiyatı,
// plotCost parsel maliyetinden indirim, spring/summer/autumn/winter o mevsimde ek büyüme,
// mergeCost birleştirme malzemesinden indirim, mergeDouble birleştirmede çift ürün şansı,
// offline çevrimdışı depo süresi (saniye), speed karakter hızı, carry çanta kapasitesine eklenen ürün sayısı, luck nadir balıkların ağırlık artışı (0.5 = %50),
// animalSpeed hayvan ve kovan üretim hızı, animalSell hayvan ürünü fiyatı, fruit ağaç meyve hızı, fruitSell meyve fiyatı, golden Altın Başak sıklığı, orderPay sipariş ödülü.
// Yeni gen ya da kademe eklemek için SKILL_BRANCHES listesini değiştirmek yeter.
const SKILL_TIER_COST = [1, 3, 10, 20, 32];

const SKILL_BRANCHES = [
  { id: "toprak", name: "Toprak", color: "#6aa84f", tiers: [
    { name: "Sulama", desc: "Büyüme +%10", effect: { growth: 0.1 } },
    { name: "Gübre", desc: "Büyüme +%15", effect: { growth: 0.15 } },
    { name: "Sera Tohumu", desc: "Büyüme +%25", effect: { growth: 0.25 } },
    { name: "Derin Kök", desc: "Büyüme +%10", effect: { growth: 0.1 } },
    { name: "Altın Toprak", desc: "Büyüme +%15", effect: { growth: 0.15 } },
  ] },
  { id: "hasat", name: "Hasat", color: "#e67e22", tiers: [
    { name: "Çevik Eller", desc: "Yardımcı +%20, depo +10 dk", effect: { harvest: 0.2, offline: 600 } },
    { name: "Eğitim", desc: "Yardımcı +%30, depo +10 dk", effect: { harvest: 0.3, offline: 600 } },
    { name: "Hasat Ustası", desc: "Yardımcı +%50, depo +10 dk", effect: { harvest: 0.5, offline: 600 } },
    { name: "Vardiya", desc: "Yardımcı +%30", effect: { harvest: 0.3 } },
    { name: "Hasat Şefi", desc: "Yardımcı +%40", effect: { harvest: 0.4 } },
  ] },
  { id: "ticaret", name: "Ticaret", color: "#f4d03f", tiers: [
    { name: "Pazarlık", desc: "Satış +%10", effect: { sell: 0.1 } },
    { name: "Tapu", desc: "Parsel maliyeti -%25", effect: { plotCost: 0.25 } },
    { name: "Tüccar", desc: "Satış +%25", effect: { sell: 0.25 } },
    { name: "Toptan", desc: "Satış +%10, sipariş ödülü +%10", effect: { sell: 0.1, orderPay: 0.1 } },
    { name: "Pazar Kralı", desc: "Satış +%15, parsel -%15", effect: { sell: 0.15, plotCost: 0.15 } },
  ] },
  { id: "mevsim", name: "Mevsim", color: "#5dade2", tiers: [
    { name: "Bahar/Yaz", desc: "İlkbahar, yaz büyüme +%25", effect: { spring: 0.25, summer: 0.25 } },
    { name: "Güz/Kış", desc: "Sonbahar, kış büyüme +%30", effect: { autumn: 0.3, winter: 0.3 } },
    { name: "Mevsim Usta", desc: "Kış +%50, büyüme +%10", effect: { winter: 0.5, growth: 0.1 } },
    { name: "Dört Mevsim", desc: "Her mevsim büyüme +%10", effect: { spring: 0.1, summer: 0.1, autumn: 0.1, winter: 0.1 } },
    { name: "Takvim Bilgesi", desc: "Her mevsim büyüme +%15", effect: { spring: 0.15, summer: 0.15, autumn: 0.15, winter: 0.15 } },
  ] },
  { id: "birlestirme", name: "Birleştirme", color: "#a569bd", tiers: [
    { name: "Ucuz Malzeme", desc: "Malzeme -%25", effect: { mergeCost: 0.25 } },
    { name: "Şanslı Eller", desc: "Çift ürün şansı %15", effect: { mergeDouble: 0.15 } },
    { name: "Usta Aşçı", desc: "Çift %15, malzeme -%25", effect: { mergeDouble: 0.15, mergeCost: 0.25 } },
    { name: "Zanaat", desc: "Çift ürün şansı %10", effect: { mergeDouble: 0.1 } },
    { name: "Simya", desc: "Çift %10, malzeme -%10", effect: { mergeDouble: 0.1, mergeCost: 0.1 } },
  ] },
  { id: "gezgin", name: "Gezgin", color: "#ec7063", tiers: [
    { name: "Çizmeler", desc: "Yürüme hızı +%20", effect: { speed: 0.2 } },
    { name: "Büyük Çanta", desc: "Çanta +4 ürün", effect: { carry: 4 } },
    { name: "Taşıyıcı", desc: "Hız +%30, çanta +4, nadir balık", effect: { speed: 0.3, carry: 4, luck: 0.5 } },
    { name: "Sepet", desc: "Çanta +4 ürün", effect: { carry: 4 } },
    { name: "Yol Ustası", desc: "Hız +%30, nadir balık", effect: { speed: 0.3, luck: 0.5 } },
  ] },
  { id: "hayvan", name: "Hayvan", color: "#d4a373", tiers: [
    { name: "İyi Yem", desc: "Hayvan üretimi +%5", effect: { animalSpeed: 0.05 } },
    { name: "Temiz Ağıl", desc: "Hayvan ürünü fiyatı +%5", effect: { animalSell: 0.05 } },
    { name: "Besi Ustası", desc: "Üretim +%8, fiyat +%5", effect: { animalSpeed: 0.08, animalSell: 0.05 } },
    { name: "Çoban", desc: "Üretim +%8", effect: { animalSpeed: 0.08 } },
    { name: "Sürü Efendisi", desc: "Üretim +%10, fiyat +%10", effect: { animalSpeed: 0.1, animalSell: 0.1 } },
  ] },
  { id: "bahce", name: "Bahçe", color: "#e57373", tiers: [
    { name: "Budama", desc: "Meyve hızı +%10", effect: { fruit: 0.1 } },
    { name: "Aşı", desc: "Meyve fiyatı +%10", effect: { fruitSell: 0.1 } },
    { name: "Bahçıvan", desc: "Meyve hızı +%15, fiyat +%10", effect: { fruit: 0.15, fruitSell: 0.1 } },
    { name: "Kovan Dostu", desc: "Meyve hızı +%15", effect: { fruit: 0.15 } },
    { name: "Bahçe Ustası", desc: "Meyve hızı +%20, fiyat +%15", effect: { fruit: 0.2, fruitSell: 0.15 } },
  ] },
  { id: "sans", name: "Şans", color: "#ffd54f", tiers: [
    { name: "Yonca", desc: "Altın Başak sıklığı +%15", effect: { golden: 0.15 } },
    { name: "Talih", desc: "Sipariş ödülü +%10", effect: { orderPay: 0.1 } },
    { name: "Uğurlu Gün", desc: "Başak +%20, sipariş +%10", effect: { golden: 0.2, orderPay: 0.1 } },
    { name: "Kısmet", desc: "Altın Başak sıklığı +%20", effect: { golden: 0.2 } },
    { name: "Altın Zaman", desc: "Başak +%25, sipariş +%15", effect: { golden: 0.25, orderPay: 0.15 } },
  ] },
  { id: "dinlenme", name: "Dinlenme", color: "#90a4ae", tiers: [
    { name: "Şekerleme", desc: "Depo +5 dk", effect: { offline: 300 } },
    { name: "Gece Nöbeti", desc: "Depo +5 dk, yardımcı +%10", effect: { offline: 300, harvest: 0.1 } },
    { name: "Derin Uyku", desc: "Depo +5 dk", effect: { offline: 300 } },
    { name: "Bekçi", desc: "Depo +5 dk, yardımcı +%10", effect: { offline: 300, harvest: 0.1 } },
    { name: "Nöbetçi Ruhu", desc: "Depo +5 dk", effect: { offline: 300 } },
  ] },
];

// Düz liste: { id, name, desc, cost, requires (hepsi gerekir), requiresAny (en az biri), effect, branch (-1 çekirdek), tier }
const SKILLS = [
  { id: "core", name: "Çekirdek", desc: "Tüm genlerin kökü", cost: 1, requires: [], requiresAny: [], effect: {}, branch: -1, tier: 0 },
];
SKILL_BRANCHES.forEach((b, k) => {
  const prev = SKILL_BRANCHES[(k + SKILL_BRANCHES.length - 1) % SKILL_BRANCHES.length].id;
  const next = SKILL_BRANCHES[(k + 1) % SKILL_BRANCHES.length].id;
  b.tiers.forEach((t, ti) => {
    const tier = ti + 1;
    let requires = [], requiresAny = [];
    if (tier === 1) requiresAny = ["core", prev + 1, next + 1];
    else if (tier === 2) requiresAny = [b.id + 1, prev + 2, next + 2];
    else { requires = [b.id + (tier - 1)]; requiresAny = [prev + (tier - 1), next + (tier - 1)]; }
    SKILLS.push({ id: b.id + tier, name: t.name, desc: t.desc, cost: SKILL_TIER_COST[ti], requires, requiresAny, effect: t.effect, branch: k, tier });
  });
});
