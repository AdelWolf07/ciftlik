// Tarla mantığı: ekme, büyüme, hasat, satış. Çizimden bağımsız.
function currentSeason(state) {
  return SEASONS[Math.floor(state.seasonClock / CONFIG.seasonSeconds) % SEASONS.length];
}

function seasonProgress(state) {
  return (state.seasonClock % CONFIG.seasonSeconds) / CONFIG.seasonSeconds;
}

// Açılmış yeteneklerin bir etki için toplam bonusu (0.1 = %10); skillBonus bunun çarpan hâli (1 + toplam)
function skillSum(state, effect) {
  let b = 0;
  for (const sk of SKILLS) if (state.skills[sk.id] && sk.effect[effect]) b += sk.effect[effect];
  for (const id of UPGRADE_ORDER) if (UPGRADES[id].effect === effect) b += state.upgrades[id] * UPGRADES[id].per; // yatırımlar yeteneklerle toplanır
  return b;
}

function upgradeCost(state, id) {
  return Math.ceil(UPGRADES[id].baseCost * Math.pow(UPGRADES[id].costGrowth, state.upgrades[id]) * (1 - perkValue(state, "discount")));
}

// Altın Tohum yükseltmeleri (data/automation.js PERKS)
function perkLevel(state, id) { return state.perks[id] || 0; }
function perkValue(state, id) { const l = perkLevel(state, id); return l > 0 ? PERKS[id].values[l - 1] : 0; }
function perkSpent(state) {
  let t = 0;
  for (const id of PERK_ORDER) for (let i = 0; i < perkLevel(state, id); i++) t += PERKS[id].costs[i];
  return t + (state.perkFee || 0);
}
function perkAvailable(state) { return state.prestige.seeds - perkSpent(state); }
function perkCost(state, id) { const l = perkLevel(state, id); return l >= PERKS[id].costs.length ? Infinity : PERKS[id].costs[l]; }
// K63: ön koşul (requires) en az 1 seviye alınmış olmalı
function perkUnlocked(state, id) { return !PERKS[id].requires || perkLevel(state, PERKS[id].requires) > 0; }
function buyPerk(state, id) {
  const cost = PERKS[id] && perkUnlocked(state, id) ? perkCost(state, id) : Infinity;
  if (cost > perkAvailable(state)) return false;
  state.perks[id] = perkLevel(state, id) + 1;
  return true;
}
// K63: yeniden dağıtım: harcanan tohumun feeRate'i (en az 1) kalıcı kaybolur, kalanı iade edilir. Harcama yoksa 0
function perkRespecFee(state) { const sp = perkSpent(state) - (state.perkFee || 0); return sp > 0 ? Math.max(1, Math.ceil(sp * PERK_RESPEC.feeRate)) : 0; }
function respecPerks(state) {
  const fee = perkRespecFee(state);
  if (fee <= 0) return false;
  state.perkFee = (state.perkFee || 0) + fee; state.perks = {};
  return true;
}
// Çevrimdışı kazanç deposu (bar) süresi: taban 30 dk + Hasat dalı yetenekleri (offline, sn) + Uzun uyku (dk), en çok 90 dk
function offlineCap(state) { return Math.min(CONFIG.maxOfflineCap, CONFIG.maxOfflineSeconds + skillSum(state, "offline") + 60 * perkValue(state, "offline")); }
// Bar: kapasite (sn), dolunca verilecek oynatma süresi (verimle) ve yokluk süresinin dolu oranı (0-1)
function offlineBar(state, away = 0) { const cap = offlineCap(state); return { cap, effective: cap * CONFIG.offlineRate, rate: CONFIG.offlineRate, fill: Math.min(1, Math.max(0, away) / cap) }; }

function buyUpgrade(state, id) {
  const cost = upgradeCost(state, id);
  if (!UPGRADES[id] || state.upgrades[id] >= 200 || state.money < cost) return false;
  state.money -= cost;
  state.upgrades[id]++;
  return true;
}

function skillBonus(state, effect) {
  return 1 + skillSum(state, effect);
}

// Alınabilir: henüz açık değil, requires'ın hepsi ve (varsa) requiresAny'den en az biri açık
function skillAvailable(state, sk) {
  return !state.skills[sk.id] && sk.requires.every((r) => state.skills[r])
    && (!sk.requiresAny.length || sk.requiresAny.some((r) => state.skills[r]));
}

// K94: bütün yetenekler açıksa puan verilmez (harcanacak şey yokken puan birikmesin); sayaçlar (harvestPointsGiven, sellPointsGiven) yine ilerler
const skillTreeDone = (state) => SKILLS.every((sk) => state.skills[sk.id]);
function addSkillPoints(state, n) { if (n > 0 && !skillTreeDone(state)) state.skillPoints += n; }
function buySkill(state, sk) {
  if (!skillAvailable(state, sk) || state.skillPoints < sk.cost) return false;
  state.skillPoints -= sk.cost;
  state.skills[sk.id] = true;
  return true;
}

function plotProgress(plot) {
  return plot ? plot.growth : 0;
}

// dt saniye ilerlet: mevsim saatini ve tarlaları (mevsim çarpanıyla) büyüt
// Ürünün o mevsimdeki büyüme çarpanı (sera alt sınırı dahil)
// Normal ya da evrimleşmiş ekin bilgisi
function cropInfo(id) {
  return CROPS[id] || EVOLVED_CROPS[id];
}

function spriteRow(id) {
  return CROP_ORDER.indexOf(cropInfo(id).base || id);
}

function canAffordSeed(state, id) {
  const c = cropInfo(id);
  return !!c && (c.evolved ? (state.inventory[id] || 0) >= 1 : (state.seedBag[id] || 0) > 0 || state.money >= c.seedCost);
}

function payForSeed(state, id) {
  const c = cropInfo(id);
  if (!c.evolved && cropRebirthLocked(state, id) && (state.seedBag[id] || 0) > 0) { // K77: tüccardan alınan tohum önce harcanır
    if (--state.seedBag[id] <= 0) delete state.seedBag[id];
  } else if (c.evolved) { state.inventory[id]--; if (state.inventory[id] <= 0) delete state.inventory[id]; }
  else { state.money -= c.seedCost; if (state._offline) state._offline.spent += c.seedCost; }
}

function seasonMultFor(state, cropId, season) {
  const m = cropInfo(cropId).seasonMult[season];
  const floor = state.greenhouse > 0 ? GREENHOUSE.floors[state.greenhouse - 1] : 0;
  return Math.max(m, floor);
}

function greenhouseCost(state) {
  return state.greenhouse >= GREENHOUSE.costs.length ? Infinity : GREENHOUSE.costs[state.greenhouse];
}

function buyGreenhouse(state) {
  const cost = greenhouseCost(state);
  if (state.money < cost) return false;
  state.money -= cost;
  state.greenhouse++;
  return true;
}

// Hava olayının büyüme çarpanı (sera olumsuzu hafifletir); olay yoksa 1
function weatherMult(state) {
  if (!state.weather) return 1;
  const t = WEATHER.types[state.weather.type], m = t.mult;
  if (m >= 1) return m;
  const lv = t.defense ? state.defenses[t.defense] || 0 : 0;
  if (t.defense && lv >= DEFENSES[t.defense].costs.length) return DEFENSE.readyBonus; // K62: hazırlıklı çiftlik olaydan fayda sağlar
  return 1 - (1 - m) * (1 - Math.min(1, state.greenhouse * WEATHER.mitigation + perkValue(state, "weather") + lv * DEFENSE.perLevel));
}

// K62: karşı önlem maliyeti (maksimumda Infinity) ve satın alma
function defenseCost(state, id) { const d = DEFENSES[id]; return d && (state.defenses[id] || 0) < d.costs.length ? d.costs[state.defenses[id] || 0] : Infinity; }
function buyDefense(state, id) {
  const cost = defenseCost(state, id);
  if (!(state.money >= cost) || cost === Infinity) return false;
  state.money -= cost; state.defenses[id] = (state.defenses[id] || 0) + 1;
  return true;
}

// Çevrimiçi oynarken main.js update çağırır: olay başlatır. rng test için dışarıdan verilebilir
function tickWeather(state, dt, rng = Math.random) {
  if (state.weather || state.festival) return;
  state.weatherClock -= dt;
  if (state.weatherClock > 0) return;
  if (state.farmers < 1 || state.seasonClock < WEATHER.minStart) return; // ilk çiftçiden ve 8. dakikadan önce başlamaz (erken oyunda ceza yok)
  const season = currentSeason(state).id;
  const ids = Object.keys(WEATHER.types).filter((id) => !WEATHER.types[id].season || WEATHER.types[id].season === season);
  const total = ids.reduce((a, id) => a + WEATHER.types[id].weight, 0);
  let r = rng() * total, pick = ids[0];
  for (const id of ids) { r -= WEATHER.types[id].weight; if (r < 0) { pick = id; break; } }
  state.weather = { type: pick, left: WEATHER.duration };
  state.weatherClock = WEATHER.minGap + rng() * (WEATHER.maxGap - WEATHER.minGap);
  return pick;
}

// K61: istatistik ve rekorlar (state.records; doğuşta kalır). Süreler çevrimdışı ilerlemeyi de sayar; gelir/dk 60 sn'lik pencerelerle ölçülür
const RECORD_WINDOW = 60, RATE_HIST = 60, TOUR_HIST = 8;
// T87: satış gelirinin kaynağı (srcSold anahtarları)
const SRC_KEYS = ["crop", "craft", "animal", "fruit", "order", "other"];
function saleSource(id) { return CROPS[id] ? "crop" : EVOLVED[id] ? "craft" : PRODUCE[id] || RARE_FISH[id] ? "animal" : FRUITS[id] ? "fruit" : "other"; }
const noteSrc = (state, key, v) => { if (v > 0) state.records.srcSold[key] = (state.records.srcSold[key] || 0) + v; };
function tickRecords(state, dt) {
  const r = state.records;
  r.playTime += dt; r.tourTime += dt; r.winT += dt;
  if (r.winT >= RECORD_WINDOW) {
    r.bestRate = Math.max(r.bestRate, Math.round((state.soldTotal - r.winSold) / (r.winT / 60)));
    r.rateHist.push(Math.round((state.soldTotal - r.winSold) / (r.winT / 60))); if (r.rateHist.length > RATE_HIST) r.rateHist.shift(); // T87: grafik için dakikalık gelir geçmişi
    r.winT = 0; r.winSold = state.soldTotal;
  }
}
const noteSale = (state, total) => { if (total > state.records.bestSale) state.records.bestSale = Math.round(total); };
// İstatistik sekmesi için düz liste: [{ label, value }]
function statsSummary(state) {
  const r = state.records, t = (s) => s >= 3600 ? `${Math.floor(s / 3600)} sa ${Math.floor(s % 3600 / 60)} dk` : `${Math.floor(s / 60)} dk ${Math.floor(s % 60)} sn`;
  const rows = [
    { label: "Toplam oyun süresi", value: t(r.playTime) },
    { label: "Bu tur", value: t(r.tourTime) },
    { label: "En hızlı doğuş turu", value: r.bestTour ? t(r.bestTour) : "-" },
    { label: "En yüksek gelir/dk", value: r.bestRate ? formatNumber(r.bestRate) : "-" },
    { label: "En büyük tek satış", value: r.bestSale ? formatNumber(r.bestSale) : "-" },
    { label: "Toplam satış", value: formatNumber(state.soldTotal) },
    { label: "Toplam hasat", value: formatNumber(state.harvests) },
    { label: "Tamamlanan görev", value: formatNumber(state.stats.quests) },
    { label: "Teslim edilen sipariş", value: formatNumber(state.stats.orders) },
    { label: "Yeniden doğuş", value: formatNumber(state.prestige.count) },
  ];
  for (const id of CROP_ORDER) if (r.harvests[id]) rows.push({ label: `Hasat: ${CROPS[id].name}`, value: formatNumber(r.harvests[id]) });
  return rows;
}

function advance(state, dt) {
  tickSupply(state, dt);
  tickRecords(state, dt);
  state.seasonClock += dt;
  const season = currentSeason(state).id;
  let growthMult = skillBonus(state, "growth") + skillSum(state, season); // mevsim yetenekleri o mevsimde eklenir
  if (state.weather) { growthMult *= weatherMult(state); state.weather.left -= dt; if (state.weather.left <= 0) state.weather = null; }
  if (state.boostLeft > 0) { growthMult *= GOLDEN.boostMult; state.boostLeft = Math.max(0, state.boostLeft - dt); }
  for (const plot of state.plots) {
    if (!plot || plot.growth >= 1) continue;
    const c = cropInfo(plot.crop);
    plot.growth = Math.min(plot.growth + (dt * seasonMultFor(state, plot.crop, season) * growthMult) / c.growSeconds, 1);
  }
  runHelpers(state, dt);
  runFactories(state, dt); // K103
  runCoop(state, dt);
  runBarn(state, dt);
  runHives(state, dt);
  runPen(state, dt);
  runOrchard(state, dt);
}

// Meyve bahçesi (K47): ağaç yaşı grow saniyeye kadar artar; olgun ağaç mevsim hızıyla her interval saniyede 1 meyve bırakır (envantere, yumurta gibi)
function treeReady(state, i) { const t = state.orchard[i]; return !!t && t.age >= ORCHARD.trees[i].grow; }
function buyTree(state, i) {
  const info = ORCHARD.trees[i];
  if (!info || state.orchard[i] || state.money < info.cost) return false;
  state.money -= info.cost;
  state.orchard[i] = { age: 0, clock: 0 };
  return true;
}
function runOrchard(state, dt) {
  for (let i = 0; i < ORCHARD.trees.length; i++) {
    const t = state.orchard[i], info = ORCHARD.trees[i];
    if (!t) continue;
    if (t.age < info.grow) { t.age = Math.min(info.grow, t.age + dt); continue; }
    t.clock += dt * ORCHARD.rate[currentSeason(state).id] * (1 + skillSum(state, "fruit"));
    while (t.clock >= info.interval) {
      state.inventory[info.fruit] = (state.inventory[info.fruit] || 0) + 1;
      state.stats.fruit++;
      t.clock -= info.interval;
    }
  }
}

// Kümes: tavuk * dt kadar birikir, her layInterval bir yem harcanıp yumurta çıkar. Yem yoksa bekler.
function runCoop(state, dt) {
  if (state.hens <= 0) return;
  state.henClock += dt * state.hens * (1 + perkValue(state, "animalSpeed") + skillSum(state, "animalSpeed"));
  while (state.henClock >= COOP.layInterval) {
    if (!(state.inventory[COOP.feed] > 0)) { state.henClock = COOP.layInterval; return; }
    state.inventory[COOP.feed]--;
    if (state.inventory[COOP.feed] <= 0) delete state.inventory[COOP.feed];
    state.inventory.egg = (state.inventory.egg || 0) + 1;
    state.stats.eggs++; fxPush({ kind: "collect", id: "egg" });
    state.henClock -= COOP.layInterval;
  }
}

