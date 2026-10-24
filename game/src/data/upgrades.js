// Yatırımlar: sınırsız seviyeli para harcama yeri. Seviye n maliyeti = baseCost * costGrowth^n; her seviye `per` kadar etki ekler
// (yetenek etkileriyle toplanır). Yeniden doğuşta sıfırlanır. 3. saatten sonra da harcanacak hedef bırakmak içindir.
const UPGRADES = {
  growth: { name: "Gübre Fabrikası", effect: "growth", per: 0.04, baseCost: 30000, costGrowth: 2 },
  sell: { name: "Pazar Tezgâhı", effect: "sell", per: 0.04, baseCost: 40000, costGrowth: 2 },
  harvest: { name: "Yardımcı Eğitimi", effect: "harvest", per: 0.05, baseCost: 25000, costGrowth: 2 },
};
const UPGRADE_ORDER = ["growth", "sell", "harvest"];
