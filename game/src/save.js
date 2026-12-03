// Sürüm numaralı localStorage kaydı.
// Yeni sürüm çıkınca MIGRATIONS[eskiSürüm] eski kaydı bir üst sürüme çevirir.
const MIGRATIONS = {
  // v1 -> v2: tarlalar plantedAt yerine growth (0..1) tutar, mevsim saati eklendi
  1: (s) => ({
    ...s,
    version: 2,
    seasonClock: 0,
    plots: (Array.isArray(s.plots) ? s.plots : []).map((p) => {
      if (!p || !CROPS[p.crop]) return null;
      return { crop: p.crop, growth: Math.min((Date.now() - p.plantedAt) / (CROPS[p.crop].growSeconds * 1000), 1) };
    }),
  }),
  // v2 -> v3: çiftçi otomasyonu
  2: (s) => ({ ...s, version: 3, farmers: 0, farmerClock: 0 }),
  // v3 -> v4: birleştirme, koleksiyon, saklanan ürünler
  3: (s) => ({ ...s, version: 4, crafted: {}, hold: {} }),
  // v4 -> v5: yetenek ağacı
  4: (s) => ({ ...s, version: 5, skills: {}, skillPoints: 0, harvests: 0, soldTotal: 0, sellPointsGiven: 0 }),
  // v5 -> v6: hasat puanı artık giderek zorlaşır; eski kuralla (10 hasat = 1 puan) verilenler sayılmış olur
  5: (s) => ({ ...s, version: 6, harvestPointsGiven: Math.floor((s.harvests || 0) / 10), sellPointsGiven: Math.floor((s.soldTotal || 0) / CONFIG.sellPerPoint) }),
  // v6 -> v7: hareketli karakter ve çanta
  6: (s) => ({ ...s, version: 7, player: { x: 120, y: 205, facing: 1 }, carry: {} }),
  // v7 -> v8: yetenek ağacı 6 gen olarak yeniden tasarlandı; eski yeteneklere harcanan puanlar iade edilir
  7: (s) => {
    const OLD = { g1: 1, g2: 2, g3: 4, h1: 1, h2: 2, h3: 4, s1: 2, s2: 4, s3: 8, p1: 2, p2: 4, p3: 8, m1: 3, m2: 3, m3: 3, w1: 4, w2: 8, w3: 12, c1: 3, c2: 6, c3: 12 };
    let refund = 0;
    for (const id in s.skills || {}) refund += OLD[id] || 0;
    return { ...s, version: 8, skills: {}, skillPoints: (Number.isFinite(s.skillPoints) ? s.skillPoints : 0) + refund };
  },
  // v8 -> v9: satıcı ve ekici yardımcıları
  8: (s) => ({ ...s, version: 9, helpers: { seller: 0, planter: 0 }, helperClocks: { seller: 0, planter: 0 } }),
  // v9 -> v10: kümes ve tavuklar
  9: (s) => ({ ...s, version: 10, hens: 0, henClock: 0 }),
  // v10 -> v11: balıkçı yardımcısı
  15: (s) => ({ ...s, version: 16, upgrades: { growth: 0, sell: 0, harvest: 0 } }),
  16: (s) => ({ ...s, version: 17, orders: [] }),
  28: (s) => ({ ...s, version: 29, supply: {} }), // K74: arz-talep doygunluk sayaçları
  32: (s) => ({ ...s, version: 33, perkFee: 0 }), // K63: Altın Tohum ağacı, yeniden dağıtım bedeli (eski güçler olduğu gibi kalır)
  43: (s) => ({ ...s, version: 44, village: newVillage() }), // Maden köyü: cevher, odun, alet
  42: (s) => ({ ...s, version: 43, boss: newBoss() }), // Boss 1: yaratık zamanlayıcısı
  41: (s) => ({ ...s, version: 42, coordSkip: {} }), // T109: Koordinatörün ekmeyeceği ürünler
  40: (s) => ({ ...s, version: 41, factories: {}, factoryClock: {} }), // K103: işleme tesisleri
  39: (s) => ({ ...s, version: 40, daily: { last: 0, streak: 0, shards: 0 }, weekly: { week: 0, base: 0, done: 0, total: 0 } }), // K102: günlük giriş ve haftalık etkinlik
  38: (s) => ({ ...s, version: 39, hybrids: {} }), // K96: keşfedilen melezler
  37: (s) => ({ ...s, version: 38, goalsDone: {} }), // K95: hedef zinciri
  36: (s) => ({ ...s, version: 37, settings: { ...(s.settings || {}), lang: "tr" } }), // K72: dil ayarı
  35: (s) => ({ ...s, version: 36, legend: { seals: 0, count: 0 } }), // K71: Efsane Çiftlik
  34: (s) => ({ ...s, version: 35, hives: 0, hiveClock: 0, sheep: 0, sheepClock: 0, sheepFeed: 0, stats: { ...(s.stats || {}), honey: 0, wool: 0 } }), // K66: kovan ve koyun
  31: (s) => ({ ...s, version: 32, defenses: { cover: 0, scarecrow: 0, well: 0 } }), // K62: hava karşı önlemleri
  33: (s) => ({ ...s, version: 34, records: { ...(s.records || {}), rateHist: [], srcSold: {}, tourHist: [] } }), // T87: istatistik grafik verisi
  30: (s) => ({ ...s, version: 31, records: { playTime: 0, tourTime: 0, bestTour: 0, bestRate: 0, bestSale: 0, winT: 0, winSold: s.soldTotal || 0, harvests: {} } }), // K61: istatistik ve rekorlar (sıfırdan başlar)
  29: (s) => ({ ...s, version: 30, seedBag: {} }), // K77: tüccardan alınan tohumlar
  27: (s) => ({ ...s, version: 28, trader: null, traderClock: TRADER.minGap + 60, stats: { ...(s.stats || {}), trades: 0 } }), // K59: gezgin tüccar
  25: (s) => ({ ...s, version: 26, stats: { ...(s.stats || {}), festivals: 0 } }), // K58: festival sayacı
  26: (s) => ({ ...s, version: 27, tutorial: { step: 0, done: !!((s.harvests || 0) > 0 || (s.soldTotal || 0) > 0 || (s.guide || 0) > 0 || (Array.isArray(s.plots) && s.plots.some((p) => p))), manual: false } }), // T66: öğretici ilerlemesi (eski oyuncular için bitmiş sayılır)
  24: (s) => ({ ...s, version: 25, bait: 0, caught: {} }), // K56: yem seviyesi ve tutulan balık sayıları
  23: (s) => ({ ...s, version: 24, settings: { ...(s.settings || {}), music: true, volume: 7 } }), // T52: müzik ve ses seviyesi
  22: (s) => ({ ...s, version: 23, settings: { ...(s.settings || {}), bigText: false, contrast: false, colorblind: false } }), // T42: erişilebilirlik ayarları
  21: (s) => ({ ...s, version: 22, quests: [], stats: { ...(s.stats || {}), quests: 0 } }),
  20: (s) => ({ ...s, version: 21, orchard: [null, null, null, null], stats: { ...(s.stats || {}), fruit: 0 } }),
  19: (s) => ({ ...s, version: 20, guide: 0 }), // eski kayıtlar: adımlar koşullara göre otomatik ilerler
  18: (s) => ({ ...s, version: 19, barn: false, cows: 0, cowClock: 0, cowFeed: 0, stats: { ...(s.stats || {}), milk: 0 } }),
  17: (s) => ({ ...s, version: 18, perks: {}, prestige: { ...(s.prestige || {}), base: Math.floor(Number(s.prestige && s.prestige.seeds) || 0) } }),
  14: (s) => ({ ...s, version: 15, settings: { sound: true } }),
  13: (s) => ({ ...s, version: 14, prestige: { seeds: 0, count: 0, soldAtLast: 0, base: 0 } }),
  12: (s) => ({ ...s, version: 13, greenhouse: 0 }),
  11: (s) => ({ ...s, version: 12, achievements: {}, stats: { eggs: 0, fish: 0, goldenFish: 0, golden: 0, orders: 0 } }),
  10: (s) => ({ ...s, version: 11, helpers: { ...(s.helpers || {}), fisher: 0 }, helperClocks: { ...(s.helperClocks || {}), fisher: 0 } }),
};