// K66: kovan: mevsim çarpanıyla bal (kış durur), yem istemez
function runHives(state, dt) {
  if (state.hives <= 0) return;
  const r = HIVE.rate[currentSeason(state).id] || 0;
  if (r <= 0) return;
  state.hiveClock += dt * state.hives * r * (1 + perkValue(state, "animalSpeed") + skillSum(state, "animalSpeed"));
  while (state.hiveClock >= HIVE.interval) {
    state.inventory.honey = (state.inventory.honey || 0) + 1;
    state.stats.honey++; fxPush({ kind: "collect", id: "honey" });
    state.hiveClock -= HIVE.interval;
  }
}
// K66: koyun ağılı: kelemle beslenir (1 kelem = woolPerFeed yün), mevsimlik kırkım çarpanı (kış durur). Yem yoksa bekler
function runPen(state, dt) {
  if (state.sheep <= 0) return;
  const r = PEN.rate[currentSeason(state).id] || 0;
  if (r <= 0) return;
  state.sheepClock += dt * state.sheep * r * (1 + perkValue(state, "animalSpeed") + skillSum(state, "animalSpeed"));
  while (state.sheepClock >= PEN.interval) {
    if (state.sheepFeed <= 0) {
      if (!(state.inventory[PEN.feed] > 0)) { state.sheepClock = PEN.interval; return; }
      state.inventory[PEN.feed]--;
      if (state.inventory[PEN.feed] <= 0) delete state.inventory[PEN.feed];
      state.sheepFeed = PEN.woolPerFeed;
    }
    state.sheepFeed--;
    state.inventory.wool = (state.inventory.wool || 0) + 1;
    state.stats.wool++; fxPush({ kind: "collect", id: "wool" });
    state.sheepClock -= PEN.interval;
  }
}
const hiveCost = (state) => (state.hives >= HIVE.max ? Infinity : Math.ceil(HIVE.cost * Math.pow(HIVE.growth, state.hives)));
const penCost = (state) => (state.sheep >= PEN.max ? Infinity : Math.ceil(PEN.cost * Math.pow(PEN.growth, state.sheep)));
// Kümes dolunca kovan, ahır dolunca koyun açılır (ilerleme kapısı)
function buyHive(state) {
  const c = hiveCost(state);
  if (state.hens < COOP.maxHens || !(state.money >= c) || c === Infinity) return false;
  state.money -= c; state.hives++; return true;
}
function buyPen(state) {
  const c = penCost(state);
  if (!state.barn || state.cows < BARN.maxCows || !(state.money >= c) || c === Infinity) return false;
  state.money -= c; state.sheep++; return true;
}

// Olta: null (boşta) -> { phase: "wait", t } -> { phase: "bite", t }. Zamanı main.js'teki update ilerletir (çevrimdışı oynamaz).
// rng, test için dışarıdan verilebilir.
function catchFish(state, id) {
  state.inventory[id] = (state.inventory[id] || 0) + 1;
  state.stats.fish++;
  state.caught[id] = (state.caught[id] || 0) + 1;
  if (id === "goldfish") state.stats.goldenFish++;
}

// K56: nadir balık şu an çıkabilir mi (mevsim, hava ve yem seviyesi)
function fishEligible(state, f) {
  if (f.seasons && !f.seasons.includes(currentSeason(state).id)) return false;
  if (f.weather && !(state.weather && state.weather.type === f.weather)) return false;
  return !f.minBait || state.bait >= f.minBait;
}
// Yem: bir sonraki seviyenin fiyatı (en üst seviyedeyse null) ve satın alma
const baitCost = (state) => (state.bait + 1 < FISHING.bait.length ? FISHING.bait[state.bait + 1].cost : null);
function buyBait(state) {
  const c = baitCost(state);
  if (c === null || state.money < c) return false;
  state.money -= c; state.bait++;
  return true;
}

function pickFish(rng, luck = 0, state = null) {
  const bait = state ? FISHING.bait[state.bait].mult : 1;
  const list = FISHING.fish.filter((f) => (state ? fishEligible(state, f) : !f.rare)); // durum verilmezse yalnızca yaygın balıklar
  const w = (f, i) => (i === 0 ? f.weight : f.weight * (1 + luck) * bait); // luck ve yem ilk (en yaygın) balık dışındakilerin ağırlığını artırır
  const total = list.reduce((a, f, i) => a + w(f, i), 0);
  let r = rng() * total;
  for (let i = 0; i < list.length; i++) { r -= w(list[i], i); if (r < 0) return list[i].id; }
  return list[0].id;
}

// Eyleme basış: boştaysa at, beklerken çekersen erken, yemlemişken çekersen tutarsın. Sonuç metnini döndürür.
function fishingAction(state, rng = Math.random) {
  const f = state.fishing;
  if (!f) {
    state.fishing = { phase: "wait", t: FISHING.waitMin + rng() * (FISHING.waitMax - FISHING.waitMin) };
    return "Olta atıldı";
  }
  state.fishing = null;
  if (f.phase === "wait") return "Çok erken çektin";
  const id = pickFish(rng, skillSum(state, "luck") + perkValue(state, "fishLuck"), state);
  catchFish(state, id);
  return `${itemInfo(id).name} tuttun!`;
}

function tickFishing(state, dt) {
  const f = state.fishing;
  if (!f) return null;
  f.t -= dt;
  if (f.t > 0) return null;
  if (f.phase === "wait") { f.phase = "bite"; f.t = FISHING.biteWindow; return "Balık yemledi! E"; }
  state.fishing = null;
  return "Balık kaçtı";
}

function goldenGap(state, rng) { return (GOLDEN.minGap + rng() * (GOLDEN.maxGap - GOLDEN.minGap)) / (1 + perkValue(state, "golden") + skillSum(state, "golden")); }
// Altın Başak: yalnızca çevrimiçi oynarken (main.js update) ilerler; çevrimdışıyken çıkmaz
function tickGolden(state, dt, rng = Math.random) {
  if (state.golden) {
    state.golden.left -= dt;
    if (state.golden.left <= 0) { state.golden = null; state.goldenClock = goldenGap(state, rng); }
    return;
  }
  state.goldenClock -= dt * (state.festival ? FESTIVAL.goldenRate : 1);
  if (state.goldenClock > 0) return;
  const planted = state.plots.map((p, i) => (p && p.growth < 1 ? i : -1)).filter((i) => i >= 0);
  if (!planted.length) { state.goldenClock = 10; return; } // ekili tarla yok, kısa süre sonra tekrar dene
  state.golden = { i: planted[Math.floor(rng() * planted.length)], left: GOLDEN.lifetime };
}

// Başağa tıklandı mı: true ise 30 sn x2 büyüme başlar
function clickGolden(state, i, rng = Math.random) {
  if (!state.golden || state.golden.i !== i) return false;
  state.golden = null;
  state.boostLeft = GOLDEN.boostSeconds;
  state.stats.golden++;
  state.goldenClock = goldenGap(state, rng);
  return true;
}

// Yeni açılan başarımların adlarını döndürür (puan ödülü verilir)
function checkAchievements(state) {
  const got = [];
  for (const a of achActive()) {
    if (state.achievements[a.id] || !a.check(state)) continue;
    state.achievements[a.id] = true;
    addSkillPoints(state, a.reward);
    got.push(a.name);
  }
  return got;
}

// K95: hedef zinciri: biten hedefin ödülü bir kez verilir; zincir kalıcıdır, tutan hedefler (eski kayıt dahil) hemen biter
function goalRewardText(r) { return r.money ? `+${formatNumber(r.money)} para` : r.points ? `+${r.points} yetenek puanı` : `+${r.seeds} Altın Tohum`; }
function checkGoals(state) {
  const got = [];
  for (const g of GOALS) {
    if (state.goalsDone[g.id] || g.f(state) < 1) continue;
    state.goalsDone[g.id] = true;
    if (g.reward.money) state.money += g.reward.money;
    if (g.reward.points) addSkillPoints(state, g.reward.points);
    if (g.reward.seeds) state.prestige.seeds += g.reward.seeds;
    got.push(g.name);
  }
  return got;
}
// Arayüz sözleşmesi (T107, goalchain.js): sıralı adımlar { id, name, desc, progress 0..1, done, reward (metin) }
function goalChainSteps(state) {
  return GOALS.map((g) => ({ id: g.id, name: g.name, desc: g.desc, progress: Math.max(0, Math.min(1, g.f(state))), done: !!state.goalsDone[g.id] || g.f(state) >= 1, reward: goalRewardText(g.reward) }));
}

// K103: işleme tesisleri (veri: data/factory.js). Seviye 0 = yok; satın alma ve seviye atlatma aynı çağrı.
const factoryDef = (id) => FACTORIES.find((f) => f.id === id);
const factoryLevel = (state, id) => state.factories[id] || 0;
const factoryInterval = (state, id) => FACTORY.interval / (1 + FACTORY.speedPerLevel * (factoryLevel(state, id) - 1));
const factoryCost = (state, id) => { const f = factoryDef(id), l = factoryLevel(state, id); return !f || l >= (f.maxLevel || FACTORY.maxLevel) ? Infinity : Math.ceil(f.baseCost * Math.pow(FACTORY.costGrowth, l)); };
const factoryReserve = (state) => (coordActive(state) ? coordPlan(state).reserve : {}); // K104: koordinatörün siparişe ayırdığı stok kullanılmaz
const factoryNeed = (state, id, rsv) => Math.max(0, (state.inventory[id] || 0) - feedReserved(state, id) - (rsv[id] || 0));
const factoryReady = (state, r, rsv = factoryReserve(state)) => Object.keys(r.inputs).every((id) => factoryNeed(state, id, rsv) >= r.inputs[id]);
function buyFactory(state, id) {
  const f = factoryDef(id), c = factoryCost(state, id);
  if (!f || state.soldTotal < f.unlock || !(state.money >= c) || c === Infinity) return false;
  state.money -= c; state.factories[id] = factoryLevel(state, id) + 1; return true;
}
function factoryInfo(state, id) {
  const f = factoryDef(id), level = factoryLevel(state, id), c = factoryCost(state, id);
  return { id, name: f.name, desc: f.desc, level, maxLevel: f.maxLevel || FACTORY.maxLevel, lab: !!f.lab, unlocked: state.soldTotal >= f.unlock, cost: c, canBuy: state.soldTotal >= f.unlock && c !== Infinity && state.money >= c, interval: level ? factoryInterval(state, id) : 0, clock: level ? Math.min(1, (state.factoryClock[id] || 0) / factoryInterval(state, id)) : 0, recipes: f.recipes.map((r) => ({ output: r.output, name: EVOLVED[r.output].name, inputs: r.inputs, ready: factoryReady(state, r) })) };
}
// K104: Koordinatör tesisi satın alır/yükseltir: bedel eldeki paranın %10'unu geçmiyorsa, en ucuz seviye önce
function coordFactory(state) {
  let best = null, bc = Infinity;
  for (const f of FACTORIES) { if (f.lab) continue; const c = factoryCost(state, f.id); if (c < bc && state.soldTotal >= f.unlock && c <= state.money * 0.1) { best = f.id; bc = c; } }
  return !!best && buyFactory(state, best);
}
function runFactories(state, dt) {
  for (const f of FACTORIES) {
    if (!factoryLevel(state, f.id) || !f.recipes.length) continue;
    const iv = factoryInterval(state, f.id);
    let clock = (state.factoryClock[f.id] || 0) + dt, rsv = factoryReserve(state);
    while (clock >= iv) {
      const r = f.recipes.find((x) => factoryReady(state, x, rsv));
      if (!r) { clock = iv; break; } // işi yok, bekleme birikmez
      for (const id in r.inputs) { state.inventory[id] -= r.inputs[id]; if (state.inventory[id] <= 0) delete state.inventory[id]; }
      state.inventory[r.output] = (state.inventory[r.output] || 0) + 1; clock -= iv; rsv = factoryReserve(state);
    }
    state.factoryClock[f.id] = clock;
  }
}

// K102: günlük giriş (claimDaily düğmeyle, cezasız) ve haftalık sezon etkinliği (tickWeekly ödülü kendisi verir). Zaman parametre: testlenebilir
const dayOf = (now) => Math.floor(now / DAILY.day);
function dailyInfo(state, now = Date.now()) {
  const d = state.daily, today = dayOf(now), back = today < d.last; // saat geri alınmışsa talep yok
  const claimable = !back && today > d.last;
  const streak = !claimable ? d.streak : d.last > 0 && today > d.last + 1 ? Math.max(1, Math.floor(d.streak / 2)) : d.streak, next = (streak % DAILY.rewards.length) + 1; // kaçırılırsa yarıya iner (en az 1)
  const mult = DAILY.rewards[next - 1];
  return { claimable, streak, next, money: Math.floor(rebirthMinSold(state) * DAILY.moneyShare * mult), shard: next === DAILY.shardDay, recipe: DAILY.recipes[next] || null };
}
function claimDaily(state, now = Date.now()) {
  const i = dailyInfo(state, now);
  if (!i.claimable) return null;
  const d = state.daily; d.last = dayOf(now); d.streak = i.next; state.money += i.money;
  if (i.recipe) { if (!d.recipes) d.recipes = {}; i.recipeNew = !d.recipes[i.recipe]; d.recipes[i.recipe] = true; } // giriş tarifi kalıcı açılır; sonraki turlarda tekrar bilgi verilmez
  if (i.shard && ++d.shards >= DAILY.shardsPerSeed) { d.shards -= DAILY.shardsPerSeed; state.prestige.seeds += 1; }
  return i;
}
const weekOf = (now) => Math.floor((now + WEEKLY.offset) / WEEKLY.week);
// Arayüz sözleşmesi: { week, id, name, desc, tiers: [{ target, progress (adet), done, money }], left (ms) }
function weeklyInfo(state, now = Date.now()) {
  const w = weekOf(now), ev = WEEKLY.events[w % WEEKLY.events.length], scale = 1 + WEEKLY.scalePerTour * state.prestige.count, cur = state.weekly.week === w ? Math.max(0, (state.stats[ev.stat] || 0) - (state.weekly.base || 0)) : 0;
  const tiers = WEEKLY.tierMult.map((m, k) => ({ target: Math.ceil(ev.base * m * scale), progress: cur, done: state.weekly.week === w && state.weekly.done > k, money: Math.floor(rebirthMinSold(state) * WEEKLY.tierShare[k]) }));
  return { week: w, id: ev.id, name: ev.name, desc: ev.desc, tiers, left: (w + 1) * WEEKLY.week - WEEKLY.offset - now };
}
function tickWeekly(state, now = Date.now()) {
  const w = weekOf(now), wk = state.weekly;
  if (w < wk.week) return 0; // saat geri alındı
  const ev = WEEKLY.events[w % WEEKLY.events.length];
  if (wk.week !== w) { wk.week = w; wk.base = state.stats[ev.stat] || 0; wk.done = 0; } // yeni hafta: sayaç o anki değerden başlar
  const info = weeklyInfo(state, now); let got = 0;
  while (wk.done < info.tiers.length && info.tiers[wk.done].progress >= info.tiers[wk.done].target) { state.money += info.tiers[wk.done].money; wk.done++; wk.total++; got++; }
  return got;
}

// K96: tohum melezleme (veri: data/hybrids.js, arayüz: hybrid.js). Melezlik tesisi gerekir (eski kayıtlarda melez keşfedilmişse sayılır). Ebeveyn ekinler açık olmalı ve para yetmeli; sonuç HYBRID_QTY adet melez tohum (depoda melez ürün)
const hybridOf = (a, b) => (a && b && a !== b ? HYBRIDS.find((h) => (h.a === a && h.b === b) || (h.a === b && h.b === a)) || null : null);
const hybridLabOn = (state) => factoryLevel(state, "lab") > 0 || Object.keys(state.hybrids).length > 0; // Melezlik alınmış ya da melez keşfetmiş eski kayıt
function canHybridize(state, a, b) {
  const h = hybridOf(a, b);
  return !!h && hybridLabOn(state) && cropUnlocked(state, a) && cropUnlocked(state, b) && state.money >= h.cost;
}
function hybridize(state, a, b) {
  if (!canHybridize(state, a, b)) return false;
  const h = hybridOf(a, b);
  state.money -= h.cost; if (state._offline) state._offline.spent += h.cost;
  state.inventory[h.crop] = (state.inventory[h.crop] || 0) + HYBRID_QTY;
  state.hybrids[h.id] = true; syncHybridCrops(state);
  return true;
}

