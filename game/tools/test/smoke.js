// Duman testi: veri tutarlılığı, kayıt göçleri, bozuk kayıt, temel oyun mantığı.
// Çalıştır: node game/tools/test/smoke.js  (hata varsa çıkış kodu 1)
const fs = require("fs");
const path = require("path");
const store = {};
global.localStorage = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };
const dir = path.join(__dirname, "..", "..", "src");
const files = ["data/config", "data/crops", "data/seasons", "data/automation", "data/coop", "data/weather", "data/upgrades", "data/achievements", "data/goals", "data/recipes", "data/orders", "data/boss", "data/village", "data/metin", "data/hybrids", "data/factory", "data/skills", "format", "save", "farm", "village", "tutorial", "itemcard", "world", "sound"];
const code = files.map((f) => fs.readFileSync(path.join(dir, f + ".js"), "utf8")).join("\n");
const g = new Function(code + "\nreturn { achActive, friendLevel, friendMult, friendAdd, PAZAR, recipePool, recipeLocked, masterOpen, canMaster, smithMaster, toolSellMult, sellMult, setHelperWalk, helperJobs, finishHelperJob, HYBRIDS, HYBRID_QTY, canHybridize, hybridize, syncHybridCrops, GOALS, checkGoals, goalChainSteps, skillTreeDone, addSkillPoints, orderReward, SEASONS, WEATHER, DEFENSES, AD_EN, supplyCap, supplyInfo, coordHolds, coordStockTarget, newOrder, satFactor, saveStatus, supplyLoadSum, offlineHeld, t, setLang, LANGS, METIN, yerel, ACHIEVEMENTS, QUESTS, TUTORIAL_STEPS, LEGEND, legendMult, legendGain, canLegend, legendRebirth, sellItem, SUPPLY, satFactor, satLoad, supplyInfo, saleValue, tickSupply, recordSale, CONFIG, CROPS, CROP_ORDER, SEASONS, EVOLVED, EVOLVED_ORDER, RECIPES, SKILLS, EXPANSION, formatNumber, newState, loadGame, saveGame, advance, plantPlot, harvestPlot, sellAll, craft, canCraft, buyFarmer, buyUpgrade, upgradeCost, UPGRADES, weatherMult, tickWeather, WEATHER, sfx, audio, SFX, soundWatch, soundWatchReset, soundOn, MUSIC, cropInfo, spriteRow, SELECTABLE_CROPS, EVOLVED_CROPS, rebirth, rebirthGain, canRebirth, prestigeMult, QUESTS, tickQuests, questReward, questSync, questDifficulty, newQuest, ORCHARD, FRUITS, buyTree, treeReady, seedMult, tickFestival, FESTIVAL, festivalSellMult, effectiveSeeds, orderRefill, orderReward, PRESTIGE, buyGreenhouse, greenhouseCost, GREENHOUSE, seasonMultFor, sellableCount, checkAchievements, ACHIEVEMENTS, tickGolden, clickGolden, GOLDEN, nextGoal, exportSave, importSave, itemPrice, fxEvents, plantableCrop, fishingAction, tickFishing, pickFish, TRADER, tickTrader, newTraderOffers, acceptOffer, canAcceptOffer, canRequestOffer, toggleRequest, offerRequested, saveStatus, tabClaim, tabRelease, restoreBackup, backupCount, resetGame, clockWentBack, SAVE_GUARD, CROP_PREMIUM, FISHING, RARE_FISH, currentSeason, buyBait, baitCost, fishEligible, catchFish, buyHen, henCost, COOP, itemInfo, PRODUCE, BARN, buyBarn, buyCow, cowCost, feedReserved, canPlant, HELPER_SETTINGS, cycleHelperSetting, helperSettingName, bestCrop, helperCrop, sellMult, MARKET, marketMult, tickMarket, marketHighlight, PERKS, PERK_ORDER, buyPerk, perkAvailable, perkSpent, perkValue, offlineCap, ORDERS, tickOrders, expiryWarnings, newOrder, orderReward, canDeliver, deliverOrder, buyHelper, helperCost, buyPlot, expansionCost, buySkill, skillAvailable, guideText, skipGuide, GUIDE, feedWarning, COORD, coordPlan, offlineBar, HELPERS, coordNeeds, coordCrop, coordActive, coordReserved, PRESTIGE, rebirthMinSold, tourSold, simulateOffline, plantBlockReason, harvestPoints, inventoryValue, skillSum, SKILL_BRANCHES, carryCount, carryCap, depositCarry, movePlayer, walkToward, nearestTarget, inReach, plotRect, DEPO, PLAY, PLAYER_SIZE, worldTargets, targetAt , itemCard, TUTORIAL_STEPS, tutorialActive, tutorialTick, tutorialNext, tutorialSkip, tutorialRestart, GUIDE , cropUnlocked, cropRebirthLocked, seedPremium, buySeeds, maxSeedBuy, coordSummary, coordPick, coordRank, coordHolds, coordProjected, coordMarketCrop, seasonCrop, statsSummary, DEFENSES, DEFENSE, DEFENSE_ORDER, defenseCost, buyDefense, weatherMult, PERK_BRANCHES, PERK_RESPEC, perkUnlocked, perkRespecFee, respecPerks, tickRecords, HIVE, PEN, hiveCost, penCost, buyHive, buyPen, FACTORIES, FACTORY, factoryInfo, buyFactory, runFactories, coordOverride, coordDecisions, DAILY, WEEKLY, dailyInfo, claimDaily, weeklyInfo, tickWeekly, rebirthMinSold, bossPunish, plotBroken, plotRepairCost, repairPlot, brokenRepairSummary, repairAllPlots, plotPrice, endBossSession, bossScars, tickHero, heroFee, hireHero, heroWanted, BOSS, VILLAGE, tickVillage, smithMake, newBoss, newBossRequest, tickBoss, deliverBoss, bossShortfall, bossInterval, coordHybridTarget, coordHybridMake, hybridLabOn };")();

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
  ok(Object.keys(r.inputs).every((i) => g.itemInfo(i)), `tarif malzemeleri ${r.output}`);
}
eq(g.EVOLVED_ORDER.length, Object.keys(g.EVOLVED).filter((id) => !g.EVOLVED[id].hybrid && !g.EVOLVED[id].factory).length, "EVOLVED_ORDER tamam (melezler ve tesis ürünleri hariç)");
const ids = g.SKILLS.map((s) => s.id);
eq(new Set(ids).size, ids.length, "yetenek id'leri tekil");
ok(g.SKILLS.every((s) => s.requires.concat(s.requiresAny).every((r) => ids.includes(r))), "yetenek şartları var");
eq(g.SKILL_BRANCHES.length, 10, "10 dal");
eq(g.SKILLS.length, 1 + 10 * 5, "çekirdek + 10 dal x 5 kademe");
ok(g.SKILL_BRANCHES.every((b) => b.tiers.length === 5), "her dalda 5 kademe");
{
  const open = new Set(); let ch = true;
  while (ch) { ch = false; for (const s of g.SKILLS) if (!open.has(s.id) && s.requires.every((r) => open.has(r)) && (!s.requiresAny.length || s.requiresAny.some((r) => open.has(r)))) { open.add(s.id); ch = true; } }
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
// K44: sabit eski kayıt dosyaları (tools/test/fixtures) güncel sürüme göçer, alanlar korunur, NaN yok
const finiteDeep = (o, path = "") => { if (typeof o === "number") return Number.isFinite(o) ? null : path; if (o && typeof o === "object") for (const k in o) { const r = finiteDeep(o[k], path + "." + k); if (r) return r; } return null; };
for (const v of [10, 14, 17, 19, 20, 21, 23, 25, 26, 28, 29, 30, 31, 32, 33, 34, 35, 36]) {
  const raw = JSON.parse(fs.readFileSync(path.join(__dirname, "fixtures", `save-v${v}.json`), "utf8")); store[g.CONFIG.saveKey] = JSON.stringify(raw); const m = g.loadGame();
  eq(m.version, g.CONFIG.saveVersion, `v${v} fixture güncel sürüme göçer`); eq(m.money, 4321, `v${v}: para korunur`); eq(m.plots.filter(Boolean).length, 3, `v${v}: ekili tarlalar korunur`); ok(m.plots[1] && m.plots[1].crop === "tomato" && m.plots[1].growth === 1, `v${v}: tarla içeriği`);
  eq(m.farmers, 3, `v${v}: çiftçi`); eq(m.hens, 2, `v${v}: tavuk`); ok(Object.keys(m.skills).length === 0 && m.skillPoints === (raw.skillPoints || 0) + 3 && m.treeRefund === 3, `v${v}: yeni ağaç: harcanan puan (çekirdek 1 + toprak1 2) iade edildi, yetenekler boş (${m.skillPoints}/${m.treeRefund})`); ok(m.goalsDone.g_sell1 && m.goalsDone.g_sell10k && !m.goalsDone.g_legend && m.skillPoints >= 3, `v${v}: tutan hedefler ödülsüz işaretlendi`); eq(m.soldTotal, 15000, `v${v}: toplam satış`); eq(m.helpers.seller, 1, `v${v}: satıcı`); eq(m.helpers.coord, 0, `v${v}: koordinatör 0`);
  eq(m.inventory.carrot, 12, `v${v}: depo`); ok(m.carry.carrot === 2 && m.hold.carrot, `v${v}: çanta ve saklanan`); eq(finiteDeep(m), null, `v${v}: NaN/Infinity yok`);
  ok(Array.isArray(m.orders) && m.settings && typeof m.settings.coordOn === "boolean" && m.perks && typeof m.guide === "number" && m.upgrades && typeof m.barn === "boolean", `v${v}: yeni alanlar eklendi`);
  if (v >= 14) { eq(m.helpers.fisher, 1, `v${v}: balıkçı`); ok(m.achievements.harvest1 && m.stats.fish === 4 && m.greenhouse === 1, `v${v}: başarım/istatistik/sera`); }
  if (v >= 17) { eq(m.upgrades.harvest, 2, `v${v}: yatırımlar`); eq(m.prestige.seeds, 5, `v${v}: Altın Tohum`); eq(m.settings.sound, v !== 17, `v${v}: ses ayarı`); eq(m.stats.orders, 2, `v${v}: teslim sayacı`); ok(m.orders.length === g.ORDERS.slots || m.orders.length === 3, `v${v}: sipariş yuvaları`); }
  eq(m.orchard.length, 4, `v${v}: bahçe yuvaları`); ok(v >= 21 ? m.orchard[0] && m.orchard[0].age === 900 && m.stats.fruit === 5 : m.orchard.every((t) => t === null) && m.stats.fruit === 0, `v${v}: bahçe`);
  ok(Array.isArray(m.quests) && m.quests.length === 0 && m.stats.quests === 0, `v${v}: görevler boş başlar`);
  if (v >= 19) { eq(m.cows, 2, "v19: inek"); ok(m.barn === true && m.stats.milk === 7 && m.perks.startMoney === 1, "v19: ahır, süt, kalıcı yükseltme"); eq(m.settings.plantMode, "selected", "v19: yardımcı ayarı korunur"); eq(m.prestige.base, 5, "v19: prestij tabanı"); }
  eq(m.bait, v >= 25 ? 1 : 0, `v${v}: yem seviyesi`); ok(m.caught && Object.keys(m.caught).length === (v >= 25 ? 2 : 0), `v${v}: tutulan balık sayıları`); eq(m.stats.festivals, v >= 26 ? 3 : 0, `v${v}: festival sayacı`); ok(m.trader === null && m.stats.trades === 0 && Number.isFinite(m.traderClock), `v${v}: tüccar alanları`);
  const again = g.loadGame(); store[g.CONFIG.saveKey] = JSON.stringify(m); eq(g.loadGame().version, g.CONFIG.saveVersion, `v${v}: göçmüş kayıt tekrar yüklenir`);
}
// 300 rastgele bozuk kayıt: her alan (yeni alanlar dahil) çöpe çevrilir, yükleme asla hata vermez ve her sayı sonlu kalır
{ let sd = 4242; const rnd = () => (sd = (sd * 1664525 + 1013904223) % 4294967296) / 4294967296;
  const junk = () => [NaN, null, "x", -5, 1e300, [], {}, [1, 2], { a: 1 }, true, "1e999", 0.5, -Infinity][Math.floor(rnd() * 13)];
  const keys = Object.keys(JSON.parse(JSON.stringify(g.newState()))), full = g.newState(); full.orders = [{ items: { carrot: 5 }, mult: 2, points: 1, left: 100 }, { wait: 5 }]; full.barn = true; full.cows = 2; full.helpers.coord = 1; full.perks = { startMoney: 1 }; full.stats.milk = 3; full.settings.coordFocus = "animals"; full.offlineBank = 5;
  let threw = 0, bad = 0;
  for (let n = 0; n < 300; n++) { const x = JSON.parse(JSON.stringify(full)); for (let k = 0; k < 1 + Math.floor(rnd() * 5); k++) { const key = keys[Math.floor(rnd() * keys.length)]; if (rnd() < 0.6) x[key] = junk(); else if (x[key] && typeof x[key] === "object" && !Array.isArray(x[key])) { const sub = Object.keys(x[key]); if (sub.length) x[key][sub[Math.floor(rnd() * sub.length)]] = junk(); } }
    store[g.CONFIG.saveKey] = JSON.stringify(x); try { const m = g.loadGame(); if (finiteDeep(m) || !Array.isArray(m.plots) || !Array.isArray(m.orders) || m.version !== g.CONFIG.saveVersion) bad++; } catch (e) { threw++; } }
  eq(threw, 0, "300 bozuk kayıt: hata fırlatmaz"); eq(bad, 0, "300 bozuk kayıt: sonlu sayılar ve geçerli yapı"); }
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
  const sk = (id) => g.SKILLS.find((x) => x.id === id);
  s.skillPoints = 100; s.skills = {};
  ok(!g.buySkill(s, sk("toprak1")), "çekirdek olmadan 1. kademe alınamaz"); ok(g.buySkill(s, sk("core")), "çekirdek alınır");
  ok(g.buySkill(s, sk("toprak1")), "çekirdekten 1. kademe"); ok(!g.buySkill(s, sk("toprak3")), "3. kademe için 2. kademe ve komşu şart");
  // tek yönlü değil: komşu genin 1. kademesinden de girilir, 2. kademeler arası yanlara geçilir
  s.skills = { toprak1: true }; ok(g.skillAvailable(s, sk("hasat1")), "komşu genin 1. kademesinden giriş (çekirdeksiz)");
  s.skills = { toprak1: true, toprak2: true }; ok(g.skillAvailable(s, sk("hasat2")), "komşu genin 2. kademesine yanlara geçiş");
  ok(!g.skillAvailable(s, sk("toprak3")), "3. kademe tek başına yetmez (çaprazlama)");
  s.skills = { toprak1: true, toprak2: true, hasat2: true }; ok(g.skillAvailable(s, sk("toprak3")), "komşu 2. kademeyle 3. kademe açılır");
  // K94: tüm yetenekler açıkken puan gelmez; biri eksikse gelir
  { const t = g.newState(); t.skills = {}; for (const x of g.SKILLS) t.skills[x.id] = true; t.skillPoints = 0;
    ok(g.skillTreeDone(t), "ağaç tamam"); g.addSkillPoints(t, 5); eq(t.skillPoints, 0, "ağaç tamamken puan verilmez");
    t.inventory = { carrot: 1e6 }; g.sellAll(t); eq(t.skillPoints, 0, "ağaç tamamken satış puan vermez");
    delete t.skills.sans5; ok(!g.skillTreeDone(t), "eksik yetenek"); g.addSkillPoints(t, 5); eq(t.skillPoints, 5, "ağaçta yetenek kalınca puan gelir"); }
  // K95: hedef zinciri: sıralı, ödül bir kez, kalıcı, kayıttan geçer
  { const t = g.newState(), steps = g.goalChainSteps(t);
    ok(g.GOALS.length >= 42 && steps.length === g.GOALS.length && new Set(g.GOALS.map((x) => x.id)).size === g.GOALS.length, "zincirde 40+ benzersiz hedef");
    ok(steps.every((x) => x.progress >= 0 && x.progress <= 1 && !x.done && x.reward), "yeni oyunda hiçbiri bitmemiş, hepsinin ödül metni var");
    eq(steps[0].progress, 0, "ilk hedef ilerleme 0"); const m0 = t.money;
    t.harvests = 1; eq(g.checkGoals(t).join(), "İlk hasat", "ilk hasat hedefi biter"); eq(t.money, m0 + 30, "ödül verilir");
    eq(g.checkGoals(t).length, 0, "ödül ikinci kez verilmez");
    t.soldTotal = 1000; const mq = t.money; g.checkGoals(t); ok(t.goalsDone.g_sell1k && t.money >= mq + 400, "1K satış hedefi 400 para verir");
    t.prestige.count = 1; const mr = t.money; g.checkGoals(t); ok(t.goalsDone.g_rebirth1 && t.money >= mr + 8000, "ilk doğuş hedefi 8000 para verir");
    g.saveGame(t); const l = g.loadGame(); ok(l.goalsDone.g_harvest1 && l.goalsDone.g_rebirth1 && !l.goalsDone.g_legend, "biten hedefler kayıttan geri gelir");
    t.money = 1e12; t.soldTotal = 1e9; t.harvests = 1e4; t.prestige.count = 3; t.skillPoints = 0; g.checkGoals(t); g.saveGame(t);
    t.skills = {}; for (const x of g.SKILLS) t.skills[x.id] = true; g.checkGoals(t);
    ok(t.goalsDone.g_skillall && g.goalChainSteps(t).filter((x) => x.done).length > 15, "ağaç tamamlanınca son yetenek hedefi biter");
    const near = (st) => g.goalChainSteps(st).find((x) => !x.done);
    const e = g.newState(); ok(near(e) && near(e).progress < 1, "her durumda yakın bir hedef var"); }
  // K99: hedef ödülü tekrarlanamaz: yeniden doğuşta işaretler kalır, ikinci kez ödül yok
  { const t = g.newState(); t.plots = new Array(16).fill(null); t.soldTotal = 1e9; t.harvests = 2000; g.checkGoals(t); const done = Object.keys(t.goalsDone).length; ok(done > 10, `büyük ilerlemede çok hedef biter (${done})`);
    const m1 = t.money, sd1 = t.prestige.seeds, p1 = t.skillPoints; ok(g.canRebirth(t), "doğuşa hazır"); g.rebirth(t); const sd2 = t.prestige.seeds;
    ok(Object.keys(t.goalsDone).length >= done, "doğuş hedef işaretlerini silmez"); g.checkGoals(t); t.soldTotal = 1e9; t.harvests = 2000; const mm = t.money, pp = t.skillPoints, sd2b = t.prestige.seeds; g.checkGoals(t); eq(t.money, mm, "doğuştan sonra aynı hedefler para vermez"); eq(t.skillPoints, pp, "ya da puan"); eq(t.prestige.seeds, sd2b, "ya da Altın Tohum"); }
  // K100: ağaç yenileme iadesi: tier 3 = 8 puan; negatif/bozuk puan 0'a iner; güncel sürümdeki kayıt dokunulmaz
  { const raw = JSON.parse(fs.readFileSync(path.join(__dirname, "fixtures", "save-v36.json"), "utf8")); raw.skills = { core: true, toprak1: true, toprak2: true, toprak3: true, gezgin1: true, bilinmeyen9: true }; raw.skillPoints = -5; store[g.CONFIG.saveKey] = JSON.stringify(raw);
    const m = g.loadGame(); eq(m.skillPoints, 1 + 2 + 4 + 8 + 2, "iade = çekirdek 1 + toprak 2/4/8 + gezgin1 2 (bozuk puan 0 sayılır)"); eq(m.treeRefund, 17, "iade miktarı işaretli");
    const cur = g.newState(); cur.skills = { core: true, toprak1: true }; cur.skillPoints = 4; store[g.CONFIG.saveKey] = JSON.stringify(cur); const k = g.loadGame();
    ok(k.skills.core && k.skills.toprak1 && k.skillPoints === 4 && k.treeRefund === 0, "güncel sürüm kaydında yetenekler ve puan dokunulmaz, iade yok"); }
  // K96: tohum melezleme: tarif, bedel, tohum, ekim, kayıt, seçici listesi
  { const t = g.newState(), h = g.HYBRIDS[0];
    ok(g.HYBRIDS.length >= 10 && new Set(g.HYBRIDS.map((x) => x.id)).size === g.HYBRIDS.length && g.HYBRIDS.every((x) => g.CROPS[x.a] && g.CROPS[x.b] && g.EVOLVED_CROPS[x.crop] && g.EVOLVED[x.crop].sellPrice > 0 && x.cost > 0 && x.seconds > 0), "10+ benzersiz tarif, ebeveynler ve melez ekin tanımlı");
    ok(g.HYBRIDS.every((x) => g.EVOLVED[x.crop].sellPrice > Math.min(g.CROPS[x.a].sellPrice, g.CROPS[x.b].sellPrice)), "melez ürün en az zayıf ebeveyni geçer");
    ok(!g.canHybridize(t, h.a, h.b), "para yetmezse melezlenmez"); ok(!g.canHybridize(t, h.a, h.a), "aynı iki tohumdan melez olmaz"); ok(!g.canHybridize(t, "carrot", "grape"), "tarifsiz çift melezlenmez");
    t.money = h.cost; const n0 = g.SELECTABLE_CROPS.length;
    ok(!g.canHybridize(t, h.b, h.a), "Melezlik tesisi yokken melezlenmez");
    t.soldTotal = 3e5; t.money = 1e9; const fi = g.factoryInfo(t, "lab"); ok(fi.lab && fi.maxLevel === 1 && fi.recipes.length === 0 && fi.canBuy, "Melezlik tek seviyeli, tarifsiz bina");
    ok(g.buyFactory(t, "lab") && t.factories.lab === 1 && !g.buyFactory(t, "lab"), "Melezlik alınır, ikinci kez alınmaz"); g.runFactories(t, 1000);
    t.money = h.cost;
    ok(g.canHybridize(t, h.b, h.a), "sıra fark etmez"); ok(g.hybridize(t, h.a, h.b), "melezleme yapılır");
    eq(t.money, 0, "bedel düşer"); eq(t.inventory[h.crop], g.HYBRID_QTY, "melez tohum depoya girer"); ok(t.hybrids[h.id], "melez keşfedildi"); eq(g.SELECTABLE_CROPS.length, n0 + 1, "keşfedilen melez seçici listesine girer");
    t.selectedCrop = h.crop; t.seasonClock = 0; t.plots = [null]; t.plots.length = 9; t.plots.fill(null);
    const season = g.currentSeason(t).id; if (g.EVOLVED_CROPS[h.crop].plantSeasons && !g.EVOLVED_CROPS[h.crop].plantSeasons.includes(season)) t.seasonClock = 1e9; // uygun mevsim değilse ilerlet
    for (let k = 0; k < 6 && !g.plantPlot(t, 0); k++) t.seasonClock += g.CONFIG.seasonLength || 600;
    eq(t.inventory[h.crop], g.HYBRID_QTY - 1, "ekim depodan 1 melez tohum harcar");
    g.saveGame(t); const l = g.loadGame(); ok(l.hybrids[h.id] && l.inventory[h.crop] === g.HYBRID_QTY - 1, "melezler ve tohumlar kayıttan döner"); ok(g.SELECTABLE_CROPS.includes(h.crop), "yüklenince melez seçilebilir");
    ok(l.factories.lab === 1, "Melezlik kayıttan döner");
    { const o = g.newState(); o.hybrids = { [h.id]: true }; ok(g.canHybridize(Object.assign(o, { money: 1e9 }), h.a, h.b), "eski kayıtta melez keşfedilmişse tesis aranmaz"); }
    const f = g.loadGame(); f.hybrids = {}; g.syncHybridCrops(f); eq(g.SELECTABLE_CROPS.length, n0, "keşfedilmemiş melez listede yok"); g.syncHybridCrops(l); }
  // yeni etkiler: hayvan hızı/fiyatı, meyve, Altın Başak, sipariş ödülü
  { const t = g.newState(); t.skills = {}; const base = g.itemPrice(t, "egg"), fruit0 = g.itemPrice(t, "fruit_apple");
    t.skills = { hayvan2: true }; ok(g.itemPrice(t, "egg") > base, "Temiz Ağıl hayvan ürünü fiyatını artırır");
    t.skills = { bahce2: true }; ok(g.itemPrice(t, "fruit_apple") > fruit0, "Aşı meyve fiyatını artırır");
  }
  s.skills = { gezgin2: true }; eq(g.carryCap(s), g.CONFIG.carryCap + 4, "Büyük Çanta kapasiteyi artırır");
  s.skills = { gezgin1: true }; ok(Math.abs(g.skillSum(s, "speed") - 0.2) < 1e-9, "Çizmeler hızı artırır");
}
{
  const s = g.newState(); s.farmers = 1; s.money = 50; s.plots[0] = { crop: "carrot", growth: 0 };
  const now0 = Date.now(); s.savedAt = now0 - 1500 * 1000;
  const away = g.simulateOffline(s, now0);
  ok(away && away.seconds === 1500 && s.harvests > 0, "çevrimdışı kazanç çiftçiyle çalışır");
  s.savedAt = Date.now() + 5000; eq(g.simulateOffline(s, Date.now()), null, "gelecek tarihli kayıt yok sayılır");
  { const r = g.newState(); r.farmers = 1; r.plots[0] = { crop: "carrot", growth: 0 }; const m0 = r.money; r.savedAt = Date.now() - 1000; eq(g.simulateOffline(r, Date.now()), null, "1 sn yokluk çevrimdışı kazanç/özet üretmez"); r.savedAt = Date.now() - 30000; eq(g.simulateOffline(r, Date.now()), null, "1 dk altı yokluk kazanç üretmez"); eq(r.money, m0, "kısa yoklukta para değişmez");
    const q = g.newState(); q.soldTotal = 1e7; q.savedAt = 1000; const t1 = 1000 + 20 * 60 * 1000; ok(g.simulateOffline(q, t1), "20 dk yokluk oynatılır"); eq(q.savedAt, t1, "oynatılan süre tüketilir (savedAt ilerler)"); eq(g.simulateOffline(q, t1 + 1000), null, "hemen ardından tekrar dönünce çifte kazanç yok"); }
  s.savedAt = Date.now() - 100 * 3600 * 1000; eq(g.simulateOffline(s, Date.now()).seconds, g.CONFIG.maxOfflineSeconds, "çevrimdışı üst sınır");
}
// --- karakter, çanta, depo
{
  const s = g.newState();
  ok(s.player && s.player.x > 0 && Object.keys(s.carry).length === 0, "yeni oyunda karakter ve boş çanta");
  s.player.x = 5000; s.player.y = -5000; g.movePlayer(s, 1, -1, 1);
  ok(s.player.x <= g.PLAY.x + g.PLAY.w && s.player.y >= g.PLAY.y, "karakter oyun alanında kalır");
  s.player = { x: 120, y: 205, facing: 1 }; g.movePlayer(s, -1, 0, 0.5); eq(s.player.facing, -1, "sola yürüyünce yön -1");
  ok(g.walkToward(s, s.player.x, s.player.y, 0.1), "olduğu yere varış");
  // hasat çantaya girer, doluysa olmaz, depoya yaklaşınca boşalır
  s.plots[0] = { crop: "carrot", growth: 1 };
  s.player = { x: g.plotRect(s, 0).x + 20, y: g.plotRect(s, 0).y + 20, facing: 1 };
  const t = g.nearestTarget(s); ok(t && t.kind === "plot" && t.i === 0, "en yakın hedef tarla");
  ok(g.harvestPlot(s, 0, true), "elle hasat"); eq(g.carryCount(s), 1, "çantaya girdi"); eq(s.inventory.carrot, undefined, "depoya girmedi");
  for (let i = 0; i < g.carryCap(s) - 1; i++) s.carry.carrot++;
  s.plots[1] = { crop: "carrot", growth: 1 };
  ok(!g.harvestPlot(s, 1, true), "çanta doluyken elle hasat olmaz"); ok(g.harvestPlot(s, 1), "çiftçi hasadı doğrudan depoya");
  s.player = { x: g.DEPO.x + 10, y: g.DEPO.y + g.DEPO.h + 5, facing: 1 };
  ok(g.inReach(s, { rect: g.DEPO }), "depoya yakın");
  const n = g.depositCarry(s); eq(n, g.carryCap(s), "çanta boşaldı"); eq(g.carryCount(s), 0, "çanta boş"); eq(s.inventory.carrot, g.carryCap(s) + 1, "depoda toplam");
  ok(g.targetAt(s, g.DEPO.x + 1, g.DEPO.y + 1).kind === "depo", "depo hedefi tıklanabilir");
  const t2 = g.newState(); t2.plots[0] = { crop: "carrot", growth: 1 }; t2.farmers = 1; t2.farmerClock = 100; g.advance(t2, 1);
  ok(t2.inventory.carrot === 1 && g.carryCount(t2) === 0, "çiftçi çantaya dokunmaz");
}
store[g.CONFIG.saveKey] = JSON.stringify({ version: 6, money: 5, plots: [null], inventory: {}, seasonClock: 0, farmers: 0, farmerClock: 0, crafted: {}, hold: {}, skills: {}, skillPoints: 0, harvests: 0, soldTotal: 0, harvestPointsGiven: 0, sellPointsGiven: 0, selectedCrop: "carrot", savedAt: 1 });
{ const m = g.loadGame(); ok(m.version === g.CONFIG.saveVersion && m.player && m.carry, "v6 -> güncel: karakter ve çanta eklenir"); }
store[g.CONFIG.saveKey] = JSON.stringify({ version: g.CONFIG.saveVersion, player: { x: 99999, y: "a" }, carry: { carrot: 2, yok: 3 } });
{ const m = g.loadGame(); ok(m.player.x <= g.PLAY.w && Number.isFinite(m.player.y) && m.carry.carrot === 2 && m.carry.yok === undefined, "bozuk karakter/çanta düzelir"); }
{
  const h = g.newState(); h.money = 5000; h.inventory = { carrot: 3, tomato: 2 }; h.hold = { tomato: true };
  ok(g.buyHelper(h, "seller") && h.helpers.seller === 1, "satıcı alınır");
  g.advance(h, 25);
  ok(!h.inventory.carrot && h.inventory.tomato === 2, "satıcı saklananı satmaz, gerisini satar");
  ok(g.buyHelper(h, "planter"), "ekici alınır");
  h.plots[0] = null; h.selectedCrop = "carrot"; h.settings.plantMode = "selected"; g.advance(h, 6);
  ok(h.plots.some((p) => p && p.crop === "carrot"), "ekici boş tarlaya eker");
  const before = g.helperCost(h, "seller"); ok(before > 400, "satıcı maliyeti artar");
}
{
  const c = g.newState(); c.money = 1000; c.inventory = { carrot: 2 };
  ok(g.buyHen(c) && c.hens === 1, "tavuk alınır");
  g.advance(c, 70);
  ok(c.inventory.egg === 2 && !c.inventory.carrot, "tavuk yem yer, yumurta bırakır");
  g.advance(c, 100); ok(c.inventory.egg === 2, "yem yoksa yumurta olmaz");
  const before = c.money; g.sellAll(c); ok(c.money > before, "yumurta satılır");
  c.hens = 6; ok(g.henCost(c) === Infinity, "kümes dolunca tavuk alınmaz");
}
{
  const f = g.newState();
  eq(g.fishingAction(f, () => 0), "Olta atıldı", "olta atılır");
  eq(g.fishingAction(f, () => 0), "Çok erken çektin", "erken çekince balık yok");
  g.fishingAction(f, () => 0); g.tickFishing(f, 99);
  ok(f.fishing && f.fishing.phase === "bite", "bekleme bitince balık yemler");
  g.fishingAction(f, () => 0); ok(f.inventory.sardine === 1 && !f.fishing, "yemlerken çekince balık tutulur");
  g.fishingAction(f, () => 0); g.tickFishing(f, 99); g.tickFishing(f, 99); ok(!f.fishing, "geç kalınca balık kaçar");
  eq(g.pickFish(() => 0.999), "goldfish", "en nadir balık en sonda");
  const fs2 = g.newState(); fs2.fishing = { phase: "wait", t: 3 }; store[g.CONFIG.saveKey] = JSON.stringify(fs2);
  ok(g.loadGame().fishing === null, "olta durumu kayıttan yüklenmez");
}
{
  // K2: mevsim değişince otomasyon takılmaz (çilek yalnız ilkbaharda ekilir)
  const a = g.newState(); a.money = 1e6; a.farmers = 3; a.helpers.planter = 1; a.selectedCrop = "strawberry";
  for (let i = 0; i < a.plots.length; i++) a.plots[i] = { crop: "strawberry", growth: 0 };
  let idle = 0;
  for (let t = 0; t < 480; t++) { g.advance(a, 1); if (t > 40 && a.plots.every((p) => p) === false) idle++; a.money = Math.max(a.money, 1e6); }
  ok(idle < 60, "otomasyon mevsim geçişinde boş tarla bırakmaz (boş saniye: " + idle + ")");
  const b = g.newState(); b.money = 100; b.seasonClock = 3 * 120; // kış
  ok(g.plantableCrop(b, "strawberry") === "potato", "mevsim dışı üründe ekilebilen en pahalıya düşer");
}
{
  // K3/K4: geri bildirim olayları ve çevrimdışı özet
  const e = g.newState(); e.plots[0] = { crop: "carrot", growth: 1 }; g.fxEvents.length = 0;
  g.harvestPlot(e, 0); ok(g.fxEvents.length === 1 && g.fxEvents[0].kind === "harvest", "hasat olayı üretilir");
  g.sellAll(e); ok(g.fxEvents.some((x) => x.kind === "sell" && x.amount > 0), "satış olayı üretilir");
  const o = g.newState(); o.farmers = 1; o.savedAt = 1000; g.fxEvents.length = 0;
  const rep = g.simulateOffline(o, 1000 + 20 * 3600 * 1000);
  ok(rep.capped === true && g.fxEvents.length === 0, "8 saat sınırı işaretlenir, çevrimdışı olay kuyruğa girmez");
  const o2 = g.newState(); o2.savedAt = 1000; ok(g.simulateOffline(o2, 1000 + 60 * 1000).capped === false, "kısa yokluk sınırda değil");
}
{
  const q = g.newState();
  ok(g.itemPrice(q, "egg") === 8 && g.itemPrice(q, "carrot") === 3, "yeni oyunda yumurta taban fiyatta");
  q.soldTotal = 1e6; ok(g.itemPrice(q, "egg") > 8 * 5, "satış arttıkça yumurta fiyatı ölçeklenir"); q.soldTotal = 2e7;
  ok(g.itemPrice(q, "carrot") > 3 && g.itemPrice(q, "carrot") < 3 * (1 + g.CROP_PREMIUM.bonus), "ekin fiyatı yalnızca taze ürün primiyle büyür (K57)"); q.soldTotal = 5e4; eq(g.itemPrice(q, "carrot"), 3, "erken oyunda ekin primi yok"); q.soldTotal = 1e9; eq(g.itemPrice(q, "carrot"), 3 * (1 + g.CROP_PREMIUM.bonus), "prim üst sınırda");
}
{
  // K8: dışa/içe aktarma
  const x = g.newState(); x.money = 1234; x.farmers = 2; x.inventory = { egg: 3 }; x.skills = { core: true }; x.hens = 2;
  const txt = g.exportSave(x), y = g.importSave(txt);
  ok(y && y.money === 1234 && y.farmers === 2 && y.inventory.egg === 3 && y.skills.core && y.hens === 2, "dışa aktarılan kayıt aynen içe aktarılır");
  ok(g.importSave("bozuk metin") === null && g.importSave(txt.slice(0, 30)) === null && g.importSave("") === null, "bozuk metin reddedilir");
  ok(g.importSave("CIFTLIK1:" + Buffer.from(JSON.stringify({ version: 999 })).toString("base64")) === null, "gelecek sürüm reddedilir");
  ok(g.importSave("CIFTLIK1:" + Buffer.from("{}").toString("base64")) === null, "sürümsüz kayıt reddedilir");
  // K32: rehber v2 (10 adım, yalnızca kazanılan adım ilerler)
  const n = g.newState(); n.money = 10; const seq = [];
  const rec = () => { const t = g.guideText(n); if (t && seq[seq.length - 1] !== t) seq.push(t); return t; };
  ok(/ek$/.test(rec()), "1. adım: boş tarlaya ek"); eq(n.guide, 0, "ekmeden adım ilerlemez"); g.plantPlot(n, 0); ok(/büyüyor/.test(rec()) && n.guide === 1, "2. adım: ürün büyüyor (hasat bekleniyor)");
  n.plots[0].growth = 1; ok(/topla/.test(rec()), "olgun tarlayı topla"); g.harvestPlot(n, 0, true); ok(/depoya/.test(rec()), "3. adım: çantadakini depoya bırak"); g.depositCarry(n); ok(/sat|biriktir|Çiftçi/.test(rec()) && n.guide === 3, "4. adım: sat/çiftçi al");
  n.money = 500; ok(/Çiftçi al/.test(rec()), "para yetince çiftçi al"); g.buyFarmer(n); ok(/Tavuk|tavuk/.test(rec()) && n.guide === 4, "5. adım: tavuk"); n.money = 1000; g.buyHen(n); ok(/olta/.test(rec()) && n.guide === 5, "6. adım: olta");
  n.stats.fish = 1; ok(/O\)/.test(rec()) && n.guide === 6, "7. adım: sipariş (O)"); n.stats.orders = 1; ok(/Birleştir/.test(rec()) && n.guide === 7, "8. adım: birleştirme"); n.crafted.fire_tomato = 1; ok(/Yetenek/.test(rec()) && n.guide === 8, "9. adım: yetenek puanı harca");
  n.skills.core = true; eq(g.guideText(n), null, "16 tarla yokken Altın Tohum adımı görünmez"); eq(n.guide, 9, "10. adım bekler"); n.plots = new Array(16).fill(null); ok(/Yeniden Do/.test(g.guideText(n)), "16 tarlada Altın Tohum bilgisi görünür"); n.prestige.count = 1; eq(g.guideText(n), null, "yeniden doğunca rehber biter"); eq(n.guide, g.GUIDE.length, "rehber tamam");
  // K33: sonraki hedef = görünür alımların en ucuzu, ilerleme yüzdesi, "Al!" durumu
  { const n = g.newState(); n.money = 0; let t = g.nextGoal(n); ok(t && t.cost > 0 && t.progress === 0 && !t.ready, "hedef var, ilerleme 0 (" + (t && t.id) + ")");
    ok(!["seller", "planter", "fisher", "barn", "cow", "growth"].includes(t.id), "kilitli alımlar hedef olmaz (" + t.id + ")");
    n.money = t.cost / 2; t = g.nextGoal(n); ok(Math.abs(t.progress - 0.5) < 0.01 && !t.ready, "ilerleme yüzdesi");
    n.money = t.cost; t = g.nextGoal(n); ok(t.ready && t.progress === 1, "para yetince Al!");
    n.farmers = 1; n.money = 0; const ids = []; for (let k = 0; k < 6; k++) { const c = g.nextGoal(n); ids.push(c.id); n.money = 0; if (c.id === "seller") n.farmers = 1; n.hens = 6; n.plots = new Array(16).fill(null); }
    ok(g.nextGoal(n).cost <= 1e9, "hedef sonlu");
    const m = g.newState(); m.farmers = 2; m.plots = new Array(16).fill(null); m.hens = 99; m.greenhouse = 99; m.harvests = 1000; m.money = 1e6;
    const hs = g.nextGoal(m); ok(hs && ["seller", "planter", "fisher", "farmer", "growth", "sell", "harvest"].includes(hs.id), "tükenen alımlar atlanır (" + (hs && hs.id) + ")");
    const x = g.newState(); x.farmers = 5; x.plots = new Array(16).fill(null); x.hens = 99; x.greenhouse = 99; x.harvests = 0; x.money = 0; const c0 = g.nextGoal(x); ok(c0 && c0.id !== "growth", "yatırımlar 100 hasattan önce görünmez"); }
  // K34: çevrimdışı verim = CONFIG.offlineRate (%30); süre tavanı değişmez
  { eq(g.CONFIG.offlineRate, 0.3, "çevrimdışı verim %30");
    const mk = () => { const x = g.newState(); x.farmers = 3; x.money = 500; x.plots = x.plots.map(() => ({ crop: "carrot", growth: 0 })); return x; };
    const on = mk(), off = mk(); off.savedAt = 1000; for (let t = 0; t < 450; t += 2) g.advance(on, 2); const rep = g.simulateOffline(off, 1000 + 1500 * 1000);
    eq(rep.rate, 0.3, "özet oranı bildirir"); eq(rep.seconds, 1500, "özet gerçek yokluğu gösterir"); ok(Math.abs(rep.fill - 1500 / 1800) < 1e-9 && rep.cap === 1800, "özet bar doluluğunu bildirir");
    const lo = on.harvests * 0.9, hi = on.harvests * 1.1 + 2; ok(off.harvests >= lo && off.harvests <= hi, `1500 sn yokluk = 450 sn çevrimiçi (${off.harvests} ~ ${on.harvests})`); }
  // K38: Koordinatör
  { const mk = () => { const x = g.newState(); x.helpers.coord = 1; x.money = 1e6; x.soldTotal = 1e6; x.plots = new Array(9).fill(null); x.orders = [{ items: { tomato: 12 }, mult: 2, points: 0, left: 300 }, { wait: 5 }, { wait: 5 }]; return x; };
    const a = mk(); ok(g.coordActive(a) && g.coordNeeds(a).tomato === 12, "açık siparişin ihtiyacı sayılır"); eq(g.coordCrop(a), "tomato", "koordinatör siparişteki ürünü eker (ilkbahar)");
    a.inventory.tomato = 5; a.plots[0] = { crop: "tomato", growth: 0 }; a.plots[1] = { crop: "tomato", growth: 0 }; ok(g.coordCrop(a) === "tomato", "stok+büyüyenler ihtiyacın altındaysa ekmeye devam eder");
    for (let k = 2; k < 9; k++) a.plots[k] = { crop: "tomato", growth: 0 }; ok(g.coordCrop(a) === null, "yeterince ekilince başka ürüne geçer");
    a.inventory.tomato = 3; eq(g.sellableCount(a, "tomato"), 0, "siparişlik ürün satılmaz"); a.settings.coordOn = false; eq(g.sellableCount(a, "tomato"), 3, "kapalıyken satılır"); ok(!g.coordActive(a), "kapalıyken etkisiz");
    const b = mk(); b.inventory.tomato = 12; ok(g.canDeliver(b, 0), "teslim edilebilir"); for (let k = 0; k < 20; k++) g.advance(b, 1); eq(b.stats.orders, 1, "koordinatör siparişi kendisi teslim eder");
    const f = mk(); f.farmers = 1; f.plots[0] = { crop: "carrot", growth: 1 }; f.plots[1] = { crop: "tomato", growth: 1 }; f.farmerClock = 6; g.advance(f, 0.01); ok((f.inventory.tomato || 0) > 0 && !f.inventory.carrot, "çiftçi önce siparişteki ürünü toplar");
    const f2 = mk(); f2.settings.coordOn = false; f2.farmers = 1; f2.plots[0] = { crop: "carrot", growth: 1 }; f2.plots[1] = { crop: "tomato", growth: 1 }; f2.farmerClock = 6; g.advance(f2, 0.01); ok((f2.inventory.carrot || 0) > 0, "kapalıyken sıra değişmez");
    const h = g.newState(); h.helpers.coord = 1; h.settings.coordFocus = "animals"; h.hens = 2; h.inventory.carrot = 0; h.money = 1e6; h.orders = [{ items: { tomato: 12 }, mult: 2, points: 0, left: 300 }, { wait: 5 }, { wait: 5 }]; eq(g.helperCrop(h, "carrot"), g.COOP.feed, "hayvan önceliğinde önce yem ürünü");
    h.settings.coordFocus = "orders"; eq(g.helperCrop(h, "carrot"), g.COOP.feed, "yem kritikken sipariş önceliğinde bile önce yem"); h.inventory.carrot = 20; eq(g.helperCrop(h, "carrot"), "tomato", "yem yeterliyse önce sipariş ürünü");
    const e = g.newState(); e.helpers.coord = 1; e.orders = [{ items: { pickle: 1 }, mult: 3, points: 0, left: 300 }, { wait: 5 }, { wait: 5 }]; const rec = g.RECIPES.find((r) => r.output === "pickle"); for (const id in rec.inputs) e.inventory[id] = rec.inputs[id] * 2; ok(g.coordReserved(e, Object.keys(rec.inputs)[0]) > 0, "eksik evrimleşmiş ürünün malzemesi ayrılır"); for (let k = 0; k < 30; k++) g.advance(e, 1); ok((e.crafted.pickle || 0) >= 1 || e.stats.orders >= 1, "koordinatör siparişteki ürünü üretir/teslim eder");
    const sv = g.newState(); sv.helpers.coord = 2; sv.settings.coordFocus = "balanced"; sv.settings.coordOn = false; store[g.CONFIG.saveKey] = JSON.stringify(sv); const ld = g.loadGame(); ok(ld.helpers.coord === 2 && ld.settings.coordFocus === "balanced" && ld.settings.coordOn === false, "kayıt: koordinatör ve ayarları korunur");
    store[g.CONFIG.saveKey] = JSON.stringify({ ...sv, settings: { coordOn: "x", coordFocus: "zz" }, helpers: { coord: -4 } }); const bd = g.loadGame(); ok(bd.helpers.coord === 0 && bd.settings.coordOn === true && bd.settings.coordFocus === "orders", "bozuk koordinatör verisi düzeltilir");
    const rb = g.newState(); rb.plots = new Array(16).fill(null); rb.soldTotal = 2e6; rb.helpers.coord = 3; rb.settings.coordFocus = "animals"; g.rebirth(rb); eq(rb.helpers.coord, 0, "yeniden doğuşta koordinatör sıfırlanır"); eq(rb.settings.coordFocus, "animals", "ayar kalır");
    const cs = g.newState(); eq(g.helperCost(cs, "coord"), g.HELPERS.coord.baseCost, "koordinatör fiyatı"); }
  // K39: çevrimdışı depo 30 dk, yetenek ve Uzun uyku ile en çok 90 dk
  { const b = g.newState(); eq(g.offlineCap(b), 1800, "taban depo 30 dk"); const caps = [];
    for (const id of ["core", "hasat1", "hasat2", "hasat3"]) { b.skills[id] = true; caps.push(g.offlineCap(b) / 60); } eq(caps.join(","), "30,40,50,60", "Hasat dalı depoyu 10 dk'şar uzatır");
    b.perks = { offline: 1 }; eq(g.offlineCap(b) / 60, 75, "Uzun uyku 1: +15 dk"); b.perks = { offline: 2 }; eq(g.offlineCap(b) / 60, 90, "tüm kademeler 90 dk");
    b.skills.hasat1 = b.skills.hasat2 = b.skills.hasat3 = true; b.upgrades.harvest = 0; b.skills.fake = true; const big = g.newState(); big.perks = { offline: 2 }; for (const id of ["hasat1", "hasat2", "hasat3"]) big.skills[id] = true; big.perks.offline = 2; ok(g.offlineCap(big) <= g.CONFIG.maxOfflineCap, "depo 90 dk'yı aşmaz");
    const bar = g.offlineBar(b, 900); ok(bar.cap === 5400 && Math.abs(bar.effective - 5400 * 0.3) < 1e-6 && Math.abs(bar.fill - 900 / 5400) < 1e-9, "bar: kapasite, verimli süre, doluluk"); }
  // K40: sipariş -> ekim -> hasat -> birleştirme -> teslim (zincirleme tarifler dahil)
  { const run = (items, extra = () => {}) => { const x = g.newState(); x.helpers.coord = 1; x.helpers.planter = 2; x.helpers.seller = 1; x.farmers = 3; x.money = 1e7; x.soldTotal = 5e7; x.plots = new Array(12).fill(null); x.settings.plantMode = "selected";
      x.orders = [{ items, mult: 3, points: 0, left: 1e9 }, { wait: 1e9 }, { wait: 1e9 }]; extra(x); const crafted = {};
      for (let t = 0; t < 6000 && x.stats.orders < 1; t++) { g.advance(x, 1); for (const id in x.crafted) crafted[id] = x.crafted[id]; } return { x, crafted }; };
    const a = run({ hot_sauce: 1 }); ok(a.x.stats.orders === 1, "zincir: acı sos siparişi (biber + ateş domatesi) teslim edildi"); ok(a.crafted.fire_tomato >= 1 && a.crafted.hot_sauce >= 1, "ara ürün (ateş domatesi) ve sonuç üretildi");
    const b = run({ pickle: 2 }); ok(b.x.stats.orders === 1 && b.crafted.pickle >= 2, "turşu x2 ekildi, toplandı, birleştirildi, teslim edildi");
    const m = run({ meze: 1 }); ok(m.x.stats.orders === 1 && m.crafted.meze >= 1, "üç çeşit malzemeli meze teslim edildi");
    const c = run({ cheese: 1 }, (x) => { x.barn = true; x.cows = 2; x.inventory.corn = 10; }); ok(c.x.stats.orders === 1 && c.crafted.cheese >= 1, "peynir: inek sütü birleştirilip teslim edildi");
    const n = g.newState(); n.helpers.coord = 1; n.inventory = { tomato: 9, carrot: 9 }; n.orders = [{ wait: 5 }, { wait: 5 }, { wait: 5 }]; for (let t = 0; t < 60; t++) g.advance(n, 1); eq(Object.keys(n.crafted).length, 0, "sipariş yokken gereksiz birleştirme yapmaz");
    const d = g.newState(); d.helpers.coord = 1; d.inventory = { tomato: 2, carrot: 3, pumpkin: 2 }; d.orders = [{ items: { royal_pumpkin: 1 }, mult: 3, points: 0, left: 1e9 }, { wait: 5 }, { wait: 5 }]; const pl = g.coordPlan(d); ok(pl.order.includes("fire_tomato") && pl.order.includes("royal_pumpkin") && Object.keys(pl.grow).length === 0, "plan: zincir (Kral Kabağı <- Ateş Domatesi) eksiksiz çözülür"); for (let t = 0; t < 90; t++) g.advance(d, 1); eq(d.stats.orders, 1, "stoktan zincir üretimi ve teslim");
    for (const rec of g.RECIPES) { const z = g.newState(); z.helpers.coord = 1; z.orders = [{ items: { [rec.output]: 1 }, mult: 3, points: 0, left: 1e9 }, { wait: 5 }, { wait: 5 }]; const pz = g.coordPlan(z); ok(pz.craft[rec.output] === 1 && Object.keys(pz.grow).every((id) => g.CROPS[id] || ["milk", "egg", "honey", "wool"].includes(id) || g.FISHING.fish.some((x) => x.id === id)), `plan: ${rec.output} tarifi ekin/süte kadar çözülür`); }
    const f = g.newState(); f.helpers.coord = 1; f.helpers.fisher = 1; f.settings.coordFocus = "animals"; const g2 = g.newState(); g2.helpers.fisher = 1; ok(g.coordReserved(f, "egg") === 0, "yumurta yokken ayırmaz"); f.inventory.egg = 20; eq(g.coordReserved(f, "egg"), g.COORD.stock.egg, "Hayvan önceliğinde yumurta stok hedefi korunur"); f.settings.coordFocus = "orders"; eq(g.coordReserved(f, "egg"), 0, "Sipariş önceliğinde ayrılmaz");
    f.settings.coordFocus = "animals"; f.farmerClock = 0; f.helperClocks.fisher = 0; g2.helperClocks.fisher = 0; g.advance(f, 4); g.advance(g2, 4); ok(f.helperClocks.fisher > g2.helperClocks.fisher, "balık stoğu düşükken koordinatör balıkçıyı hızlandırır"); }
  // K41: çevrimdışı tohum zararı olmaz; yalnızca kalan sürede bitebilecek ürün ekilir
  { const T = 1e6, mk = (o) => { const x = g.newState(); x.soldTotal = 1e7; x.plots = new Array(9).fill(null).map(() => ({ crop: "carrot", growth: 1 })); Object.assign(x, o.top || {}); Object.assign(x.helpers, o.helpers || {}); x.savedAt = T; x.settings.plantMode = o.mode || "best"; return x; };
    const run = (o, mins) => { const x = mk(o), m0 = x.money; const r = g.simulateOffline(x, T + mins * 60 * 1000); return { x, r, m0 }; };
    for (const [name, o] of [["orta", { top: { money: 5000, farmers: 2 }, helpers: { seller: 1, planter: 1 } }], ["zengin", { top: { money: 5e6, farmers: 6 }, helpers: { seller: 2, planter: 3 } }], ["ekici yok", { top: { money: 800, farmers: 1 }, helpers: { seller: 1 } }]]) {
      for (const mins of [30, 90]) { const { r } = run(o, mins); ok(r.moneyDelta >= 0 && r.worthDelta >= 0, `${name} ${mins} dk: para ve değer düşmez (${Math.round(r.moneyDelta)}, ${Math.round(r.worthDelta)})`); ok(r.spent >= 0, "tohum harcaması raporlanır"); } }
    const sel = mk({ top: { money: 1e6, farmers: 0, selectedCrop: "pumpkin" }, helpers: { planter: 2 }, mode: "selected" }); sel.plots = new Array(9).fill(null); sel.seasonClock = 2 * g.CONFIG.seasonSeconds + 1; const r2 = g.simulateOffline(sel, T + 60 * 1000); ok(sel.plots.every((p) => !p || p.crop !== "pumpkin"), "kısa çevrimdışında bitmeyecek kabak ekilmez"); ok(r2.worthDelta >= 0, "kısa yokluk değer kaybı yok");
    const live = g.newState(); live.money = 1e6; live.helpers.planter = 2; live.plots = new Array(9).fill(null); live.settings.plantMode = "selected"; live.selectedCrop = "pumpkin"; live.seasonClock = 2 * g.CONFIG.seasonSeconds + 1; g.advance(live, 12); ok(live.plots.some((p) => p && p.crop === "pumpkin"), "çevrimiçi davranış değişmez (kabak ekilir)");
    const mid = mk({ top: { money: 1e6, farmers: 0, selectedCrop: "pumpkin" }, helpers: { planter: 2 }, mode: "selected" }); mid.plots = new Array(9).fill(null); mid.seasonClock = 2 * g.CONFIG.seasonSeconds + 1; g.simulateOffline(mid, T + 5000 * 1000); ok(mid.plots.some((p) => p && p.crop === "pumpkin"), "uzun çevrimdışında kabak ekilebilir"); }
  // K55: çevrimdışı özeti: tohum gideri, stok değeri, net değer
  { const T = 1e6; for (const [name, helpers, top] of [["satıcılı", { seller: 1, planter: 1 }, { money: 5000, farmers: 2 }], ["satıcısız", { planter: 1 }, { money: 5000, farmers: 2 }], ["yardımcısız", {}, { money: 5000, farmers: 0 }]]) {
      const x = g.newState(); x.soldTotal = 1e7; x.plots = new Array(9).fill(null).map(() => ({ crop: "carrot", growth: 1 })); Object.assign(x, top); Object.assign(x.helpers, helpers); x.savedAt = T; x.settings.plantMode = "best";
      const r = g.simulateOffline(x, T + 30 * 60 * 1000);
      ok(["seedSpent", "stockGain", "netValue", "moneyDelta", "worthDelta", "spent"].every((k) => Number.isFinite(r[k])), `${name}: yeni alanlar sayı`);
      ok(Math.abs(r.netValue - (r.moneyDelta + r.stockGain)) < 1e-6, `${name}: netValue = para farkı + stockGain (${Math.round(r.moneyDelta)} + ${Math.round(r.stockGain)})`);
      ok(r.seedSpent === r.spent && r.seedSpent >= 0, `${name}: seedSpent = spent`); ok(Math.abs(r.netValue - r.worthDelta) < 1e-6 && r.netValue >= 0, `${name}: netValue toplam değer farkına eşit ve negatif değil`);
      if (name === "yardımcısız") ok(r.seedSpent === 0 && r.moneyDelta === 0, "yardımcısız: gider yok, para aynı"); } }
  // K42: hayvan yem akışı ve uyarısı
  { const a = g.newState(); a.hens = 3; a.money = 500; a.farmers = 1; a.helpers.planter = 1; a.helpers.seller = 1; a.plots = new Array(9).fill(null); a.settings.plantMode = "best"; let zeroRuns = 0, run = 0, maxRun = 0;
    for (let t = 0; t < 600; t++) { g.advance(a, 1); if (!(a.inventory.carrot > 0)) { run++; maxRun = Math.max(maxRun, run); } else run = 0; } ok(a.stats.eggs > 0, `3 tavuk + ekici En kârlı: yumurta ${a.stats.eggs} > 0`); ok(maxRun < 120, `yem stoku kalıcı 0'da kalmaz (en uzun boşluk ${maxRun} sn)`);
    const w = g.newState(); w.hens = 2; ok(/Tavuk yemi \(Havuç\) bitti/.test(g.feedWarning(w)), "yem yokken uyarı"); w.inventory.carrot = 3; ok(/azalıyor: 3\/6/.test(g.feedWarning(w)), "yem azalırken uyarı"); w.inventory.carrot = 6; eq(g.feedWarning(w), null, "yem yeterliyse uyarı yok");
    const c = g.newState(); c.cows = 2; c.barn = true; c.seasonClock = 0; ok(/yalnızca Yaz mevsiminde ekilir/.test(g.feedWarning(c)), "mevsim dışı yem ürününde net uyarı metni (" + g.feedWarning(c) + ")");
    c.seasonClock = g.CONFIG.seasonSeconds + 1; ok(/Mısır ek/.test(g.feedWarning(c)), "mevsimi gelince ekme önerisi"); c.money = 1e5; c.helpers.planter = 1; c.plots = new Array(9).fill(null); c.settings.plantMode = "best"; g.advance(c, 6); ok(c.plots.some((p) => p && p.crop === "corn"), "En kârlı modda ekici yem ürününü eker (mısır, yaz)"); }
  const sk = g.newState(); const t0 = g.guideText(sk); g.skipGuide(sk); ok(g.guideText(sk) !== t0 && sk.guide === 1, "adım atlanabilir"); const sk2 = g.newState(); sk2.guide = 9; sk2.plots = new Array(9).fill(null); g.skipGuide(sk2); eq(sk2.guide, 9, "görünmeyen adım atlanmaz");
  const old = g.newState(); old.harvests = 50; old.farmers = 4; old.hens = 2; old.stats.fish = 3; old.stats.orders = 2; old.crafted.fire_tomato = 1; old.skills.core = true; old.soldTotal = 1e5; eq(g.guideText(old), null, "ilerlemiş oyunda yapılmış adımlar tekrarlanmaz"); old.guide = 0; g.guideText(old); ok(old.guide >= 9, "adımlar durumdan otomatik ilerler (" + old.guide + ")");
  const sv = g.newState(); sv.guide = 5; store[g.CONFIG.saveKey] = JSON.stringify(sv); eq(g.loadGame().guide, 5, "rehber adımı kayıtlı"); sv.guide = 1e9; store[g.CONFIG.saveKey] = JSON.stringify(sv); ok(g.loadGame().guide <= 100, "bozuk rehber adımı sınırlanır");
  store[g.CONFIG.saveKey] = JSON.stringify({ version: 19, money: 1, plots: [null], savedAt: 1 }); eq(g.loadGame().guide, 0, "v19 kaydı v20'ye taşındı");
  // hava: ilk çiftçiden ve 8. dakikadan önce olay yok
  const wx = g.newState(); wx.weatherClock = 0; wx.seasonClock = 500; wx.farmers = 0; ok(!g.tickWeather(wx, 1, () => 0) && !wx.weather, "çiftçisiz olay başlamaz"); wx.farmers = 1; wx.seasonClock = 100; ok(!g.tickWeather(wx, 1, () => 0) && !wx.weather, "8. dakikadan önce olay başlamaz"); wx.seasonClock = 480; ok(!!g.tickWeather(wx, 1, () => 0), "çiftçi ve 8. dakikadan sonra olay başlar");
  let early = 0; for (let i = 0; i < 100; i++) { const e = g.newState(); e.farmers = 1; for (let t = 0; t < 470; t++) { g.advance(e, 1); if (g.tickWeather(e, 1, () => 0)) early++; } } eq(early, 0, "0-480 sn arası olay üretilmez");
}
{
  // K9: Altın Başak
  const a = g.newState(); a.plots[2] = { crop: "carrot", growth: 0 };
  g.tickGolden(a, 59, () => 0); ok(!a.golden, "başak erken çıkmaz");
  g.tickGolden(a, 2, () => 0); ok(a.golden && a.golden.i === 2, "başak ekili tarlada çıkar");
  ok(!g.clickGolden(a, 3), "başka tarla başak sayılmaz");
  const g0 = a.plots[2].growth; g.advance(a, 1); const normal = a.plots[2].growth - g0;
  ok(g.clickGolden(a, 2, () => 0) && a.boostLeft === g.GOLDEN.boostSeconds && !a.golden, "tıklayınca boost başlar");
  const g1 = a.plots[2].growth; g.advance(a, 1); ok(Math.abs((a.plots[2].growth - g1) - 2 * normal) < 1e-9, "büyüme x2");
  g.advance(a, 40); eq(a.boostLeft, 0, "boost 30 sn sonra biter");
  const b = g.newState(); b.plots[0] = { crop: "carrot", growth: 0 }; b.golden = { i: 0, left: 5 }; b.boostLeft = 20;
  store[g.CONFIG.saveKey] = JSON.stringify(b); const lb = g.loadGame(); ok(!lb.golden && lb.boostLeft === 0, "başak ve boost kayıttan yüklenmez");
  const c = g.newState(); c.savedAt = 1000; c.plots[0] = { crop: "carrot", growth: 0 }; g.simulateOffline(c, 1000 + 3600 * 1000); ok(!c.golden, "çevrimdışıyken başak çıkmaz");
}
{
  // K10: balıkçı yardımcısı ve nadirlik yeteneği
  const f = g.newState(); f.money = 1e4;
  ok(g.buyHelper(f, "fisher") && f.helpers.fisher === 1, "balıkçı alınır");
  g.advance(f, 100); const fish = g.FISHING.fish.map((x) => x.id).reduce((a, id) => a + (f.inventory[id] || 0), 0);
  ok(fish >= 3 && fish <= 5, "balıkçı 25 sn'de bir balık tutar (100 sn: " + fish + ")");
  eq(g.pickFish(() => 0.95, 0), "trout", "şans yokken 0.95 alabalık"); eq(g.pickFish(() => 0.95, 0.5) !== "sardine", true, "şansla nadir balık");
  let rare0 = 0, rare1 = 0; for (let i = 0; i < 1000; i++) { if (g.pickFish(() => (i + 0.5) / 1000, 0) !== "sardine") rare0++; if (g.pickFish(() => (i + 0.5) / 1000, 0.5) !== "sardine") rare1++; }
  ok(rare1 > rare0, "nadirlik yeteneği nadir balık oranını artırır");
  const m10 = JSON.stringify({ version: 10, money: 5, plots: [null], inventory: {}, helpers: { seller: 2, planter: 0 }, helperClocks: { seller: 0, planter: 0 }, hens: 1, henClock: 0, savedAt: 1 });
  store[g.CONFIG.saveKey] = m10; const m = g.loadGame(); ok(m.helpers.seller === 2 && m.helpers.fisher === 0, "v10 kaydı v11'e taşındı");
}
{
  // K11: başarımlar
  const h = g.newState(); eq(g.checkAchievements(h).length, 0, "yeni oyunda başarım yok");
  h.plots[0] = { crop: "carrot", growth: 1 }; g.harvestPlot(h, 0);
  const got = g.checkAchievements(h); ok(got.length === 1 && h.skillPoints >= 1, "ilk hasat başarımı puan verir");
  const sp = h.skillPoints; eq(g.checkAchievements(h).length, 0, "başarım iki kez verilmez"); eq(h.skillPoints, sp, "puan tekrar verilmez");
  h.inventory = {}; h.hens = 1; h.inventory.carrot = 1; g.advance(h, 40); ok(h.stats.eggs === 1, "yumurta sayacı artar");
  g.fishingAction(h, () => 0); g.tickFishing(h, 99); g.fishingAction(h, () => 0); ok(h.stats.fish === 1, "balık sayacı artar");
  store[g.CONFIG.saveKey] = JSON.stringify(h); const hl = g.loadGame(); ok(hl.achievements.harvest1 && hl.stats.eggs === 1, "başarım ve sayaçlar kaydedilir");
  store[g.CONFIG.saveKey] = JSON.stringify({ version: 11, money: 1, plots: [null], helpers: { seller: 0, planter: 0, fisher: 0 }, savedAt: 1 });
  const hm = g.loadGame(); ok(hm.stats.fish === 0 && Object.keys(hm.achievements).length === 0, "v11 kaydı v12'ye taşındı");
}
{
  // K12: satıcı tavuk yemini satmaz
  const y = g.newState(); y.money = 1e4; y.hens = 3; y.inventory = { carrot: 30 }; g.buyHelper(y, "seller");
  g.advance(y, 25); ok(y.inventory.carrot >= 6, "satıcı tavuk yemini satmaz (kalan: " + y.inventory.carrot + ")");
  y.inventory = { carrot: 9 }; eq(g.sellableCount(y, "carrot"), 0, "yem ayrılınca satılabilir yok"); eq(g.inventoryValue(y), 0, "değer yem hariç");
  y.inventory.carrot = 20; eq(g.sellableCount(y, "carrot"), 11, "fazlası satılır"); g.sellAll(y); eq(y.inventory.carrot, 9, "elle satış da yemi korur");
  y.hold.egg = true; y.inventory.egg = 0; y.inventory.carrot = 9; g.advance(y, 100); ok(y.inventory.egg >= 5, "yumurta üretimi sürer (" + y.inventory.egg + ")");
}
{
  // K13: sera
  const w = g.newState(); w.money = 1e8;
  const winter = (st) => { const p = { crop: "carrot", growth: 0 }; st.plots[0] = p; st.seasonClock = 3 * 120 + 1; g.advance(st, 10); return p.growth; };
  const summer = (st) => { const p = { crop: "carrot", growth: 0 }; st.plots[0] = p; st.seasonClock = 1 * 120 + 1; g.advance(st, 10); return p.growth; };
  const base = winter(g.newState()); const s0 = summer(g.newState());
  eq(g.seasonMultFor(w, "strawberry", "winter"), 0.1, "sera yokken çarpan aynı");
  g.buyGreenhouse(w); ok(winter(w) > base * 0.99, "sera 1 kışı hızlandırmaz kötüleştirmez");
  g.buyGreenhouse(w); g.buyGreenhouse(w); eq(w.greenhouse, 3, "3 seviye alınır"); ok(!g.buyGreenhouse(w) && g.greenhouseCost(w) === Infinity, "4. seviye yok");
  ok(winter(w) / summer(w) >= 0.6 || winter(w) / s0 >= 0.6, "seviye 3'te kış yaza göre >= %60");
  eq(g.seasonMultFor(w, "corn", "summer"), 2, "1'den büyük çarpan değişmez"); eq(g.seasonMultFor(w, "strawberry", "winter"), 0.8, "seviye 3 alt sınırı 0.8");
  const lack = g.newState(); lack.money = 100; ok(!g.buyGreenhouse(lack) && lack.greenhouse === 0, "parasız alınmaz");
  store[g.CONFIG.saveKey] = JSON.stringify({ version: 12, money: 1, plots: [null], savedAt: 1 }); eq(g.loadGame().greenhouse, 0, "v12 kaydı v13'e taşındı");
}
{
  // K14: yeniden doğuş
  const r = g.newState(); ok(!g.canRebirth(r) && g.rebirth(r) === null, "yeni oyunda yeniden doğuş yok");
  r.soldTotal = 2e6; ok(!g.canRebirth(r), "16 tarla yokken yok");
  r.plots = new Array(16).fill(null); r.money = 123; r.farmers = 4; r.hens = 3; r.greenhouse = 2; r.skills = { core: true }; r.skillPoints = 5;
  r.achievements = { harvest1: true }; r.crafted = { fire_tomato: 2 }; r.harvests = 77; r.inventory = { carrot: 5 };
  ok(g.canRebirth(r), "şartlar sağlanınca yapılabilir"); const G0 = Math.floor(Math.sqrt(r.soldTotal / g.PRESTIGE.divisor)); eq(g.rebirthGain(r), G0, "tohum = karekök(satış/divisor)");
  const gain = g.rebirth(r);
  eq(gain, G0, "kazanılan tohum"); eq(r.prestige.seeds, G0, "tohum kalıcı"); eq(r.prestige.count, 1, "doğuş sayısı");
  ok(r.money === 10 && r.plots.length === 9 && r.farmers === 0 && r.hens === 0 && r.greenhouse === 0 && !r.inventory.carrot, "çiftlik sıfırlandı");
  ok(r.skills.core && r.skillPoints === 5 && r.achievements.harvest1 && r.crafted.fire_tomato === 2 && r.harvests === 77, "yetenek, başarım, koleksiyon kaldı");
  ok(Math.abs(g.prestigeMult(r) - (1 + G0 * g.PRESTIGE.bonusPerSeed)) < 1e-9, "çarpan 1 + G0 x bonusPerSeed"); ok(!g.canRebirth(r), "hemen tekrar yapılamaz");
  r.plots = new Array(16).fill(null); r.soldTotal += 2e5; ok(!g.canRebirth(r), "ikinci turda eşik yükselir");
  { const t = g.newState(); t.plots = new Array(16).fill(null); t.soldTotal = g.PRESTIGE.minSold * g.PRESTIGE.tourGrowth - 1; t.prestige.count = 1; t.prestige.soldAtLast = 0; ok(g.PRESTIGE.minSold > 0 && !g.canRebirth(t), "tur 2 eşiğinin altında yok");
    t.soldTotal = 6e6; ok(g.canRebirth(t) && g.rebirthGain(t) === Math.floor(Math.sqrt(6e6 / g.PRESTIGE.divisor) * (1 + g.PRESTIGE.tourBonus)), "tur çarpanı kazancı artırır");
    const u = g.newState(); u.plots = new Array(16).fill(null); u.soldTotal = 4e6; ok(g.rebirthGain(t) > g.rebirthGain(u), "aynı satışta sonraki tur daha çok tohum");
    ok(g.rebirthMinSold(t) > g.rebirthMinSold(u), "eşik tur ile artar"); const pre = g.rebirthGain(t); g.rebirth(t); ok(t.prestige.soldAtLast === 6e6 && g.tourSold(t) === 0 && pre > 0, "tur satışı sıfırlanır"); }
  const sold = g.newState(); sold.inventory = { carrot: 10 }; const v0 = g.inventoryValue(sold); sold.prestige.seeds = 10; ok(g.inventoryValue(sold) >= v0 * (1 + 10 * g.PRESTIGE.bonusPerSeed) - 1, "tohum satış gelirini artırır");
  const ex = g.importSave(g.exportSave(r)); ok(ex && ex.prestige.seeds === G0 && ex.prestige.count === 1, "dışa/içe aktarma tohumu korur");
  store[g.CONFIG.saveKey] = JSON.stringify({ version: 13, money: 1, plots: [null], savedAt: 1 }); eq(g.loadGame().prestige.seeds, 0, "v13 kaydı v14'e taşındı");
}
{
  // K15: evrimleşmişler ekilir
  const e = g.newState(); e.selectedCrop = "fire_tomato"; e.money = 1000;
  ok(!g.plantPlot(e, 0) && /Depoda Ateş Domatesi yok/.test(g.plantBlockReason(e, 0)), "depoda yoksa ekilemez ve neden bildirilir");
  e.inventory.fire_tomato = 1; ok(g.plantPlot(e, 0), "depoda varsa ekilir"); ok(!e.inventory.fire_tomato && e.money === 1000, "tohum depodan eksilir, para harcanmaz");
  eq(g.spriteRow("fire_tomato"), g.spriteRow("tomato"), "temel ürünün sprite'ı kullanılır");
  const t0 = g.newState(); t0.plots[0] = { crop: "tomato", growth: 0 }; t0.plots[1] = { crop: "fire_tomato", growth: 0 }; g.advance(t0, 10);
  ok(t0.plots[1].growth * 2.9 < t0.plots[0].growth * 1.1 && t0.plots[1].growth < t0.plots[0].growth / 2.5, "evrimleşmiş 3x yavaş büyür");
  e.plots[0].growth = 1; g.harvestPlot(e, 0); eq(e.inventory.fire_tomato, 2, "hasat 2 adet verir");
  const fm = g.newState(); fm.money = 0; fm.farmers = 1; fm.inventory = { fire_tomato: 2 }; fm.plots[0] = { crop: "fire_tomato", growth: 1 }; g.advance(fm, 7);
  ok(fm.plots[0] && fm.plots[0].crop === "fire_tomato" && fm.inventory.fire_tomato === 3, "çiftçi stoktan yeniden eker (2 + 2 - 1)");
  const fn = g.newState(); fn.money = 0; fn.farmers = 1; fn.plots[0] = { crop: "fire_tomato", growth: 1 }; g.advance(fn, 7);
  ok(!fn.plots[0] || fn.plots[0].crop !== "fire_tomato" || fn.inventory.fire_tomato >= 1, "stok bitince çiftçi takılmaz");
  const sa = g.newState(); sa.selectedCrop = "sweet_apple"; sa.inventory.sweet_apple = 1; sa.seasonClock = 3 * 120 + 1; ok(!g.plantPlot(sa, 0) && /yalnızca/.test(g.plantBlockReason(sa, 0)), "mevsim kuralı evrimleşmişte de geçerli");
  eq(g.SELECTABLE_CROPS.length, 18, "14 ekin + 4 ekilebilir evrimleşmiş = 18 seçilebilir");
  const sv = g.newState(); sv.plots[0] = { crop: "royal_pumpkin", growth: 0.5 }; sv.selectedCrop = "golden_potato"; store[g.CONFIG.saveKey] = JSON.stringify(sv);
  const sl = g.loadGame(); ok(sl.plots[0] && sl.plots[0].crop === "royal_pumpkin" && sl.selectedCrop === "golden_potato", "evrimleşmiş tarla ve seçim kayıttan yüklenir");
}
{
  // K16: ses ayarı ve çalma kuralları (WebAudio yok: sahte bağlam)
  const sn = g.newState(); ok(sn.settings.sound === true, "ses varsayılan açık");
  ok(g.SFX && Object.keys(g.SFX).length >= 15 && ["harvest", "sell", "achievement", "golden", "season", "click", "plant", "buy", "cast", "bite", "catch", "order", "cluck", "moo", "birth", "quest", "merchant"].every((k) => g.SFX[k] && g.SFX[k].notes.length), "en az 10 yeni efekt tanımlı (toplam >= 15)");
  ok(["spring", "summer", "autumn", "winter"].every((k) => g.MUSIC[k] && g.MUSIC[k].prog.length === 4), "her mevsimin müzik ve ambiyans tanımı var");
  store[g.CONFIG.saveKey] = JSON.stringify({ version: 14, money: 1, plots: [null], savedAt: 1 }); ok(g.loadGame().settings.sound === true, "v14 kaydı v15'e taşındı, ses açık");
  const off = g.newState(); off.settings.sound = false; store[g.CONFIG.saveKey] = JSON.stringify(off); ok(g.loadGame().settings.sound === false, "kapalı ses ayarı kayıttan yüklenir");
  const ex = g.importSave(g.exportSave(off)); ok(ex.settings.sound === false, "dışa/içe aktarma ses ayarını korur");
  const node = () => ({ connect() {}, start() {}, stop() {}, frequency: {}, gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} } });
  g.audio.ctx = { currentTime: 0, destination: {}, createOscillator: node, createGain: node };
  global.state = sn; ok(g.sfx("sell", 1000) === true && g.audio.played === 1, "açıkken ses çalar");
  ok(g.sfx("sell", 1010) === false, "çok sık tekrar sınırlanır"); ok(g.sfx("sell", 1200) === true, "aralıktan sonra tekrar çalar");
  sn.settings.sound = false; const pl = g.audio.played; ok(g.sfx("achievement", 5000) === false && g.audio.played === pl, "sessize alınca hiç ses çıkmaz");
  sn.settings.sound = true; g.audio.ctx = null; ok(g.sfx("golden", 9000) === false, "ses bağlamı yokken (kilit açılmadı) sessiz");
  ok(g.sfx("yok", 9000) === false, "bilinmeyen ses sessiz");
  { // T52: olaylardan ses (durum farkı), yığılma sınırı, ayarlar
    const w = g.newState(); global.state = w; g.audio.ctx = { currentTime: 0, destination: {}, createOscillator: node, createGain: node }; g.soundWatchReset();
    const n0 = g.audio.played; g.soundWatch(w); ok(g.audio.played === n0, "ilk gözlem (çevrimdışı dönüş sonrası) ses çıkarmaz");
    w.stats.eggs += 3; w.stats.milk++; w.stats.fish++; w.fishing = { phase: "wait", t: 5 }; g.soundWatch(w); ok(g.audio.played - n0 === 4, `olaylar (yumurta, süt, balık, olta) ses çıkarır (${g.audio.played - n0})`);
    const n1 = g.audio.played; for (let i = 0; i < 20; i++) { w.stats.eggs++; g.soundWatch(w); } ok(g.audio.played - n1 <= 1, "çok tavuk: tavuk sesi gap ile yığılmaz");
    const n2 = g.audio.played; g.soundWatchReset(); w.stats.milk += 5; g.soundWatch(w); ok(g.audio.played === n2, "sıfırlamadan sonra fark ses çıkarmaz");
    g.audio.ctx = null; w.settings.sound = false; w.settings.music = false; ok(g.soundOn() === false, "efekt ve müzik kapalıyken ses simgesi kapalı"); w.settings.music = true; ok(g.soundOn() === true, "yalnız müzik açıksa ses simgesi açık");
    const ld = (o) => { store[g.CONFIG.saveKey] = JSON.stringify({ ...g.newState(), settings: o }); return g.loadGame().settings; };
    ok(ld({ volume: 99 }).volume === 10 && ld({ volume: -3 }).volume === 0 && ld({ volume: "x" }).volume === 7 && ld({ music: "x" }).music === true && ld({ music: false }).music === false, "müzik ve seviye ayarı doğrulanır");
    store[g.CONFIG.saveKey] = JSON.stringify({ ...g.newState(), version: 23, settings: { sound: false } }); const mg = g.loadGame(); ok(mg.settings.sound === false && mg.settings.music === true && mg.settings.volume === 7 && mg.version === g.CONFIG.saveVersion, "v23 kaydı v24'e taşındı (müzik açık, seviye 7)");
  }
  const oc = g.newState(); oc.savedAt = 1000; oc.farmers = 1; oc.plots[0] = { crop: "carrot", growth: 0 }; g.audio.ctx = { currentTime: 0, destination: {}, createOscillator: node, createGain: node };
  global.state = oc; const p0 = g.audio.played; g.simulateOffline(oc, 1000 + 3600 * 1000); ok(g.audio.played === p0, "çevrimdışı oynatma ses çıkarmaz"); g.audio.ctx = null;
  const pr = g.newState(); pr.settings.sound = false; pr.plots = new Array(16).fill(null); pr.soldTotal = 2e6; g.rebirth(pr); ok(pr.settings.sound === false, "yeniden doğuş ses ayarını korur");
}
{
  // K17: hava olayları
  const gr = (st) => { st.plots[0] = { crop: "carrot", growth: 0 }; g.advance(st, 5); return st.plots[0].growth; };
  const base = gr(g.newState());
  const rain = g.newState(); rain.weather = { type: "rain", left: 45 }; ok(Math.abs(gr(rain) / base - 1.5) < 1e-9, "yağmur büyümeyi x1.5 yapar");
  const dr = g.newState(); dr.weather = { type: "drought", left: 45 }; ok(Math.abs(gr(dr) / base - 0.6) < 1e-9, "kuraklık x0.6");
  const fr = g.newState(); fr.weather = { type: "frost", left: 45 }; ok(Math.abs(gr(fr) / base - 0.5) < 1e-9, "don x0.5");
  const gh = g.newState(); gh.greenhouse = 2; gh.weather = { type: "drought", left: 45 }; ok(Math.abs(g.weatherMult(gh) - 0.8) < 1e-9, "sera 2 kuraklık cezasını yarıya indirir");
  gh.greenhouse = 3; gh.weather = { type: "rain", left: 45 }; eq(g.weatherMult(gh), 1.5, "sera yağmuru etkilemez");
  const w = g.newState(); w.weather = { type: "rain", left: 3 }; g.advance(w, 4); ok(!w.weather, "olay 45 sn sonunda biter (çevrimdışı oynatmada da süresi dolar)");
  const tw = g.newState(); tw.farmers = 1; tw.seasonClock = 500; tw.weatherClock = 10; ok(!g.tickWeather(tw, 9) && !tw.weather, "olay erken başlamaz"); ok(g.tickWeather(tw, 2, () => 0) === "rain" && tw.weather.left === 45, "süre dolunca olay başlar");
  ok(tw.weatherClock >= 180 && tw.weatherClock <= 300, "sonraki olay 3-5 dk sonra");
  const sm = g.newState(); sm.farmers = 1; sm.seasonClock = 0; let frost = 0; for (let i = 0; i < 200; i++) { sm.weather = null; sm.weatherClock = 0; if (g.tickWeather(sm, 1, () => (i + 0.5) / 200) === "frost") frost++; } eq(frost, 0, "don yalnızca kışın");
  const sw = g.newState(); sw.farmers = 1; sw.seasonClock = 4 * 480 + 3 * 120 + 1; let frostW = 0; for (let i = 0; i < 200; i++) { sw.weather = null; sw.weatherClock = 0; if (g.tickWeather(sw, 1, () => (i + 0.5) / 200) === "frost") frostW++; } ok(frostW > 0, "kışın don çıkabilir");
  const sv = g.newState(); sv.weather = { type: "rain", left: 30 }; store[g.CONFIG.saveKey] = JSON.stringify(sv); ok(g.loadGame().weather === null, "hava olayı kayıttan yüklenmez");
  const oc = g.newState(); oc.savedAt = 1000; oc.plots[0] = { crop: "carrot", growth: 0 }; g.simulateOffline(oc, 1000 + 3600 * 1000); ok(!oc.weather, "çevrimdışıyken olay çıkmaz");
}
{
  // K18: yatırımlar (sınırsız para harcama yeri)
  const u = g.newState(); u.money = 1e9; const c0 = g.upgradeCost(u, "growth");
  ok(g.buyUpgrade(u, "growth") && u.upgrades.growth === 1 && u.money === 1e9 - c0, "yatırım alınır");
  eq(g.upgradeCost(u, "growth"), c0 * 2, "maliyet 2x katlanır"); ok(Math.abs(g.skillSum(u, "growth") - 0.04) < 1e-12, "yatırım yetenek etkisiyle toplanır");
  const gr = (st) => { st.plots[0] = { crop: "carrot", growth: 0 }; g.advance(st, 5); return st.plots[0].growth; };
  ok(gr(u) > gr(g.newState()) * 1.03, "gübre yatırımı büyümeyi hızlandırır");
  const poor = g.newState(); poor.money = 10; ok(!g.buyUpgrade(poor, "sell") && poor.upgrades.sell === 0, "parasız alınmaz");
  u.money = 1e30; for (let i = 0; i < 60; i++) g.buyUpgrade(u, "sell"); ok(u.upgrades.sell > 20 && g.upgradeCost(u, "sell") > 1e8, "sınırsız seviye, maliyet üstel artar (sv" + u.upgrades.sell + ")");
  store[g.CONFIG.saveKey] = JSON.stringify({ version: 15, money: 1, plots: [null], savedAt: 1 }); eq(g.loadGame().upgrades.sell, 0, "v15 kaydı v16'ya taşındı");
  const rb = g.newState(); rb.plots = new Array(16).fill(null); rb.soldTotal = 2e6; rb.upgrades.growth = 5; g.rebirth(rb); eq(rb.upgrades.growth, 0, "yeniden doğuşta yatırımlar sıfırlanır");
  const bad = g.newState(); bad.upgrades = { growth: -5, sell: "x", harvest: 1e9 }; store[g.CONFIG.saveKey] = JSON.stringify(bad); const bl = g.loadGame(); ok(bl.upgrades.growth === 0 && bl.upgrades.sell === 0 && bl.upgrades.harvest === 200, "bozuk yatırım değerleri temizlenir");
}
{
  // K22: 200 rastgele bozuk kayıt (hata yok, NaN yok, alanlar sınır içinde)
  let sd = 4242; const rnd = () => (sd = (sd * 1664525 + 1013904223) % 4294967296) / 4294967296;
  const junk = () => { const r = rnd(); return r < 0.15 ? 1e300 : r < 0.3 ? -1e9 : r < 0.4 ? "x" : r < 0.5 ? null : r < 0.6 ? NaN : r < 0.7 ? {} : r < 0.8 ? [1] : r < 0.9 ? 1.5 : 1e15; };
  const keys = ["money", "farmers", "skillPoints", "harvests", "soldTotal", "seasonClock", "hens", "greenhouse", "selectedCrop", "plots", "inventory", "hold", "carry", "crafted", "skills", "achievements", "prestige", "upgrades", "helpers", "helperClocks", "stats", "player", "settings", "savedAt", "henClock"];
  let bad = 0, nan = 0;
  const walk = (o) => { if (typeof o === "number" && !Number.isFinite(o)) nan++; else if (o && typeof o === "object") for (const k in o) walk(o[k]); };
  for (let i = 0; i < 200; i++) {
    const o = Object.assign(g.newState(), { version: g.CONFIG.saveVersion });
    for (const k of keys) if (rnd() < 0.4) o[k] = junk();
    if (rnd() < 0.5) o.prestige = { seeds: junk(), count: junk(), soldAtLast: junk() };
    if (rnd() < 0.5) o.inventory = { carrot: junk(), egg: junk(), zzz: 5 };
    store[g.CONFIG.saveKey] = JSON.stringify(o);
    try { const l = g.loadGame(); walk(l); if (!(l.money <= 1e12 && l.prestige.seeds <= 1e6 && l.soldTotal <= 1e12 && l.skillPoints <= 1e12 && l.upgrades.growth <= 200 && g.prestigeMult(l) < 1e6)) bad++; g.advance(l, 5); walk(l); } catch (e) { bad++; }
  }
  eq(bad, 0, "bozuk kayıtlar sınır içine alınır"); eq(nan, 0, "bozuk kayıtlarda NaN/Infinity yok");
  const big = g.newState(); big.prestige.seeds = 1e300; ok(g.importSave(g.exportSave(big)).prestige.seeds <= 1e6, "içe aktarılan Altın Tohum sınırlanır");
  const ok1 = g.newState(); ok1.money = 12345; ok1.prestige.seeds = 9; ok1.skillPoints = 4; const rt = g.importSave(g.exportSave(ok1)); ok(rt.money === 12345 && rt.prestige.seeds === 9 && rt.skillPoints === 4, "geçerli kayıt değişmez");
}
{
  // K20: pazar siparişleri
  const o = g.newState(); eq(o.orders.length, 0, "yeni oyunda sipariş listesi boş (canlı oyunda dolar)");
  g.tickOrders(o, 0.1, () => 0.5); eq(o.orders.length, 3, "3 sipariş yuvası, ilk karede dolar"); ok(o.orders.every((x) => x.items && x.left >= 240 && x.left <= 360 && x.mult >= g.ORDERS.rewardMin && x.mult <= g.ORDERS.rewardMax), "sipariş süresi 4-6 dk, ödül çarpanı rewardMin-rewardMax");
  ok(o.orders.every((x) => Object.keys(x.items).every((id) => id === "carrot")), "başlangıçta yalnızca havuç ister");
  ok(!g.canDeliver(o, 0), "malzeme eksikse teslim edilmez"); ok(!g.deliverOrder(o, 0) && o.money === g.CONFIG.startMoney, "eksik teslim para vermez");
  o.inventory.carrot = 30; const m0 = o.money, want = o.orders[0].items.carrot, rw = g.orderReward(o, o.orders[0]);
  ok(g.deliverOrder(o, 0), "malzeme varsa teslim edilir"); eq(o.money, m0 + rw, "ödül eklenir"); eq(o.inventory.carrot || 0, 30 - want, "malzeme düşülür"); eq(o.stats.orders, 1, "teslim sayacı");
  ok(o.orders[0].wait === g.ORDERS.refillSeconds, "teslimden sonra bekleme"); g.tickOrders(o, 31, () => 0.5); ok(o.orders[0].items, "yenisi gelir");
  const fd = g.newState(); fd.hens = 2; fd.inventory.carrot = 6; fd.orders = [{ items: { carrot: 3 }, mult: 2, points: 0, left: 100 }]; ok(!g.canDeliver(fd, 0), "tavuk yemi (3 x 2) teslim edilemez"); fd.inventory.carrot = 9; ok(g.canDeliver(fd, 0), "yem ayrıldıktan sonra yeterse teslim edilir");
  const ex = g.newState(); ex.orders = [{ items: { carrot: 5 }, mult: 2, points: 0, left: 1 }]; g.tickOrders(ex, 2, () => 0.2); ok(ex.orders[0].items && ex.orders[0].left > 200, "süresi biten sipariş yenilenir");
  { const w = g.newState(), seen = new WeakSet(); w.inventory.carrot = 5; w.orders = [{ items: { carrot: 5 }, mult: 2, points: 0, left: 20 }, { items: { tomato: 5 }, mult: 2, points: 0, left: 20 }, { items: { carrot: 5 }, mult: 2, points: 0, left: 100 }];
    const m1 = g.expiryWarnings(w, seen); eq(m1.length, 1, "süresi azalan ve stoğu tamam sipariş için tek uyarı (stoksuz ve uzun süreli sessiz)"); eq(g.expiryWarnings(w, seen).length, 0, "aynı sipariş için ikinci uyarı yok");
    w.trader = { left: 20, offers: [{ type: "buy", give: { carrot: 2 }, pay: 100, done: false }] }; eq(g.expiryWarnings(w, seen).length, 1, "tüccar gitmeden hazır teklif için uyarı"); eq(g.expiryWarnings(w, seen).length, 0, "tüccar uyarısı bir kez"); }
  const hi = g.newState(); hi.soldTotal = 1e6; let evoSeen = 0, evoLines = 0; for (let i = 0; i < 100; i++) { const n = g.newOrder(hi, (() => { let k = i; return () => (k = (k * 7919 + 13) % 1000) / 1000; })()); if (Object.keys(n.items).some((id) => g.EVOLVED[id])) { evoSeen++; ok(n.mult === g.ORDERS.evolvedReward, "evrimleşmiş sipariş evolvedReward öder"); } evoLines += Object.keys(n.items).length; }
  ok(evoSeen > 20 && evoSeen < 80, "orta oyunda siparişlerin bir kısmı evrimleşmiş ürün ister (" + evoSeen + "/100)");
  const ev = g.newState(); ev.orders = [{ items: { fire_tomato: 1, tomato: 4 }, mult: 3, points: 0, left: 50 }]; ev.inventory = { fire_tomato: 1, tomato: 4 }; ev.skillPoints = 0;
  ok(g.deliverOrder(ev, 0) && !ev.inventory.fire_tomato, "evrimleşmiş sipariş teslim edilir");
  const sv = g.newState(); sv.orders = [{ items: { carrot: 5 }, mult: 2, points: 0, left: 100 }, { wait: 10 }]; store[g.CONFIG.saveKey] = JSON.stringify(sv); const lo = g.loadGame(); ok(lo.orders.length === 2 && lo.orders[0].items.carrot === 5 && lo.orders[1].wait === 10, "siparişler kayıttan döner");
  store[g.CONFIG.saveKey] = JSON.stringify({ version: 16, money: 1, plots: [null], savedAt: 1 }); const mg = g.loadGame(); ok(Array.isArray(mg.orders) && mg.stats.orders === 0, "v16 kaydı v17'ye taşındı");
  const off = g.newState(); off.savedAt = 1000; off.orders = [{ items: { carrot: 5 }, mult: 2, points: 0, left: 100 }]; g.simulateOffline(off, 1000 + 3600 * 1000); eq(off.orders[0].left, 100, "çevrimdışıyken sipariş süresi işlemez");
  const rb = g.newState(); rb.plots = new Array(16).fill(null); rb.soldTotal = 2e6; rb.stats.orders = 7; rb.orders = [{ wait: 0 }]; g.rebirth(rb); eq(rb.orders.length, 0, "yeniden doğuşta siparişler sıfırlanır"); eq(rb.stats.orders, 7, "teslim sayacı korunur");
}
{
  // K21: Altın Tohum harcama ağacı
  const mk = () => { const s = g.newState(); s.plots = new Array(16).fill(null); s.soldTotal = 4e6; return s; };
  const p = mk(); eq(g.rebirthGain(p), Math.floor(Math.sqrt(4e6 / g.PRESTIGE.divisor)), "4e6 satış: karekök(satış/divisor) tohum"); p.prestige.seeds = 20; p.prestige.base = 20; p.perks = {};
  ok(!g.buyPerk(g.newState(), "startMoney"), "tohumsuz alınmaz"); ok(!g.buyPerk(p, "yok"), "bilinmeyen yükseltme alınmaz");
  ok(g.buyPerk(p, "startMoney") && p.perks.startMoney === 1 && g.perkAvailable(p) === 19, "yükseltme tohum harcar"); eq(p.prestige.seeds, 20, "toplam tohum (çarpan) azalmaz");
  const q = mk(); q.prestige = { seeds: 20, count: 1, soldAtLast: 0, base: 20 }; q.soldTotal = 1e7;
  for (const id of ["startMoney", "startFarmer", "plots", "gain"]) g.buyPerk(q, id);
  eq(g.rebirthGain(q), Math.floor(Math.sqrt(1e7 / g.PRESTIGE.divisor) * (1 + g.PRESTIGE.tourBonus) * 1.1), "Bereket kazancı %10 artırır"); const gn = g.rebirthGain(q);
  g.rebirth(q); ok(q.money >= 300 && q.farmers === 1 && q.plots.length === g.EXPANSION.startPlots + 1, "yeni tur: para, çiftçi, ek tarla"); ok(q.perks.startMoney === 1 && q.perks.gain === 1, "yükseltmeler yeniden doğuşta kalır");
  eq(q.prestige.seeds, 20 + gn, "kazanılan tohum eklendi");
  const d = g.newState(); d.upgrades.growth = 0; const c0 = g.upgradeCost(d, "growth"); d.perks = { discount: 2 }; ok(g.upgradeCost(d, "growth") < c0 * 0.85, "indirim yatırım maliyetini düşürür");
  const o = g.newState(); o.perks = { offline: 2 }; eq(g.offlineCap(o), g.CONFIG.maxOfflineSeconds + 30 * 60, "Uzun uyku sınırı artırır"); o.savedAt = Date.now() - 100 * 3600 * 1000; eq(g.simulateOffline(o, Date.now()).seconds, g.CONFIG.maxOfflineSeconds + 30 * 60, "çevrimdışı oynatma yeni sınırı kullanır");
  // K45: azalan getiri (çarpan), yeni kalıcı yükseltmeler
  eq(g.seedMult(100), 1 + 100 * g.PRESTIGE.bonusPerSeed, "100 tohum: doğrusal (eşiğe kadar)"); ok(g.seedMult(986) <= 30 && g.seedMult(986) > 20, `986 tohum çarpanı x30 altında (${g.seedMult(986).toFixed(1)})`);
  ok(g.seedMult(2000) < g.seedMult(986) * 1.9 && g.seedMult(300) > g.seedMult(200), "çarpan artar ama yavaşlar");
  { const k = g.newState(); k.prestige.seeds = 986; eq(g.prestigeMult(k), g.seedMult(986), "prestigeMult seedMult ile aynı"); }
  { const e = g.newState(); e.perks = { orders: 2 }; ok(g.orderRefill(e) < g.ORDERS.refillSeconds * 0.35, "Sipariş ustası yenilenmeyi hızlandırır");
    const e0 = g.newState(), od = { items: { carrot: 5 }, mult: 2, points: 1, left: 100 }; ok(g.orderReward(e, od) > g.orderReward(e0, od), "Sipariş ustası ödülü artırır");
    const a = g.newState(), b = g.newState(); b.perks = { golden: 2 }; a.goldenClock = b.goldenClock = 0; a.plots[0] = b.plots[0] = { crop: "carrot", growth: 0 }; g.tickGolden(a, 0.1, () => 0.5); g.tickGolden(b, 0.1, () => 0.5);
    g.clickGolden(a, 0, () => 0.5); g.clickGolden(b, 0, () => 0.5); ok(b.goldenClock < a.goldenClock * 0.75, "Altın göz Altın Başak aralığını kısaltır");
    const h0 = g.newState(), h1 = g.newState(); h0.farmers = h1.farmers = 1; h1.perks = { hands: 3 }; h0.plots[0] = h1.plots[0] = { crop: "carrot", growth: 0 }; g.advance(h0, 4); g.advance(h1, 4); ok(h1.plots[0].growth >= 0 && h1.farmerClock !== h0.farmerClock, "Hızlı eller yardımcı sayacını hızlandırır");
    const f = g.newState(); f.prestige = { seeds: 400, count: 3, soldAtLast: 0, base: 400 }; f.perks = { startFarmer: 2, orders: 2, golden: 2, hands: 3 }; f.plots = new Array(16).fill(null); f.soldTotal = 1e9; g.rebirth(f); eq(f.farmers, 3, "Hazır çiftçi 2. kademe: 3 çiftçi");
    store[g.CONFIG.saveKey] = JSON.stringify(f); const fl = g.loadGame(); ok(fl.perks.hands === 3 && fl.perks.orders === 2 && fl.perks.golden === 2 && fl.perks.startFarmer === 2, "yeni yükseltmeler kayıttan yüklenir");
    ok(g.PERK_ORDER.length >= 10 && g.PERK_ORDER.every((id) => g.PERKS[id]), "10+ kalıcı yükseltme tanımlı"); }
  // K47: Meyve bahçesi
  { const o = g.newState(); eq(o.orchard.length, 4, "4 ağaç yuvası"); o.money = 19999; ok(!g.buyTree(o, 0), "para yetmezse dikilmez"); o.money = 25000;
    ok(g.buyTree(o, 0) && o.money === 5000 && !g.buyTree(o, 0), "ağaç dikilir, aynı yuva ikinci kez dikilmez"); ok(g.ORCHARD.trees[0].cost >= 20000, "dikim pahalı (20K+)");
    g.advance(o, 899); ok(!g.treeReady(o, 0) && !o.inventory.fruit_apple, "olgunlaşana kadar meyve yok"); g.advance(o, 2); ok(g.treeReady(o, 0), "15 dk sonra olgun");
    const f0 = o.inventory.fruit_apple || 0; o.seasonClock = 0; o.orchard[0].clock = 0; g.advance(o, 180); ok(o.inventory.fruit_apple >= f0 + 1 && o.stats.fruit === o.inventory.fruit_apple, "olgun ağaç meyve verir");
    const sp = g.newState(), wi = g.newState(); for (const x of [sp, wi]) x.orchard[0] = { age: 900, clock: 0 };
    sp.seasonClock = 0; wi.seasonClock = g.CONFIG.seasonSeconds * 3; const ids = g.SEASONS.map((s) => s.id); ok(ids[3] === "winter", "kış 4. mevsim");
    g.advance(sp, 60); g.advance(wi, 60); ok(wi.orchard[0].clock < sp.orchard[0].clock * 0.5, "kışın meyve hızı belirgin düşer");
    const su = g.newState(), au = g.newState(); su.orchard[0] = { age: 900, clock: 0 }; au.orchard[0] = { age: 900, clock: 0 }; su.seasonClock = g.CONFIG.seasonSeconds; au.seasonClock = g.CONFIG.seasonSeconds * 2; g.advance(su, 50); g.advance(au, 50); ok(au.orchard[0].clock > su.orchard[0].clock, "sonbaharda yazdan hızlı");
    const sell = g.newState(); sell.inventory.fruit_apple = 3; sell.soldTotal = 0; ok(Math.abs(g.inventoryValue(sell) - 3 * g.FRUITS.fruit_apple.sellPrice) <= 0.03 * 3 * g.FRUITS.fruit_apple.sellPrice, "meyve satılır (başlangıç fiyatı, taze piyasa)"); ok(g.itemInfo("fruit_pear").name && g.itemPrice(sell, "fruit_peach") > 100, "tüm meyveler tanımlı");
    const ach = g.newState(); ach.orchard[1] = { age: 0, clock: 0 }; ok(g.checkAchievements(ach).includes("Bahçıvan"), "Bahçıvan başarımı");
    const sv = g.newState(); sv.orchard = [{ age: 500, clock: 12 }, null, { age: 99999, clock: 5 }, null]; sv.inventory.fruit_apple = 7; sv.stats.fruit = 7; store[g.CONFIG.saveKey] = JSON.stringify(sv); const ld = g.loadGame();
    ok(ld.orchard[0].age === 500 && ld.orchard[0].clock === 12 && ld.orchard[1] === null && ld.orchard[2].age === 1500 && ld.inventory.fruit_apple === 7 && ld.stats.fruit === 7, "bahçe kayıttan yüklenir (yaş üst sınıra çekilir)");
    sv.orchard = "bozuk"; store[g.CONFIG.saveKey] = JSON.stringify(sv); eq(g.loadGame().orchard.length, 4, "bozuk bahçe verisi 4 boş yuvaya döner");
    const rb = g.newState(); rb.plots = new Array(16).fill(null); rb.soldTotal = 2e6; rb.orchard[0] = { age: 900, clock: 1 }; g.rebirth(rb); ok(rb.orchard.every((t) => t === null), "yeniden doğuşta bahçe sıfırlanır");
    const off = g.newState(); off.orchard[0] = { age: 900, clock: 0 }; off.savedAt = Date.now() - 600 * 1000; g.simulateOffline(off, Date.now()); ok((off.inventory.fruit_apple || 0) >= 1, "çevrimdışı da meyve verir"); }
  // K50: tur eşikleri tablosu ve hedefler (data/automation.js PRESTIGE)
  { const P = g.PRESTIGE, q = g.newState(); eq(g.rebirthMinSold(q), Math.round(P.minSold * P.minSoldScale[0]), "1. tur eşiği minSold x minSoldScale[0]");
    q.prestige.count = 1; eq(g.rebirthMinSold(q), Math.ceil(P.minSold * P.minSoldScale[1]), "2. tur eşiği tablodan");
    q.prestige.count = P.minSoldScale.length - 1; const last = g.rebirthMinSold(q); q.prestige.count++; eq(g.rebirthMinSold(q), Math.ceil(P.minSold * P.minSoldScale[P.minSoldScale.length - 1] * P.tourGrowth), "tablo bitince tourGrowth ile büyür"); ok(g.rebirthMinSold(q) > last, "eşik tur başına artar");
    ok(P.minSoldScale.every((v, i, a) => i === 0 || v > a[i - 1]), "eşik tablosu artan"); ok(P.targets.every((v, i, a) => i === 0 || v <= a[i - 1]) && P.targets[0] >= 120 && P.targets[0] <= 160 && P.targets[7] >= 30 && P.targets[7] <= 42 && P.targets.length === 15 && P.targets[14] >= 30, "tur hedefleri azalan (15 tur, taban 30 dk), 1. tur ~140 dk, 8. tur 30-42 dk"); }
  // K52: günlük görevler
  { const rg = () => 0.3, q = g.newState(); q.hens = 0; q.barn = false; q.cows = 0;
    for (let i = 0; i < 3; i++) g.tickQuests(q, 1, rg); for (let i = 0; i < 3; i++) g.tickQuests(q, 1, rg);
    ok(q.quests.length === 3 && q.quests.every((x) => x.type), "3 görev gelir"); eq(new Set(q.quests.map((x) => x.type)).size, 3, "üç görev farklı türde");
    ok(q.quests.every((x) => !["eggs", "milk", "fruit"].includes(x.type)), "kilitli içerik gerektirmez (tavuk/ahır/bahçe yok)");
    const z = g.newState(); z.hens = 2; z.barn = true; z.cows = 1; z.orchard[0] = { age: 900, clock: 0 }; const seen = new Set(); for (let k = 0; k < 40; k++) { z.quests = []; let n = 0; for (let i = 0; i < 6; i++) g.tickQuests(z, 30, () => (k * 7 + i * 13) % 100 / 100); z.quests.forEach((x) => x.type && seen.add(x.type)); }
    ok(seen.has("eggs") && seen.has("milk") && seen.has("fruit"), "içerik açılınca yeni türler de gelir");
    const p = g.newState(); for (let i = 0; i < 3; i++) g.tickQuests(p, 25, rg); p.quests = [{ type: "harvest", target: 5, progress: 0, seen: p.harvests, left: 1800 }, { type: "orders", target: 2, progress: 0, seen: 0, left: 1800 }, { wait: 5 }];
    const m0 = p.money; p.harvests += 3; g.tickQuests(p, 1, rg); eq(p.quests[0].progress, 3, "ilerleme sayaç farkından gelir"); p.harvests += 4; const dn = g.tickQuests(p, 1, rg);
    ok(dn.length === 1 && p.money === m0 + g.QUESTS.rewardMin && p.stats.quests === 1 && p.quests[0].wait !== undefined, "tamamlanınca ödül (para) bir kez; yuva yenilenmeye geçer"); g.tickQuests(p, 1, rg); eq(p.money, m0 + g.QUESTS.rewardMin, "ödül tekrar verilmez"); const rich = g.newState(); rich.soldTotal = 4e6; ok(g.questReward(rich) === 3200, "ödül toplam satışla ölçeklenir");
    for (let i = 0; i < 4; i++) g.tickQuests(p, 6, rg); ok(p.quests[0].type && p.quests[0].progress === 0, "yeni görev gelir"); ok(new Set(p.quests.filter((x) => x.type).map((x) => x.type)).size === p.quests.filter((x) => x.type).length, "yenilenince tür tekrarı yok");
    const e = g.newState(); e.quests = [{ type: "fish", target: 3, progress: 1, seen: 0, left: 10 }, { wait: 99 }, { wait: 99 }]; g.tickQuests(e, 11, rg); ok(e.quests[0].wait !== undefined && e.stats.quests === 0, "30 dk dolunca ödülsüz yenilenir");
    const d1 = g.newState(), d2 = g.newState(); d2.soldTotal = 2e7; d2.farmers = 8; ok(g.questDifficulty(d2) > g.questDifficulty(d1) * 1.5, "zorluk ilerlemeyle artar"); ok(g.QUESTS.types.harvest.target(g.questDifficulty(d2), d2) > g.QUESTS.types.harvest.target(1, d1) * 3, "hasat hedefi ölçeklenir");
    const off = g.newState(); off.farmers = 2; off.helpers.planter = 1; off.helpers.seller = 1; for (let i = 0; i < 3; i++) g.tickQuests(off, 25, rg); off.quests.forEach((x) => { if (x.type === "harvest" || x.type === "sell") x.progress = 0; });
    off.quests[0] = { type: "harvest", target: 500, progress: 0, seen: off.harvests, left: 1800 }; off.plots[0] = { crop: "carrot", growth: 0.9 }; off.savedAt = Date.now() - 1200 * 1000; const rep = g.simulateOffline(off, Date.now());
    ok(rep && off.harvests > 0 && off.quests[0].progress === 0 && off.quests[0].seen === off.harvests, "çevrimdışı hasat göreve sayılmaz"); g.tickQuests(off, 1, rg); eq(off.quests[0].progress, 0, "dönüşte de sızıntı yok");
    const sv = g.newState(); sv.quests = [{ type: "harvest", target: 40, progress: 12, seen: 100, left: 900 }, { wait: 7 }, { type: "harvest", target: 9, progress: 1, seen: 1, left: 5 }]; sv.stats.quests = 4; store[g.CONFIG.saveKey] = JSON.stringify(sv); const ld = g.loadGame();
    ok(ld.quests[0].progress === 12 && ld.quests[1].wait === 7 && ld.quests[2].wait !== undefined && ld.stats.quests === 4, "görevler kayıttan yüklenir (aynı tür tekrarı elenir)");
    for (const bad of ["x", 5, [1, 2], { type: "yok" }, [{ type: "harvest", target: "a", progress: NaN, seen: Infinity, left: -5 }, null, { wait: "z" }, { type: "sell" }]]) { sv.quests = bad; store[g.CONFIG.saveKey] = JSON.stringify(sv); const b = g.loadGame(); ok(b.quests.length <= 3 && b.quests.every((x) => x.type ? Number.isFinite(x.target) && Number.isFinite(x.progress) && x.left >= 0 : Number.isFinite(x.wait)), "bozuk görev verisi düzelir: " + JSON.stringify(bad).slice(0, 25)); } }
  // K46: Hasat Festivali
  { const f = g.newState(); ok(f.festival === null && f.festivalClock >= 1200, "ilk festival 20 dk sonra, başta kapalı");
    f.festivalClock = 0.5; eq(g.tickFestival(f, 1, () => 0.5), "start", "süre dolunca festival başlar"); eq(f.festival.left, 180, "festival 3 dk");
    const p0 = g.itemPrice(f, "carrot"), base = g.newState(); base.festivalClock = 99; ok(Math.abs(g.sellMult(f) / g.sellMult(base) - 1.5) < 1e-9, "satış x1,5");
    const od = { items: { carrot: 5 }, mult: 2, points: 1, left: 100 }; ok(Math.abs(g.orderReward(f, od) / g.orderReward(base, od) - 2) < 0.01, "sipariş ödülü x2 (x1,5 ile çarpılmaz)");
    const gc = g.newState(), gf = g.newState(); gf.festival = { left: 100 }; gc.goldenClock = gf.goldenClock = 30; gc.plots[0] = gf.plots[0] = { crop: "carrot", growth: 0 }; g.tickGolden(gc, 5); g.tickGolden(gf, 5);
    ok(Math.abs((30 - gf.goldenClock) / (30 - gc.goldenClock) - 3) < 1e-9, "Altın Başak sıklığı x3");
    const w = g.newState(); w.festival = { left: 100 }; w.farmers = 1; w.seasonClock = 1e5; w.weatherClock = 0; eq(g.tickWeather(w, 1, () => 0.5), undefined, "festivalde hava olayı başlamaz"); ok(!w.weather, "hava yok");
    const x = g.newState(); x.weather = { type: "drought", left: 50 }; x.festivalClock = 0; eq(g.tickFestival(x, 1), null, "hava olayı sürerken festival başlamaz"); ok(!x.festival && x.festivalClock > 0, "hava bitince denenir");
    eq(g.tickFestival(f, 181, () => 0.5), "end", "festival biter"); ok(f.festival === null && f.festivalClock >= 1200 && f.festivalClock <= 1500, "sonraki festival 20-25 dk sonra");
    const o = g.newState(); o.festival = { left: 100 }; o.festivalClock = 5; o.savedAt = Date.now() - 3600 * 1000; o.farmers = 1; const rep = g.simulateOffline(o, Date.now()); ok(o.festival === null || o.festival.left === 100, "çevrimdışı oynatma festivali ilerletmez");
    const sv = g.newState(); sv.festival = { left: 100 }; sv.festivalClock = 7; store[g.CONFIG.saveKey] = JSON.stringify(sv); const ld = g.loadGame(); ok(ld.festival === null && ld.festivalClock === g.newState().festivalClock, "festival kaydedilmez/yüklenmez"); }
  const w1 = g.newState(), w2 = g.newState(); w1.weather = w2.weather = { type: "drought", left: 30 }; w2.perks = { weather: 1 }; ok(g.weatherMult(w2) > g.weatherMult(w1) + 0.09, "Hava kalkanı cezayı hafifletir");
  const sv = g.newState(); sv.prestige = { seeds: 3, count: 1, soldAtLast: 0, base: 3 }; sv.perks = { startMoney: 2, gain: 99, zzz: 1 }; store[g.CONFIG.saveKey] = JSON.stringify(sv); eq(Object.keys(g.loadGame().perks).length, 0, "harcanan tohumu aşan yükseltmeler silinir");
  sv.perks = { startMoney: 1, gain: 99 }; sv.prestige.seeds = 40; store[g.CONFIG.saveKey] = JSON.stringify(sv); const sl = g.loadGame(); ok(sl.perks.startMoney === 1 && sl.perks.gain === 5, "seviyeler üst sınıra çekilir ve kaydedilir");
  store[g.CONFIG.saveKey] = JSON.stringify({ version: 17, money: 1, plots: [null], prestige: { seeds: 7, count: 2, soldAtLast: 5 }, savedAt: 1 }); const mg = g.loadGame(); ok(mg.prestige.base === 7 && mg.prestige.seeds === 7 && Object.keys(mg.perks).length === 0, "v17 kaydı v18'e taşındı");
}
{
  // K24: pazar dalgalanması
  const m = g.newState(); eq(g.marketMult(m, "carrot"), 1, "pazar yokken çarpan 1"); g.tickMarket(m, 100); ok(!m.market, "6000 satıştan önce pazar işlemez"); m.soldTotal = 1e4; m.marketClock = 60; m.inventory.tomato = 10; const p0 = g.itemPrice(m, "tomato");
  g.tickMarket(m, 59.9); ok(!m.market, "süre dolmadan değişmez"); g.tickMarket(m, 0.2, () => 1); ok(m.market && m.marketClock === g.MARKET.interval, "ilk değişim 60 sn sonra, sonra 3 dk");
  ok(Object.values(m.market).every((v) => v >= g.MARKET.minMult && v <= g.MARKET.maxMult), "çarpanlar 0.7-1.4 arasında"); ok(g.itemPrice(m, "tomato") > p0 || g.marketMult(m, "tomato") !== 1, "satış fiyatı çarpanı kullanır");
  m.market.tomato = 1.4; eq(g.itemPrice(m, "tomato"), p0 * 1.4, "fiyat çarpanla çarpılır"); const before = m.money, exp = g.saleValue(m, "tomato", 10); g.sellAll(m); eq(m.money - before, exp, "Hepsini sat güncel çarpanı kullanır"); ok(exp > 10 * p0 * 1.4 * g.sellMult(m) * 0.95, "taze piyasada pazar çarpanı fiyata yansır");
  m.market = { tomato: 1.3, carrot: 0.9 }; const hl = g.marketHighlight(m); ok(hl && hl.id === "tomato", "etiket en belirgin talebi gösterir");
  let seed = 99; const rng = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296; const w = g.newState(); w.soldTotal = 1e5; let sum = 0, n = 0, lo = 9, hi = 0;
  for (let i = 0; i < 5000; i++) { w.marketClock = 0; g.tickMarket(w, 1, rng); for (const id in w.market) { sum += w.market[id]; n++; lo = Math.min(lo, w.market[id]); hi = Math.max(hi, w.market[id]); } }
  ok(Math.abs(sum / n - 1) < 0.05, "uzun vadeli ortalama çarpan ~1 (" + (sum / n).toFixed(3) + ")"); ok(lo >= 0.7 - 1e-9 && hi <= 1.4 + 1e-9 && hi - lo > 0.4, "çarpan aralığı kullanılır (" + lo.toFixed(2) + "-" + hi.toFixed(2) + ")");
  const o = g.newState(); o.savedAt = 1000; o.market = { carrot: 1.4 }; o.plots[0] = { crop: "carrot", growth: 0 }; g.simulateOffline(o, 1000 + 600 * 1000); eq(o.market.carrot, 1.4, "çevrimdışı oynatma sonrası pazar korunur");
  const sv = g.newState(); sv.market = { tomato: 1.3 }; store[g.CONFIG.saveKey] = JSON.stringify(sv); ok(g.loadGame().market === null, "pazar kayda yazılmaz/yüklenmez");
}
{
  // K25: yardımcı davranış ayarları
  const d = g.newState(); ok(d.settings.plantMode === "best" && d.settings.sellMin === 1 && d.settings.feedFirst === false, "varsayılan: ekici en kârlı, satıcı eşiği 1, yem önceliği kapalı");
  eq(g.cycleHelperSetting(d, "plantMode"), "selected", "ekici modu döner"); eq(g.cycleHelperSetting(d, "plantMode"), "season", "ekici modu mevsimliğe geçer"); eq(g.cycleHelperSetting(d, "plantMode"), "best", "ekici modu başa döner"); eq(g.cycleHelperSetting(d, "sellMin"), 10, "eşik 1 -> 10"); eq(g.cycleHelperSetting(d, "sellMin"), 50, "eşik 10 -> 50"); eq(g.cycleHelperSetting(d, "sellMin"), 1, "eşik 50 -> 1"); ok(g.cycleHelperSetting(d, "yok") === null, "bilinmeyen ayar yok sayılır");
  const b = g.newState(); b.money = 1e6; b.seasonClock = 0; const bc = g.bestCrop(b); ok(bc && g.CROPS[bc].seedCost * 3 <= 1e6, "en kârlı ürün seçilir (" + bc + ")");
  b.helpers.planter = 1; b.selectedCrop = "carrot"; b.plots[0] = null; b.helperClocks.planter = 4.9; g.advance(b, 0.2); ok(b.plots[0] && b.plots[0].crop === bc && bc !== "carrot", "ekici en kârlı modda seçili ürünü yok sayar");
  const s2 = g.newState(); s2.settings.plantMode = "selected"; s2.money = 1e6; s2.helpers.planter = 1; s2.selectedCrop = "carrot"; s2.helperClocks.planter = 4.9; g.advance(s2, 0.2); ok(s2.plots[0] && s2.plots[0].crop === "carrot", "seçili modda eski davranış");
  const poor = g.newState(); poor.money = 5; poor.settings.plantMode = "best"; eq(g.bestCrop(poor), null, "para yetmiyorsa en kârlı ürün yok"); poor.helpers.planter = 1; poor.selectedCrop = "carrot"; poor.helperClocks.planter = 4.9; g.advance(poor, 0.2); ok(poor.plots[0] && poor.plots[0].crop === "carrot", "en kârlı yoksa seçili ürüne düşer");
  const sl = g.newState(); sl.helpers.seller = 1; sl.settings.sellMin = 10; sl.inventory.carrot = 9; sl.helperClocks.seller = 19.9; g.advance(sl, 0.2); eq(sl.inventory.carrot, 9, "eşiğin altında satıcı satmaz"); sl.inventory.carrot = 10; sl.helperClocks.seller = 19.9; g.advance(sl, 0.2); ok(!sl.inventory.carrot && sl.money > g.CONFIG.startMoney, "eşikte satıcı satar");
  const ff = g.newState(); ff.hens = 2; ff.money = 1e6; ff.settings.feedFirst = true; ff.settings.plantMode = "best"; ff.helpers.planter = 1; ff.helperClocks.planter = 4.9; g.advance(ff, 0.2); eq(ff.plots[0].crop, g.COOP.feed, "yem önceliği: yem azsa havuç ekilir");
  const sv = g.newState(); sv.settings = { sound: false, plantMode: "best", sellMin: 10, feedFirst: true }; store[g.CONFIG.saveKey] = JSON.stringify(sv); const ld = g.loadGame(); ok(ld.settings.plantMode === "best" && ld.settings.sellMin === 10 && ld.settings.feedFirst === true && ld.settings.sound === false, "ayarlar kaydedilir");
  sv.settings = { sound: true, plantMode: "zzz", sellMin: 7, feedFirst: "x" }; store[g.CONFIG.saveKey] = JSON.stringify(sv); const bd = g.loadGame().settings; ok(bd.plantMode === "best" && bd.sellMin === 1 && bd.feedFirst === false, "bozuk ayarlar varsayılana döner");
  store[g.CONFIG.saveKey] = JSON.stringify({ version: 18, money: 1, plots: [null], settings: { sound: false }, savedAt: 1 }); const old = g.loadGame().settings; ok(old.sound === false && old.plantMode === "best", "eski kayıtta ayarlar varsayılanla tamamlanır");
  const rb = g.newState(); rb.plots = new Array(16).fill(null); rb.soldTotal = 2e6; rb.settings.plantMode = "selected"; g.rebirth(rb); eq(rb.settings.plantMode, "selected", "ayarlar yeniden doğuşta kalır");
}
{
  // K26: yeni ürünler ve tarifler
  eq(g.CROP_ORDER.length, 14, "14 ürün (11 + 3 doğuş ürünü)"); ok(g.EVOLVED_ORDER.length >= 10 && g.RECIPES.length === g.EVOLVED_ORDER.length, "Koleksiyon >= 10 ve her ürünün tarifi var (" + g.RECIPES.length + ")");
  for (const season of ["spring", "summer", "autumn", "winter"]) { const st = g.newState(); st.seasonClock = g.SEASONS.findIndex((x) => x.id === season) * 120 + 1; ok(g.CROP_ORDER.filter((id) => g.canPlant(st, id)).length >= 3, season + ": en az 3 ekilebilir ürün"); }
  ok(g.RECIPES.filter((r) => Object.keys(r.inputs).length >= 3).length >= 2, "3 çeşit malzemeli tarifler var");
  for (const r of g.RECIPES) {
    let v = 0; for (const id in r.inputs) { ok(g.itemInfo(id), r.output + " malzemesi geçerli: " + id); v += g.itemInfo(id).sellPrice * r.inputs[id]; }
    ok(g.EVOLVED[r.output].sellPrice >= v * 2.5 && g.EVOLVED[r.output].sellPrice <= v * 5, r.output + " fiyatı malzemenin 2.5-5 katı (" + (g.EVOLVED[r.output].sellPrice / v).toFixed(1) + "x)");
  }
  for (const id of ["cabbage", "pepper", "melon", "grape"]) { const c = g.CROPS[id]; ok(c.seedCost > 0 && c.sellPrice > c.seedCost && c.growSeconds > 0 && c.color, id + " ürün alanları"); ok(g.spriteRow(id) >= 7, id + " satır >= 7 (görsel T26'da)"); }
  const w = g.newState(); w.inventory = { grape: 3, apple: 1 }; const wr = g.RECIPES.find((r) => r.output === "wine"); ok(g.canCraft(w, wr) && g.craft(w, wr) && w.inventory.wine === 1 && w.crafted.wine === 1, "şarap birleştirilir"); g.checkAchievements(w); ok(w.achievements.wine, "Şarapçı başarımı");
  const f = g.newState(); f.inventory = { pumpkin: 1, corn: 1, melon: 1 }; ok(g.craft(f, g.RECIPES.find((r) => r.output === "feast")) && f.inventory.feast === 1 && !f.inventory.melon, "3 malzemeli tarif");
  const sv = g.newState(); sv.inventory = { cabbage: 5, wine: 2, pickle: 1 }; sv.crafted = { wine: 1 }; store[g.CONFIG.saveKey] = JSON.stringify(sv); const ld = g.loadGame(); ok(ld.inventory.cabbage === 5 && ld.inventory.wine === 2 && ld.crafted.wine === 1, "yeni ürünler kayıttan döner");
  ok(!g.cropInfo("wine"), "ekilemeyen tarif ürünü ekin değil");
}
{
  // K27: ahır, inek ve süt
  const b = g.newState(); ok(!b.barn && b.cows === 0 && g.cowCost(b) === Infinity, "ahırsız inek alınamaz"); ok(!g.buyBarn(b), "parasız ahır alınmaz");
  b.money = g.BARN.barnCost + 10; ok(g.buyBarn(b) && b.barn && b.money === 10 && !g.buyBarn(b), "ahır bir kez alınır"); eq(g.cowCost(b), g.BARN.cowBase, "ilk inek fiyatı");
  b.money = 1e6; for (let i = 0; i < 6; i++) g.buyCow(b); eq(b.cows, g.BARN.maxCows, "en çok maxCows inek"); eq(g.cowCost(b), Infinity, "inek dolunca fiyat sonsuz");
  const c = g.newState(); c.barn = true; c.cows = 2; c.inventory.corn = 1; g.advance(c, g.BARN.milkInterval / 2); eq(c.inventory.milk, 1, "2 inek yarım sürede 1 süt (mısır yendi)"); eq(c.inventory.corn || 0, 0, "1 mısır harcandı"); eq(c.cowFeed, g.BARN.milkPerFeed - 1, "1 mısır milkPerFeed süte yeter");
  g.advance(c, g.BARN.milkInterval * 10); eq(c.inventory.milk, g.BARN.milkPerFeed, "yem bitince süt durur (1 mısır = " + g.BARN.milkPerFeed + " süt)"); ok(c.cowClock <= g.BARN.milkInterval, "yemsizken saat birikmez");
  c.inventory.corn = 2; g.advance(c, g.BARN.milkInterval); ok(c.inventory.milk > g.BARN.milkPerFeed, "yem gelince süt devam eder");
  const r = g.newState(); r.cows = 3; r.barn = true; r.inventory.corn = 10; eq(g.sellableCount(r, "corn"), 10 - 3 * g.BARN.feedReserve, "inek yemi satılmaz (inek başına ayrılır)"); r.hens = 2; r.inventory.carrot = 10; eq(g.sellableCount(r, "carrot"), 10 - 2 * g.COOP.feedReserve, "tavuk yemi hâlâ ayrılır");
  const ch = g.RECIPES.find((x) => x.output === "cheese"); const m = g.newState(); m.inventory.milk = 4; ok(g.canCraft(m, ch) && g.craft(m, ch) && m.inventory.cheese === 1 && !m.inventory.milk, "süt peynire birleştirilir");
  const pm = g.newState(); pm.soldTotal = 1e6; ok(g.itemPrice(pm, "milk") > g.PRODUCE.milk.sellPrice * 5 && g.itemPrice(pm, "cheese") > g.EVOLVED.cheese.sellPrice * 5, "süt ve peynir fiyatı satışla ölçeklenir");
  const o = g.newState(); o.savedAt = 1000; o.barn = true; o.cows = 2; o.inventory.corn = 3; g.simulateOffline(o, 1000 + 3600 * 1000); ok(o.stats.milk >= 8, "çevrimdışıyken inekler süt verir (" + o.stats.milk + ")");
  const sv = g.newState(); sv.barn = true; sv.cows = 3; sv.cowFeed = 2; sv.stats.milk = 7; store[g.CONFIG.saveKey] = JSON.stringify(sv); const ld = g.loadGame(); ok(ld.barn && ld.cows === 3 && ld.cowFeed === 2 && ld.stats.milk === 7, "ahır ve inekler kayıttan döner");
  sv.barn = false; store[g.CONFIG.saveKey] = JSON.stringify(sv); eq(g.loadGame().cows, 0, "ahırsız kayıtta inek sıfırlanır"); sv.barn = true; sv.cows = 99; sv.cowFeed = 99; store[g.CONFIG.saveKey] = JSON.stringify(sv); const cl = g.loadGame(); ok(cl.cows === g.BARN.maxCows && cl.cowFeed <= g.BARN.milkPerFeed, "inek ve yem sınırlanır");
  store[g.CONFIG.saveKey] = JSON.stringify({ version: 18, money: 1, plots: [null], savedAt: 1 }); const mg = g.loadGame(); ok(mg.barn === false && mg.cows === 0 && mg.stats.milk === 0, "v18 kaydı v19'a taşındı");
  const rb = g.newState(); rb.plots = new Array(16).fill(null); rb.soldTotal = 2e6; rb.barn = true; rb.cows = 2; g.rebirth(rb); ok(!rb.barn && rb.cows === 0, "yeniden doğuşta ahır sıfırlanır");
}
{
  // K30: sipariş çeşitliliği ve ödül
  let sd = 777; const rng = () => (sd = (sd * 1664525 + 1013904223) % 4294967296) / 4294967296;
  let dup = 0, closed = 0, lowReward = 0, allCarrot = 0, evoMid = 0, evoLate = 0, tripleSame = 0;
  for (const sold of [0, 299, 300, 5e3, 1e5, 2e6]) {
    for (let k = 0; k < 170; k++) {
      const st = g.newState(); st.soldTotal = sold; st.market = rng() < 0.5 ? null : { tomato: 1.4, carrot: 1.3, potato: 0.7 };
      g.tickOrders(st, 0.1, rng); const os = st.orders;
      const sig = os.map((o) => Object.keys(o.items).sort().join("+")); if (new Set(sig).size < sig.length && sold >= 5e3) dup++; if (new Set(sig).size === 1 && sold >= 300) tripleSame++;
      for (const o of os) {
        for (const id in o.items) { const need = g.ORDERS.crops[id] ? g.ORDERS.crops[id][1] : g.ORDERS.evolved[id][1]; if (need > sold) closed++; }
        const value = Object.keys(o.items).reduce((a, id) => a + g.itemPrice(st, id) * o.items[id], 0) * g.sellMult(st);
        if (g.orderReward(st, o) < g.ORDERS.rewardMin * value - 1) lowReward++;
      }
      if (sold >= 300 && os.every((o) => Object.keys(o.items).every((id) => id === "carrot"))) allCarrot++;
      const evoN = os.filter((o) => Object.keys(o.items).some((id) => g.EVOLVED[id])).length; if (sold === 5e3) evoMid += evoN; if (sold === 2e6) evoLate += evoN;
    }
  }
  eq(closed, 0, "siparişler yalnızca açık ürünlerden"); eq(lowReward, 0, "ödül güncel satış değerinin en az rewardMin katı"); eq(allCarrot, 0, "300 satıştan sonra hepsi havuç olan sipariş seti yok"); eq(tripleSame, 0, "üç sipariş aynı ürünü istemez");
  eq(dup, 0, "3+ ürün açıkken iki sipariş aynı olmaz"); ok(evoLate > evoMid, "ilerledikçe evrimleşmiş sipariş artar (" + evoMid + " -> " + evoLate + ")");
  const pt = g.newState(); pt.skillPoints = 0; for (let i = 0; i < 6; i++) { pt.orders = [{ items: { carrot: 1 }, mult: 2, points: 0, left: 99 }]; pt.inventory.carrot = 1; g.deliverOrder(pt, 0); } eq(pt.skillPoints, 2, "her 3. teslimde 1 yetenek puanı (6 teslim = 2 puan)");
}
store[g.CONFIG.saveKey] = JSON.stringify({ version: 9, money: 5, plots: [null], inventory: { egg: 2 }, seasonClock: 0, farmers: 0, farmerClock: 0, helpers: { seller: 0, planter: 0 }, helperClocks: { seller: 0, planter: 0 }, crafted: {}, hold: {}, skills: {}, skillPoints: 0, harvests: 0, soldTotal: 0, harvestPointsGiven: 0, sellPointsGiven: 0, selectedCrop: "carrot", savedAt: 1, player: { x: 100, y: 100, facing: 1 }, carry: {} });
{ const m = g.loadGame(); ok(m.hens === 0 && m.inventory.egg === 2, "v9 kaydı v10'a taşındı, yumurta korunur"); }
store[g.CONFIG.saveKey] = JSON.stringify({ version: 8, money: 5, plots: [null], inventory: {}, seasonClock: 0, farmers: 0, farmerClock: 0, crafted: {}, hold: {}, skills: {}, skillPoints: 0, harvests: 0, soldTotal: 0, harvestPointsGiven: 0, sellPointsGiven: 0, selectedCrop: "carrot", savedAt: 1, player: { x: 100, y: 100, facing: 1 }, carry: {} });
{ const m = g.loadGame(); ok(m.helpers && m.helpers.seller === 0, "v8 kaydı v9'a taşındı"); }
store[g.CONFIG.saveKey] = JSON.stringify({ version: 7, money: 5, plots: [null], inventory: {}, seasonClock: 0, farmers: 0, farmerClock: 0, crafted: {}, hold: {}, skills: { g1: true, g2: true, h1: true, zz: true }, skillPoints: 3, harvests: 0, soldTotal: 0, harvestPointsGiven: 0, sellPointsGiven: 0, selectedCrop: "carrot", savedAt: 1, player: { x: 100, y: 100, facing: 1 }, carry: {} });
{ const m = g.loadGame(); eq(Object.keys(m.skills).length, 0, "v7 -> v8: eski yetenekler sıfırlanır"); eq(m.skillPoints, 3 + 1 + 2 + 1, "v7 -> v8: harcanan puanlar iade (bilinmeyen sayılmaz)"); }
eq(g.harvestPoints(7), 0, "7 hasat 0 puan"); eq(g.harvestPoints(8), 1, "8 hasat 1 puan"); eq(g.harvestPoints(20), 2, "20 hasat 2 puan");

