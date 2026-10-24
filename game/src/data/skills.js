// Yetenek ağacı. Her düğüm: id, ad, açıklama, maliyet (yetenek puanı), requires (önce açılması gerekenler, başka
// sayfadan da olabilir), effect (toplanan bonuslar), page/col/tier (ağaçtaki yeri: sayfa, sütun, kademe).
// Etki anahtarları (0.1 = %10): growth büyüme hızı, harvest çiftçi toplama hızı, sell satış fiyatı,
// plotCost parsel maliyetinden indirim, spring/summer/autumn/winter o mevsimde ek büyüme,
// mergeCost birleştirme malzemesinden indirim, mergeDouble birleştirmede çift ürün şansı.
// Yeni düğüm eklemek için listeye satır eklemek yeter.
const SKILL_PAGES = [
  ["Büyüme", "Toplama"],
  ["Satış", "Tarla"],
  ["Mevsim", "Kış"],
  ["Birleştirme"],
];

const SKILLS = [
  // sayfa 0
  { id: "g1", name: "Sulama", desc: "Büyüme +%10", cost: 1, requires: [], effect: { growth: 0.1 }, page: 0, col: 0, tier: 0 },
  { id: "g2", name: "Gübre", desc: "Büyüme +%15", cost: 2, requires: ["g1"], effect: { growth: 0.15 }, page: 0, col: 0, tier: 1 },
  { id: "g3", name: "Sera Tohumu", desc: "Büyüme +%25", cost: 4, requires: ["g2"], effect: { growth: 0.25 }, page: 0, col: 0, tier: 2 },
  { id: "h1", name: "Çevik Eller", desc: "Toplama +%20", cost: 1, requires: [], effect: { harvest: 0.2 }, page: 0, col: 1, tier: 0 },
  { id: "h2", name: "Eğitim", desc: "Toplama +%30", cost: 2, requires: ["h1"], effect: { harvest: 0.3 }, page: 0, col: 1, tier: 1 },
  { id: "h3", name: "Hasat Ustası", desc: "Toplama +%50", cost: 4, requires: ["h2"], effect: { harvest: 0.5 }, page: 0, col: 1, tier: 2 },
  // sayfa 1
  { id: "s1", name: "Pazarlık", desc: "Satış +%10", cost: 2, requires: [], effect: { sell: 0.1 }, page: 1, col: 0, tier: 0 },
  { id: "s2", name: "Tezgah", desc: "Satış +%15", cost: 4, requires: ["s1"], effect: { sell: 0.15 }, page: 1, col: 0, tier: 1 },
  { id: "s3", name: "Tüccar", desc: "Satış +%25", cost: 8, requires: ["s2"], effect: { sell: 0.25 }, page: 1, col: 0, tier: 2 },
  { id: "p1", name: "Çit Hakkı", desc: "Parsel -%15", cost: 2, requires: [], effect: { plotCost: 0.15 }, page: 1, col: 1, tier: 0 },
  { id: "p2", name: "Tapu", desc: "Parsel -%20", cost: 4, requires: ["p1"], effect: { plotCost: 0.2 }, page: 1, col: 1, tier: 1 },
  { id: "p3", name: "Çift. Ağası", desc: "Parsel -%25", cost: 8, requires: ["p2", "s2"], effect: { plotCost: 0.25 }, page: 1, col: 1, tier: 2 },
  // sayfa 2
  { id: "m1", name: "Bahar", desc: "Bahar büyüme +%25", cost: 3, requires: ["g1"], effect: { spring: 0.25 }, page: 2, col: 0, tier: 0 },
  { id: "m2", name: "Yaz", desc: "Yaz büyüme +%25", cost: 3, requires: ["m1"], effect: { summer: 0.25 }, page: 2, col: 0, tier: 1 },
  { id: "m3", name: "Sonbahar", desc: "Sonbahar büy. +%25", cost: 3, requires: ["m2"], effect: { autumn: 0.25 }, page: 2, col: 0, tier: 2 },
  { id: "w1", name: "Kış Serası", desc: "Kış büyüme +%50", cost: 4, requires: ["g2"], effect: { winter: 0.5 }, page: 2, col: 1, tier: 0 },
  { id: "w2", name: "Kış Isısı", desc: "Kış büyüme +%50", cost: 8, requires: ["w1"], effect: { winter: 0.5 }, page: 2, col: 1, tier: 1 },
  { id: "w3", name: "Mevsim Usta", desc: "Büyüme +%10", cost: 12, requires: ["w2", "m3"], effect: { growth: 0.1 }, page: 2, col: 1, tier: 2 },
  // sayfa 3
  { id: "c1", name: "Ucuz Malzeme", desc: "Malzeme -%25", cost: 3, requires: ["h1"], effect: { mergeCost: 0.25 }, page: 3, col: 0, tier: 0 },
  { id: "c2", name: "Şanslı Eller", desc: "Çift ürün %15", cost: 6, requires: ["c1"], effect: { mergeDouble: 0.15 }, page: 3, col: 0, tier: 1 },
  { id: "c3", name: "Usta Aşçı", desc: "Çift %15 malz -%25", cost: 12, requires: ["c2"], effect: { mergeDouble: 0.15, mergeCost: 0.25 }, page: 3, col: 0, tier: 2 },
];
