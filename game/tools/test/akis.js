// İlk 10 dakika ve yeniden doğuş sonrası akış testi (K54): sahte saatle (Playwright page.clock) yeni oyuncunun ilk dakikalarını oynar,
// ardından bir yeniden doğuş yapıp ilk 10 dakikayı yine oynar. Kilometre taşı zamanlarını yazar, hedef kaçarsa çıkış kodu 1 verir.
// Hedefler: ilk satış <= 60 sn, ilk yardımcı <= 8 dk, ilk tarla genişlemesi <= 14 dk; yeniden doğuştan sonraki ilk 10 dk'da >= 3 yeni hedef/kilidi açılışı;
// iki hedef arası hiçbir zaman 5 dakikadan uzun "yapacak şey yok" boşluğu olmaz.
// "Hedef" = botun yaptığı bir satın alma (yardımcı, tarla, tavuk, ahır, inek, sera, yetenek, yükseltme, ağaç), bir sipariş teslimi, bir görev ya da yeni bir başarım.
// "Boşluk" ölçümü bot satın alma politikasıyla yapılır: hedefler arası süre, o sırada alınabilir bir şey olmadığını (yani oyuncunun beklediğini) gösterir.
// Çalıştır: node game/tools/test/akis.js  (Playwright gerekir; ~1 dk).
const path = require("path");
const { chromium } = require("playwright");

const page_url = "file://" + path.join(__dirname, "..", "..", "index.html");
const FIRST_MIN = 600, AFTER_MIN = 600, STEP_MS = 1000, GAP_MAX = 300;
const LIMITS = { firstSale: 60, firstHelper: 480, firstPlot: 840, goalsAfterRebirth: 3 };
let failed = 0;
const ok = (c, msg) => { if (!c) { failed++; console.log("HATA:", msg); } else console.log("ok:", msg); };

// Sayfada: botun sıradaki tıklaması (play-uzun.js ile aynı)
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

// Sayfada: her saniye ucuz olandan alışveriş + hedef sayacı. Dönüş: bu adımda olan hedefler
function botStep() {
  const out = [];
  const w = window.__akis = window.__akis || { orders: state.stats.orders, quests: state.stats.quests, ach: Object.keys(state.achievements).length };
  for (let i = 0; i < state.orders.length; i++) if (canDeliver(state, i) && deliverOrder(state, i)) out.push("sipariş");
  for (const id of ["farmer", "seller", "planter", "coord", "fisher"]) if (helperCost(state, id) <= state.money && (id === "farmer" || !helperCount(state, id)) && buyHelper(state, id)) out.push("yardımcı:" + id);
  if (state.money >= expansionCost(state) && buyPlot(state)) out.push("tarla");
  if (state.hens < COOP.maxHens && state.money >= henCost(state) * 4 && buyHen(state)) out.push("tavuk");
  if (!state.barn && state.money >= BARN.barnCost * 2 && buyBarn(state)) out.push("ahır");
  if (state.barn && state.cows < BARN.maxCows && state.money >= cowCost(state) * 3 && buyCow(state)) out.push("inek");
  for (const sk of SKILLS) if (state.skillPoints > 0 && buySkill(state, sk)) { out.push("yetenek"); break; }
  if (state.stats.orders > w.orders) { w.orders = state.stats.orders; }
  if (state.stats.quests > w.quests) { out.push("görev"); w.quests = state.stats.quests; }
  const a = Object.keys(state.achievements).length; if (a > w.ach) { out.push("başarım"); w.ach = a; }
  return out;
}

// Bir oyun dilimini oynar; { goals: [{t, what}], sale, helper, plot } döner (t = dilim başından saniye)
async function play(page, secs) {
  const res = { goals: [], sale: null, helper: null, plot: null };
  await page.evaluate(() => { window.__akis = null; });
  for (let t = 1; t <= secs; t++) {
    if (t % 2 === 0) {
      const d = await page.evaluate(botDecision);
      if (d.overlayOpen) await page.keyboard.press("Escape");
      if (d.click) await page.mouse.click(d.click.x, d.click.y);
    }
    if (t % 8 === 0) await page.keyboard.press("x");
    await page.clock.fastForward(STEP_MS); await page.clock.runFor(34);
    const evs = await page.evaluate(botStep);
    for (const e of evs) { res.goals.push({ t, what: e }); if (!res.helper && e.startsWith("yardımcı")) res.helper = t; if (!res.plot && e === "tarla") res.plot = t; }
    if (res.sale === null && (await page.evaluate(() => state.soldTotal > 0))) res.sale = t;
  }
  return res;
}

