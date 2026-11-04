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
  heroDelay: [120, 180], // ilk çıkıştan 2-3 dk sonra tüccar gelip hero'dan bahseder
  heroBase: 400, // kira = en az bu, ya da toplam satışın heroRate'i; oturum başına heroSession kadar artar, 2. kesimde heroCutMult katı
  heroRate: 0.03,
  heroSession: 0.25,
  heroCutMult: 1.5,
  repelScale: 0.5, // hero'nun ilk kesiminde (yaratık kaçarken) ceza ölçeği
  scarPlots: [2, 1 / 6], // yaratık ölünce yok olan tarla: en az 2 ya da tarlaların 1/6'sı
  scarAnimals: 0.2, // savaş izi: hayvanların bu kadarı yenir (en az 1)
  lore: [ // bekleme penceresinde görünen destansı tanım (satırlar ≤44 karakter); oturuma göre
    ["Derinlerin efendisi, kadim Kraken.", "Gelgit onunla yükselir, gemiler adını", "fısıldamaya bile korkar. Açlığı bitmez."],
    ["Kıyıların zırhlı kabusu, Yengeç Kral.", "Kıskaçları kayaları un ufak eder, kabuğu", "hiçbir kılıca teslim olmaz."],
  ],
  appearText: ["Denizler yarıldı! Kadim Kraken derinlerden yükseldi", "Kıyı titriyor! Zırhlı Yengeç Kral karaya çıktı"], // ortaya çıkış bildirimi
  names: ["Kraken", "Yengeç"], // oturuma göre; sonrası için son ad kullanılır
};