// Ahır: inek * dt kadar birikir, her milkInterval bir süt çıkar; her milkPerFeed sütte 1 mısır yenir. Yem yoksa bekler.
function runBarn(state, dt) {
  if (state.cows <= 0) return;
  state.cowClock += dt * state.cows * (1 + perkValue(state, "animalSpeed") + skillSum(state, "animalSpeed"));
  while (state.cowClock >= BARN.milkInterval) {
    if (state.cowFeed <= 0) {
      if (!(state.inventory[BARN.feed] > 0)) { state.cowClock = BARN.milkInterval; return; }
      state.inventory[BARN.feed]--;
      if (state.inventory[BARN.feed] <= 0) delete state.inventory[BARN.feed];
      state.cowFeed = BARN.milkPerFeed;
    }
    state.cowFeed--;
    state.inventory.milk = (state.inventory.milk || 0) + 1;
    state.stats.milk++; fxPush({ kind: "collect", id: "milk" });
    state.cowClock -= BARN.milkInterval;
  }
}
function cowCost(state) {
  if (!state.barn || state.cows >= BARN.maxCows) return Infinity;
  return Math.ceil(BARN.cowBase * Math.pow(BARN.cowGrowth, state.cows));
}
function buyBarn(state) {
  if (state.barn || state.money < BARN.barnCost) return false;
  state.money -= BARN.barnCost;
  state.barn = true;
  return true;
}
function buyCow(state) {
  const cost = cowCost(state);
  if (state.money < cost) return false;
  state.money -= cost;
  state.cows++;
  return true;
}
// Hayvan yemi için ayrılan (satılmayan) adet: tavuklar havuç, inekler mısır tutar
function feedReserved(state, id) {
  return (id === COOP.feed ? state.hens * COOP.feedReserve : 0) + (id === BARN.feed ? state.cows * BARN.feedReserve : 0) + (id === PEN.feed ? state.sheep * PEN.feedReserve : 0);
}
function henCost(state) {
  if (state.hens >= COOP.maxHens) return Infinity;
  return Math.ceil(COOP.baseCost * Math.pow(COOP.costGrowth, state.hens));
}

function buyHen(state) {
  const cost = henCost(state);
  if (state.money < cost) return false;
  state.money -= cost;
  state.hens++;
  return true;
}

// Yardımcılar: sayaç * dt kadar "çalışma" birikir, her interval bir iş yapılır.
function helperCount(state, id) {
  return id === "farmer" ? state.farmers : state.helpers[id] || 0;
}

function helperClock(state, id) {
  return id === "farmer" ? state.farmerClock : state.helperClocks[id] || 0;
}

function setHelperClock(state, id, v) {
  if (id === "farmer") state.farmerClock = v;
  else state.helperClocks[id] = v;
}

function runHelpers(state, dt) {
  if (helperWalk) { tickWalkers(state, dt); tickHelperJobs(state, dt); }
  for (const id of HELPER_ORDER) {
    const n = helperCount(state, id);
    if (n <= 0) continue;
    const interval = HELPERS[id].interval;
    const steer = id === "fisher" && coordActive(state) && coordFishLow(state) ? COORD.fisherBoost : 1; // koordinatör balık stoğu düşükse balıkçıyı öne alır
    let clock = helperClock(state, id) + dt * n * skillBonus(state, "harvest") * (1 + perkValue(state, "hands")) * steer;
    while (clock >= interval) {
      if (!HELPER_WORK[id](state)) { clock = interval; break; } // işi yok, bekleme birikmez
      clock -= interval;
    }
    setHelperClock(state, id, clock);
  }
}

// Her iş iş yaptıysa true döner
// Yardımcıların ekeceği ürün: istenen ekilebilir ve parası yetiyorsa o, değilse ekilebilen en pahalı (parası yeten) ürün
function plantableCrop(state, wanted) {
  const ok = (id) => canPlant(state, id) && canAffordSeed(state, id);
  if (ok(wanted)) return wanted;
  let best = null;
  for (const id of CROP_ORDER) if (ok(id) && (!best || CROPS[id].seedCost > CROPS[best].seedCost)) best = id;
  return best;
}

// "En kârlı" mod: şu an ekilebilen, mevsim çarpanıyla en yüksek kâr/sn veren ürün (parası BEST_CROP_RESERVE tohumluğa yetmiyorsa atlanır)
const plantedCount = (state, id) => state.plots.reduce((n, pl) => n + (pl && pl.crop === id ? 1 : 0), 0);
function bestCrop(state) {
  const season = currentSeason(state).id;
  let best = null, bestRate = -1;
  for (const id of CROP_ORDER) {
    const c = CROPS[id];
    if (!canPlant(state, id) || state.money < c.seedCost * BEST_CROP_RESERVE) continue;
    const rate = (c.sellPrice * coordProjected(state, id) - c.seedCost) / (c.growSeconds / Math.max(0.01, seasonMultFor(state, id, season))); // K79: yoldaki arz (tarlada büyüyen, depoda) fiyata katılır
    if (rate > bestRate || (rate === bestRate && plantedCount(state, id) < plantedCount(state, best))) { bestRate = rate; best = id; }
  }
  return best;
}

// K64 "Mevsimlik" mod: şu an ekilebilen, mevsim çarpanı en yüksek ürün (eşitlikte pahalı olan; parası BEST_CROP_RESERVE tohumluğa yetmeyen atlanır)
function seasonCrop(state) {
  const season = currentSeason(state).id;
  let best = null, bm = -1;
  for (const id of CROP_ORDER) {
    const c = CROPS[id];
    if (!canPlant(state, id) || state.money < c.seedCost * BEST_CROP_RESERVE) continue;
    const m = seasonMultFor(state, id, season) * coordProjected(state, id); // K79: yoldaki arz doygunluğu düşürürse sıra değişir
    if (m > bm + 1e-9 || (Math.abs(m - bm) <= 1e-9 && plantedCount(state, id) < plantedCount(state, best)) || (Math.abs(m - bm) <= 1e-9 && plantedCount(state, id) === plantedCount(state, best) && c.sellPrice > CROPS[best].sellPrice)) { bm = m; best = id; }
  }
  return best;
}

// Yardımcıların ekeceği ürünü ayarlara göre seçer: yem önceliği > en kârlı mod > istenen ürün
// Hayvan yemi ürünü: stok, hayvan başına feedReserve x mult altındaysa ve ekilebiliyorsa o ürün (yoksa null)
// Mevsimlik yem ürünü (mısır) mevsimi gelince bir yıllık stok için 4x hedeflenir
function feedCrop(state, mult) {
  for (const [n, f, a] of [[state.hens, COOP.feed, COOP.feedReserve], [state.cows, BARN.feed, BARN.feedReserve], [state.sheep, PEN.feed, PEN.feedReserve]])
    if (n > 0 && (state.inventory[f] || 0) < n * a * mult * (CROPS[f].plantSeasons ? 4 : 1) && canPlant(state, f) && canAffordSeed(state, f)) return f;
  return null;
}
// Hayvan yemi uyarısı (K42): stok hayvan başına rezervin altındaysa metin, yoksa null; mevsimi geçmiş yemde mevsim bilgisi verilir
function feedWarning(state) {
  for (const [n, f, a, label] of [[state.hens, COOP.feed, COOP.feedReserve, "Tavuk"], [state.cows, BARN.feed, BARN.feedReserve, "İnek"], [state.sheep, PEN.feed, PEN.feedReserve, "Koyun"]]) {
    const stock = state.inventory[f] || 0, need = n * a;
    if (n <= 0 || stock >= need) continue;
    const c = CROPS[f], head = stock > 0 ? `${label} yemi (${c.name}) azalıyor: ${stock}/${need}` : `${label} yemi (${c.name}) bitti`;
    if (!canPlant(state, f)) return `${head}; ${c.name} yalnızca ${c.plantSeasons.map((id) => SEASONS.find((x) => x.id === id).name).join(" / ")} mevsiminde ekilir`;
    return `${head}: ${c.name} ek`;
  }
  return null;
}

// Koordinatör (K38/K40): açık siparişleri tarif ağacı boyunca (zincirleme ara ürünler dahil) açar.
//  reserve: depodan ayrılan (satılmayan) adet; grow: stokta olmayıp ekilmesi/üretilmesi gereken yaprak ürün (ekin, süt, balık...);
//  craft: üretilecek evrimleşmiş ürün adedi (hammadde eksik değilse tarifle üretilir).
function coordActive(state) { return helperCount(state, "coord") > 0 && state.settings.coordOn !== false; }
function coordPlan(state) {
  const left = { ...state.inventory }, reserve = {}, grow = {}, craftN = {}, order = [];
  const add = (m, id, n) => { m[id] = (m[id] || 0) + n; };
  const walk = (id, qty, depth) => {
    const take = Math.min(left[id] || 0, qty);
    if (take > 0) { left[id] -= take; add(reserve, id, take); }
    const missing = qty - take;
    if (missing <= 0) return;
    const rec = depth < 6 && RECIPES.find((r) => r.output === id);
    if (!rec) { add(grow, id, missing); return; }
    add(craftN, id, missing); if (!order.includes(id)) order.push(id);
    for (const m in rec.inputs) walk(m, recipeNeed(state, rec, m) * missing, depth + 1);
  };
  const br = state.boss && state.boss.phase === "demand" && state.boss.req; // yaratığın isteği her siparişten önce: stok ayrılır, eksik ekilir
  if (br) for (const id in br.items) { const n = br.items[id] - (br.given[id] || 0); if (n > 0) walk(id, n, 0); }
  const bossGrow = { ...grow };
  const tr = state.trader; // takas talebi: istenen ürünler satılmaz, eksik olanlar ekilir/üretilir (siparişlerden önce)
  if (tr) tr.offers.forEach((o, i) => { if (offerRequested(state, i)) for (const id in o.give) { const n = o.give[id]; if (n > 0) walk(id, n, 0); } });
  const ranked = coordRank(state);
  for (const r of ranked) for (const id in r.order.items) walk(id, r.order.items[id], 0);
  return { reserve, grow, bossGrow, craft: craftN, order, ranked: ranked.map((r) => ({ slot: r.slot, eta: r.eta, feasible: r.feasible, left: r.order.left })) };
}
// K76: siparişleri sıraya koyar: süresinde yetişebilenler önce, bunların içinde teslim süresi en az kalan; yetişemeyenler sona
// eta: eksik ürünün tahmini hazır olma süresi (sn); stoktaki, balık/süt/yumurta gibi ekilmeyen ürünler 0 sayılır
function coordEta(state, id, qty, depth = 0) {
  if ((state.inventory[id] || 0) + (state.carry[id] || 0) >= qty) return 0;
  const c = CROPS[id];
  if (c) {
    if (!canPlant(state, id)) return Infinity;
    return c.growSeconds / Math.max(0.01, seasonMultFor(state, id, currentSeason(state).id));
  }
  const rec = depth < 6 && RECIPES.find((r) => r.output === id);
  return rec ? Math.max(0, ...Object.keys(rec.inputs).map((m) => coordEta(state, m, recipeNeed(state, rec, m) * qty, depth + 1))) : 0;
}
function coordRank(state) {
  const list = [];
  state.orders.forEach((o, slot) => {
    if (!o || o.wait !== undefined) return;
    const eta = Math.max(0, ...Object.keys(o.items).map((id) => coordEta(state, id, o.items[id])));
    list.push({ slot, order: o, eta, feasible: eta <= o.left });
  });
  return list.sort((a, b) => (b.feasible - a.feasible) || (a.order.left - b.order.left));
}
function coordNeeds(state) { // toplam talep (ayrılan + eksik) ürün başına
  const p = coordPlan(state), t = { ...p.reserve };
  for (const id in p.grow) t[id] = (t[id] || 0) + p.grow[id];
  return t;
}
// Siparişe göre ekilecek ürün: en büyük açık (depo + çanta + büyüyenler sayıldıktan sonra); yoksa null
function coordCrop(state, grow = coordPlan(state).grow) {
  let best = null, bd = 0;
  for (const id in grow) {
    if (!CROPS[id] || !canPlant(state, id) || !canAffordSeed(state, id)) continue;
    let have = state.carry[id] || 0;
    for (const pl of state.plots) if (pl && pl.crop === id) have += cropInfo(id).yield || 1;
    if (grow[id] - have > bd) { bd = grow[id] - have; best = id; }
  }
  return best;
}
// Hayvan ürünü stok hedefi ("Hayvan"/"Dengeli" önceliği): yumurta, süt ve her balık türünden bu kadarı satılmaz
function coordStockTarget(state, id) {
  if (state.settings.coordFocus === "orders") return 0;
  if (id !== "fish" && COORD.stock[id]) return COORD.stock[id]; // yumurta, süt, bal, yün
  return FISHING.fish.some((f) => f.id === id && !f.rare) ? COORD.stock.fish : 0;
}
function coordFishLow(state) {
  return state.settings.coordFocus !== "orders" && FISHING.fish.some((f) => !f.rare && (state.inventory[f.id] || 0) < COORD.stock.fish);
}
function coordReserved(state, id) {
  if (!coordActive(state)) return 0;
  const p = coordPlan(state);
  return Math.max(p.reserve[id] || 0, Math.min(state.inventory[id] || 0, coordStockTarget(state, id)), coordSeedKeep(state, id));
}

