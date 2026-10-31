// Uzun süre açık oyun (K92): hızlandırılmış 2 saatlik oyun (oyunun kendi update(1) adımı, sayfa içinde) boyunca bellek, kayıt boyutu ve adım süresi ölçülür.
// Denetler: kayıt (localStorage) < 200 KB; JS yığını (GC sonrası) 1. saatten 2. saat sonuna < %20 artar; geçmiş dizileri sınırında; konsol hatası yok; NaN/Infinity/negatif yok;
// ortalama adım süresi bütçede; düşük güç modunda (PERF.auto) kare çizimi bütçede.
// Çalıştır: node game/tools/test/uzun-bellek.js [--hafif]   (--hafif: 40 dk oyun, CI için ~20 sn; varsayılan 120 dk, ~1 dk). Playwright gerekir.
const path = require("path");
const { chromium } = require("playwright");

const page_url = "file://" + path.join(__dirname, "..", "..", "index.html");
const HAFIF = process.argv.includes("--hafif");
const TOTAL = (HAFIF ? 40 : 120) * 60; // oyun saniyesi
const LIMITS = { saveKB: 200, heapGrowth: 0.2, heapSlackMB: 2, // yığın ~3 MB iken yüzde ölçüsü gürültülü: 2 MB altı artış da geçer
   stepMs: 8, lowPowerFrameMs: 25 };
let failed = 0;
const ok = (c, msg) => { if (!c) { failed++; console.log("HATA:", msg); } else console.log("ok:", msg); };

