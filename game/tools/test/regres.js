// Ekran görüntüsü regresyonu (K48): sabit saat ve sabit rastgelelikle belirli ekranları kaydeder, bir önceki temel görüntüyle karşılaştırır.
// Çalıştır: node game/tools/test/regres.js            (fark > %2 ise uyarır, çıkış kodu 1; temel görüntü yoksa oluşturur)
//           node game/tools/test/regres.js --guncelle (kasıtlı görsel değişiklikte temelleri yeniler)
//           node game/tools/test/regres.js --tekrar   (T62: kareleri iki kez üretir; baytlar aynı değilse belirlenimsiz sayılır)
// Temeller: game/design/ekran/regres/ (masaustu-*.png, mobil-*.png, mobil-dar-*.png); fark görüntüleri tools/test/out/regres-fark/, eşik tablosu tools/test/out/regres-tablo.md içine yazılır.
// Nasıl güncellenir: kasıtlı görsel değişiklikten sonra --guncelle çalıştırın, değişen PNG'lere design/ekran/regres/ altında bakıp (git diff) commit edin; ayrıntı README.md "Ekran regresyonu".
// Karşılaştırma tarayıcı içinde yapılır (ek paket gerekmez): kanal başına 24'ten fazla fark eden piksel "farklı" sayılır.
const path = require("path");
const crypto = require("crypto");
const fs = require("fs");
const { chromium } = require("playwright");

const page_url = "file://" + path.join(__dirname, "..", "..", "index.html");
const BASE = path.join(__dirname, "..", "..", "design", "ekran", "regres");
const DIFF = path.join(__dirname, "out", "regres-fark");
const LIMIT = 0.02; // varsayılan eşik: en çok %2 piksel farkı
const LIMITS = {}; // ekrana özel eşik: { "mobil-ipucu-hotbar.png": 0.03 } (varsayılan LIMIT)
const limitFor = (file) => LIMITS[file] || LIMIT;
const repeat = process.argv.includes("--tekrar");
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
  state.selectedCrop = "tomato"; state.guide = 99; chainFx.seen = null; chainFx.flash = null; chainFx.slide = 0; walkTarget = null; overlay.open = false; achOpen = false; ordOpen = false;
  setOpen = false; awayReport = null; animalCard = null; for (const k in animalFx) delete animalFx[k]; state.trader = null; traderOpen = false; selOpen = false; kb.on = false; state.settings.bigText = false; state.settings.contrast = false; state.settings.colorblind = false; hintTouch.until = 0; mouse.x = -1; mouse.y = -1; // T62: yeni ekranlar için de temiz durum
}

// Ekran listesi: [etiket, hazırlık işlevi, bağımsız değişken]. Tam liste masaüstü ve mobilde, dar mobilde (360x740) kritik alt küme.
const DAYS = [["isik-sabah", 0.3], ["isik-ogle", 0.45], ["isik-aksam", 0.7], ["isik-gece", 0.9]]; // T53: gün ışığı evreleri (sabah uzun sol gölge, öğle yok, akşam turuncu, gece pencere ışığı)
const SEASONS_SHOT = [["mevsim-ilkbahar", 0], ["mevsim-yaz", 1], ["mevsim-sonbahar", 2], ["mevsim-kis", 3]];
const NARROW = new Set(["tohum-harca", "tohum-onay", "oyun", "sekme2", "sekme3", "sekme5", "sekme7", "siparis", "ayarlar", "erisilebilirlik", "cevrimdisi", "ipucu-hotbar", "odak-halkasi", "hayvan-karti", "hayvan-baloncuk", "karsilama", "kovan-koyun", "hedef-seridi", "melez-sekmesi", "yetenek-dallar", "defter", "tuccar-dunya", "tuccar-pencere", "tuccar-tohum", "tuccar-tohum-dunya", "koordinator-plan", "dogus-karti", "dogus-onay", "rehber-urunler", "rehber-pazar", "rehber-dogus", "istatistik-grafik", "balik-koleksiyon", "yeni-urunler", "bos-depo", "bos-gorev", "ogretici", "isik-gece", "mevsim-kis", "bina-gelismis"]);
const BIG = new Set(["oyun", "ayarlar"]); // T76: büyük ekranlarda yalnız oyun ve ayarlar
const VIEWPORTS = [["masaustu", { width: 1152, height: 816 }], ["mobil", { width: 390, height: 844 }], ["mobil-dar", { width: 360, height: 740 }], ["fhd", { width: 1920, height: 1080 }], ["qhd", { width: 2560, height: 1440 }], ["uhd4k", { width: 3840, height: 2160 }]];