// K76: arz-talep takibi. Depodaki, çantadaki ve tarlada büyüyen ürün de satılacak sayılır: bunlarla birlikte fiyat çarpanı
function coordIncoming(state, id) {
  let n = (state.inventory[id] || 0) + (state.carry[id] || 0);
  for (const pl of state.plots) if (pl && pl.crop === id) n += cropInfo(id).yield || 1;
  return n;
}
function coordProjected(state, id) { return satCurve(satLoad(state, id) + coordIncoming(state, id) / supplyCap(state, id), satFloor(id)); }
// Satıcı yalnızca doygun ürünü bekletir (stok makul sınırı aşarsa yine satar); elle satış etkilenmez
function factoryHold(state, id) {
  let n = 0;
  for (const f of FACTORIES) if (factoryLevel(state, f.id)) for (const r of f.recipes) if (r.inputs[id]) n = Math.max(n, r.inputs[id] * 2);
  return n;
}
function coordHolds(state, id) {
  if (!coordActive(state) || !(CROPS[id] || EVOLVED[id] || PRODUCE[id] || FRUITS[id])) return false;
  const n = state.inventory[id] || 0;
  if (n > 0 && n <= factoryHold(state, id)) return true; // K104: sahip olunan tesisin hammaddesinden iki parti satılmaz
  return n > 0 && satFactor(state, id) < COORD.holdBelow && n <= supplyCap(state, id) * COORD.holdCap;
}
// Piyasa için ekilecek ürün: kâr/sn x pazar x (stokla birlikte) arz-talep çarpanı; doygun olanlar elenir (hepsi doygunsa en iyisi)
function coordMarketCrop(state) {
  const season = currentSeason(state).id;
  let best = null, bestRate = -1, bestAny = null, anyRate = -1;
  for (const id of CROP_ORDER) {
    const c = CROPS[id];
    if (!canPlant(state, id) || !canAffordSeed(state, id) || state.money < c.seedCost * BEST_CROP_RESERVE) continue;
    if (state.coordSkip[id]) continue; // T109: oyuncu "Ekme" dedi
    const sat = coordProjected(state, id);
    const rate = (c.sellPrice * marketMult(state, id) * sat - c.seedCost) / (c.growSeconds / Math.max(0.01, seasonMultFor(state, id, season)));
    if (rate > anyRate) { anyRate = rate; bestAny = id; }
    if (sat >= COORD.satSkip && rate > bestRate) { bestRate = rate; best = id; }
  }
  return best || bestAny;
}
// Mevsimlik melez: Koordinatör başka önceliği yokken, şu mevsimde en iyi büyüyen melezi (ebeveynleri açık, ekilebilir, doygun değil) seçer;
// tohumu yoksa Melezlik'te üretir (coordHybridMake), varsa piyasa ekimi yerine tarlaların en çok yarısına eker. Satıcı bu tohumun HYBRID_QTY adedini satmaz.
function coordHybridTarget(state) {
  if (!coordActive(state) || !hybridLabOn(state)) return null;
  const season = currentSeason(state).id;
  let best = null, bs = 0;
  for (const h of HYBRIDS) {
    if (state.coordSkip[h.crop] || !cropUnlocked(state, h.a) || !cropUnlocked(state, h.b) || !canPlant(state, h.crop)) continue;
    const sat = coordProjected(state, h.crop);
    if (sat < COORD.satSkip) continue;
    const sc = EVOLVED[h.crop].sellPrice * seasonMultFor(state, h.crop, season) * sat / cropInfo(h.crop).growSeconds;
    if (sc > bs) { bs = sc; best = h; }
  }
  return best;
}
const coordSeedKeep = (state, id) => (EVOLVED[id] && EVOLVED[id].hybrid && state.inventory[id] > 0 && coordActive(state) && (coordHybridTarget(state) || {}).crop === id ? Math.min(state.inventory[id], HYBRID_QTY) : 0);
function coordHybridCrop(state) {
  const h = coordHybridTarget(state);
  return h && (state.inventory[h.crop] || 0) >= 1 && plantedCount(state, h.crop) < Math.max(1, Math.ceil(state.plots.length / 2)) ? h.crop : null;
}
// Hedef melezin tohumu azsa (depoda en çok 1) Melezlik'te üretir; bedel paranın dörtte birini aşmaz
function coordHybridMake(state) {
  const pk = coordPick(state);
  if (pk && pk.why !== "market" && pk.why !== "saturated" && pk.why !== "hybrid") return false; // yaratık, yem ve sipariş önce
  const h = coordHybridTarget(state);
  if (!h || (state.inventory[h.crop] || 0) > 1 || h.cost > state.money * 0.25 || !canHybridize(state, h.a, h.b)) return false;
  if (!hybridize(state, h.a, h.b)) return false;
  coordNote(`Melezlendi: ${h.name}`, "mevsime uygun");
  return true;
}
// Koordinatörün ekim kararı { crop, why }: yem > sipariş > piyasa; why = Plan özetindeki gerekçe
function coordPick(state) {
  const f = state.settings.coordFocus, o = coordCrop(state), crit = feedCrop(state, 1);
  const feed = (m) => feedCrop(state, m);
  const bc = coordCrop(state, coordPlan(state).bossGrow); // yaratık istiyorsa her şeyden önce onun ürünü ekilir
  if (bc) return { crop: bc, why: "boss" };
  const order = f === "animals" ? [[crit, "feed"], [feed(3), "feed"], [o, "order"]] : f === "balanced" ? [[crit, "feed"], [feed(2), "feed"], [o, "order"]] : [[crit, "feed"], [o, "order"], [feed(1.5), "feed"]];
  for (const [c, why] of order) if (c) return { crop: c, why };
  const hy = coordHybridCrop(state);
  if (hy) return { crop: hy, why: "hybrid" };
  const m = coordMarketCrop(state);
  return m ? { crop: m, why: coordProjected(state, m) < COORD.satSkip ? "saturated" : "market" } : null;
}

// T109: karar günlüğü (son 5 karar, oturumluk) ve plan satırlarının gerekçe metni
const COORD_LOG = 5;
let coordLog = [], coordLogLast = "";
function coordNote(text, why) { coordLog.unshift({ text, why }); if (coordLog.length > COORD_LOG) coordLog.length = COORD_LOG; }
const coordDecisions = () => coordLog.slice();
function coordPickWhy(state, pick) {
  const mult = Math.round(coordProjected(state, pick.crop) * 100) / 100;
  return pick.why === "boss" ? "yaratığın isteği" : pick.why === "feed" ? "hayvan yemi azaldı" : pick.why === "order" ? "siparişte eksik" : pick.why === "hybrid" ? "mevsime uygun melez" : pick.why === "saturated" ? `tüm ürünler doygun, en iyisi (x${mult})` : `piyasada kârlı (arz-talep x${mult})`;
}
function coordLogPick(state, pick) {
  const key = pick.crop + pick.why;
  if (key === coordLogLast) return;
  coordLogLast = key;
  coordNote(`Ekiliyor: ${(itemInfo(pick.crop) || { name: pick.crop }).name}`, coordPickWhy(state, pick));
}

// K97: Koordinatör tüccarın kârlı tekliflerini (kazanç > 0) kabul eder; sipariş için ayrılan stoğa dokunmaz
function coordTrade(state, plan) {
  if (!state.trader) return false;
  const rq = state.trader.offers.findIndex((o, i) => offerRequested(state, i) && canAcceptOffer(state, i)); // talep edilen takas: istenen miktar tamamlanınca otomatik yapılır
  if (rq >= 0 && acceptOffer(state, rq)) { coordNote("Talep edilen takas yapıldı", "istenen ürünler tamamlandı"); return true; }
  const val = (m) => { let v = 0; for (const id in m) v += m[id] * itemPrice(state, id) * sellMult(state); return v; };
  let best = -1, bestGain = 0;
  state.trader.offers.forEach((o, i) => {
    if (!canAcceptOffer(state, i)) return;
    for (const id in o.give) if ((state.inventory[id] || 0) - o.give[id] < ((plan.reserve || {})[id] || 0)) return;
    const g = o.type === "buy" ? o.pay - val(o.give) : val(o.get) - val(o.give);
    if (g > bestGain) { best = i; bestGain = g; }
  });
  const ok = best >= 0 && acceptOffer(state, best);
  if (ok) coordNote("Tüccar teklifi kabul edildi", `kazanç ~${Math.floor(bestGain)}`);
  return ok;
}

// K76: Yardımcı sekmesindeki "Plan" özeti: [{ kind: "order"|"plant"|"hold"|"avoid", id?, slot?, text, why }] (kayıt gerekmez, durumdan türetilir)
function coordSummary(state) {
  if (!coordActive(state)) return [];
  const out = [], plan = coordPlan(state), name = (id) => (itemInfo(id) || { name: id }).name;
  for (const r of plan.ranked) {
    const o = state.orders[r.slot], items = Object.keys(o.items).map((id) => `${o.items[id]} ${name(id).toLowerCase()}`).join(" + "), ready = canDeliver(state, r.slot);
    out.push({ kind: "order", slot: r.slot, left: Math.ceil(o.left), text: `Sipariş ${r.slot + 1}: ${items}`, why: ready ? "teslime hazır" : r.feasible ? `~${Math.ceil(r.eta / 60)} dk'da hazır olur, ${Math.ceil(o.left / 60)} dk kaldı` : "süresinde yetişmez, sona bırakıldı" });
  }
  const pick = coordPick(state);
  if (pick) out.push({ kind: "plant", id: pick.crop, text: `Ekiyor: ${name(pick.crop)}`, why: coordPickWhy(state, pick), act: "skip" });
  for (const id of CROP_ORDER) if (state.coordSkip[id]) out.push({ kind: "avoid", id, text: `Ekmiyor: ${CROPS[id].name}`, why: "elle kapatıldı", act: "unskip" });
  for (const id of CROP_ORDER) {
    const c = CROPS[id], sat = coordProjected(state, id);
    if (canPlant(state, id) && !state.coordSkip[id] && sat < COORD.satSkip && pick && pick.crop !== id) out.push({ kind: "avoid", id, text: `Ekmiyor: ${c.name}`, why: `doygun (x${Math.round(sat * 100) / 100})` });
  }
  for (const id of Object.keys(state.inventory)) if (coordHolds(state, id)) out.push({ kind: "hold", id, text: `Satıcı bekletiyor: ${name(id)}`, why: `fiyat düşük (x${Math.round(satFactor(state, id) * 100) / 100}), toparlanınca satılır`, act: "sell" });
  return out;
}

// T109: plan penceresindeki tek dokunuş geçersiz kılma: "skip"/"unskip" ekimi kapatır/açar, "sell" bekletilen ürünü hemen satar
function coordOverride(state, act, id) {
  if (act === "skip" || act === "unskip") {
    if (!CROPS[id]) return false;
    if (act === "skip") state.coordSkip[id] = true; else delete state.coordSkip[id];
    coordLogLast = "";
    coordNote(act === "skip" ? `Ekme: ${CROPS[id].name}` : `Ekmeye açıldı: ${CROPS[id].name}`, "elle");
    return true;
  }
  if (act === "sell" && (state.inventory[id] || 0) > 0) { sellItem(state, id); coordNote(`Satıldı: ${(itemInfo(id) || { name: id }).name}`, "elle"); return true; }
  return false;
}
function helperCrop(state, wanted) {
  if (coordActive(state)) {
    const pick = coordPick(state);
    if (pick) { coordLogPick(state, pick); return pick.crop; }
  }
  if (state.settings.feedFirst) { const c = feedCrop(state, 2); if (c) return c; }
  if (state.settings.plantMode !== "selected") { const c = feedCrop(state, 1); if (c) return c; } // "En kârlı" ve "Mevsimlik" modlar da yem eşiğini korur (K42)
  if (state.settings.plantMode === "best") { const b = bestCrop(state); if (b) return plantableCrop(state, b); }
  if (state.settings.plantMode === "season") { const b = seasonCrop(state); if (b) return plantableCrop(state, b); }
  return plantableCrop(state, wanted);
}

// Ayar değerini sıradaki değere çevirir (klavye ya da düğme); yeni değeri döndürür
function cycleHelperSetting(state, key) {
  const d = HELPER_SETTINGS[key];
  if (!d) return null;
  state.settings[key] = d.values[(d.values.indexOf(state.settings[key]) + 1) % d.values.length];
  return state.settings[key];
}
function helperSettingName(state, key) { const d = HELPER_SETTINGS[key]; return d.names[d.values.indexOf(state.settings[key])]; }

// Yürüyen yardımcılar (yalnızca canlı oyun, core.js açar): çiftçi ve ekici işi hemen yapmaz, bir iş kaydı açar;
// sahnedeki figür tarlaya varınca finishHelperJob çağrılır. Sim, çevrimdışı ve testlerde kapalıdır (iş anında yapılır).
// Ekranda en çok WALKERS[rol] figür görünür; figürlerin yetişemediği iş JOB_TIMEOUT sn sonra yerinde tamamlanır (denge bozulmaz).
const WALKERS = { farmer: 2, planter: 1 };
const JOB_TIMEOUT = 8;
const helperJobs = [];
let helperWalk = false;
function setHelperWalk(on) { helperWalk = on; if (!on) helperJobs.length = 0; }
const plotFree = (k) => !helperWalk || !helperJobs.some((j) => j.plot === k); // başka bir figürün yolda olduğu tarla seçilmez

function farmerPick(state) {
  const ok = (p, k) => p && p.growth >= 1 && plotFree(k);
  const need = coordActive(state) ? coordNeeds(state) : null;
  let i = need ? state.plots.findIndex((p, k) => ok(p, k) && need[p.crop]) : -1; // koordinatör: ihtiyaç duyulan ürün önce
  if (i < 0 && state.settings.harvestOrder === "value") { // K64: "Değerli önce": olgun tarlalar arasında birim satış fiyatı en yüksek ürün
    let bp = -1;
    state.plots.forEach((p, k) => { if (ok(p, k) && cropInfo(p.crop).sellPrice > bp) { bp = cropInfo(p.crop).sellPrice; i = k; } });
  }
  return i < 0 ? state.plots.findIndex(ok) : i;
}
function farmerDo(state, i) {
  const p = state.plots[i];
  if (!p || p.growth < 1) return false;
  const prev = p.crop;
  harvestPlot(state, i);
  if (helperCount(state, "planter") > 0) return true; // ekimi Ekici yapar; Çiftçi yalnız toplar
  const crop = helperCrop(state, prev); // Ekici yoksa (erken oyun) Çiftçi eskisi gibi yeniden eker
  if (crop) {
    payForSeed(state, crop);
    state.plots[i] = { crop, growth: 0 };
  }
  return true;
}
function planterPick(state) {
  const i = state.plots.findIndex((p, k) => !p && !plotBroken(state, k) && plotFree(k));
  return i < 0 || !helperCrop(state, state.selectedCrop) ? -1 : i;
}
function planterDo(state, i) {
  if (state.plots[i] || plotBroken(state, i)) return false;
  const crop = helperCrop(state, state.selectedCrop);
  if (!crop) return false;
  payForSeed(state, crop);
  state.plots[i] = { crop, growth: 0 };
  return true;
}
const JOB_DO = { farmer: farmerDo, planter: planterDo };
function finishHelperJob(state, job) {
  const k = helperJobs.indexOf(job);
  if (k >= 0) helperJobs.splice(k, 1);
  return JOB_DO[job.role](state, job.plot);
}
function tickHelperJobs(state, dt) {
  for (const j of helperJobs.slice()) { j.age += dt; if (j.age > JOB_TIMEOUT) finishHelperJob(state, j); }
}
// Figürler oyun saatiyle ilerler (çizimden bağımsız): boştayken yol kenarında bekler, işi alır, tarlaya yürür, WORK_SECS çalışır ve işi bitirir
const WALK_SPEED = 80, WORK_SECS = 0.6; // px/sn
const walkers = {}; // rol+sıra -> { x, y, job, work, working }
const walkerHome = (role, idx) => ({ x: 116, y: PLOT.y + 76 + (role === "planter" ? 0 : (idx + 1) * 12), job: null, work: 0, working: false });
function tickWalkers(state, dt) {
  for (const role in WALKERS) {
    const n = role === "farmer" ? state.farmers : state.helpers[role] || 0;
    for (let idx = 0; idx < Math.min(n, WALKERS[role]); idx++) {
      const w = walkers[role + idx] || (walkers[role + idx] = walkerHome(role, idx));
      if (w.job && helperJobs.indexOf(w.job) < 0) w.job = null; // iş zaman aşımıyla yerinde bitti
      if (!w.job) { const j = helperJobs.find((q) => q.role === role && !q.claimed); if (j) { j.claimed = true; w.job = j; w.work = 0; } }
      const home = walkerHome(role, idx);
      let tx = home.x, ty = home.y;
      if (w.job) { const r = plotRect(state, w.job.plot); tx = r.x + r.w / 2 - 8; ty = r.y + r.h * 0.55 - 8; }
      const dx = tx - w.x, dy = ty - w.y, d = Math.hypot(dx, dy), step = WALK_SPEED * dt;
      if (d > step) { w.x += dx / d * step; w.y += dy / d * step; } else { w.x = tx; w.y = ty; }
      w.working = !!w.job && d <= step;
      if (w.working) { w.work += dt; if (w.work >= WORK_SECS) { finishHelperJob(state, w.job); w.job = null; w.working = false; } }
    }
  }
}
// Yürüyen modda iş kaydı açar, değilse işi hemen yapar
function helperTask(state, role, pick) {
  const i = pick(state);
  if (i < 0) return false;
  if (helperWalk) helperJobs.push({ role, plot: i, age: 0, claimed: false });
  else JOB_DO[role](state, i);
  return true;
}

const HELPER_WORK = {
  farmer(state) { return helperTask(state, "farmer", farmerPick); },
  // Koordinatör: karşılanabilen siparişi teslim eder, değilse siparişteki eksik evrimleşmiş ürünü tarifle üretir
  coord(state) {
    if (!coordActive(state)) return false;
    if (state.boss.phase === "demand" && deliverBoss(state)) return true; // yaratığın isteği: eldeki mal hemen teslim
    for (let i = 0; i < state.orders.length; i++) if (canDeliver(state, i)) return deliverOrder(state, i);
    if (coordFactory(state)) return true;
    const plan = coordPlan(state); // yalnızca siparişin gerektirdiği ürünler üretilir; ara ürünler önce
    if (coordTrade(state, plan)) return true;
    for (const id of plan.order.slice().reverse()) {
      const rec = RECIPES.find((r) => r.output === id);
      if (rec && plan.craft[id] > 0 && canCraft(state, rec)) return craft(state, rec);
    }
    return coordHybridMake(state);
  },
  fisher(state) {
    catchFish(state, pickFish(Math.random, skillSum(state, "luck") + perkValue(state, "fishLuck"), state));
    return true;
  },
  seller(state) {
    if (state.settings.sellerOn === false) return false;
    sellerHolding = true;
    try {
      let n = 0;
      for (const id in state.inventory) n += sellableCount(state, id);
      return n >= state.settings.sellMin && sellAll(state) > 0;
    } finally { sellerHolding = false; }
  },
  planter(state) { return helperTask(state, "planter", planterPick); },
};

