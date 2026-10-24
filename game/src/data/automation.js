// Otomasyon verisi. Çiftçi: her interval saniyede bir olgun tarlayı toplar ve aynı ürünü yeniden eker.
const FARMER = {
  baseCost: 25,
  costGrowth: 1.5, // her yeni çiftçi bir öncekinin 1.5 katı
  interval: 4, // bir çiftçinin iki toplama arası (saniye)
};

// Tarla genişletme: başlangıçta startPlots tarla var, her satın alma bir tarla ekler.
const EXPANSION = {
  startPlots: 9,
  maxPlots: 16,
  baseCost: 50,
  costGrowth: 1.6,
};
