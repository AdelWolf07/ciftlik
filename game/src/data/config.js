// Denge ve sistem ayarları. Kod değiştirmeden buradan ayarlanır.
const CONFIG = {
  saveKey: "ciftlik-save",
  saveVersion: 34,
  autosaveSeconds: 10,
  startMoney: 10,
  maxOfflineSeconds: 30 * 60, // çevrimdışı kazanç deposu (bar) tabanı: 30 dk; yetenek ve Uzun uyku ile uzar
  maxOfflineCap: 90 * 60, // deponun en çok ulaşabileceği süre: 90 dk
  offlineRate: 0.3, // çevrimdışı verim: geçen sürenin yalnızca %30'u oynatılır (ekim, hasat, yardımcılar, hayvanlar)
  // yetenek puanı: n. puan için hasat sayısı = harvestPointBase + harvestPointStep * (n-1) (giderek zorlaşır)
  harvestPointBase: 8,
  harvestPointStep: 4,
  sellPerPoint: 15000, // satıştan kazanılan her bu kadar para için 1 yetenek puanı

  playerSpeed: 90, // karakter hızı (piksel/sn)
  carryCap: 8, // karakterin çantasına sığan ürün (depoya götürülür)
  seasonSeconds: 120,
};