// Sayfa içinde: bot adımı (yardımcı, tarla, hayvan, yetenek alır; sipariş teslim eder; hepsini satar; arada yeniden doğar)
function bot() {
  for (let i = 0; i < state.orders.length; i++) if (canDeliver(state, i)) deliverOrder(state, i);
  for (const id of ["coord", "seller", "planter", "farmer"]) if (state.money >= helperCost(state, id) * 1.2) buyHelper(state, id);
  if (state.money >= expansionCost(state) * 3) buyPlot(state);
  if (state.money >= henCost(state) * 8 && state.hens < COOP.maxHens) buyHen(state);
  for (const sk of SKILLS) if (state.skillPoints > 0 && buySkill(state, sk)) break;
  for (const id of UPGRADE_ORDER) buyUpgrade(state, id);
  buyGreenhouse(state);
  for (let i = 0; i < ORCHARD.trees.length; i++) buyTree(state, i);
  for (const id of DEFENSE_ORDER) buyDefense(state, id);
  depositCarry(state); sellAll(state);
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

// Sayfa içinde: bir dilim oyun (saniye sayısı kadar update(1)); döndürdüğü: adım başına ms
function oyna(secs) {
  const t0 = performance.now();
  for (let i = 0; i < secs; i++) {
    update(1);
    if (i % 10 === 0) bot();
    if (i % 600 === 599) { state.boss.session = Math.max(2, state.boss.session); state.soldTotal = Math.max(state.soldTotal, rebirthMinSold(state) + 1e6); if (canRebirth(state)) rebirth(state); } // 10 dk'da bir doğuş: tur geçmişi ve kayıt alanları büyür
  }
  return (performance.now() - t0) / secs;
}

// Sayfa içinde: büyüyebilecek dizi ve sözlüklerin uzunluğu ile kayıt boyutu
function boyut() {
  const r = state.records || {};
  saveGame(state);
  const raw = localStorage.getItem(CONFIG.saveKey) || "";
  return {
    saveKB: raw.length / 1024, sold: Math.round(state.soldTotal), plots: state.plots.length, rebirths: state.prestige.count,
    rateHist: (r.rateHist || []).length, tourHist: (r.tourHist || []).length, srcSold: Object.keys(r.srcSold || {}).length,
    defLog: defLog.length, orders: state.orders.length, notes: noticeQueue.length, parts: typeof parts !== "undefined" ? parts.length : 0,
  };
}

(async () => {
  const browser = await chromium.launch({ args: ["--js-flags=--expose-gc"] });
  const errors = [];
  const page = await browser.newPage({ viewport: { width: 1152, height: 816 } });
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  page.on("dialog", (d) => d.accept());
  await page.addInitScript(() => { try { localStorage.clear(); } catch (e) { /* yok say */ } });
  await page.goto(page_url);
  await page.waitForTimeout(500);
  await page.evaluate(() => { welcomeOpen = false; state.money = 2e7; state.farmers = 1; state.helpers.planter = 1; state.helpers.seller = 1; }); // zengin başlangıç: her yatırım erken açılır, doğuşlar sıklaşır (büyüyen kayıt alanlarını zorlar)
  await page.addScriptTag({ content: [bot, badNumbers, oyna, boyut].map(String).join("\n") }); // yardımcılar sayfanın genel alanına
  const cdp = await page.context().newCDPSession(page);
  const heap = async () => { await cdp.send("HeapProfiler.collectGarbage"); await cdp.send("HeapProfiler.collectGarbage"); const m = (await cdp.send("Runtime.getHeapUsage")); return m.usedSize / 1048576; };

  const stepMs = [], marks = [];
  const bad = [];
  for (let t = 0; t < TOTAL; t += 600) { // 10 dk'lık dilimler
    stepMs.push(await page.evaluate("oyna(600)"));
    const bn = await page.evaluate("badNumbers()"); if (bn.length) bad.push(`${(t + 600) / 60} dk: ${bn.join(", ")}`);
    const m = { min: (t + 600) / 60, heap: await heap(), ...(await page.evaluate("boyut()")) };
    marks.push(m);
    console.log(`  ${m.min} dk: yığın ${m.heap.toFixed(1)} MB, kayıt ${m.saveKB.toFixed(1)} KB, adım ${stepMs[stepMs.length - 1].toFixed(2)} ms, geçmiş ${m.rateHist}/${m.tourHist}, bildirim ${m.notes}, parçacık ${m.parts}, satış ${m.sold}, tarla ${m.plots}, doğuş ${m.rebirths}`);
  }

  // düşük güç modunda kare çizimi (draw) süresi
  const lp = await page.evaluate(() => { PERF.auto = true; const a = []; for (let i = 0; i < 60; i++) { const t0 = performance.now(); draw(); a.push(performance.now() - t0); } PERF.auto = false; return a.reduce((x, y) => x + y, 0) / a.length; });

  const last = marks[marks.length - 1], half = marks[Math.floor(marks.length / 2) - 1];
  const maxKB = Math.max(...marks.map((m) => m.saveKB));
  ok(errors.length === 0, `konsolda hata yok${errors.length ? ": " + errors.slice(0, 3).join(" | ") : ""}`);
  ok(bad.length === 0, `NaN/Infinity/negatif sayı yok${bad.length ? ": " + bad.slice(0, 3).join(" | ") : ""}`);
  ok(maxKB < LIMITS.saveKB, `kayıt boyutu en çok ${maxKB.toFixed(1)} KB (< ${LIMITS.saveKB})`);
  const growth = (last.heap - half.heap) / half.heap;
  ok(growth < LIMITS.heapGrowth || last.heap - half.heap < LIMITS.heapSlackMB, `yığın ${half.min}. dk ${half.heap.toFixed(1)} MB -> ${last.min}. dk ${last.heap.toFixed(1)} MB (artış %${(growth * 100).toFixed(1)}, < %${LIMITS.heapGrowth * 100} ya da < ${LIMITS.heapSlackMB} MB)`);
  ok(marks.every((m) => m.rateHist <= 60 && m.tourHist <= 8 && m.defLog <= 3 && m.notes <= 3), `geçmiş dizileri ve bildirim kuyruğu sınırda (hız ${last.rateHist}/60, tur ${last.tourHist}/8, önlem günlüğü ${last.defLog}/3, bildirim ${last.notes}/3)`);
  const avg = stepMs.reduce((a, b) => a + b, 0) / stepMs.length;
  ok(avg < LIMITS.stepMs, `ortalama oyun adımı ${avg.toFixed(2)} ms (< ${LIMITS.stepMs})`);
  ok(lp < LIMITS.lowPowerFrameMs, `düşük güç modunda ortalama kare ${lp.toFixed(1)} ms (< ${LIMITS.lowPowerFrameMs})`);
  await browser.close();
  console.log(failed ? `${failed} hata` : "tüm uzun süre açık oyun testleri geçti");
  process.exit(failed ? 1 : 0);
})();
