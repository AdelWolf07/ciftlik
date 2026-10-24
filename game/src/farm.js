// Tarla mantığı: ekme, büyüme, hasat, satış. Çizimden bağımsız.
function plotProgress(plot, now) {
  if (!plot) return 0;
  return Math.min((now - plot.plantedAt) / (CROPS[plot.crop].growSeconds * 1000), 1);
}

function plantPlot(state, i, now) {
  const crop = CROPS[state.selectedCrop];
  if (!crop || state.plots[i] || state.money < crop.seedCost) return false;
  state.money -= crop.seedCost;
  state.plots[i] = { crop: state.selectedCrop, plantedAt: now };
  return true;
}

function harvestPlot(state, i, now) {
  const plot = state.plots[i];
  if (!plot || plotProgress(plot, now) < 1) return false;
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
