// Maden köyü mantığı: state.village = { ore, wood, tool, oreClock, woodClock }. Maden ocağı ve oduncu zamanla üretir, demirci alet yapar.
function newVillage() { return { ore: 0, wood: 0, tool: 0, oreClock: 0, woodClock: 0 }; }
function tickVillage(state, dt) {
  const v = state.village;
  v.oreClock += dt; v.woodClock += dt;
  while (v.oreClock >= VILLAGE.oreEvery) { v.oreClock -= VILLAGE.oreEvery; if (v.ore < VILLAGE.cap) v.ore++; }
  while (v.woodClock >= VILLAGE.woodEvery) { v.woodClock -= VILLAGE.woodEvery; if (v.wood < VILLAGE.cap) v.wood++; }
}
const canSmith = (state) => state.village.ore >= VILLAGE.toolOre && state.village.wood >= VILLAGE.toolWood;
function smithMake(state) {
  if (!canSmith(state)) return false;
  state.village.ore -= VILLAGE.toolOre; state.village.wood -= VILLAGE.toolWood; state.village.tool++;
  return true;
}
// Usta dövme: yalnızca giriş serisinin 7. gün tarifiyle açılır (state.daily.recipes.smith); aynı malzemeyle daha çok alet
const masterOpen = (state) => !!(state.daily && state.daily.recipes && state.daily.recipes.smith);
const canMaster = (state) => masterOpen(state) && state.village.ore >= VILLAGE.masterOre && state.village.wood >= VILLAGE.masterWood;
function smithMaster(state) {
  if (!canMaster(state)) return false;
  state.village.ore -= VILLAGE.masterOre; state.village.wood -= VILLAGE.masterWood; state.village.tool += VILLAGE.masterTools;
  return true;
}
// Depodaki aletler çiftlik satış gelirini azıcık artırır (alet satılırsa bonus da düşer).
const toolSellMult = (state) => 1 + VILLAGE.toolSellBonus * Math.min(VILLAGE.toolBonusCap, state.village.tool);
