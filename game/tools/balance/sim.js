// Denge simülasyonu: basit bir oyuncuyu oyunun gerçek mantığıyla (src/farm.js) 1 saat oynatır.
// Çalıştır: node game/tools/balance/sim.js [saniye=3600]
// Oyuncu: her 2 sn'de en çok 3 tarlaya dokunur (hasat+yeniden ekim), satar, parayla çiftçi/tarla/yetenek alır.
const fs = require("fs");
const path = require("path");
const dir = path.join(__dirname, "..", "..", "src");
global.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const files = ["data/config", "data/crops", "data/seasons", "data/automation", "data/coop", "data/recipes", "data/skills", "format", "save", "farm"];
const code = files.map((f) => fs.readFileSync(path.join(dir, f + ".js"), "utf8")).join("\n");
const api = new Function(code + "\nreturn { CONFIG, CROPS, CROP_ORDER, SEASONS, SKILLS, RECIPES, newState, advance, plantPlot, harvestPlot, sellAll, buyFarmer, buyPlot, buySkill, skillAvailable, farmerCost, expansionCost, canPlant, currentSeason, craft, canCraft, itemInfo };")();
const { CONFIG, CROPS, CROP_ORDER, SKILLS, RECIPES, newState, advance, plantPlot, harvestPlot, sellAll, buyFarmer, buyPlot, buySkill, skillAvailable, farmerCost, expansionCost, canPlant, currentSeason, craft, canCraft } = api;

const total = +process.argv[2] || 3600;
const s = newState();
const marks = new Set([60, 120, 300, 600, 900, 1200, 1800, 2400, 3000, 3600].filter((t) => t <= total));
const firsts = {};
const note = (k, t) => { if (!(k in firsts)) firsts[k] = t; };

function bestCrop() {
  let best = null, bestRate = -1;
  for (const id of CROP_ORDER) {
    const c = CROPS[id];
    if (!canPlant(s, id) || s.money < c.seedCost * 3) continue; // üç tohumluk parası yoksa bir üst ürüne geçme
    const rate = (c.sellPrice - c.seedCost) / (c.growSeconds / c.seasonMult[currentSeason(s).id]);
    if (rate > bestRate) { bestRate = rate; best = id; }
  }
  return best;
}

console.log("sn    para      tarla çiftçi yetenek hasat  mevsim   ilk yeni ürün");
for (let t = 1; t <= total; t++) {
  advance(s, 1);
  if (t % 2 === 0) {
    let actions = 3;
    for (let i = 0; i < s.plots.length && actions > 0; i++) {
      if (s.plots[i] && s.plots[i].growth >= 1) { harvestPlot(s, i); actions--; }
    }
    for (let i = 0; i < s.plots.length && actions > 0; i++) {
      if (!s.plots[i]) {
        const id = bestCrop();
        if (!id) { const c0 = CROPS.carrot; if (s.money >= c0.seedCost) { s.selectedCrop = "carrot"; if (plantPlot(s, i)) { actions--; } } continue; }
        s.selectedCrop = id;
        if (plantPlot(s, i)) { actions--; note("ekim:" + id, t); }
      }
    }
    for (const rec of RECIPES) if (canCraft(s, rec) && craft(s, rec)) note("birleştirme:" + rec.output, t);
    sellAll(s);
    // alışverişler: ucuz yetenek > çiftçi > tarla (maliyeti paranın dörtte birini aşmıyorsa)
    for (const sk of SKILLS.filter((x) => skillAvailable(s, x)).sort((a, b) => a.cost - b.cost)) {
      if (buySkill(s, sk)) note("yetenek:" + sk.id, t);
    }
    if (farmerCost(s) <= s.money * 0.25 && s.farmers < 8 && buyFarmer(s)) note("çiftçi" + s.farmers, t);
    if (expansionCost(s) <= s.money * 0.25 && buyPlot(s)) note("tarla" + s.plots.length, t);
  }
  if (marks.has(t)) {
    console.log(String(t).padEnd(5), String(Math.floor(s.money)).padEnd(9), String(s.plots.length).padEnd(5), String(s.farmers).padEnd(6), String(Object.keys(s.skills).length).padEnd(7), String(s.harvests).padEnd(6), currentSeason(s).id);
  }
}
console.log("\nilk görülme (sn):", Object.entries(firsts).map(([k, v]) => `${k}@${v}`).join("  "));
