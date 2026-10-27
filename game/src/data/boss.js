// Yaratık (boss) ayarları. Tasarım: game/BOSS.md. Yalnızca çevrimiçi işler.
const BOSS = {
  firstAppear: 600, // ilk çıkış: 10. dakika
  warnAt: [180, 300], // ilk uyarı bildirimi 3-5. dakikada
  demandSeconds: 240, // çıkınca isteği karşılamak için süre
  interval: 720, // ilk teslimden sonraki çıkış aralığı (sn)
  shrink: 0.9, // her çıkışta aralık bu çarpanla kısalır
  minInterval: 480, // alt sınır: 8 dk
  items: [2, 3], // istekteki ürün çeşidi (oturum arttıkça üst sınır)
  qtyBase: 1.5, // miktar = sipariş miktarı x (qtyBase + qtyStep x çıkış sayısı) x (1 + 0,5 x (oturum-1))
  qtyStep: 0.25,
  qtyMaxMult: 4,
  scatterShare: 1 / 3, // eksik teslimde tarlaların bu kadarı dağılır (eksik oranıyla ölçeklenir, en az 1)
  lostShare: 1 / 3, // dağılanların bu kadarı yok olur
  animalShare: 0.25, // hayvanların bu kadarı yenir (eksik oranıyla ölçeklenir, en az 1)
  repairRate: 0.1, // dağılan tarlanın onarımı: tarla fiyatının %10'u (en az 10)
  rebuildSeconds: 60, // yok olan tarlanın yeniden kurulma süresi (normal fiyat + bu süre)
  names: ["Ahtapot", "Yengeç"], // oturuma göre; sonrası için son ad kullanılır
};
