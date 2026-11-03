// Maden köyü denge verisi (en basit hâli: oynanış etkisini görmek için; sonra güncellenecek).
// Maden ocağı cevher, oduncu odun üretir (köy açıkken de kapalıyken de, çevrimdışı ilerlemez); demirci cevher + odundan alet yapar.
// Aletler, cevher ve odun Pazar'da yan köylere satılır (pazar.js).
const VILLAGE = {
  oreEvery: 12, woodEvery: 15, cap: 30, // saniyede bir birim; depo sınırı
  toolOre: 2, toolWood: 1, // 1 alet = 2 cevher + 1 odun
  toolPrice: 40, // alet taban fiyatı (yan köy talebiyle çarpılır)
};
// Pazar (en basit hâli): köylüler yan köylerden gelir, bir mal ister; istedikleri mal elde varsa tezgâha ya da köylüye dokununca satılır.
const PAZAR = {
  items: { ore: { name: "Cevher", price: 6 }, wood: { name: "Odun", price: 5 }, tool: { name: "Alet", price: VILLAGE.toolPrice } },
  order: ["ore", "wood", "tool"], // tezgâh sırası
  villages: [["Kuzey köy", 1.1], ["Doğu köy", 0.9], ["Batı köy", 1.3]], // [ad, fiyat çarpanı]
  spawnEvery: 5, maxVillagers: 5, waitSeconds: 25, walkSpeed: 38,
  leaveSpeed: 20, browsePause: 1.6, // alışverişten sonra yavaşça çıkış; tezgâh başında oyalanma (sn)
};
// Köy süsleri: meydana sırayla alınır (sadece görsel; kayıtta village.decor = alınan adet)
const VILLAGE_DECOR = [["Çiçek tarhı", 150], ["Fener", 400], ["Çeşme", 1000], ["Bayrak", 2500]]; // [ad, para]
