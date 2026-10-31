// Denge simülasyonu: basit bir oyuncuyu oyunun gerçek mantığıyla (src/farm.js) 1 saat oynatır.
// Çalıştır: node game/tools/balance/sim.js [saniye=3600] (6 saat: 21600)
// Tavuk: para yeterse alır, yem için gerekirse boş tarlaya havuç eker. Balık: her 20 sn bir olta atıp tutar (zamanın ~%20'si).
// Gelir kaynağı payları (ekin / yumurta / balık) sonda yazılır. 3 saat için: node sim.js 10800
// Oyuncu: her 2 sn'de en çok 3 tarlaya dokunur (hasat+yeniden ekim), satar, parayla çiftçi/tarla/yetenek alır.
const fs = require("fs");
const path = require("path");
const dir = path.join(__dirname, "..", "..", "src");
global.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const files = ["data/config", "data/crops", "data/seasons", "data/automation", "data/coop", "data/weather", "data/upgrades", "data/achievements", "data/goals", "data/recipes", "data/orders", "data/boss", "data/metin", "data/hybrids", "data/factory", "data/skills", "format", "save", "farm"];
const code = files.map((f) => fs.readFileSync(path.join(dir, f + ".js"), "utf8")).join("\n");
const api = new Function(code + "\nreturn { FACTORIES, factoryCost, buyFactory, checkGoals, HIVE, PEN, buyHive, buyPen, hiveCost, penCost, SUPPLY, satFactor, saleValue, tickTrader, acceptOffer, canAcceptOffer, checkAchievements, RARE_FISH, FISHING, buyBait, baitCost, FESTIVAL, CROPS, tickQuests, questReward, PRESTIGE, ORCHARD, FRUITS, buyTree, CONFIG, CROPS, CROP_ORDER, SEASONS, SKILLS, RECIPES, newState, advance, plantPlot, harvestPlot, sellAll, buyFarmer, buyPlot, buySkill, skillAvailable, farmerCost, expansionCost, canPlant, currentSeason, craft, canCraft, itemInfo, skillBonus, buyHen, henCost, BARN, buyBarn, buyCow, cowCost, fishingAction, tickFishing, COOP, PRODUCE, itemPrice, buyUpgrade, upgradeCost, UPGRADE_ORDER, tickWeather, sellableCount, rebirth, prestigeMult, sellMult, buyGreenhouse, greenhouseCost, seasonMultFor, buyHelper, helperCost, tickMarket, canRebirth, rebirthGain, PERKS, PERK_ORDER, buyPerk, perkAvailable, perkValue, offlineCap, tickFestival, tickOrders, deliverOrder, canDeliver, fxEvents, coordActive };")();
const { CONFIG, CROPS, CROP_ORDER, SKILLS, RECIPES, newState, advance, plantPlot, harvestPlot, sellAll, buyFarmer, buyPlot, buySkill, skillAvailable, farmerCost, expansionCost, canPlant, currentSeason, craft, canCraft, skillBonus, buyHen, henCost, BARN, buyBarn, buyCow, cowCost, fishingAction, tickFishing, COOP, PRODUCE, itemPrice } = api;

// K68: sim belirlenimli olsun diye farm.js içindeki doğrudan Math.random çağrıları (yardımcı balıkçı, birleştirme çift vb.) tohumlu üreteçle değiştirilir.
const ti0 = process.argv.indexOf("--tohum"); if (ti0 > 0) process.env.SEED = process.argv[ti0 + 1]; // --tohum n: SEED=n ile aynı (tek tohum)
let rseed = (+process.env.RSEED || +process.env.SEED || 12345) * 2654435761 % 4294967296; Math.random = () => (rseed = (rseed * 1664525 + 1013904223) % 4294967296) / 4294967296;
const total = +process.argv[2] || 3600;

