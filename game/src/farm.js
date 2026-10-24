// Tarla mantığı: ekme, büyüme, hasat, satış. Çizimden bağımsız.
function currentSeason(state) {
  return SEASONS[Math.floor(state.seasonClock / CONFIG.seasonSeconds) % SEASONS.length];
}

function seasonProgress(state) {
  return (state.seasonClock % CONFIG.seasonSeconds) / CONFIG.seasonSeconds;
}

function plotProgress(plot) {
  return plot ? plot.growth : 0;
}

// dt saniye ilerlet: mevsim saatini ve tarlaları (mevsim çarpanıyla) büyüt
function advance(state, dt) {
  state.seasonClock += dt;
  const season = currentSeason(state).id;
  for (const plot of state.plots) {
    if (!plot || plot.growth >= 1) continue;
    const c = CROPS[plot.crop];
    plot.growth = Math.min(plot.growth + (dt * c.seasonMult[season]) / c.growSeconds, 1);
  }
  runFarmers(state, dt);
}

// Çiftçiler: farmers * dt kadar "çalışma" birikir, her FARMER.interval bir olgun tarla toplanır.
function runFarmers(state, dt) {
  if (state.farmers <= 0) return;
  state.farmerClock += dt * state.farmers;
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
  return Math.ceil(EXPANSION.baseCost * Math.pow(EXPANSION.costGrowth, state.plots.length - EXPANSION.startPlots));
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

function plantPlot(state, i) {
  const crop = CROPS[state.selectedCrop];
  if (!crop || state.plots[i] || state.money < crop.seedCost || !canPlant(state, state.selectedCrop)) return false;
  state.money -= crop.seedCost;
  state.plots[i] = { crop: state.selectedCrop, growth: 0 };
  return true;
}

function harvestPlot(state, i) {
  const plot = state.plots[i];
  if (!plot || plotProgress(plot) < 1) return false;
  state.inventory[plot.crop] = (state.inventory[plot.crop] || 0) + 1;
  state.plots[i] = null;
  return true;
}

function inventoryValue(state) {
  let total = 0;
  for (const id in state.inventory) if (CROPS[id]) total += state.inventory[id] * CROPS[id].sellPrice;
  return total;
}

function sellAll(state) {
  const total = inventoryValue(state);
  state.inventory = {};
  state.money += total;
  return total;
}
