// Yetenek ağacı. Her düğüm: id, ad, açıklama, maliyet (yetenek puanı), requires (önce açılması gerekenler),
// effect (toplanan bonuslar: growth = büyüme hızı, harvest = çiftçi toplama hızı; 0.1 = %10),
// branch/tier düğümün ağaçtaki yeri (çizim için). Yeni düğüm eklemek için bu listeye satır eklemek yeter.
const SKILL_BRANCHES = [
  { id: "growth", name: "Büyüme" },
  { id: "harvest", name: "Toplama" },
];

const SKILLS = [
  { id: "g1", name: "Sulama", desc: "Büyüme +%10", cost: 1, requires: [], effect: { growth: 0.1 }, branch: "growth", tier: 0 },
  { id: "g2", name: "Gübre", desc: "Büyüme +%15", cost: 2, requires: ["g1"], effect: { growth: 0.15 }, branch: "growth", tier: 1 },
  { id: "g3", name: "Sera Tohumu", desc: "Büyüme +%25", cost: 4, requires: ["g2"], effect: { growth: 0.25 }, branch: "growth", tier: 2 },
  { id: "h1", name: "Çevik Eller", desc: "Toplama +%20", cost: 1, requires: [], effect: { harvest: 0.2 }, branch: "harvest", tier: 0 },
  { id: "h2", name: "Eğitim", desc: "Toplama +%30", cost: 2, requires: ["h1"], effect: { harvest: 0.3 }, branch: "harvest", tier: 1 },
  { id: "h3", name: "Hasat Ustası", desc: "Toplama +%50", cost: 4, requires: ["h2"], effect: { harvest: 0.5 }, branch: "harvest", tier: 2 },
];
