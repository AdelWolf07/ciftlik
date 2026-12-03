// T72: tıklanabilir dünya (yalnız görsel ve arayüz; kayda yazılmaz). Hayvana tıkla: zıplama, kalp, ses, mini kart (yem ve sonraki ürün).
// Hayvan konumu zamandan hesaplanır (scene.js drawRoamers ile aynı formül: roamerXY), o yüzden hareket halindeyken de tıklanır.
// Üretim kümes/ahırda otomatik envantere gider (farm.js runCoop/runBarn); baloncuk "yumurta yeni çıktı" ve "yem bitti" durumunu gösterir.
const ROAMERS = {
  hen: { row: 0, get x0() { return penOn() ? 158 : 104; }, get x1() { return penOn() ? 188 : 144; }, get y0() { return penOn() ? 96 : 102; }, get y1() { return penOn() ? 100 : 108; }, speed: 0.35, count: () => Math.min(state.hens, 4), id: "egg", name: "Tavuk", sound: "cluck" },
  cow: { row: 1, get x0() { return penOn() ? 204 : 160; }, get x1() { return penOn() ? 228 : 194; }, get y0() { return penOn() ? 95 : 102; }, get y1() { return penOn() ? 99 : 108; }, speed: 0.22, count: () => (state.barn ? Math.min(state.cows, 4) : 0), id: "milk", name: "İnek", sound: "moo" },
};
const sheepPen = () => penOn(); // T98: koyun geniş düzende ağılda, dar düzende patikada gezer
ROAMERS.sheep = { row: 2, get x0() { return sheepPen() ? 160 : 50; }, get x1() { return sheepPen() ? 224 : 100; }, get y0() { return sheepPen() ? 98 : 102; }, get y1() { return sheepPen() ? 102 : 108; }, speed: 0.18, count: () => Math.min(state.sheep || 0, 3), id: "wool", name: "Koyun", sound: "baa" };
// Köpek: kozmetik, kayda yazılmaz; çizimi kodla (scene.js drawDog). Tıklayınca zıplar, kalp çıkar, havlar; kart/baloncuk yok.
ROAMERS.dog = { pet: true, x0: 8, x1: 44, y0: 104, y1: 110, speed: 0.4, count: () => 1, name: "Köpek", pname: "Pamuk", sound: "bark" };
ROAMERS.cat = { pet: true, x0: 56, x1: 110, get y0() { return isTall() ? 100 : 92; }, get y1() { return isTall() ? 106 : 97; }, speed: 0.25, count: () => 1, name: "Kedi", pname: "Tarçın", sound: "meow" }; // kozmetik, kayda yazılmaz (çizim scene.js drawCat)
const animalFx = {}; // "hen0" -> { t0 } (zıplama ve kalp)
let animalCard = null; // { kind, k, until }
const bubbleSeen = { eggs: null, milk: null, wool: null, eggAt: 0, milkAt: 0, woolAt: 0 };
const ANIMAL_HIT = 16; // sprite boyu; dokunma alanı pickButton ile 44 CSS px'e genişler
function roamerXY(kind, k, now = Date.now() / 1000) {
  const r = ROAMERS[kind], ph = k * 1.9;
  return { x: r.x0 + ((Math.sin(now * r.speed + ph) + 1) / 2) * (r.x1 - r.x0), y: r.y0 + ((Math.sin(now * r.speed * 0.66 + ph * 2) + 1) / 2) * (r.y1 - r.y0) };
}
// zıplama yüksekliği (px, yukarı pozitif); hareketi azalt: 0
function animalHop(kind, k, now = Date.now() / 1000) {
  const f = animalFx[kind + k]; if (!f || reducedMotion()) return 0;
  const u = (now - f.t0) / 0.45; return u >= 0 && u < 1 ? Math.round(Math.sin(u * Math.PI) * 5) : 0;
}
function animalRects(now = Date.now() / 1000) {
  const out = [];
  for (const kind in ROAMERS) for (let k = 0; k < ROAMERS[kind].count(); k++) { const p = roamerXY(kind, k, now); out.push({ x: Math.round(p.x), y: Math.round(p.y), w: ANIMAL_HIT, h: ANIMAL_HIT, kind, k }); }
  return out;
}
function animalAt(x, y) { return pickButton(animalRects(), x, y); }
function animalLines(kind) {
  if (kind === "sheep") {
    const feed = state.inventory[PEN.feed] || 0, left = Math.max(0, Math.ceil((PEN.interval - state.sheepClock) / Math.max(1, state.sheep)));
    return [`Yem: ${feed} ${itemInfo(PEN.feed).name.toLowerCase()} (+${state.sheepFeed} yün)`, feed > 0 || state.sheepFeed > 0 || state.sheepClock < PEN.interval ? `Sonraki yün: ${left} sn` : "Yem yok: yün bekliyor", `Toplanan: ${formatNumber(state.stats.wool || 0)} yün`];
  }
  if (kind === "hen") {
    const feed = state.inventory[COOP.feed] || 0, left = Math.max(0, Math.ceil((COOP.layInterval - state.henClock) / Math.max(1, state.hens)));
    return [`Yem: ${feed} ${itemInfo(COOP.feed).name.toLowerCase()}`, feed > 0 || state.henClock < COOP.layInterval ? `Sonraki yumurta: ${left} sn` : "Yem yok: yumurta bekliyor", `Toplanan: ${formatNumber(state.stats.eggs)} yumurta`];
  }
  const feed = state.inventory[BARN.feed] || 0, left = Math.max(0, Math.ceil((BARN.milkInterval - state.cowClock) / Math.max(1, state.cows)));
  return [`Yem: ${feed} ${itemInfo(BARN.feed).name.toLowerCase()} (+${state.cowFeed} süt)`, feed > 0 || state.cowFeed > 0 || state.cowClock < BARN.milkInterval ? `Sonraki süt: ${left} sn` : "Yem yok: süt bekliyor", `Toplanan: ${formatNumber(state.stats.milk)} süt`];
}
function animalPoke(a) {
  const now = Date.now() / 1000, r = ROAMERS[a.kind];
  const prev = animalFx[a.kind + a.k]; // üst üste sevince (1.5 sn içinde 3. dokunuş) üç kalp çıkar
  animalFx[a.kind + a.k] = { t0: now, n: prev && now - prev.t0 < 1.5 ? (prev.n || 1) + 1 : 1 };
  if (!r.pet) animalCard = { kind: a.kind, k: a.k, until: now + 3.5 };
  sfx(r.sound);
}
// bina tıklaması: ev ve sera Çiftlik sekmesini açar (kümes ve ahır zaten tıklanınca hayvan satın alır)
function buildingClick(x, y) {
  if (hit(HOUSE, x, y) || hit(SERA, x, y)) { overlay.open = true; overlay.tab = 5; overlay.farmView = 0; return true; }
  return false;
}
function drawHeart(x, y, c) { ctx.fillStyle = c; ctx.fillRect(x, y, 2, 2); ctx.fillRect(x + 3, y, 2, 2); ctx.fillRect(x - 1, y + 1, 7, 2); ctx.fillRect(x, y + 3, 5, 1); ctx.fillRect(x + 1, y + 4, 3, 1); ctx.fillRect(x + 2, y + 5, 1, 1); }
function drawBubble(x, y, icon, warn) { // 14x13 baloncuk + kuyruk; icon: ürün kimliği
  const bx = Math.round(x), by = Math.round(y);
  ctx.fillStyle = warn ? "#7a2a2a" : "#fffde7"; ctx.fillRect(bx, by, 14, 12); ctx.fillStyle = warn ? "#c44" : "#c9955a"; ctx.fillRect(bx, by, 14, 1); ctx.fillRect(bx, by + 11, 14, 1); ctx.fillRect(bx, by, 1, 12); ctx.fillRect(bx + 13, by, 1, 12);
  ctx.fillStyle = warn ? "#7a2a2a" : "#fffde7"; ctx.fillRect(bx + 5, by + 12, 3, 2);
  drawItemIcon(icon, bx + 1, by, 12);
  if (warn) { ctx.fillStyle = "#ffd54f"; ctx.fillRect(bx + 11, by + 1, 2, 5); ctx.fillRect(bx + 11, by + 7, 2, 2); }
}
function drawAnimalFx() {
  if (overlay.open || setOpen) return;
  const now = Date.now() / 1000, rm = reducedMotion();
  // yeni yumurta/süt: 1.2 sn baloncuk (stats artışından); ilk karede sayaç ilklenir
  const wl = state.stats.wool || 0;
  if (bubbleSeen.eggs === null) { bubbleSeen.eggs = state.stats.eggs; bubbleSeen.milk = state.stats.milk; bubbleSeen.wool = wl; }
  if (state.stats.eggs > bubbleSeen.eggs) bubbleSeen.eggAt = now; if (state.stats.milk > bubbleSeen.milk) bubbleSeen.milkAt = now; if (wl > bubbleSeen.wool) bubbleSeen.woolAt = now;
  bubbleSeen.eggs = state.stats.eggs; bubbleSeen.milk = state.stats.milk; bubbleSeen.wool = wl;
  for (const kind in ROAMERS) {
    const r = ROAMERS[kind], n = r.count(); if (!n || r.pet) continue;
    const p = roamerXY(kind, 0, now), at = kind === "hen" ? bubbleSeen.eggAt : kind === "sheep" ? bubbleSeen.woolAt : bubbleSeen.milkAt;
    const starving = kind === "hen" ? !(state.inventory[COOP.feed] > 0) && state.henClock >= COOP.layInterval : kind === "sheep" ? state.sheepFeed <= 0 && !(state.inventory[PEN.feed] > 0) && state.sheepClock >= PEN.interval : state.cowFeed <= 0 && !(state.inventory[BARN.feed] > 0) && state.cowClock >= BARN.milkInterval;
    const by = p.y - 15 - (rm ? 0 : Math.round(Math.sin(now * 4) * 1));
    if (now - at < 1.2) drawBubble(p.x + 1, by, r.id, false);
    else if (starving) drawBubble(p.x + 1, by, kind === "hen" ? COOP.feed : kind === "sheep" ? PEN.feed : BARN.feed, true);
  }
  for (const key in animalFx) { // kalp: 0.9 sn yukarı süzülür ve solar
    const f = animalFx[key], u = (now - f.t0) / 0.9; if (u < 0 || u >= 2.2) continue; // kalp u<1; ad 2 sn (u<2.2)
    const m = /^([a-z]+)(\d+)$/.exec(key), kind = m[1], k = +m[2]; if (!ROAMERS[kind] || k >= ROAMERS[kind].count()) continue;
    const p = roamerXY(kind, k, now);
    if (u < 1) {
      ctx.globalAlpha = rm ? 1 : 1 - u * u; const hy = Math.round(p.y) - 6 - (rm ? 4 : Math.round(u * 8)); drawHeart(Math.round(p.x) + 6, hy, "#ff6b81");
      if (f.n >= 3) { drawHeart(Math.round(p.x) - 2, hy + 3, "#ff8fa3"); drawHeart(Math.round(p.x) + 14, hy + 3, "#ff8fa3"); }
      ctx.globalAlpha = 1;
    }
    const pn = ROAMERS[kind].pname; // evcil hayvanın adı: dokunuştan sonra 2 sn başının üstünde
    if (pn) {
      ctx.font = "8px monospace"; ctx.textAlign = "center"; const nx = Math.round(p.x) + 8, ny = Math.round(p.y) - 8;
      ctx.fillStyle = "#000"; ctx.fillText(pn, nx + 1, ny + 1); ctx.fillStyle = "#fff"; ctx.fillText(pn, nx, ny); ctx.textAlign = "left";
    }
  }
}
// kart gün ışığı katmanının üstünde çizilir (karanlıkta okunur)
function drawAnimalCard() {
  if (overlay.open || setOpen) return;
  const now = Date.now() / 1000;
  if (animalCard) {
    if (now > animalCard.until || animalCard.k >= ROAMERS[animalCard.kind].count()) animalCard = null;
    else { const p = roamerXY(animalCard.kind, animalCard.k, now), r = ROAMERS[animalCard.kind]; drawItemCard({ x: Math.round(p.x), y: Math.round(p.y), w: ANIMAL_HIT, h: ANIMAL_HIT }, { title: `${r.name} ${animalCard.k + 1}/${r.count()}`, lines: animalLines(animalCard.kind), ids: [r.id] }); }
  }
}