function newState() {
  return {
    version: CONFIG.saveVersion,
    money: CONFIG.startMoney,
    // plots[i] = null (boş) ya da { crop, growth } (growth 0..1)
    plots: new Array(EXPANSION.startPlots).fill(null),
    inventory: {}, // depodaki ürünler
    carry: {}, // karakterin çantası (depoya bırakılana kadar)
    player: { x: 120, y: 205, facing: 1 }, // dünya koordinatı (world.js)
    seasonClock: 0, // oyun içi saniye
    farmers: 0,
    farmerClock: 0,
    helpers: { seller: 0, planter: 0, fisher: 0, coord: 0 }, // çiftçi dışındaki yardımcıların sayısı
    helperClocks: { seller: 0, planter: 0, fisher: 0, coord: 0 },
    upgrades: { growth: 0, sell: 0, harvest: 0 }, // yatırım seviyeleri
    settings: { sound: true, music: true, volume: 7, daylight: true, haptic: true, reduceMotion: false, lowPower: false, plantMode: "best", harvestOrder: "first", sellerOn: true, sellMin: 1, feedFirst: false, coordOn: true, coordFocus: "orders", bigText: false, contrast: false, colorblind: false, lang: "tr" }, // ses; yardımcı davranışları (HELPER_SETTINGS)
    prestige: { seeds: 0, count: 0, soldAtLast: 0, base: 0 }, // Altın Tohum, doğuş sayısı, son doğuştaki toplam satış
    legend: { seals: 0, count: 0 }, // K71: Efsane Mührü sayısı ve Efsane sıfırlaması sayısı
    perkFee: 0, // K63: yeniden dağıtımda kalıcı kaybolan tohum
    perks: {}, // Altın Tohum yükseltmeleri: id -> seviye (PERKS)
    greenhouse: 0, // sera seviyesi (0-3)
    achievements: {}, // id -> true
    treeRefund: 0, // K100: ağaç yenilenince iade edilen puan; açılışta bir kez bildirilir
    hybrids: {}, // K96: keşfedilen melezler (HYBRIDS): id -> true; yeniden doğuşta kalır
    factories: {}, factoryClock: {}, // K103: tesis id -> seviye; üretim sayacı (yeniden doğuşta sıfırlanır)
    daily: { last: 0, streak: 0, shards: 0, recipes: {} }, weekly: { week: 0, base: 0, done: 0, total: 0 }, // K102: kalıcı; recipes: giriş ödülüyle açılan tarifler
    goalsDone: {}, // K95: biten zincir hedefleri (GOALS): id -> true; yeniden doğuşta kalır
    stats: { eggs: 0, fish: 0, goldenFish: 0, golden: 0, orders: 0, milk: 0, fruit: 0, quests: 0, festivals: 0, trades: 0, honey: 0, wool: 0 }, // başarımlar için sayaçlar
    bait: 0, // olta yemi seviyesi (FISHING.bait); yeniden doğuşta kalır
    caught: {}, // tutulan balık türü -> adet (koleksiyon)
    orders: [], // pazar siparişleri (data/orders.js); boşsa canlı oyunda doldurulur
    quests: [], // günlük görevler (QUESTS): { type, target, progress, seen, left } ya da { wait }; boşsa canlı oyunda doldurulur
    guide: 0, // rehber adımı (GUIDE), yalnızca ilerler
    tutorial: { step: 0, done: false, manual: false }, // T66: oklu öğretici (TUTORIAL_STEPS): adım, bitti mi, elle kip (tekrar)
    barn: false, // ahır alındı mı
    cows: 0, // ahırdaki inek sayısı
    hives: 0, hiveClock: 0, // K66: kovan sayısı ve bal sayacı
    sheep: 0, sheepClock: 0, sheepFeed: 0, // K66: koyun, yün sayacı, yenmiş kelemden kalan yün hakkı
    cowClock: 0,
    orchard: [null, null, null, null], // ağaç yuvaları: null ya da { age, clock } (ORCHARD.trees ile aynı sıra)
    cowFeed: 0, // yenmiş mısırdan kalan süt hakkı
    hens: 0, // kümesteki tavuk sayısı
    henClock: 0,
    crafted: {}, // evrimleşmiş ürün -> kaç kez birleştirildi (>0 = keşfedildi)
    coordSkip: {}, // T109: Koordinatör bu ekinleri piyasa için ekmez (elle)
    hold: {}, // ürün -> true ise "Hepsini sat" atlar
    skills: {}, // id -> true
    skillPoints: 0,
    harvests: 0,
    soldTotal: 0,
    harvestPointsGiven: 0,
    sellPointsGiven: 0,
    golden: null, // geçici: Altın Başak { i, left }, kaydedilmez
    goldenClock: 60, // geçici: sonraki başağa kalan süre
    boostLeft: 0, // geçici: büyüme çarpanı kalan süre
    defenses: { cover: 0, scarecrow: 0, well: 0 }, // K62: karşı önlem seviyeleri (DEFENSES)
    records: { playTime: 0, tourTime: 0, bestTour: 0, bestRate: 0, bestSale: 0, winT: 0, winSold: 0, harvests: {}, rateHist: [], srcSold: {}, tourHist: [] }, // K61: istatistik ve rekorlar (doğuşta kalır)
    seedBag: {}, // K77: ürün -> tüccardan alınan tohum adedi
    supply: {}, // K74: ürün -> doygunluk sayacı (satılan adet, zamanla boşalır); kaydedilir
    market: null, // geçici: ürün -> talep çarpanı (MARKET), kaydedilmez
    marketClock: 60, // geçici: sonraki talep değişimine kalan süre
    weather: null, // geçici: { type, left }, kaydedilmez
    weatherClock: 240, // geçici: sonraki olaya kalan süre
    village: newVillage(), // maden köyü (VILLAGE): { ore, wood, tool, oreClock, woodClock }; kaydedilir
    boss: newBoss(), // yaratık (BOSS): { session, count, phase, clock, warn, req }; kaydedilir, çevrimdışı ilerlemez
    festival: null, // geçici: Hasat Festivali { left }, kaydedilmez
    trader: null, // gezgin tüccar (TRADER): { left, offers } ya da null; çevrimdışı ilerlemez
    traderClock: TRADER.minGap + 60,
    festivalClock: FESTIVAL.minGap + 60, // geçici: sonraki festivale kalan süre (ilk festival 20. dakikadan sonra)
    fishing: null, // geçici: olta durumu, kaydedilmez
    selectedCrop: CROP_ORDER[0],
    savedAt: Date.now(),
  };
}