function maxGap(goals, secs) {
  const ts = [0].concat(goals.map((g) => g.t), [secs]);
  let gap = 0; for (let i = 1; i < ts.length; i++) gap = Math.max(gap, ts[i] - ts[i - 1]);
  return gap;
}
const fmt = (s) => (s === null ? "yok" : s < 120 ? s + " sn" : (s / 60).toFixed(1) + " dk");

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const page = await browser.newPage({ viewport: { width: 1152, height: 816 } });
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  page.on("dialog", (d) => d.accept());
  await page.addInitScript(() => { if (!sessionStorage.getItem("akis")) { localStorage.removeItem("ciftlik-save"); sessionStorage.setItem("akis", "1"); } });
  // Rastgelelik sabitlenir: bot şansa (rastgele görev/altın ödülü) bağlı kalmasın, sonuç her makinede aynı çıksın (AKISSEED ile değişir)
  const seed = Number(process.env.AKISSEED || 7);
  await page.addInitScript((sd) => { let a = sd >>> 0; Math.random = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }, seed);
  await page.clock.install({ time: Date.parse("2026-01-01T12:00:00Z") });
  await page.goto(page_url);
  // Saat durdurulur: yoksa sahte saat gerçek zamanla da akar, bot adımları arasındaki gerçek gecikme sonucu her çalıştırmada değiştirir (aralıklı boşluk hatası)
  await page.clock.pauseAt(Date.parse("2026-01-01T12:00:05Z"));
  await page.clock.runFor(1000);

  const first = await play(page, FIRST_MIN);
  console.log(`ilk 10 dk: ilk satış ${fmt(first.sale)}, ilk yardımcı ${fmt(first.helper)}, ilk tarla ${fmt(first.plot)}, ${first.goals.length} hedef (${[...new Set(first.goals.map((g) => g.what))].join(", ")}), en uzun boşluk ${fmt(maxGap(first.goals, FIRST_MIN))}`);
  ok(first.sale !== null && first.sale <= LIMITS.firstSale, `ilk satış ${fmt(first.sale)} (<= ${LIMITS.firstSale} sn)`);
  ok(first.helper !== null && first.helper <= LIMITS.firstHelper, `ilk yardımcı ${fmt(first.helper)} (<= ${LIMITS.firstHelper / 60} dk)`);
  ok(first.plot !== null && first.plot <= LIMITS.firstPlot, `ilk tarla genişlemesi ${fmt(first.plot)} (<= ${LIMITS.firstPlot / 60} dk)`);
  ok(maxGap(first.goals, FIRST_MIN) <= GAP_MAX, `ilk 10 dk'da 5 dk'dan uzun "yapacak şey yok" boşluğu yok (en uzun ${fmt(maxGap(first.goals, FIRST_MIN))})`);

  // yeniden doğuş: şartları sağla ve yap
  const rb = await page.evaluate(() => {
    overlay.open = false; achOpen = false; ordOpen = false;
    while (state.plots.length < EXPANSION.maxPlots) state.plots.push(null);
    state.soldTotal = Math.max(state.soldTotal, rebirthMinSold(state) + 1e6); const gain = rebirth(state); window.__akis = null;
    return { gain, count: state.prestige.count, plots: state.plots.length, money: state.money };
  });
  ok(rb.gain > 0 && rb.count === 1, `yeniden doğuş yapıldı (+${rb.gain} tohum)`);
  const after = await play(page, AFTER_MIN);
  const kinds = [...new Set(after.goals.map((g) => g.what))];
  console.log(`yeniden doğuştan sonra ilk 10 dk: ilk satış ${fmt(after.sale)}, ilk yardımcı ${fmt(after.helper)}, ilk tarla ${fmt(after.plot)}, ${after.goals.length} hedef (${kinds.join(", ")}), en uzun boşluk ${fmt(maxGap(after.goals, AFTER_MIN))}`);
  ok(after.goals.length >= LIMITS.goalsAfterRebirth, `yeniden doğuştan sonra ilk 10 dk'da ${after.goals.length} yeni hedef (>= ${LIMITS.goalsAfterRebirth})`);
  ok(maxGap(after.goals, AFTER_MIN) <= GAP_MAX, `yeniden doğuştan sonra 5 dk'dan uzun boşluk yok (en uzun ${fmt(maxGap(after.goals, AFTER_MIN))})`);
  ok(errors.length === 0, `konsolda hata yok${errors.length ? ": " + errors.slice(0, 3).join(" | ") : ""}`);
  await browser.close();
  console.log(failed ? `${failed} hata` : "akış testi temiz");
  process.exit(failed ? 1 : 0);
})();