function helperCost(state, id) {
  const h = HELPERS[id];
  return Math.ceil(h.baseCost * Math.pow(h.costGrowth, helperCount(state, id)));
}

function buyHelper(state, id) {
  const cost = helperCost(state, id);
  if (state.money < cost) return false;
  state.money -= cost;
  if (id === "farmer") state.farmers++;
  else state.helpers[id] = (state.helpers[id] || 0) + 1;
  return true;
}

const farmerCost = (state) => helperCost(state, "farmer");
const buyFarmer = (state) => buyHelper(state, "farmer");

// İlk dakika rehberi: sıradaki hedefin tek satırlık metni; rehber bittiyse null (kayıt gerekmez, durumdan türetilir)
// İlk dakikalar rehberi v2 (K32): sıralı adımlar; yalnızca kazanılan adım ilerler (done koşulları kalıcıdır), state.guide kayıtlı adım sırasıdır.
// Her adım tek satır metin döndürür; null: o an gösterilecek yok. Oyuncu adımı atlayabilir (skipGuide).
const GUIDE = [
  { done: (s) => s.plots.some((p) => p) || s.harvests > 0, text: (s) => (canAffordSeed(s, s.selectedCrop) ? `Boş tarlaya ${cropInfo(s.selectedCrop).name.toLowerCase()} ek` : "Tohum için para biriktir") },
  { done: (s) => s.harvests >= 1, text: (s) => (s.plots.some((p) => p && p.growth >= 1) ? "Olgun tarlayı topla" : "Ürün büyüyor, bekle") },
  { done: (s) => s.soldTotal > 0 || inventoryValue(s) > 0, text: (s) => (carryCount(s) > 0 ? "Çantadakini depoya bırak" : s.plots.some((p) => p && p.growth >= 1) ? "Olgun tarlayı topla" : "Ürün büyüyor, bekle") },
  { done: (s) => s.farmers >= 1, text: (s) => (s.money >= farmerCost(s) ? "Çiftçi al (F)" : inventoryValue(s) > 0 ? "Ürünü sat (X)" : `Çiftçi için ${formatNumber(farmerCost(s))} para biriktir`) },
  { done: (s) => s.hens >= 1, text: (s) => (s.money >= henCost(s) ? "Kümese git: tavuk al" : `Tavuk için ${formatNumber(henCost(s))} para biriktir`) },
  { done: (s) => s.stats.fish >= 1, text: () => "İskeleye git: E ile olta at, yem gelince tekrar E" },
  { done: (s) => s.stats.orders >= 1, text: (s) => (s.orders.some((o, i) => canDeliver(s, i)) ? "Siparişi teslim et (O)" : "Siparişlere bak (O), ürünü topla ve teslim et") },
  { done: (s) => Object.keys(s.crafted).some((id) => s.crafted[id] > 0), text: () => `Birleştir (M): ${Object.keys(RECIPES[0].inputs).map((id) => `${RECIPES[0].inputs[id]} ${itemInfo(id).name.toLowerCase()}`).join(" + ")}` },
  { done: (s) => Object.keys(s.skills).length >= 1, text: (s) => (s.skillPoints > 0 ? "Yetenek puanı harca (M > Yetenek)" : "Yetenek puanı için hasat et ve sat") },
  { done: (s) => s.prestige.count > 0, show: (s) => s.plots.length >= EXPANSION.maxPlots, text: () => "16 tarla! Yeniden Doğ (M > Çiftlik): Altın Tohum kazan" },
];
function guideStep(state) {
  while (state.guide < GUIDE.length && GUIDE[state.guide].done(state)) state.guide++;
  return state.guide;
}
function skipGuide(state) {
  guideStep(state);
  if (state.guide < GUIDE.length && (!GUIDE[state.guide].show || GUIDE[state.guide].show(state))) state.guide++;
}
function guideText(state) {
  const i = guideStep(state);
  if (i >= GUIDE.length) return null;
  const g = GUIDE[i];
  if (g.show && !g.show(state)) return null;
  return g.text(state);
}
// Sonraki hedef (K33): görünür alımların en ucuzu. { id, name, cost, progress (0-1), ready } ya da null.
function goalCandidates(state) {
  const list = [];
  for (const id of HELPER_ORDER) {
    if (state.farmers < (GOAL.farmersFor[id] || 0)) continue;
    list.push({ id, name: HELPERS[id].name, cost: helperCost(state, id) });
  }
  if (state.plots.length < EXPANSION.maxPlots) list.push({ id: "plot", name: "Tarla", cost: expansionCost(state) });
  if (state.hens < COOP.maxHens) list.push({ id: "hen", name: "Tavuk", cost: henCost(state) });
  if (state.hens >= 1 && !state.barn) list.push({ id: "barn", name: "Ahır", cost: BARN.barnCost });
  if (state.barn && state.cows < BARN.maxCows) list.push({ id: "cow", name: "İnek", cost: cowCost(state) });
  if (state.greenhouse < GREENHOUSE.costs.length) list.push({ id: "greenhouse", name: "Sera", cost: greenhouseCost(state) });
  if (state.harvests >= GOAL.upgradeHarvests) for (const id of UPGRADE_ORDER) if (state.upgrades[id] < 200) list.push({ id, name: UPGRADES[id].name, cost: upgradeCost(state, id) });
  return list.filter((c) => Number.isFinite(c.cost));
}
function nextGoal(state) {
  let best = null;
  for (const c of goalCandidates(state)) if (!best || c.cost < best.cost) best = c;
  if (!best) return null;
  best.progress = Math.max(0, Math.min(1, state.money / best.cost));
  best.ready = state.money >= best.cost;
  return best;
}

function expansionCost(state) {
  if (state.plots.length >= EXPANSION.maxPlots) return Infinity;
  const base = EXPANSION.baseCost * Math.pow(EXPANSION.costGrowth, state.plots.length - EXPANSION.startPlots - perkValue(state, "plots"));
  return Math.ceil(base * Math.max(0.1, 1 - skillSum(state, "plotCost")));
}

function buyPlot(state) {
  const cost = expansionCost(state);
  if (state.money < cost) return false;
  state.money -= cost;
  state.plots.push(null);
  return true;
}

// Çevrimdışı geçen süreyi küçük adımlarla oynat; kazancı döndür (null: anlamlı süre geçmedi)
// Günlük görevler (K52, data/orders.js QUESTS). Yalnızca çevrimiçi ilerler: ilerleme sayaç farkından hesaplanır, çevrimdışı oynatma sonunda questSync sayaçları eşitler.
function questDifficulty(state) { return 1 + 0.5 * Math.log10(1 + Math.max(0, state.soldTotal) / 20000); }
function newQuest(state, taken, rng = Math.random) {
  const ids = Object.keys(QUESTS.types).filter((id) => !taken.includes(id) && QUESTS.types[id].need(state));
  if (!ids.length) return { wait: QUESTS.refillSeconds };
  const type = ids[Math.floor(rng() * ids.length)], t = QUESTS.types[type];
  return { type, target: Math.max(1, t.target(questDifficulty(state), state)), progress: 0, seen: t.counter(state), left: QUESTS.lifetime };
}
function questReward(state) { return Math.max(QUESTS.rewardMin, Math.round(Math.max(0, state.soldTotal) * QUESTS.rewardRate / 10) * 10); }
function questSync(state) { for (const q of state.quests) if (q.type) q.seen = QUESTS.types[q.type].counter(state); }
// Çevrimiçi her kare: süreyi ve ilerlemeyi işler; tamamlanan görevlerin adlarını döndürür (ödül verilmiş olur)
function tickQuests(state, dt, rng = Math.random) {
  while (state.quests.length < QUESTS.slots) state.quests.push({ wait: 0 });
  state.quests.length = QUESTS.slots;
  const done = [];
  for (let i = 0; i < QUESTS.slots; i++) {
    const q = state.quests[i];
    if (q.wait !== undefined) {
      q.wait -= dt;
      if (q.wait <= 0) state.quests[i] = newQuest(state, state.quests.filter((x, k) => k !== i && x.type).map((x) => x.type), rng);
      continue;
    }
    const t = QUESTS.types[q.type], cur = t.counter(state);
    q.progress = Math.min(q.target, q.progress + Math.max(0, cur - q.seen)); q.seen = cur; q.left -= dt;
    if (q.progress >= q.target) {
      state.stats.quests++; state.money += questReward(state);
      done.push(t.name); state.quests[i] = { wait: QUESTS.refillSeconds };
    } else if (q.left <= 0) state.quests[i] = { wait: 0 };
  }
  return done;
}

// Pazar siparişleri (data/orders.js). Slot: { items:{id:adet}, mult, points, left } ya da { wait: sn } (yenisi gelene kadar).
function orderValue(state, o) {
  let v = 0;
  for (const id in o.items) v += itemPrice(state, id) * o.items[id]; // güncel satış değeri (pazar dahil): ödül her zaman en az 2x
  return v;
}
function orderReward(state, o) { return Math.floor(orderValue(state, o) * o.mult * sellMult(state) / festivalSellMult(state) * (state.festival ? FESTIVAL.orderMult : 1) * (1 + perkValue(state, "orders") / 4) * (1 + skillSum(state, "orderPay"))); } // festivalde satış x1,5 yerine sipariş x2
function orderRefill(state) { return ORDERS.refillSeconds * (1 - perkValue(state, "orders")); }

// Aktif siparişlerin ana ürünleri (ilk anahtar değil: evrimleşmiş varsa o) farklı olsun diye yeni sipariş diğer yuvalardaki ürünleri dışlar
function orderItemsOf(o) { return o && o.items ? Object.keys(o.items) : []; }
function newOrder(state, rng = Math.random, others = []) {
  const sold = state.soldTotal, items = {};
  const taken = new Set(); others.forEach((o) => orderItemsOf(o).forEach((id) => taken.add(id)));
  const pick = (list) => list[Math.floor(rng() * list.length)];
  let crops = Object.keys(ORDERS.crops).filter((id) => ORDERS.crops[id][1] <= sold && cropUnlocked(state, id));
  const recipeOpen = (id) => { const rec = RECIPES.find((r) => r.output === id); return !rec || Object.keys(rec.inputs).every((m) => (!CROPS[m] || cropUnlocked(state, m)) && !(m === "honey" && !state.hives) && !(m === "wool" && !state.sheep)); }; // malzeme ürünü doğuşla açılmamışsa tarif siparişi çıkmaz
  let evo = Object.keys(ORDERS.evolved).filter((id) => ORDERS.evolved[id][1] <= sold && recipeOpen(id));
  const evo0 = evo.length; // açılan tarif sayısı
  // diğer yuvalarda kullanılmayan ürünleri tercih et (hepsi doluysa serbest)
  const freeCrops = crops.filter((id) => !taken.has(id)), freeEvo = evo.filter((id) => !taken.has(id));
  if (freeCrops.length) crops = freeCrops;
  if (freeEvo.length) evo = freeEvo;
  // havuç dışı bir ürün açıksa en az bir sipariş havuç dışı olsun
  const nonCarrot = crops.filter((id) => id !== "carrot");
  if (nonCarrot.length && !others.some((o) => orderItemsOf(o).some((id) => id !== "carrot")) && others.length >= ORDERS.slots - 1) crops = nonCarrot;
  const evoChance = Math.min(ORDERS.evolvedMaxChance, ORDERS.evolvedChance * evo0); // açılan tarif sayısı arttıkça sık
  const useEvo = evo.length > 0 && rng() < evoChance;
  const main = pick(crops);
  const fishIds = Object.keys(ORDERS.fish).filter((id) => ORDERS.fish[id][1] <= sold && !taken.has(id));
  if (!useEvo && fishIds.length && (state.stats.fish >= ORDERS.fishOrderAfter || state.helpers.fisher > 0) && rng() < ORDERS.fishChance) {
    const f = pick(fishIds);
    items[f] = ORDERS.fish[f][0]; // balık siparişi: yalnızca o balık
  } else if (useEvo) {
    const e = pick(evo);
    items[e] = ORDERS.evolved[e][0];
    items[main] = Math.max(2, Math.ceil(ORDERS.crops[main][0] * 0.6));
  } else {
    items[main] = ORDERS.crops[main][0];
  }
  return {
    items, points: 0,
    mult: useEvo ? ORDERS.evolvedReward : ORDERS.rewardMin + rng() * (ORDERS.rewardMax - ORDERS.rewardMin),
    left: ORDERS.minSeconds + rng() * (ORDERS.maxSeconds - ORDERS.minSeconds),
  };
}

// Canlı oyunda her karede çağrılır (advance'tan ayrı: çevrimdışıyken siparişler ilerlemez). true: bir sipariş yenilendi/doldu
function tickOrders(state, dt, rng = Math.random) {
  let changed = false;
  while (state.orders.length < ORDERS.slots) state.orders.push({ wait: 0 });
  state.orders.length = ORDERS.slots;
  for (let i = 0; i < ORDERS.slots; i++) {
    const o = state.orders[i];
    if (o.wait !== undefined) {
      o.wait -= dt;
      if (o.wait <= 0) { state.orders[i] = newOrder(state, rng, state.orders.filter((x, k) => k !== i)); changed = true; }
    } else {
      o.left -= dt;
      if (o.left <= 0) { state.orders[i] = newOrder(state, rng, state.orders.filter((x, k) => k !== i)); changed = true; }
    }
  }
  return changed;
}

// Süre dolmadan uyarı: stoğu tamam bir sipariş ya da kabul edilebilir tüccar teklifi varken bitmesine warnSeconds kala bir kez mesaj döner (warned: WeakSet, kayda yazılmaz)
function expiryWarnings(state, warned) {
  const out = [];
  state.orders.forEach((o, i) => {
    if (o && o.wait === undefined && o.left <= ORDERS.warnSeconds && !warned.has(o) && canDeliver(state, i)) { warned.add(o); out.push(`Sipariş ${i + 1} ${Math.ceil(o.left)} sn sonra bitiyor, teslim et!`); }
  });
  const tr = state.trader;
  if (tr && tr.left <= ORDERS.warnSeconds && !warned.has(tr)) {
    const n = tr.offers.filter((o, i) => canAcceptOffer(state, i)).length;
    warned.add(tr);
    if (n) out.push(`Gezgin tüccar ${Math.ceil(tr.left)} sn sonra ayrılıyor, ${n} teklif hazır!`);
  }
  return out;
}

// Teslim edilebilir adet: tavuk yemi ayrılır, elle saklama (hold) teslimi engellemez
function orderStock(state, id) {
  return Math.max(0, (state.inventory[id] || 0) - feedReserved(state, id));
}
function canDeliver(state, i) {
  const o = state.orders[i];
  if (!o || o.wait !== undefined) return false;
  return Object.keys(o.items).every((id) => orderStock(state, id) >= o.items[id]);
}
function deliverOrder(state, i) {
  if (!canDeliver(state, i)) return false;
  const o = state.orders[i], reward = orderReward(state, o);
  for (const id in o.items) { state.inventory[id] -= o.items[id]; if (state.inventory[id] <= 0) delete state.inventory[id]; }
  state.money += reward; noteSrc(state, "order", reward);
  state.stats.orders++;
  addSkillPoints(state, o.points + (state.stats.orders % ORDERS.pointEvery === 0 ? 1 : 0)); // her 3. sipariş 1 yetenek puanı verir
  state.orders[i] = { wait: orderRefill(state) };
  fxPush({ kind: "sell", amount: reward, order: true });
  return true;
}