// Tek geçiş: tüm ekranları üretir; { screens, made, bad, rows, hashes, errors } döner
async function pass(browser, mode) {
  const errors = [], screens = [], made = [], bad = [], rows = [], hashes = {};
  for (const [name, vp] of VIEWPORTS) {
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
    const narrow = name === "mobil-dar", big = ["fhd", "qhd", "uhd4k"].includes(name);
    const shot = async (label, extra, arg) => { // her ekran temiz bir durumdan başlar (simülasyon sapması birikmesin)
      if (narrow && !NARROW.has(label)) return;
      if (big && !BIG.has(label)) return;
      await page.evaluate(setup);
      if (extra) await page.evaluate(extra, arg);
      await page.evaluate(() => { if (typeof ovAnimSnap === "function") ovAnimSnap(); }); // T71: pencere animasyonu bitmiş görünsün
      await page.clock.runFor(100);
      const file = `${name}-${label}.png`, p = path.join(BASE, file), buf = await page.locator("#game").screenshot();
      screens.push(file); hashes[file] = crypto.createHash("sha1").update(buf).digest("hex");
      if (mode === "tekrar") return; // ikinci geçiş yalnız özet karşılaştırır
      if (update || !fs.existsSync(p)) { fs.writeFileSync(p, buf); made.push(file); rows.push({ file, ratio: 0, limit: limitFor(file), state: update ? "güncellendi" : "yeni" }); return; }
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
      if (r.size) { bad.push(`${file}: boyut değişti`); rows.push({ file, ratio: 1, limit: limitFor(file), state: "boyut değişti" }); return; }
      const fail = r.ratio > limitFor(file);
      rows.push({ file, ratio: r.ratio, limit: limitFor(file), state: fail ? "FARKLI" : "aynı" });
      if (fail) { bad.push(`${file}: %${(r.ratio * 100).toFixed(1)} fark`); fs.writeFileSync(path.join(DIFF, file), Buffer.from(r.diff.split(",")[1], "base64")); fs.writeFileSync(path.join(DIFF, file.replace(".png", "-yeni.png")), buf); }
    };

    await shot("oyun");
    const tabs = await page.evaluate(() => OV_TABS.length); // son sekme: Görevler
    for (let t = 0; t < tabs; t++) await shot(`sekme${t}`, (t) => { overlay.open = true; overlay.tab = t; overlay.farmView = 0; overlay.lastTab[ovGroupOf(t)] = t; }, t);
    await shot("hayvan-karti", () => { const n = Date.now() / 1000; animalCard = { kind: "hen", k: 1, until: n + 600 }; animalFx.hen1 = { t0: n - 0.2 }; }); // T72
    await shot("karsilama", () => { state.plots = state.plots.map(() => null); state.harvests = 0; state.soldTotal = 0; state.guide = 0; welcomeOpen = true; notice = null; noticeQueue.length = 0; });
    await shot("kovan-koyun", () => { state.hives = 3; state.sheep = 3; state.sheepFeed = 2; state.stats.wool = 5; state.stats.honey = 7; state.inventory = { honey: 4, wool: 5, honey_cake: 1, mead: 1, wool_basket: 1, wool_cloak: 1 }; state.hens = 4; state.barn = true; state.cows = 3; state.seasonClock = 0; notice = null; noticeQueue.length = 0; });
    await shot("hayvan-baloncuk", () => { state.inventory = { milk: 3 }; state.henClock = COOP.layInterval; state.cowClock = BARN.milkInterval; state.cowFeed = 0; bubbleSeen.eggs = state.stats.eggs; bubbleSeen.milk = state.stats.milk; });
    const TR = () => { state.soldTotal = 3e6; state.inventory = { carrot: 40, tomato: 30, egg: 7, milk: 3 }; state.trader = { left: 120, offers: [{ type: "buy", give: { carrot: 10 }, pay: 250, done: false }, { type: "swap", give: { tomato: 5 }, get: { perch: 3 }, done: false }, { type: "recipe", give: { lavender: 5, melon: 1 }, get: { lavender_tea: 1 }, done: false }] }; }; // T55
    await shot("tuccar-dunya", (f) => { eval("(" + f + ")")(); }, TR.toString());
    await shot("tuccar-pencere", (f) => { eval("(" + f + ")")(); traderOpen = true; }, TR.toString());
    const TS = () => { state.soldTotal = 3e6; state.money = 900; state.inventory = { carrot: 40 }; state.seedBag = { lavender: 3 }; state.trader = { left: 120, offers: [{ type: "buy", give: { carrot: 10 }, pay: 250, done: false }, { type: "swap", give: { tomato: 5 }, get: { perch: 3 }, done: false }, { type: "seed", crop: "lavender", unit: 60, stock: 12, give: {}, get: {}, pay: 0, done: false }, { type: "seed", crop: "saffron", unit: 400, stock: 4, give: {}, get: {}, pay: 0, done: false }] }; }; // T81
    await shot("tuccar-tohum", (f) => { eval("(" + f + ")")(); traderOpen = true; }, TS.toString());
    await shot("tuccar-tohum-dunya", (f) => { eval("(" + f + ")")(); state.trader.offers = state.trader.offers.slice(2, 3); }, TS.toString());
    await shot("koordinator-plan", () => { overlay.helperView = 1; overlay.open = true; overlay.tab = 4; state.helpers.coord = 1; state.settings.coordOn = true; state.money = 5000; state.orders[0] = { items: { carrot: 5 }, reward: 100, left: 120 }; }); // T82
    await shot("dogus-karti", () => { state.money = 5000; while (state.plots.length < 13) state.plots.push(null); state.soldTotal = 900000; state.records.tourTime = 1800; overlay.open = true; overlay.tab = 5; overlay.farmView = 2; }); // T83
    await shot("dogus-onay", () => { while (state.plots.length < EXPANSION.maxPlots) state.plots.push(null); state.soldTotal = 4e6; state.records.tourTime = 2400; overlay.open = true; overlay.tab = 5; overlay.farmView = 2; rebirthAsk = true; });
    await shot("rehber-urunler", () => { rebirthAsk = false; overlay.open = true; overlay.tab = 10; guideSetSec(0); }); // T84
    await shot("rehber-pazar", () => { rebirthAsk = false; overlay.open = true; overlay.tab = 10; guideSetSec(3); });
    await shot("rehber-dogus", () => { rebirthAsk = false; overlay.open = true; overlay.tab = 10; guideSetSec(4); guideScrollBy(5); });
    await shot("istatistik-grafik", () => { const r = state.records; r.rateHist = Array.from({ length: 60 }, (_, i) => Math.round(2000 + 1500 * Math.sin(i / 6) + i * 80)); r.srcSold = { crop: 5400, craft: 3100, animal: 1200, fruit: 800, order: 1500, other: 200 }; r.tourHist = [8400, 5300, 3900, 3400]; state.prestige.count = 4; r.harvests = { carrot: 340, tomato: 120, potato: 60, corn: 14, pumpkin: 3 }; r.bestRate = 9000; r.playTime = 15000; r.tourTime = 800; overlay.open = true; overlay.tab = 8; }); // T87
    await shot("onlem", () => { state.money = 7000; state.farmers = 2; state.seasonClock = 900; state.weatherClock = 95; state.defenses = { cover: 2, scarecrow: 1, well: 0 }; defLog.length = 0; state.weather = { type: "frost", left: 40 }; defLog.unshift({ type: "frost", raw: 0.5, eff: 1.1, defended: true }, { type: "storm", raw: 0.7, eff: 0.88, defended: true }); state.weather = null; overlay.open = true; overlay.tab = 9; }); // T88
    await shot("balik-koleksiyon", () => { state.caught = { sardine: 12, carp: 5, perch: 2, salmon: 1, koi: 1 }; state.bait = 1; overlay.open = true; overlay.tab = 1; overlay.collScroll = 0; });
    await shot("yeni-urunler", () => { state.prestige.count = 2; state.plots[0] = { crop: "lavender", growth: 1 }; state.plots[1] = { crop: "saffron", growth: 1 }; state.plots[2] = { crop: "dragonfruit", growth: 1 }; state.plots[3] = { crop: "lavender", growth: 0.5 }; state.inventory = { lavender_tea: 2, saffron_rice: 1, lavender_wine: 1, royal_banquet: 1, dragon_sorbet: 1, fish_soup: 2, smoked_fish: 1, perch: 3, pike: 2, salmon: 1, eel: 1, koi: 1 }; });
    await shot("odak-halkasi", () => { kb.on = true; const i = kbTargets().findIndex((t) => /^tarla 2:/.test(t.name)); kbSet(i); }); // T78
    await shot("bos-depo", () => { state.inventory = {}; state.carry = {}; overlay.open = true; overlay.tab = 2; }); // T77
    await shot("bos-gorev", () => { state.quests = [{ wait: 14 }, { wait: 5 }, { type: "harvest", target: 30, progress: 8, seen: state.harvests, left: 900 }]; overlay.open = true; overlay.tab = 7; });
    await shot("tohum-harca", () => { state.prestige = { seeds: 40, count: 3, soldAtLast: 0, base: 40 }; state.perks = { plots: 1, golden: 2, animalSpeed: 3, startFarmer: 1 }; state.perkFee = 0; overlay.open = true; overlay.tab = 5; overlay.farmView = 1; overlay.perkScroll = 0; overlay.perkConfirm = false; }); // T91
    await shot("tohum-onay", () => { state.prestige = { seeds: 40, count: 3, soldAtLast: 0, base: 40 }; state.perks = { plots: 1, golden: 2, animalSpeed: 3, startFarmer: 1 }; state.perkFee = 0; overlay.open = true; overlay.tab = 5; overlay.farmView = 1; overlay.perkScroll = 0; overlay.perkConfirm = true; });
    await shot("tohum-kaydir", () => { state.prestige = { seeds: 40, count: 3, soldAtLast: 0, base: 40 }; state.perks = { plots: 1, golden: 2, animalSpeed: 3, startFarmer: 1 }; state.perkFee = 0; overlay.perkConfirm = false; overlay.open = true; overlay.tab = 5; overlay.farmView = 1; overlay.perkScroll = 99; });
    await shot("basarim", () => { achOpen = true; });
    await shot("siparis", () => { ordOpen = true; });
    await shot("hava-festival", () => { state.weather = { type: "drought", left: 60 }; state.festival = { left: 90 }; });
    const WX_EXTRA = { storm: { name: "Fırtına", mult: 0.8, weight: 0 }, hail: { name: "Dolu", mult: 0.7, weight: 0 } }; // K62 türleri henüz yoksa görsel için eklenir
    for (const [lbl, ty] of [["hava-yagmur", "rain"], ["hava-kurak", "drought"], ["hava-don", "frost"], ["hava-firtina", "storm"], ["hava-dolu", "hail"]]) await shot(lbl, ([ty, ex]) => { for (const k in ex) if (!WEATHER.types[k]) WEATHER.types[k] = ex[k]; state.weather = { type: ty, left: 40 }; }, [ty, WX_EXTRA]); // T75: hava olayları
    for (const [lbl, ph] of DAYS) await shot(lbl, (ph) => { state.seasonClock = ph * CONFIG.seasonSeconds; }, ph);
    for (const [lbl, k] of SEASONS_SHOT) await shot(lbl, (k) => { state.seasonClock = k * CONFIG.seasonSeconds + 30; }, k); // T62: dört mevsim (ilkbahar, yaz, sonbahar, kış)
    await shot("ayarlar", () => { setOpen = true; }); // T52/T61: ses, titreşim, gün ışığı, yazı ayarları
    await shot("erisilebilirlik", () => { state.settings.bigText = true; state.settings.contrast = true; state.settings.colorblind = true; state.plots[3] = { crop: "carrot", growth: 1 }; }); // T42: büyük yazı + yüksek kontrast + renk körü
    await shot("cevrimdisi", () => { awayReport = { seconds: 5400, rate: 0.3, gained: { carrot: 30, tomato: 12, egg: 6 }, moneyDelta: 12400, seedSpent: 800, stockGain: 5200, netValue: 17600, capped: false }; }); // çevrimdışı dönüş penceresi
    await shot("ipucu-hotbar", () => { const r = hotbarRects()[1]; mouse.x = r.x + r.w / 2; mouse.y = r.y + r.h / 2; hintTouch.until = Date.now() + 60000; }); // T61: uzun basış ipucu
    await shot("ogretici", () => { welcomeOpen = false; state.guide = 0; state.tutorial = { step: 3, done: false, manual: true }; state.farmers = 0; state.money = 500; }); // T66: öğretici kartı, vurgu ve ok (4. adım: çiftçi)
    await shot("bina-gelismis", () => { state.plots = new Array(16).fill(null); state.hens = 6; state.cows = 4; state.greenhouse = 3; state.inventory = { carrot: 300, tomato: 40 }; }); // T59: en gelişmiş ev, sera, kümes, ahır ve dolu depo
    await shot("bina-kis", () => { state.plots = new Array(16).fill(null); state.hens = 6; state.cows = 4; state.greenhouse = 3; state.inventory = { carrot: 300 }; state.seasonClock = 3 * CONFIG.seasonSeconds + 30; }); // T59: kış çatı karı ve baca dumanı
    await shot("tarla-olgun", () => { state.plots = state.plots.map((p) => (p ? { crop: p.crop, growth: 1 } : p)); state.settings.colorblind = false; }); // T57/T60: olgun tarlalar (sıra sıra mini bitkiler, nabız)
    await shot("hedef-seridi", () => { state.harvests = 4; state.soldTotal = 120; state.plots = state.plots.map((p, i) => (i < 3 ? p : null)); state.farmers = 0; state.hens = 0; state.guide = 99; chainFx.seen = null; ACHIEVEMENTS.forEach((a) => { state.achievements[a.id] = true; }); notice = null; noticeQueue.length = 0; }); // T107: zincir şeridi (geçerli hedef: 10 hasat)
    await shot("melez-sekmesi", () => { // T108: ürün seçicide Melez sekmesi (K96 verisi gelene kadar örnek tarifle)
      if (typeof HYBRIDS === "undefined") { CROPS.melezdeneme = { name: "Melez Deneme", seedCost: 5, growSeconds: 90, sellPrice: 50, color: "#b05ad8", seasonMult: { spring: 1, summer: 1, autumn: 1, winter: 1 } }; window.HYBRIDS = [{ id: "h1", a: "carrot", b: "tomato", crop: "melezdeneme", name: "Melez Deneme" }]; window.canHybridize = () => true; window.hybridize = () => true; }
      state.hybrids = {}; state.guide = 99; notice = null; noticeQueue.length = 0; selOpen = true; selGroup = 2; meSel[0] = "carrot"; meSel[1] = "tomato";
    });
    await shot("yetenek-dallar", () => { // T110: dal ilerleme çubukları, tamamlanan dal rozeti; kaydırma sonda yeni dalların ikonları
      state.guide = 99; notice = null; noticeQueue.length = 0; state.skills = {}; state.skillPoints = 3;
      SKILLS.filter((x) => x.branch === 4 || (x.branch === 1 && x.tier <= 2) || (x.branch === 5 && x.tier <= 4)).forEach((x) => { state.skills[x.id] = true; });
      overlay.open = true; overlay.tab = 3; overlay.skillScroll = 3; overlay.skillSel = SKILLS.find((x) => x.branch === 5 && x.tier === 5).id; state.settings.reduceMotion = true;
    });
    await shot("defter", () => { // T114: Çiftlik Defteri (günlük giriş + haftalık etkinlik); K98/K99 verisi gelene kadar örnek veriyle
      state.guide = 99; notice = null; noticeQueue.length = 0;
      if (typeof dailyInfo !== "function") {
        const rw = [0, 1, 2, 3, 4, 5, 6].map((i) => ({ day: i + 1, kind: "para", amount: 100 * (i + 1), label: `+${100 * (i + 1)}` }));
        window.dailyInfo = () => ({ streak: 3, claimedToday: false, rewards: rw, nextDay: 4 }); window.dailyClaim = () => ({ ok: false });
        window.weeklyInfo = () => ({ name: "Hasat haftası", endsAt: 0, remainingMs: 3 * 86400000 + 5 * 3600000, goal: 50, progress: 32, claimed: false, done: false, reward: { kind: "para", amount: 5000, label: "+5K para" } }); window.weeklyClaim = () => ({ ok: false });
      }
      overlay.open = true; ovSetTab(DEFTER_TAB); state.settings.reduceMotion = true;
    });
    await page.close();
  }
  return { screens, made, bad, rows, hashes, errors };
}

