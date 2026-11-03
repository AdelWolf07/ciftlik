// Maden köyü denge verisi (en basit hâli: oynanış etkisini görmek için; sonra güncellenecek).
// Maden ocağı cevher, oduncu odun üretir (köy açıkken de kapalıyken de, çevrimdışı ilerlemez); demirci cevher + odundan alet yapar.
// Aletler, cevher ve odun Pazar'da yan köylere satılır (pazar.js).
const VILLAGE = {
  oreEvery: 12, woodEvery: 15, cap: 30, // saniyede bir birim; depo sınırı
  toolOre: 2, toolWood: 1, // 1 alet = 2 cevher + 1 odun
  masterOre: 3, masterWood: 1, masterTools: 2, // Usta dövme (giriş serisi 7. gün tarifi): 3 cevher + 1 odun = 2 alet
  toolPrice: 40, // alet taban fiyatı (yan köy talebiyle çarpılır)
  toolSellBonus: 0.005, toolBonusCap: 10, // depodaki her alet çiftlik satış gelirine +%0,5 (en çok 10 alet = +%5); kayıt değişmez
};
// Pazar (en basit hâli): köylüler yan köylerden gelir, bir mal ister; istedikleri mal elde varsa tezgâha ya da köylüye dokununca satılır.
const PAZAR = {
  items: { ore: { name: "Cevher", price: 6 }, wood: { name: "Odun", price: 5 }, tool: { name: "Alet", price: VILLAGE.toolPrice } },
  order: ["ore", "wood", "tool"], // tezgâh sırası
  oreKinds: [["Bakır", 1], ["Demir", 1.1], ["Kömür", 0.8], ["Gümüş", 1.3], ["Altın", 1.8]], // köylü belirli bir cevher türü ister: [ad, fiyat çarpanı] (depoda tek "Cevher" sayacı, kayıt değişmez)
  villages: [["Kuzey köy", 1.1], ["Doğu köy", 0.9], ["Batı köy", 1.3]], // [ad, fiyat çarpanı]
  spawnEvery: 5, maxVillagers: 5, waitSeconds: 25, walkSpeed: 38,
  friendEvery: 8, friendMax: 5, friendBonus: 0.04, // köy dostluğu: her 8 satışta 1 seviye (en çok 5), seviye başına +%4 ödeme
  leaveSpeed: 20, browsePause: 1.6, // alışverişten sonra yavaşça çıkış; tezgâh başında oyalanma (sn)
};
