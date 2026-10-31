// Uzun süreli oyun regresyon testi (K51): sahte saatle (Playwright page.clock) 60 dakikalık oyun, ara ara tıklama/satın alma/sipariş teslimi,
// 30 dakikalık çevrimdışı atlama (savedAt geri alınıp sayfa yeniden yüklenir), bir yeniden doğuş.
// Denetler: konsol hatası yok; durumda NaN/Infinity/negatif sayı yok; çevrimdışı dönüşte moneyDelta >= 0 (K41 senaryosu: ekici + elma ekili tarla);
// 60. dk sonunda >= 1 festival, >= 1 hava olayı, >= 3 sipariş teslimi; ortalama kare <= 25 ms, en uzun <= 100 ms (tek karelik adımların duvar saati).
// Çalıştır: node game/tools/test/play-uzun.js  (Playwright gerekir; ~3 dk). Hata varsa çıkış kodu 1.
const path = require("path");
const { chromium } = require("playwright");

const page_url = "file://" + path.join(__dirname, "..", "..", "index.html");
const SESSION = 3600, STEP_MS = 1000, OFFLINE_AT = 1800, OFFLINE_SECS = 1800, REBIRTH_AT = 3000;
const LIMITS = { orders: 3, frameAvg: 25, frameMax: 100 };
let failed = 0;
const ok = (c, msg) => { if (!c) { failed++; console.log("HATA:", msg); } else console.log("ok:", msg); };

// Sayfa içinde: botun sıradaki tıklaması (play.js ile aynı mantık)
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
  return { click: target ? screen(target) : null, overlayOpen: overlay.open || achOpen || ordOpen };
}

// Sayfa içinde: ara sıra alışveriş ve sipariş teslimi (tuş/tıklama dışı kısa yollar: yardımcı, koordinatör, tarla, sipariş)
function bot10s() {
  const out = [];
  for (let i = 0; i < state.orders.length; i++) if (canDeliver(state, i) && deliverOrder(state, i)) out.push("sipariş");
  for (const id of ["coord", "seller", "planter", "farmer"]) if ((id !== "seller" && id !== "coord" || !helperCount(state, id)) && state.money >= helperCost(state, id) * 1.2 && buyHelper(state, id)) out.push("yardımcı:" + id); // koordinatör ve satıcı bir kez, ilk sırada (siparişleri koordinatör planlar)
  if (state.money >= expansionCost(state) * 3 && buyPlot(state)) out.push("tarla");
  if (state.money >= henCost(state) * 8 && state.hens < COOP.maxHens && buyHen(state)) out.push("tavuk");
  for (const sk of SKILLS) if (state.skillPoints > 0 && buySkill(state, sk)) { out.push("yetenek"); break; }
  return out;
}