(async () => {
  const browser = await chromium.launch();
  const a = await pass(browser, "karsilastir");
  ok(a.errors.length === 0, "konsolda hata yok" + (a.errors.length ? ": " + a.errors.slice(0, 3).join(" | ") : ""));
  if (a.made.length) console.log(`${update ? "güncellendi" : "yeni temel"} (${a.made.length}): ${a.made.join(", ")}`);
  ok(a.screens.length >= 60, `${a.screens.length} ekran (>= 60: 3 çözünürlük, tüm sekmeler, ışık, mevsim, ayar, erişilebilirlik, çevrimdışı)`);
  // eşik tablosu: her ekranın fark oranı, eşiği ve durumu
  const tbl = ["| ekran | fark | eşik | durum |", "|---|---|---|---|", ...a.rows.map((r) => `| ${r.file} | %${(r.ratio * 100).toFixed(2)} | %${(r.limit * 100).toFixed(1)} | ${r.state} |`)].join("\n");
  fs.writeFileSync(path.join(__dirname, "out", "regres-tablo.md"), tbl + "\n");
  const worst = a.rows.reduce((m, r) => (r.ratio > m.ratio ? r : m), { ratio: 0, file: "-" });
  console.log(`eşik tablosu: tools/test/out/regres-tablo.md (en büyük fark: ${worst.file} %${(worst.ratio * 100).toFixed(2)})`);
  ok(a.bad.length === 0, a.bad.length ? `görüntü farkı: ${a.bad.join("; ")} (fark: tools/test/out/regres-fark/; kasıtlıysa --guncelle)` : `tüm ekranlar temelle aynı (<= %${LIMIT * 100})`);
  if (repeat) { // belirlenimlilik: ikinci geçişin her kare özeti ilkiyle aynı olmalı
    const b = await pass(browser, "tekrar"), diff = Object.keys(a.hashes).filter((f) => a.hashes[f] !== b.hashes[f]);
    ok(diff.length === 0 && Object.keys(b.hashes).length === Object.keys(a.hashes).length, diff.length ? `iki geçiş farklı: ${diff.slice(0, 5).join(", ")}${diff.length > 5 ? " ..." : ""}` : `iki ardışık geçiş birebir aynı (${Object.keys(a.hashes).length} ekran)`);
  }
  await browser.close();
  console.log(failed ? `${failed} hata` : "ekran regresyonu temiz");
  process.exit(failed ? 1 : 0);
})();
