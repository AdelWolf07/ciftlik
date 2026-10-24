// Otomasyon verisi. Çiftçi: her interval saniyede bir olgun tarlayı toplar ve aynı ürünü yeniden eker.
const FARMER = {
  baseCost: 100,
  costGrowth: 1.7, // her yeni çiftçi bir öncekinin 1.7 katı
  interval: 6, // bir çiftçinin iki toplama arası (saniye)
};

// Tarla genişletme: başlangıçta startPlots tarla var, her satın alma bir tarla ekler.
const EXPANSION = {
  startPlots: 9,
  maxPlots: 16,
  baseCost: 150,
  costGrowth: 2.1,
};