// K65: sistem saati kayıttan belirgin biçimde geriye alınmış mı (1 dk tolerans); öyleyse çevrimdışı kazanç yoktur
const clockWentBack = (state, now) => now < state.savedAt - 60000;

function supplyLoadSum(state) { let n = 0; for (const id in state.supply || {}) n += state.supply[id]; return n; }
// K81: elle saklanan ya da Koordinatör'ün doygun diye beklettiği stok (adet, satış değeri)
function offlineHeld(state) {
  let count = 0, value = 0;
  for (const id in state.inventory) {
    if (!itemInfo(id) || !(state.hold[id] || coordHolds(state, id))) continue;
    const n = state.inventory[id]; count += n; value += saleValue(state, id, n);
  }
  return { count, value };
}
function simulateOffline(state, now) {
  let secs = Math.min((now - state.savedAt) / 1000, offlineCap(state));
  if (!(secs >= CONFIG.minOfflineSeconds)) return null; // 1 dk altı yokluk (sekme değiştirme gibi) kazanç/özet üretmez
  const capped = (now - state.savedAt) / 1000 > offlineCap(state);
  const rawAway = (now - state.savedAt) / 1000;
  state.savedAt = now; // süre tüketildi: kayıt yazılamasa bile (ör. ikinci sekme) aynı aralık yeniden oynatılmaz
  const before = { money: state.money, inv: { ...state.inventory } };
  const total = secs, rate = CONFIG.offlineRate;
  const secs0 = secs * rate;
  secs *= rate; // verim: geçen sürenin yalnızca rate kadarı oynatılır
  const step = 2;
  const market = state.market; state.market = null; // çevrimdışıyken ortalama talep (1) alınır
  const worth0 = state.money + inventoryValue(state), sold0 = state.soldTotal, load0 = supplyLoadSum(state); // K81: özet için satış, doygunluk
  state._offline = { left: secs, spent: 0 };
  try { while (secs > 0) { state._offline.left = secs; advance(state, Math.min(step, secs)); secs -= step; } } finally { var spent = state._offline.spent; delete state._offline; }
  tickSupply(state, total - secs0); // K81: oynatılmayan süre için de doygunluk toparlanır (tau gerçek süreyle)
  if (state.weather) { state.weather.left -= total - secs0; if (state.weather.left <= 0) state.weather = null; } // süren hava olayı gerçek süreyle biter; yokluğunda yenisi başlamaz (tickWeather çevrimiçi)
  state.records.playTime += total - secs0; state.records.tourTime += total - secs0; // K61: oynatılmayan çevrimdışı süre de sayılır (advance yalnızca verimli payı saydı)
  const gained = {};
  for (const id in state.inventory) {
    const d = state.inventory[id] - (before.inv[id] || 0);
    if (d > 0) gained[id] = d;
  }
  state.market = market;
  fxEvents.length = 0; // oynatılan geçmişin geri bildirimi gösterilmez
  questSync(state);
  const stockGain = inventoryValue(state) - (worth0 - before.money), moneyDelta = state.money - before.money; // K55: para farkı ve satılmamış stok değeri ayrı; netValue = para farkı + stok değeri
  const held = offlineHeld(state), load1 = supplyLoadSum(state);
  return { sold: state.soldTotal - sold0, heldCount: held.count, heldValue: held.value, satRelief: load0 > 0 ? Math.max(0, 1 - load1 / load0) : 0, defenses: Object.values(state.defenses).reduce((a, b) => a + b, 0), seconds: total, rate, cap: offlineCap(state), fill: Math.min(1, rawAway / offlineCap(state)), gained, moneyDelta, spent, seedSpent: spent, stockGain, netValue: moneyDelta + stockGain, worthDelta: state.money + inventoryValue(state) - worth0, capped };
}

// K60: doğuşa bağlı ürün açık mı (yalnızca prestige.count'a bakar; kayıtta bayrak yok)
function cropRebirthLocked(state, id) {
  const c = cropInfo(id);
  return !!c && !!c.unlockRebirth && state.prestige.count < c.unlockRebirth;
}
// K77: doğuşla açılmamış ürün, tüccardan alınmış tohum varsa yine de ekilebilir
function cropUnlocked(state, id) {
  const c = cropInfo(id);
  return !!c && (!cropRebirthLocked(state, id) || (state.seedBag[id] || 0) > 0);
}
// K77: doğuşla henüz açılmamış ürünün (tüccar tohumundan yetişen) satış primi; doğuşla açılınca prim biter
function seedPremium(state, id) { return cropRebirthLocked(state, id) ? TRADER.seedPremium : 1; }
function canPlant(state, id) {
  const c = cropInfo(id);
  if (!c || !cropUnlocked(state, id) || (c.plantSeasons && !c.plantSeasons.includes(currentSeason(state).id))) return false;
  return !state._offline || offlineFits(state, id); // çevrimdışı oynatmada yalnızca kalan sürede bitebilecek ürün ekilir (K41)
}
// Çevrimdışı: ürün kalan efektif sürede olgunlaşıp hasat edilebilir mi? Mevsim geçişleri ileri doğru hesaplanır (yetenek çarpanı dahil, hava yok sayılır).
function offlineFits(state, id) {
  const c = cropInfo(id), left = state._offline.left - HELPERS.farmer.interval; // hasat payı
  let clock = state.seasonClock, t = 0, progress = 0;
  while (t < left && progress < 1) {
    const season = SEASONS[Math.floor(clock / CONFIG.seasonSeconds) % SEASONS.length].id;
    const span = Math.min(left - t, CONFIG.seasonSeconds - (clock % CONFIG.seasonSeconds));
    const rate = seasonMultFor(state, id, season) * (skillBonus(state, "growth") + skillSum(state, season));
    progress += (span * rate) / c.growSeconds; t += span; clock += span;
  }
  return progress >= 1;
}

// Ekilemeyen tarlada kullanıcıya gösterilecek sebep (null: sebep yok ya da tarla dolu)
function plantBlockReason(state, i) {
  const c = cropInfo(state.selectedCrop);
  if (!c || state.plots[i]) return null;
  if (plotBroken(state, i)) return "Tarla yıkık: önce onar";
  if (!cropUnlocked(state, state.selectedCrop)) return `${c.name}: ${c.unlockRebirth}. yeniden doğuştan sonra açılır`;
  if (!canPlant(state, state.selectedCrop)) {
    const names = c.plantSeasons.map((id) => SEASONS.find((x) => x.id === id).name).join(" / ");
    return `${c.name} yalnızca ${names} mevsiminde ekilir`;
  }
  if (c.evolved && !canAffordSeed(state, state.selectedCrop)) return `Depoda ${c.name} yok (tohum olarak 1 adet gerekir)`;
  if (!c.evolved && state.money < c.seedCost) return `Yetersiz para: tohum ${formatNumber(c.seedCost)}`;
  return null;
}

function plantPlot(state, i) {
  const crop = cropInfo(state.selectedCrop);
  if (!crop || state.plots[i] || plotBroken(state, i) || !canAffordSeed(state, state.selectedCrop) || !canPlant(state, state.selectedCrop)) return false;
  payForSeed(state, state.selectedCrop);
  state.plots[i] = { crop: state.selectedCrop, growth: 0 };
  return true;
}

// h hasatta toplam kaç yetenek puanı kazanılmış olur
// K94: satıştan puan, toplam satışın üssüyle (CONFIG.sellPointPow) artar: büyük ağaç oyun boyunca doluyor, ilk turda dolmuyor
const sellPoints = (sold) => Math.floor(Math.pow(sold / CONFIG.sellPerPoint, CONFIG.sellPointPow));
function harvestPoints(h) {
  let n = 0, need = CONFIG.harvestPointBase;
  while (h >= need) { h -= need; need += CONFIG.harvestPointStep; n++; }
  return n;
}

// Çantadaki ürün sayısı ve sığacak üst sınır
function carryCount(state) {
  return Object.values(state.carry).reduce((a, b) => a + b, 0);
}

function carryCap(state) {
  return CONFIG.carryCap + Math.floor(skillSum(state, "carry"));
}

// Çanta depoya bırakılır (karakter depoya yaklaşınca); bırakılan toplam adedi döndürür
function depositCarry(state) {
  let n = 0;
  for (const id in state.carry) { state.inventory[id] = (state.inventory[id] || 0) + state.carry[id]; n += state.carry[id]; }
  state.carry = {};
  return n;
}

// toCarry: oyuncu elle toplar, ürün çantaya girer (çanta doluysa olmaz); çiftçiler doğrudan depoya koyar
// Görsel geri bildirim olayları (main/fx tüketir). Çevrimdışı oynatmada atılır, kuyruk sınırlıdır.
const fxEvents = [];
function fxPush(e) { if (fxEvents.length < 50) fxEvents.push(e); }

function harvestPlot(state, i, toCarry = false) {
  const plot = state.plots[i];
  if (!plot || plotProgress(plot) < 1) return false;
  if (toCarry && carryCount(state) >= carryCap(state)) return false;
  const bag = toCarry ? state.carry : state.inventory;
  bag[plot.crop] = (bag[plot.crop] || 0) + (cropInfo(plot.crop).yield || 1);
  state.harvests++;
  state.records.harvests[plot.crop] = (state.records.harvests[plot.crop] || 0) + 1;
  const earned = harvestPoints(state.harvests);
  addSkillPoints(state, earned - state.harvestPointsGiven);
  state.harvestPointsGiven = earned;
  state.plots[i] = null;
  fxPush({ kind: "harvest", i, id: plot.crop, carry: !!toCarry }); // carry: çantaya mı (efekt çantaya ya da depoya uçar)
  return true;
}

// K57: ham ekin primi (CROP_PREMIUM), toplam satışa göre logaritmik büyür
function cropPremium(state) {
  const f = Math.min(1, Math.max(0, Math.log(Math.max(1, state.soldTotal) / CROP_PREMIUM.from) / Math.log(CROP_PREMIUM.full / CROP_PREMIUM.from)));
  return 1 + CROP_PREMIUM.bonus * f;
}
// Birim satış fiyatı (yumurta ve balıkta ilerlemeye göre ölçeklenir)
function itemPrice(state, id) {
  const base = itemInfo(id).sellPrice * marketMult(state, id);
  if (CROPS[id]) return base * cropPremium(state) * seedPremium(state, id) * (1 + perkValue(state, "cropSell"));
  if (EVOLVED[id] && (EVOLVED[id].factory || EVOLVED[id].hybrid) && !EVOLVED[id].scaled) return base * cropPremium(state);
  if (!PRODUCE[id] && !FRUITS[id] && !RARE_FISH[id] && !(EVOLVED[id] && EVOLVED[id].scaled)) return base;
  return base * Math.max(1, Math.sqrt(state.soldTotal) / PRODUCE_SCALE.divisor) * (PRODUCE[id] || RARE_FISH[id] ? 1 + perkValue(state, "animalSell") + skillSum(state, "animalSell") : 1) * (FRUITS[id] ? 1 + skillSum(state, "fruitSell") : 1);
}

// Pazar dalgalanması (data/weather.js MARKET): ürünün güncel talep çarpanı (pazar yoksa 1)
function marketMult(state, id) { return (state.market && state.market[id]) || 1; }
const marketIds = () => Object.keys(CROPS).concat(Object.keys(EVOLVED).filter((id) => !isDailyItem(id)), Object.keys(PRODUCE), Object.keys(FRUITS), Object.keys(RARE_FISH));
function tickMarket(state, dt, rng = Math.random) {
  if (state.soldTotal < MARKET.minSold) return;
  state.marketClock -= dt;
  if (state.marketClock > 0) return;
  state.marketClock = MARKET.interval;
  if (!state.market) state.market = {};
  for (const id of marketIds()) {
    const m = state.market[id] || 1;
    state.market[id] = Math.min(MARKET.maxMult, Math.max(MARKET.minMult, m + (rng() - 0.5) * MARKET.step + (1 - m) * MARKET.pull));
  }
}
// K74: arz-talep dengesi (data/weather.js SUPPLY): ürün başına doygunluk yükü state.supply[id] (kaydedilir; çevrimdışıyken de boşalır)
function supplyCap(state, id) {
  const plots = Math.max(SUPPLY.minPlots, state.plots.length), c = CROPS[id] || EVOLVED[id];
  if (!c || !c.growSeconds) return plots * SUPPLY.otherPerPlot * (EVOLVED[id] ? SUPPLY.evolvedCap : 1);
  return plots * (60 / c.growSeconds) * SUPPLY.minutes * (EVOLVED[id] ? SUPPLY.evolvedCap : 1);
}
// Ekinlerde taban, tohum maliyetinin 1,5 katını karşılayacak kadar yüksektir (ucuz ürünlerde ekim zarara dönmesin; havuç doygunlaşmaz)
const satFloor = (id) => (CROPS[id] && CROPS[id].seedCost ? Math.min(1, Math.max(SUPPLY.floor, SUPPLY.seedCover * CROPS[id].seedCost / CROPS[id].sellPrice)) : SUPPLY.floor);
const satCurve = (L, floor = SUPPLY.floor) => floor + (1 - floor) * Math.exp(-Math.pow(Math.max(0, L), 1.5));
function satLoad(state, id) { return (state.supply && state.supply[id]) || 0; }
function satFactor(state, id) { return satCurve(satLoad(state, id), satFloor(id)); }
function tickSupply(state, dt) {
  if (!state.supply) { state.supply = {}; return; }
  const k = Math.exp(-dt / SUPPLY.tau);
  for (const id in state.supply) { state.supply[id] *= k; if (state.supply[id] < 0.005) delete state.supply[id]; }
}
// n adet satışın fiyat çarpanı ortalaması (birim birim ilerler; büyük n için dilimlenir)
function satAverage(state, id, n) {
  const cap = supplyCap(state, id), steps = Math.min(n, 40), per = n / steps;
  const floor = satFloor(id);
  let L = satLoad(state, id), sum = 0;
  for (let i = 0; i < steps; i++) { sum += satCurve(L + per / cap / 2, floor); L += per / cap; }
  return sum / steps;
}
function saleValue(state, id, n) {
  if (n <= 0) return 0;
  return Math.round(n * itemPrice(state, id) * sellMult(state) * satAverage(state, id, n));
}
function recordSale(state, id, n) { if (!state.supply) state.supply = {}; state.supply[id] = satLoad(state, id) + n / supplyCap(state, id); }
// Arayüz için: { sat: 0..1 doygunluk (0 taze, 1 en kötü), mult, label }
function supplyInfo(state, id) {
  const mult = satFactor(state, id), sat = Math.min(1, Math.max(0, (1 - mult) / Math.max(0.01, 1 - satFloor(id))));
  return { sat, mult, load: satLoad(state, id), label: sat < 0.1 ? "Taze" : sat < 0.35 ? "Dengeli" : sat < 0.65 ? "Doygun" : "Çok doygun" };
}

// En belirgin talep: { id, mult } (yüksek ya da düşük), yoksa null; üstteki "Pazar: Domates yüksek" etiketi için
function marketHighlight(state) {
  if (!state.market) return null;
  let best = null;
  for (const id of marketIds()) {
    const m = state.market[id] || 1, d = Math.abs(m - 1);
    if ((m >= MARKET.showHigh || m <= MARKET.showLow) && (!best || d > best.d)) best = { id, mult: m, d };
  }
  return best;
}

// Normal ya da evrimleşmiş ürün bilgisi: { name, sellPrice, color }
function itemInfo(id) {
  return CROPS[id] || EVOLVED[id] || PRODUCE[id] || FRUITS[id] || RARE_FISH[id];
}

