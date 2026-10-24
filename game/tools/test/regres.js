// Ekran görüntüsü regresyonu (K48): sabit saat ve sabit rastgelelikle belirli ekranları kaydeder, bir önceki temel görüntüyle karşılaştırır.
// Çalıştır: node game/tools/test/regres.js            (fark > %2 ise uyarır, çıkış kodu 1; temel görüntü yoksa oluşturur)
//           node game/tools/test/regres.js --guncelle (kasıtlı görsel değişiklikte temelleri yeniler)
// Temeller: game/design/ekran/regres/ (masaustu-*.png, mobil-*.png); fark görüntüleri tools/test/out/regres-fark/ içine yazılır. CI yoktur, elle çalıştırılır.
// Karşılaştırma tarayıcı içinde yapılır (ek paket gerekmez): kanal başına 24'ten fazla fark eden piksel "farklı" sayılır.
const path = require("path");
const fs = require("fs");
const { chromium } = require("playwright");

const page_url = "file://" + path.join(__dirname, "..", "..", "index.html");
const BASE = path.join(__dirname, "..", "..", "design", "ekran", "regres");
const DIFF = path.join(__dirname, "out", "regres-fark");
const LIMIT = 0.02; // en çok %2 piksel farkı
const update = process.argv.includes("--guncelle");
fs.mkdirSync(BASE, { recursive: true }); fs.mkdirSync(DIFF, { recursive: true });
let failed = 0;
const ok = (c, msg) => { if (!c) { failed++; console.log("HATA:", msg); } else console.log("ok:", msg); };

