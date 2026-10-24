// Hava olayları: yalnızca çevrimiçi oynarken, her 3-5 dk'da bir 45 sn sürer. Çevrimdışı oynamaz, kaydedilmez.
// mult: büyüme çarpanı. Olumsuz olaylar (mult < 1) sera seviyesi başına mitigation kadar hafifler (ceza = (1 - mult) * (1 - seviye * mitigation)).
const WEATHER = {
  minGap: 180,
  maxGap: 300,
  duration: 45,
  mitigation: 0.25,
  types: {
    rain: { name: "Yağmur", mult: 1.5, weight: 40 },
    drought: { name: "Kuraklık", mult: 0.6, weight: 30 },
    frost: { name: "Don", mult: 0.5, weight: 30, season: "winter" }, // yalnızca kışın
  },
};