// "Hepsini sat" ile satılacak (saklanmayan) ürünlerin değeri
// Satılabilir adet: elle saklananlar satılmaz, tavukların yemi (tavuk başına feedReserve) ayrılır
let sellerHolding = false; // K76: yalnızca satıcı yardımcısı çalışırken doygun ürünler bekletilir
function sellableCount(state, id) {
  if (state.hold[id] || (sellerHolding && coordHolds(state, id))) return 0;
  return Math.max(0, (state.inventory[id] || 0) - feedReserved(state, id) - coordReserved(state, id));
}

// Gelir çarpanı: satış yetenekleri x Altın Tohum bonusu
function effectiveSeeds(seeds) {
  return seeds <= PRESTIGE.knee ? seeds : PRESTIGE.knee + Math.pow(seeds - PRESTIGE.knee, PRESTIGE.softPow);
}
function seedMult(seeds) { return 1 + PRESTIGE.bonusPerSeed * effectiveSeeds(seeds); }
function legendMult(state) { return 1 + LEGEND.bonusPerSeal * state.legend.seals; } // K71
function prestigeMult(state) { return seedMult(state.prestige.seeds) * legendMult(state); }

function festivalSellMult(state) { return state.festival ? FESTIVAL.sellMult : 1; }
function sellMult(state) {
  return skillBonus(state, "sell") * prestigeMult(state) * festivalSellMult(state) * toolSellMult(state);
}

// Hasat Festivali: "start" / "end" döndürür (main.js bildirir); çevrimdışı oynatma bunu çağırmaz
function tickFestival(state, dt, rng = Math.random) {
  if (state.festival) {
    state.festival.left -= dt;
    if (state.festival.left > 0) return null;
    state.festival = null; state.festivalClock = FESTIVAL.minGap + rng() * (FESTIVAL.maxGap - FESTIVAL.minGap);
    return "end";
  }
  state.festivalClock -= dt;
  if (state.festivalClock > 0) return null;
  if (state.weather) { state.festivalClock = 10; return null; } // hava olayı bitince başlar
  state.festival = { left: FESTIVAL.duration }; state.stats.festivals++;
  return "start";
}

// Gezgin tüccar (K59). state.trader = null | { left, offers: [{ type, give: {id: n}, get: {id: n}, pay, done }] }, state.traderClock: sonraki gelişe kalan süre (yalnızca çevrimiçi azalır)
const traderGap = (rng) => TRADER.minGap + rng() * (TRADER.maxGap - TRADER.minGap);
const unitValue = (state, id) => itemPrice(state, id) * sellMult(state);
// Tüccarın takasta verebileceği nadir ürünler: nadir balıklar, meyveler ve henüz o kadar kolay yapılamayan evrimleşmiş ürünler
const isDailyItem = (id) => !!(RECIPES.find((r) => r.output === id) || {}).daily; // giriş ödülü tarifi ürünü: piyasa dalgalanması ve tüccar ödülü dışında
const traderPrizes = () => Object.keys(RARE_FISH).concat(Object.keys(FRUITS), EVOLVED_ORDER.filter((id) => id !== "cheese" && !isDailyItem(id))); // giriş ödülü tarifleri tüccardan da alınmaz
function traderGiveable(state) { // oyuncunun elindeki satılabilir ürünler; yoksa açılmış ekinler
  const have = Object.keys(state.inventory).filter((id) => itemInfo(id) && giveCount(state, id) >= 2);
  if (have.length) return have;
  // K73: stoksuz oyuncu kalış süresinde yetiştirebilmeli: yalnız hızlı ekinler (growSeconds <= stay/2)
  return Object.keys(ORDERS.crops).filter((id) => ORDERS.crops[id][1] <= state.soldTotal && CROPS[id] && CROPS[id].growSeconds <= TRADER.stay / 2);
}
// K73: stoksuz oyuncunun kalışta tarlalarından toplayabileceği adet (tarla sayısının payı, en çok maxQty)
const traderQtyCap = (state) => Math.max(2, Math.min(TRADER.maxQty, Math.floor(state.plots.length * TRADER.plotShare)));
function newTraderOffers(state, rng = Math.random) {
  const n = TRADER.offers[0] + Math.floor(rng() * (TRADER.offers[1] - TRADER.offers[0] + 1)), offers = [], used = new Set();
  const target = Math.max(TRADER.targetMin, state.soldTotal * TRADER.targetRate);
  const pick = (list) => list[Math.floor(rng() * list.length)];
  const between = (r) => r[0] + rng() * (r[1] - r[0]);
  const qtyFor = (id, value, cap) => Math.max(1, Math.min(cap || Infinity, Math.round(value / unitValue(state, id))));
  const types = ["swap", "buy", "recipe"];
  for (let i = 0; i < n * 3 && offers.length < n; i++) {
    const type = types[offers.length % 3 === 2 && !offers.some((o) => o.type === "recipe") ? 2 : Math.floor(rng() * 2)];
    const gives = traderGiveable(state).filter((id) => !used.has(id));
    if (!gives.length && type !== "recipe") continue;
    if (type === "swap") {
      const g = pick(gives), gq = qtyFor(g, target * between([0.8, 1.2]), Math.max(2, giveCount(state, g) || traderQtyCap(state))), gv = gq * unitValue(state, g), rate = between(TRADER.swapRate);
      const prizes = traderPrizes().filter((id) => itemInfo(id) && id !== g && unitValue(state, id) <= gv * rate && unitValue(state, id) >= gv * rate / 12); // en az 1, en çok ~12 adet
      if (!prizes.length) continue;
      const prize = pick(prizes), pq = Math.max(1, Math.floor(gv * rate / unitValue(state, prize)));
      used.add(g); offers.push({ type, give: { [g]: gq }, get: { [prize]: pq }, done: false });
    } else if (type === "buy") {
      const g = pick(gives), want = target * between([0.8, 1.4]), gq = qtyFor(g, want, Math.max(2, giveCount(state, g) || traderQtyCap(state)));
      used.add(g); offers.push({ type, give: { [g]: gq }, pay: Math.floor(Math.max(gq * unitValue(state, g), want) * between(TRADER.buyPremium)), done: false }); // K73: adet sınırlıysa ödül yine hedef değerde (az ürüne bol ödül)
    } else {
      const open = RECIPES.filter((r) => !state.crafted[r.output] && ORDERS.evolved[r.output] && ORDERS.evolved[r.output][1] <= state.soldTotal);
      if (!open.length) continue;
      const rec = pick(open), give = {};
      for (const m in rec.inputs) give[m] = Math.max(1, Math.ceil(rec.inputs[m] * TRADER.recipeDiscount));
      offers.push({ type, give, get: { [rec.output]: 1 }, done: false });
    }
  }
  const rare = Object.keys(CROPS).filter((id) => cropRebirthLocked(state, id) && ORDERS.crops[id] && ORDERS.crops[id][1] * TRADER.seedGate <= state.soldTotal);
  if (rare.length && offers.length) { // K77: oyuncuda henüz açılmamış bir ekinin tohumları
    const id = pick(rare);
    offers.push({ type: "seed", crop: id, unit: Math.ceil(CROPS[id].seedCost * TRADER.seedMarkup), stock: TRADER.seedStock[0] + Math.floor(rng() * (TRADER.seedStock[1] - TRADER.seedStock[0] + 1)), give: {}, get: {}, pay: 0, done: false });
  }
  return offers;
}
// Çevrimiçi her karede: "arrive" / "leave" / null. Teklif çıkmazsa tüccar gelmez (sayaç yeniden kurulur)
function tickTrader(state, dt, rng = Math.random) {
  if (state.trader) {
    state.trader.left -= dt;
    if (state.trader.left > 0) return null;
    state.trader = null; state.traderClock = traderGap(rng);
    return "leave";
  }
  if (state.soldTotal < TRADER.minSold && !heroWanted(state)) return null;
  state.traderClock -= dt;
  if (state.traderClock > 0) return null;
  const offers = state.soldTotal < TRADER.minSold ? [] : newTraderOffers(state, rng);
  if (heroWanted(state)) offers.unshift(heroOffer());
  if (!offers.length) { state.traderClock = 60; return null; }
  state.trader = { left: TRADER.stay, offers };
  return "arrive";
}
// Yaratık (BOSS, game/BOSS.md). state.boss = { session, count, phase: "wait" | "demand", clock, warn, req }
// wait: clock sn sonra çıkar (warn > 0 ise clock bu değere inince bir kez uyarı); demand: req = { items: {id: n}, given: {id: n}, short } ve clock teslim süresi.
// Yalnızca çevrimiçi ilerler (advance/simulateOffline çağırmaz).
const bossName = (state) => BOSS.names[Math.min(BOSS.names.length, state.boss.session) - 1];
const bossInterval = (count, session = 1) => Math.max(BOSS.minInterval, BOSS.interval * Math.pow(BOSS.shrink, count + session - 1)); // yaratık her oturumda daha agresif: aralık daha hızlı kısalır
// warn: null = ilk karede zar atılır (newState rastgele sayı tüketmesin: sim belirlenimli kalır)
function newBoss(session = 1) {
  return { session, count: 0, phase: "wait", clock: BOSS.firstAppear, warn: null, req: null, broken: {}, hero: { on: false, clock: null, hired: false, cuts: 0, tier: 0 } };
}
// Savaş izleri: broken[tarlaIndeksi] = { t: 1 dağılmış | 2 yok olmuş | 3 yeniden kuruluyor, left }. Yeniden doğuşta temizlenir
const plotBroken = (state, i) => state.boss.broken[i] || null;
function plotPrice(state) { // en son alınan tarlanın fiyatı (onarım ve yeniden kurma buna göre)
  const base = EXPANSION.baseCost * Math.pow(EXPANSION.costGrowth, Math.max(0, state.plots.length - 1 - EXPANSION.startPlots - perkValue(state, "plots")));
  return Math.ceil(base * Math.max(0.1, 1 - skillSum(state, "plotCost")));
}
const plotRepairCost = (state, i) => { const b = plotBroken(state, i); return !b || b.t === 3 ? 0 : b.t === 1 ? Math.max(10, Math.ceil(plotPrice(state) * BOSS.repairRate)) : plotPrice(state); };
// Dokununca: dağılmış tarla az parayla onarılır; yok olan normal fiyatla yeniden kurulur (BOSS.rebuildSeconds bekler)
function repairPlot(state, i) {
  const b = plotBroken(state, i), cost = plotRepairCost(state, i);
  if (!b || b.t === 3 || state.money < cost) return false;
  state.money -= cost;
  if (b.t === 1) delete state.boss.broken[i]; else { b.t = 3; b.left = BOSS.rebuildSeconds; }
  return true;
}
function brokenRepairSummary(state) { // onarılabilir (dağılmış/yok olmuş) tarla sayısı ve toplam maliyeti
  const ids = Object.keys(state.boss.broken).map(Number).filter((i) => { const b = state.boss.broken[i]; return b && (b.t === 1 || b.t === 2); });
  ids.sort((a, b) => state.boss.broken[a].t - state.boss.broken[b].t); // önce ucuz dağılmışlar
  return { ids, count: ids.length, total: ids.reduce((s, i) => s + plotRepairCost(state, i), 0) };
}
function repairAllPlots(state) { // eldeki parayla onarılabilen tüm hasarlı tarlaları onarır / yeniden kurar
  let done = 0;
  for (const i of brokenRepairSummary(state).ids) if (repairPlot(state, i)) done++;
  return done;
}
// Hero kiralama: ilk çıkıştan 2-3 dk sonra (tickHero) tüccar gelir ve hero'dan bahseder (teklif satırı); kira para ile, her kesimde ayrıca ödenir
const heroWanted = (state) => state.boss.hero.on && !state.boss.hero.hired;
function heroFee(state) {
  const b = state.boss;
  return Math.ceil(Math.max(BOSS.heroBase, state.soldTotal * BOSS.heroRate) * (1 + BOSS.heroSession * (b.session - 1)) * (b.hero.cuts > 0 ? BOSS.heroCutMult : 1));
}
function hireHero(state) {
  const fee = heroFee(state);
  if (!heroWanted(state) || state.money < fee) return false;
  state.money -= fee; state.boss.hero.hired = true; state.boss.hero.tier = state.boss.session;
  if (state.trader) for (const o of state.trader.offers) if (o.type === "hero") o.done = true;
  return true;
}
const heroOffer = () => ({ type: "hero", give: {}, get: {}, pay: 0, done: false });
// Çevrimiçi her karede: hero sayacı bitince "hero" döndürür ve tüccarı getirir (zaten varsa teklifi ekler)
function tickHero(state, dt, rng = Math.random) {
  const h = state.boss.hero;
  if (h.clock === null || (h.clock -= dt) > 0) return null;
  h.clock = null; h.on = true;
  if (state.trader) { if (!state.trader.offers.some((o) => o.type === "hero")) state.trader.offers.unshift(heroOffer()); }
  else state.trader = { left: TRADER.stay, offers: [heroOffer(), ...newTraderOffers(state, rng)] };
  return "hero";
}
let bossLast = null; // son saldırının özeti { scattered, lost, eaten }
// Hazır olmayan teslimin cezası: eksik oranıyla ölçeklenir
function eatAnimals(state, n, rng) { // n hayvan yenir (türler sayıyla orantılı); yenen sayıyı döndürür
  let eaten = 0;
  for (let k = Math.min(n, state.hens + state.cows + state.sheep); k > 0; k--) {
    const r = Math.floor(rng() * (state.hens + state.cows + state.sheep));
    if (r < state.hens) state.hens--; else if (r < state.hens + state.cows) state.cows--; else state.sheep--;
    eaten++;
  }
  return eaten;
}
function bossPunish(state, rng = Math.random, scale = 1) {
  const s = bossShortfall(state) * scale, res = { scattered: 0, lost: 0, eaten: 0, structures: 0 };
  const free = state.plots.map((_, i) => i).filter((i) => !plotBroken(state, i));
  const nScatter = Math.min(free.length, free.length ? Math.max(1, Math.round(state.plots.length * BOSS.scatterShare * s)) : 0);
  const hit = [];
  for (let k = 0; k < nScatter; k++) hit.push(free.splice(Math.floor(rng() * free.length), 1)[0]);
  const nLost = Math.round(hit.length * BOSS.lostShare);
  hit.forEach((i, k) => { state.plots[i] = null; state.boss.broken[i] = { t: k < nLost ? 2 : 1, left: 0 }; });
  res.scattered = hit.length - nLost; res.lost = nLost;
  const total = state.hens + state.cows + state.sheep;
  res.eaten = eatAnimals(state, total ? Math.max(1, Math.round(total * BOSS.animalShare * s)) : 0, rng);
  return res;
}
// Yaratık ölünce oturum biter; savaş izleri kalır (çiftlik sıfırlanmaz): birkaç tarla yok olur, sera/kovan/meyve ağacı yıkılır, birkaç hayvan yenir. Hepsi mevcut satın alma akışıyla geri alınır
function bossScars(state, rng = Math.random) {
  const res = { scattered: 0, lost: 0, eaten: 0, structures: 0 };
  const free = state.plots.map((_, i) => i).filter((i) => !plotBroken(state, i));
  for (let k = Math.min(free.length, Math.max(BOSS.scarPlots[0], Math.round(state.plots.length * BOSS.scarPlots[1]))); k > 0; k--) { const i = free.splice(Math.floor(rng() * free.length), 1)[0]; state.plots[i] = null; state.boss.broken[i] = { t: 2, left: 0 }; res.lost++; }
  if (state.greenhouse > 0) { state.greenhouse--; res.structures++; }
  if (state.hives > 0) { state.hives--; res.structures++; }
  const trees = state.orchard.map((t, i) => (t ? i : -1)).filter((i) => i >= 0);
  if (trees.length) { state.orchard[trees[Math.floor(rng() * trees.length)]] = null; res.structures++; }
  const total = state.hens + state.cows + state.sheep;
  res.eaten = eatAnimals(state, total ? Math.max(1, Math.round(total * BOSS.scarAnimals)) : 0, rng);
  return res;
}
function endBossSession(state) { // yeni oturum: yeni yaratık; hero kalır (artık güçsüz kalabilir)
  const b = state.boss;
  b.session++; b.count = 0; b.phase = "wait"; b.clock = BOSS.firstAppear; b.warn = null; b.req = null;
  b.hero.cuts = 0; b.hero.hired = true; b.hero.clock = null;
}
// Seviyeye bağlı karışık istek: açılmış ürünlerden (seviye üstü yok), miktar sipariş miktarı x çıkış/oturum çarpanı
function newBossRequest(state, rng = Math.random) {
  const b = state.boss, ids = Object.keys(ORDERS.crops).filter((id) => ORDERS.crops[id][1] <= state.soldTotal && cropUnlocked(state, id));
  const n = Math.min(ids.length, BOSS.items[0] + Math.floor(rng() * (BOSS.items[1] - BOSS.items[0] + 1)) + (b.session > 1 ? 1 : 0)), items = {};
  const mult = Math.min(BOSS.qtyMaxMult, (BOSS.qtyBase + BOSS.qtyStep * b.count) * (1 + 0.5 * (b.session - 1)));
  for (let i = 0; i < n; i++) { const id = ids.splice(Math.floor(rng() * ids.length), 1)[0]; items[id] = Math.max(2, Math.round(ORDERS.crops[id][0] * mult / n * 1.5)); }
  return { items, given: {}, short: 1 };
}
// Eksik oran 0 (tamam) .. 1 (hiç verilmedi): ceza bununla ölçeklenir
function bossShortfall(state) {
  const r = state.boss.req; if (!r) return 0;
  let need = 0, got = 0;
  for (const id in r.items) { need += r.items[id]; got += Math.min(r.items[id], r.given[id] || 0); }
  return need ? 1 - got / need : 0;
}
// Elde bulunanı alır (eksikse de); bir şey verildiyse true
function deliverBoss(state) {
  const r = state.boss.phase === "demand" && state.boss.req; if (!r) return false;
  let moved = 0;
  for (const id in r.items) {
    const n = Math.min(r.items[id] - (r.given[id] || 0), orderStock(state, id));
    if (n <= 0) continue;
    state.inventory[id] -= n; if (state.inventory[id] <= 0) delete state.inventory[id];
    r.given[id] = (r.given[id] || 0) + n; moved += n;
  }
  r.short = bossShortfall(state);
  return moved > 0;
}
// Her çevrimiçi karede: "warn" | "appear" | "satisfied" | "repelled" (hero vurdu, yaratık kaçtı) | "fled" (hero yetmedi, kaçtı) | "killed" (oturum bitti) | "attack" | null. "attack": ceza uygulandı (bossLast)
function tickBoss(state, dt, rng = Math.random) {
  const b = state.boss;
  for (const i in b.broken) if (b.broken[i].t === 3 && (b.broken[i].left -= dt) <= 0) delete b.broken[i]; // yeniden kuruldu
  b.clock -= dt;
  if (b.phase === "wait") {
    if (b.warn === null) b.warn = BOSS.firstAppear - (BOSS.warnAt[0] + rng() * (BOSS.warnAt[1] - BOSS.warnAt[0]));
    if (b.warn > 0 && b.clock <= b.warn) { b.warn = 0; return "warn"; }
    if (b.clock > 0) return null;
    b.phase = "demand"; b.clock = BOSS.demandSeconds; b.warn = 0; b.req = newBossRequest(state, rng);
    if (!b.hero.on && b.hero.clock === null) b.hero.clock = BOSS.heroDelay[0] + rng() * (BOSS.heroDelay[1] - BOSS.heroDelay[0]);
    return "appear";
  }
  if (b.clock > 0) return null;
  const h = b.hero, next = () => { b.count++; b.phase = "wait"; b.clock = bossInterval(b.count, b.session); b.req = null; }, again = () => { h.clock = BOSS.heroDelay[0] + rng() * (BOSS.heroDelay[1] - BOSS.heroDelay[0]); }; // tüccar hero'yu yeniden kiralatmaya gelir
  if (bossShortfall(state) === 0) { bossLast = null; next(); return "satisfied"; }
  if (!h.hired) { bossLast = bossPunish(state, rng); next(); return "attack"; }
  if (h.tier < b.session) { h.hired = false; h.tier = 0; again(); bossLast = bossPunish(state, rng); next(); return "fled"; } // eski hero yetmez: kaçar, daha güçlüsü kiralanır
  h.hired = false; h.cuts++;
  if (b.session === 1 && h.cuts === 1) { again(); bossLast = bossPunish(state, rng, BOSS.repelScale); next(); return "repelled"; } // ilk kesim: yaratık kaçar, hasar kalır; 2. kesim için tekrar kira
  bossLast = bossScars(state, rng); endBossSession(state); return "killed";
}
// K73: tüccara verilebilir adet: "sakla" işareti engellemez (oyuncu tam da teklif için saklamış olabilir); yem payı ayrılır
const giveCount = (state, id) => Math.max(0, (state.inventory[id] || 0) - feedReserved(state, id));
const hasItems = (state, give) => Object.keys(give).every((id) => giveCount(state, id) >= give[id]);
function canAcceptOffer(state, i) {
  const o = state.trader && state.trader.offers[i];
  if (o && o.type === "hero") return !o.done && heroWanted(state) && state.money >= heroFee(state);
  return !!o && o.type !== "seed" && !o.done && hasItems(state, o.give);
}
// K77: tüccardan adetli tohum: en çok alınabilir adet (stok ve paraya göre)
function maxSeedBuy(state, i) {
  const o = state.trader && state.trader.offers[i];
  return o && o.type === "seed" && !o.done ? Math.max(0, Math.min(o.stock, Math.floor(state.money / o.unit))) : 0;
}
function buySeeds(state, i, qty) {
  qty = Math.floor(qty);
  if (!(qty >= 1) || qty > maxSeedBuy(state, i)) return false;
  const o = state.trader.offers[i];
  state.money -= o.unit * qty; o.stock -= qty;
  state.seedBag[o.crop] = (state.seedBag[o.crop] || 0) + qty;
  if (o.stock <= 0) o.done = true;
  state.stats.trades++;
  return true;
}
// Takas talebi: stok eksikse oyuncu "Talep et" der; Koordinatör o ürünleri satmaz, ekip/üretip tamamlanınca takası yapar. Tüccar gidince talep de biter
const offerRequested = (state, i) => { const o = state.trader && state.trader.offers[i]; return !!o && o.req === true && !o.done && coordActive(state); };
function canRequestOffer(state, i) {
  const o = state.trader && state.trader.offers[i];
  return !!o && ["swap", "buy", "recipe"].includes(o.type) && !o.done && coordActive(state) && !hasItems(state, o.give);
}
function toggleRequest(state, i) {
  const o = state.trader && state.trader.offers[i];
  if (offerRequested(state, i)) { delete o.req; return true; }
  if (!canRequestOffer(state, i)) return false;
  o.req = true; return true;
}
// Teklifi kabul eder: verilenler depodan düşer, alınanlar depoya girer / para yatar; true döner
function acceptOffer(state, i) {
  if (!canAcceptOffer(state, i)) return false;
  const o = state.trader.offers[i];
  if (o.type === "hero") { state.stats.trades++; return hireHero(state); }
  for (const id in o.give) { state.inventory[id] -= o.give[id]; if (state.inventory[id] <= 0) delete state.inventory[id]; }
  if (o.type === "buy") { state.money += o.pay; state.soldTotal += o.pay; noteSrc(state, "other", o.pay); fxPush({ kind: "sell", amount: o.pay }); }
  else for (const id in o.get) {
    state.inventory[id] = (state.inventory[id] || 0) + o.get[id];
    if (o.type === "recipe") state.crafted[id] = (state.crafted[id] || 0) + 1;
  }
  o.done = true; delete o.req; state.stats.trades++;
  return true;
}