// Sayfa içinde: sayısal alanları gez (NaN/Infinity/negatif); facing -1 ve geçici geri sayımlar (...Clock) negatif olabilir
function badNumbers() {
  const bad = [];
  const walk = (o, p) => {
    if (typeof o === "number") { if (!Number.isFinite(o) || (o < 0 && !/facing$|Clock$/.test(p))) bad.push(`${p}=${o}`); return; }
    if (o && typeof o === "object") for (const k in o) walk(o[k], p + "." + k);
  };
  walk(state, "state");
  return bad.slice(0, 5);
}

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const page = await browser.newPage({ viewport: { width: 1152, height: 816 } });
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  page.on("dialog", (d) => d.accept());
  await page.addInitScript(() => { if (!sessionStorage.getItem("uzun")) { localStorage.removeItem("ciftlik-save"); sessionStorage.setItem("uzun", "1"); } }); // yalnızca ilk yüklemede yeni oyun
  await page.clock.install({ time: Date.parse("2026-01-01T12:00:00Z") });
  await page.goto(page_url);
  await page.clock.runFor(1000);

  const seen = { festival: 0, weather: 0, maxOrders: 0 }, frames = [], badAll = [], acts = {};
  const t0 = Date.now();
  let offlineRes = null, rebirthRes = null;
  for (let t = 1; t < SESSION; t += STEP_MS / 1000) {
    if (t % 2 < 1) {
      const d = await page.evaluate(botDecision);
      if (d.overlayOpen) await page.keyboard.press("Escape");
      if (d.click) await page.mouse.click(d.click.x, d.click.y);
    }
    if (t % 10 === 0) { for (const a of await page.evaluate(bot10s)) acts[a] = (acts[a] || 0) + 1; }
    if (t % 20 === 0) await page.keyboard.press("x"); // önce sipariş teslimi, sonra satış
    await page.clock.fastForward(STEP_MS); await page.clock.runFor(34);
    const s = await page.evaluate(() => ({ f: !!state.festival, w: !!state.weather, o: state.stats.orders }));
    if (s.f) seen.festival++; if (s.w) seen.weather++; seen.maxOrders = Math.max(seen.maxOrders, s.o);

    if (t % 300 === 0) { // her 5 dk: sayısal denetim ve tek karelik süre örnekleri
      const bad = await page.evaluate(badNumbers); if (bad.length) badAll.push(`${t} sn: ${bad.join(", ")}`);
      for (let i = 0; i < 12; i++) { const a = process.hrtime.bigint(); await page.clock.runFor(17); frames.push(Number(process.hrtime.bigint() - a) / 1e6); }
      console.log(`  ${t / 60} dk: ${Math.floor((Date.now() - t0) / 1000)} sn geçti`);
    }

    if (t === OFFLINE_AT) { // K41 senaryosu: ekici + elma ekili tarla, 30 dk çevrimdışı
      await page.evaluate(() => {
        overlay.open = false; state.farmers = Math.max(1, state.farmers); state.helpers.planter = Math.max(1, state.helpers.planter || 0); state.helpers.seller = Math.max(1, state.helpers.seller || 0); state.settings.plantMode = "selected";
        state.selectedCrop = "apple"; state.plots[0] = { crop: "apple", growth: 0.4 }; saveGame(state); window.saveGame = () => {}; // sayfa kapanırken kayıt savedAt'i ezmesin
        const raw = JSON.parse(localStorage.getItem(CONFIG.saveKey)); raw.savedAt = Date.now() - 1800 * 1000; localStorage.setItem(CONFIG.saveKey, JSON.stringify(raw));
      });
      await page.reload(); await page.clock.runFor(1000);
      offlineRes = await page.evaluate(() => ({ away: awayReport ? { seconds: awayReport.seconds, moneyDelta: awayReport.moneyDelta, worthDelta: awayReport.worthDelta, gained: awayReport.gained } : null, orders: state.stats.orders }));
      if (offlineRes) offlineRes.bad = await page.evaluate(badNumbers);
      await page.evaluate(() => { awayReport = null; });
      // satıcısız senaryo (hasat depoya girer, tohum parası düşer): para değil toplam değer (para + depo) düşmemeli
      offlineRes.noSeller = await page.evaluate(() => { const c = JSON.parse(JSON.stringify(state)); c.helpers.seller = 0; c.savedAt = Date.now() - 1800 * 1000; const r = simulateOffline(c, Date.now()); return r ? { worthDelta: r.worthDelta, moneyDelta: r.moneyDelta } : null; });
    }
    if (t === REBIRTH_AT) {
      rebirthRes = await page.evaluate(() => {
        while (state.plots.length < EXPANSION.maxPlots) state.plots.push(null);
        state.boss.session = Math.max(2, state.boss.session); state.soldTotal = Math.max(state.soldTotal, rebirthMinSold(state) + 1e6); const seeds0 = state.prestige.seeds, gain = rebirth(state);
        return { gain, seeds0, seeds: state.prestige.seeds, count: state.prestige.count, plots: state.plots.length };
      });
      rebirthRes.bad = await page.evaluate(badNumbers);
    }
  }

  const fin = await page.evaluate(() => ({ orders: state.stats.orders, harvests: state.harvests, money: Math.floor(state.money), sold: Math.floor(state.soldTotal), ord: JSON.stringify(state.orders.map((o) => (o.items ? o.items : o.wait))), inv: JSON.stringify(state.inventory).slice(0, 120) }));
  fin.bad = await page.evaluate(badNumbers);
  console.log(`60 dk sonu: ${fin.harvests} hasat, ${fin.orders} sipariş, satış ${fin.sold}, para ${fin.money}; işlemler ${JSON.stringify(acts)}; festival ${seen.festival} sn, hava ${seen.weather} sn; gerçek süre ${Math.floor((Date.now() - t0) / 1000)} sn\n  siparişler ${fin.ord}, depo ${fin.inv}`);
  ok(errors.length === 0, `konsolda hata yok${errors.length ? ": " + errors.slice(0, 3).join(" | ") : ""}`);
  ok(badAll.length === 0 && fin.bad.length === 0, `NaN/Infinity/negatif sayı yok${badAll.length || fin.bad.length ? ": " + badAll.concat(fin.bad).slice(0, 3).join(" | ") : ""}`);
  ok(offlineRes && offlineRes.away && offlineRes.away.seconds >= OFFLINE_SECS - 5, `çevrimdışı dönüş raporu var (${offlineRes && offlineRes.away ? Math.round(offlineRes.away.seconds) + " sn" : "yok"})`);
  ok(offlineRes && offlineRes.away && offlineRes.away.moneyDelta >= 0 && offlineRes.bad.length === 0, `çevrimdışı dönüşte para düşmez (moneyDelta ${offlineRes && offlineRes.away ? Math.round(offlineRes.away.moneyDelta) : "?"}, toplam değer ${offlineRes && offlineRes.away ? Math.round(offlineRes.away.worthDelta) : "?"})`);
  ok(offlineRes && offlineRes.noSeller && offlineRes.noSeller.worthDelta >= 0, `satıcısız çevrimdışı senaryoda toplam değer düşmez (para ${offlineRes && offlineRes.noSeller ? Math.round(offlineRes.noSeller.moneyDelta) : "?"}, değer ${offlineRes && offlineRes.noSeller ? Math.round(offlineRes.noSeller.worthDelta) : "?"})`);
  ok(rebirthRes && rebirthRes.gain > 0 && rebirthRes.seeds === rebirthRes.seeds0 + rebirthRes.gain && rebirthRes.count >= 1 && rebirthRes.bad.length === 0, `yeniden doğuş çalışır (${rebirthRes ? "+" + rebirthRes.gain + " tohum" : "yapılamadı"})`);
  ok(seen.festival > 0, `en az 1 festival yaşandı (${seen.festival} sn)`);
  ok(seen.weather > 0, `en az 1 hava olayı yaşandı (${seen.weather} sn)`);
  ok(fin.orders >= LIMITS.orders, `${fin.orders} sipariş teslim edildi (>= ${LIMITS.orders})`);
  const avg = frames.reduce((a, b) => a + b, 0) / frames.length, max = Math.max(...frames);
  ok(avg <= LIMITS.frameAvg, `ortalama kare süresi ${avg.toFixed(1)} ms (<= ${LIMITS.frameAvg})`);
  ok(max <= LIMITS.frameMax, `en uzun kare ${max.toFixed(1)} ms (<= ${LIMITS.frameMax})`);
  await browser.close();
  console.log(failed ? `${failed} hata` : "tüm uzun oyun testleri geçti");
  process.exit(failed ? 1 : 0);
})();