// Bozuk ya da eski/elle değiştirilmiş kaydı güvenli hâle getir: sayılar sonlu ve eksi değil, bilinmeyen ürün/yetenek atılır
function sanitize(s) {
  const d = newState();
  const LIMIT = 1e12; // makul üst sınır: içe aktarılan kayıtla sonsuz çarpan/para kazanılamaz
  const num = (v, def, min = 0, max = LIMIT) => (Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : def);
  for (const k of ["money", "seasonClock", "farmerClock", "skillPoints", "harvests", "soldTotal", "harvestPointsGiven", "sellPointsGiven"]) {
    s[k] = num(s[k], d[k]);
  }
  for (const k of ["skillPoints", "harvests", "harvestPointsGiven", "sellPointsGiven"]) s[k] = Math.floor(s[k]);
  s.farmers = Math.floor(num(s.farmers, 0, 0, 1000));
  const st = s.stats && typeof s.stats === "object" ? s.stats : {};
  s.stats = {};
  for (const k of ["eggs", "fish", "goldenFish", "golden", "orders", "milk", "fruit", "quests", "festivals", "trades", "honey", "wool"]) s.stats[k] = Math.floor(num(st[k], 0));
  const dfs = s.defenses && typeof s.defenses === "object" ? s.defenses : {};
  s.defenses = {};
  for (const id of DEFENSE_ORDER) s.defenses[id] = Math.floor(num(dfs[id], 0, 0, DEFENSES[id].costs.length));
  const rc = s.records && typeof s.records === "object" ? s.records : {}, rh = rc.harvests && typeof rc.harvests === "object" ? rc.harvests : {};
  s.records = { playTime: num(rc.playTime, 0, 0, 1e10), tourTime: num(rc.tourTime, 0, 0, 1e10), bestTour: Math.round(num(rc.bestTour, 0, 0, 1e10)), bestRate: Math.round(num(rc.bestRate, 0, 0, 1e12)), bestSale: Math.round(num(rc.bestSale, 0, 0, 1e13)), winT: num(rc.winT, 0, 0, 60), winSold: num(rc.winSold, 0, 0, LIMIT), harvests: {}, rateHist: [], srcSold: {}, tourHist: [] };
  if (Array.isArray(rc.rateHist)) s.records.rateHist = rc.rateHist.slice(-RATE_HIST).map((v) => Math.round(num(v, 0, 0, 1e12)));
  if (Array.isArray(rc.tourHist)) s.records.tourHist = rc.tourHist.slice(-TOUR_HIST).map((v) => Math.round(num(v, 0, 0, 1e10)));
  if (rc.srcSold && typeof rc.srcSold === "object") for (const k of SRC_KEYS) { const v = num(rc.srcSold[k], 0, 0, 1e15); if (v > 0) s.records.srcSold[k] = v; }
  for (const id in rh) if (CROPS[id]) { const n = Math.floor(num(rh[id], 0, 0, 1e9)); if (n > 0) s.records.harvests[id] = n; }
  const sb = s.seedBag && typeof s.seedBag === "object" && !Array.isArray(s.seedBag) ? s.seedBag : {};
  s.seedBag = {};
  for (const id in sb) if (CROPS[id] && CROPS[id].unlockRebirth) { const n = Math.floor(num(sb[id], 0, 0, 1e6)); if (n > 0) s.seedBag[id] = n; }
  const sp = s.supply && typeof s.supply === "object" && !Array.isArray(s.supply) ? s.supply : {};
  s.supply = {};
  for (const id in sp) if (itemInfo(id)) { const v = num(sp[id], 0, 0, 1e7); if (v > 0.01) s.supply[id] = Math.round(v * 100) / 100; }
  s.fishing = null; s.festival = null; s.festivalClock = d.festivalClock; s.market = null; s.marketClock = d.marketClock; s.weather = null; s.weatherClock = d.weatherClock; s.golden = null; s.goldenClock = d.goldenClock; s.boostLeft = 0;
  const pr = s.prestige && typeof s.prestige === "object" ? s.prestige : {};
  s.prestige = { seeds: Math.floor(num(pr.seeds, 0, 0, 1e6)), count: Math.floor(num(pr.count, 0, 0, 1e6)), soldAtLast: num(pr.soldAtLast, 0), base: 0 };
  s.prestige.base = Math.floor(num(pr.base, s.prestige.seeds, 0, 1e6));
  const pk = s.perks && typeof s.perks === "object" ? s.perks : {};
  s.perks = {};
  let perkCostSum = 0;
  for (const id of PERK_ORDER) { const l = Math.min(PERKS[id].costs.length, Math.floor(num(pk[id], 0, 0, 100))); if (l > 0) { s.perks[id] = l; perkCostSum += PERKS[id].costs.slice(0, l).reduce((a, b) => a + b, 0); } }
  const lg = s.legend && typeof s.legend === "object" ? s.legend : {};
  s.legend = { seals: Math.floor(num(lg.seals, 0, 0, 1e4)), count: Math.floor(num(lg.count, 0, 0, 1e4)) };
  s.perkFee = Math.floor(num(s.perkFee, 0, 0, 1e6));
  if (perkCostSum + s.perkFee > s.prestige.seeds) { s.perks = {}; s.perkFee = Math.min(s.perkFee, s.prestige.seeds); } // harcanan tohum toplamı aşamaz
  const se = s.settings && typeof s.settings === "object" ? s.settings : {};
  s.settings = { sound: se.sound !== false, music: se.music !== false, volume: Math.round(num(se.volume, 7, 0, 10)), daylight: se.daylight !== false, haptic: se.haptic !== false, reduceMotion: se.reduceMotion === true, lowPower: se.lowPower === true, bigText: se.bigText === true, contrast: se.contrast === true, colorblind: se.colorblind === true, lang: LANGS.includes(se.lang) ? se.lang : "tr" };
  for (const k in HELPER_SETTINGS) s.settings[k] = HELPER_SETTINGS[k].values.includes(se[k]) ? se[k] : HELPER_SETTINGS[k].values[0];
  const up = s.upgrades && typeof s.upgrades === "object" ? s.upgrades : {};
  s.upgrades = {};
  for (const id of UPGRADE_ORDER) s.upgrades[id] = Math.min(200, Math.floor(num(up[id], 0)));
  s.greenhouse = Math.min(Math.floor(num(s.greenhouse, 0)), GREENHOUSE.costs.length);
  s.quests = (Array.isArray(s.quests) ? s.quests : []).slice(0, QUESTS.slots).map((q) => {
    if (q && typeof q === "object" && QUESTS.types[q.type]) {
      const target = Math.floor(num(q.target, 1, 1, 1e9));
      return { type: q.type, target, progress: Math.min(target, num(q.progress, 0, 0, 1e12)), seen: num(q.seen, 0, 0, 1e15), left: num(q.left, QUESTS.lifetime, 0, QUESTS.lifetime) };
    }
    return { wait: q && typeof q === "object" ? num(q.wait, 0, 0, QUESTS.refillSeconds) : 0 };
  });
  { const seenTypes = new Set(); s.quests = s.quests.map((q) => (q.type && seenTypes.has(q.type) ? { wait: 0 } : (q.type && seenTypes.add(q.type), q))); } // aynı tür iki kez olmaz
  const evoIds = Object.keys(ORDERS.evolved), cropIds = Object.keys(ORDERS.crops), fishIds = Object.keys(ORDERS.fish || {});
  s.orders = (Array.isArray(s.orders) ? s.orders : []).slice(0, ORDERS.slots).map((o) => {
    if (!o || typeof o !== "object") return { wait: 0 };
    if (o.items && typeof o.items === "object" && !Array.isArray(o.items)) {
      const items = {};
      for (const id of cropIds.concat(evoIds, fishIds)) if (o.items[id] !== undefined) { const n = Math.floor(num(o.items[id], 0, 0, 1000)); if (n > 0) items[id] = n; }
      if (Object.keys(items).length) return { items, points: Math.floor(num(o.points, 0, 0, 5)), mult: num(o.mult, ORDERS.rewardMin, ORDERS.rewardMin, ORDERS.rewardMax), left: num(o.left, ORDERS.minSeconds, 1, ORDERS.maxSeconds) };
    }
    return { wait: num(o.wait, 0, 0, ORDERS.refillSeconds) };
  });
  s.bait = Math.floor(num(s.bait, 0, 0, FISHING.bait.length - 1));
  const ca = s.caught && typeof s.caught === "object" ? s.caught : {};
  s.caught = {}; for (const f of FISHING.fish) if (Math.floor(num(ca[f.id], 0)) > 0) s.caught[f.id] = Math.floor(num(ca[f.id], 0));
  s.guide = Math.floor(num(s.guide, 0, 0, 100));
  { const tu = s.tutorial && typeof s.tutorial === "object" ? s.tutorial : {}, st = Math.floor(num(tu.step, 0, 0, 6)); s.tutorial = { step: st, done: tu.done === true || st >= 6, manual: tu.manual === true }; }
  s.barn = s.barn === true;
  s.cows = s.barn ? Math.min(Math.floor(num(s.cows, 0)), BARN.maxCows) : 0;
  s.cowClock = num(s.cowClock, 0, 0, 1e6); s.cowFeed = Math.floor(num(s.cowFeed, 0, 0, BARN.milkPerFeed));
  s.hens = Math.min(Math.floor(num(s.hens, 0)), COOP.maxHens);
  s.hives = Math.min(Math.floor(num(s.hives, 0)), HIVE.max); s.hiveClock = num(s.hiveClock, 0, 0, 1e6);
  s.sheep = s.barn ? Math.min(Math.floor(num(s.sheep, 0)), PEN.max) : 0; s.sheepClock = num(s.sheepClock, 0, 0, 1e6); s.sheepFeed = Math.floor(num(s.sheepFeed, 0, 0, PEN.woolPerFeed));
  s.henClock = num(s.henClock, 0);
  s.orchard = ORCHARD.trees.map((t, i) => { const o = Array.isArray(s.orchard) ? s.orchard[i] : null; return o && typeof o === "object" ? { age: num(o.age, 0, 0, t.grow), clock: num(o.clock, 0, 0, 1e6) } : null; });
  const hs = s.helpers && typeof s.helpers === "object" ? s.helpers : {};
  const hc = s.helperClocks && typeof s.helperClocks === "object" ? s.helperClocks : {};
  s.helpers = {}; s.helperClocks = {};
  for (const id of ["seller", "planter", "fisher", "coord"]) { s.helpers[id] = Math.floor(num(hs[id], 0, 0, 1000)); s.helperClocks[id] = num(hc[id], 0); }
  s.savedAt = num(s.savedAt, Date.now());
  const plots = Array.isArray(s.plots) ? s.plots.slice(0, EXPANSION.maxPlots) : [];
  while (plots.length < EXPANSION.startPlots) plots.push(null);
  s.plots = plots.map((p) => (p && cropInfo(p.crop) ? { crop: p.crop, growth: Math.min(num(p.growth, 0), 1) } : null));
  const known = (map, valid) => {
    const out = {};
    for (const id in (map && typeof map === "object" ? map : {})) if (valid(id)) out[id] = map[id];
    return out;
  };
  const isItem = (id) => !!(CROPS[id] || EVOLVED[id] || PRODUCE[id] || FRUITS[id] || RARE_FISH[id]);
  s.inventory = known(s.inventory, isItem);
  for (const id in s.inventory) {
    s.inventory[id] = Math.floor(num(s.inventory[id], 0));
    if (s.inventory[id] <= 0) delete s.inventory[id];
  }
  s.hold = known(s.hold, isItem);
  for (const id in s.hold) { if (s.hold[id] === true || s.hold[id] === 1) s.hold[id] = true; else delete s.hold[id]; } // saklanan ürün: true (eskiden sayıya çevrilip kayboluyordu)
  s.coordSkip = known(s.coordSkip, (id) => !!CROPS[id]);
  for (const id in s.coordSkip) s.coordSkip[id] = true;
  s.achievements = known(s.achievements, (id) => ACHIEVEMENTS.some((a) => a.id === id));
  s.treeRefund = Math.max(0, Math.floor(num(s.treeRefund, 0, 0, 1e6)));
  s.hybrids = known(s.hybrids, (id) => HYBRIDS.some((h) => h.id === id));
  s.goalsDone = known(s.goalsDone, (id) => GOALS.some((g) => g.id === id));
  { const d = s.daily && typeof s.daily === "object" ? s.daily : {}, w = s.weekly && typeof s.weekly === "object" ? s.weekly : {}, i = (v, hi) => Math.floor(num(v, 0, 0, hi));
    s.daily = { last: i(d.last, 1e6), streak: i(d.streak, DAILY.rewards.length), shards: i(d.shards, DAILY.shardsPerSeed - 1), recipes: known(d.recipes, (id) => Object.values(DAILY.recipes).includes(id)) };
    for (const id in s.daily.recipes) s.daily.recipes[id] = true;
    s.weekly = { week: i(w.week, 1e6), base: i(w.base, 1e12), done: i(w.done, WEEKLY.tierMult.length), total: i(w.total, 1e6) }; }
  { const fo = s.factories && typeof s.factories === "object" ? s.factories : {}; s.factories = {}; s.factoryClock = {};
    for (const f of FACTORIES) { const l = Math.floor(num(fo[f.id], 0, 0, f.maxLevel || FACTORY.maxLevel)); if (l > 0) s.factories[f.id] = l; } }
  s.crafted = known(s.crafted, (id) => !!EVOLVED[id]);
  for (const id in s.crafted) s.crafted[id] = Math.floor(num(s.crafted[id], 0));
  s.skills = known(s.skills, (id) => SKILLS.some((x) => x.id === id));
  if (!cropInfo(s.selectedCrop)) s.selectedCrop = d.selectedCrop;
  const pl = s.player && typeof s.player === "object" ? s.player : {};
  s.player = {
    x: clamp(num(pl.x, d.player.x), PLAY.x + PLAYER_SIZE / 2, PLAY.x + PLAY.w - PLAYER_SIZE / 2),
    y: clamp(num(pl.y, d.player.y), PLAY.y + PLAYER_SIZE / 2, PLAY.y + PLAY.h - PLAYER_SIZE / 2),
    facing: pl.facing === -1 ? -1 : 1,
  };
  const cleanMap = (m) => { const out = {}, k = known(m, isItem); for (const id in k) { const n = Math.floor(num(k[id], 0, 0, 1e6)); if (n > 0) out[id] = n; } return out; };
  s.traderClock = num(s.traderClock, d.traderClock, 0, TRADER.maxGap + 60);
  const tr = s.trader && typeof s.trader === "object" ? s.trader : null; s.trader = null;
  if (tr && Array.isArray(tr.offers) && num(tr.left, 0, 0, TRADER.stay) > 0) {
    const offers = tr.offers.slice(0, 4).map((o) => {
      if (!o || typeof o !== "object" || !["swap", "buy", "recipe", "seed", "hero"].includes(o.type)) return null;
      if (o.type === "hero") return { type: "hero", give: {}, get: {}, pay: 0, done: o.done === true };
      if (o.type === "seed") {
        const stock = Math.floor(num(o.stock, 0, 0, 1e4)), unit = Math.floor(num(o.unit, 0, 0, 1e12));
        return CROPS[o.crop] && CROPS[o.crop].unlockRebirth && unit > 0 ? { type: "seed", crop: o.crop, unit, stock, give: {}, get: {}, pay: 0, done: o.done === true || stock <= 0 } : null;
      }
      const give = cleanMap(o.give), get = o.type === "buy" ? {} : cleanMap(o.get);
      if (!Object.keys(give).length || (o.type !== "buy" && !Object.keys(get).length)) return null;
      return { type: o.type, give, get, pay: o.type === "buy" ? Math.floor(num(o.pay, 0, 0, 1e12)) : 0, done: o.done === true, ...(o.req === true && o.done !== true ? { req: true } : {}) };
    }).filter(Boolean);
    if (offers.length) s.trader = { left: num(tr.left, 0, 0, TRADER.stay), offers };
  }
  { const vl = s.village && typeof s.village === "object" ? s.village : {}, vd = newVillage(); s.village = { ore: Math.floor(num(vl.ore, vd.ore, 0, VILLAGE.cap)), wood: Math.floor(num(vl.wood, vd.wood, 0, VILLAGE.cap)), tool: Math.floor(num(vl.tool, vd.tool, 0, 99999)), oreClock: num(vl.oreClock, 0, 0, VILLAGE.oreEvery), woodClock: num(vl.woodClock, 0, 0, VILLAGE.woodEvery), friend: Object.fromEntries(PAZAR.villages.map(([n]) => [n, Math.floor(num((vl.friend || {})[n], 0, 0, 99999))])) }; }
  const bs = s.boss && typeof s.boss === "object" ? s.boss : {}, bd = newBoss();
  const breq = bs.phase === "demand" && bs.req && typeof bs.req === "object" ? bs.req : null, bitems = breq ? cleanMap(breq.items) : {};
  s.boss = { session: Math.floor(num(bs.session, 1, 1, 99)), count: Math.floor(num(bs.count, 0, 0, 9999)), phase: "wait", clock: num(bs.clock, bd.clock, 0, 36000), warn: bs.warn === null || bs.warn === undefined ? null : num(bs.warn, 0, 0, BOSS.firstAppear), req: null, broken: {}, hero: { on: false, clock: null, hired: false, cuts: 0, tier: 0 } };
  { const hs = bs.hero && typeof bs.hero === "object" ? bs.hero : {}, on = hs.on === true; s.boss.hero = { on, clock: !on && hs.clock !== null && Number.isFinite(hs.clock) ? num(hs.clock, 0, 0, BOSS.heroDelay[1]) : null, hired: on && hs.hired === true, cuts: Math.floor(num(hs.cuts, 0, 0, 99)), tier: on && hs.hired === true ? Math.floor(num(hs.tier, 1, 1, 99)) : 0 }; }
  { const bk = bs.broken && typeof bs.broken === "object" ? bs.broken : {}; for (const i in bk) { const b = bk[i], k = Math.floor(+i), t = b && Math.floor(b.t); if (b && Number.isInteger(k) && k >= 0 && k < s.plots.length && !s.plots[k] && t >= 1 && t <= 3) s.boss.broken[k] = { t, left: t === 3 ? num(b.left, 0, 0, BOSS.rebuildSeconds) : 0 }; } }
  if (breq && Object.keys(bitems).length) s.boss = { ...s.boss, phase: "demand", clock: num(bs.clock, BOSS.demandSeconds, 0, BOSS.demandSeconds), warn: 0, req: { items: bitems, given: cleanMap(breq.given), short: 1 } };
  s.carry = known(s.carry, isItem);
  for (const id in s.carry) {
    s.carry[id] = Math.floor(num(s.carry[id], 0));
    if (s.carry[id] <= 0) delete s.carry[id];
  }
  return s;
}

