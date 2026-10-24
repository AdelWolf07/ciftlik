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
  return b;
}

function skillBonus(state, effect) {
  return 1 + skillSum(state, effect);
}

// Alınabilir: henüz açık değil, requires'ın hepsi ve (varsa) requiresAny'den en az biri açık
function skillAvailable(state, sk) {
  return !state.skills[sk.id] && sk.requires.every((r) => state.skills[r])
    && (!sk.requiresAny.length || sk.requiresAny.some((r) => state.skills[r]));
}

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
function advance(state, dt) {
  state.seasonClock += dt;
  const season = currentSeason(state).id;
  const growthMult = skillBonus(state, "growth") + skillSum(state, season); // mevsim yetenekleri o mevsimde eklenir
  for (const plot of state.plots) {
    if (!plot || plot.growth >= 1) continue;
    const c = CROPS[plot.crop];
    plot.growth = Math.min(plot.growth + (dt * c.seasonMult[season] * growthMult) / c.growSeconds, 1);
  }
  runFarmers(state, dt);
}

// Çiftçiler: farmers * dt kadar "çalışma" birikir, her FARMER.interval bir olgun tarla toplanır.
function runFarmers(state, dt) {
  if (state.farmers <= 0) return;
  state.farmerClock += dt * state.farmers * skillBonus(state, "harvest");
  while (state.farmerClock >= FARMER.interval) {
    const i = state.plots.findIndex((p) => p && p.growth >= 1);
    if (i < 0) { state.farmerClock = FARMER.interval; return; } // işi yok, bekleme birikmez
    const crop = state.plots[i].crop;
    harvestPlot(state, i);
    if (canPlant(state, crop) && state.money >= CROPS[crop].seedCost) {
      state.money -= CROPS[crop].seedCost;
      state.plots[i] = { crop, growth: 0 };
    }
    state.farmerClock -= FARMER.interval;
  }
}

function farmerCost(state) {
  return Math.ceil(FARMER.baseCost * Math.pow(FARMER.costGrowth, state.farmers));
}

function expansionCost(state) {
  if (state.plots.length >= EXPANSION.maxPlots) return Infinity;
  const base = EXPANSION.baseCost * Math.pow(EXPANSION.costGrowth, state.plots.length - EXPANSION.startPlots);
  return Math.ceil(base * Math.max(0.1, 1 - skillSum(state, "plotCost")));
}

function buyPlot(state) {
  const cost = expansionCost(state);
  if (state.money < cost) return false;
  state.money -= cost;
  state.plots.push(null);
  return true;
}

function buyFarmer(state) {
  const cost = farmerCost(state);
  if (state.money < cost) return false;
  state.money -= cost;
  state.farmers++;
  return true;
}

// Çevrimdışı geçen süreyi küçük adımlarla oynat; kazancı döndür (null: anlamlı süre geçmedi)
function simulateOffline(state, now) {
  let secs = Math.min((now - state.savedAt) / 1000, CONFIG.maxOfflineSeconds);
  if (!(secs >= 10)) return null;
  const before = { money: state.money, inv: { ...state.inventory } };
  const total = secs;
  const step = 2;
  while (secs > 0) { advance(state, Math.min(step, secs)); secs -= step; }
  const gained = {};
  for (const id in state.inventory) {
    const d = state.inventory[id] - (before.inv[id] || 0);
    if (d > 0) gained[id] = d;
  }
  return { seconds: total, gained, moneyDelta: state.money - before.money };
}

function canPlant(state, id) {
  const c = CROPS[id];
  return !!c && (!c.plantSeasons || c.plantSeasons.includes(currentSeason(state).id));
}

// Ekilemeyen tarlada kullanıcıya gösterilecek sebep (null: sebep yok ya da tarla dolu)
function plantBlockReason(state, i) {
  const c = CROPS[state.selectedCrop];
  if (!c || state.plots[i]) return null;
  if (!canPlant(state, state.selectedCrop)) {
    const names = c.plantSeasons.map((id) => SEASONS.find((x) => x.id === id).name).join(" / ");
    return `${c.name} yalnızca ${names} mevsiminde ekilir`;
  }
  if (state.money < c.seedCost) return `Yetersiz para: tohum ${formatNumber(c.seedCost)}`;
  return null;
}

function plantPlot(state, i) {
  const crop = CROPS[state.selectedCrop];
  if (!crop || state.plots[i] || state.money < crop.seedCost || !canPlant(state, state.selectedCrop)) return false;
  state.money -= crop.seedCost;
  state.plots[i] = { crop: state.selectedCrop, growth: 0 };
  return true;
}

// h hasatta toplam kaç yetenek puanı kazanılmış olur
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
function harvestPlot(state, i, toCarry = false) {
  const plot = state.plots[i];
  if (!plot || plotProgress(plot) < 1) return false;
  if (toCarry && carryCount(state) >= carryCap(state)) return false;
  const bag = toCarry ? state.carry : state.inventory;
  bag[plot.crop] = (bag[plot.crop] || 0) + 1;
  state.harvests++;
  const earned = harvestPoints(state.harvests);
  state.skillPoints += earned - state.harvestPointsGiven;
  state.harvestPointsGiven = earned;
  state.plots[i] = null;
  return true;
}

// Normal ya da evrimleşmiş ürün bilgisi: { name, sellPrice, color }
function itemInfo(id) {
  return CROPS[id] || EVOLVED[id];
}

// "Hepsini sat" ile satılacak (saklanmayan) ürünlerin değeri
function inventoryValue(state) {
  let total = 0;
  for (const id in state.inventory) {
    if (itemInfo(id) && !state.hold[id]) total += Math.floor(state.inventory[id] * itemInfo(id).sellPrice * skillBonus(state, "sell"));
  }
  return total;
}

function sellAll(state) {
  const total = inventoryValue(state);
  for (const id of Object.keys(state.inventory)) if (!state.hold[id]) delete state.inventory[id];
  state.money += total;
  state.soldTotal += total;
  const earned = Math.floor(state.soldTotal / CONFIG.sellPerPoint);
  state.skillPoints += earned - state.sellPointsGiven;
  state.sellPointsGiven = earned;
  return total;
}

// Yeteneklerle indirimli malzeme adedi (en az 1)
function recipeNeed(state, recipe, id) {
  return Math.max(1, Math.floor(recipe.inputs[id] * (1 - skillSum(state, "mergeCost"))));
}

function canCraft(state, recipe) {
  return Object.keys(recipe.inputs).every((id) => (state.inventory[id] || 0) >= recipeNeed(state, recipe, id));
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
