// Denge ve sistem ayarları. Kod değiştirmeden buradan ayarlanır.
const CONFIG = {
  saveKey: "ciftlik-save",
  saveVersion: 14,
  autosaveSeconds: 10,
  startMoney: 10,
  maxOfflineSeconds: 8 * 3600, // çevrimdışı kazanç üst sınırı
  // yetenek puanı: n. puan için hasat sayısı = harvestPointBase + harvestPointStep * (n-1) (giderek zorlaşır)
  harvestPointBase: 8,
  harvestPointStep: 4,
  sellPerPoint: 15000, // satıştan kazanılan her bu kadar para için 1 yetenek puanı

  playerSpeed: 90, // karakter hızı (piksel/sn)
  carryCap: 8, // karakterin çantasına sığan ürün (depoya götürülür)
  seasonSeconds: 120,
};
