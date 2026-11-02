// Yaratık (boss) denge tablosu: çeşitli ilerleme düzeylerinde istek değeri, hero kirası ve çıkış aralıkları.
// Çalıştır: node game/tools/balance/boss.js   (bilgi amaçlı; sınır dışı değer varsa çıkış kodu 1)
const fs = require("fs");
const path = require("path");
const dir = path.join(__dirname, "..", "..", "src");
global.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const files = ["data/config", "data/crops", "data/seasons", "data/automation", "data/coop", "data/weather", "data/upgrades", "data/achievements", "data/goals", "data/recipes", "data/orders", "data/boss", "data/village", "data/metin", "data/hybrids", "data/factory", "data/skills", "format", "save", "farm", "village"];
const code = files.map((f) => fs.readFileSync(path.join(dir, f + ".js"), "utf8")).join("\n");
const api = new Function(code + "\nreturn { BOSS, newState, newBoss, newBossRequest, bossInterval, heroFee, itemPrice };")();
let x = 7; const rng = () => (x = (x * 1664525 + 1013904223) % 4294967296) / 4294967296;
const median = (a) => a.slice().sort((p, q) => p - q)[Math.floor(a.length / 2)];
let bad = 0;
console.log("satış  oturum çıkış  istek(değer)  kira   kira/istek  aralık(dk)");
for (const session of [1, 2, 3]) {
  for (const sold of [50, 400, 3000, 20000]) {
    for (const count of [0, 4]) {
      const s = api.newState(); s.boss = api.newBoss(); s.soldTotal = sold; s.boss.session = session; s.boss.count = count;
      const vals = [];
      for (let k = 0; k < 40; k++) { const r = api.newBossRequest(s, rng); vals.push(Object.entries(r.items).reduce((t, [id, n]) => t + n * (api.itemPrice(s, id) || 0), 0)); }
      const v = median(vals), fee = api.heroFee(s), iv = api.bossInterval(count, session) / 60;
      console.log(`${String(sold).padStart(5)}  ${session}       ${count}      ${String(Math.round(v)).padStart(9)}  ${String(fee).padStart(6)}  ${(fee / Math.max(1, v)).toFixed(2).padStart(9)}  ${iv.toFixed(1).padStart(8)}`);
      if (!(v > 0) || !(fee > 0) || iv < api.BOSS.minInterval / 60 - 1e-9) bad++;
    }
  }
}
console.log(bad ? `${bad} sınır dışı değer` : "denge tablosu makul");
process.exit(bad ? 1 : 0);