// K56: nadir balık, yem, balık tarifleri ve siparişleri
{
  const s = g.newState(); s.seasonClock = 0; // ilkbahar
  const ids = (st) => g.FISHING.fish.filter((f) => g.fishEligible(st, f)).map((f) => f.id);
  ok(ids(s).includes("perch") && !ids(s).includes("pike") && !ids(s).includes("salmon") && !ids(s).includes("eel") && !ids(s).includes("koi"), "ilkbahar, yem 0: yalnızca levrek nadir çıkar");
  s.weather = { type: "rain", left: 30 }; ok(ids(s).includes("eel"), "yağmurda yılan balığı çıkar"); s.weather = { type: "drought", left: 30 }; ok(!ids(s).includes("eel"), "kuraklıkta yılan balığı çıkmaz");
  const summer = g.newState(); summer.seasonClock = 180; summer.bait = 2; ok(ids(summer).includes("koi") && ids(summer).includes("salmon") === false, "yaz + yem 2: koi çıkar, somon (sonbahar) çıkmaz");
  const autumn = g.newState(); autumn.seasonClock = 300; ok(g.currentSeason(autumn).id === "autumn" && ids(autumn).includes("pike") && !ids(autumn).includes("salmon"), "sonbahar yem 0: turna var, somon yem 1 ister"); autumn.bait = 1; ok(ids(autumn).includes("salmon"), "yem 1: somon çıkar");
  // yem nadir balık oranını artırır
  const rate = (bait) => { const st = g.newState(); st.bait = bait; st.seasonClock = 0; let n = 0, r = 12345; const rng = () => ((r = (r * 1664525 + 1013904223) % 4294967296) / 4294967296); for (let i = 0; i < 4000; i++) { const id = g.pickFish(rng, 0, st); if (g.FISHING.fish.find((f) => f.id === id).rare) n++; } return n / 4000; };
  ok(rate(3) > rate(0) * 1.6, `yem seviyesi nadir balık oranını artırır (${rate(0).toFixed(2)} -> ${rate(3).toFixed(2)})`);
  // satın alma
  const b = g.newState(); b.money = g.FISHING.bait[1].cost - 1; eq(g.buyBait(b), false, "para yetmezse yem alınmaz"); b.money += 1; eq(g.buyBait(b), true, "yem alınır"); eq(b.bait, 1, "yem seviyesi 1"); eq(b.money, 0, "yem parası düşer");
  b.money = 1e12; g.buyBait(b); g.buyBait(b); eq(b.bait, g.FISHING.bait.length - 1, "yem en üst seviyeye çıkar"); eq(g.baitCost(b), null, "en üst seviyede fiyat yok"); eq(g.buyBait(b), false, "en üst seviyeden sonra alınmaz");
  // tutulan balık sayaçları, satış değeri, koleksiyon
  const c = g.newState(); c.soldTotal = 1e6; g.catchFish(c, "perch"); g.catchFish(c, "perch"); eq(c.caught.perch, 2, "tutulan balık sayılır"); eq(c.stats.fish, 2, "balık sayacı");
  ok(g.itemInfo("koi") && g.itemPrice(c, "koi") > g.RARE_FISH.koi.sellPrice * 5, "nadir balık fiyatı satış toplamıyla ölçeklenir"); ok(g.sellAll(c) > 0 && !c.inventory.perch, "nadir balık satılır");
  // başarımlar
  const a = g.newState(); eq(g.ACHIEVEMENTS.find((x) => x.id === "rarefish1").check(a), false, "nadir av: yok"); g.catchFish(a, "pike"); eq(g.ACHIEVEMENTS.find((x) => x.id === "rarefish1").check(a), true, "nadir av"); for (const f of g.FISHING.fish) if (f.rare) g.catchFish(a, f.id); eq(g.ACHIEVEMENTS.find((x) => x.id === "rarefish").check(a), true, "göletin sırrı"); a.bait = 3; eq(g.ACHIEVEMENTS.find((x) => x.id === "bait3").check(a), true, "yem ustası");
  // tarifler
  const r = g.newState(); r.inventory = { sardine: 8, carp: 3, potato: 2, trout: 2, salmon: 1 }; const soup = g.RECIPES.find((x) => x.output === "fish_soup"), smoked = g.RECIPES.find((x) => x.output === "smoked_fish");
  ok(g.canCraft(r, soup) && g.craft(r, soup) && r.inventory.fish_soup === 1, "balık çorbası yapılır"); ok(g.canCraft(r, smoked) && g.craft(r, smoked) && r.inventory.smoked_fish === 1, "füme balık yapılır");
  // kayıt gidiş-dönüş ve doğuşta kalır
  const sv = g.newState(); sv.bait = 2; sv.caught = { perch: 3, yok: 5 }; store[g.CONFIG.saveKey] = JSON.stringify(sv); const lo = g.loadGame(); eq(lo.bait, 2, "yem seviyesi kayıttan döner"); eq(lo.caught.perch, 3, "tutulan balık kayıttan döner"); eq(lo.caught.yok, undefined, "bilinmeyen balık atılır");
  const rb = g.newState(); rb.bait = 3; rb.caught = { koi: 1 }; rb.plots = new Array(g.EXPANSION.maxPlots).fill(null); rb.soldTotal = g.rebirthMinSold(rb) + 1e6; g.rebirth(rb); eq(rb.bait, 3, "doğuşta yem seviyesi kalır"); eq(rb.caught.koi, 1, "doğuşta tutulan balıklar kalır");
  // siparişler
  const o = g.newState(); o.soldTotal = 5e5; o.stats.fish = 10; let fishOrders = 0; let sd2 = 777; const rnd2 = () => (sd2 = (sd2 * 1664525 + 1013904223) % 4294967296) / 4294967296; for (let i = 0; i < 400; i++) { const od = g.newOrder(o, rnd2, []); if (Object.keys(od.items).some((id) => g.FISHING.fish.some((f) => f.id === id))) fishOrders++; }
  ok(fishOrders > 10 && fishOrders < 120, `balık siparişleri çıkar (400 siparişte ${fishOrders})`);
  const no = g.newState(); no.soldTotal = 5e5; let none = 0; for (let i = 0; i < 200; i++) { const od = g.newOrder(no, rnd2, []); if (Object.keys(od.items).some((id) => g.FISHING.fish.some((f) => f.id === id))) none++; } eq(none, 0, "balık tutmamış oyuncuya balık siparişi çıkmaz");
}