// K65: kayıt güvenliği. Sekme kilidi (iki sekme birbirinin kaydını ezmez), yazma hatası bildirimi, son iki kayıt için otomatik yedek.
const SAVE_GUARD = { tabTtl: 25000, backupEvery: 300000, backups: ["-bak1", "-bak2"] };
const saveStatus = { readOnly: false, failed: false, lastBackup: 0, restored: null, corrupt: false }; // readOnly: başka sekme sahip; failed: son yazma başarısız
const tabId = (typeof crypto !== "undefined" && crypto.getRandomValues ? Array.from(crypto.getRandomValues(new Uint32Array(2))).join("-") : Date.now() + "-" + performance.now()); // Math.random kullanılmaz: sabit tohumlu testler (regres.js) kaymasın
const lsGet = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } };
const lsDel = (k) => { try { localStorage.removeItem(k); } catch (e) {} };

// Bu sekme yazabilir mi? Başka sekme son SAVE_GUARD.tabTtl ms içinde kilidi tazelemişse hayır (force: devral). Saat geri alınsa da kilit "taze" sayılır.
function tabClaim(force = false) {
  const now = Date.now(), key = CONFIG.saveKey + "-tab";
  let cur = null; try { cur = JSON.parse(lsGet(key)); } catch (e) {}
  if (cur && cur.id !== tabId && Math.abs(now - cur.at) < SAVE_GUARD.tabTtl && !force) { saveStatus.readOnly = true; return false; }
  lsSet(key, JSON.stringify({ id: tabId, at: now }));
  saveStatus.readOnly = false;
  return true;
}
function tabRelease() { // sekme kapanırken: kilit bizimse bırak (yeniden yükleme beklemeden yazabilsin)
  const key = CONFIG.saveKey + "-tab";
  let cur = null; try { cur = JSON.parse(lsGet(key)); } catch (e) {}
  if (cur && cur.id === tabId) lsDel(key);
}

