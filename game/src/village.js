// Maden köyü mantığı: state.village = { ore, wood, tool, oreClock, woodClock }. Maden ocağı ve oduncu zamanla üretir, demirci alet yapar.
function newVillage() { return { ore: 0, wood: 0, tool: 0, oreClock: 0, woodClock: 0 }; }
function tickVillage(state, dt) {
  const v = state.village;
  v.oreClock += dt; v.woodClock += dt;
  while (v.oreClock >= VILLAGE.oreEvery) { v.oreClock -= VILLAGE.oreEvery; if (v.ore < VILLAGE.cap) v.ore++; }
  while (v.woodClock >= VILLAGE.woodEvery) { v.woodClock -= VILLAGE.woodEvery; if (v.wood < VILLAGE.cap) v.wood++; }
}
const canSmith = (state) => state.village.ore >= VILLAGE.toolOre && state.village.wood >= VILLAGE.toolWood;
// Malzeme toplu iş için yetiyorsa demirci 3 alet yapar (daha az cevher/odun), yetmiyorsa tek alet; yapılan alet sayısını döndürür (0 = yapılamadı).
function smithMake(state) {
  const v = state.village;
  if (v.ore >= VILLAGE.toolBatchOre && v.wood >= VILLAGE.toolBatchWood) { v.ore -= VILLAGE.toolBatchOre; v.wood -= VILLAGE.toolBatchWood; v.tool += VILLAGE.toolBatchOut; return VILLAGE.toolBatchOut; }
  if (!canSmith(state)) return 0;
  v.ore -= VILLAGE.toolOre; v.wood -= VILLAGE.toolWood; v.tool++;
  return 1;
}