// K50: --turlar varsayılan olarak çok tohumlu (SIMTOHUM, varsayılan 12) çalışır: her tohum ayrı süreçte oynar, tur süreleri medyanla hedefe (data PRESTIGE.targets) karşılaştırılır.
// Tek tohumlu koşu (hata ayıklama): --tek ya da SEED=n verilmişse.
const tiMulti = process.argv.indexOf("--turlar");
if (tiMulti > 0 && !process.env.SEED && !process.argv.includes("--tek")) {
  const { spawn } = require("child_process");
  const rounds = +process.argv[tiMulti + 1] || 3, n = +process.env.SIMTOHUM || 12, P = api.PRESTIGE;
  const runs = [];
  for (let i = 1; i <= n; i++) runs.push(new Promise((res) => {
    let out = "";
    const c = spawn(process.execPath, [__filename, "3600", "--turlar", String(rounds), "--tek"], { env: { ...process.env, SEED: String(i), WSEED: String(i), MSEED: String(i) } });
    c.stdout.on("data", (d) => (out += d)); c.on("close", () => res(out));
  }));
  Promise.all(runs).then((outs) => {
    const mins = [], gains = [], mult = [], med = (a) => { const b = a.slice().sort((x, y) => x - y); return b[Math.floor(b.length / 2)]; };
    for (const o of outs) for (const l of o.split("\n")) { const m = /^tur (\d+): (\d+) dk.*\+(\d+) tohum, toplam (\d+)/.exec(l); if (m) { const k = +m[1] - 1; (mins[k] = mins[k] || []).push(+m[2]); (gains[k] = gains[k] || []).push(+m[3]); (mult[k] = mult[k] || []).push(+m[4]); } }
    const shares = outs.map((o) => { const m = /^TURGELIR (.*)$/m.exec(o); return m ? JSON.parse(m[1]) : null; }).filter(Boolean);
    const bad = []; let last = Infinity;
    console.log(`--- tur modu (${n} tohum, medyan) ---`);
    mins.forEach((a, k) => {
      const m = med(a), goal = P.targets[k], seeds = med(mult[k]), mm = 1 + P.bonusPerSeed * (seeds <= P.knee ? seeds : P.knee + Math.pow(seeds - P.knee, P.softPow));
      const lo = a.slice().sort((x, y) => x - y)[Math.floor(a.length / 10)], hi = a.slice().sort((x, y) => x - y)[a.length - 1 - Math.floor(a.length / 10)];
      console.log(`tur ${k + 1}: ${m} dk medyan (p10 ${lo}, p90 ${hi}; hedef ${goal} ±%${P.tolerance * 100}), +${med(gains[k])} tohum, toplam ${seeds}, gelir çarpanı x${mm.toFixed(1)} (n=${a.length})`);
      if (goal !== undefined && Math.abs(m - goal) > goal * P.tolerance) bad.push(`tur ${k + 1}: ${m} dk, hedef ${goal}`);
      if (m < 30) bad.push(`tur ${k + 1}: ${m} dk, 30 dk tabanının altında`); // K83: geç oyunda tur süresi tabanı
      if (m > last + 1) bad.push(`tur ${k + 1}: ${m} dk önceki turdan (${last}) uzun`);
      if (mm > P.maxMult && k === 7) bad.push(`tur 8 çarpanı x${mm.toFixed(1)} > x${P.maxMult}`);
      last = m;
    });
    if (rounds >= 8 && !(mins[7] && med(mins[7]) >= P.targets[7] * (1 - P.tolerance) && med(mins[7]) <= P.targets[7] * (1 + P.tolerance))) bad.push("tur 8 hedef aralığında değil");
    const early = outs.map((o) => { const m = /^TURHEDEF (.*)$/m.exec(o); return m ? JSON.parse(m[1]) : null; }).filter((x) => x && x.pay !== undefined);
    if (early.length) {
      const pay = med(early.map((x) => x.pay)), pts = med(early.map((x) => x.puan)), sd = med(early.map((x) => x.tohum));
      console.log(`hedef ödülü (ilk 3 tur, medyan): gelir payı ${pay.toFixed(1)}%, +${pts} yetenek puanı, +${sd} Altın Tohum`);
      if (pay > 8) bad.push(`hedef ödülü payı ilk 3 turda %${pay.toFixed(1)} > %8`);
    }
    if (shares.length) {
      const names = { crop: "ekin", evolved: "birleştirme", egg: "yumurta", fish: "balık", cow: "süt/peynir", order: "sipariş", orchard: "meyve", quest: "görev", trader: "tüccar", chain: "arı/yün", goal: "hedef ödülü", festival: "festival ek geliri" }, mp = {};
      for (const k in names) mp[k] = med(shares.map((x) => x[k] || 0));
      console.log(`gelir payı (tüm turlar, medyan): ${Object.keys(names).map((k) => `${names[k]} ${mp[k].toFixed(1)}%`).join("  ")}`);
      const big = Object.keys(names).filter((k) => k !== "festival" && mp[k] > 30);
      if (big.length) console.log(`UYARI: tek kaynak geliri %30'u aşıyor: ${big.map((k) => `${names[k]} ${mp[k].toFixed(1)}%`).join(", ")}`);
    }
    console.log(bad.length ? "HEDEF TUTMADI: " + bad.join("; ") : "tur süreleri hedefte");
    process.exit(bad.length ? 1 : 0);
  });
  return;
}
let s = newState();
const marks = new Set([60, 120, 300, 600, 900, 1200, 1800, 2400, 3000, 3600, 5400, 7200, 9000, 10800, 14400, 18000, 21600].filter((t) => t <= total));
const firsts = {};
const income = { crop: 0, evolved: 0, egg: 0, fish: 0, cow: 0, order: 0, orchard: 0, quest: 0, trader: 0, chain: 0, goal: 0 };
let satFull = 0, satGot = 0, traderGain = 0; const trades = { swap: 0, buy: 0, recipe: 0 }; // K69: tüccar fazlası (kabul edilen tekliflerin piyasa değerine göre kazancı)
let goalEarly = null, goalPts = 0, goalSeeds = 0; // hedef zincirinden gelen yetenek puanı ve Altın Tohum
let festBonus = 0; // festivalde (satış x1,5, sipariş x2) kazanılan ek gelir; kaynaklara zaten dahildir, ayrıca raporlanır
let seed = +process.env.SEED || 12345; const rng = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296; // sabit tohum: çıktı hep aynı
let wseed = +process.env.WSEED || 777; const wrng = () => (wseed = (wseed * 1664525 + 1013904223) % 4294967296) / 4294967296; // hava için ayrı tohum (balık rastgeleliğini bozmasın)
let mseed = +process.env.MSEED || (+process.env.SEED || 12345) * 7919 + 4242; const mrng = () => (mseed = (mseed * 1664525 + 1013904223) % 4294967296) / 4294967296; // pazar için ayrı tohum (NOMARKET=1: kapalı)
let spent = 0; const spentAt = {}; // harcama oranı için saat başı toplam harcama
const CHAIN = ["honey", "wool", "honey_cake", "mead", "wool_basket", "wool_cloak"]; // K66: arı/yün zinciri gelir payı
const note = (k, t) => { if (!(k in firsts)) firsts[k] = t; };

