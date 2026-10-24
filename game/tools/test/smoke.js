// Duman testi: veri tutarlılığı, kayıt göçleri, bozuk kayıt, temel oyun mantığı.
// Çalıştır: node game/tools/test/smoke.js  (hata varsa çıkış kodu 1)
const fs = require("fs");
const path = require("path");
const store = {};
global.localStorage = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };
const dir = path.join(__dirname, "..", "..", "src");
const files = ["data/config", "data/crops", "data/seasons", "data/automation", "data/recipes", "data/skills", "format", "save", "farm"];
const code = files.map((f) => fs.readFileSync(path.join(dir, f + ".js"), "utf8")).join("\n");
const g = new Function(code + "\nreturn { CONFIG, CROPS, CROP_ORDER, SEASONS, EVOLVED, EVOLVED_ORDER, RECIPES, SKILLS, EXPANSION, formatNumber, newState, loadGame, saveGame, advance, plantPlot, harvestPlot, sellAll, craft, canCraft, buyFarmer, buyPlot, expansionCost, buySkill, skillAvailable, simulateOffline, plantBlockReason, harvestPoints, inventoryValue };")();

let failed = 0;
const ok = (cond, msg) => { if (!cond) { failed++; console.log("HATA:", msg); } };
const eq = (a, b, msg) => ok(a === b, `${msg}: beklenen ${b}, gelen ${a}`);

// --- veri tutarlılığı
for (const id of g.CROP_ORDER) {
  const c = g.CROPS[id];
  ok(c && c.seedCost > 0 && c.growSeconds > 0 && c.sellPrice > c.seedCost, `ürün ${id} fiyatları`);
  ok(g.SEASONS.every((s) => c.seasonMult[s.id] > 0), `ürün ${id} mevsim çarpanları`);
  ok(!c.plantSeasons || c.plantSeasons.every((s) => g.SEASONS.some((x) => x.id === s)), `ürün ${id} plantSeasons`);
}
eq(Object.keys(g.CROPS).length, g.CROP_ORDER.length, "CROP_ORDER tüm ürünleri kapsıyor");
for (const r of g.RECIPES) {
  ok(g.EVOLVED[r.output], `tarif çıktısı ${r.output}`);
  ok(Object.keys(r.inputs).every((i) => g.CROPS[i] || g.EVOLVED[i]), `tarif malzemeleri ${r.output}`);
}
eq(g.EVOLVED_ORDER.length, Object.keys(g.EVOLVED).length, "EVOLVED_ORDER tamam");
const ids = g.SKILLS.map((s) => s.id);
eq(new Set(ids).size, ids.length, "yetenek id'leri tekil");
ok(g.SKILLS.every((s) => s.requires.every((r) => ids.includes(r))), "yetenek şartları var");
{
  const open = new Set(); let ch = true;
  while (ch) { ch = false; for (const s of g.SKILLS) if (!open.has(s.id) && s.requires.every((r) => open.has(r))) { open.add(s.id); ch = true; } }
  eq(open.size, ids.length, "tüm yetenekler ulaşılabilir (döngü yok)");
}

// --- sayı biçimi
eq(g.formatNumber(999), "999", "999"); eq(g.formatNumber(1000), "1K", "1000"); eq(g.formatNumber(1234), "1.2K", "1234");
eq(g.formatNumber(999999), "1M", "999999"); eq(g.formatNumber(3.4e6), "3.4M", "3.4e6"); eq(g.formatNumber(1e21), "1.00e21", "1e21");
eq(g.formatNumber(-1500), "-1.5K", "negatif");