// Mevcut kaydı bak1'e (eskisi bak2'ye) al: en çok SAVE_GUARD.backupEvery'de bir ve yalnızca geçerli kayıt
function rotateBackup(prev, now) {
  if (!prev || now - saveStatus.lastBackup < SAVE_GUARD.backupEvery && lsGet(CONFIG.saveKey + SAVE_GUARD.backups[0])) return;
  if (!parseSave(prev)) return;
  const [b1, b2] = SAVE_GUARD.backups.map((s) => CONFIG.saveKey + s), old = lsGet(b1);
  if (old) lsSet(b2, old);
  lsSet(b1, prev);
  saveStatus.lastBackup = now;
}

// Yazar ve true döner; başka sekme sahipse (saveStatus.readOnly) ya da yazılamazsa (saveStatus.failed, ör. depolama dolu) false
function saveGame(state) {
  state.savedAt = Date.now(); // kayıt yazılamasa da bellekteki son etkinlik zamanı güncel kalır (çevrimdışı hesabı bayat savedAt ile şişmesin)
  if (!tabClaim()) return false;
  const prev = lsGet(CONFIG.saveKey);
  let json;
  try { json = JSON.stringify(state); } catch (e) { saveStatus.failed = true; return false; }
  let wrote = lsSet(CONFIG.saveKey, json);
  if (!wrote) { for (const s of SAVE_GUARD.backups.slice().reverse()) { lsDel(CONFIG.saveKey + s); if ((wrote = lsSet(CONFIG.saveKey, json))) break; } } // kota doluysa önce yedekleri feda et
  saveStatus.failed = !wrote;
  if (wrote) rotateBackup(prev, state.savedAt);
  return wrote;
}

