// Gerçek oyun regresyon testi: sahte saatle (Playwright page.clock) 8 dakikalık tıklamalı bir oynanışı yürütür.
// Oyuncu botu fareyle tarlalara/depoya tıklar, X ile satar, F ile çiftçi alır; yeni oyuncunun ilk dakikalarını temsil eder.
// Denetler: ilk çiftçi <= 240 sn, 480 sn'de >= 100 hasat, konsolda hata yok, kare süresi <= 25 ms.
// Çalıştır: node game/tools/test/play.js  (Playwright gerekir; 2 dakikanın altında biter). Hata varsa çıkış kodu 1.
const path = require("path");
const { chromium } = require("playwright");

const page_url = "file://" + path.join(__dirname, "..", "..", "index.html");
const SESSION = 480, STEP_MS = 250; // oyun saniyesi, bot adımı
const LIMITS = { firstFarmer: 240, harvests: 100, frameMs: 25 };
let failed = 0;
const ok = (c, msg) => { if (!c) { failed++; console.log("HATA:", msg); } else console.log("ok:", msg); };

// Sayfa içinde: botun bir sonraki tıklaması (ekran koordinatı) ve tuşları
function botDecision() {
  const b = canvas.getBoundingClientRect(), k = b.width / canvas.width;
  const screen = (r) => ({ x: b.left + (r.x + r.w / 2) * k, y: b.top + (r.y + r.h / 2) * k });
  const p = state.player, carrying = carryCount(state) > 0, full = carryCount(state) >= carryCap(state);
  let best = null, bd = Infinity;
  state.plots.forEach((pl, i) => {
    const want = pl ? plotProgress(pl) >= 1 : canAffordSeed(state, state.selectedCrop);
    if (!want || (pl && full)) return;
    const r = plotRect(state, i), d = distToRect(p.x, p.y, r);
    if (d < bd) { bd = d; best = r; }
  });
  const target = full || (!best && carrying) ? DEPO : best;
  const keys = [];
  if (inventoryValue(state) > 0) keys.push("x");
  if (state.money >= helperCost(state, "farmer")) keys.push("f");
  else if (state.money >= expansionCost(state) * 2) keys.push("g");
  return { click: target ? screen(target) : null, keys, overlayOpen: overlay.open };
}

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const page = await browser.newPage({ viewport: { width: 1152, height: 816 } });
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  page.on("dialog", (d) => d.dismiss());
  await page.addInitScript(() => localStorage.removeItem("ciftlik-save"));
  await page.clock.install({ time: Date.parse("2026-01-01T12:00:00Z") });
  await page.goto(page_url);
  await page.clock.runFor(1000);

  let firstFarmer = null, t = 1;
  for (; t < SESSION; t += STEP_MS / 1000) {
    const d = await page.evaluate(botDecision);
    if (d.overlayOpen) await page.keyboard.press("Escape");
    if (d.click) await page.mouse.click(d.click.x, d.click.y);
    for (const key of d.keys) await page.keyboard.press(key);
    await page.clock.fastForward(STEP_MS); await page.clock.runFor(34);
    if (firstFarmer === null && (await page.evaluate(() => state.farmers)) > 0) firstFarmer = t;
  }

  const res = await page.evaluate(() => ({ harvests: state.harvests, farmers: state.farmers, money: Math.floor(state.money), sold: Math.floor(state.soldTotal), plots: state.plots.length }));
  console.log(`480 sn sonu: ${res.harvests} hasat, ${res.farmers} çiftçi, ${res.plots} tarla, satış ${res.sold}, para ${res.money}`);
  ok(firstFarmer !== null && firstFarmer <= LIMITS.firstFarmer, `ilk çiftçi ${firstFarmer === null ? "alınamadı" : firstFarmer.toFixed(0) + " sn"} (<= ${LIMITS.firstFarmer})`);
  ok(res.harvests >= LIMITS.harvests, `${res.harvests} hasat (>= ${LIMITS.harvests})`);

  // kare süresi: tek karelik adımların duvar saati ortalaması (çizim + güncelleme + sayfa gidiş-dönüşü)
  const times = [];
  for (let i = 0; i < 90; i++) { const t0 = process.hrtime.bigint(); await page.clock.runFor(17); times.push(Number(process.hrtime.bigint() - t0) / 1e6); }
  const avg = times.reduce((a, b) => a + b, 0) / times.length;
  ok(avg <= LIMITS.frameMs, `ortalama kare süresi ${avg.toFixed(1)} ms (<= ${LIMITS.frameMs})`);

  ok(errors.length === 0, `konsolda hata yok${errors.length ? ": " + errors.slice(0, 3).join(" | ") : ""}`);
  await browser.close();
  console.log(failed ? `${failed} hata` : "tüm oyun testleri geçti");
  process.exit(failed ? 1 : 0);
})();