// Şimdi yeniden doğulursa kazanılacak Altın Tohum (0: henüz yok)
function tourSold(state) { return Math.max(0, state.soldTotal - state.prestige.soldAtLast); }
function rebirthMinSold(state) {
  const t = PRESTIGE.minSoldScale, n = state.prestige.count;
  return Math.ceil(PRESTIGE.minSold * (n < t.length ? t[n] : t[t.length - 1] * Math.pow(PRESTIGE.tourGrowth, n - t.length + 1)));
}
function rebirthGain(state) {
  // Bu turdaki satışa bağlı; tur sayısı arttıkça çarpan yükselir; "Bereket" kazancı çarpar
  const base = Math.sqrt(tourSold(state) / PRESTIGE.divisor) * (1 + PRESTIGE.tourBonus * state.prestige.count);
  return Math.max(0, Math.floor(base * (1 + perkValue(state, "gain"))));
}

function canRebirth(state) {
  return state.plots.length >= EXPANSION.maxPlots && tourSold(state) >= rebirthMinSold(state) && rebirthGain(state) >= 1;
}

// Efsane Çiftlik (K71): kazanılacak mühür = floor(Altın Tohum / seedsPerSeal); 10+ doğuş ve en az 1 mühür gerekir
function legendGain(state) { return Math.floor(state.prestige.seeds / LEGEND.seedsPerSeal); }
function canLegend(state) { return state.prestige.count >= LEGEND.minCount && legendGain(state) >= 1; }
function legendRebirth(state) {
  if (!canLegend(state)) return null;
  const gain = legendGain(state), rec = state.records;
  if (rec.tourTime > 0) { rec.tourHist.push(Math.round(rec.tourTime)); if (rec.tourHist.length > TOUR_HIST) rec.tourHist.shift(); }
  rec.tourTime = 0; rec.winT = 0; rec.winSold = state.soldTotal;
  const keep = {
    records: rec,
    skills: state.skills, skillPoints: state.skillPoints, achievements: state.achievements, hybrids: state.hybrids, goalsDone: state.goalsDone, daily: state.daily, weekly: state.weekly, crafted: state.crafted, hold: state.hold, coordSkip: state.coordSkip,
    harvests: state.harvests, soldTotal: state.soldTotal, harvestPointsGiven: state.harvestPointsGiven, sellPointsGiven: state.sellPointsGiven,
    stats: state.stats, caught: state.caught, bait: state.bait, settings: state.settings, tutorial: state.tutorial, village: state.village, boss: { ...state.boss, broken: {} },
    legend: { seals: state.legend.seals + gain, count: state.legend.count + 1 }, prestige: { seeds: 0, count: 0, soldAtLast: state.soldTotal, base: 0 },
  };
  Object.assign(state, newState(), keep);
  return gain;
}

// Yeniden doğuş: çiftlik sıfırlanır; yetenekler, başarımlar, koleksiyon, istatistikler ve Altın Tohum kalır. Kazanılan tohumu döndürür (yapılamazsa null)
function rebirth(state) {
  if (!canRebirth(state)) return null;
  const gain = rebirthGain(state), rec = state.records;
  if (rec.tourTime > 0 && (!rec.bestTour || rec.tourTime < rec.bestTour)) rec.bestTour = Math.round(rec.tourTime); // K61: en hızlı tur
  if (rec.tourTime > 0) { rec.tourHist.push(Math.round(rec.tourTime)); if (rec.tourHist.length > TOUR_HIST) rec.tourHist.shift(); } // T87: son 8 turun süresi
  rec.tourTime = 0; rec.winT = 0; rec.winSold = state.soldTotal;
  const keep = {
    records: rec,
    skills: state.skills, skillPoints: state.skillPoints, achievements: state.achievements, hybrids: state.hybrids, goalsDone: state.goalsDone, daily: state.daily, weekly: state.weekly, crafted: state.crafted, hold: state.hold, coordSkip: state.coordSkip,
    harvests: state.harvests, soldTotal: state.soldTotal, harvestPointsGiven: state.harvestPointsGiven, sellPointsGiven: state.sellPointsGiven,
    stats: state.stats, caught: state.caught, bait: state.bait, settings: state.settings, tutorial: state.tutorial, village: state.village, boss: { ...state.boss, broken: {} }, legend: state.legend, perks: state.perks, perkFee: state.perkFee, prestige: { seeds: state.prestige.seeds + gain, count: state.prestige.count + 1, soldAtLast: state.soldTotal },
  };
  Object.assign(state, newState(), keep);
  state.money = Math.max(state.money, perkValue(state, "startMoney"));
  state.farmers = perkValue(state, "startFarmer");
  while (state.plots.length < EXPANSION.startPlots + perkValue(state, "plots")) state.plots.push(null);
  return gain;
}

function inventoryValue(state) {
  let total = 0;
  for (const id in state.inventory) {
    if (itemInfo(id)) total += saleValue(state, id, sellableCount(state, id));
  }
  return total;
}

function sellAll(state) {
  const total = inventoryValue(state);
  for (const id of Object.keys(state.inventory)) {
    const n = sellableCount(state, id);
    if (n > 0 && itemInfo(id)) { noteSrc(state, saleSource(id), saleValue(state, id, n)); recordSale(state, id, n); }
    state.inventory[id] -= n;
    if (state.inventory[id] <= 0) delete state.inventory[id];
  }
  state.money += total;
  state.soldTotal += total;
  noteSale(state, total);
  const earned = sellPoints(state.soldTotal);
  addSkillPoints(state, earned - state.sellPointsGiven);
  state.sellPointsGiven = Math.max(state.sellPointsGiven, earned);
  if (total > 0) fxPush({ kind: "sell", amount: total });
  return total;
}

// Tek ürünü sat (saklama işareti yok sayılır; tavuk yemi payı ayrılır). Satılan geliri döner.
function sellItem(state, id) {
  const n = (state.inventory[id] || 0) - Math.min(state.inventory[id] || 0, feedReserved(state, id));
  if (n <= 0) return 0;
  const total = saleValue(state, id, n);
  noteSrc(state, saleSource(id), total);
  recordSale(state, id, n);
  state.inventory[id] -= n;
  if (state.inventory[id] <= 0) delete state.inventory[id];
  state.money += total;
  state.soldTotal += total;
  noteSale(state, total);
  const earned = sellPoints(state.soldTotal);
  addSkillPoints(state, earned - state.sellPointsGiven);
  state.sellPointsGiven = Math.max(state.sellPointsGiven, earned);
  fxPush({ kind: "sell", amount: total });
  return total;
}

// Yeteneklerle indirimli malzeme adedi (en az 1)
function recipeNeed(state, recipe, id) {
  return Math.max(1, Math.floor(recipe.inputs[id] * (1 - skillSum(state, "mergeCost"))));
}

// Giriş ödülü tarifi (daily): seri o güne gelip ödül alınmadan yapılamaz, listelerde görünmez
const recipeLocked = (state, rec) => !!rec.daily && !(state.daily && state.daily.recipes && state.daily.recipes[rec.output]);
const recipePool = (state) => RECIPES.filter((rec) => !recipeLocked(state, rec));
function canCraft(state, recipe) {
  return !recipeLocked(state, recipe) && Object.keys(recipe.inputs).every((id) => (state.inventory[id] || 0) >= recipeNeed(state, recipe, id));
}

function craft(state, recipe) {
  if (!canCraft(state, recipe)) return false;
  for (const id in recipe.inputs) {
    state.inventory[id] -= recipeNeed(state, recipe, id);
    if (state.inventory[id] <= 0) delete state.inventory[id];
  }
  const n = Math.random() < skillSum(state, "mergeDouble") ? 2 : 1;
  state.inventory[recipe.output] = (state.inventory[recipe.output] || 0) + n;
  state.crafted[recipe.output] = (state.crafted[recipe.output] || 0) + n;
  return true;
}
