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
// Depodaki aletler çiftlik satış gelirini azıcık artırır (alet satılırsa bonus da düşer).
const toolSellMult = (state) => 1 + VILLAGE.toolSellBonus * Math.min(VILLAGE.toolBonusCap, state.village.tool);