// --- kayıt: yeni oyun, gidiş-dönüş, v1'den zincir, bozuk kayıt
const fresh = g.newState();
eq(fresh.version, g.CONFIG.saveVersion, "yeni kayıt sürümü"); eq(fresh.plots.length, g.EXPANSION.startPlots, "başlangıç tarlası");
fresh.money = 123; g.saveGame(fresh); eq(g.loadGame().money, 123, "kayıt gidiş-dönüş");
store[g.CONFIG.saveKey] = JSON.stringify({ version: 1, money: 7, plots: [{ crop: "tomato", plantedAt: Date.now() - 7500 }, null, null, null, null, null, null, null, null], inventory: { carrot: 2 }, selectedCrop: "carrot", savedAt: 1 });
{
  const m = g.loadGame();
  eq(m.version, g.CONFIG.saveVersion, "v1 -> güncel sürüm"); eq(m.money, 7, "v1 para korunur"); eq(m.inventory.carrot, 2, "v1 depo korunur");
  ok(m.plots[0] && m.plots[0].crop === "tomato" && Math.abs(m.plots[0].growth - 0.1875) < 0.05, "v1 büyüme taşındı");
  ok(Number.isFinite(m.farmers) && m.skills && m.crafted && m.hold, "v1 yeni alanlar eklendi");
}
for (const bad of ["{", "null", "[]", "123", JSON.stringify({ version: "x" }), JSON.stringify({ version: 99 })]) {
  store[g.CONFIG.saveKey] = bad;
  const m = g.loadGame();
  ok(Array.isArray(m.plots) && m.plots.length >= g.EXPANSION.startPlots, `bozuk kayıt ${bad.slice(0, 12)} yüklenir`);
}
store[g.CONFIG.saveKey] = JSON.stringify({ version: g.CONFIG.saveVersion, money: "abc", plots: [{ crop: "yok", growth: 1 }, { crop: "carrot", growth: 5 }], inventory: { carrot: -3, yok: 4, tomato: 2.7 }, skills: { g1: true, yok: true }, farmers: -2, selectedCrop: "yok", seasonClock: null });
{
  const m = g.loadGame();
  eq(m.money, g.CONFIG.startMoney, "geçersiz para varsayılana döner"); eq(m.plots[0], null, "bilinmeyen ürünlü tarla boşalır");
  eq(m.plots[1].growth, 1, "büyüme 1'e kısıtlanır"); eq(m.inventory.carrot, undefined, "eksi stok atılır"); eq(m.inventory.yok, undefined, "bilinmeyen ürün atılır");
  eq(m.inventory.tomato, 2, "kesirli stok aşağı yuvarlanır"); eq(m.skills.yok, undefined, "bilinmeyen yetenek atılır");
  eq(m.farmers, 0, "eksi çiftçi 0"); eq(m.selectedCrop, g.CROP_ORDER[0], "geçersiz seçili ürün"); eq(m.seasonClock, 0, "geçersiz mevsim saati");
}

// --- oyun mantığı
{
  const s = g.newState(); s.money = 100;
  ok(g.plantPlot(s, 0), "ekim"); eq(s.money, 100 - g.CROPS.carrot.seedCost, "tohum parası düşer");
  ok(!g.harvestPlot(s, 0), "olgun değilken hasat olmaz");
  g.advance(s, 1000); ok(g.harvestPlot(s, 0), "olgun hasat"); eq(s.inventory.carrot, 1, "depoya girer");
  eq(g.sellAll(s), g.CROPS.carrot.sellPrice, "satış tutarı");
  s.selectedCrop = "corn"; ok(!g.plantPlot(s, 1) && /yalnızca/.test(g.plantBlockReason(s, 1)), "mevsim dışı ekim engellenir");
  s.seasonClock = g.CONFIG.seasonSeconds * 1; s.money = 1000; ok(g.plantPlot(s, 1), "mevsiminde ekilir");
  s.money = 0; s.selectedCrop = "carrot"; ok(!g.plantPlot(s, 2) && /Yetersiz/.test(g.plantBlockReason(s, 2)), "para yetmezse engel");
  s.money = 1e9; while (g.buyPlot(s)); eq(s.plots.length, g.EXPANSION.maxPlots, "tarla üst sınırı"); eq(g.expansionCost(s), Infinity, "üst sınırda maliyet sonsuz");
  s.inventory = { tomato: 2, carrot: 3 }; ok(g.craft(s, g.RECIPES[0]) && s.inventory.fire_tomato >= 1, "birleştirme");
  s.hold = { fire_tomato: true }; const before = s.inventory.fire_tomato; g.sellAll(s); eq(s.inventory.fire_tomato, before, "saklanan ürün satılmaz");
  s.skillPoints = 1; ok(g.buySkill(s, g.SKILLS.find((x) => x.id === "g1")) && !g.buySkill(s, g.SKILLS.find((x) => x.id === "g3")), "yetenek alımı ve şart");
}
{
  const s = g.newState(); s.farmers = 1; s.money = 50; s.plots[0] = { crop: "carrot", growth: 0 };
  s.savedAt = Date.now() - 3600 * 1000;
  const away = g.simulateOffline(s, Date.now());
  ok(away && away.seconds === 3600 && s.harvests > 0, "çevrimdışı kazanç çiftçiyle çalışır");
  s.savedAt = Date.now() + 5000; eq(g.simulateOffline(s, Date.now()), null, "gelecek tarihli kayıt yok sayılır");
  s.savedAt = Date.now() - 100 * 3600 * 1000; eq(g.simulateOffline(s, Date.now()).seconds, g.CONFIG.maxOfflineSeconds, "çevrimdışı üst sınır");
}
eq(g.harvestPoints(7), 0, "7 hasat 0 puan"); eq(g.harvestPoints(8), 1, "8 hasat 1 puan"); eq(g.harvestPoints(20), 2, "20 hasat 2 puan");

console.log(failed ? `${failed} hata` : "tüm kontroller geçti");
process.exit(failed ? 1 : 0);
