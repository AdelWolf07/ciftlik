// Yeni sistemler için gerçek tıklamalı oynanış testi (K85): tüccar teklifi, hava önlemi, doğuş sonrası Altın Tohum ağacı, kovan/koyun kurup ürün satma.
// Sahte saatle (Playwright page.clock) arka planda tarla botu oynar; her sistem fare ile (ekran koordinatına tıklama) ve gerçek tuşla sınanır. Düğme bulunamazsa ("ulaşılamadı") test kırmızı olur.
// Kurulum (para, hayvan sayısı, stok) sayfada doğrudan yazılır; denetlenen şey tıklamayla ulaşılabilirlik ve sonuçtur. Her sistem için bir "ok" satırı yazılır.
// Çalıştır: node game/tools/test/play-sistemler.js [--hafif]   (--hafif: 3 dk oyun, CI için; varsayılan 20 dk oyun). Playwright gerekir; hata varsa çıkış kodu 1.
const path = require("path");
const { chromium } = require("playwright");

const page_url = "file://" + path.join(__dirname, "..", "..", "index.html");
const LIGHT = process.argv.includes("--hafif"), TOTAL = LIGHT ? 180 : 1200, STEP_MS = 1000;
let failed = 0;
const ok = (c, msg) => { if (!c) { failed++; console.log("HATA:", msg); } else console.log("ok:", msg); };

