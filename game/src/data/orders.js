// Pazar siparişleri: aynı anda SLOTS sipariş. Teslim depodan yapılır; ödül = malzeme değeri x ödül çarpanı (1.5-2.5).
// Çevrimdışıyken sayaç işlemez ve yenilenmez. Kaç sipariş açık olduğu ve hangi ürünleri istediği ilerlemeye (soldTotal) bağlıdır.
const ORDERS = {
  slots: 3,
  minSeconds: 240, // bir siparişin süresi 4-6 dk
  maxSeconds: 360,
  refillSeconds: 30, // teslimden sonra yeni sipariş gelene kadar
  rewardMin: 2, // ödül = güncel satış değeri x 2-3 (evrimleşmiş istenirse x3)
  rewardMax: 3,
  evolvedReward: 3,
  evolvedChance: 0.08, // açık evrimleşmiş ürün başına olasılık (açılan tarif sayısıyla çarpılır), en çok evolvedMaxChance
  evolvedMaxChance: 0.6,
  pointEvery: 3, // her 3. teslimde 1 yetenek puanı
  // ürün: [istenen adet, açılma için gereken toplam satış]
  crops: {
    carrot: [20, 0], tomato: [12, 300], potato: [10, 3000], strawberry: [10, 20000],
    corn: [8, 80000], pumpkin: [8, 300000], apple: [6, 1000000],
    cabbage: [14, 2000], pepper: [10, 10000], melon: [8, 150000], grape: [6, 500000],
  },
  // evrimleşmiş ürün: [istenen adet, açılma için gereken toplam satış] (yetenek puanı verir)
  evolved: { fire_tomato: [1, 2000], golden_potato: [1, 30000], sweet_apple: [1, 600000], royal_pumpkin: [1, 600000],
    pickle: [1, 5000], hot_sauce: [1, 10000], meze: [1, 20000], melon_juice: [1, 150000], feast: [1, 300000], wine: [1, 1500000] },
};