// K65: kayıt güvenliği (saat geri alma, 30 gün çevrimdışı, ikinci sekme, depolama dolu, otomatik yedek)
{
  const realNow = Date.now, key = g.CONFIG.saveKey;
  let clock = realNow.call(Date); Date.now = () => clock;
  try {
    // saat geri alındı: çevrimdışı kazanç yok, negatif süre yok
    const b = g.newState(); b.helpers.seller = 1; b.savedAt = clock + 3600 * 1000; b.plots[0] = { crop: "carrot", growth: 0.5 };
    ok(g.clockWentBack(b, clock), "saat geri alındı fark edilir"); eq(g.simulateOffline(b, clock), null, "saat geri: çevrimdışı kazanç yok"); eq(b.plots[0].growth, 0.5, "saat geri: durum değişmez");
    ok(!g.clockWentBack(Object.assign(g.newState(), { savedAt: clock + 30000 }), clock), "yarım dakikalık sapma geri alma sayılmaz");
    // 30 gün ileri: tavan uygulanır, sayılar sonlu, hızlı
    const f = g.newState(); f.helpers.seller = 1; f.helpers.planter = 1; f.farmers = 2; f.savedAt = clock - 30 * 86400 * 1000; f.plots[0] = { crop: "carrot", growth: 0 };
    const t0 = realNow.call(Date), r = g.simulateOffline(f, clock), took = realNow.call(Date) - t0;
    ok(r && r.seconds <= g.offlineCap(f) + 1 && r.seconds >= g.offlineCap(f) - 1 && r.cap === g.offlineCap(f), `30 gün çevrimdışı tavana kısılır (${r && Math.round(r.seconds)} sn)`); ok(finiteDeep(f) === null && finiteDeep(r) === null, "30 gün sonrası sayılar sonlu"); ok(took < 3000, `30 gün çevrimdışı hızlı oynar (${took} ms)`);
    // ikinci sekme: kilit başkasındaysa kayıt yazılmaz, süresi dolunca ya da devralınca yazılır
    delete store[key]; delete store[key + "-tab"]; delete store[key + "-bak1"]; delete store[key + "-bak2"];
    const a = g.newState(); a.money = 111; ok(g.saveGame(a) && JSON.parse(store[key]).money === 111, "tek sekme: kayıt yazılır"); g.tabRelease(); ok(!(key + "-tab" in store), "sekme kapanınca kilit bırakılır");
    store[key + "-tab"] = JSON.stringify({ id: "baska", at: clock - 1000 }); a.money = 222;
    eq(g.saveGame(a), false, "ikinci sekme: kayıt yazılmaz"); ok(g.saveStatus.readOnly && JSON.parse(store[key]).money === 111, "ikinci sekme: mevcut kayıt ezilmez");
    store[key + "-tab"] = JSON.stringify({ id: "baska", at: clock + 5000 }); eq(g.tabClaim(), false, "saati ilerideki kilit de taze sayılır");
    ok(g.tabClaim(true) && !g.saveStatus.readOnly, "devralma kilidi alır"); ok(g.saveGame(a) && JSON.parse(store[key]).money === 222, "devralındıktan sonra yazılır");
    store[key + "-tab"] = JSON.stringify({ id: "baska", at: clock - 60000 }); ok(g.tabClaim(), "süresi dolmuş kilit devralınır");
    // yazma hatası (depolama dolu): false döner, bayrak kalkar, yedekler feda edilip ana kayıt yine yazılır
    const realSet = global.localStorage.setItem; let limit = 1e9; const size = () => Object.keys(store).reduce((n, k) => n + k.length + store[k].length, 0);
    global.localStorage.setItem = (k, v) => { if (size() - (store[k] ? store[k].length + k.length : 0) + k.length + String(v).length > limit) throw new Error("QuotaExceededError"); store[k] = String(v); };
    const q = g.newState(); q.money = 333; limit = 10; eq(g.saveGame(q), false, "depolama dolu: saveGame false"); ok(g.saveStatus.failed, "depolama dolu: failed bayrağı"); ok(JSON.parse(store[key]).money === 222, "depolama dolu: eski kayıt bozulmaz");
    limit = 1e9; ok(g.saveGame(q) && !g.saveStatus.failed, "yer açılınca yazılır");
    store[key + "-bak1"] = store[key]; store[key + "-bak2"] = store[key]; const room = size() + 40; limit = room; q.money = 444; ok(g.saveGame(q) && JSON.parse(store[key]).money === 444, "kota sınırında yedekler feda edilip ana kayıt yazılır"); ok(size() <= room, "kota sınırında toplam boyut sınırı aşmaz");
    global.localStorage.setItem = realSet;
    // otomatik yedek: en çok 5 dk'da bir, son iki kayıt; bozuk ana kayıtta yedekten yüklenir
    for (const k of [key, key + "-tab", key + "-bak1", key + "-bak2"]) delete store[k]; g.saveStatus.lastBackup = 0;
    const save = (money, dt) => { clock += dt; const x = g.newState(); x.money = money; g.saveGame(x); };
    save(1, 0); save(2, 10000); eq(JSON.parse(store[key + "-bak1"]).money, 1, "ilk yedek ikinci kayıtta alınır (önceki geçerli kayıt)"); save(3, 400000); eq(JSON.parse(store[key + "-bak1"]).money, 2, "bak1 bir önceki kayıt"); save(4, 400000);
    eq(JSON.parse(store[key + "-bak1"]).money, 3, "bak1 güncellenir"); eq(JSON.parse(store[key + "-bak2"]).money, 2, "bak2 eski bak1"); eq(g.backupCount(), 2, "iki yedek var");
    save(5, 20000); eq(JSON.parse(store[key + "-bak1"]).money, 3, "5 dk dolmadan yedek dönmez");
    store[key] = "{bozuk"; eq(g.loadGame().money, 3, "bozuk ana kayıt: bak1'den yüklenir"); eq(g.saveStatus.restored, "-bak1", "hangi yedek kullanıldı bildirilir");
    delete store[key]; eq(g.loadGame().money, 3, "ana kayıt yok: yedekten yüklenir"); store[key + "-bak1"] = "{bozuk"; eq(g.loadGame().money, 2, "bak1 de bozuk: bak2'den yüklenir");
    eq(g.restoreBackup(1).money, 2, "restoreBackup(1)"); g.resetGame(); ok(!(key + "-bak1" in store) && !(key + "-bak2" in store) && g.loadGame().money === g.CONFIG.startMoney, "sıfırlama yedekleri de siler");
    delete store[key + "-tab"];
  } finally { Date.now = realNow; }
}