function bestCrop() {
  if (s.trader && !process.env.NOTRADERCROP) { // K69: tüccar bir ekinden alıyorsa (stay süresinde yetişiyorsa) bot o ekini diker
    for (const o of s.trader.offers) if (!o.done && (o.type === "buy" || o.type === "swap")) for (const id in o.give) if (CROPS[id] && canPlant(s, id) && (s.inventory[id] || 0) < o.give[id] && s.trader.left > CROPS[id].growSeconds / api.seasonMultFor(s, id, currentSeason(s).id) && s.money >= CROPS[id].seedCost * 3) return id;
  }
  let best = null, bestRate = -1;
  for (const id of CROP_ORDER) {
    const c = CROPS[id];
    if (!canPlant(s, id) || s.money < c.seedCost * 3) continue; // üç tohumluk parası yoksa bir üst ürüne geçme
    const rate = (c.sellPrice - c.seedCost) / (c.growSeconds / api.seasonMultFor(s, id, currentSeason(s).id)) * (process.env.MONO ? 1 : api.satFactor(s, id)); // K74: akıllı oyuncu doygun ürünü bırakıp başkasını eker (MONO=1: tek ürün ısrarı)
    if (rate > bestRate) { bestRate = rate; best = id; }
  }
  return best;
}

const vHistory = [], stagnation = []; // 10 dk'da bir toplam değer, durgunluk uyarı zamanları
let tick = 0; // oyun saniyesi sayacı (yeniden doğuşta sıfırlanmaz)
const totalValue = () => s.money + spent; // toplam değer = para + harcananlar (alışverişte harcanan tohum hariç)
function step(quiet) {
  const t = ++tick;
  {
  { // K80: oyuncu tüccarın istediği ürünleri "sakla" işaretiyle tutar (yardımcı satıcı satmasın); tüccar gidince bırakır
    const want = {}; if (s.trader && !process.env.NOTRADERCROP) for (const o of s.trader.offers) if (!o.done) for (const id in o.give) if (CROPS[id]) want[id] = true;
    for (const id in s.hold) if (!want[id]) delete s.hold[id];
    for (const id in want) s.hold[id] = true;
  }
  if (!process.env.NOMARKET) { api.tickMarket(s, 1, mrng); if (process.env.FLAT) s.market = null; }
  if (!process.env.NOGOALS) { const g0 = s.money, p0 = s.skillPoints, d0 = s.prestige.seeds; api.checkGoals(s); income.goal += s.money - g0; goalPts += s.skillPoints - p0; goalSeeds += s.prestige.seeds - d0; } // K99: hedef zinciri ödülleri (NOGOALS=1: karşılaştırma)
  if (!process.env.NOQUESTS) { const q0 = s.money; api.tickQuests(s, 1, rng); income.quest += s.money - q0; } // NOQUESTS=1: günlük görevler kapalı karşılaştırma
  if (!process.env.NOACH && t % 5 === 0) api.checkAchievements(s); // K58: başarım ödülü (yetenek puanı) simde de verilir
  if (!process.env.NOTRADER) api.tickTrader(s, 1, wrng); // K59/K69: tüccar gelir (20-40 dk aralık, 3 dk kalış); NOTRADER=1 kapatır
  if (!process.env.NOFESTIVAL) api.tickFestival(s, 1, wrng); // NOFESTIVAL=1: Hasat Festivali kapalı karşılaştırma
  if (!process.env.NOWEATHER) api.tickWeather(s, 1, wrng); // NOWEATHER=1: hava olayları kapalı karşılaştırma
  const tradeOpen = s.trader ? s.trader.offers.filter((o) => !o.done) : []; // K101: Koordinatör'ün kabul ettiği teklifler de tüccar gelirine yazılır
  advance(s, 1);
  for (const o of tradeOpen) if (o.done) { if (o.type === "buy") income.trader += o.pay; traderGain += o.type === "buy" ? o.pay : 0; trades[o.type]++; }
  for (const e of api.fxEvents) if (e.order) { income.order += e.amount; if (s.festival) festBonus += e.amount / 2; } // Koordinatör ya da oyuncu teslimi: sipariş geliri
  api.fxEvents.length = 0;
  const idle = !!process.env.IDLE && t > 300; // IDLE=1: ilk 5 dk elle, sonra oyuncu yalnızca satar ve alışveriş yapar (hasat/ekim/balık/birleştirme yardımcılara kalır); PLANT=best ile ekici modu
  if (t === 1 && process.env.PLANT) s.settings.plantMode = process.env.PLANT;
  if (t % 2 === 0) {
    if (!process.env.NOORDERS) { api.tickOrders(s, 2, rng); for (let i = 0; i < s.orders.length; i++) if (api.canDeliver(s, i)) { const m0 = s.money; api.deliverOrder(s, i); const got = s.money - m0; income.order += got; if (s.festival) festBonus += got / 2; note("sipariş", t); } }
    api.fxEvents.length = 0;
    let actions = idle ? 0 : 3;
    for (let i = 0; i < s.plots.length && actions > 0; i++) {
      if (s.plots[i] && s.plots[i].growth >= 1) { harvestPlot(s, i); actions--; }
    }
    if (!process.env.NOCORN && s.cows > 0 && !idle && (s.inventory[BARN.feed] || 0) < 6 && canPlant(s, BARN.feed) && s.money >= CROPS[BARN.feed].seedCost * 3 && !s.plots.some((p) => p && p.crop === BARN.feed)) {
      // oyuncu yazın mısırı bilerek eker: en genç ekili tarlayı mısıra çevirir (yem stoğu ineklerin süt süresini belirler)
      let j = -1; s.plots.forEach((p, k) => { if (!p) j = k; else if (j < 0 || (s.plots[j] && p.growth < s.plots[j].growth)) j = k; });
      if (j >= 0) { s.plots[j] = null; s.selectedCrop = BARN.feed; if (plantPlot(s, j)) note("ekim:corn(inek)", t); }
    }
    if (s.trader && !idle && !process.env.NOTRADERCROP) { // K80: oyuncu tüccarın istediği hızlı ekini en genç tarlaları çevirerek eker (kalışa sığıyorsa); karşılanamayacak teklif için uğraşmaz
      for (const o of s.trader.offers) if (!o.done && (o.type === "buy" || o.type === "swap")) for (const id in o.give) {
        const c = CROPS[id]; if (!c || !canPlant(s, id) || s.money < c.seedCost * 3 || s.trader.left < c.growSeconds / api.seasonMultFor(s, id, currentSeason(s).id) * 1.3) continue;
        const per = CROPS[id].yield || 1; let need = o.give[id] - (s.inventory[id] || 0) - s.plots.filter((p) => p && p.crop === id).length * per;
        while (need > 0) {
          let j = -1; s.plots.forEach((p, k) => { if (!p) { if (j < 0 || s.plots[j]) j = k; } else if (p.crop !== id && p.crop !== COOP.feed && p.crop !== BARN.feed && (j < 0 || (s.plots[j] && p.growth < s.plots[j].growth))) j = k; });
          if (j < 0) break; s.plots[j] = null; s.selectedCrop = id; if (!plantPlot(s, j)) break; need -= per;
        }
      }
    }
    for (let i = 0; i < s.plots.length && actions > 0; i++) {
      if (!s.plots[i]) {
        const id = s.hens > 0 && (s.inventory[COOP.feed] || 0) < 10 && canPlant(s, COOP.feed) ? COOP.feed : s.cows > 0 && (s.inventory[BARN.feed] || 0) < 6 && canPlant(s, BARN.feed) && s.money >= CROPS[BARN.feed].seedCost * 3 ? BARN.feed : s.sheep > 0 && (s.inventory[api.PEN.feed] || 0) < 8 && canPlant(s, api.PEN.feed) ? api.PEN.feed : bestCrop();
        if (!id) { const c0 = CROPS.carrot; if (s.money >= c0.seedCost) { s.selectedCrop = "carrot"; if (plantPlot(s, i)) { actions--; } } continue; }
        s.selectedCrop = id;
        if (plantPlot(s, i)) { actions--; note("ekim:" + id, t); }
      }
    }
    if (!idle) for (const rec of RECIPES) if (!(s.hold && Object.keys(rec.inputs).some((m) => s.hold[m])) && canCraft(s, rec) && craft(s, rec)) note("birleştirme:" + rec.output, t);
    // K69: tüccar politikası: kalış boyunca satışı tutup (stok birikir) teklifleri kazanç sırasıyla kabul eder; bekleyen teklif kalmadıysa ya da tüccar gittiyse satışa döner
    if (s.trader) {
      const val = (m) => { let v = 0; for (const id in m) v += m[id] * itemPrice(s, id) * api.sellMult(s); return v; };
      const gain = (o) => o.type === "buy" ? o.pay - val(o.give) : val(o.get) - val(o.give);
      for (const i of s.trader.offers.map((o, k) => k).sort((a, b) => gain(s.trader.offers[b]) - gain(s.trader.offers[a]))) {
        const o = s.trader.offers[i], g = gain(o), pay = o.pay;
        if (g <= 0 || !api.canAcceptOffer(s, i)) continue;
        if (api.acceptOffer(s, i)) { traderGain += g; if (o.type === "buy") income.trader += pay; trades[o.type]++; note("tüccar", t); }
      }
    }
    const held = {}; // kalış boyunca bekleyen tekliflerin istediği ürünler satılmaz (stok birikir)
    if (s.trader) for (const o of s.trader.offers) if (!o.done) for (const id in o.give) if (s.inventory[id]) held[id] = s.inventory[id];
    for (const id of Object.keys(s.inventory)) {
      const keep = held[id] || 0;
      const nSell = Math.max(0, api.sellableCount(s, id) - keep), v = api.saleValue(s, id, nSell); satFull += Math.round(nSell * itemPrice(s, id) * api.sellMult(s)); satGot += v; // K74: arz-talep dengesi dahil; satFull/satGot doygunluk kaybını ölçer
      income[CHAIN.includes(id) ? "chain" : api.FRUITS[id] ? "orchard" : id === "egg" ? "egg" : id === "milk" || id === "cheese" ? "cow" : PRODUCE[id] || api.RARE_FISH[id] || id === "fish_soup" || id === "smoked_fish" ? "fish" : api.CROPS[id] ? "crop" : "evolved"] += v;
      if (s.festival) festBonus += v - v / api.FESTIVAL.sellMult;
    }
    const stash = {}; for (const id in held) { stash[id] = Math.min(held[id], s.inventory[id]); s.inventory[id] -= stash[id]; if (s.inventory[id] <= 0) delete s.inventory[id]; }
    sellAll(s);
    for (const id in stash) s.inventory[id] = (s.inventory[id] || 0) + stash[id];
    const moneyBeforeShop = s.money;
    if (!process.env.NOORCHARD) for (let i = 0; i < api.ORCHARD.trees.length; i++) if (!s.orchard[i] && api.ORCHARD.trees[i].cost <= s.money * 0.4 && api.buyTree(s, i)) note("ağaç" + i, t);
    if (s.hens < 6 && henCost(s) <= s.money * 0.1 && buyHen(s)) note("tavuk" + s.hens, t);
    if (!process.env.NOBAIT && api.baitCost(s) !== null && api.baitCost(s) <= s.money * 0.1) { api.buyBait(s); note("yem" + s.bait, t); }
    if (!process.env.NOCHAINS) { // K66: kümes dolunca kovan, ahır dolunca koyun
      if (!process.env.NOFACTORY) for (const f of api.FACTORIES) if (api.factoryCost(s, f.id) <= s.money * 0.1 && api.buyFactory(s, f.id)) note("tesis:" + f.id, t); // K103: tesis alımı/seviyesi (NOFACTORY=1 kapatır)
      if (s.hens >= COOP.maxHens && s.hives < api.HIVE.max && api.hiveCost(s) <= s.money * 0.1 && api.buyHive(s)) note("kovan" + s.hives, t);
      if (s.barn && s.cows >= BARN.maxCows && s.sheep < api.PEN.max && api.penCost(s) <= s.money * 0.15 && api.buyPen(s)) note("koyun" + s.sheep, t);
    }
    if (!process.env.NOCOWS) { if (!s.barn && BARN.barnCost <= s.money * 0.5 && buyBarn(s)) note("ahır", t); if (s.barn && s.cows < BARN.maxCows && cowCost(s) <= s.money * 0.2 && buyCow(s)) note("inek" + s.cows, t); }
    // alışverişler: ucuz yetenek > çiftçi > tarla (maliyeti paranın dörtte birini aşmıyorsa)
    const pref = process.env.SKPREF || "", inPref = (x) => !!pref && x.branch >= 0 && x.id.replace(/\d+$/, "") === pref; // dal stratejisi karşılaştırması: bu dalın yetenekleri önce alınır
    for (const sk of SKILLS.filter((x) => skillAvailable(s, x)).sort((a, b) => inPref(b) - inPref(a) || a.cost - b.cost)) {
      if (buySkill(s, sk)) note("yetenek:" + sk.id, t);
    }
    if (farmerCost(s) <= s.money * 0.25 && s.farmers < 8 && buyFarmer(s)) note("çiftçi" + s.farmers, t);
    if (process.env.IDLE || !process.env.NOHELPERS) for (const h of ["seller", "planter"]) if (s.helpers[h] < 3 && api.helperCost(s, h) <= s.money * 0.25 && api.buyHelper(s, h)) note(h + s.helpers[h], t);
    if (!process.env.NOCOORD && !process.env.NOORDERS && s.farmers >= 3 && s.helpers.coord < 1 && api.helperCost(s, "coord") <= s.money * 0.25 && api.buyHelper(s, "coord")) note("koordinatör", t);
    if (api.greenhouseCost(s) <= s.money * 0.5 && api.buyGreenhouse(s)) note("sera" + s.greenhouse, t);
    if (expansionCost(s) <= s.money * 0.25 && buyPlot(s)) note("tarla" + s.plots.length, t);
    for (const id of api.UPGRADE_ORDER.slice().sort((a, b) => api.upgradeCost(s, a) - api.upgradeCost(s, b))) {
      if (api.upgradeCost(s, id) <= s.money * 0.5 && api.buyUpgrade(s, id)) note("yatırım:" + id + s.upgrades[id], t);
    }
    spent += moneyBeforeShop - s.money; // alışverişte harcanan (tohum hariç)
  }
  if (t % 20 === 0 && !idle) { fishingAction(s, rng); tickFishing(s, 99); fishingAction(s, rng); }
  if (t % 3600 === 0) spentAt[t] = spent;
  if (t % 600 === 0) { // durgunluk: son 10 dakikada toplam değer %10'dan az büyüdüyse uyar
    const v = totalValue(), prev = vHistory[vHistory.length - 1];
    if (prev !== undefined && vHistory.length >= 2 && v < prev * 1.1) { stagnation.push(t); }
    vHistory.push(v);
  }
  if (!quiet && marks.has(t)) {
    console.log(String(t).padEnd(5), String(Math.floor(s.money)).padEnd(9), String(Math.floor(totalValue())).padEnd(10), String(s.plots.length).padEnd(5), String(s.farmers).padEnd(6), String(Object.keys(s.skills).length).padEnd(7), String(s.harvests).padEnd(6), currentSeason(s).id);
  }
  }
}
function play(total, quiet) { for (let i = 0; i < total; i++) step(quiet); }

