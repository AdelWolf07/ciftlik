// Maden köyü denge verisi (en basit hâli: oynanış etkisini görmek için; sonra güncellenecek).
// Maden ocağı cevher, oduncu odun üretir (köy açıkken de kapalıyken de, çevrimdışı ilerlemez); demirci cevher + odundan alet yapar.
// Aletler Pazar'da yan köylere satılır (market.js).
const VILLAGE = {
  oreEvery: 12, woodEvery: 15, cap: 30, // saniyede bir birim; depo sınırı
  toolOre: 2, toolWood: 1, // 1 alet = 2 cevher + 1 odun
  toolPrice: 40, // alet taban fiyatı (yan köy talebiyle çarpılır)
};
