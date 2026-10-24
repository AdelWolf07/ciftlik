// Yardımcılar: her biri interval saniyede bir iş yapar. Çiftçi olgun tarlayı toplayıp yeniden eker,
// satıcı depoyu satar (saklananlar hariç), ekici boş tarlaya seçili ürünü eker.
const HELPERS = {
  farmer: { name: "Çiftçi", desc: "Toplar ve yeniden eker", baseCost: 100, costGrowth: 1.7, interval: 6 },
  seller: { name: "Satıcı", desc: "Depoyu satar (saklananlar hariç)", baseCost: 400, costGrowth: 1.9, interval: 20 },
  fisher: { name: "Balıkçı", desc: "Gölde balık tutar", baseCost: 600, costGrowth: 1.9, interval: 25 },
  planter: { name: "Ekici", desc: "Boş tarlaya seçili ürünü eker", baseCost: 250, costGrowth: 1.8, interval: 5 },
};
const HELPER_ORDER = ["farmer", "seller", "planter", "fisher"];
const FARMER = HELPERS.farmer;

// Tarla genişletme: başlangıçta startPlots tarla var, her satın alma bir tarla ekler.
const EXPANSION = {
  startPlots: 9,
  maxPlots: 16,
  baseCost: 150,
  costGrowth: 2.1,
};