console.log("sn    para      değer      tarla çiftçi yetenek hasat  mevsim   ilk yeni ürün");
play(total, false);
console.log("\nilk görülme (sn):", Object.entries(firsts).map(([k, v]) => `${k}@${v}`).join("  "));
const SHARE_NAMES = { crop: "ekin", evolved: "birleştirme", egg: "yumurta", fish: "balık", cow: "süt/peynir", order: "sipariş", orchard: "bahçe", quest: "görev", trader: "tüccar", chain: "arı/yün", goal: "hedef ödülü" };
const shareOf = () => { const sum = Object.keys(SHARE_NAMES).reduce((a, k) => a + income[k], 0) || 1, o = {}; for (const k in SHARE_NAMES) o[k] = (100 * income[k]) / sum; o.festival = (100 * festBonus) / sum; return o; };
const pct = (v) => v.toFixed(1) + "%";
for (const h of [3600, 7200, 10800, 14400, 18000, 21600].filter((x) => x <= total)) {
  // son saatte harcanan paraya göre banka: küçükse oyuncu hâlâ harcıyor demektir
  const lastHour = (spentAt[h] || 0) - (spentAt[h - 3600] || 0);
  if (h === total) console.log(`para/harcama oranı (son saat, ${h} sn): ${lastHour > 0 ? (s.money / lastHour).toFixed(1) : "harcama yok"}  (son saatte harcanan ${Math.floor(lastHour)})`);
}
console.log(`toplam satış: ${Math.floor(s.soldTotal)}`);
console.log(`hayvanlar: tavuk ${s.hens} (yumurta ${s.stats.eggs}), inek ${s.cows} (süt ${s.stats.milk}), mısır stoku ${s.inventory.corn || 0}`);
console.log(stagnation.length ? `DURGUNLUK uyarısı (10 dk toplam değer artışı < %10): ${stagnation.map((x) => Math.round(x / 60) + " dk").join(", ")}` : "durgunluk uyarısı yok");
if (stagnation.length) console.log("  (not: tek turda 2 saatten sonra gelir sabitlendiği için doğal; yeniden doğuş zamanı. Asıl ölçü: --turlar modunda tur başına sıfır uyarı)");
const sh0 = shareOf();
console.log(`gelir payı: ${Object.keys(SHARE_NAMES).map((k) => `${SHARE_NAMES[k]} ${pct(sh0[k])}`).join("  ")}  | festival ek geliri ${pct(sh0.festival)} (siparişler ${s.stats.orders} adet, görev ${s.stats.quests}, meyve ${s.stats.fruit}; hayvan+balık ${pct(sh0.egg + sh0.fish + sh0.cow)})`);
{ const big = Object.keys(SHARE_NAMES).filter((k) => sh0[k] > 30); if (big.length) console.log(`UYARI: tek kaynak geliri %30'u aşıyor: ${big.map((k) => `${SHARE_NAMES[k]} ${pct(sh0[k])}`).join(", ")}`); }