// Sayfada: botun sıradaki tıklaması (play.js ile aynı mantık)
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
  return { click: target ? screen(target) : null, busy: overlay.open || achOpen || ordOpen || traderOpen || setOpen || rebirthAsk };
}
// Sayfada: adı eşleşen tıklanabilir hedefin ekran koordinatı (bağlama göre erişilebilirlik hedef listesi); yoksa null
function targetPoint(arg) {
  const { src, fr } = arg;
  const re = new RegExp(src), list = kbTargets(), t = list.find((x) => re.test(x.name));
  if (!t) return null;
  const b = canvas.getBoundingClientRect(), k = b.width / canvas.width;
  return { name: t.name, x: b.left + (t.rect.x + t.rect.w * fr[0]) * k, y: b.top + (t.rect.y + t.rect.h * fr[1]) * k };
}
function badNumbers() {
  const bad = [];
  const walk = (o, p) => {
    if (typeof o === "number") { if (!Number.isFinite(o) || (o < 0 && !/facing$|Clock$/.test(p))) bad.push(`${p}=${o}`); return; }
    if (o && typeof o === "object") for (const k in o) walk(o[k], p + "." + k);
  };
  walk(state, "state");
  return bad.slice(0, 5);
}
// Sayfada: bütün sistemlerin gerektirdiği kurulum (para, hayvanlar, stok, bahar)
function setup() {
  welcomeOpen = false; awayReport = null; state.guide = 99; state.tutorial.done = true; state.settings.daylight = false;
  state.money = 5e6; state.soldTotal = Math.max(state.soldTotal, 2e8);
  while (state.plots.length < EXPANSION.maxPlots) state.plots.push(null);
  state.hens = COOP.maxHens; state.barn = true; state.cows = BARN.maxCows; state.seasonClock = 10;
  for (const id of CROP_ORDER) state.inventory[id] = Math.max(state.inventory[id] || 0, 30);
  state.inventory.egg = 30; state.inventory.milk = 30; state.inventory.cabbage = 40;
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

  let t = 0;
  const frames = [];
  // bir oyun saniyesi ilerler; bot arka planda tarlada çalışır (pencere açıkken durur)
  async function tick(bot = true) {
    if (bot && t % 2 === 0) {
      const d = await page.evaluate(botDecision);
      if (!d.busy && d.click) await page.mouse.click(d.click.x, d.click.y);
    }
    await page.clock.fastForward(STEP_MS); await page.clock.runFor(34); t++;
  }
  const wait = async (secs, bot = true) => { for (let i = 0; i < secs; i++) await tick(bot); };
  // koşul sağlanana kadar en çok `max` oyun saniyesi bekler (karakter yürüyüp etkileşir)
  async function until(fn, arg, max = 8) { for (let i = 0; i < max; i++) { if (await page.evaluate(fn, arg)) return true; await tick(false); } return page.evaluate(fn, arg); }
  // adı eşleşen hedefe fareyle tıkla; bulunamazsa hata
  async function clickName(re, what, fr = [0.5, 0.5]) {
    const p = await page.evaluate(targetPoint, { src: re.source, fr });
    if (!p) { ok(false, `ulaşılamadı: ${what || re}`); return false; }
    await page.mouse.click(p.x, p.y); await page.clock.runFor(120);
    return true;
  }
  await page.evaluate(setup);
  await wait(2, false);

  // 1) tüccar: sahneye teklifli tüccar koy, kampa tıkla, kabul edilebilir teklifi fareyle kabul et, adetli tohum al
  const T1 = Math.round(TOTAL * 0.05); await wait(T1 - t);
  await page.evaluate(() => { overlay.open = false; state.trader = { left: TRADER.stay, offers: newTraderOffers(state) }; });
  const trades0 = await page.evaluate(() => state.stats.trades);
  let opened = false;
  // K86: gezen hayvan kampın üstündeyken de tek tıklama kampı açar
  await page.evaluate(() => { state.hens = Math.max(state.hens, 1); const c = TRADER_CAMP, h = ROAMERS.hen; for (const [k, v] of [["x0", c.x + 12], ["x1", c.x + 12], ["y0", c.y + 4], ["y1", c.y + 4]]) Object.defineProperty(h, k, { value: v, configurable: true }); });
  await clickName(/^gezgin tüccar$/, "gezgin tüccar kampı", [0.5, 0.5]);
  opened = await until(() => traderOpen, null, 2);
  ok(opened, "tüccar: kampa tıklayınca pencere açılır");
  if (opened) {
    let tried = 0;
    for (let i = 0; i < 6; i++) {
      const can = await page.evaluate((i) => canAcceptOffer(state, i), i);
      if (can && await clickName(new RegExp(`^tüccar teklif ${i}$`), `tüccar teklif ${i}`)) tried++;
    }
    const seedOffer = await page.evaluate(() => state.trader.offers.findIndex((o) => o.type === "seed"));
    if (seedOffer >= 0 && await clickName(/^tüccar tohum 1 adet$/, "tüccar tohum satın alma")) tried++;
    const trades1 = await page.evaluate(() => state.stats.trades);
    ok(trades1 > trades0, `tüccar: teklif fareyle karşılandı (${trades1 - trades0} işlem, ${tried} tıklama)`);
    await page.keyboard.press("Escape");
  }
  await page.evaluate(() => { traderOpen = false; });

  // 2) hava önlemi: Önlem sekmesinden Örtü satın al
  await wait(Math.round(TOTAL * 0.12) - t);
  await page.evaluate(() => { overlay.open = true; overlay.tab = 9; });
  const cover0 = await page.evaluate(() => state.defenses.cover);
  if (await clickName(/^önlem cover$/, "Örtü önlemi düğmesi")) {
    ok(await page.evaluate((c) => state.defenses.cover === c + 1, cover0), "önlem: Örtü fareyle satın alındı");
  }
  await page.keyboard.press("Escape");

  // 3) doğuş ve ağaç: Çiftlik sekmesinden doğ, onay penceresini tıkla, doğuştan sonra Altın Tohum ağacından düğüm al
  await wait(Math.round(TOTAL * 0.25) - t);
  await page.evaluate(() => { overlay.open = true; overlay.tab = 5; overlay.farmView = 0; });
  const count0 = await page.evaluate(() => state.prestige.count);
  const gate = await page.evaluate(() => { state.boss.session = Math.max(2, state.boss.session); return canRebirth(state); }); // Kraken yenilmiş say
  ok(gate, "doğuş: koşullar sağlandı (16 tarla, yeterli satış)");
  if (gate && await clickName(/^yeniden doğ$/, "Çiftlik sekmesi doğuş düğmesi")) {
    if (await clickName(/^yeniden doğ$/, "doğuş kartındaki düğme") && await clickName(/^doğuş onayla$/, "doğuş onay düğmesi")) {
      ok(await page.evaluate((c) => state.prestige.count === c + 1 && state.prestige.seeds > 0, count0), "doğuş: onay penceresiyle yeniden doğuldu");
    }
  }
  for (let i = 0; i < 20 && await page.evaluate(() => typeof cineActive === "function" && cineActive()); i++) { await page.keyboard.press("Escape"); await page.clock.runFor(500); }
  await page.evaluate(() => { overlay.open = true; overlay.tab = 5; overlay.farmView = 0; });
  if (await clickName(/^tohum harca$/, "Tohum harca düğmesi")) {
    const ok1 = await clickName(/^tohum plots$/, "ağaç kökü (Geniş arazi)");
    ok(ok1 && await page.evaluate(() => (state.perks.plots || 0) === 1), "ağaç: kök düğüm fareyle alındı");
    const ok2 = await clickName(/^tohum golden$/, "ağaç ikinci düğüm (Altın göz)");
    ok(ok2 && await page.evaluate(() => (state.perks.golden || 0) === 1), "ağaç: kökün ardından açılan düğüm alındı");
  }
  await page.keyboard.press("Escape"); await page.evaluate(() => { overlay.open = false; });

  // 4) kovan ve koyun: tam kümes/ahırdan sonra kümese ve ahıra tıkla, ürünleri topla ve sat
  await wait(Math.round(TOTAL * 0.45) - t);
  await page.evaluate(setup);
  await page.evaluate(() => { state.selectedCrop = "carrot"; });
  const hives0 = await page.evaluate(() => state.hives), sheep0 = await page.evaluate(() => state.sheep);
  if (await clickName(/^kümes$/, "kümes (kovan)")) ok(await until((h) => state.hives === h + 1, hives0), "kovan: kümes doluyken tıklayınca kovan kuruldu");
  if (await clickName(/^ahır$/, "ahır (koyun)")) ok(await until((s) => state.sheep === s + 1, sheep0), "koyun: ahır doluyken tıklayınca koyun alındı");
  await page.evaluate(() => { state.hiveClock = HIVE.interval - 1; state.sheepClock = PEN.interval - 1; state.sheepFeed = 5; state.inventory.cabbage = 40; });
  await wait(Math.min(40, TOTAL - t - 30));
  const prod = await page.evaluate(() => ({ honey: state.inventory.honey || 0, wool: state.inventory.wool || 0, sh: state.stats.honey, sw: state.stats.wool }));
  ok(prod.sh >= 1 && prod.sw >= 1, `kovan ve koyun: bal ${prod.sh}, yün ${prod.sw} üretildi`);

  // 5) satış: X tuşuyla hepsini sat; bal ve yün satılır, para artar
  await page.evaluate(() => { state.hold = {}; overlay.open = false; });
  const before = await page.evaluate(() => ({ sold: state.soldTotal, honey: state.inventory.honey || 0, wool: state.inventory.wool || 0 }));
  await page.keyboard.press("x"); await page.clock.runFor(200);
  const after = await page.evaluate(() => ({ sold: state.soldTotal, honey: state.inventory.honey || 0, wool: state.inventory.wool || 0 }));
  ok(before.honey + before.wool > 0 && after.sold > before.sold && after.honey === 0 && after.wool === 0, `satış: X tuşu bal ve yünü sattı (+${Math.round(after.sold - before.sold)} satış)`);

  // kalan süreyi bot oynar; kare süreleri ve sayısal denetim
  await wait(Math.max(0, TOTAL - t));
  for (let i = 0; i < 30; i++) { const a = process.hrtime.bigint(); await page.clock.runFor(17); frames.push(Number(process.hrtime.bigint() - a) / 1e6); }
  const bad = await page.evaluate(badNumbers);
  ok(bad.length === 0, `NaN/Infinity/negatif sayı yok${bad.length ? ": " + bad.join(", ") : ""}`);
  const avg = frames.reduce((a, b) => a + b, 0) / frames.length;
  ok(avg <= 25, `ortalama kare süresi ${avg.toFixed(1)} ms (<= 25)`);
  ok(errors.length === 0, `konsolda hata yok${errors.length ? ": " + errors.slice(0, 3).join(" | ") : ""}`);
  await browser.close();
  console.log(failed ? `${failed} hata` : `tüm sistem oynanış testleri geçti (${TOTAL} sn oyun)`);
  process.exit(failed ? 1 : 0);
})();