// K58: başarımlar: >= 45, her birinin koşulu kanıtlanır, ödül bir kez verilir, gizliler kazanılana kadar saklı
{
  g.CONFIG.mineEnabled = true; // maden başarımları da kanıtlansın (kapalıyken görünmez: aşağıda ayrıca denetlenir)
  const A = g.ACHIEVEMENTS, many = (n) => 1e12;
  ok(A.length >= 45, `en az 45 başarım (${A.length})`); eq(new Set(A.map((a) => a.id)).size, A.length, "başarım id'leri tekil"); ok(A.filter((a) => a.hidden).length >= 3, "en az 3 gizli başarım"); ok(A.every((a) => a.reward >= 1 && typeof a.name === "string" && a.name.length <= 20), "ödül >= 1 ve ad <= 20 karakter");
  const fishAll = () => Object.fromEntries(g.FISHING.fish.map((f) => [f.id, 1]));
  const proof = {
    harvest1: (s) => { s.harvests = 1; }, harvest100: (s) => { s.harvests = 100; }, harvest1000: (s) => { s.harvests = 1000; }, harvest10k: (s) => { s.harvests = 1e4; }, harvest100k: (s) => { s.harvests = 1e5; },
    sell1k: (s) => { s.soldTotal = 1e3; }, sell100k: (s) => { s.soldTotal = 1e5; }, sell1m: (s) => { s.soldTotal = 1e6; }, sell100m: (s) => { s.soldTotal = 1e8; }, sell10b: (s) => { s.soldTotal = 1e10; },
    farmers3: (s) => { s.farmers = 3; }, farmers6: (s) => { s.farmers = 6; }, plots12: (s) => { while (s.plots.length < 12) s.plots.push(null); }, plots16: (s) => { while (s.plots.length < 16) s.plots.push(null); },
    helpers4: (s) => { s.farmers = 1; s.helpers.seller = 1; s.helpers.planter = 1; s.helpers.fisher = 1; },
    egg1: (s) => { s.stats.eggs = 1; }, egg100: (s) => { s.stats.eggs = 100; }, egg1000: (s) => { s.stats.eggs = 1000; }, egg5000: (s) => { s.stats.eggs = 5000; }, hens6: (s) => { s.hens = g.COOP.maxHens; },
    barn: (s) => { s.barn = true; }, cows4: (s) => { s.cows = g.BARN.maxCows; }, milk100: (s) => { s.stats.milk = 100; }, milk1000: (s) => { s.stats.milk = 1000; }, milk5000: (s) => { s.stats.milk = 5000; }, cheese100: (s) => { s.crafted.cheese = 100; }, cheese1000: (s) => { s.crafted.cheese = 1000; }, sheepfull: (s) => { s.sheep = g.PEN.max; }, wool100: (s) => { s.stats.wool = 100; }, wool1000: (s) => { s.stats.wool = 1000; }, wool5000: (s) => { s.stats.wool = 5000; }, honey500: (s) => { s.stats.honey = 500; }, honey5000: (s) => { s.stats.honey = 5000; }, hives3: (s) => { s.hives = g.HIVE.max; }, tools20: (s) => { s.village.tool = 20; }, orefull: (s) => { s.village.ore = g.VILLAGE.cap; }, friend5: (s) => { s.village.friend[g.PAZAR.villages[0][0]] = g.PAZAR.friendEvery * g.PAZAR.friendMax; }, cheese10: (s) => { s.crafted.cheese = 10; },
    orchard1: (s) => { s.orchard[0] = { age: 0, clock: 0 }; }, fruit100: (s) => { s.stats.fruit = 100; }, fruit1000: (s) => { s.stats.fruit = 1000; }, fruit5000: (s) => { s.stats.fruit = 5000; }, orchard4: (s) => { s.orchard = s.orchard.map(() => ({ age: 0, clock: 0 })); },
    fish1: (s) => { s.stats.fish = 1; }, fish100: (s) => { s.stats.fish = 100; }, fish1000: (s) => { s.stats.fish = 1000; }, goldfish: (s) => { s.stats.goldenFish = 1; },
    rarefish1: (s) => { s.caught.perch = 1; }, rarefish: (s) => { for (const f of g.FISHING.fish) if (f.rare) s.caught[f.id] = 1; }, bait3: (s) => { s.bait = g.FISHING.bait.length - 1; }, allfish: (s) => { s.caught = fishAll(); },
    golden1: (s) => { s.stats.golden = 1; }, golden10: (s) => { s.stats.golden = 10; }, golden100: (s) => { s.stats.golden = 100; },
    orders10: (s) => { s.stats.orders = 10; }, orders100: (s) => { s.stats.orders = 100; }, orders1000: (s) => { s.stats.orders = 1000; },
    quests10: (s) => { s.stats.quests = 10; }, quests100: (s) => { s.stats.quests = 100; }, festival1: (s) => { s.stats.festivals = 1; }, festival10: (s) => { s.stats.festivals = 10; },
    recipes5: (s) => { g.EVOLVED_ORDER.slice(0, 5).forEach((id) => { s.crafted[id] = 1; }); }, recipes10: (s) => { g.EVOLVED_ORDER.slice(0, 10).forEach((id) => { s.crafted[id] = 1; }); }, wine: (s) => { s.crafted.wine = 1; }, recipes: (s) => { g.EVOLVED_ORDER.forEach((id) => { s.crafted[id] = 1; }); },
    rebirth1: (s) => { s.prestige.count = 1; }, rebirth5: (s) => { s.prestige.count = 5; }, rebirth10: (s) => { s.prestige.count = 10; }, greenhouse3: (s) => { s.greenhouse = 3; },
    kraken: (s) => { s.boss.session = 2; }, miser: (s) => { s.money = 1e6; }, seeds500: (s) => { s.prestige.seeds = 500; },
  };
  const missing = A.filter((a) => !proof[a.id]).map((a) => a.id); eq(missing.join(","), "", "her başarımın kanıtı var"); eq(Object.keys(proof).filter((id) => !A.some((a) => a.id === id)).join(","), "", "kanıtı olup başarımı olmayan yok");
  for (const a of A) {
    if (!proof[a.id]) continue;
    const s = g.newState(); ok(!a.check(s), `${a.id}: yeni oyunda yok`); proof[a.id](s); ok(a.check(s), `${a.id}: koşul sağlanınca kazanılır`);
    const sp = s.skillPoints, first = g.checkAchievements(s); ok(first.includes(a.name) && s.achievements[a.id] && s.skillPoints >= sp + a.reward, `${a.id}: ödül verilir`);
    const sp2 = s.skillPoints; g.checkAchievements(s); ok(!g.checkAchievements(s).includes(a.name) && s.skillPoints === sp2, `${a.id}: ödül çift verilmez`);
  }
  { const f = g.newState(); f.festivalClock = 0.5; eq(g.tickFestival(f, 1, () => 0.5), "start", "festival başlar"); eq(f.stats.festivals, 1, "festival sayacı artar"); }
  g.CONFIG.mineEnabled = false;
  // eski kayıtta kazanılmış başarım korunur ve yeniden ödüllenmez
  const old = g.newState(); old.achievements = { harvest1: true }; old.harvests = 5; old.skillPoints = 7; g.checkAchievements(old); eq(old.skillPoints, 7, "kazanılmış başarım yeniden ödül vermez");
  store[g.CONFIG.saveKey] = JSON.stringify(old); const lo = g.loadGame(); ok(lo.achievements.harvest1, "başarım kayıttan döner");
}

