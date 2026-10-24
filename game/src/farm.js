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
}

function plantPlot(state, i) {
  const crop = CROPS[state.selectedCrop];
  if (!crop || state.plots[i] || state.money < crop.seedCost) return false;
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

function sellAll(state) {
  let total = 0;
  for (const id in state.inventory) {
    if (CROPS[id]) total += state.inventory[id] * CROPS[id].sellPrice;
  }
  state.inventory = {};
  state.money += total;
  return total;
}