// Kayıt metnini (JSON) güvenli duruma çevir; geçersizse null
// K100: eski ağaç (6 dal x 3 kademe, kademe puanları 2/4/8, çekirdek 1) yerine 10 dal x 5 kademe geldi. Eski kayıtta harcanan puanın tamamı iade edilir, yetenekler boşalır (ücretsiz yeniden dağıtım); bildirim için treeRefund işaretlenir.
const OLD_TREE_COST = [2, 4, 8], OLD_TREE_BRANCHES = ["toprak", "hasat", "ticaret", "mevsim", "birlestirme", "gezgin"];
function treeRenewalRefund(s) {
  const sk = s.skills && typeof s.skills === "object" ? s.skills : {};
  let refund = 0;
  for (const id in sk) {
    if (!sk[id]) continue;
    if (id === "core") { refund += 1; continue; }
    const m = /^([a-z]+)([123])$/.exec(id);
    if (m && OLD_TREE_BRANCHES.includes(m[1])) refund += OLD_TREE_COST[+m[2] - 1];
  }
  const pts = Math.max(0, Math.floor(+s.skillPoints || 0));
  return { ...s, skills: {}, skillPoints: pts + refund, treeRefund: refund };
}
function parseSave(raw) {
  try {
    let s = JSON.parse(raw);
    if (!s || typeof s !== "object" || !Number.isInteger(s.version) || s.version < 1 || s.version > CONFIG.saveVersion) return null;
    const from = s.version;
    while (s.version < CONFIG.saveVersion) {
      const migrate = MIGRATIONS[s.version];
      if (!migrate) return null;
      s = migrate(s);
    }
    if (from < 38) s = treeRenewalRefund(s); // K100: ağaç yenilendi (K94): harcanan puan iade edilir, yetenekler boşalır
    const st = sanitize(Object.assign(newState(), s));
    if (from < 38) for (const g of GOALS) if (g.f(st) >= 1) st.goalsDone[g.id] = true; // K100: tutan hedefler ödülsüz işaretlenir (eski oyuncuya birikmiş ödül yağmaz)
    return st;
  } catch (e) {
    return null;
  }
}