// Sayfada: sabit bir oyun durumu kurar (rastgele ve zamandan bağımsız alanlar)
function setup() {
  state.money = 250000; state.soldTotal = 3e6; state.seasonClock = 130; state.farmers = 4; state.farmerClock = 0; state.harvests = 600; state.skillPoints = 4;
  state.helpers = { seller: 1, planter: 1, fisher: 1, coord: 1 }; state.hens = 3; state.barn = true; state.cows = 2; state.greenhouse = 1;
  state.skills = { core: true, toprak1: true, hasat1: true }; state.prestige = { seeds: 12, count: 1, soldAtLast: 0, base: 12 };
  state.inventory = { carrot: 14, tomato: 6, potato: 9, egg: 7, milk: 3, fruit_apple: 4, pickle: 2 }; state.hold = { egg: true }; state.carry = { carrot: 3 };
  const ids = ["carrot", "tomato", "potato", "pepper", "strawberry", "carrot", "tomato", "grape", "carrot"];
  state.plots = new Array(12).fill(null).map((_, i) => (i < 9 ? { crop: ids[i], growth: [0.1, 0.4, 0.7, 1, 0.25, 0.9, 0.55, 1, 0.8][i] } : null));
  state.orchard = [{ age: 900, clock: 10 }, { age: 400, clock: 0 }, null, null]; state.stats.fruit = 12;
  state.orders = [{ items: { carrot: 5 }, mult: 2, points: 1, left: 200 }, { items: { tomato: 4, carrot: 2 }, mult: 2.5, points: 1, left: 120 }, { wait: 12 }];
  state.achievements = { harvest1: true, harvest100: true, egg1: true }; state.player.x = 120; state.player.y = 200; state.player.facing = 1;
  state.weather = null; state.weatherClock = 1e6; state.boostLeft = 0; state.golden = null; state.goldenClock = 1e6; state.market = null; state.marketClock = 1e6; state.festival = null; state.festivalClock = 1e6; state.fishing = null;
  state.selectedCrop = "tomato"; state.guide = 99; walkTarget = null; overlay.open = false; achOpen = false; ordOpen = false;
}

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const screens = [], made = [], bad = [];
  for (const [name, vp] of [["masaustu", { width: 1152, height: 816 }], ["mobil", { width: 390, height: 844 }]]) {
    const page = await browser.newPage({ viewport: vp });
    page.on("pageerror", (e) => errors.push(`${name}: ${e.message}`));
    page.on("console", (m) => { if (m.type() === "error") errors.push(`${name} konsol: ${m.text()}`); });
    page.on("dialog", (d) => d.dismiss());
    await page.addInitScript(() => {
      localStorage.removeItem("ciftlik-save");
      let sd = 12345; Math.random = () => { sd = (sd * 1664525 + 1013904223) % 4294967296; return sd / 4294967296; }; // sabit rastgelelik
    });
    await page.clock.install({ time: Date.parse("2026-01-01T12:00:00Z") });
    await page.goto(page_url);
    await page.clock.pauseAt(Date.parse("2026-01-01T12:00:30Z")); // zaman yalnızca runFor ile ilerler (bire bir aynı kareler)
    await page.clock.runFor(800);
    await page.evaluate(setup);
    const shot = async (label, extra, arg) => { // her ekran temiz bir durumdan başlar (simülasyon sapması birikmesin)
      await page.evaluate(setup);
      if (extra) await page.evaluate(extra, arg);
      await page.clock.runFor(100);
      const file = `${name}-${label}.png`, p = path.join(BASE, file), buf = await page.locator("#game").screenshot();
      screens.push(file);
      if (update || !fs.existsSync(p)) { fs.writeFileSync(p, buf); made.push(file); return; }
      const r = await page.evaluate(async ([a, b]) => {
        const load = (u) => new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.src = u; });
        const [x, y] = await Promise.all([load(a), load(b)]);
        if (x.width !== y.width || x.height !== y.height) return { size: true };
        const c = document.createElement("canvas"); c.width = x.width; c.height = x.height; const g = c.getContext("2d");
        g.drawImage(x, 0, 0); const d1 = g.getImageData(0, 0, c.width, c.height).data; g.clearRect(0, 0, c.width, c.height); g.drawImage(y, 0, 0); const d2 = g.getImageData(0, 0, c.width, c.height).data;
        const out = g.createImageData(c.width, c.height); let n = 0;
        for (let i = 0; i < d1.length; i += 4) {
          const diff = Math.abs(d1[i] - d2[i]) > 24 || Math.abs(d1[i + 1] - d2[i + 1]) > 24 || Math.abs(d1[i + 2] - d2[i + 2]) > 24;
          if (diff) { n++; out.data[i] = 255; out.data[i + 1] = 0; out.data[i + 2] = 0; out.data[i + 3] = 255; } else { out.data[i] = d2[i] >> 2; out.data[i + 1] = d2[i + 1] >> 2; out.data[i + 2] = d2[i + 2] >> 2; out.data[i + 3] = 255; }
        }
        g.putImageData(out, 0, 0);
        return { ratio: n / (d1.length / 4), diff: n ? c.toDataURL("image/png") : null };
      }, ["data:image/png;base64," + fs.readFileSync(p).toString("base64"), "data:image/png;base64," + buf.toString("base64")]);
      if (r.size) { bad.push(`${file}: boyut değişti`); return; }
      if (r.ratio > LIMIT) { bad.push(`${file}: %${(r.ratio * 100).toFixed(1)} fark`); fs.writeFileSync(path.join(DIFF, file), Buffer.from(r.diff.split(",")[1], "base64")); fs.writeFileSync(path.join(DIFF, file.replace(".png", "-yeni.png")), buf); }
    };

    await shot("oyun");
    const tabs = await page.evaluate(() => OV_TABS.length);
    for (let t = 0; t < tabs; t++) await shot(`sekme${t}`, (t) => { overlay.open = true; overlay.tab = t; overlay.farmView = 0; }, t);
    await shot("tohum-harca", () => { overlay.open = true; overlay.tab = 5; overlay.farmView = 1; overlay.perkScroll = 0; });
    await shot("basarim", () => { achOpen = true; });
    await shot("siparis", () => { ordOpen = true; });
    await shot("hava-festival", () => { state.weather = { type: "drought", left: 60 }; state.festival = { left: 90 }; });
    for (const [lbl, ph] of [["isik-sabah", 0.3], ["isik-aksam", 0.7], ["isik-gece", 0.9]]) await shot(lbl, (ph) => { state.seasonClock = ph * CONFIG.seasonSeconds; }, ph); // T53: gün ışığı evreleri (sabah uzun sol gölge, akşam turuncu, gece pencere ışığı)
    await page.close();
  }
  ok(errors.length === 0, "konsolda hata yok" + (errors.length ? ": " + errors.slice(0, 3).join(" | ") : ""));
  if (made.length) console.log(`${update ? "güncellendi" : "yeni temel"} (${made.length}): ${made.join(", ")}`);
  ok(screens.length >= 12, `${screens.length} ekran (>= 12)`);
  ok(bad.length === 0, bad.length ? `görüntü farkı: ${bad.join("; ")} (fark: tools/test/out/regres-fark/; kasıtlıysa --guncelle)` : `tüm ekranlar temelle aynı (<= %${LIMIT * 100})`);
  await browser.close();
  console.log(failed ? `${failed} hata` : "ekran regresyonu temiz");
  process.exit(failed ? 1 : 0);
})();