function buyPerks() { // harcanabilir tohumları öncelik sırasıyla yükseltmelere ver (NOPERKS=1: karşılaştırma)
  let pri = ["startMoney", "gain", "plots", "startFarmer", "discount", "weather", "offline", "orders", "hands", "golden"];
  if (process.env.PERKBRANCH) { const b = +process.env.PERKBRANCH; pri = ["startMoney", "gain"].concat(api.PERK_ORDER.filter((id) => api.PERKS[id].branch === b)); } // K63: yalnızca bir dalı (ve temel güçleri) al
  for (let again = true; again;) { again = false; for (const id of pri) if (api.buyPerk(s, id)) { again = true; break; } }
  s.money = Math.max(s.money, api.perkValue(s, "startMoney")); s.farmers = api.perkValue(s, "startFarmer");
  while (s.plots.length < 9 + api.perkValue(s, "plots")) s.plots.push(null);
}

// Yeniden doğuş karşılaştırması: node sim.js 10800 prestige -> 1. tur total sn, sonra 2. turun ilk saati (yetenekler kalıcı)
if (process.argv[3] === "prestige") {
  s.boss.session = Math.max(2, s.boss.session); // sim yaratığı oynamaz: Kraken yenilmiş sayılır
  const gain = api.rebirth(s);
  if (gain === null) { console.log("\nyeniden doğuş henüz yapılamıyor"); process.exit(0); }
  console.log(`\n--- yeniden doğuş: Altın Tohum +${gain}, gelir çarpanı x${api.prestigeMult(s).toFixed(2)} ---`);
  if (!process.env.NOPERKS) buyPerks();
  const sold0 = s.soldTotal;
  play(3600, true);
  const second = Math.floor(s.soldTotal - sold0); // para harcamayla oynadığı için "o saatte satılan toplam" ölçülür
  s = newState(); play(3600, true);
  console.log(`ilk saatte satılan: 1. tur ${Math.floor(s.soldTotal)}, 2. tur ${second} -> ${(second / Math.max(1, s.soldTotal)).toFixed(2)}x`);
}

