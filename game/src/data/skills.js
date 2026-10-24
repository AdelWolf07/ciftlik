// Yetenek ağacı: 6 gen (dal) bir çekirdek etrafında halka biçiminde. İlerleme tek yönlü değildir:
//  - 1. kademe: çekirdekten ya da komşu genin 1. kademesinden girilir
//  - 2. kademe: kendi 1. kademesinden ya da komşu genlerin 2. kademesinden (yanlara geçiş)
//  - 3. kademe: kendi 2. kademesi VE komşu genlerden birinin 2. kademesi gerekir (çaprazlama)
// Etki anahtarları (0.1 = %10): growth büyüme hızı, harvest çiftçi toplama hızı, sell satış fiyatı,
// plotCost parsel maliyetinden indirim, spring/summer/autumn/winter o mevsimde ek büyüme,
// mergeCost birleştirme malzemesinden indirim, mergeDouble birleştirmede çift ürün şansı,
// offline çevrimdışı depo süresi (saniye), speed karakter hızı, carry çanta kapasitesine eklenen ürün sayısı, luck nadir balıkların ağırlık artışı (0.5 = %50).
// Yeni gen ya da kademe eklemek için SKILL_BRANCHES listesini değiştirmek yeter.
const SKILL_TIER_COST = [2, 4, 8];

const SKILL_BRANCHES = [
  { id: "toprak", name: "Toprak", color: "#6aa84f", tiers: [
    { name: "Sulama", desc: "Büyüme +%10", effect: { growth: 0.1 } },
    { name: "Gübre", desc: "Büyüme +%15", effect: { growth: 0.15 } },
    { name: "Sera Tohumu", desc: "Büyüme +%25", effect: { growth: 0.25 } },
  ] },
  { id: "hasat", name: "Hasat", color: "#e67e22", tiers: [
    { name: "Çevik Eller", desc: "Yardımcı +%20, depo +10 dk", effect: { harvest: 0.2, offline: 600 } },
    { name: "Eğitim", desc: "Yardımcı +%30, depo +10 dk", effect: { harvest: 0.3, offline: 600 } },
    { name: "Hasat Ustası", desc: "Yardımcı +%50, depo +10 dk", effect: { harvest: 0.5, offline: 600 } },
  ] },
  { id: "ticaret", name: "Ticaret", color: "#f4d03f", tiers: [
    { name: "Pazarlık", desc: "Satış +%10", effect: { sell: 0.1 } },
    { name: "Tapu", desc: "Parsel maliyeti -%25", effect: { plotCost: 0.25 } },
    { name: "Tüccar", desc: "Satış +%25", effect: { sell: 0.25 } },
  ] },
  { id: "mevsim", name: "Mevsim", color: "#5dade2", tiers: [
    { name: "Bahar/Yaz", desc: "İlkbahar, yaz büyüme +%25", effect: { spring: 0.25, summer: 0.25 } },
    { name: "Güz/Kış", desc: "Sonbahar, kış büyüme +%30", effect: { autumn: 0.3, winter: 0.3 } },
    { name: "Mevsim Usta", desc: "Kış +%50, büyüme +%10", effect: { winter: 0.5, growth: 0.1 } },
  ] },
  { id: "birlestirme", name: "Birleştirme", color: "#a569bd", tiers: [
    { name: "Ucuz Malzeme", desc: "Malzeme -%25", effect: { mergeCost: 0.25 } },
    { name: "Şanslı Eller", desc: "Çift ürün şansı %15", effect: { mergeDouble: 0.15 } },
    { name: "Usta Aşçı", desc: "Çift %15, malzeme -%25", effect: { mergeDouble: 0.15, mergeCost: 0.25 } },
  ] },
  { id: "gezgin", name: "Gezgin", color: "#ec7063", tiers: [
    { name: "Çizmeler", desc: "Yürüme hızı +%20", effect: { speed: 0.2 } },
    { name: "Büyük Çanta", desc: "Çanta +4 ürün", effect: { carry: 4 } },
    { name: "Taşıyıcı", desc: "Hız +%30, çanta +4, nadir balık", effect: { speed: 0.3, carry: 4, luck: 0.5 } },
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
    else { requires = [b.id + 2]; requiresAny = [prev + 2, next + 2]; }
    SKILLS.push({ id: b.id + tier, name: t.name, desc: t.desc, cost: SKILL_TIER_COST[ti], requires, requiresAny, effect: t.effect, branch: k, tier });
  });
});