// --- T66: öğretici (6 adım, durumdan türer, kayıtta, eski kayıtlar bitmiş sayılır)
{
  const t = g.newState(); eq(t.tutorial.step, 0, "yeni oyunda öğretici 0. adımda"); ok(g.tutorialActive(t) === false || t.guide < g.GUIDE.length, "yeni oyunda öğretici etkin"); ok(g.tutorialActive(t), "öğretici yeni oyunda etkin");
  eq(g.tutorialTick(t), 0, "ekim yokken adım ilerlemez");
  t.plots[0] = { crop: "carrot", growth: 0 }; eq(g.tutorialTick(t), 1, "ekimle 1. adım biter"); eq(t.tutorial.step, 1, "2. adıma geçer");
  t.harvests = 1; t.soldTotal = 5; eq(g.tutorialTick(t), 2, "hasat ve satış ardışık adımları bitirir"); eq(t.tutorial.step, 3, "4. adım: çiftçi");
  t.farmers = 1; t.plots.push(null); t.stats.orders = 1; g.tutorialTick(t); ok(t.tutorial.done && !g.tutorialActive(t), "6 adım bitince öğretici kapanır");
  const u = g.newState(); g.tutorialSkip(u); ok(u.tutorial.done, "Atla öğreticiyi bitirir");
  const m = g.newState(); m.harvests = 9; m.soldTotal = 99; g.tutorialRestart(m); ok(m.tutorial.manual && m.tutorial.step === 0 && g.tutorialActive(m), "tekrarla elle kipte 0. adımdan başlar"); eq(g.tutorialTick(m), 0, "elle kipte koşullar adımı kendiliğinden ilerletmez"); g.tutorialNext(m); eq(m.tutorial.step, 1, "İleri adımı geçer");
  for (let i = 0; i < 6; i++) g.tutorialNext(m); ok(m.tutorial.done, "elle kipte son adımdan sonra biter");
  const d = g.newState(); d.guide = 99; ok(!g.tutorialActive(d), "rehber bitmişse (guide 99) öğretici çıkmaz");
  // kayıt gidiş-dönüş ve eski kayıt göçü
  const sv = g.newState(); sv.tutorial = { step: 3, done: false, manual: false }; store[g.CONFIG.saveKey] = JSON.stringify(sv); eq(g.loadGame().tutorial.step, 3, "öğretici adımı kayıttan döner");
  store[g.CONFIG.saveKey] = JSON.stringify({ version: 26, plots: [{ crop: "carrot", growth: 1 }, null], harvests: 4 }); { const o = g.loadGame(); ok(o.tutorial && o.tutorial.done, "v26 oyun (hasadı olan) öğreticiyi bitmiş sayar"); }
  store[g.CONFIG.saveKey] = JSON.stringify({ version: 26, plots: [null, null] }); { const o = g.loadGame(); ok(o.tutorial && !o.tutorial.done && o.tutorial.step === 0, "v26 boş oyun öğreticiye 0. adımdan başlar"); }
  store[g.CONFIG.saveKey] = JSON.stringify({ version: g.CONFIG.saveVersion, tutorial: { step: 99, done: "x", manual: 1 } }); { const o = g.loadGame(); ok(o.tutorial.step === 6 && o.tutorial.done === true && o.tutorial.manual === false, "bozuk öğretici alanı temizlenir"); }
  // yeniden doğuş öğreticiyi yeniden başlatmaz
  const rb = g.newState(); rb.tutorial = { step: 6, done: true, manual: false }; rb.plots = new Array(g.EXPANSION.maxPlots).fill(null); rb.soldTotal = g.rebirthMinSold(rb) + 1e6; g.rebirth(rb); ok(rb.tutorial.done, "doğuştan sonra öğretici tekrar çıkmaz");
}

// K59: gezgin tüccar
{
  const rng = () => { rng.s = (rng.s * 1664525 + 1013904223) % 4294967296; return rng.s / 4294967296; }; rng.s = 99;
  const rich = () => { const s = g.newState(); s.soldTotal = 2e6; s.helpers.seller = 0; s.inventory = { carrot: 40, tomato: 30, potato: 20, strawberry: 10, corn: 8, egg: 20, trout: 5 }; return s; };
  // gelme: minSold'dan önce gelmez, sonra aralıkta gelir, stay sn kalır, gidince yeni aralık kurulur
  const poor = g.newState(); poor.traderClock = 0; eq(g.tickTrader(poor, 1, rng), null, "minSold altında tüccar gelmez"); eq(poor.trader, null, "tüccar yok");
  const s = rich(); s.traderClock = 5; eq(g.tickTrader(s, 4, rng), null, "sayaç dolmadan gelmez"); eq(g.tickTrader(s, 2, rng), "arrive", "sayaç dolunca tüccar gelir"); ok(s.trader && s.trader.left === g.TRADER.stay, "tüccar stay süresi kadar kalır");
  { const nn = s.trader.offers.filter((o) => o.type !== "seed").length; ok(nn >= g.TRADER.offers[0] && nn <= g.TRADER.offers[1], `2-3 teklif (${nn})`); }
  eq(g.tickTrader(s, 100, rng), null, "kalırken olay yok"); eq(s.trader.left, g.TRADER.stay - 100, "süre azalır"); eq(g.tickTrader(s, g.TRADER.stay, rng), "leave", "süre dolunca gider"); eq(s.trader, null, "tüccar gitti"); ok(s.traderClock >= g.TRADER.minGap && s.traderClock <= g.TRADER.maxGap, `sonraki gelişe ${Math.round(s.traderClock)} sn (20-40 dk)`);
  // teklifler: geçerli ürün, adil değer
  let types = new Set(), bad = 0;
  for (let n = 0; n < 60; n++) {
    const t = rich(); t.soldTotal = [2e5, 2e6, 5e7][n % 3]; const offers = g.newTraderOffers(t, rng);
    for (const o of offers) {
      types.add(o.type); const gv = Object.keys(o.give).reduce((a, id) => a + o.give[id] * g.itemPrice(t, id) * g.sellMult(t), 0);
      if (!Object.keys(o.give).every((id) => g.itemInfo(id) && o.give[id] >= 1) || o.done) bad++;
      if (o.type === "swap") { const pv = Object.keys(o.get).reduce((a, id) => a + o.get[id] * g.itemPrice(t, id) * g.sellMult(t), 0); if (!(pv >= gv * 0.5 && pv <= gv * 1.45)) bad++; }
      if (o.type === "buy") { if (!(o.pay >= gv * 1.7)) bad++; }
      if (o.type === "recipe") { const rec = g.RECIPES.find((r) => r.output === Object.keys(o.get)[0]); if (!rec || t.crafted[rec.output] || !Object.keys(rec.inputs).every((m) => o.give[m] >= 1 && o.give[m] <= rec.inputs[m])) bad++; }
    }
  }
  eq(bad, 0, "tüm teklifler geçerli ve adil"); ok(types.has("swap") && types.has("buy") && types.has("recipe"), `üç teklif türü de çıkar (${[...types]})`);
  // kabul: takas, satın alma, tarif; yetersiz stok ve ikinci kabul reddedilir
  const t = rich(); t.trader = { left: 100, offers: [{ type: "swap", give: { carrot: 10 }, get: { perch: 2 }, pay: 0, done: false }, { type: "buy", give: { tomato: 5 }, get: {}, pay: 500, done: false }, { type: "recipe", give: { cabbage: 2 }, get: { pickle: 1 }, pay: 0, done: false }, { type: "swap", give: { carrot: 999 }, get: { koi: 1 }, pay: 0, done: false }] };
  ok(g.canAcceptOffer(t, 0) && g.acceptOffer(t, 0), "takas kabul edilir"); eq(t.inventory.carrot, 30, "takas: verilen düşer"); eq(t.inventory.perch, 2, "takas: alınan girer"); eq(g.acceptOffer(t, 0), false, "aynı teklif ikinci kez kabul edilmez");
  const m0 = t.money; ok(g.acceptOffer(t, 1), "satın alma kabul edilir"); eq(t.money, m0 + 500, "satın alma: para yatar"); eq(t.inventory.tomato, 25, "satın alma: ürün düşer");
  eq(g.acceptOffer(t, 2), false, "stok yoksa kabul edilmez"); t.inventory.cabbage = 2; ok(g.acceptOffer(t, 2) && t.inventory.pickle === 1 && t.crafted.pickle === 1 && !t.inventory.cabbage, "tek seferlik tarif: ürün + koleksiyon");
  eq(g.acceptOffer(t, 3), false, "yetersiz stokla takas olmaz"); eq(t.stats.trades, 3, "takas sayacı"); eq(g.acceptOffer(t, 9), false, "olmayan teklif reddedilir");
  const none = g.newState(); eq(g.acceptOffer(none, 0), false, "tüccar yokken kabul edilmez");
  // takas talebi: eksik stok talep edilir, Koordinatör satmaz, tamamlanınca takas otomatik; iptal ve tüccar gidişi
  { const q = rich(); q.helpers.coord = 1; q.inventory = { carrot: 3 }; q.trader = { left: 100, offers: [{ type: "swap", give: { carrot: 10 }, get: { perch: 2 }, pay: 0, done: false }] };
    ok(g.canRequestOffer(q, 0) && g.toggleRequest(q, 0) && g.offerRequested(q, 0), "eksik takas talep edilir");
    eq(g.coordPlan(q).reserve.carrot, 3, "talep: eldeki ürün ayrılır (satılmaz)"); eq(g.coordPlan(q).grow.carrot, 7, "talep: eksik miktar ekilecek");
    ok(g.toggleRequest(q, 0) && !g.offerRequested(q, 0) && !g.coordPlan(q).reserve.carrot, "talep iptal edilir, ürün serbest kalır");
    g.toggleRequest(q, 0); q.inventory.carrot = 10;
    ok(g.canAcceptOffer(q, 0), "miktar tamamlandı"); q.helpers.coord = 0; ok(!g.offerRequested(q, 0), "Koordinatör yoksa talep işlemez");
    const n = g.newState(); n.inventory = { carrot: 1 }; n.trader = { left: 100, offers: [{ type: "swap", give: { carrot: 10 }, get: { perch: 2 }, pay: 0, done: false }] }; ok(!g.canRequestOffer(n, 0), "Koordinatör yokken talep edilemez");
  }
  // K77: tohum teklifi (doğuşla açılmamış ekin), adetli alım, prim
  { const q = g.newState(); q.soldTotal = 2e6; const off = g.newTraderOffers(q, rng), sd = off.find((o) => o.type === "seed");
    ok(sd && g.CROPS[sd.crop].unlockRebirth && g.cropRebirthLocked(q, sd.crop), `tohum teklifi doğuşla açılmamış ekinden (${sd && sd.crop})`);
    ok(sd.unit > g.CROPS[sd.crop].seedCost && sd.stock >= g.TRADER.seedStock[0] && sd.stock <= g.TRADER.seedStock[1], "tohum birim fiyatı normalden pahalı, stok aralıkta");
    q.trader = { left: 100, offers: off }; const i = off.indexOf(sd); eq(g.canAcceptOffer(q, i), false, "tohum teklifi takas olarak kabul edilmez");
    q.money = sd.unit * 3 + 5; eq(g.maxSeedBuy(q, i), 3, "para kadar adet"); eq(g.buySeeds(q, i, 0), false, "0 adet olmaz"); eq(g.buySeeds(q, i, 4), false, "parasız adet olmaz");
    ok(g.buySeeds(q, i, 3), "3 adet alınır"); eq(q.seedBag[sd.crop], 3, "tohum çantaya girer"); eq(q.money, 5, "para düşer");
    ok(g.cropUnlocked(q, sd.crop), "tohum varken ürün seçilebilir"); const p0 = g.itemPrice(q, sd.crop), base = g.CROPS[sd.crop].sellPrice;
    ok(g.seedPremium(q, sd.crop) === g.TRADER.seedPremium && g.itemPrice(q, "carrot") > 0, "kilitli ekin primli");
    q.prestige.count = g.CROPS[sd.crop].unlockRebirth; eq(g.seedPremium(q, sd.crop), 1, "doğuşla açılınca prim biter"); q.prestige.count = 0;
    q.selectedCrop = sd.crop; q.plots = [null, null, null, null]; q.money = 0;
    const season = g.CROPS[sd.crop].plantSeasons; q.seasonClock = 0;
    for (let k = 0; k < 4 && !g.canPlant(q, sd.crop); k++) q.seasonClock += g.CONFIG.seasonSeconds;
    ok(g.plantPlot(q, 0), "parasız tohumla ekilir"); eq(q.seedBag[sd.crop], 2, "ekim tohum harcar"); eq(q.money, 0, "ekim para harcamaz");
    g.plantPlot(q, 1); g.plantPlot(q, 2); eq(q.seedBag[sd.crop], undefined, "tohum biter"); eq(g.cropUnlocked(q, sd.crop), false, "tohum bitince yeniden kilitli");
    const q2 = g.newState(); q2.seedBag = { lavender: 4, carrot: 9, junk: 3 }; q2.trader = { left: 50, offers: [{ type: "seed", crop: "lavender", unit: 7500, stock: 5, give: {}, get: {}, pay: 0, done: false }, { type: "seed", crop: "carrot", unit: 3, stock: 5 }] };
    g.saveGame(q2); const l = g.loadGame(); eq(l.seedBag.lavender, 4, "tohum kaydı korunur"); ok(!l.seedBag.carrot && !l.seedBag.junk, "geçersiz tohum atılır"); eq(l.trader.offers.length, 1, "geçersiz tohum teklifi atılır"); eq(l.trader.offers[0].stock, 5, "teklif stoğu korunur"); }
  // çevrimdışı: gelmez, süre ve sayaç ilerlemez
  const o = rich(); o.traderClock = 10; o.savedAt = 1000; g.simulateOffline(o, 1000 + 3600 * 1000); eq(o.trader, null, "çevrimdışıyken tüccar gelmez"); eq(o.traderClock, 10, "çevrimdışıyken sayaç ilerlemez");
  const o2 = rich(); o2.trader = { left: 120, offers: [{ type: "buy", give: { carrot: 2 }, get: {}, pay: 10, done: false }] }; o2.savedAt = 1000; g.simulateOffline(o2, 1000 + 3600 * 1000); eq(o2.trader.left, 120, "çevrimdışıyken tüccar süresi azalmaz");
  // kayıt: gidiş-dönüş ve bozuk veri
  const sv = rich(); sv.trader = { left: 90, offers: [{ type: "swap", give: { carrot: 5 }, get: { perch: 1 }, pay: 0, done: true }, { type: "buy", give: { tomato: 3 }, get: {}, pay: 77, done: false }] }; store[g.CONFIG.saveKey] = JSON.stringify(sv); const lo = g.loadGame();
  ok(lo.trader && lo.trader.left === 90 && lo.trader.offers.length === 2 && lo.trader.offers[0].done === true && lo.trader.offers[1].pay === 77, "tüccar kayıttan döner");
  const junk = rich(); junk.trader = { left: 50, offers: [{ type: "x", give: { carrot: 1 }, get: {} }, { type: "swap", give: { yok: 5 }, get: { perch: 1 } }, { type: "swap", give: { carrot: -3 }, get: { perch: 1 } }, { type: "buy", give: { carrot: 2 }, pay: "abc" }, null, 7] }; store[g.CONFIG.saveKey] = JSON.stringify(junk); const lj = g.loadGame();
  ok(lj.trader && lj.trader.offers.length === 1 && lj.trader.offers[0].type === "buy" && lj.trader.offers[0].pay === 0, "bozuk teklifler atılır"); junk.trader = { left: "x", offers: "y" }; store[g.CONFIG.saveKey] = JSON.stringify(junk); eq(g.loadGame().trader, null, "bozuk tüccar alanı null olur");
  const rb = rich(); rb.trader = { left: 50, offers: [{ type: "buy", give: { carrot: 2 }, get: {}, pay: 5, done: false }] }; rb.plots = new Array(g.EXPANSION.maxPlots).fill(null); rb.soldTotal = g.rebirthMinSold(rb) + 1e6; g.rebirth(rb); eq(rb.trader, null, "doğuşta tüccar gider");
}

