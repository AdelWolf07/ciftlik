// Maden köyü mantığı: state.village = { ore, wood, tool, oreClock, woodClock }. Maden ocağı ve oduncu zamanla üretir, demirci alet yapar.
function newVillage() { return { ore: 0, wood: 0, tool: 0, oreClock: 0, woodClock: 0, friend: {} }; }
function tickVillage(state, dt) {
  if (!CONFIG.mineEnabled) return; // maden kapalıyken cevher ve odun birikmez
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
// Köy dostluğu: state.village.friend[köy adı] = o köye yapılan satış sayısı; seviye = satış / friendEvery (en çok friendMax).
const friendLevel = (state, name) => Math.min(PAZAR.friendMax, Math.floor(((state.village.friend || {})[name] || 0) / PAZAR.friendEvery));
const friendMult = (state, name) => 1 + PAZAR.friendBonus * friendLevel(state, name);
function friendAdd(state, name) { // satıştan sonra çağrılır; seviye atladıysa yeni seviyeyi döner, yoksa 0
  const f = state.village.friend || (state.village.friend = {}), before = friendLevel(state, name);
  f[name] = Math.min(99999, (f[name] || 0) + 1);
  const now = friendLevel(state, name); return now > before ? now : 0;
}
// Depodaki aletler çiftlik satış gelirini azıcık artırır (alet satılırsa bonus da düşer).
const toolSellMult = (state) => 1 + VILLAGE.toolSellBonus * Math.min(VILLAGE.toolBonusCap, state.village.tool);