// Ana kayıt yoksa ya da bozuksa son iki yedekten ilk geçerli olan yüklenir (saveStatus.restored: hangisi)
function loadGame() { const s = loadGameRaw(); syncHybridCrops(s); return s; } // K96: seçilebilir ekinler keşfedilen melezlere göre güncellenir
function loadGameRaw() {
  saveStatus.restored = null; saveStatus.corrupt = false;
  const raw = lsGet(CONFIG.saveKey), main = raw ? parseSave(raw) : null;
  if (main) return main;
  if (raw) { saveStatus.corrupt = true; lsSet(CONFIG.saveKey + "-bad", raw); } // K82: bozuk kayıt silinmez, -bad yuvasında kalır (yeni kayıt ana yuvanın üstüne yazar)
  for (const s of SAVE_GUARD.backups) { const b = lsGet(CONFIG.saveKey + s), st = b ? parseSave(b) : null; if (st) { saveStatus.restored = s; return st; } }
  return newState();
}
// Elle yedekten dön (n: 0 = bak1, 1 = bak2); yedek yoksa ya da bozuksa null
function restoreBackup(n) {
  const b = lsGet(CONFIG.saveKey + SAVE_GUARD.backups[n]);
  return b ? parseSave(b) : null;
}
const backupCount = () => SAVE_GUARD.backups.filter((s) => { const b = lsGet(CONFIG.saveKey + s); return b && parseSave(b); }).length;

// Dışa/içe aktarma: "CIFTLIK1:" + base64(JSON). Bozuk metin null döndürür, mevcut kayda dokunmaz.
const EXPORT_PREFIX = "CIFTLIK1:";

function exportSave(state) {
  return EXPORT_PREFIX + btoa(unescape(encodeURIComponent(JSON.stringify(state))));
}

function importSave(text) {
  try {
    const t = String(text).trim();
    if (!t.startsWith(EXPORT_PREFIX)) return null;
    return parseSave(decodeURIComponent(escape(atob(t.slice(EXPORT_PREFIX.length)))));
  } catch (e) {
    return null;
  }
}

function resetGame() {
  lsDel(CONFIG.saveKey); lsDel(CONFIG.saveKey + "-bad"); for (const s of SAVE_GUARD.backups) lsDel(CONFIG.saveKey + s);
  return newState();
}