// K60: yeniden doğuşa bağlı ürünler ve tarifler
{
  const late = [["lavender", 2, "summer"], ["saffron", 4, "autumn"], ["dragonfruit", 6, "summer"]], seasonClock = { spring: 1, summer: 121, autumn: 241, winter: 361 };
  for (const [id, need, season] of late) {
    ok(g.CROPS[id].unlockRebirth === need && g.CROP_ORDER.includes(id), `${id}: ${need}. doğuşta açılır`);
    for (let n = 0; n <= 7; n++) { const st = g.newState(); st.seasonClock = seasonClock[season]; st.prestige.count = n; st.money = 1e9; eq(g.cropUnlocked(st, id), n >= need, `${id}: doğuş ${n} -> ${n >= need ? "açık" : "kilitli"}`); eq(g.canPlant(st, id), n >= need, `${id}: canPlant doğuş ${n}`); }
    const st = g.newState(); st.seasonClock = seasonClock[season]; st.money = 1e9; st.selectedCrop = id; ok(/doğuştan sonra açılır/.test(g.plantBlockReason(st, 0)), `${id}: kilitliyken engel nedeni doğuş`); eq(g.plantPlot(st, 0), false, `${id}: kilitliyken ekilmez`);
    st.prestige.count = need; ok(g.plantPlot(st, 0), `${id}: açılınca ekilir`);
    ok(g.CROPS[id].sellPrice > g.CROPS.apple.sellPrice && g.CROPS[id].sellPrice / g.CROPS[id].seedCost >= 2.5, `${id}: elmadan değerli ve kârlı`);
  }
  // yeni ürünler en pahalıdan başlayarak yardımcı/en kârlı seçimine girer (kilit açıksa), kilitliyken girmez
  { const st = g.newState(); st.seasonClock = 121; st.money = 1e12; ok(g.bestCrop(st) !== "lavender", "kilitliyken en kârlı seçim lavanta olmaz"); st.prestige.count = 2; ok(g.bestCrop(st) === "lavender", "açılınca en kârlı seçim lavanta (yaz)"); }
  // doğuş sayacı kalır: iki doğuştan sonra lavanta açık
  { const st = g.newState(); st.plots = new Array(g.EXPANSION.maxPlots).fill(null); for (let i = 0; i < 2; i++) { st.soldTotal = g.rebirthMinSold(st) + st.soldTotal + 1e6; st.prestige.soldAtLast = st.prestige.soldAtLast; g.rebirth(st); st.plots = new Array(g.EXPANSION.maxPlots).fill(null); } eq(st.prestige.count, 2, "iki doğuş"); ok(g.cropUnlocked(st, "lavender") && !g.cropUnlocked(st, "saffron"), "iki doğuştan sonra yalnızca lavanta açık"); }
  // eski kayıt doğuş sayısına göre doğru açar
  { const old = g.newState(); old.prestige = { seeds: 50, count: 4, soldAtLast: 0, base: 50 }; store[g.CONFIG.saveKey] = JSON.stringify(old); const lo = g.loadGame(); ok(g.cropUnlocked(lo, "lavender") && g.cropUnlocked(lo, "saffron") && !g.cropUnlocked(lo, "dragonfruit"), "kayıttan yüklenen 4 doğuş: lavanta ve safran açık, ejder meyvesi kilitli"); }
  // tarifler
  const newRecipes = ["lavender_tea", "saffron_rice", "lavender_wine", "royal_banquet", "dragon_sorbet"]; ok(newRecipes.every((id) => g.RECIPES.some((r) => r.output === id) && g.EVOLVED[id]), "en az 4 yeni tarif (5)");
  ok(newRecipes.every((id) => g.RECIPES.find((r) => r.output === id && Object.keys(r.inputs).some((m) => g.CROPS[m] && g.CROPS[m].unlockRebirth || ["wine", "feast", "melon_juice"].includes(m)))), "yeni tarifler doğuş ürünlerini kullanır");
  // siparişler: kilitliyken yeni ürün istenmez, açılınca istenir
  const cnt = (cntRebirth) => { const st = g.newState(); st.soldTotal = 1e9; st.prestige.count = cntRebirth; let hit = 0, r = 4242; const rng = () => ((r = (r * 1664525 + 1013904223) % 4294967296) / 4294967296); for (let i = 0; i < 400; i++) if (Object.keys(g.newOrder(st, rng, []).items).some((id) => g.CROPS[id] && g.CROPS[id].unlockRebirth || ["lavender_tea", "saffron_rice", "lavender_wine", "royal_banquet", "dragon_sorbet"].includes(id))) hit++; return hit; };
  eq(cnt(0), 0, "kilitliyken doğuş ürünleri siparişte çıkmaz"); ok(cnt(7) > 10, `tüm doğuşlar açıkken siparişte çıkar (${cnt(7)}/400)`); ok(cnt(2) > 0 && cnt(2) < cnt(7) + 40, `2 doğuşta yalnızca lavanta ürünleri (${cnt(2)}/400)`);
}