// Tur modu: node sim.js 10800 --turlar 3 -> ilk N yeniden doğuşu otomatik oynar (yeterince tohum birikince), tur sürelerini hedefle karşılaştırır
const ti = process.argv.indexOf("--turlar");
if (ti > 0) {
  const rounds = +process.argv[ti + 1] || 3, goals = [100, 60, 45]; // dakika; sonraki turlar: bir öncekinden uzun sürmemeli
  const bad = []; let lastMins = Infinity, lastGain = 0;
  console.log("\n--- tur modu ---");
  let startTick = 0;
  s = newState(); tick = 0; spent = 0; vHistory.length = 0; stagnation.length = 0;
  for (const k in income) income[k] = 0; festBonus = 0; // tur modunda gelir payları yalnızca turlardan hesaplanır
  for (let r = 0; r < rounds; r++) {
    for (;;) {
      step(true);
      if (tick - startTick > 12 * 3600) break;
      if (tick % 60 === 0 && (s.boss.session = Math.max(2, s.boss.session), api.canRebirth(s))) break; // K50: oyuncu eşik dolar dolmaz yeniden doğar (tur süresi PRESTIGE.minSoldScale ile belirlenir)
    }
    const mins = (tick - startTick) / 60, gain = api.rebirth(s);
    const goal = goals[r] !== undefined ? goals[r] : lastMins, okTime = gain !== null && mins <= goal * 1.1 && mins <= lastMins * 1.05;
    if (!okTime) bad.push(`tur ${r + 1}: ${mins.toFixed(0)} dk > hedef ${goal}`);
    if (gain !== null && gain < lastGain) bad.push(`tur ${r + 1}: tohum kazancı düştü (${gain} < ${lastGain})`);
    if (gain !== null) { lastMins = mins; lastGain = gain; }
    if (stagnation.length) bad.push(`tur ${r + 1}: durgunluk uyarısı`);
    console.log(`tur ${r + 1}: ${mins.toFixed(0)} dk (hedef <= ${goals[r] !== undefined ? goals[r] : "önceki tur"}), +${gain} tohum, toplam ${s.prestige.seeds}, durgunluk uyarısı ${stagnation.length}${stagnation.length ? " @" + stagnation.map((x) => Math.round(x / 60)).join(",") + " dk" : ""}`);
    if (r === 2) goalEarly = { pay: shareOf().goal, puan: goalPts, tohum: goalSeeds }; // K99: ilk 3 turda hedef ödülü payı
    if (gain === null) break;
    if (!process.env.NOPERKS) buyPerks(); startTick = tick; spent = 0; vHistory.length = 0; stagnation.length = 0;
  }
  { const sh = shareOf(); console.log("TURGELIR " + JSON.stringify(sh)); }
  console.log("TURHEDEF " + JSON.stringify(goalEarly || {}));
  console.log("TURDOYGUN " + (satGot / (satFull || 1)).toFixed(3));
  console.log("TURTUCCAR " + JSON.stringify({ kabul: trades, fazla: Math.round(traderGain) }));
  console.log(bad.length ? "HEDEF TUTMADI: " + bad.join("; ") : "tur süreleri hedefte");
}
