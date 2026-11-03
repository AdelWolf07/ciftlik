// Maden köyü mantığı: state.village = { ore, wood, tool, oreClock, woodClock }. Maden ocağı ve oduncu zamanla üretir, demirci alet yapar.
function newVillage() { return { ore: 0, wood: 0, tool: 0, oreClock: 0, woodClock: 0, decor: 0 }; }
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
function buyDecor(state) { // sıradaki köy süsünü alır
  const d = VILLAGE_DECOR[state.village.decor];
  if (!d || state.money < d[1]) return false;
  state.money -= d[1]; state.village.decor++;
  return true;
}