// K74: arz-talep dengesi
{
  const s = g.newState(); s.soldTotal = 1e5;
  eq(g.satFactor(s, "corn"), 1, "taze piyasada fiyat çarpanı 1");
  const cap = Math.max(g.SUPPLY.minPlots, s.plots.length) * (60 / g.CROPS.corn.growSeconds) * g.SUPPLY.minutes;
  s.inventory.corn = cap * 3; const fresh = g.itemPrice(s, "corn") * g.sellMult(s) * cap * 3, got = g.sellAll(s);
  ok(got < fresh * 0.75, "kapasitenin 3 katını bir seferde satmak ortalama fiyatı belirgin düşürür (" + (got / fresh).toFixed(2) + ")");
  ok(g.satFactor(s, "corn") < 0.5 && g.satFactor(s, "corn") >= g.SUPPLY.floor - 1e-9, "satıştan sonra çarpan düşük ama tabanın altında değil (" + g.satFactor(s, "corn").toFixed(2) + ")");
  s.inventory.corn = 10; ok(g.inventoryValue(s) < 10 * g.itemPrice(s, "corn") * g.sellMult(s) * 0.7, "doygun üründe eldeki stok değeri düşük");
  g.advance(s, g.SUPPLY.tau); ok(g.satFactor(s, "corn") > 0.5, "bir zaman sabiti sonra toparlanma başlar (" + g.satFactor(s, "corn").toFixed(2) + ")");
  g.advance(s, g.SUPPLY.tau * 12); eq(g.satFactor(s, "corn"), 1, "tam toparlanma");
  const capOf = (id) => Math.max(g.SUPPLY.minPlots, 9) * (60 / g.CROPS[id].growSeconds) * g.SUPPLY.minutes;
  const a = g.newState(), b = g.newState(); a.soldTotal = b.soldTotal = 1e5;
  const q = cap; a.inventory.corn = q * 2; b.inventory.corn = q; b.inventory.pumpkin = Math.round(capOf("pumpkin"));
  const ta = g.inventoryValue(a) / (q * 2 * g.itemPrice(a, "corn") * g.sellMult(a)), tb = (g.saleValue(b, "corn", q) + g.saleValue(b, "pumpkin", b.inventory.pumpkin)) / (g.sellMult(b) * (q * g.itemPrice(b, "corn") + b.inventory.pumpkin * g.itemPrice(b, "pumpkin")));
  ok(tb > ta * 1.1, "aynı adet iki ürüne bölününce birim başına en az %10 daha kârlı (" + ta.toFixed(2) + " < " + tb.toFixed(2) + ")");
  const c = g.newState(); c.soldTotal = 1e5; c.inventory.carrot = 50; g.sellItem(c, "carrot"); ok(Math.abs(g.satLoad(c, "carrot") - 50 / capOf("carrot")) < 1e-9, "sellItem doygunluğu artırır");
  const ev = g.newState(); ev.soldTotal = 1e5; ev.inventory.pickle = 3; g.sellAll(ev); ok(g.satLoad(ev, "pickle") > 0, "işlenmiş ürün satışı doygunluk üretir");
  const sv = g.newState(); sv.supply = { corn: 1.23456, ghost: 5, carrot: -4, potato: NaN }; store[g.CONFIG.saveKey] = JSON.stringify({ ...sv, version: g.CONFIG.saveVersion }); const ld = g.loadGame();
  eq(ld.supply.corn, 1.23, "doygunluk kayda yazılır/yüklenir"); ok(!("ghost" in ld.supply) && !("carrot" in ld.supply) && !("pumpkin" in ld.supply), "bozuk doygunluk girdileri atılır");
  const info = g.supplyInfo(ld, "corn"); ok(info.sat >= 0 && info.sat <= 1 && typeof info.label === "string" && info.mult > 0 && info.load > 0, "supplyInfo arayüz alanları");
  const rb = g.newState(); rb.plots = new Array(16).fill(null); rb.soldTotal = 1e9; rb.supply = { corn: 2 }; g.rebirth(rb); eq(Object.keys(rb.supply || {}).length, 0, "yeniden doğuşta doygunluk sıfırlanır");
}
// K62: hava olayları ve karşı önlemler
{
  const mk = (type) => { const x = g.newState(); x.weather = { type, left: 30 }; x.money = 1e6; return x; };
  for (const type of ["drought", "frost", "storm", "hail"]) {
    const t = g.WEATHER.types[type], def = t.defense; ok(t.mult < 1 && g.DEFENSES[def], `${type}: olumsuz ve önlemi var (${def})`);
    const x = mk(type), m0 = g.weatherMult(x); eq(m0, t.mult, `${type}: önlemsiz ceza tam`);
    ok(g.buyDefense(x, def), `${type}: önlem 1 alınır`); const m1 = g.weatherMult(x); ok(m1 > m0 && m1 < 1, `${type}: seviye 1 cezayı azaltır (${m0} -> ${m1.toFixed(2)})`);
    ok(g.buyDefense(x, def), `${type}: önlem 2 alınır`); eq(g.weatherMult(x), g.DEFENSE.readyBonus, `${type}: tam hazırlıkta bonus`);
    eq(g.buyDefense(x, def), false, `${type}: maksimumdan sonra alınmaz`); eq(g.defenseCost(x, def), Infinity, `${type}: maks maliyet sonsuz`);
  }
  eq(g.weatherMult(mk("rain")), 1.5, "yağmur etkilenmez"); eq(g.weatherMult(Object.assign(g.newState(), { weather: null })), 1, "olay yokken çarpan 1");
  const poor = g.newState(); poor.money = 10; eq(g.buyDefense(poor, "cover"), false, "parasız önlem alınmaz"); eq(poor.money, 10, "parasız alımda para değişmez");
  const gh = mk("frost"); gh.greenhouse = 3; const mg = g.weatherMult(gh); g.buyDefense(gh, "cover"); ok(g.weatherMult(gh) > mg, "sera ve önlem birlikte çalışır"); ok(g.weatherMult(gh) <= 1, "ceza hiçbir zaman bonus olmaz (tam hazırlık hariç)");
  // her tür çıkabilir, olay süresince ürün kaybolmaz
  const seen = new Set(); let calls = 0; const rng = (() => { let a = 1; return () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; })();
  for (let n = 0; n < 400; n++) { const w = g.newState(); w.farmers = 1; w.seasonClock = 5000 + (n % 4) * 100000; w.weatherClock = 0; const t = g.tickWeather(w, 1, rng); if (t) seen.add(t); calls++; }
  ok(["rain", "drought", "storm", "hail"].every((t) => seen.has(t)), `olay türleri çıkar (${[...seen]})`);
  const p = g.newState(); p.farmers = 0; p.plots = [{ crop: "carrot", growth: 0.5 }, null]; p.weather = { type: "hail", left: 30 }; for (let i = 0; i < 40; i++) g.advance(p, 1); ok(p.plots[0] === null || p.plots[0].crop === "carrot", "olay sırasında ekili ürün yok olmaz");
  const sv = g.newState(); sv.defenses = { cover: 2, scarecrow: 1, well: 9, junk: 3 }; g.saveGame(sv); const ld = g.loadGame(); ok(ld.defenses.cover === 2 && ld.defenses.scarecrow === 1 && ld.defenses.well === 2 && !ld.defenses.junk, "kayıt: önlemler korunur, sınırlanır");
  store[g.CONFIG.saveKey] = JSON.stringify({ ...JSON.parse(store[g.CONFIG.saveKey]), defenses: "x" }); eq(g.loadGame().defenses.cover, 0, "bozuk önlem verisi sıfırlanır");
  const rb = g.newState(); rb.plots = new Array(16).fill(null); rb.soldTotal = 2e6; rb.defenses.cover = 2; g.rebirth(rb); eq(rb.defenses.cover, 0, "yeniden doğuşta önlemler sıfırlanır");
}
// K61: istatistik ve rekorlar
{
  const x = g.newState(); x.plots = new Array(9).fill(null); x.farmers = 0;
  g.advance(x, 30); eq(Math.round(x.records.playTime), 30, "oyun süresi saniye saniye artar"); eq(Math.round(x.records.tourTime), 30, "tur süresi artar");
  x.plots[0] = { crop: "carrot", growth: 1 }; x.plots[1] = { crop: "carrot", growth: 1 }; g.harvestPlot(x, 0); g.harvestPlot(x, 1); eq(x.records.harvests.carrot, 2, "ürün başına hasat sayılır");
  x.inventory.carrot = 7; const got = g.sellAll(x); eq(x.records.bestSale, got, "en büyük tek satış kaydedilir"); x.inventory.carrot = 2; g.sellAll(x); eq(x.records.bestSale, got, "küçük satış rekoru düşürmez");
  const y = g.newState(); y.soldTotal = 0; y.records.winSold = 0; y.inventory.tomato = 30; y.settings.sellMin = 1; g.sellAll(y); g.advance(y, 61); ok(y.records.bestRate > 0, `en yüksek gelir/dk pencereyle ölçülür (${y.records.bestRate})`);
  const z = g.newState(); z.records.playTime = 100; z.savedAt = Date.now() - 600 * 1000; g.simulateOffline(z, Date.now()); ok(Math.abs(z.records.playTime - 700) < 3, "çevrimdışı süre de sayılır (" + Math.round(z.records.playTime) + ")");
  const r = g.newState(); r.plots = new Array(16).fill(null); r.soldTotal = 2e6; r.records.tourTime = 900; r.records.bestSale = 5; r.records.harvests.carrot = 9; g.rebirth(r);
  eq(r.records.bestTour, 900, "doğuşta en hızlı tur yazılır"); eq(r.records.tourTime, 0, "tur sayacı sıfırlanır"); eq(r.records.bestSale, 5, "rekorlar doğuşta kalır"); eq(r.records.harvests.carrot, 9, "hasat sayacı doğuşta kalır");
  r.records.tourTime = 1200; r.plots = new Array(16).fill(null); r.soldTotal = 5e8; g.rebirth(r); ok(r.records.bestTour === 900 || r.records.bestTour === 1200, "daha yavaş tur rekoru bozmaz (" + r.records.bestTour + ")");
  const sv = g.newState(); sv.records = { playTime: 77, tourTime: 5, bestTour: 600, bestRate: 123, bestSale: 4567, winT: 10, winSold: 3, harvests: { carrot: 4, junk: 9 } }; g.saveGame(sv); const ld = g.loadGame();
  ok(ld.records.playTime === 77 && ld.records.bestTour === 600 && ld.records.bestRate === 123 && ld.records.bestSale === 4567 && ld.records.harvests.carrot === 4 && !ld.records.harvests.junk, "kayıt: rekorlar korunur, geçersiz ürün atılır");
  store[g.CONFIG.saveKey] = JSON.stringify({ ...JSON.parse(store[g.CONFIG.saveKey]), records: { playTime: "x", bestSale: -5, harvests: [] } }); const bd = g.loadGame(); ok(bd.records.playTime === 0 && bd.records.bestSale === 0 && Object.keys(bd.records.harvests).length === 0, "bozuk rekor verisi sıfırlanır");
  const rows = g.statsSummary(ld); ok(rows.length >= 10 && rows.every((q) => q.label && typeof q.value === "string"), "özet satırları etiket ve metin değer taşır"); ok(rows.some((q) => q.label === "Hasat: Havuç"), "ürün başına hasat satırı çıkar");
}
// K78: doygunluk tabanı: tek ürün belirgin düşer, çeşitli satış fiyatı korur; taban tohum maliyetinin altına inmez
{
  const x = g.newState(); x.soldTotal = 3e5; const fresh = g.itemPrice(x, "tomato") * g.sellMult(x);
  ok(g.saleValue(x, "tomato", 240) / 240 <= fresh * 0.6, `K78: 240 domates ortalama fiyatı taze fiyatın en çok %60'ı (%${Math.round(g.saleValue(x, "tomato", 240) / 240 / fresh * 100)})`);
  const y = g.newState(); y.soldTotal = 3e5; let single = g.saleValue(y, "tomato", 60), div = 0, base = 0;
  for (const id of ["tomato", "cabbage", "pepper", "potato"]) { div += g.saleValue(y, id, 5); base += 5 * g.itemPrice(y, id) * g.sellMult(y); }
  ok(div >= base * 0.8, `K78: 4 üründe 5'er adet satışta fiyat en az %80 (%${Math.round(div / base * 100)})`); ok(single < g.saleValue(y, "tomato", 15) * 4 * 0.9, "K78: aynı ürünü 60 adet satmak 4 ürüne bölmekten düşük");
  for (const id of Object.keys(g.CROPS)) { const c = g.CROPS[id]; if (!c.seedCost) continue; const z = g.newState(); z.supply[id] = 50; ok(g.satFactor(z, id) * c.sellPrice >= c.seedCost * 0.999 || g.satFactor(z, id) <= g.SUPPLY.floor + 1e-9, `K78: ${id} taban tohum maliyetinin altına inmez`); }
}
// K64: yardımcı ayarları: Mevsimlik ekici modu ve Değerli önce çiftçi sırası
{
  const mk = () => { const x = g.newState(); x.money = 1e6; x.soldTotal = 1e6; x.plots = new Array(9).fill(null); x.seasonClock = 0; x.helpers.planter = 1; return x; };
  const a = mk(); a.settings.plantMode = "season"; eq(g.helperCrop(a, "carrot"), "strawberry", "mevsimlik mod: ilkbaharda çarpanı en yüksek ürün (çilek x2)");
  a.money = 20; eq(g.helperCrop(a, "carrot"), "carrot", "mevsimlik mod: parası yetmezse ekilebilen ürüne güvenli geri dönüş");
  a.settings.plantMode = "selected"; a.money = 1e6; eq(g.helperCrop(a, "tomato"), "tomato", "seçili mod seçili ürünü eker");
  const b = mk(); b.farmers = 1; b.settings.harvestOrder = "value"; b.plots[0] = { crop: "carrot", growth: 1 }; b.plots[1] = { crop: "tomato", growth: 1 }; b.farmerClock = 6; g.advance(b, 0.01);
  ok((b.inventory.tomato || 0) > 0 && !(b.inventory.carrot > 0), "Değerli önce: pahalı ürün önce toplanır");
  const c = mk(); c.farmers = 1; c.plots[0] = { crop: "carrot", growth: 1 }; c.plots[1] = { crop: "tomato", growth: 1 }; c.farmerClock = 6; g.advance(c, 0.01);
  ok((c.inventory.carrot || 0) > 0 && !(c.inventory.tomato > 0), "Sırayla (varsayılan): ilk olgun tarla toplanır");
  const bad = g.newState(); bad.settings.plantMode = "zz"; bad.settings.harvestOrder = 5; store[g.CONFIG.saveKey] = JSON.stringify(bad); const l = g.loadGame(); ok(l.settings.plantMode === "best" && l.settings.harvestOrder === "first", "bozuk ayar değerleri varsayılana döner");
  const d = g.newState(); d.settings.plantMode = "season"; d.settings.harvestOrder = "value"; store[g.CONFIG.saveKey] = JSON.stringify(d); const l2 = g.loadGame(); ok(l2.settings.plantMode === "season" && l2.settings.harvestOrder === "value", "yeni ayar değerleri kayda yazılır");
}
// K103: işleme tesisleri: satın alma, seviye, zincir, yem payı, ekonomi sınırı, kayıt
{
  const x = g.newState(); x.soldTotal = 1e5; x.money = 1e9; ok(!g.buyFactory(x, "mill"), "satış eşiği dolmadan tesis alınmaz"); x.soldTotal = 3e6;
  ok(g.buyFactory(x, "mill") && x.factories.mill === 1 && g.factoryInfo(x, "mill").level === 1, "değirmen satın alınır");
  const c1 = g.factoryInfo(x, "mill").cost; ok(g.buyFactory(x, "mill") && x.factories.mill === 2 && g.factoryInfo(x, "mill").cost > c1, "seviye atlatılır ve bedel artar");
  ok(g.factoryInfo(x, "mill").interval < g.FACTORY.interval, "seviye üretimi hızlandırır");
  x.inventory = { corn: 6 }; g.runFactories(x, 100); eq(x.inventory.flour, 2, "değirmen mısırı una çevirir");
  x.factories.mill = g.FACTORY.maxLevel; x.money = 1e12; ok(!g.buyFactory(x, "mill"), "azami seviyede tesis alınmaz");
  x.factories.bakery = 1; x.inventory = { flour: 4, egg: 2 }; g.runFactories(x, 400); ok(x.inventory.bread === 2 && !x.inventory.flour, "fırın undan ekmek yapar"); x.inventory = { bread: 4, egg: 2 }; g.runFactories(x, 400); eq(x.inventory.pasta, 2, "fırın ekmekten makarna yapar (un, ekmek, makarna zinciri)");
  const y = g.newState(); y.soldTotal = 3e6; y.factories.mill = 1; y.factories.dairy = 1; y.inventory = { corn: 3, milk: 3 }; g.runFactories(y, 100); eq(y.inventory.flour, 1, "yem payı ayrılmayan mısır işlenir"); ok(y.inventory.butter === 1, "süthane sütten tereyağı yapar");
  const z = g.newState(); z.barn = true; z.cows = 4; z.soldTotal = 3e6; z.factories.mill = 1; z.inventory = { corn: 3 }; g.runFactories(z, 100); ok(z.inventory.corn === 3 && !z.inventory.flour, "inek yemi için ayrılan mısıra dokunulmaz");
  // ekonomi: ürün malzemeden değerli ama en çok 1,6 katı (tesis ekonomiyi hızlandırmasın)
  const e = g.newState(); e.soldTotal = 1.9e6;
  for (const f of g.FACTORIES) for (const r of f.recipes) { let inV = 0; for (const id in r.inputs) inV += r.inputs[id] * g.itemPrice(e, id); const out = g.itemPrice(e, r.output); ok(out >= inV * 1.05 && out <= inV * 1.6, `${r.output}: değer malzemenin 1,05-1,6 katı (${Math.round(out)} / ${Math.round(inV)})`); }
  for (const id of ["flour", "bread", "pasta", "butter", "jam"]) ok(g.AD_EN[id] && g.EVOLVED[id].name, `${id}: ad ve İngilizce ad var`);
  const k = g.newState(); k.factories = { mill: 3, bakery: 9, bogus: 2 }; k.soldTotal = 5; g.saveGame(k); const l = g.loadGame(); ok(l.factories.mill === 3 && l.factories.bakery === g.FACTORY.maxLevel && !l.factories.bogus, "tesis seviyeleri kayıttan döner, bozuk değer sınırlanır");
}
// K104: Koordinatör tesisleri yönetir: satın alır/yükseltir, hammaddeyi satıştan tutar, siparişe ayrılan stoğu işlemez
{
  const mk = () => { const x = g.newState(); x.helpers.coord = 1; x.helpers.seller = 1; x.soldTotal = 3e6; x.orders = []; return x; };
  const a = mk(); a.money = 1e9; g.advance(a, g.HELPERS.coord.interval + 0.1); ok(Object.keys(a.factories).length === 1, "Koordinatör en ucuz tesisi alır");
  const b = mk(); b.money = 1e6; g.advance(b, g.HELPERS.coord.interval + 0.1); eq(Object.keys(b.factories).length, 0, "para bedelin 10 katı değilse tesis almaz");
  const c = mk(); c.money = 1e9; c.factories.mill = 1; ok(g.coordHolds(c, "corn") === false, "stok yokken tutulacak ürün yok"); c.inventory = { corn: 4 }; ok(g.coordHolds(c, "corn"), "tesisin hammaddesi satıştan tutulur");
  const d = mk(); d.factories.mill = 1; d.orders = [{ items: { corn: 6 }, mult: 2, points: 0, left: 900 }]; d.inventory = { corn: 6 }; g.runFactories(d, 100); ok(d.inventory.corn === 6 && !d.inventory.flour, "siparişe ayrılan mısır una çevrilmez");
  const e = mk(); e.factories.mill = 1; e.inventory = { corn: 6 }; g.runFactories(e, 100); ok(e.inventory.flour >= 1, "siparişsiz hammadde işlenir");
}
// K102: günlük giriş serisi (cezasız) ve haftalık sezon etkinliği
{
  const D = 86400000, t0 = 20000 * D + 5000, x = g.newState();
  let r = g.claimDaily(x, t0); ok(r && x.daily.streak === 1 && x.money >= r.money, "ilk gün seri 1 ve ödül verir"); eq(g.claimDaily(x, t0 + 1000), null, "aynı gün ikinci talep yok");
  for (let d = 1; d < 6; d++) g.claimDaily(x, t0 + d * D); eq(x.daily.streak, 6, "arka arkaya girişte seri artar");
  const m0 = x.money, s0 = x.prestige.seeds; r = g.claimDaily(x, t0 + 6 * D); ok(r.shard && x.money === m0 && x.daily.shards === 1 && x.prestige.seeds === s0, "7. gün para yerine 1 parça verir (4 parça = 1 Altın Tohum)");
  eq(g.dailyInfo(x, t0 + 7 * D).next, 1, "7. günden sonra seri başa döner");
  g.claimDaily(x, t0 + 7 * D); g.claimDaily(x, t0 + 8 * D); g.claimDaily(x, t0 + 9 * D); eq(x.daily.streak, 3, "seri 3");
  eq(g.dailyInfo(x, t0 + 13 * D).streak, 1, "kaçırılırsa seri yarıya iner (3 -> 1), sıfırlanmaz"); eq(g.claimDaily(x, t0 + 2 * D), null, "saat geri alınırsa talep yok");
  x.daily = { last: 0, streak: 0, shards: 3 }; x.daily.streak = 6; x.daily.last = 20000; const sd = x.prestige.seeds; g.claimDaily(x, 20001 * D); eq(x.prestige.seeds, sd + 1, "4. parça 1 Altın Tohum verir");
  // haftalık
  const y = g.newState(); y.stats.eggs = 100; const wk = g.weeklyInfo(y, t0).id; g.tickWeekly(y, t0); const ev = g.WEEKLY.events.find((e) => e.id === wk), tgt = g.weeklyInfo(y, t0).tiers.map((q) => q.target);
  ok(tgt[0] === ev.base && tgt[2] > tgt[0], "kademe hedefleri etkinlikten gelir"); const mm = y.money; y.stats[ev.stat] += tgt[1]; ok(g.tickWeekly(y, t0 + 1000) === 2 && y.money > mm && y.weekly.done === 2, "ilk iki kademe tamamlanınca ödül verilir"); eq(g.tickWeekly(y, t0 + 2000), 0, "ödül tekrarlanmaz");
  const w1 = g.weeklyInfo(y, t0 + 7 * D); ok(w1.week === g.weeklyInfo(y, t0).week + 1 && w1.tiers.every((q) => !q.done) && g.tickWeekly(y, t0 + 7 * D) === 0 && y.weekly.done === 0, "yeni haftada sayaç sıfırdan başlar");
  g.saveGame(y); const l = g.loadGame(); ok(l.weekly.week === y.weekly.week && l.daily.streak === 0, "günlük ve haftalık kayıttan geri gelir");
  // ekonomi sınırı: bir turun gereken satışının %3'ünü geçmez (en çok günlük + tüm haftalık kademeler)
  for (let n = 0; n < 9; n++) { const z = g.newState(); z.prestige.count = n; const wi = g.weeklyInfo(z, t0), mx = Math.max(...g.DAILY.rewards) * g.DAILY.moneyShare + g.WEEKLY.tierShare.reduce((a, b) => a + b, 0); ok(mx <= 0.03, `tur ${n}: günlük+haftalık ödül payı %3 altında`); ok(wi.tiers.reduce((a, q) => a + q.money, 0) + Math.floor(g.rebirthMinSold(z) * 0.006) <= g.rebirthMinSold(z) * 0.03, `tur ${n}: gerçek ödül toplamı %3 altında`); }
  const rb = g.newState(); rb.daily.streak = 4; rb.canRebirthTest = 1; const kp = JSON.stringify(rb.daily); g.saveGame(rb); eq(JSON.stringify(g.loadGame().daily), kp, "günlük seri kayıttan aynen döner");
}
// K97: Koordinatör tüccarın kârlı teklifini kabul eder, zararlıyı ve sipariş için ayrılan stoğu bırakır
{
  const x = g.newState(); x.helpers.coord = 1; x.money = 1e6; x.soldTotal = 1e6; x.orders = [{ items: { carrot: 8 }, mult: 2, points: 0, left: 900 }];
  x.inventory = { tomato: 10, carrot: 5 };
  x.trader = { left: 300, offers: [{ type: "buy", give: { tomato: 2 }, pay: 1, done: false }, { type: "buy", give: { carrot: 3 }, pay: 1e9, done: false }, { type: "buy", give: { tomato: 4 }, pay: 1e9, done: false }] };
  g.advance(x, g.HELPERS.coord.interval + 0.1);
  ok(x.trader.offers[2].done && !x.trader.offers[0].done && !x.trader.offers[1].done, "Koordinatör kârlı teklifi alır, zararlıyı ve siparişlik stoğu bırakır");
}
// K76: Koordinatör planı: sipariş sırası, arz-talep takibi, bekletme, Plan özeti
{
  const mk = () => { const x = g.newState(); x.helpers.coord = 1; x.helpers.seller = 1; x.money = 1e6; x.soldTotal = 1e6; x.plots = new Array(9).fill(null); x.orders = [{ wait: 5 }, { wait: 5 }, { wait: 5 }]; return x; };
  // sıra: süresinde yetişebilen önce, içinde kalan süresi az olan önce; yetişemeyen sona
  const a = mk(); a.orders = [{ items: { carrot: 5 }, mult: 2, points: 0, left: 500 }, { items: { potato: 5 }, mult: 2, points: 0, left: 10 }, { items: { tomato: 5 }, mult: 2, points: 0, left: 100 }];
  const rk = g.coordRank(a).map((r) => r.slot); eq(rk.join(), "2,0,1", "sipariş sırası: yetişebilen az süreli önce, yetişemeyen sonda"); eq(g.coordPlan(a).ranked.length, 3, "plan sıralı listeyi verir");
  const sm = g.coordSummary(a); ok(sm.filter((r) => r.kind === "order").length === 3 && sm.every((r) => r.text && (r.why || r.kind === "order")), "Plan özeti her sipariş için satır ve neden verir"); ok(sm.find((r) => r.kind === "order" && r.slot === 1).why.includes("yetişmez"), "yetişmeyen sipariş açıklanır");
  { // T109: karar günlüğü ve tek dokunuş geçersiz kılma
    const d = mk(); d.seasonClock = 0;
    const pk = g.coordSummary(d).find((r) => r.kind === "plant"); ok(pk && pk.act === "skip", "plan ekim satırı Ekme geçersiz kılmasını sunar");
    g.helperCrop(d, "carrot"); ok(g.coordDecisions()[0].text.startsWith("Ekiliyor"), "ekim kararı günlüğe yazılır");
    ok(g.coordOverride(d, "skip", pk.id) && d.coordSkip[pk.id], "Ekme düğmesi ürünü kapatır"); ok(g.coordMarketCrop(d) !== pk.id, "kapatılan ürün piyasa için ekilmez");
    ok(g.coordSummary(d).some((r) => r.kind === "avoid" && r.id === pk.id && r.act === "unskip"), "kapatılan ürün planda Aç düğmesiyle görünür");
    ok(g.coordOverride(d, "unskip", pk.id) && !d.coordSkip[pk.id], "Aç düğmesi geri alır");
    for (let k = 0; k < 9; k++) g.coordOverride(d, "skip", "carrot"), g.coordOverride(d, "unskip", "carrot"); ok(g.coordDecisions().length <= 5, "günlük en çok 5 karar tutar");
    const h = mk(); h.supply.tomato = 3; h.inventory.tomato = 10; ok(g.coordSummary(h).find((r) => r.kind === "hold").act === "sell", "bekletilen ürün Sat düğmesi sunar");
    ok(g.coordOverride(h, "sell", "tomato") && !h.inventory.tomato, "Sat düğmesi bekletilen ürünü satar");
  }
  { const a = g.newState(); a.helpers.seller = 1; a.inventory.carrot = 5; a.settings.sellerOn = false; g.advance(a, 25); eq(a.inventory.carrot, 5, "satıcı kapalıyken satmaz"); a.settings.sellerOn = true; g.advance(a, 25); ok((a.inventory.carrot || 0) === 0, "satıcı açıkken satar"); }
  eq(g.coordSummary(Object.assign(mk(), { settings: { ...mk().settings, coordOn: false } })).length, 0, "koordinatör kapalıyken özet boş");
  // arz-talep: doygun ürün ekilmez, taze ürüne geçilir
  const b = mk(); b.seasonClock = 0; const free = g.coordMarketCrop(b); ok(free && g.CROPS[free], `siparişsiz piyasa ürünü seçilir (${free})`);
  b.supply[free] = 3; ok(g.coordProjected(b, free) < g.COORD.satSkip, "yüklü ürünün öngörülen çarpanı düşük"); const other = g.coordMarketCrop(b); ok(other !== free, `doygun ürün (${free}) yerine ${other} seçilir`);
  const why = g.coordSummary(b).find((r) => r.kind === "avoid" && r.id === free); ok(why && why.why.includes("doygun"), "Plan özeti kaçınılan ürünü gösterir");
  b.plots[0] = { crop: other, growth: 0 }; for (let k = 1; k < 9; k++) b.plots[k] = { crop: other, growth: 0 }; ok(g.coordProjected(b, other) <= g.satFactor(b, other), "büyüyen ürün öngörülen arzı artırır");
  // satıcı bekletir ama elle satış etkilenmez
  const c = mk(); c.supply.tomato = 3; c.inventory.tomato = 10; c.inventory.carrot = 10; ok(g.coordHolds(c, "tomato") && !g.coordHolds(c, "carrot"), "doygun ürün bekletilir, taze ürün bekletilmez");
  c.helpers.seller = 1; c.settings.sellMin = 1; c.sellerClock = 0; c.helperClocks.seller = 1e6; g.advance(c, 1); eq(c.inventory.tomato, 10, "satıcı doygun ürünü satmaz"); ok(!c.inventory.carrot, "satıcı taze ürünü satar");
  eq(g.sellableCount(c, "tomato"), 10, "elle satışta bekletme yok"); c.supply.tomato = 0; ok(!g.coordHolds(c, "tomato"), "toparlanınca bekletme biter");
  c.supply.tomato = 3; c.inventory.tomato = 1e6; ok(!g.coordHolds(c, "tomato"), "stok sınırı aşınca yine satılır");
  const d = mk(); d.settings.coordOn = false; d.supply.tomato = 3; d.inventory.tomato = 10; ok(!g.coordHolds(d, "tomato"), "koordinatör kapalıyken bekletme yok");
}
// K63: Altın Tohum ağacı: dallar, ön koşul, yeniden dağıtım, göç
{
  const ids = Object.keys(g.PERKS);
  ok(ids.length >= 12 && g.PERK_ORDER.length === ids.length && g.PERK_ORDER.every((i) => g.PERKS[i]), "en az 12 güç, hepsi sırada");
  for (let b = 0; b < 3; b++) eq(ids.filter((i) => g.PERKS[i].branch === b).length, 4, `dal ${g.PERK_BRANCHES[b].id}: 4 düğüm`);
  ok(ids.every((i) => !g.PERKS[i].requires || (g.PERKS[g.PERKS[i].requires] && g.PERKS[g.PERKS[i].requires].branch === g.PERKS[i].branch)), "ön koşullar aynı daldan");
  ok(ids.every((i) => { let n = 0, c = i; while (g.PERKS[c].requires) { c = g.PERKS[c].requires; if (++n > 5) return false; } return true; }), "ön koşul zincirinde döngü yok");
  const p = g.newState(); p.prestige = { seeds: 40, count: 3, soldAtLast: 0, base: 40 };
  ok(!g.perkUnlocked(p, "golden") && !g.buyPerk(p, "golden"), "ön koşulsuz güç alınmaz"); eq(g.perkAvailable(p), 40, "reddedilen alım tohum harcamaz");
  ok(g.buyPerk(p, "plots") && g.perkUnlocked(p, "golden") && g.buyPerk(p, "golden") && g.buyPerk(p, "weather"), "ön koşul sağlanınca zincir alınır");
  eq(g.perkSpent(p), 2 + 4 + 4, "harcanan = maliyet toplamı"); eq(g.perkRespecFee(p), Math.ceil(10 * g.PERK_RESPEC.feeRate), "yeniden dağıtım bedeli harcananın %20'si");
  ok(g.respecPerks(p) && Object.keys(p.perks).length === 0, "yeniden dağıt: güçler sıfırlanır");
  eq(g.perkAvailable(p), 40 - 2, "iade = harcanan - bedel"); eq(p.prestige.seeds, 40, "toplam tohum (çarpan) değişmez");
  ok(!g.respecPerks(p) && g.perkRespecFee(p) === 0, "harcama yokken yeniden dağıtım yok");
  ok(g.buyPerk(p, "plots"), "iade edilen tohumla yeniden alınır"); eq(g.perkSpent(p), 2 + 2, "bedel harcanana eklenir"); eq(g.perkRespecFee(p), 1, "bedel yalnızca gerçek harcamadan hesaplanır (en az 1)");
  g.saveGame(p); const l = g.loadGame(); eq(l.perkFee, 2, "yeniden dağıtım bedeli kaydedilir"); eq(g.perkAvailable(l), 36, "yüklenince harcanabilir aynı");
  const q = g.newState(); q.prestige = { seeds: 3, count: 1, soldAtLast: 0, base: 3 }; q.perks = { plots: 1 }; q.perkFee = 99; g.saveGame(q); const lq = g.loadGame(); ok(g.perkAvailable(lq) >= 0, "bozuk bedel tohum toplamını aşamaz");
  // eski kayıt: ön koşulu sağlamayan güçler olduğu gibi kalır, tohum kaybolmaz
  const o = g.newState(); o.prestige = { seeds: 60, count: 2, soldAtLast: 0, base: 60 }; o.perks = { golden: 2, hands: 3 }; delete o.perkFee; o.version = 32; store[g.CONFIG.saveKey] = JSON.stringify(o);
  const lo = g.loadGame(); ok(lo.perks.golden === 2 && lo.perks.hands === 3 && lo.perkFee === 0, "eski kayıtta harcanmış güçler korunur"); eq(g.perkSpent(lo), 4 + 8 + 5 + 10 + 15, "harcanmış tohum kaybolmaz");
  // etkiler
  const a = g.newState(), b = g.newState(); b.perks = { cropSell: 2, animalSell: 2, animalSpeed: 2, fishLuck: 1 };
  ok(g.itemPrice(b, "carrot") > g.itemPrice(a, "carrot") * 1.19, "Ekin pazarı ürün fiyatını artırır"); ok(g.itemPrice(b, "egg") > g.itemPrice(a, "egg") * 1.03, "Çiftlik markası yumurta fiyatını artırır");
  a.hens = b.hens = 1; a.inventory[g.COOP.feed] = b.inventory[g.COOP.feed] = 500; a.henClock = b.henClock = 0; for (let i = 0; i < 200; i++) { g.advance(a, 2); g.advance(b, 2); } ok(b.stats.eggs > a.stats.eggs, `Besi ustası üretimi hızlandırır (${a.stats.eggs} < ${b.stats.eggs})`);
}
// T87: istatistik grafik verisi: dakikalık gelir geçmişi, kaynak dağılımı, tur süreleri
{
  const a = g.newState(); eq(a.records.rateHist.length, 0, "yeni oyunda gelir geçmişi boş"); a.soldTotal = 600; g.tickRecords(a, 60); eq(a.records.rateHist.length, 1, "60 sn pencere kapanınca bir eleman eklenir"); eq(a.records.rateHist[0], 600, "elemanın değeri dakika başına gelir");
  for (let i = 0; i < 80; i++) { a.soldTotal += 10; g.tickRecords(a, 60); } eq(a.records.rateHist.length, 60, "gelir geçmişi en çok 60 eleman"); eq(a.records.rateHist[59], 10, "en yeni eleman sonda");
  const b = g.newState(); b.inventory = { carrot: 5, egg: 4, fire_tomato: 1, junk: 3 };
  const v = (id) => g.saleValue(b, id, b.inventory[id] || 0), exp = { crop: v("carrot"), animal: v("egg"), craft: v("fire_tomato") }; const got = g.sellAll(b), ss = b.records.srcSold;
  ok(Math.abs(ss.crop - exp.crop) <= 1 && Math.abs(ss.animal - exp.animal) <= 1 && Math.abs(ss.craft - exp.craft) <= 1, `sellAll kaynağa göre yazar (${JSON.stringify(ss)})`);
  ok(Math.abs(Object.values(ss).reduce((x, y) => x + y, 0) - got) <= 3, "kaynak toplamı satış gelirine eşit");
  ok(!b.records.srcSold.other, "geçersiz ürün kaynağa yazılmaz"); b.inventory = { tomato: 3 }; const t0 = b.records.srcSold.crop; g.sellItem(b, "tomato"); ok(b.records.srcSold.crop > t0, "tek ürün satışı da kaynağa yazılır");
  const o = g.newState(); o.orders = [{ items: { carrot: 1 }, mult: 2, points: 1, left: 100 }]; o.inventory = { carrot: 1 }; ok(g.deliverOrder(o, 0) && o.records.srcSold.order > 0, "sipariş ödülü 'order' kaynağına yazılır");
  const r = g.newState(); r.soldTotal = 1; r.plots = new Array(16).fill(null); r.soldTotal = 4e6; r.prestige.seeds = 5; r.records.tourTime = 3600; for (let i = 0; i < 9; i++) { r.records.tourTime = 3600 + i; r.soldTotal = 1e9 * (i + 1); r.plots = new Array(16).fill(null); if (g.canRebirth(r)) g.rebirth(r); }
  ok(r.records.tourHist.length >= 1 && r.records.tourHist.length <= 8 && r.records.tourHist.every((x) => x >= 3600), `doğuşta tur süresi eklenir, en çok 8 (${r.records.tourHist.length})`);
  ok(r.records.rateHist !== undefined && r.records.srcSold !== undefined, "doğuşta kalır");
  const j = g.newState(); j.records.rateHist = [1, "x", NaN, 1e99, ...new Array(100).fill(5)]; j.records.srcSold = { crop: 5, bogus: 7, order: -3 }; j.records.tourHist = [100, null, 9, 1, 2, 3, 4, 5, 6, 7, 8]; g.saveGame(j); const lj = g.loadGame();
  ok(lj.records.rateHist.length === 60 && lj.records.rateHist.every((x) => Number.isFinite(x) && x >= 0), "bozuk gelir geçmişi temizlenir"); ok(lj.records.srcSold.crop === 5 && !lj.records.srcSold.bogus && !lj.records.srcSold.order, "bozuk kaynak anahtarları atılır"); ok(lj.records.tourHist.length === 8, "tur geçmişi en çok 8");
}
// K79: En kârlı / Mevsimlik modlar yoldaki arzı sayar: tüm tarlalara aynı ürün ekilmez
{
  const mk = (mode) => { const a = g.newState(); a.settings.plantMode = mode; a.settings.coordOn = false; a.helpers.coord = 0; a.money = 1e7; a.plots = new Array(16).fill(null); a.soldTotal = 5e5; a.seasonClock = 0; return a; };
  const a = mk("best"), open = g.CROP_ORDER.filter((id) => g.canPlant(a, id)).length;
  for (let i = 0; i < 16; i++) a.plots[i] = { crop: g.helperCrop(a, "carrot"), growth: 0 };
  const cnt = {}; for (const p of a.plots) cnt[p.crop] = (cnt[p.crop] || 0) + 1; const top = Math.max(...Object.values(cnt));
  ok(Object.keys(cnt).length >= 2 && top <= 16 * 0.6, `En kârlı mod: ${open} açık üründe 16 tarla tek ürüne yüklenmez (${JSON.stringify(cnt)})`);
  const s1 = mk("season"), first = g.helperCrop(s1, "carrot"); s1.supply[first] = 6; ok(g.helperCrop(s1, "carrot") !== first, "Mevsimlik mod: yüklü (doygun) ürünün yerine başka ürün seçilir");
  const s2 = mk("season"); const f2 = g.helperCrop(s2, "carrot"); for (let i = 0; i < 16; i++) s2.plots[i] = { crop: f2, growth: 0 }; ok(g.helperCrop(s2, "carrot") !== f2 || g.coordProjected(s2, f2) > 0.9, "Mevsimlik mod: tarlada büyüyen arz hesaba katılır");
}
// K73/K80: stoksuz oyuncuya kalışta karşılanabilir tüccar teklifleri; "sakla" işareti teklifi engellemez
{
  const mk = () => { const x = g.newState(); x.soldTotal = 2e6; x.plots = new Array(9).fill(null); return x; };
  let bad = 0, n = 0;
  for (let k = 0; k < 40; k++) {
    const t = mk(); let sd = k + 1; const rnd = () => (sd = (sd * 1664525 + 1013904223) % 4294967296) / 4294967296;
    for (const o of g.newTraderOffers(t, rnd)) { if (o.type !== "swap" && o.type !== "buy") continue; n++; for (const id in o.give) if (!g.CROPS[id] || g.CROPS[id].growSeconds > g.TRADER.stay / 2 || o.give[id] > Math.max(2, Math.min(g.TRADER.maxQty, Math.floor(t.plots.length * g.TRADER.plotShare)))) bad++; }
  }
  ok(n > 0 && bad === 0, `stoksuz oyuncuya yalnız hızlı ekin ve ulaşılır adet istenir (${bad}/${n})`);
  const h = mk(); h.trader = { left: 100, offers: [{ type: "buy", give: { potato: 3 }, pay: 999, done: false }] }; h.inventory.potato = 3; h.hold.potato = true; h.money = 0;
  ok(g.canAcceptOffer(h, 0) && g.acceptOffer(h, 0) && h.money === 999, "saklanan ürün tüccar teklifini engellemez");
}
// K66: arı/bal ve koyun/yün zincirleri
{
  const season = (x, id) => { x.seasonClock = g.SEASONS.findIndex((q) => q.id === id) * g.CONFIG.seasonSeconds + 10; };
  const mk = () => { const x = g.newState(); x.money = 1e9; x.soldTotal = 1e6; x.hens = g.COOP.maxHens; x.barn = true; x.cows = g.BARN.maxCows; return x; };
  const a = mk(); eq(g.hiveCost(a), g.HIVE.cost, "ilk kovan bedeli"); ok(g.buyHive(a) && a.hives === 1 && g.hiveCost(a) === Math.ceil(g.HIVE.cost * g.HIVE.growth), "kovan alınır, sonrakinin bedeli artar");
  const b = mk(); b.hens = 3; ok(!g.buyHive(b), "kümes dolmadan kovan alınmaz"); const c = mk(); c.cows = 2; ok(!g.buyPen(c), "ahır dolmadan koyun alınmaz");
  const h = mk(); h.hives = 2; season(h, "spring"); const base = h.inventory.honey || 0; for (let i = 0; i < 200; i++) { season(h, "spring"); g.advance(h, 1); }
  ok((h.inventory.honey || 0) - base >= 2 && h.stats.honey >= 2, `ilkbaharda kovan bal verir (${h.inventory.honey})`);
  const w = mk(); w.hives = 2; season(w, "winter"); for (let i = 0; i < 300; i++) { season(w, "winter"); g.advance(w, 1); } ok(!w.inventory.honey, "kışın kovan durur");
  const sm = mk(); sm.hives = 1; season(sm, "summer"); const au = mk(); au.hives = 1; for (let i = 0; i < 400; i++) { season(sm, "summer"); g.advance(sm, 1); season(au, "autumn"); g.advance(au, 1); } ok(sm.inventory.honey > au.inventory.honey, `yaz balı sonbahardan fazla (${sm.inventory.honey} > ${au.inventory.honey})`);
  const p = mk(); p.sheep = 2; season(p, "spring"); for (let i = 0; i < 100; i++) { season(p, "spring"); g.advance(p, 1); } ok(!p.inventory.wool && p.stats.wool === 0, "yem yokken koyun yün vermez");
  p.inventory.cabbage = 5; for (let i = 0; i < 500; i++) { season(p, "spring"); g.advance(p, 1); } ok((p.inventory.wool || 0) >= 2 && (p.inventory.cabbage || 0) < 5, `kelemle beslenen koyun yün verir (${p.inventory.wool}), yem harcanır`);
  const q = mk(); q.sheep = 1; q.inventory.cabbage = 5; for (let i = 0; i < 400; i++) { season(q, "winter"); g.advance(q, 1); } ok(!q.inventory.wool && q.inventory.cabbage === 5, "kışın koyun yün vermez ve yem harcamaz");
  const f = mk(); f.hens = 0; f.cows = 0; f.sheep = 2; f.inventory.cabbage = 1; ok(g.feedWarning(f) && /Koyun/.test(g.feedWarning(f)), "koyun yemi azalınca uyarı"); eq(g.sellableCount(f, "cabbage"), 0, "koyun yem payı satılmaz");
  // çevrimdışı üretim
  const o = mk(); o.hives = 2; season(o, "spring"); o.savedAt = Date.now() - 1800 * 1000; g.simulateOffline(o, Date.now()); ok((o.inventory.honey || 0) >= 1, `çevrimdışıyken bal üretilir (${o.inventory.honey || 0})`);
  // tarifler
  for (const id of ["honey_cake", "mead", "wool_basket", "wool_cloak"]) { const r = g.RECIPES.find((x) => x.output === id); ok(r && g.EVOLVED[id] && g.EVOLVED[id].scaled && g.ORDERS.evolved[id], `${id} tarifi, ürünü ve siparişi tanımlı`); }
  const m = mk(); m.hives = 1; m.inventory = { honey: 3, egg: 2 }; ok(g.canCraft(m, g.RECIPES.find((x) => x.output === "honey_cake")) && g.craft(m, g.RECIPES.find((x) => x.output === "honey_cake")) && m.inventory.honey === undefined && m.inventory.honey_cake === 1, "Bal Keki bal ve yumurtadan üretilir");
  ok(g.itemPrice(m, "honey_cake") > g.itemPrice(m, "honey") * 3 + g.itemPrice(m, "egg") * 2, "Bal Keki malzemelerin toplamından değerli");
  // kayıt
  const sv = mk(); sv.hives = 2; sv.sheep = 3; sv.sheepFeed = 2; sv.hiveClock = 40; sv.stats.honey = 5; sv.stats.wool = 4; g.saveGame(sv); const ld = g.loadGame(); ok(ld.hives === 2 && ld.sheep === 3 && ld.sheepFeed === 2 && ld.stats.honey === 5 && ld.stats.wool === 4, "kovan/koyun kaydı korunur");
  const jk = g.newState(); jk.hives = 99; jk.sheep = 99; jk.barn = false; jk.sheepFeed = 99; jk.hiveClock = -5; g.saveGame(jk); const lj = g.loadGame(); ok(lj.hives === g.HIVE.max && lj.sheep === 0 && lj.hiveClock >= 0, "bozuk kovan/koyun alanları temizlenir");
}
// K71: Efsane Çiftlik
{
  const mk = () => { const s = g.newState(); s.prestige.count = 10; s.prestige.seeds = 1200; s.perks = { plots: 1 }; s.soldTotal = 5e6; s.skills = { x: 1 }; return s; };
  const a = mk(); a.prestige.count = 9; ok(!g.canLegend(a) && g.legendRebirth(a) === null, "10. doğuştan önce Efsane yok");
  const b = mk(); b.prestige.seeds = g.LEGEND.seedsPerSeal - 1; ok(!g.canLegend(b), "mühür için yeterli tohum yoksa Efsane yok");
  const c = mk(), m0 = g.sellMult(c), gain = g.legendGain(c); eq(gain, 3, "1200 tohum = 3 mühür");
  c.money = 999; c.hens = 3; c.farmers = 2;
  eq(g.legendRebirth(c), 3, "Efsane mühür sayısını döndürür");
  eq(c.legend.seals, 3, "mühür eklenir"); eq(c.legend.count, 1, "Efsane sayısı artar");
  eq(c.prestige.seeds, 0, "Altın Tohum sıfırlanır"); eq(c.prestige.count, 0, "doğuş sayısı sıfırlanır"); ok(Object.keys(c.perks).length === 0 && c.perkFee === 0, "güçler sıfırlanır");
  eq(c.money, g.newState().money, "çiftlik sıfırlanır"); eq(c.hens, 0, "tavuk sıfırlanır"); eq(c.soldTotal, 5e6, "toplam satış kalır"); eq(c.skills.x, 1, "yetenek kalır");
  ok(Math.abs(g.legendMult(c) - (1 + g.LEGEND.bonusPerSeal * 3)) < 1e-9 && g.sellMult(c) > 1.7, "mühür gelir çarpanı verir");
  c.prestige.count = 10; c.prestige.seeds = 800; eq(g.legendRebirth(c), 2, "ikinci Efsane mühürleri toplar"); eq(c.legend.seals, 5, "mühür birikir");
  const d = mk(); g.saveGame(d); const l0 = g.loadGame(); eq(l0.legend.seals, 0, "yeni kayıtta mühür 0");
  d.legend = { seals: 4, count: 2 }; g.saveGame(d); const l1 = g.loadGame(); ok(l1.legend.seals === 4 && l1.legend.count === 2, "mühür kaydı korunur");
  d.legend = { seals: -3, count: "x" }; g.saveGame(d); const l2 = g.loadGame(); ok(l2.legend.seals === 0 && l2.legend.count === 0, "bozuk mühür alanı temizlenir");
}
// K72: dil altyapısı
{
  g.setLang("tr");
  const eksik = Object.keys(g.METIN.tr).filter((k) => !g.METIN.en[k]).concat(Object.keys(g.METIN.en).filter((k) => !g.METIN.tr[k]));
  ok(eksik.length === 0, `tüm anahtarlar iki dilde var (eksik: ${eksik.join(", ")})`);
  ok(Object.keys(g.METIN.en).length >= 100, `EN en az 100 anahtar (${Object.keys(g.METIN.en).length})`);
  eq(g.t("ayar.sound"), "Efekt sesi", "TR metin"); eq(g.t("olmayan.anahtar"), "olmayan.anahtar", "bilinmeyen anahtar anahtarın kendisini döndürür");
  eq(g.t("ogr.farmerSave", { n: "50" }), "Çiftçi için 50 para biriktir", "değişken doldurulur");
  ok(g.ACHIEVEMENTS.every((a) => g.METIN.tr["basarim." + a.id]), "her başarımın adı tabloda");
  ok(Object.keys(g.QUESTS.types).every((q) => g.METIN.tr["gorev." + q] && g.METIN.tr["gorev." + q + ".label"]), "her görev türünün adı ve etiketi tabloda");
  ok(g.TUTORIAL_STEPS.every((s) => g.METIN.tr["ogr.step." + s.id]), "her öğretici adımı tabloda");
  const a0 = g.ACHIEVEMENTS[0].name, q0 = g.QUESTS.types.harvest.label(5);
  g.setLang("en");
  ok(g.ACHIEVEMENTS[0].name !== a0 && g.ACHIEVEMENTS[0].name === "First harvest", "dil değişince başarım adı yenilenir");
  eq(g.QUESTS.types.harvest.label(5), "Harvest 5 crops", "dil değişince görev etiketi yenilenir"); ok(q0 === "5 ürün hasat et", "TR görev etiketi");
  g.METIN.tr.__yalniz_tr = "yalnız"; eq(g.t("__yalniz_tr"), "yalnız", "EN'de eksik anahtar TR'ye düşer"); delete g.METIN.tr.__yalniz_tr;
  const adlar = [g.CROPS, g.PRODUCE, g.FRUITS, g.RARE_FISH, g.EVOLVED].flatMap((o) => Object.keys(o));
  ok(adlar.every((id) => g.AD_EN[id] && g.METIN.tr["ad." + id]), "her ürün, balık, meyve ve evrimleşmiş adı tabloda");
  eq(g.CROPS.carrot.name, "Carrot", "EN ekin adı"); eq(g.EVOLVED_CROPS.fire_tomato.name, "Fire Tomato", "EN ekilebilen evrimleşmiş adı"); eq(g.ORCHARD.trees[0].name, "Apple tree", "EN ağaç adı"); eq(g.FISHING.bait[1].name, "Dough bait", "EN yem adı");
  eq(g.SEASONS[3].name, "Winter", "EN mevsim adı"); eq(g.WEATHER.types.hail.name, "Hail", "EN hava adı"); eq(g.DEFENSES.well.name, "Irrigation well", "EN önlem adı"); eq(g.DEFENSES.cover.desc, "Reduces frost and hail penalties", "EN önlem açıklaması");
  g.setLang("tr"); eq(g.CROPS.carrot.name, "Havuç", "TR ekin adı döner"); eq(g.EVOLVED_CROPS.fire_tomato.name, "Ateş Domatesi", "TR evrimleşmiş adı"); g.setLang("en");
  g.setLang("xx"); eq(g.t("ayar.sound"), "Efekt sesi", "bilinmeyen dil TR olur");
  const d = g.newState(); eq(d.settings.lang, "tr", "yeni kayıtta dil TR"); d.settings.lang = "en"; g.saveGame(d); eq(g.loadGame().settings.lang, "en", "dil ayarı kaydedilir");
  d.settings.lang = "zz"; g.saveGame(d); eq(g.loadGame().settings.lang, "tr", "bozuk dil TR olur");
  g.setLang("tr");
}
// K81: çevrimdışı özet (doygunluk toparlanması, satılan, bekletilen, hava olayı)
{
  const mk = () => { const s = g.newState(); s.farmers = 2; s.helpers.seller = 1; s.plots = s.plots.map(() => null); s.savedAt = 1000; s.supply = { carrot: 12, tomato: 6 }; return s; };
  for (const dk of [30, 90]) {
    const a = mk(), r = g.simulateOffline(a, 1000 + dk * 60 * 1000), b = mk(), r2 = g.simulateOffline(b, 1000 + dk * 60 * 1000);
    ok(r.satRelief > 0.9 && g.supplyLoadSum(a) < g.supplyLoadSum(mk()) * 0.1, `${dk} dk: doygunluk gerçek süreyle toparlanır (%${Math.round(r.satRelief * 100)})`);
    eq(JSON.stringify([r.sold, r.heldCount, r.satRelief]), JSON.stringify([r2.sold, r2.heldCount, r2.satRelief]), `${dk} dk: özet determinist`);
    ok(r.sold >= 0 && r.heldCount >= 0 && r.defenses === 0, `${dk} dk: özet alanları var`);
  }
  const h = mk(); h.hold.carrot = true; h.inventory.carrot = 7; const rh = g.simulateOffline(h, 1000 + 30 * 60 * 1000); ok(rh.heldCount >= 7 && rh.heldValue > 0, "elle saklanan stok bekletilen olarak yazılır");
  const w = mk(); w.weather = { type: "storm", left: 100 }; g.simulateOffline(w, 1000 + 30 * 60 * 1000); eq(w.weather, null, "süren hava olayı yokluğunda biter, yenisi başlamaz");
  const d = mk(); d.defenses = { cover: 1, scarecrow: 0, well: 2 }; eq(g.simulateOffline(d, 1000 + 30 * 60 * 1000).defenses, 3, "önlem sayısı özette");
}
// K82: kayıt güvenliği (göç zinciri, bozuk kayıt kurtarma, dışa/içe aktarma gidiş-dönüş)
{
  const key = g.CONFIG.saveKey;
  // v1'den son sürüme: her sürümde asgari kayıt yüklenir, eksik alanlar varsayılanla dolar, hata yok
  for (let v = 1; v <= g.CONFIG.saveVersion; v++) {
    store[key] = JSON.stringify({ version: v, money: 123 }); const m = g.loadGame();
    ok(m && m.version === g.CONFIG.saveVersion && m.money === 123 && g.saveStatus.corrupt === false, `v${v} asgari kayıt göç eder`);
    ok(m.legend && m.settings.lang && Array.isArray(m.plots) && typeof m.records === "object" && m.perkFee === 0, `v${v}: varsayılan alanlar dolu`);
  }
  // tüm fixture'lar: yüklenir, dışa/içe aktarma gidiş-dönüşü aynı durumu verir
  for (const f of fs.readdirSync(path.join(__dirname, "fixtures")).filter((n) => /^save-v\d+\.json$/.test(n))) {
    store[key] = fs.readFileSync(path.join(__dirname, "fixtures", f), "utf8"); const a = g.loadGame(), b = g.importSave(g.exportSave(a));
    ok(a && b && JSON.stringify(a) === JSON.stringify(b), `${f}: dışa/içe aktarma gidiş-dönüşü aynı durum`);
  }
  const u = g.newState(); u.money = 77; u.settings.lang = "en"; u.tutorial = { step: 2, done: false, manual: false }; const ru = g.importSave(g.exportSave(u)); ok(ru && ru.money === 77 && ru.settings.lang === "en" && ru.tutorial.step === 2, "gidiş-dönüş ayar ve öğretici adımını korur");
  // bozuk ana kayıt: yedek varsa yedekten, yoksa -bad yuvasına saklanıp yeni oyun
  for (const k of Object.keys(store)) delete store[k];
  const good = g.newState(); good.money = 555; store[key + "-bak1"] = JSON.stringify(good); store[key] = "{bozuk json";
  const rs = g.loadGame(); ok(rs.money === 555 && g.saveStatus.restored === "-bak1" && g.saveStatus.corrupt === true, "bozuk ana kayıt: yedekten döner ve işaretlenir");
  eq(store[key + "-bad"], "{bozuk json", "bozuk kayıt -bad yuvasında saklanır");
  delete store[key + "-bak1"]; const nw = g.loadGame(); ok(nw.money === g.newState().money && g.saveStatus.restored === null && g.saveStatus.corrupt === true, "yedek de yoksa yeni oyun, corrupt işareti");
  delete store[key]; g.loadGame(); eq(g.saveStatus.corrupt, false, "kayıt hiç yoksa corrupt değil");
  g.resetGame(); ok(!(key + "-bad" in store) && !(key in store), "sıfırlama -bad yuvasını da siler");
}
// K84: arı/yün ürünleri arz-talep, Koordinatör ve sipariş entegrasyonu
{
  const mk = () => { const s = g.newState(); s.plots = s.plots.map(() => null); s.hives = 1; s.sheep = 0; s.soldTotal = 1e8; s.helpers.coord = 1; s.settings.coordOn = true; s.settings.coordFocus = "balanced"; return s; };
  const all = ["honey", "wool", "honey_cake", "mead", "wool_basket", "wool_cloak"];
  const a = mk();
  for (const id of all) { const cap = g.supplyCap(a, id); ok(cap > 0 && isFinite(cap), `${id}: arz kapasitesi tanımlı (${cap})`); }
  ok(g.supplyCap(a, "mead") < g.supplyCap(a, "honey"), "evrimleşmiş ürünün kapasitesi ham üründen küçük");
  for (const id of all) { a.supply = { [id]: 3 }; const si = g.supplyInfo(a, id); ok(si.mult < 1 && si.mult >= 0.4 && si.sat > 0.5 && si.label, `${id}: doygunlukta fiyat çarpanı ve etiket`); }
  a.supply = {};
  // Koordinatör: doygun bal beklenir, taze bal satılır
  a.inventory.honey = 4; a.supply = { honey: 4 }; ok(g.coordHolds(a, "honey"), "Koordinatör doygun balı bekletir"); a.supply = {}; ok(!g.coordHolds(a, "honey"), "taze bal bekletilmez");
  eq(g.coordStockTarget(a, "honey"), g.COORD.stock.honey, "bal stok hedefi"); eq(g.coordStockTarget(a, "wool"), g.COORD.stock.wool, "yün stok hedefi"); a.settings.coordFocus = "orders"; eq(g.coordStockTarget(a, "honey"), 0, "sipariş önceliğinde stok hedefi yok");
  // siparişler: kovan varken bal keki / hidromel istenebilir; kovan yokken istenmez
  let seen = new Set(); const rng = (() => { let x = 7; return () => (x = (x * 1664525 + 1013904223) % 4294967296) / 4294967296; })();
  const b = mk(); for (let i = 0; i < 600; i++) for (const id in g.newOrder(b, rng).items) seen.add(id);
  ok(seen.has("honey_cake") || seen.has("mead"), "kovanlı çiftlikte bal ürünü siparişi çıkar");
  const c = mk(); c.hives = 0; seen = new Set(); for (let i = 0; i < 600; i++) for (const id in g.newOrder(c, rng).items) seen.add(id);
  ok(!seen.has("honey_cake") && !seen.has("mead") && !seen.has("wool_basket"), "kovan ve koyun yokken bal/yün siparişi çıkmaz");
}

// Boss 1: yaratık zamanlayıcısı, istek ve teslim (game/BOSS.md)
{
  const rng = (() => { let x = 11; return () => (x = (x * 1664525 + 1013904223) % 4294967296) / 4294967296; })();
  const b0 = g.newBoss(); eq(b0.warn, null, "uyarı zamanı ilk karede belirlenir");
  ok(g.BOSS.firstAppear <= 600, "ilk çıkış 10 dk içinde");
  eq(g.bossInterval(0), g.BOSS.interval, "ilk aralık"); eq(g.bossInterval(99), g.BOSS.minInterval, "aralık alt sınırda kalır"); ok(g.bossInterval(1) < g.bossInterval(0), "aralık kısalır");
  const s = g.newState(); s.boss = g.newBoss(); s.soldTotal = 400; // havuç + domates açık
  const ev = []; for (let t = 0; t < 700; t++) { const e = g.tickBoss(s, 1, rng); if (e) ev.push(e); if (s.boss.phase === "demand") break; }
  ok(s.boss.warn === 0 && ev[0] === "warn" && ev[1] === "appear", `olay sırası uyarı sonra çıkış (${ev})`);
  const req = s.boss.req; ok(req && Object.keys(req.items).length >= 1 && Object.keys(req.items).every((id) => g.ORDERS.crops[id][1] <= 400), "istek yalnız seviyedeki ürünlerden");
  eq(g.bossShortfall(s), 1, "hiç teslim yokken eksik 1");
  const first = Object.keys(req.items)[0]; s.inventory = { [first]: 3 };
  ok(g.deliverBoss(s), "eldeki mal teslim edilir"); eq(req.given[first], 3, "eksik teslimde eldeki alınır"); ok(!s.inventory[first], "mal envanterden düşer"); ok(g.bossShortfall(s) > 0 && g.bossShortfall(s) < 1, "kısmi eksik oranı");
  s.boss.clock = 0.5; eq(g.tickBoss(s, 1, rng), "attack", "eksik teslimde saldırı"); eq(s.boss.phase, "wait", "saldırıdan sonra bekleme"); eq(s.boss.count, 1, "çıkış sayısı artar");
  s.boss.clock = 0.5; g.tickBoss(s, 1, rng); eq(s.boss.phase, "demand", "ikinci çıkış");
  for (const id in s.boss.req.items) s.inventory[id] = 999; g.deliverBoss(s); eq(g.bossShortfall(s), 0, "tam teslim"); s.boss.clock = 0.5; eq(g.tickBoss(s, 1, rng), "satisfied", "tam teslimde yaratık memnun");
  { // koordinatör yaratığın isteğine odaklanır: ürünü satmaz, ektirir, eldekini teslim eder
    const c = g.newState(); c.boss = g.newBoss(); c.helpers.coord = 1; c.money = 1e6; c.soldTotal = 1e6; c.plots = new Array(9).fill(null);
    c.boss.phase = "demand"; c.boss.req = { items: { tomato: 12 }, given: {}, short: 1 }; c.inventory = { tomato: 5 };
    eq(g.sellableCount(c, "tomato"), 0, "yaratığın istediği ürün satılmaz"); eq(g.coordPick(c).crop, "tomato", "yaratığın ürünü ekilir"); eq(g.coordPick(c).why, "boss", "ekim gerekçesi yaratık");
    c.boss.req.given.tomato = 12; ok(g.coordPick(c).why !== "boss", "istek tamamlanınca yaratık önceliği biter");
  }
  { // Boss 2/3: ceza ve onarım
    const r2 = (() => { let x = 5; return () => (x = (x * 1664525 + 1013904223) % 4294967296) / 4294967296; })();
    const p = g.newState(); p.boss = g.newBoss(); p.soldTotal = 400; p.hens = 4; p.barn = true; p.cows = 2; p.sheep = 0; p.money = 1e6;
    p.plots[0] = { crop: "carrot", growth: 0.5 }; p.boss.phase = "demand"; p.boss.req = { items: { carrot: 10 }, given: {}, short: 1 };
    const res = g.bossPunish(p, r2);
    eq(res.scattered + res.lost, 3, "tam eksik: 9 tarlanın 1/3'ü etkilenir"); eq(res.lost, 1, "etkilenenlerin 1/3'ü yok olur"); eq(res.eaten, 2, "6 hayvanın ~1/4'ü yenir (en az 1)"); eq(p.hens + p.cows + p.sheep, 4, "hayvan sayısı düştü");
    eq(Object.keys(p.boss.broken).length, 3, "3 tarla savaş izi"); ok(Object.keys(p.boss.broken).every((i) => !p.plots[i]), "etkilenen tarla boşalır");
    const q = g.newState(); q.boss = g.newBoss(); q.boss.req = { items: { carrot: 100 }, given: { carrot: 90 }, short: 0.1 }; q.boss.phase = "demand"; q.hens = 1;
    const r3 = g.bossPunish(q, r2); eq(r3.scattered + r3.lost, 1, "az eksik: en az 1 tarla"); eq(r3.eaten, 1, "az eksik: en az 1 hayvan");
    const e = g.newState(); e.boss = g.newBoss(); e.boss.req = { items: { carrot: 5 }, given: {}, short: 1 }; eq(g.bossPunish(e, r2).eaten, 0, "hayvan yoksa yenmez");
    const sc = +Object.keys(p.boss.broken).find((i) => p.boss.broken[i].t === 1), lo = +Object.keys(p.boss.broken).find((i) => p.boss.broken[i].t === 2);
    ok(g.plantBlockReason(p, sc) && !g.plantPlot(p, sc), "yıkık tarlaya ekilmez");
    const m0 = p.money; ok(g.repairPlot(p, sc), "dağılan tarla onarılır"); ok(m0 - p.money > 0 && m0 - p.money < g.plotPrice(p), "onarım normal fiyattan ucuz"); ok(!g.plotBroken(p, sc), "onarılınca iz kalmaz");
    const m1 = p.money; ok(g.repairPlot(p, lo), "yok olan tarla yeniden kurulur"); eq(m1 - p.money, g.plotPrice(p), "yeniden kurma normal fiyat"); eq(g.plotBroken(p, lo).t, 3, "kurulum beklemesi");
    g.tickBoss(p, g.BOSS.rebuildSeconds + 1, r2); ok(!g.plotBroken(p, lo) && !p.plots[lo], "bekleme bitince tarla boş ve kullanılabilir");
    const poor = g.newState(); poor.boss = g.newBoss(); poor.boss.broken[2] = { t: 2, left: 0 }; poor.money = 0; ok(!g.repairPlot(poor, 2), "parasız onarılmaz");
    const sv = g.newState(); sv.boss = g.newBoss(); sv.boss.broken = { 1: { t: 1, left: 0 }, 3: { t: 3, left: 30 }, 99: { t: 1, left: 0 }, 2: { t: 9, left: 0 } }; store[g.CONFIG.saveKey] = JSON.stringify(sv); const sl = g.loadGame();
    ok(sl.boss.broken[1] && sl.boss.broken[1].t === 1 && sl.boss.broken[3].left === 30 && !sl.boss.broken[99] && !sl.boss.broken[2], "savaş izleri kayıttan döner, bozuklar temizlenir");
  }
  { // Boss 5: hero kiralama
    const r5 = (() => { let x = 9; return () => (x = (x * 1664525 + 1013904223) % 4294967296) / 4294967296; })();
    const h = g.newState(); h.boss = g.newBoss(); h.soldTotal = 400; h.money = 100000;
    eq(g.tickHero(h, 1000, r5), null, "ilk çıkıştan önce hero yok"); ok(!g.heroWanted(h), "hero henüz istenmiyor");
    h.boss.clock = 0.5; g.tickBoss(h, 1, r5); g.tickBoss(h, 1, r5); ok(h.boss.hero.clock >= g.BOSS.heroDelay[0] && h.boss.hero.clock <= g.BOSS.heroDelay[1], "ilk çıkıştan 2-3 dk sonrası için hero sayacı kurulur");
    eq(g.tickHero(h, 60, r5), null, "sayaç dolmadan hero yok"); ok(!h.trader, "tüccar henüz gelmedi");
    eq(g.tickHero(h, 200, r5), "hero", "süre dolunca hero haberi"); ok(h.trader && h.trader.offers[0].type === "hero", "tüccar hero teklifiyle gelir"); ok(g.heroWanted(h), "hero kiralanabilir");
    const fee = g.heroFee(h); ok(fee >= g.BOSS.heroBase, "kira en az taban"); ok(g.canAcceptOffer(h, 0), "teklif kabul edilebilir");
    const m = h.money; ok(g.acceptOffer(h, 0), "hero kiralanır"); eq(m - h.money, fee, "kira düşer"); ok(h.boss.hero.hired && h.trader.offers[0].done, "hero hazır, teklif tamam"); ok(!g.hireHero(h), "iki kez kiralanmaz");
    h.boss.clock = 0.5; h.boss.req = { items: { carrot: 50 }, given: {}, short: 1 }; h.boss.phase = "demand"; h.plots[0] = { crop: "carrot", growth: 1 };
    eq(g.tickBoss(h, 1, r5), "repelled", "kiralık hero saldırıyı püskürtür"); eq(h.boss.hero.cuts, 1, "kesim sayılır"); ok(!h.boss.hero.hired, "kira tüketilir"); const nb = Object.keys(h.boss.broken).length; ok(nb > 0 && nb < 3, `ilk kesimde hasar yarıya iner (${nb} tarla)`); ok(g.heroWanted(h) && h.boss.hero.clock !== null, "2. kesim için tüccar yeniden hero getirecek");
    h.money = 1e6; ok(g.heroFee(h) > fee * 1.2 || g.heroFee(h) === Math.ceil(Math.max(g.BOSS.heroBase, h.soldTotal * g.BOSS.heroRate) * g.BOSS.heroCutMult), "2. kesimde kira tekrar ve daha yüksek");
    ok(g.hireHero(h), "2. kesim için tekrar kiralanır");
    const poor = g.newState(); poor.boss = g.newBoss(); poor.boss.hero.on = true; poor.money = 0; ok(!g.hireHero(poor), "parasız kiralanmaz");
    const s2 = g.newState(); s2.boss = g.newBoss(); s2.boss.hero.on = true; const f1 = g.heroFee(s2); s2.boss.session = 2; ok(g.heroFee(s2) > f1, "kira her oturumda artar");
    const sv = g.newState(); sv.boss = g.newBoss(); sv.boss.hero = { on: true, clock: null, hired: true, cuts: 1 }; sv.trader = { left: 100, offers: [{ type: "hero", give: {}, get: {}, pay: 0, done: true }] }; store[g.CONFIG.saveKey] = JSON.stringify(sv); const sl2 = g.loadGame();
    ok(sl2.boss.hero.on && sl2.boss.hero.hired && sl2.boss.hero.cuts === 1 && sl2.trader && sl2.trader.offers[0].type === "hero", "hero durumu ve teklifi kayıttan döner");
    sv.boss.hero = { on: false, clock: "x", hired: true, cuts: -3 }; store[g.CONFIG.saveKey] = JSON.stringify(sv); const sl3 = g.loadGame(); ok(!sl3.boss.hero.on && !sl3.boss.hero.hired && sl3.boss.hero.clock === null && sl3.boss.hero.cuts === 0, "bozuk hero alanı temizlenir");
  }
  { // Boss 6: hero savaşı, oturum sonu ve savaş izleri
    const r6 = (() => { let x = 3; return () => (x = (x * 1664525 + 1013904223) % 4294967296) / 4294967296; })();
    const w = g.newState(); w.boss = g.newBoss(); w.soldTotal = 400; w.money = 1e7; w.hens = 4; w.barn = true; w.cows = 2; w.greenhouse = 2; w.hives = 2; w.orchard[0] = { age: 0, clock: 0 };
    const demand = () => { w.boss.phase = "demand"; w.boss.clock = 0.5; w.boss.req = { items: { carrot: 50 }, given: {}, short: 1 }; };
    w.boss.hero.on = true; g.hireHero(w); eq(w.boss.hero.tier, 1, "hero seviyesi oturumdur");
    demand(); eq(g.tickBoss(w, 1, r6), "repelled", "oturum 1, 1. kesim: yaratık kaçar"); eq(w.boss.session, 1, "oturum sürer"); ok(!w.boss.hero.hired, "kira tüketildi");
    ok(g.hireHero(w), "2. kesim için hero tekrar kiralanır"); demand();
    eq(g.tickBoss(w, 1, r6), "killed", "oturum 1, 2. kesim: yaratık ölür"); eq(w.boss.session, 2, "yeni oturum"); eq(w.boss.count, 0, "yeni yaratık"); eq(w.boss.phase, "wait", "yeni yaratık bekleme aşamasında"); eq(w.boss.clock, g.BOSS.firstAppear, "yeni yaratık 10 dk sonra çıkar");
    ok(Object.values(w.boss.broken).filter((b) => b.t === 2).length >= 2, "savaş izi: en az 2 tarla yok oldu"); ok(w.greenhouse === 1 && w.hives === 1 && !w.orchard[0], "savaş izi: sera, kovan, meyve ağacı yıkıldı"); ok(w.hens + w.cows < 6, "savaş izi: hayvan yenir"); ok(w.money > 0 && w.plots.length >= 9, "çiftlik sıfırlanmaz");
    ok(w.boss.hero.hired && w.boss.hero.tier === 1 && !g.heroWanted(w), "hero kalır (eski seviyede)");
    demand(); eq(g.tickBoss(w, 1, r6), "fled", "oturum 2: eski hero yetmez, kaçar"); ok(!w.boss.hero.hired && g.heroWanted(w) && w.boss.hero.clock !== null, "daha güçlü hero kiralama talebi çıkar");
    const f1 = g.heroFee(w); ok(g.hireHero(w), "güçlü hero kiralanır"); eq(w.boss.hero.tier, 2, "hero seviyesi 2"); demand();
    eq(g.tickBoss(w, 1, r6), "killed", "oturum 2: güçlü hero yengeci öldürür"); eq(w.boss.session, 3, "oturum 3'e geçilir");
    ok(g.bossInterval(0, 3) < g.bossInterval(0, 1), "yaratık oturumla daha agresif (aralık kısalır)");
    const nh = g.newState(); nh.boss = g.newBoss(); nh.boss.phase = "demand"; nh.boss.clock = 0.5; nh.boss.req = { items: { carrot: 50 }, given: {}, short: 1 }; eq(g.tickBoss(nh, 1, r6), "attack", "heroyuz saldırıda ceza"); eq(nh.boss.session, 1, "hero yokken oturum bitmez");
    const sv = g.newState(); sv.boss = g.newBoss(); sv.boss.session = 2; sv.boss.hero = { on: true, clock: null, hired: true, cuts: 0, tier: 1 }; store[g.CONFIG.saveKey] = JSON.stringify(sv); const sl = g.loadGame(); ok(sl.boss.session === 2 && sl.boss.hero.tier === 1 && sl.boss.hero.hired, "oturum ve hero seviyesi kayıttan döner");
  }
  const before = s.boss.clock; g.advance(s, 600); eq(s.boss.clock, before, "advance (çevrimdışı oynatma) yaratığı ilerletmez");
  const mid = g.newState(); mid.boss = { session: 1, count: 2, phase: "demand", clock: 100, warn: 0, req: { items: { carrot: 30, tomato: 99999999999 }, given: { carrot: 5 }, short: 1 } }; store[g.CONFIG.saveKey] = JSON.stringify(mid); const L = g.loadGame();
  eq(L.boss.phase, "demand", "istek kayıttan dönünce sürer"); eq(L.boss.req.given.carrot, 5, "verilen miktar korunur");
  mid.boss = { phase: "demand", req: { items: { yok: 5 } } }; store[g.CONFIG.saveKey] = JSON.stringify(mid); eq(g.loadGame().boss.phase, "wait", "bozuk istek temizlenir");
  const f43 = JSON.parse(fs.readFileSync(path.join(__dirname, "fixtures", "save-v43.json"), "utf8")); store[g.CONFIG.saveKey] = JSON.stringify(f43); const F = g.loadGame();
  eq(F.version, g.CONFIG.saveVersion, "v43 fixture yüklenir"); eq(F.boss.phase, "demand", "v43: boss isteği"); eq(F.boss.session, 1, "v43: oturum");
  eq(F.village.ore, 0, "v43: köy boş başlar"); eq(F.village.tool, 0, "v43: alet yok");
  const f44 = JSON.parse(fs.readFileSync(path.join(__dirname, "fixtures", "save-v44.json"), "utf8")); store[g.CONFIG.saveKey] = JSON.stringify(f44); const V = g.loadGame();
  eq(V.version, g.CONFIG.saveVersion, "v44 fixture yüklenir"); eq(V.village.ore, 5, "v44: cevher korunur"); eq(V.village.wood, 3, "v44: odun korunur"); eq(V.village.tool, 2, "v44: alet korunur");
  { const w0 = g.newState(); g.tickVillage(w0, 99999); eq(w0.village.ore, 0, "maden kapalıyken cevher birikmez"); eq(g.CONFIG.mineEnabled, false, "maden varsayılan kapalı"); ok(!g.achActive().some((a) => a.mine), "maden başarımları kapalıyken gizli"); ok(g.ACHIEVEMENTS.some((a) => a.id === "orefull"), "maden başarımı tanımı durur");
    const z = g.newState(); z.village.ore = g.VILLAGE.cap; ok(!g.checkAchievements(z).includes("Dolu ocak"), "kapalıyken Dolu ocak kazanılmaz"); }
  g.CONFIG.mineEnabled = true;
  { const w = g.newState(); g.tickVillage(w, g.VILLAGE.oreEvery * 2); eq(w.village.ore, 2, "köy: cevher zamanla üretilir"); eq(w.village.wood, 1, "köy: odun zamanla üretilir (24 sn)");
    eq(g.smithMake(w), true, "demirci alet yapar"); eq(w.village.ore, 0, "demirci cevher harcar"); eq(w.village.tool, 1, "demirci alet verir"); eq(g.smithMake(w), false, "malzeme yoksa alet yapılmaz");
    { w.village.tool = 0; const m0 = g.sellMult(w); w.village.tool = 4; eq(Math.round((g.sellMult(w) / m0 - 1) * 1000) / 10, 2, "alet: 4 alet = +%2 satış geliri"); w.village.tool = 99; eq(Math.round((g.toolSellMult(w) - 1) * 1000) / 10, 5, "alet bonusu +%5 ile sınırlı"); w.village.tool = 1; }
    { const n = g.PAZAR.villages[0][0]; eq(g.friendLevel(w, n), 0, "dostluk 0 başlar"); let up = 0; for (let i = 0; i < g.PAZAR.friendEvery; i++) up = g.friendAdd(w, n); eq(up, 1, "8. satışta dostluk 1. seviye"); eq(g.friendMult(w, n), 1.04, "1. seviye +%4"); for (let i = 0; i < 999; i++) g.friendAdd(w, n); eq(g.friendLevel(w, n), 5, "dostluk en çok 5"); eq(g.friendLevel(w, g.PAZAR.villages[1][0]), 0, "dostluk köye özel");
      store[g.CONFIG.saveKey] = JSON.stringify(w); eq(g.loadGame().village.friend[n], 1007, "dostluk kayıttan yüklenir"); w.village.friend = { [n]: "x" }; store[g.CONFIG.saveKey] = JSON.stringify(w); eq(g.loadGame().village.friend[n], 0, "bozuk dostluk 0'a iner"); }
    g.tickVillage(w, 99999); ok(w.village.ore <= g.VILLAGE.cap && w.village.wood <= g.VILLAGE.cap, "köy deposu sınırı aşmaz"); }
  g.CONFIG.mineEnabled = false;
  // Giriş serisi tarifleri: 3. gün Köy Çorbası, 5. gün Mısır Ekmeği, 7. gün Usta dövme; yalnızca seriyle açılır, açılınca kalıcı ve tekrar yapılabilir
  { const D = 86400000, t0 = 20000 * D + 5000, x = g.newState(), soup = g.RECIPES.find((r) => r.output === "village_soup"), bread = g.RECIPES.find((r) => r.output === "corn_bread");
    x.inventory = { potato: 9, carrot: 9, tomato: 9, corn: 9, egg: 20 }; ok(!g.canCraft(x, soup) && !g.canCraft(x, bread), "tarifler giriş ödülü olmadan yapılamaz"); ok(!g.recipePool(x).some((r) => r.daily), "kilitli tarifler listede görünmez");
    for (let d = 0; d < 2; d++) g.claimDaily(x, t0 + d * D); ok(!g.canCraft(x, soup), "2. günde tarif henüz kapalı");
    let r = g.claimDaily(x, t0 + 2 * D); ok(r.recipe === "village_soup" && r.recipeNew && x.daily.recipes.village_soup, "3. gün Köy Çorbası açılır");
    ok(g.canCraft(x, soup) && g.craft(x, soup) && g.craft(x, soup) && x.inventory.village_soup >= 2, "açılan tarif tekrar tekrar yapılır"); ok(!g.canCraft(x, bread), "5. günden önce Mısır Ekmeği kapalı");
    g.claimDaily(x, t0 + 3 * D); r = g.claimDaily(x, t0 + 4 * D); ok(r.recipe === "corn_bread" && g.canCraft(x, bread), "5. gün Mısır Ekmeği açılır");
    ok(!g.masterOpen(x), "7. günden önce Usta dövme kapalı"); x.village.ore = 9; x.village.wood = 9; ok(!g.smithMaster(x), "kapalıyken Usta dövme yapılmaz");
    g.claimDaily(x, t0 + 5 * D); r = g.claimDaily(x, t0 + 6 * D); ok(r.recipe === "smith" && g.masterOpen(x), "7. gün Usta dövme açılır");
    const t1 = x.village.tool; ok(g.smithMaster(x) && x.village.tool === t1 + g.VILLAGE.masterTools && x.village.ore === 9 - g.VILLAGE.masterOre, "Usta dövme 3 cevher + 1 odundan 2 alet yapar");
    g.claimDaily(x, t0 + 7 * D + 0); g.claimDaily(x, t0 + 8 * D); r = g.claimDaily(x, t0 + 9 * D); ok(r.recipe === "village_soup" && !r.recipeNew, "ikinci turda tarif yeniden 'yeni' sayılmaz");
    store[g.CONFIG.saveKey] = JSON.stringify(x); g.saveGame(x); const L = g.loadGame(); ok(L.daily.recipes.village_soup && L.daily.recipes.corn_bread && L.daily.recipes.smith && g.canCraft({ ...L, inventory: { potato: 1, carrot: 3, tomato: 2 } }, soup), "açılan tarifler kayıttan döner");
    const bad = g.newState(); bad.daily.recipes = { smith: true, yok: true, village_soup: 5 }; g.saveGame(bad); const B = g.loadGame(); ok(B.daily.recipes.smith && !B.daily.recipes.yok, "bozuk tarif kaydı temizlenir");
    const f44 = JSON.parse(fs.readFileSync(path.join(__dirname, "fixtures", "save-v44.json"), "utf8")); store[g.CONFIG.saveKey] = JSON.stringify(f44); const V = g.loadGame(); ok(V.daily.recipes && Object.keys(V.daily.recipes).length === 0, "eski kayıtta açılmış giriş tarifi yok"); }
  const old = JSON.parse(fs.readFileSync(path.join(__dirname, "fixtures", "save-v36.json"), "utf8")); store[g.CONFIG.saveKey] = JSON.stringify(old); const O = g.loadGame();
  eq(O.boss.phase, "wait", "eski kayıtta yaratık bekleme aşamasında başlar"); eq(O.boss.clock, g.BOSS.firstAppear, "eski kayıtta ilk çıkış 10 dk");
  { // Ekim işi Ekici'nin: Ekici varken Çiftçi yalnız toplar; Ekici yoksa Çiftçi eskisi gibi yeniden eker
    const a = g.newState(); a.farmers = 1; a.helpers.planter = 1; a.plots[0] = { crop: "carrot", growth: 1 }; a.farmerClock = 5.9; a.helperClocks.planter = 0; g.advance(a, 0.2);
    ok(!a.plots[0] && a.harvests === 1, "Ekici varken Çiftçi toplar ama ekmez"); a.helperClocks.planter = 4.9; g.advance(a, 0.2); ok(a.plots[0] && a.plots[0].growth < 0.1, "boş tarlayı Ekici eker");
    const b = g.newState(); b.farmers = 1; b.plots[0] = { crop: "carrot", growth: 1 }; b.farmerClock = 5.9; g.advance(b, 0.2); ok(b.plots[0] && b.harvests === 1, "Ekici yokken Çiftçi yeniden eker (erken oyun)"); }
  { // Koordinatör mevsimlik melez: önceliği yokken uygun melezi üretir, ekilir; yeni tarifler tutarlı
    ok(g.HYBRIDS.length >= 30, "melez tarif sayısı arttı"); ok(g.HYBRIDS.every((x) => g.CROPS[x.a] && g.CROPS[x.b] && x.a !== x.b), "tüm tariflerde iki farklı ebeveyn");
    ok(["spring", "summer", "autumn", "winter"].every((sn) => g.HYBRIDS.some((x) => { const c = g.EVOLVED_CROPS[x.crop]; return !c.plantSeasons || c.plantSeasons.includes(sn); })), "her mevsimde ekilebilir melez var");
    const mk = () => { const x = g.newState(); x.money = 1e7; x.soldTotal = 5e7; x.factories = { lab: 1 }; x.helpers.coord = 1; x.helpers.planter = 1; x.farmers = 2; x.plots = new Array(9).fill(null); x.settings.plantMode = "selected"; x.orders = []; return x; };
    const c = mk(); for (let i = 0; i < 12 && !Object.keys(c.hybrids).length; i++) { c.helperClocks.coord = 14.9; g.advance(c, 0.3); } // önce tesis alımı gibi işler sırayla biter
    const hk = Object.keys(c.inventory).filter((id) => g.EVOLVED[id] && g.EVOLVED[id].hybrid);
    ok(hk.length === 1 && c.inventory[hk[0]] >= 1 && c.hybrids && Object.keys(c.hybrids).length === 1, "Koordinatör boştayken melez üretir (" + hk + ")");
    c.helperClocks.planter = 4.9; g.advance(c, 0.2); ok(c.plots.some((p) => p && g.EVOLVED[p.crop] && g.EVOLVED[p.crop].hybrid), "Ekici üretilen melezi eker");
    const season = g.currentSeason(c).id, ec = g.EVOLVED_CROPS[hk[0]]; ok(!ec.plantSeasons || ec.plantSeasons.includes(season), "melez mevsime uygun");
    for (let i = 0; i < 40; i++) { c.helperClocks.planter = 4.9; g.advance(c, 0.2); } ok(c.plots.filter((p) => p && g.EVOLVED[p.crop] && g.EVOLVED[p.crop].hybrid).length <= 5, "melez en çok tarlaların yarısına ekilir");
    const d = mk(); d.helpers.coord = 0; for (let i = 0; i < 12; i++) { d.helperClocks.coord = 14.9; g.advance(d, 0.3); } ok(!Object.keys(d.hybrids).length, "Koordinatör yokken melez üretilmez");
    const e = mk(); e.factories = {}; for (let i = 0; i < 12; i++) { e.helperClocks.coord = 14.9; g.advance(e, 0.3); } ok(!Object.keys(e.hybrids).length, "Melezlik yokken melez üretilmez");
    const f = mk(); f.money = 300; for (let i = 0; i < 12; i++) { f.helperClocks.coord = 14.9; g.advance(f, 0.3); } ok(!Object.keys(f.hybrids).length, "para dar ise melez üretilmez");
    const hs = mk(), tg = g.coordHybridTarget(hs); hs.inventory[tg.crop] = 9; eq(g.sellableCount(hs, tg.crop), 9 - g.HYBRID_QTY, "satıcı hedef melezin tohum payını satmaz"); hs.settings.coordOn = false; eq(g.sellableCount(hs, tg.crop), 9, "Koordinatör kapalıyken pay yok"); }
  { // yürüyen yardımcılar: iş tarlaya varınca (finishHelperJob) yapılır, çiftçi ve ekici aynı tarlayı seçmez
    const w = g.newState(); w.farmers = 1; w.helpers.planter = 1; w.farmerClock = 6; w.helperClocks.planter = 5; w.plots[0] = { crop: "carrot", growth: 1 }; w.plots[1] = null;
    g.setHelperWalk(true); g.advance(w, 0.01);
    eq(g.helperJobs.length, 2, "iki iş kaydı açıldı"); ok(w.plots[0].growth >= 1 && !w.plots[1], "iş figür varmadan yapılmadı"); ok(g.helperJobs[0].plot !== g.helperJobs[1].plot, "farklı tarlalar");
    for (const j of g.helperJobs.slice()) g.finishHelperJob(w, j);
    ok(!w.plots[0], "çiftçi varınca topladı, ekici varken ekmedi"); ok(w.plots[1] && w.plots[1].growth === 0, "ekici varınca ekti");
    g.advance(w, 9); g.setHelperWalk(false); eq(g.helperJobs.length, 0, "kapatınca kayıtlar temizlenir"); }
  { // balık siparişi kayıt koruması, toplu onarım, tesis/melez geç oyun primi ve maden başarım filtresi
    const fo = g.newState(); fo.orders[0] = { items: { sardine: 3 }, points: 0, mult: 2, left: 200 };
    g.saveGame(fo); const san = g.loadGame(); eq(san.orders[0].items && san.orders[0].items.sardine, 3, "balık siparişi kayıt sonrası korunur");
    const rp = g.newState(); rp.money = 1e6; rp.boss.broken = { 0: { t: 1, left: 0 }, 1: { t: 2, left: 0 } };
    eq(g.brokenRepairSummary(rp).count, 2, "2 hasarlı tarla sayılır");
    eq(g.repairAllPlots(rp), 2, "repairAllPlots 2 tarlayı onarır");
    ok(!rp.boss.broken[0] && rp.boss.broken[1] && rp.boss.broken[1].t === 3, "dağılmış silinir, yok olmuş kuruluma geçer");
    const lg = g.newState(); lg.soldTotal = 1e8;
    ok(g.itemPrice(lg, "flour") > g.itemPrice(lg, "corn") * 2, "geç oyunda un (2 mısır) ham mısırdan kârlı kalır");
    g.CONFIG.mineEnabled = false; ok(!g.achActive().some((a) => a.id === "friend5"), "maden kapalıyken friend5 gizli");
    ok(!!g.SFX.boss, "boss ses efekti tanımlı"); }
}
console.log(failed ? `${failed} hata` : "tüm kontroller geçti");
process.exit(failed ? 1 : 0);
