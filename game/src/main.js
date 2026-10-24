const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
// T42: erişilebilirlik: büyük yazı ve yüksek kontrast, tüm çizim koduna dokunmadan ctx.font / ctx.fillStyle atamalarında uygulanır (ayar her karede draw() başında okunur)
const A11Y = { big: false, contrast: false };
const MUTED_TEXT = { "#cdbb9a": "#fff4dc", "#a89878": "#e8dcc0", "#8a7d68": "#d8ccb4", "#e8e0c8": "#fff", "#e6d9bd": "#fff", "#9a9a9a": "#e0e0e0", "#888": "#ddd", "#999": "#ddd", "#b8a98a": "#f0e6cc" };
{
  const fd = Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, "font"), sd = Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, "fillStyle");
  Object.defineProperty(ctx, "font", { configurable: true, get() { return fd.get.call(ctx); }, set(v) { fd.set.call(ctx, A11Y.big ? String(v).replace(/(\d+(?:\.\d+)?)px/, (m, n) => Math.round(n * 1.2 * 10) / 10 + "px") : v); } });
  Object.defineProperty(ctx, "fillStyle", { configurable: true, get() { return sd.get.call(ctx); }, set(v) {
    if (A11Y.contrast && typeof v === "string") {
      const m = /^rgba\((\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\)$/.exec(v);
      if (m && +m[1] < 70 && +m[2] < 70 && +m[3] < 70 && +m[4] < 0.95) v = `rgba(${m[1]},${m[2]},${m[3]},${Math.min(0.97, +m[4] + 0.3)})`; // koyu yarı saydam zeminler neredeyse opak
      else if (MUTED_TEXT[v]) v = MUTED_TEXT[v]; // soluk yazılar açılır
    }
    sd.set.call(ctx, v);
  } });
}
// Dikey (mobil) düzende yazı ekranda en az 11 CSS px olsun: ctx.font atamasında boyut taban değerin altına inmez (fontFloor, fitCanvas ayarlar)
let fontFloor = 0;
{
  const fontProp = Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, "font");
  Object.defineProperty(ctx, "font", {
    get() { return fontProp.get.call(ctx); },
    set(v) { fontProp.set.call(ctx, fontFloor ? String(v).replace(/(\d+(?:\.\d+)?)px/, (m, n) => Math.max(+n, fontFloor) + "px") : v); },
  });
}
let state = loadGame();
let last = performance.now();
let sinceSave = 0;
let notice = null; // { text, until }

function formatDuration(sec) {
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60);
  return h ? `${h} sa ${m} dk` : m ? `${m} dk` : `${Math.floor(sec)} sn`;
}

// T49: bildirimler kuyruğa girer (üst üste binmez): etkin bildirim en az 1,2 sn görünür, sonrakiler sırayla gelir (en çok 3 bekler, aynı metin tekrar eklenmez)
const noticeQueue = [];
const noticeActive = () => !!notice && Date.now() < notice.until;
function notify(text, ms = 3000) {
  const now = Date.now();
  if (noticeActive()) {
    if (notice.text === text) { notice.until = Math.max(notice.until, now + ms); return; }
    if (noticeQueue.some((q) => q.text === text)) return;
    notice.until = Math.min(notice.until, Math.max(now, (notice.since || now) + 1200)); // bekleyen varken sürenin kalanını kısalt
    noticeQueue.push({ text, ms }); if (noticeQueue.length > 3) noticeQueue.shift();
    return;
  }
  notice = { text, until: now + ms, since: now };
}
function pumpNotices() {
  if (!noticeActive() && noticeQueue.length) { const q = noticeQueue.shift(), now = Date.now(); notice = { text: q.text, until: now + q.ms, since: now }; }
}

// Çevrimdışı/arka planda geçen süreyi oynat ve özetini göster
let lastSeasonId = null; // mevsim değişim sesi için; çevrimdışı geçen mevsim ses çıkarmaz
function catchUp() {
  const away = simulateOffline(state, Date.now());
  lastSeasonId = currentSeason(state).id;
  if (!away) return;
  showAwayReport(away);
}
catchUp();
let resetArmedUntil = 0; // R'ye ikinci basış bu zamana kadar sıfırlar

// Görseller (assets/manifest.json'daki düzene göre). Yüklenemezse geçici renkli kareler çizilir.
const ART = 16;
const images = { crops: new Image(), tiles: new Image(), items: new Image(), ui: new Image(), seasons: new Image(), player: new Image(), world: new Image(), skills: new Image(), orchard: new Image() };
images.crops.src = "assets/crops.png";
images.tiles.src = "assets/tiles.png";
images.items.src = "assets/items.png";
images.ui.src = "assets/ui.png";
images.seasons.src = "assets/seasons.png";
images.player.src = "assets/player.png";
images.world.src = "assets/world.png";
images.skills.src = "assets/skills.png";
images.orchard.src = "assets/orchard.png";
const WORLD_ICONS = ["depo", "coop", "pond", "tree", "tree_autumn", "tree_winter", "bush", "fence", "tuft", "flower", "stone", "path", "hen", "cobble", "brick", "furrow", "fence_v", "fence_post", "fountain", "lamp", "pot_flower", "hedge", "house", "greenhouse", "barn", "cow", "board", "stall", "tall_grass"]; // world.png sütun sırası
const UI_ICONS = ["coin", "star", "bag", "merge", "spring", "summer", "autumn", "winter", "farmer", "seller", "planter", "lock", "fisher", "trophy", "rain", "drought", "frost", "greenhouse", "seed", "sound_on", "sound_off", "fertilizer", "stall", "training", "orders", "coord", "festival", "gear"]; // ui.png sütun sırası
function drawIcon(name, x, y) {
  if (ready(images.ui)) ctx.drawImage(images.ui, UI_ICONS.indexOf(name) * ART, 0, ART, ART, x, y, ART, ART);
}
function drawIconSized(name, x, y, size) {
  if (ready(images.ui)) ctx.drawImage(images.ui, UI_ICONS.indexOf(name) * ART, 0, ART, ART, x, y, size, size);
}
ctx.imageSmoothingEnabled = false;
const ready = (img) => img.complete && img.naturalWidth > 0;

// Düğmeler (dünya yerleşimi world.js içinde). Panel konumları applyLayout ile geniş ya da dikey düzene göre atanır.
const FARMER_BTN = { x: PLOT.x, y: 232, w: 100, h: 20 };
const EXPAND_BTN = { x: PLOT.x + 104, y: 232, w: 64, h: 20 };
const ORDER_BTN = { x: 184, y: 232, w: 72, h: 20 };
// Pencere düğmeleri: tıklayınca ilgili sekmeye doğrudan gider
const MENU_BTNS = [
  { name: "Birleştir", tab: 0, icon: "merge", x: 0, y: 0, w: 58, h: 15 },
  { name: "Yetenek", tab: 3, icon: "star", x: 0, y: 0, w: 58, h: 15 },
  { name: "Yardımcı", tab: 4, icon: "farmer", x: 0, y: 0, w: 58, h: 15 },
  { name: "Depo", tab: 2, icon: "bag", x: 0, y: 0, w: 58, h: 15 },
];
const BOARD_BOX = { x: 264, y: 60, w: 32, h: 40 }, STALL_BOX = { x: 344, y: 60, w: 32, h: 40 }; // meydandaki sipariş panosu ve satış tezgâhı (yalnız geniş düzende; dokununca düğme gibi çalışır)
const SELL_BTN = { x: 0, y: 0, w: 82, h: 20 };
const ACH_BTN = { x: 0, y: 0, w: 34, h: 20 };
const MONEY_BOX = { x: 4, y: 2, w: 88, h: 18 }; // para sayacı: geniş düzende sağ üstte (mevsim kutusunun altı), dikeyde sol üstte
let selOpen = false; // ürün seçici penceresi ("daha fazla" yuvası ya da Tab); hotbar altta her zaman görünür
let hbScroll = 0; // hotbar'ın ilk görünen ekini (11 ekin, 8 yuva)
let invSel = null; // envanter ızgarasında seçili ürün (Sat / Sakla düğmeleri)
const INV = { x: 260, y: 112, w: 28, h: 24, gap: 2, cols: 4, rows: 3 }; // yalnız geniş düzende
const SEASON_TO = { spring: "İlkbahar'a", summer: "Yaz'a", autumn: "Sonbahar'a", winter: "Kış'a" };
const SEASON_NAME = { spring: "ilkbahar", summer: "yaz", autumn: "sonbahar", winter: "kış" };
const HUD = { goal: { x: 98, y: 4, w: 158 }, boost: { x: 98, y: 20, w: 100 }, season: { x: 262, y: 1, w: 118, h: 33 } };
const UI = { list: { x: 262, y: 36, w: 118 }, rowsVisible: 7, depo: { x: 262, y: 157, w: 118, h: 31 }, panelBack: null, hint: "", rowFont: "9px monospace", menuFont: "8px monospace" };
const SELECT_KEYS = "1234567890-"; // ürün seçici kısayolları (sırayla)
let cropScroll = 0; // geniş düzende listenin ilk görünen satırı

// Ürün seçici: "Ekin" / "Evrim" sekmeleri; geniş düzende 2 sütunlu ızgara (6 satır) ve alt bilgi şeridi, dikeyde 2 sütun + büyük sekmeler
let selGroup = 0; // 0 = Ekin, 1 = Evrim
const SEL_TABS = ["Ekin", "Evrim"];
const selGroupOf = (id) => (cropInfo(id).evolved ? 1 : 0);
function selectorEntries() { return SELECTABLE_CROPS.filter((id) => selGroupOf(id) === selGroup).map((id) => ({ id })); }
function selectorTabs() {
  const L = UI.list, tall = LAYOUT.mode === "tall", w = (L.w - 2) / 2, h = tall ? 24 : 12;
  return SEL_TABS.map((name, g) => ({ x: L.x + g * (w + 2), y: L.y, w, h, g, name }));
}
const SEL_ROW = 23, SEL_STRIP = 11; // geniş düzende satır adımı ve alt bilgi şeridi yüksekliği
function selectorRects(entries) {
  const L = UI.list, rects = [], tall = LAYOUT.mode === "tall", top = L.y + (tall ? 26 : 13), sb = !tall && Math.ceil(entries.length / 2) > UI.rowsVisible ? 5 : 0, cw = (L.w - 2 - sb) / 2; // sb: kaydırma çubuğu payı
  if (!tall) {
    const rows = Math.ceil(entries.length / 2);
    cropScroll = clamp(cropScroll, 0, Math.max(0, rows - UI.rowsVisible));
    entries.forEach((e, i) => { const r = Math.floor(i / 2) - cropScroll; rects.push(r >= 0 && r < UI.rowsVisible ? { x: L.x + (i % 2) * (cw + 2), y: top + r * SEL_ROW, w: cw, h: 22 } : null); });
    return { rects, height: top - L.y + UI.rowsVisible * SEL_ROW + SEL_STRIP };
  }
  entries.forEach((e, i) => rects.push({ x: L.x + (i % 2) * (cw + 2), y: top + Math.floor(i / 2) * 28, w: cw, h: 26 }));
  const maxRows = Math.max(...SEL_TABS.map((_, g) => Math.ceil(SELECTABLE_CROPS.filter((id) => selGroupOf(id) === g).length / 2))); // iki sekme de aynı yüksekliği kullanır
  return { rects, height: top - L.y + maxRows * 28 };
}
const canAffordSeedOrFree = (id) => !cropInfo(id).evolved || canAffordSeed(state, id); // evrimleşmişte stok yoksa soluk
const cropBtn = (k) => { const e = selectorEntries(); const i = e.findIndex((x) => x.id === CROP_ORDER[k]); return selectorRects(e).rects[i]; };
function selectCrop(id) {
  state.selectedCrop = id;
  if (selGroupOf(id) !== selGroup) { selGroup = selGroupOf(id); cropScroll = 0; }
  if (LAYOUT.mode === "wide") { // seçili ürün her zaman görünsün
    const row = Math.floor(selectorEntries().findIndex((x) => x.id === id) / 2);
    if (row < cropScroll) cropScroll = row; else if (row >= cropScroll + UI.rowsVisible) cropScroll = row - UI.rowsVisible + 1;
  }
}

// Geniş (masaüstü 384x272) ya da dikey (mobil 272xH) yerleşim; dünya koordinatları aynı kalır, yalnızca HUD ve panel taşınır
const LAYOUT = { mode: "wide" };
function applyLayout(mode) {
  LAYOUT.mode = mode;
  const tall = mode === "tall";
  const entries = selectorEntries();
  if (!tall) {
    canvas.width = 384; canvas.height = 272; PANEL_X = 262;
    Object.assign(FARMER_BTN, { y: 229, h: 19 }); Object.assign(EXPAND_BTN, { y: 229, h: 19 }); Object.assign(ORDER_BTN, { x: 180, y: 229, w: 72, h: 19 });
    Object.assign(HUD.goal, { x: 4, y: 22, w: 232 }); Object.assign(HUD.boost, { x: 208, y: 3, w: 34 }); Object.assign(HUD.season, { x: 262, y: 1 });
    Object.assign(MONEY_BOX, { x: 262, y: 37, w: 118, h: 16 });
    Object.assign(UI.list, { x: 8, y: 132, w: 236 }); UI.rowsVisible = 4; UI.rowFont = "9px monospace"; UI.menuFont = "8px monospace";
    Object.assign(UI.depo, { x: 258, y: 192, w: 124, h: 31 });
    MENU_BTNS.forEach((mb, i) => Object.assign(mb, { x: 262 + i * 30, y: 251, w: 28, h: 20 }));
    Object.assign(SELL_BTN, { x: 262, y: 229, w: 82, h: 19 }); Object.assign(ACH_BTN, { x: 348, y: 229, w: 32, h: 19 });
    UI.panelBack = null; UI.hint = "";
    Object.assign(INV, { x: 260, y: 112, w: 28, h: 24, gap: 2, cols: 4, rows: 3 });
  } else {
    Object.assign(FARMER_BTN, { y: 229, h: 26 }); Object.assign(EXPAND_BTN, { y: 229, h: 26 }); Object.assign(ORDER_BTN, { x: 178, y: 229, w: 90, h: 26 });
    PANEL_X = 10000; // dünya arka planı panel için yer ayırmasın
    Object.assign(HUD.goal, { x: 4, y: 34, w: 242 }); Object.assign(HUD.boost, { x: 100, y: 20, w: 46 }); Object.assign(HUD.season, { x: 150, y: 1 }); // T47: rehber çubuğu çatılara inmesin (y34-46), puan satırı üstte
    Object.assign(MONEY_BOX, { x: 4, y: 2, w: 88, h: 16 });
    Object.assign(UI.list, { x: 4, y: 40, w: 264 }); UI.rowFont = "9px monospace"; UI.menuFont = "8px monospace";
    Object.assign(INV, { x: 5, y: 292, w: 31, h: 26, gap: 2, cols: 8, rows: 2 }); // dikeyde 8x2 ızgara, hotbar'ın altında
    const yD = 352, yM = yD + 35;
    Object.assign(UI.depo, { x: 4, y: yD, w: 130, h: 31 });
    Object.assign(SELL_BTN, { x: 138, y: yD, w: 86, h: 31 }); Object.assign(ACH_BTN, { x: 226, y: yD, w: 42, h: 31 });
    MENU_BTNS.forEach((mb, i) => Object.assign(mb, { x: 4 + i * 67, y: yM, w: 64, h: 30 }));
    canvas.width = 272; canvas.height = yM + 30 + 6 + 14;
    UI.panelBack = { y: 228 }; UI.hint = "Dokun: tarla, düğme ve menüler";
  }
  ctx.imageSmoothingEnabled = false;
  for (const k in bgCache) delete bgCache[k];
  const cx = canvas.width / 2;
  Object.assign(AWAY_BOX, { x: Math.round(cx - AWAY_BOX.w / 2) }); Object.assign(AWAY_CLOSE, { x: AWAY_BOX.x + AWAY_BOX.w - 18 });
  Object.assign(ACH_BOX, { x: tall ? 2 : 48, w: tall ? 268 : 288 }); Object.assign(ACH_CLOSE, { x: ACH_BOX.x + ACH_BOX.w - 18 });
  applyOverlayLayout(tall, canvas.height);
  fitCanvas();
}
const chooseLayout = () => (window.innerWidth < 600 || window.innerHeight > window.innerWidth * 1.2 ? "tall" : "wide");

// Karakter girdisi: basılı tuşlar + tıkla-git hedefi
const keysDown = new Set();
let walkTarget = null; // { x, y, act: hedef | null }
let walkClock = 0; // yürüyüş animasyonu için

// Karakter hedefle etkileşir: tarlada hasat (çantaya) ya da ekim; depoda çantayı boşaltır
function actOn(t) {
  if (t.kind === "plot") {
    if (clickGolden(state, t.i)) { sfx("golden"); notify(`Altın Başak! ${GOLDEN.boostSeconds} sn büyüme x${GOLDEN.boostMult}`, 2500); return; }
    if (harvestPlot(state, t.i, true)) return;
    if (state.plots[t.i] && plotProgress(state.plots[t.i]) >= 1 && carryCount(state) >= carryCap(state)) {
      notify("Çanta dolu: depoya git");
      return;
    }
    if (!plantPlot(state, t.i)) {
      const why = plantBlockReason(state, t.i);
      if (why) notify(why);
    }
  } else if (t.kind === "pond") {
    notify(fishingAction(state), 1500);
  } else if (t.kind === "coop") {
    if (henCost(state) === Infinity) notify("Kümes dolu");
    else if (!buyHen(state)) notify(`Tavuk için ${formatNumber(henCost(state))} para gerek`);
    else notify("Tavuk alındı! Depodaki havuçla beslenir", 2000);
  } else if (t.kind === "barn") {
    if (!state.barn) { if (buyBarn(state)) notify("Ahır alındı! İnekler mısırla beslenir", 2500); else notify(`Ahır için ${formatNumber(BARN.barnCost)} para gerek`); }
    else if (cowCost(state) === Infinity) notify("Ahır dolu");
    else if (!buyCow(state)) notify(`İnek için ${formatNumber(cowCost(state))} para gerek`);
    else notify("İnek alındı! Depodaki mısırla beslenir", 2000);
  } else if (t.kind === "depo") {
    const n = depositCarry(state);
    if (n) notify(`Depoya ${n} ürün bırakıldı`, 1500);
  }
}

let feedWarnClock = 0;
function update(dt) {
  advance(state, dt);
  tickGolden(state, dt);
  tickOrders(state, dt);
  const qdone = tickQuests(state, dt);
  if (qdone.length) { questFlash = { t: Date.now(), text: `+${formatNumber(questReward(state))}` }; notify(`Görev tamam: ${qdone.join(", ")} (+${formatNumber(questReward(state))} para)`, 3000); sfx("achievement"); }
  tickMarket(state, dt);
  const fest = tickFestival(state, dt);
  if (fest) { notify(fest === "start" ? "Hasat Festivali başladı! 3 dk: satış x1,5, siparişler x2" : "Hasat Festivali bitti", 3000); sfx("season"); }
  const wnew = tickWeather(state, dt);
  if (wnew) notify(`${WEATHER.types[wnew].name} başladı`, 2500);
  const sid = currentSeason(state).id;
  if (sid !== lastSeasonId) { lastSeasonId = sid; sfx("season"); }
  const ach = checkAchievements(state);
  if (ach.length) { notify(`Başarım: ${ach.join(", ")}`, 3500); sfx("achievement"); }
  const fmsg = tickFishing(state, dt);
  if (fmsg) notify(fmsg, 1500);
  if (state.fishing && !inReach(state, { rect: POND })) { state.fishing = null; notify("Olta toplandı", 1200); }
  if (!overlay.open) stepPlayer(dt);
  if (carryCount(state) && inReach(state, { rect: DEPO })) { const n = depositCarry(state); if (n) notify(`Depoya ${n} ürün bırakıldı`, 1500); }
  feedWarnClock -= dt;
  if (feedWarnClock <= 0) { const w = feedWarning(state); if (w) { notify(w, 4000); feedWarnClock = 300; } else feedWarnClock = 5; } // uyarı en çok 5 dk'da bir
  sinceSave += dt;
  if (sinceSave >= CONFIG.autosaveSeconds) { saveGame(state); sinceSave = 0; }
}

function stepPlayer(dt) {
  const dx = (keysDown.has("arrowright") || keysDown.has("d") ? 1 : 0) - (keysDown.has("arrowleft") || keysDown.has("a") ? 1 : 0);
  const dy = (keysDown.has("arrowdown") || keysDown.has("s") ? 1 : 0) - (keysDown.has("arrowup") || keysDown.has("w") ? 1 : 0);
  let moving = false;
  if (dx || dy) { walkTarget = null; moving = movePlayer(state, dx, dy, dt); }
  else if (walkTarget) {
    // hedef nesneye yeterince yaklaşınca dur ve etkileşime gir
    if (walkTarget.act && inReach(state, walkTarget.act)) { actOn(walkTarget.act); walkTarget = null; }
    else {
      const before = state.player.x + state.player.y;
      const arrived = walkToward(state, walkTarget.x, walkTarget.y, dt);
      moving = state.player.x + state.player.y !== before;
      if (arrived) { if (walkTarget.act && inReach(state, walkTarget.act)) actOn(walkTarget.act); walkTarget = null; }
    }
  }
  if (moving) walkClock += dt;
  playerMoving = moving;
}
let playerMoving = false;

// Dünya süsü: mevsim başına bir kez çizilen sabit arka plan (çim, yol, çit, ağaç, çalı, gölge); her karede tek drawImage
const bgCache = {};
const worldSprite = (g, name, x, y, w = ART, h = ART) => g.drawImage(images.world, WORLD_ICONS.indexOf(name) * ART, 0, ART, ART, x, y, w, h);
function buildBackground(seasonCol, seasonId) {
  const c = document.createElement("canvas"); c.width = canvas.width; c.height = canvas.height;
  const g = c.getContext("2d"); g.imageSmoothingEnabled = false;
  for (let y = 0; y < c.height; y += ART) for (let x = 0; x < c.width; x += ART) g.drawImage(images.seasons, seasonCol * ART, 0, ART, ART, x, y, ART, ART);
  const step = PLOT.size + PLOT.gap, parcelA = { x: PLOT.x - 4, y: PLOT.y - 4, w: 3 * step + 4, h: 3 * step + 4 }, parcelB = { x: PLOT.bx - 4, y: PLOT.y - 4, w: 3 * step + 4, h: 3 * step + 4 };
  const reserved = [parcelA, parcelB, { x: 0, y: 40, w: 252, h: 78 }, { x: PANEL_X - 4, y: 0, w: 130, h: 272 }, { x: 0, y: 0, w: 384, h: 40 }, { x: 0, y: 228, w: 384, h: 44 }];
  const free = (x, y) => !reserved.some((r) => x + ART > r.x && x < r.x + r.w && y + ART > r.y && y < r.y + r.h);
  const tile = (name, sx, sy, sw, sh, dx, dy) => g.drawImage(images.world, WORLD_ICONS.indexOf(name) * ART + sx, sy, sw, sh, dx, dy, sw, sh);
  // parsel zeminleri (sıralı toprak); tarla karoları bunların üstüne çizilir
  for (const r of [parcelA, parcelB]) for (let y = r.y; y < r.y + r.h; y += ART) for (let x = r.x; x < r.x + r.w; x += ART) tile("furrow", 0, 0, Math.min(ART, r.x + r.w - x), Math.min(ART, r.y + r.h - y), x, y);
  // taş patikalar: yatay (y 106-118, ev şeridinin altı) ve iki parsel arasında dikey (x 116-128)
  for (let x = 0; x < PLAY.w; x += ART) tile("cobble", 0, 0, Math.min(ART, PLAY.w - x), 12, x, PATH_Y);
  for (let y = PATH_Y + 12; y < PLAY.y + PLAY.h; y += ART) tile("cobble", 0, 0, 12, Math.min(ART, PLAY.y + PLAY.h - y), 116, y);
  if (LAYOUT.mode === "wide") { // meydan (Y3): sağ sütunda para kutusunun altı, envanter ızgarasının üstü; Y6'da sipariş panosu ve tezgâh buraya gelir
    for (let y = 56; y < 110; y += ART) for (let x = 258; x < 382; x += ART) tile("cobble", 0, 0, Math.min(ART, 382 - x), Math.min(ART, 110 - y), x, y);
    g.fillStyle = "rgba(20,12,6,0.35)"; g.fillRect(258, 109, 124, 1);
    g.fillStyle = "rgba(0,0,0,0.18)"; [BOARD_BOX, STALL_BOX].forEach((b) => g.fillRect(b.x + 2, b.y + b.h - 3, b.w - 2, 3));
    worldSprite(g, "board", BOARD_BOX.x, BOARD_BOX.y, BOARD_BOX.w, BOARD_BOX.h); worldSprite(g, "stall", STALL_BOX.x, STALL_BOX.y, STALL_BOX.w, STALL_BOX.h);
    worldSprite(g, "fountain", 311, 62); worldSprite(g, "pot_flower", 303, 78); worldSprite(g, "pot_flower", 319, 78);
    worldSprite(g, "lamp", 296, 60); worldSprite(g, "lamp", 328, 60);
  }
  // gölgeler (bina altı)
  g.fillStyle = "rgba(0,0,0,0.18)";
  [HOUSE, SERA, DEPO, COOP_BOX, BARN_BOX].forEach((b) => { g.beginPath(); g.ellipse(b.x + b.w / 2 + 3, b.y + b.h - 2, b.w / 2, 4, 0, 0, Math.PI * 2); g.fill(); });
  worldSprite(g, "house", HOUSE.x, HOUSE.y, HOUSE.w, HOUSE.h);
  // çit: parsellerin alt ve dış kenarı
  for (const r of [parcelA, parcelB]) for (let x = r.x; x < r.x + r.w - 4; x += ART) worldSprite(g, "fence", x, r.y + r.h - 12);
  for (let y = PLOT.y - 4; y < PLOT.y + 3 * step - 8; y += ART) { worldSprite(g, "fence_v", -4, y); worldSprite(g, "fence_v", PLOT.bx + 3 * step - 4, y); }
  // T44: ağaçlar, çalı kümeleri ve gölgeleri (mevsime göre yaprak rengi). Gölge: zemine yatık yarı saydam oval, sprite'tan önce çizilir
  const tree = seasonId === "autumn" ? "tree_autumn" : seasonId === "winter" ? "tree_winter" : "tree";
  const shade = (cx, cy, rx, ry, a = 0.2) => { g.fillStyle = `rgba(0,0,0,${a})`; g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); g.fill(); };
  [[238, 122], [238, 150]].forEach(([x, y]) => { shade(x + 9, y + 15, 9, 3); worldSprite(g, tree, x, y); }); // sağ şerit ağaçları (çit dışında)
  for (let y = 176; y < PLAY.y + PLAY.h - 2; y += 14) { shade(246, y + 13, 6, 2, 0.15); worldSprite(g, "hedge", 238, y, 14, 14); } // sağ kenarda çalı çiti: dünya ile meydan arasında net sınır
  [[2, 98, "bush"], [84, 98, "bush"], [226, 98, "bush"]].forEach(([x, y, n]) => { shade(x + 8, y + 14, 7, 2); worldSprite(g, n, x, y); });
  shade(106, 78, 6, 2, 0.15); worldSprite(g, "lamp", 98, 62);
  [["tall_grass", 50, 98], ["tuft", 20, 100], ["flower", 70, 100], ["tuft", 230, 98], ["flower", 96, 100], ["flower", 124, 99], ["tall_grass", 164, 98], ["tuft", 190, 100], ["flower", 208, 99], ["tuft", 2, 214], ["tall_grass", 124, 118], ["flower", 240, 214]]
    .forEach(([n, x, y]) => { if (seasonId !== "winter" || n === "tuft" || n === "tall_grass") worldSprite(g, n, x, y); });
  // üst şerit (HUD'un arkası): uzak çalı ve çiçek kümeleri; yüzey düz yeşil kalmasın
  [["tall_grass", 120, 28], ["flower", 150, 30], ["tuft", 178, 26], ["tall_grass", 204, 29], ["flower", 226, 28]].forEach(([n, x, y]) => { if (seasonId !== "winter" || n !== "flower") worldSprite(g, n, x, y); });
  // sabit rastgele serpiştirme (aynı yerde, her açılışta aynı)
  let seed = 7; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  for (let n = 0; n < 50; n++) {
    const x = Math.floor(rnd() * 24) * ART, y = Math.floor(rnd() * 17) * ART, k = rnd();
    if (!free(x, y)) continue;
    const name = k < 0.55 ? "tuft" : k < 0.8 && seasonId !== "winter" ? "flower" : "stone";
    g.globalAlpha = seasonId === "winter" && name === "tuft" ? 0.4 : 1;
    worldSprite(g, name, x + Math.floor(rnd() * 8) - 4, y + Math.floor(rnd() * 8) - 4);
    g.globalAlpha = 1;
  }
  return c;
}

function drawBackground(seasonCol, season) {
  if (!ready(images.seasons) || !ready(images.world)) return false;
  if (!bgCache[season.id]) bgCache[season.id] = buildBackground(seasonCol, season.id);
  ctx.drawImage(bgCache[season.id], 0, 0);
  return true;
}

// Yardımcılar dünyada görünür: sayısı kadar küçük figür (en çok 4); konum zamandan hesaplanır, durum saklanmaz.
// Önce her türden bir tane, kalan yer fazladan çiftçilere gider.
function drawHelpers() {
  if (!ready(images.ui)) return;
  const kinds = [];
  if (state.farmers > 0) kinds.push("farmer");
  for (const id of ["planter", "seller", "fisher", "coord"]) if (state.helpers[id] > 0) kinds.push(id);
  for (let n = 1; n < state.farmers; n++) kinds.push("farmer");
  const now = Date.now() / 1000, seen = {};
  kinds.slice(0, 5).forEach((id, k) => {
    const idx = seen[id] = (seen[id] || 0) + 1, np = state.plots.length;
    let x, y, dir = 1;
    if (id === "farmer" || id === "planter") {
      // plotlar arasında gezer: 3 sn'de bir sıradaki tarlaya 1 sn'de yürür, sonra durup çalışır
      const step = Math.floor(now / 3 + k * 2.3), f = Math.min(1, (now / 3 + k * 2.3 - step) * 3);
      const a = plotRect(state, (step * 5 + k * 3) % np), b = plotRect(state, (step * 5 + 5 + k * 3) % np);
      x = a.x + a.w / 2 + (b.x - a.x) * f - 8; y = a.y + a.h * 0.55 + (b.y - a.y) * f - 8;
      dir = b.x >= a.x ? 1 : -1;
    } else if (id === "seller") {
      const s = (Math.sin(now * 0.5) + 1) / 2;
      x = DEPO.x - 8 + s * 30; y = DEPO.y + DEPO.h + 12; dir = Math.cos(now * 0.5) >= 0 ? 1 : -1;
    } else if (id === "coord") { // depo ile kümes arasındaki patikada gezer, uçlarda durup kâğıdına bakar
      const s = (Math.sin(now * 0.4) + 1) / 2;
      x = 114; y = PLOT.y + 4 + s * 60; dir = Math.cos(now * 0.4) >= 0 ? 1 : -1;
    } else { x = POND.x + POND.w + 2; y = POND.y + 6; dir = -1; }
    const bob = Math.floor(now * 4 + k) % 2;
    ctx.fillStyle = "rgba(0,0,0,0.2)"; ctx.fillRect(Math.round(x) + 3, Math.round(y) + 14, 10, 2);
    ctx.save();
    const sx = Math.round(x), sy = Math.round(y) - bob;
    if (dir < 0) { ctx.translate(sx + ART, 0); ctx.scale(-1, 1); ctx.drawImage(images.ui, UI_ICONS.indexOf(id) * ART, 0, ART, ART, 0, sy, ART, ART); }
    else ctx.drawImage(images.ui, UI_ICONS.indexOf(id) * ART, 0, ART, ART, sx, sy, ART, ART);
    ctx.restore();
  });
}

// Patikada gezinen hayvanlar (en çok 4); konum zamanla hesaplanır, durum saklanmaz. Tavuklar kümesin, inekler ahırın altında
function drawRoamers(sprite, n, x0, x1, y0, y1, speed) {
  const now = Date.now() / 1000;
  for (let k = 0; k < n; k++) {
    const ph = k * 1.9, x = x0 + ((Math.sin(now * speed + ph) + 1) / 2) * (x1 - x0), y = y0 + ((Math.sin(now * speed * 0.66 + ph * 2) + 1) / 2) * (y1 - y0);
    const dir = Math.cos(now * speed + ph) >= 0 ? 1 : -1, hop = Math.floor(now * 4 + k) % 2 ? 1 : 0;
    ctx.fillStyle = "rgba(0,0,0,0.2)"; ctx.fillRect(Math.round(x) + 4, Math.round(y) + 14, 8, 2);
    ctx.save();
    if (dir < 0) { ctx.translate(Math.round(x) + ART, 0); ctx.scale(-1, 1); worldSprite(ctx, sprite, 0, Math.round(y) - hop); }
    else worldSprite(ctx, sprite, Math.round(x), Math.round(y) - hop);
    ctx.restore();
  }
}
function drawHens() { if (ready(images.world)) drawRoamers("hen", Math.min(state.hens, 4), 134, 186, 102, 108, 0.35); }
function drawCows() { if (ready(images.world) && state.barn) drawRoamers("cow", Math.min(state.cows, 4), 196, 232, 102, 108, 0.22); }

// Bina altı etiketi (tek satır, bina genişliğinde): yığılmaz, en çok bina genişliği + 4 px
function buildingLabel(b, text, fill) {
  ctx.font = "8px monospace";
  if (text.startsWith("+") && ctx.measureText(text).width > b.w - 2) text = text.slice(1); // T47: sığmayan etiket "+" işaretini bırakır, yazı sıkışmaz
  ctx.fillStyle = fill || "rgba(0,0,0,0.55)"; ctx.fillRect(b.x, b.y + b.h, b.w, 11);
  ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.fillText(text, b.x + b.w / 2, b.y + b.h + 9, b.w - 2); ctx.textAlign = "left";
}
function drawWorld(seasonCol) {
  const sprite = (name, b, alpha = 1) => { if (ready(images.world)) { ctx.globalAlpha = alpha; ctx.drawImage(images.world, WORLD_ICONS.indexOf(name) * ART, 0, ART, ART, b.x, b.y, b.w, b.h); ctx.globalAlpha = 1; } };
  if (state.greenhouse > 0) { sprite("greenhouse", SERA); buildingLabel(SERA, `Sera sv${state.greenhouse}`); }
  else { sprite("hedge", { x: SERA.x + 4, y: SERA.y + 24, w: 20, h: 20 }); sprite("hedge", { x: SERA.x + 26, y: SERA.y + 24, w: 20, h: 20 }); sprite("pot_flower", { x: SERA.x + 16, y: SERA.y + 12, w: 16, h: 16 }); }
  if (ready(images.world)) sprite("depo", DEPO);
  else { ctx.fillStyle = "#a8723a"; ctx.fillRect(DEPO.x, DEPO.y, DEPO.w, DEPO.h); }
  buildingLabel(DEPO, "DEPO");
  drawCoop();
  drawBarn();
  drawPond();
}

// Balık vurunca karakterin başında "!" balonu
function drawBiteBubble(pl) {
  const x = Math.round(pl.x - 6), y = Math.round(pl.y - PLAYER_SIZE / 2 - 18 - (Math.floor(Date.now() / 120) % 2));
  ctx.fillStyle = "#2b1d14"; ctx.fillRect(x - 1, y - 1, 14, 16); ctx.fillRect(x + 3, y + 15, 4, 3);
  ctx.fillStyle = "#fff"; ctx.fillRect(x, y, 12, 14); ctx.fillRect(x + 4, y + 14, 2, 3);
  ctx.fillStyle = "#e53935"; ctx.fillRect(x + 5, y + 2, 2, 7); ctx.fillRect(x + 5, y + 10, 2, 2);
}

function drawPond() {
  const p = POND;
  ctx.fillStyle = "#b89b5e"; ctx.fillRect(p.x - 4, p.y - 2, p.w + 8, p.h + 4); // kumlu kıyı (T46): su kenarlı bir parça gibi görünür
  ctx.fillStyle = "#d9c38c"; ctx.fillRect(p.x - 3, p.y - 1, p.w + 6, p.h + 2);
  ctx.fillStyle = "#8a5a2b"; ctx.fillRect(p.x + p.w - 2, p.y + 11, 20, 10); // balıkçı iskelesi
  ctx.fillStyle = "#a97a45"; for (let k = 0; k < 5; k++) ctx.fillRect(p.x + p.w - 1 + k * 4, p.y + 12, 3, 8);
  ctx.fillStyle = "#4a2f17"; ctx.fillRect(p.x + p.w + 15, p.y + 9, 2, 2); ctx.fillRect(p.x + p.w + 15, p.y + 21, 2, 2);
  if (ready(images.world)) ctx.drawImage(images.world, WORLD_ICONS.indexOf("pond") * ART, 0, ART, ART, p.x, p.y, p.w, p.h);
  else { ctx.fillStyle = "#2f6fa8"; ctx.fillRect(p.x, p.y, p.w, p.h); }
  const f = state.fishing;
  if (f) {
    const bite = f.phase === "bite", bob = bite ? Math.floor(Date.now() / 80) % 2 * 2 : Math.floor(Date.now() / 700) % 2;
    const pl = state.player, bx = p.x + 34, by = p.y + 16 + bob, tip = { x: pl.x + pl.facing * 11, y: pl.y - 10 };
    // olta: elden çıkan kamış, ucundan şamandıraya ince çizgi
    ctx.strokeStyle = "#6b4220"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(pl.x + pl.facing * 3, pl.y); ctx.lineTo(tip.x, tip.y); ctx.stroke();
    ctx.strokeStyle = "#f4f1de"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(tip.x, tip.y); ctx.quadraticCurveTo((tip.x + bx) / 2, Math.max(tip.y, by) + 8, bx + 1, by); ctx.stroke();
    // şamandıra: üstü kırmızı, altı beyaz; balık vurunca halka halka dalga
    ctx.fillStyle = "#2b1d14"; ctx.fillRect(bx - 1, by - 1, 6, 7);
    ctx.fillStyle = bite ? "#ffeb3b" : "#e53935"; ctx.fillRect(bx, by, 4, 3);
    ctx.fillStyle = "#f4f1de"; ctx.fillRect(bx, by + 3, 4, 2);
    ctx.fillStyle = "rgba(255,255,255,0.45)"; ctx.fillRect(bx - 3, by + 5, 10, 1);
    if (bite) { ctx.fillRect(bx - 6, by + 6, 16, 1); drawBiteBubble(pl); }
  }
  ctx.font = "9px monospace";
  ctx.textAlign = "center";
  ctx.fillStyle = "#1f4f7f"; ctx.fillText("GÖLET", p.x + p.w / 2 + 1, p.y + p.h - 7);
  ctx.fillStyle = "#fff"; ctx.fillText("GÖLET", p.x + p.w / 2, p.y + p.h - 8);
  ctx.textAlign = "left";
}

// Ahır: alınmadan soluk ve fiyat etiketi; alınınca tam renk, etikette sonraki inek fiyatı (inekler patikada gezer)
// T39: yem göstergesi (K42): binanın alt kenarında yem çubuğu (stok / hayvan başına rezerv x2); rezervin altında kırmızı, bitince yanıp sönen "!" ve boş çubuk
function feedGauge(b, n, id, per) {
  if (n <= 0) return;
  const stock = state.inventory[id] || 0, need = n * per, frac = Math.min(1, stock / (need * 2)), low = stock < need, empty = stock <= 0;
  const x = b.x + 12, y = b.y + b.h - 8, w = b.w - 16, h = 6, row = spriteRow(id);
  ctx.fillStyle = "#2b1d14"; ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  ctx.fillStyle = "#4a4033"; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = empty ? "#4a4033" : low ? "#e53935" : frac < 0.75 ? "#ffb74d" : "#8bc34a"; ctx.fillRect(x, y, Math.round(w * frac), h);
  ctx.fillStyle = "rgba(255,255,255,0.35)"; ctx.fillRect(x + Math.round(w * 0.5), y, 1, h); // rezerv eşiği (stok/2x) çizgisi
  if (ready(images.crops) && row < images.crops.naturalHeight / ART) { ctx.fillStyle = "#2b1d14"; ctx.fillRect(b.x + 1, y - 3, 11, 12); ctx.drawImage(images.crops, 3 * ART, row * ART, ART, ART, b.x + 2 - 2, y - 4, 14, 14); }
  if (low && (!empty || Math.floor(Date.now() / 450) % 2 === 0)) { // uyarı rozeti: tavan köşesinde kırmızı "!" (2 metreden görünür)
    const bx = b.x + b.w - 14, by = b.y + 4;
    ctx.fillStyle = "#fff"; ctx.fillRect(bx - 1, by - 1, 12, 12); ctx.fillStyle = empty ? "#e53935" : "#ff9800"; ctx.fillRect(bx, by, 10, 10);
    ctx.fillStyle = "#fff"; ctx.fillRect(bx + 4, by + 2, 2, 4); ctx.fillRect(bx + 4, by + 7, 2, 2);
  }
}
const feedGaugeText = (b, n, id, per, label) => { if (n <= 0) return null; const stock = state.inventory[id] || 0; return { ...b, text: `${label} yemi (${cropInfo(id).name}): ${stock}/${n * per}${stock < n * per ? " azalıyor" : ""}` }; };
function drawBarn() {
  const b = BARN_BOX;
  if (ready(images.world)) { ctx.globalAlpha = state.barn ? 1 : 0.5; ctx.drawImage(images.world, WORLD_ICONS.indexOf("barn") * ART, 0, ART, ART, b.x, b.y, b.w, b.h); ctx.globalAlpha = 1; }
  else { ctx.fillStyle = state.barn ? "#7a3b24" : "#4a4033"; ctx.fillRect(b.x, b.y + 8, b.w, b.h - 8); }
  const cc = cowCost(state);
  buildingLabel(b, !state.barn ? `Ahır ${formatNumber(BARN.barnCost)}` : cc === Infinity ? `İnek x${state.cows}` : `+İnek ${formatNumber(cc)}`, state.barn ? "rgba(122,59,36,0.8)" : "rgba(0,0,0,0.55)");
  if (state.barn) feedGauge(b, state.cows, BARN.feed, BARN.feedReserve);
}

function drawCoop() {
  const c = COOP_BOX;
  if (ready(images.world)) ctx.drawImage(images.world, WORLD_ICONS.indexOf("coop") * ART, 0, ART, ART, c.x, c.y, c.w, c.h);
  else { ctx.fillStyle = "#8a5a2b"; ctx.fillRect(c.x, c.y + 8, c.w, c.h - 8); }
  const hc = henCost(state);
  buildingLabel(c, hc === Infinity ? `Tavuk x${state.hens}` : `+Tavuk ${formatNumber(hc)}`, "rgba(0,0,0,0.55)");
  feedGauge(c, state.hens, COOP.feed, COOP.feedReserve);
}

// Boş tarla ipucu: ortada küçük "+" (koyu kenarlı, her zeminde okunur); ekilemiyorsa soluk
// T46: satın alınmamış tarla yuvaları çimle örtülü, çıtalı boş arsa; sıradaki arsada fiyat tabelası (dokununca satın alınır)
let lotCount = -1, lotFlash = null;
const nextLot = () => (state.plots.length < EXPANSION.maxPlots ? plotRect(state, state.plots.length) : null);
function drawLots(season, seasonCol) {
  if (lotCount >= 0 && state.plots.length > lotCount) lotFlash = { r: plotRect(state, state.plots.length - 1), t: Date.now() };
  lotCount = state.plots.length;
  for (let i = state.plots.length; i < EXPANSION.maxPlots; i++) {
    const r = plotRect(state, i), nxt = i === state.plots.length;
    if (ready(images.seasons)) { for (let y = 0; y < r.h; y += ART) for (let x = 0; x < r.w; x += ART) ctx.drawImage(images.seasons, seasonCol * ART, 0, ART, ART, r.x + x, r.y + y, ART, ART); }
    ctx.fillStyle = "rgba(0,0,0,0.12)"; ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.fillStyle = "#6b4220"; // çıta: köşe direkleri ve kesik çizgili kenar
    for (let x = 0; x < r.w; x += 6) { ctx.fillRect(r.x + x, r.y, 3, 2); ctx.fillRect(r.x + x, r.y + r.h - 2, 3, 2); }
    for (let y = 0; y < r.h; y += 6) { ctx.fillRect(r.x, r.y + y, 2, 3); ctx.fillRect(r.x + r.w - 2, r.y + y, 2, 3); }
    ctx.fillStyle = "#4a2f17"; [[0, 0], [r.w - 4, 0], [0, r.h - 4], [r.w - 4, r.h - 4]].forEach(([dx, dy]) => ctx.fillRect(r.x + dx, r.y + dy, 4, 4));
    if (!nxt) continue;
    const cost = expansionCost(state), can = state.money >= cost, bx = r.x + 3, by = r.y + 5, bw = r.w - 6;
    ctx.fillStyle = "#2b1d14"; ctx.fillRect(bx + bw / 2 - 1, by + 14, 2, 10); // tabela direği
    ctx.fillStyle = can ? "#2e7d32" : "#5c4630"; ctx.fillRect(bx, by, bw, 15);
    ctx.strokeStyle = can ? "#ffd54f" : "#2b1d14"; ctx.lineWidth = 1; ctx.strokeRect(bx + 0.5, by + 0.5, bw - 1, 14);
    ctx.font = "9px monospace"; ctx.textAlign = "center"; ctx.fillStyle = can ? "#fff" : "#cdbb9a";
    ctx.fillText(formatNumber(cost), bx + bw / 2, by + 11, bw - 2); ctx.textAlign = "left";
    if (can) { const on = Math.floor(Date.now() / 500) % 2 === 0; if (on) { ctx.fillStyle = "#ffd54f"; ctx.fillRect(r.x + r.w / 2 - 1, r.y + r.h - 6, 2, 2); } }
  }
  if (lotFlash) { // satın alma: arsa açılırken genişleyen parıltı
    const a = (Date.now() - lotFlash.t) / 700;
    if (a >= 1) lotFlash = null;
    else { const g = lotFlash.r, e = a * 8; ctx.strokeStyle = `rgba(255,236,150,${1 - a})`; ctx.lineWidth = 2; ctx.strokeRect(g.x - e, g.y - e, g.w + 2 * e, g.h + 2 * e); }
  }
}
function drawPlotHint(r, alpha) {
  const u = r.w >= 48 ? 3 : 2, cx = Math.round(r.x + r.w / 2), cy = Math.round(r.y + r.h / 2), a = u * 3; // kol uzunluğu 3u
  ctx.globalAlpha = alpha;
  ctx.fillStyle = "#2b1d14";
  ctx.fillRect(cx - a - 1, cy - u / 2 - 1, a * 2 + 2, u + 2); ctx.fillRect(cx - u / 2 - 1, cy - a - 1, u + 2, a * 2 + 2);
  ctx.fillStyle = "#f4f1de";
  ctx.fillRect(cx - a, cy - u / 2, a * 2, u); ctx.fillRect(cx - u / 2, cy - a, u, a * 2);
  ctx.globalAlpha = 1;
}

// Olgun tarla: koyu + altın çift çerçeve (2 karede yanıp söner) ve köşede parıltı; kış zemininde de görünür
function drawRipeGlow(r) {
  const on = Math.floor(Date.now() / 400) % 2 === 0;
  ctx.fillStyle = "#2b1d14"; // dış koyu kenar
  ctx.fillRect(r.x, r.y, r.w, 1); ctx.fillRect(r.x, r.y + r.h - 1, r.w, 1); ctx.fillRect(r.x, r.y, 1, r.h); ctx.fillRect(r.x + r.w - 1, r.y, 1, r.h);
  ctx.fillStyle = on ? "#ffc107" : "#fbe88a";
  ctx.fillRect(r.x + 1, r.y + 1, r.w - 2, 2); ctx.fillRect(r.x + 1, r.y + r.h - 3, r.w - 2, 2);
  ctx.fillRect(r.x + 1, r.y + 1, 2, r.h - 2); ctx.fillRect(r.x + r.w - 3, r.y + 1, 2, r.h - 2);
  const sx = r.x + r.w - 9, sy = r.y + 5, o = on ? 0 : 1; // parıltı: artı biçimli, iki karede farklı boyut
  ctx.fillStyle = "#2b1d14"; ctx.fillRect(sx - 3 - o, sy - 1, 7 + 2 * o, 3); ctx.fillRect(sx - 1, sy - 3 - o, 3, 7 + 2 * o);
  ctx.fillStyle = "#fff"; ctx.fillRect(sx - 2 - o, sy, 5 + 2 * o, 1); ctx.fillRect(sx, sy - 2 - o, 1, 5 + 2 * o);
  if (state.settings.colorblind) { // T42: renk körü yardımı: olgun tarlada her zaman görünen ✓ rozeti (renge bağlı olmayan işaret)
    const bx = r.x + 3, by = r.y + 3;
    ctx.fillStyle = "#fff"; ctx.fillRect(bx - 1, by - 1, 12, 12); ctx.fillStyle = "#1b5e20"; ctx.fillRect(bx, by, 10, 10);
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(bx + 2, by + 5); ctx.lineTo(bx + 4, by + 8); ctx.lineTo(bx + 8, by + 2); ctx.stroke();
  }
}

function drawPlayer() {
  const p = state.player, f = playerMoving && Math.floor(walkClock * 8) % 2 === 1 ? 1 : 0;
  const x = Math.round(p.x - PLAYER_SIZE / 2), y = Math.round(p.y - PLAYER_SIZE / 2 - (playerMoving && f ? 1 : 0));
  ctx.fillStyle = "rgba(0,0,0,0.25)"; ctx.beginPath(); ctx.ellipse(p.x, y + PLAYER_SIZE - 1, 6, 2, 0, 0, Math.PI * 2); ctx.fill(); // ayak gölgesi
  if (ready(images.player)) {
    ctx.save();
    if (p.facing < 0) { ctx.translate(x + PLAYER_SIZE, y); ctx.scale(-1, 1); ctx.drawImage(images.player, f * ART, 0, ART, ART, 0, 0, PLAYER_SIZE, PLAYER_SIZE); }
    else ctx.drawImage(images.player, f * ART, 0, ART, ART, x, y, PLAYER_SIZE, PLAYER_SIZE);
    ctx.restore();
  } else { ctx.fillStyle = "#3f6fb5"; ctx.fillRect(x + 8, y + 4, 16, 24); }
  // çanta: sırtta küçük simge (doluyken kırmızı nokta); sayı panelde
  if (carryCount(state) > 0 && ready(images.ui)) {
    const bx = p.facing > 0 ? x - 4 : x + PLAYER_SIZE - 4, by = y + 6;
    ctx.drawImage(images.ui, UI_ICONS.indexOf("bag") * ART, 0, ART, ART, bx, by, 8, 8);
    if (carryCount(state) >= carryCap(state)) { ctx.fillStyle = "#2b1d14"; ctx.fillRect(bx + 4, by - 1, 5, 5); ctx.fillStyle = "#e53935"; ctx.fillRect(bx + 5, by, 3, 3); }
  }
}

// T43: tarla içi bitki yoğunluğu: 16 px'lik tek sprite 32 px'lik tarlada 4 küçük bitki olarak (üstte 2, altta kaydırılmış 2) sıralanır; boş toprak çizgileri arkada kalır
function drawCropField(frame, row, r) {
  const sx = frame * ART, sy = row * ART, big = r.w > 40;
  if (big) { ctx.drawImage(images.crops, sx, sy, ART, ART, r.x, r.y, r.w, r.h); return; } // büyük (eski/özel) tarla boyutu tek bitki
  const o = CROP_FIELD[frame];
  o.forEach(([dx, dy]) => ctx.drawImage(images.crops, sx, sy, ART, ART, r.x + dx, r.y + dy, ART, ART));
}
const CROP_FIELD = [[[8, 3], [8, 14]], [[1, 1], [15, 1], [8, 13]], [[0, 0], [16, 0], [0, 12], [16, 12]], [[0, 0], [16, 0], [0, 12], [16, 12]]]; // kare başına bitki konumları (filiz az, olgun dolu)
// T41: Hasat Festivali görselleri (K46): bayrak dizisi, konfeti, sıcak ton, HUD rozeti, tezgâh/pano etiketleri ve açılış başlığı
const FEST_COLORS = ["#e74c3c", "#f4d03f", "#5b9bd5", "#7bc74d", "#f6a5c0", "#e8731a"];
function festivalLeft() { return state.festival ? Math.max(0, state.festival.left) : 0; }
function drawFestivalWorld() {
  if (!state.festival) return;
  const t = Date.now() / 1000;
  ctx.fillStyle = "rgba(255,214,120,0.07)"; ctx.fillRect(PLAY.x, PLAY.y, PLAY.w, PLAY.h); // sıcak ton
  // bayrak dizisi: evlerin üstünde sarkan ip, renkli üçgen bayraklar rüzgârda hafif sallanır
  const y0 = 44, n = 21;
  ctx.strokeStyle = "#2b1d14"; ctx.lineWidth = 1; ctx.beginPath();
  for (let x = 0; x <= PLAY.w; x += 4) { const y = y0 + Math.sin(x / PLAY.w * Math.PI) * 5; if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); } ctx.stroke();
  for (let k = 0; k < n; k++) {
    const x = 6 + k * 12, y = y0 + Math.sin(x / PLAY.w * Math.PI) * 5, sw = Math.round(Math.sin(t * 3 + k) * 1);
    ctx.fillStyle = FEST_COLORS[k % FEST_COLORS.length]; ctx.beginPath(); ctx.moveTo(x - 3, y); ctx.lineTo(x + 3, y); ctx.lineTo(x + sw, y + 7); ctx.closePath(); ctx.fill();
  }
  // konfeti: zamandan hesaplanan düşen küçük kareler
  for (let k = 0; k < 28; k++) {
    const sp = 14 + (k * 7) % 11, ph = (t * sp / PLAY.h + k * 0.137) % 1, x = (k * 53 + Math.sin(t * 2 + k) * 6 + 400) % PLAY.w, y = PLAY.y + ph * PLAY.h;
    ctx.fillStyle = FEST_COLORS[k % FEST_COLORS.length]; ctx.fillRect(Math.round(x), Math.round(y), 2, 2);
  }
}
function drawFestivalHud() {
  if (!state.festival || overlay.open) return;
  const left = Math.ceil(festivalLeft()), tall = LAYOUT.mode === "tall", bx = tall ? 94 : 130, by = tall ? 4 : 3, bw = tall ? 54 : 76;
  const pulse = Math.floor(Date.now() / 500) % 2 === 0;
  ctx.fillStyle = pulse ? "rgba(122,59,36,0.9)" : "rgba(160,90,40,0.9)"; ctx.fillRect(bx, by, bw, 14);
  drawIconSized("festival", bx + 1, by, 14);
  ctx.font = "9px monospace"; ctx.fillStyle = "#ffe082";
  const clock = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;
  ctx.fillText(tall ? clock : `Festival ${clock}`, bx + 17, by + 10, bw - 19);
  if (tall) return;
  // geniş düzende meydan: tezgâh ve panoda çarpan etiketleri
  const tag = (b, txt) => { ctx.font = "8px monospace"; const w = Math.ceil(ctx.measureText(txt).width) + 6, x = b.x + (b.w - w) / 2, y = b.y - 10; ctx.fillStyle = "#2b1d14"; ctx.fillRect(x - 1, y - 1, w + 2, 12); ctx.fillStyle = "#e53935"; ctx.fillRect(x, y, w, 10); ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.fillText(txt, x + w / 2, y + 8); ctx.textAlign = "left"; };
  tag(STALL_BOX, `x${FESTIVAL.sellMult}`.replace(".", ",")); tag(BOARD_BOX, `x${FESTIVAL.orderMult}`);
  const a = state.festival.left > FESTIVAL.duration - 5 ? 1 : 0; // açılış başlığı: ilk 5 sn
  if (a) { ctx.font = "12px monospace"; ctx.textAlign = "center"; const txt = "HASAT FESTİVALİ"; ctx.fillStyle = "rgba(20,12,6,0.8)"; ctx.fillRect(PLAY.w / 2 - 66, 105, 132, 16); ctx.fillStyle = "#ffe082"; ctx.fillText(txt, PLAY.w / 2, 117); ctx.textAlign = "left"; }
}
function draw() {
  A11Y.big = !!state.settings.bigText; A11Y.contrast = !!state.settings.contrast;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const season = currentSeason(state);
  const seasonCol = SEASONS.indexOf(season);
  if (drawBackground(seasonCol, season)) { /* önbellekten çizildi */ }
  else if (ready(images.seasons)) {
    for (let y = 0; y < canvas.height; y += ART)
      for (let x = 0; x < canvas.width; x += ART) ctx.drawImage(images.seasons, seasonCol * ART, 0, ART, ART, x, y, ART, ART);
  } else if (ready(images.tiles)) {
    for (let y = 0; y < canvas.height; y += ART)
      for (let x = 0; x < canvas.width; x += ART) ctx.drawImage(images.tiles, ART, 0, ART, ART, x, y, ART, ART);
  }
  ctx.fillStyle = "#fff";
  ctx.font = "16px monospace";
  const textColor = season.id === "winter" ? "#1d2b36" : "#fff"; // kar zemininde koyu yazı
  ctx.fillStyle = textColor;
  const wideHud = LAYOUT.mode === "wide";
  if (wideHud) { // para sayacı sağ üstte, mevsim kutusunun altında; sol üstte yalnız yetenek puanı
    ctx.fillStyle = "rgba(20,12,6,0.6)"; ctx.fillRect(MONEY_BOX.x, MONEY_BOX.y, MONEY_BOX.w, MONEY_BOX.h);
    drawIconSized("coin", MONEY_BOX.x + 2, MONEY_BOX.y, 16);
    ctx.fillStyle = textColor === "#fff" ? "#ffe082" : "#fff"; ctx.font = "12px monospace"; ctx.textAlign = "right";
    ctx.fillText(formatNumber(state.money), MONEY_BOX.x + MONEY_BOX.w - 5, MONEY_BOX.y + 12, MONEY_BOX.w - 24); ctx.textAlign = "left";
    ctx.fillStyle = textColor; ctx.font = "9px monospace";
    drawIcon("star", 6, 3);
    ctx.fillText("Yetenek puanı: " + state.skillPoints, 26, 15);
  } else {
    drawIcon("coin", 6, 3);
    ctx.fillText(formatNumber(state.money), 26, 16);
    ctx.font = "9px monospace";
    drawIcon("star", 6, 18);
    ctx.fillText("Puan: " + state.skillPoints, 26, 30);
  }
  ctx.font = "10px monospace";
  ctx.fillStyle = "rgba(0,0,0,0.5)";
  const sb = HUD.season;
  ctx.fillRect(sb.x, sb.y, sb.w, sb.h);
  drawIcon(season.id, sb.x + 3, sb.y + 2);
  ctx.fillStyle = "#000"; ctx.fillRect(sb.x + 22, sb.y + 15, sb.w - 38, 6);
  ctx.fillStyle = season.color; ctx.globalAlpha = 0.9;
  ctx.fillRect(sb.x + 23, sb.y + 16, (sb.w - 40) * seasonProgress(state), 4);
  ctx.globalAlpha = 1;
  ctx.fillStyle = "#fff";
  ctx.fillText(season.name, sb.x + 24, sb.y + 11);
  // sonraki mevsime geri sayım ("Yaz'a 0:42"): çubuğun altında kendi satırında
  const nextS = SEASONS[(SEASONS.indexOf(season) + 1) % SEASONS.length], left = Math.ceil((1 - seasonProgress(state)) * CONFIG.seasonSeconds);
  ctx.font = "8px monospace"; ctx.fillStyle = "#e8e0c8";
  ctx.fillText(`${SEASON_TO[nextS.id]} ${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`, sb.x + 24, sb.y + 29);
  ctx.font = "10px monospace";

  state.plots.forEach((plot, i) => {
    const r = plotRect(state, i);
    if (ready(images.seasons)) ctx.drawImage(images.seasons, seasonCol * ART, ART, ART, ART, r.x, r.y, r.w, r.h);
    else if (ready(images.tiles)) ctx.drawImage(images.tiles, 0, 0, ART, ART, r.x, r.y, r.w, r.h);
    else { ctx.fillStyle = "#8b5a2b"; ctx.fillRect(r.x, r.y, r.w, r.h); }
    drawGreenhouse(r);
    if (!plot) { drawPlotHint(r, plantBlockReason(state, i) ? 0.35 : 0.8); return; }
    const p = plotProgress(plot);
    if (ready(images.crops) && spriteRow(plot.crop) < images.crops.naturalHeight / ART) { // görseli olmayan (yeni) ürün renkli kareyle çizilir
      const frame = p >= 1 ? 3 : Math.min(Math.floor(p * 3), 2);
      drawCropField(frame, spriteRow(plot.crop), r);
    } else {
      ctx.fillStyle = cropInfo(plot.crop).color;
      const s = p >= 1 ? 32 : 6 + p * 20;
      ctx.fillRect(r.x + (r.w - s) / 2, r.y + (r.h - s) / 2, s, s);
    }
    if (p < 1) {
      ctx.fillStyle = "#000";
      const bh = r.h > 40 ? 4 : 3;
      ctx.fillRect(r.x + 3, r.y + r.h - bh - 3, r.w - 6, bh);
      ctx.fillStyle = "#7CFC00";
      ctx.fillRect(r.x + 3, r.y + r.h - bh - 3, (r.w - 6) * p, bh);
    }
  });
  drawLots(season, seasonCol);
  const wx = weatherNow();
  state.plots.forEach((plot, i) => { const r = plotRect(state, i); if (wx && (wx.type === "drought" || wx.type === "frost")) drawWeatherPlot(r, wx.type); });
  state.plots.forEach((plot, i) => { if (plot && plotProgress(plot) >= 1) drawRipeGlow(plotRect(state, i)); }); // olgun çerçevesi en üstte: sera ve hava katmanı örtmez

  if (wx) drawWeatherOverlay(wx.type);
  drawWorld(seasonCol);
  drawHens();
  drawCows();
  drawHelpers();
  drawAmbient(season);
  drawFestivalWorld();
  drawPlayer();

  drawSeasonFx(season);
  drawHudBadges(textColor);
  drawFestivalHud();
  if (UI.panelBack) { ctx.fillStyle = "rgba(20,12,6,0.6)"; ctx.fillRect(0, UI.panelBack.y, canvas.width, canvas.height - UI.panelBack.y); }
  drawHotbar();
  drawInventoryGrid();

  const D = UI.depo;
  if (!invSel) { // seçili ürün yokken depo özeti; seçiliyse Sat / Sakla düğmeleri
    ctx.fillStyle = "rgba(0,0,0,0.5)";
    ctx.fillRect(D.x, D.y, D.w, D.h);
    ctx.fillStyle = "#fff";
    const held = Object.values(state.inventory).reduce((a, b) => a + b, 0);
    ctx.font = "9px monospace";
    ctx.fillText(`Depo: ${formatNumber(held)} ürün`, D.x + 3, D.y + 9);
    ctx.fillText(`Değer: ${formatNumber(inventoryValue(state))}`, D.x + 3, D.y + 18);
    const full = carryCount(state) >= carryCap(state);
    if (ready(images.ui)) ctx.drawImage(images.ui, UI_ICONS.indexOf("bag") * ART, 0, ART, ART, D.x + 3, D.y + 20, 10, 10);
    ctx.fillStyle = full ? "#ff8a80" : "#fff";
    ctx.fillText(`Çanta: ${carryCount(state)}/${carryCap(state)}`, D.x + 16, D.y + 28);
  } else drawInvActions();
  ctx.font = "10px monospace";
  ctx.font = UI.menuFont;
  MENU_BTNS.forEach((mb) => {
    ctx.fillStyle = "#6a3fa0";
    ctx.fillRect(mb.x, mb.y, mb.w, mb.h);
    if (mb.w < 40) { drawIconSized(mb.icon, mb.x + (mb.w - 14) / 2, mb.y + (mb.h - 14) / 2, 14); return; } // geniş düzende yalnız simge (ipucunda ad)
    if (ready(images.ui)) ctx.drawImage(images.ui, UI_ICONS.indexOf(mb.icon) * ART, 0, ART, ART, mb.x + 2, mb.y + (mb.h - 10) / 2, 10, 10);
    ctx.fillStyle = "#fff";
    ctx.fillText(mb.name, mb.x + 14, mb.y + mb.h / 2 + 3, mb.w - 16);
  });
  ctx.font = "10px monospace";
  ctx.fillStyle = "#b8860b";
  ctx.fillRect(SELL_BTN.x, SELL_BTN.y, SELL_BTN.w, SELL_BTN.h);
  ctx.fillStyle = "#fff";
  drawIconSized("bag", SELL_BTN.x + 2, SELL_BTN.y + (SELL_BTN.h - 16) / 2, 16);
  ctx.font = "9px monospace";
  ctx.fillText("Hepsini sat", SELL_BTN.x + 21, SELL_BTN.y + SELL_BTN.h / 2 + 3, SELL_BTN.w - 22);
  ctx.font = "10px monospace";
  ctx.fillStyle = achOpen ? "#2e7d32" : "#8a5a2b";
  ctx.fillRect(ACH_BTN.x, ACH_BTN.y, ACH_BTN.w, ACH_BTN.h);
  drawIconSized("trophy", ACH_BTN.x + 3, ACH_BTN.y + (ACH_BTN.h - 12) / 2, 12);
  ctx.fillStyle = "#fff"; ctx.fillText("B", ACH_BTN.x + 21, ACH_BTN.y + ACH_BTN.h / 2 + 3);
  MENU_BTNS.forEach((mb) => drawBadge(mb, badgeForTab(mb.tab)));
  drawBadge(ACH_BTN, achNewCount());
  const fc = farmerCost(state), ec = expansionCost(state);
  ctx.fillStyle = state.money >= fc ? "#2e7d32" : "#444";
  ctx.fillRect(FARMER_BTN.x, FARMER_BTN.y, FARMER_BTN.w, FARMER_BTN.h);
  ctx.fillStyle = state.money >= ec ? "#2e7d32" : "#444";
  ctx.fillRect(EXPAND_BTN.x, EXPAND_BTN.y, EXPAND_BTN.w, EXPAND_BTN.h);
  ctx.fillStyle = "#fff";
  ctx.font = "9px monospace";
  drawIcon("farmer", FARMER_BTN.x + 2, FARMER_BTN.y + (FARMER_BTN.h - 16) / 2);
  ctx.fillText(`Çiftçi ${formatNumber(fc)} x${state.farmers}`, FARMER_BTN.x + 20, FARMER_BTN.y + FARMER_BTN.h / 2 + 4);
  ctx.fillText(ec === Infinity ? "Tarla: maks" : `+Tarla ${formatNumber(ec)}`, EXPAND_BTN.x + 4, EXPAND_BTN.y + EXPAND_BTN.h / 2 + 4);
  const ready_n = orderReadyCount();
  ctx.fillStyle = ordOpen ? "#2e7d32" : ready_n ? "#8a5a1b" : "#444";
  ctx.fillRect(ORDER_BTN.x, ORDER_BTN.y, ORDER_BTN.w, ORDER_BTN.h);
  ctx.fillStyle = "#fff";
  drawIconSized("orders", ORDER_BTN.x + 2, ORDER_BTN.y + (ORDER_BTN.h - 16) / 2, 16);
  ctx.fillText("Sipariş", ORDER_BTN.x + 20, ORDER_BTN.y + ORDER_BTN.h / 2 + 4, ORDER_BTN.w - 22);
  drawBadge(ORDER_BTN, ready_n);
  if (wideHud) { drawBadge(BOARD_BOX, ready_n); const sc = inventoryValue(state); if (sc > 0) { ctx.font = "8px monospace"; ctx.textAlign = "center"; ctx.fillStyle = "rgba(20,12,6,0.8)"; ctx.fillRect(STALL_BOX.x - 2, STALL_BOX.y + STALL_BOX.h, STALL_BOX.w + 4, 10); ctx.fillStyle = "#ffe082"; ctx.fillText(formatNumber(sc), STALL_BOX.x + STALL_BOX.w / 2, STALL_BOX.y + STALL_BOX.h + 8, STALL_BOX.w); ctx.textAlign = "left"; } }
  if (selOpen) drawSelector(); // seçici penceresi düğmelerin üstünde
  ctx.font = "10px monospace";
  pumpNotices();
  if (noticeActive()) {
    ctx.font = "9px monospace";
    const wide = LAYOUT.mode === "wide", nw = wide ? 232 : canvas.width - 12;
    let lines = [notice.text];
    if (wide) { // geniş düzende rehber çubuğunun yerinde, en çok 2 satır; rehber ve uyku deposu çipi bu sürede gizlenir
      const words = notice.text.split(" "); lines = [""];
      for (const w of words) { const cand = lines[lines.length - 1] ? lines[lines.length - 1] + " " + w : w; if (ctx.measureText(cand).width <= nw - 8 || !lines[lines.length - 1]) lines[lines.length - 1] = cand; else lines.push(w); }
      if (lines.length > 2) { lines = lines.slice(0, 2); while (lines[1].length > 4 && ctx.measureText(lines[1] + "…").width > nw - 8) lines[1] = lines[1].slice(0, -1); lines[1] += "…"; }
    } else { let nt = lines[0]; while (nt.length > 4 && ctx.measureText(nt).width > nw) nt = nt.slice(0, -2).replace(/[,\s]+$/, "") + "…"; lines = [nt]; }
    const ny = wide ? HUD.goal.y : canvas.height - 14, nh = wide ? 4 + lines.length * 10 : 14, nx = wide ? HUD.goal.x : 0, bw = wide ? nw : canvas.width;
    ctx.fillStyle = "rgba(0,0,0,0.75)"; ctx.fillRect(nx, ny, bw, nh);
    ctx.fillStyle = "#ffd54f";
    lines.forEach((ln, i) => ctx.fillText(ln, nx + (wide ? 4 : 6), ny + 10 + i * 10));
  } else if (UI.hint) {
    ctx.fillStyle = "rgba(0,0,0,0.5)";
    ctx.fillRect(0, canvas.height - 14, canvas.width, 14);
    ctx.fillStyle = "#fff";
    ctx.font = "9px monospace";
    const hintText = UI.hint;
    ctx.fillText(hintText, 6, canvas.height - 6, canvas.width - 12); // maxWidth: taşarsa sıkıştırır
  }
  if (overlay.open) drawOverlay();
}

// Sera: seviyeye göre tarla üstünde cam (1 açık cam, 2 çerçeve ve parlama, 3 altın köşeler)
function drawGreenhouse(r) { // yalnızca soluk cam rengi ve köşe parıltıları; çizgi yok (olgun çerçevesi okunur kalsın)
  const lv = state.greenhouse || 0;
  if (!lv) return;
  ctx.fillStyle = `rgba(170, 225, 255, ${0.06 + 0.03 * lv})`; ctx.fillRect(r.x, r.y, r.w, r.h);
  ctx.fillStyle = lv >= 3 ? "#ffc107" : "rgba(255,255,255,0.6)";
  const n = 2 + lv; // köşe kolu uzunluğu seviyeyle büyür
  for (const [cx, cy, sx, sy] of [[r.x, r.y, 1, 1], [r.x + r.w - 1, r.y, -1, 1], [r.x, r.y + r.h - 1, 1, -1], [r.x + r.w - 1, r.y + r.h - 1, -1, -1]]) {
    ctx.fillRect(sx > 0 ? cx : cx - n + 1, cy, n, 1); ctx.fillRect(cx, sy > 0 ? cy : cy - n + 1, 1, n);
  }
}

// Hava olayları (state.weather = { type: "rain" | "drought" | "frost", left }): tarla üstü katman, parçacık ve üst rozet
function weatherNow() {
  const w = state.weather;
  const type = w && (w.type || w.id);
  return type === "rain" || type === "drought" || type === "frost" ? { type, left: w.left ?? w.remaining ?? 0 } : null;
}
const WEATHER_NAMES = { rain: "Yağmur", drought: "Kuraklık", frost: "Don" };
function drawWeatherPlot(r, type) { // tarla başına küçük katman (toprak soluklaşır / buz kenar)
  if (type === "drought") {
    ctx.fillStyle = "rgba(235, 205, 140, 0.32)"; ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.fillStyle = "rgba(60, 35, 15, 0.55)";
    for (const [x, y] of [[4, 6], [5, 7], [6, 8], [7, 9], [8, 8], [9, 7], [10, 6], [12, 11], [13, 12], [14, 13], [13, 14]]) ctx.fillRect(r.x + x * (r.w / 16), r.y + y * (r.h / 16), 2, 2); // çatlaklar
  } else if (type === "frost") {
    ctx.fillStyle = "rgba(150, 200, 235, 0.22)"; ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.fillStyle = "#d8f0ff";
    ctx.fillRect(r.x, r.y, r.w, 1); ctx.fillRect(r.x, r.y + r.h - 1, r.w, 1); ctx.fillRect(r.x, r.y, 1, r.h); ctx.fillRect(r.x + r.w - 1, r.y, 1, r.h);
    ctx.fillStyle = "#fff"; for (const [x, y] of [[3, 3], [r.w - 6, 3], [3, r.h - 6], [r.w - 6, r.h - 6]]) { ctx.fillRect(r.x + x - 1, r.y + y, 3, 1); ctx.fillRect(r.x + x, r.y + y - 1, 1, 3); } // buz kristalleri
  }
}
function drawWeatherOverlay(type) { // oyun alanı üstü: yağmur çizgileri, kuraklıkta sıcaklık, donda kar tozu
  const t = Date.now() / 1000, W = PLAY.w, H = PLAY.h;
  if (type === "rain") {
    ctx.fillStyle = "rgba(30, 60, 110, 0.14)"; ctx.fillRect(PLAY.x, PLAY.y, W, H);
    ctx.fillStyle = "rgba(190, 225, 255, 0.75)";
    for (let k = 0; k < 46; k++) { const x = (k * 53) % W, y = (k * 37 + t * 150) % H; ctx.fillRect(PLAY.x + x, PLAY.y + y, 1, 5); }
  } else if (type === "drought") {
    ctx.fillStyle = `rgba(255, 190, 60, ${0.08 + 0.04 * Math.sin(t * 2)})`; ctx.fillRect(PLAY.x, PLAY.y, W, H);
  } else if (type === "frost") {
    ctx.fillStyle = "rgba(140, 190, 235, 0.14)"; ctx.fillRect(PLAY.x, PLAY.y, W, H);
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    for (let k = 0; k < 24; k++) { const x = (k * 71 + Math.sin(t + k) * 6 + W) % W, y = (k * 41 + t * 22) % H; ctx.fillRect(PLAY.x + x, PLAY.y + y, 2, 2); }
  }
}
function drawHudBadges(textColor) { // üst: hava rozeti, sera seviyesi, Altın Tohum
  const sb = HUD.season, w = weatherNow(), tall = LAYOUT.mode === "tall";
  if (w) { // geniş düzende ad + süre, dikeyde yalnızca simge + süre
    const bx = tall ? 94 : 130, by = tall ? 4 : 3, bw = tall ? 54 : 76;
    ctx.fillStyle = "rgba(20,12,6,0.75)"; ctx.fillRect(bx, by, bw, 14);
    drawIconSized(w.type, bx + 2, by + 1, 12);
    ctx.font = "9px monospace"; ctx.fillStyle = "#fff"; ctx.fillText(tall ? `${Math.ceil(w.left)} sn` : `${WEATHER_NAMES[w.type]} ${Math.ceil(w.left)}s`, bx + 17, by + 10, bw - 19);
  }
  if (state.greenhouse > 0) { // sera simgesi ve seviye çubuğu, sezon kutusunun sağ üst köşesi
    drawIconSized("greenhouse", sb.x + sb.w - 15, sb.y + 2, 12);
    ctx.fillStyle = "#ffc107"; for (let k = 0; k < state.greenhouse; k++) ctx.fillRect(sb.x + sb.w - 15 + k * 4, sb.y + 15, 3, 2);
  }
  if (state.prestige && state.prestige.seeds > 0) { // Altın Tohum sayısı, sera simgesinin solunda
    drawIconSized("seed", sb.x + sb.w - 44, sb.y + 2, 11);
    ctx.font = "9px monospace"; ctx.fillStyle = "#ffd54f"; ctx.fillText(String(state.prestige.seeds), sb.x + sb.w - 31, sb.y + 11);
  }
}

// İpuçları: simgelerin üstüne gelince (fare) ya da uzun basınca (dokunmatik) kısa açıklama
const hintTouch = { until: 0 };
function hintAreas() {
  const sb = HUD.season, tall = LAYOUT.mode === "tall", w = weatherNow(), out = [];
  if (overlay.open && !tall) OV_TABS.forEach((n, t) => out.push({ ...ovTabRect(t), text: n })); // T40: simgeyle gösterilen sekmelerin adı
  if (!overlay.open) {
    if (!tall) out.push({ ...BOARD_BOX, text: "Sipariş panosu (O): teslim edilecek siparişler" }, { ...STALL_BOX, text: "Tezgâh (X): satılabilir her şeyi sat" });
    { const t1 = feedGaugeText(COOP_BOX, state.hens, COOP.feed, COOP.feedReserve, "Tavuk"), t2 = state.barn ? feedGaugeText(BARN_BOX, state.cows, BARN.feed, BARN.feedReserve, "İnek") : null; if (t1) out.push(t1); if (t2) out.push(t2); }
    if (state.festival) out.push({ x: tall ? 94 : 130, y: tall ? 4 : 3, w: tall ? 54 : 76, h: 14, text: `Hasat Festivali: satış x${FESTIVAL.sellMult}, sipariş x${FESTIVAL.orderMult}, Altın Başak x${FESTIVAL.goldenRate}` });
    { const qc = questChipRect(); if (qc) out.push({ ...qc, text: questHint() }); }
    out.push({ ...gearBtn(), text: "Ayarlar: ses, yazı boyutu, kontrast, renk körü yardımı" });
    out.push({ ...soundBtn(), text: `Ses ${state.settings.sound ? "açık" : "kapalı"} (N)` });
    const oc = offlineChipRect(); if (oc) out.push({ ...oc, text: offlineHint() });
    const ml = marketLabelRect(); if (ml) out.push({ ...ml, text: `Pazar: ${itemInfo(ml.id).name} ${ml.up ? "talebi yüksek, satış fiyatı" : "talebi düşük, satış fiyatı"} ${ml.text.split(" ").pop()}` });
    if (w) { const bx = tall ? 94 : 130, by = tall ? 4 : 3; out.push({ x: bx, y: by, w: tall ? 54 : 76, h: 14, text: `${WEATHER_NAMES[w.type]}: ürünler x${WEATHER.types[w.type].mult} hızda büyür, ${Math.ceil(w.left)} sn` }); }
    if (state.greenhouse > 0) out.push({ x: sb.x + sb.w - 15, y: sb.y + 1, w: 14, h: 16, text: `Sera sv${state.greenhouse}: mevsim cezası azalır` });
    if (state.prestige && state.prestige.seeds > 0) out.push({ x: sb.x + sb.w - 45, y: sb.y + 1, w: 30, h: 14, text: `Altın Tohum ${state.prestige.seeds}: gelir +%${Math.round((prestigeMult(state) - 1) * 100)}` });
    out.push({ x: sb.x, y: sb.y, w: sb.w - 46, h: sb.h, text: "Mevsim ürün büyümesini değiştirir" });
  }
  return out;
}
function drawTooltip() {
  const active = Date.now() < hintTouch.until || mouse.x >= 0;
  if (!active) return;
  const a = hintAreas().find((r) => hit(r, mouse.x, mouse.y));
  if (!a) return;
  ctx.font = "8px monospace";
  const tw = Math.ceil(ctx.measureText(a.text).width) + 8, x = clamp(a.x + a.w / 2 - tw / 2, 2, canvas.width - tw - 2), y = a.y + a.h + 3;
  ctx.fillStyle = "rgba(10,6,2,0.92)"; ctx.fillRect(x, y, tw, 13);
  ctx.strokeStyle = "#ffd54f"; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, tw - 1, 12);
  ctx.fillStyle = "#fff"; ctx.fillText(a.text, x + 4, y + 9);
}

// Ortam animasyonları (T33): zamandan hesaplanır, durum tutmaz; gölet halkaları, baca dumanı, mevsim uçuşanları, bulut gölgesi.
// Kullanıcı sistemde "hareketi azalt" seçtiyse hiçbiri çizilmez. Hepsi birkaç fillRect/strokeRect: kare başına <1 ms.
const REDUCE_MOTION = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
function drawAmbient(season) {
  if (REDUCE_MOTION) return;
  const t = Date.now() / 1000, W = LAYOUT.mode === "wide" ? PANEL_X : canvas.width;
  ctx.save();
  ctx.beginPath(); ctx.rect(0, PLAY.y, W, PLAY.h + 14); ctx.clip();
  // bulut gölgesi: oyun alanında yavaşça süzülen yumuşak koyu leke
  const cx = ((t * 6) % (W + 120)) - 80;
  ctx.fillStyle = "rgba(0,0,40,0.03)"; ctx.fillRect(cx, PLAY.y + 30, 70, 26); ctx.fillRect(cx + 6, PLAY.y + 26, 58, 34); ctx.fillRect(cx + 14, PLAY.y + 22, 42, 42);
  // gölet halkaları (kışın buz: yok)
  if (season.id !== "winter") for (let k = 0; k < 2; k++) {
    const ph = ((t * 0.35 + k * 0.5) % 1), w = 6 + ph * 30, h = Math.max(2, w / 3), px = POND.x + 22 + k * 22, py = POND.y + 14 + k * 4;
    ctx.strokeStyle = `rgba(255,255,255,${(0.5 * (1 - ph)).toFixed(2)})`; ctx.lineWidth = 1; ctx.strokeRect(Math.round(px - w / 2) + 0.5, Math.round(py - h / 2) + 0.5, Math.round(w), Math.round(h));
  }
  // baca dumanı: depo ve kümes
  for (const [bx, by] of [[DEPO.x + 33, DEPO.y + 3], [COOP_BOX.x + 31, COOP_BOX.y + 7]]) for (let k = 0; k < 3; k++) {
    const ph = ((t * 0.3 + k / 3 + bx * 0.01) % 1), sz = 2 + Math.floor(ph * 3);
    ctx.fillStyle = `rgba(235,235,235,${(0.55 * (1 - ph)).toFixed(2)})`; ctx.fillRect(Math.round(bx + Math.sin(t + k * 2) * 2 + ph * 4), Math.round(by - ph * 16), sz, sz);
  }
  // mevsim uçuşanları: bahar/yaz kelebek, sonbahar yaprak, kış kar tanesi
  if (season.id === "spring" || season.id === "summer") for (let k = 0; k < 2; k++) {
    const x = 20 + ((Math.sin(t * 0.4 + k * 3) + 1) / 2) * 150, y = PLAY.y + 50 + ((Math.sin(t * 0.55 + k * 1.7) + 1) / 2) * 120 + Math.sin(t * 6 + k) * 3, flap = Math.floor(t * 8 + k) % 2;
    ctx.fillStyle = k ? "#ffd54f" : "#ff8fb3"; ctx.fillRect(Math.round(x), Math.round(y), 2, 2);
    ctx.fillRect(Math.round(x) - 2, Math.round(y) - flap, 2, 2 + flap); ctx.fillRect(Math.round(x) + 2, Math.round(y) - flap, 2, 2 + flap);
  } else for (let k = 0; k < 4; k++) {
    const ph = ((t * (season.id === "autumn" ? 0.08 : 0.06) + k * 0.25) % 1), x = 12 + (k * 53) % 170 + Math.sin(t * 1.3 + k * 2) * 8, y = PLAY.y + ph * (PLAY.h + 10);
    ctx.fillStyle = season.id === "autumn" ? (k % 2 ? "#e67e22" : "#c9501c") : "#ffffff"; ctx.fillRect(Math.round(x), Math.round(y), season.id === "autumn" ? 3 : 2, 2);
  }
  ctx.restore();
}

// Mevsim geçişi: 2 sn'lik parçacık yağmuru (bahar yaprak/çiçek, yaz parıltı, sonbahar yaprak, kış kar). Başta ve çevrimdışı dönüşte tetiklenmez.
const seasonFx = { id: null, until: 0, parts: [] };
const SEASON_FX_COLORS = { spring: ["#f6a5c0", "#ffd1e0", "#a2e08a"], summer: ["#ffe082", "#fff59d", "#ffc107"], autumn: ["#e67e22", "#c9501c", "#d0b560"], winter: ["#ffffff", "#f2f7fa", "#c5d8e6"] };
function drawSeasonFx(season) {
  const now = Date.now();
  if (seasonFx.id === null) seasonFx.id = season.id;
  else if (seasonFx.id !== season.id) {
    seasonFx.id = season.id; seasonFx.until = now + 2200;
    seasonFx.parts = Array.from({ length: 36 }, (_, k) => ({ x: (k * 29 + 7) % canvas.width, y: -((k * 13) % 60), vx: ((k % 5) - 2) * 6, vy: 50 + (k % 7) * 9, c: SEASON_FX_COLORS[season.id][k % 3], s: 2 + (k % 2) }));
    notify(`${season.name} başladı`, 2200);
  }
  if (now >= seasonFx.until) return;
  const t = 1 - (seasonFx.until - now) / 2200, fade = t > 0.75 ? 1 - (t - 0.75) * 4 : 1;
  ctx.save(); // yalnız oyun alanında: üst şerit (HUD) ve sağ panel parçacıksız kalır
  ctx.beginPath(); ctx.rect(0, PLAY.y, LAYOUT.mode === "wide" ? PANEL_X : canvas.width, PLAY.h + 14); ctx.clip();
  ctx.globalAlpha = fade * 0.75;
  for (const p of seasonFx.parts) {
    const dt = t * 2.2, x = p.x + p.vx * dt + Math.sin(dt * 4 + p.x) * 4, y = p.y + p.vy * dt;
    ctx.fillStyle = "#2b1d14"; ctx.fillRect(x - 1, y - 1, p.s + 2, p.s + 2);
    ctx.fillStyle = p.c; ctx.fillRect(x, y, p.s, p.s);
  }
  ctx.restore();
}

// Bildirim rozeti: sağ üst köşede koyu kenarlı kırmızı kutu + sayı
function drawBadge(rect, n) {
  if (!n) return;
  const txt = n > 99 ? "99+" : String(n), w = Math.max(9, txt.length * 5 + 4), x = Math.round(rect.x + rect.w - w + 3), y = Math.round(rect.y - 4);
  ctx.fillStyle = "#2b1d14"; ctx.fillRect(x - 1, y - 1, w + 2, 11);
  ctx.fillStyle = "#e53935"; ctx.fillRect(x, y, w, 9);
  ctx.fillStyle = "#ff8a80"; ctx.fillRect(x, y, w, 1);
  ctx.font = "7px monospace"; ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.fillText(txt, x + w / 2, y + 7); ctx.textAlign = "left";
}
const craftableCount = () => RECIPES.filter((rec) => canCraft(state, rec)).length;
const badgeForTab = (tab) => (tab === 0 ? craftableCount() : tab === 3 ? state.skillPoints : 0);
let achSeen = null; // son görülen başarım sayısı (oturumluk; açılışta mevcut kadarı "görülmüş" sayılır)
const achDone = () => ACHIEVEMENTS.filter((a) => state.achievements[a.id]).length;
function achNewCount() {
  if (achSeen === null) achSeen = achDone();
  if (achOpen) achSeen = achDone();
  return Math.max(0, achDone() - achSeen);
}

// Mevsim çarpanı rozeti: ↑ yeşil (>1), ↓ kırmızı (<1), = gri; sağa hizalı. big: dikey düzen (9 px yazı, 5 px üçgen)
function drawMultBadge(rx, ty, mult, font, big) {
  ctx.font = font;
  const txt = String(mult), w = Math.ceil(ctx.measureText(txt).width), tri = big ? 5 : 3, col = mult > 1 ? "#8bc34a" : mult < 1 ? "#ff8a65" : "#9a9a9a";
  const x = rx - w, cy = ty - (big ? 3 : 2);
  ctx.fillStyle = col; ctx.fillText(txt, x, ty);
  if (mult === 1) { ctx.fillRect(x - tri - 1, cy - 1, tri, 1); ctx.fillRect(x - tri - 1, cy + 1, tri, 1); return; }
  for (let k = 0; k < Math.ceil(tri / 2); k++) { const ww = mult > 1 ? 1 + 2 * k : tri - 2 * k; ctx.fillRect(x - tri - 1 + (tri - ww) / 2, cy - 2 + k, ww, 1); }
}

// Hotbar (Y4): altta 8 ekin yuvası + "daha fazla" yuvası (seçici penceresi). Tohum fiyatı yuva içinde, mevsim oku köşede.
// Yuva sırası 11 ekinin penceresidir (hbScroll); seçili ürün evrimleşmişse son yuvada görünür. Kısayol tuşları ürünün kendi tuşudur (1-9, 0, -).
function hotbarRects() {
  const tall = LAYOUT.mode === "tall", w = tall ? 28 : 24, h = tall ? 30 : 22, pitch = tall ? 30 : 25, x0 = tall ? 2 : 8, y = tall ? 258 : 250;
  return Array.from({ length: 9 }, (_, i) => ({ x: x0 + i * pitch, y, w, h }));
}
function hotbarEntries() {
  const base = SELECTABLE_CROPS.filter((id) => !cropInfo(id).evolved), idx = base.indexOf(state.selectedCrop);
  if (idx >= 0) { if (idx < hbScroll) hbScroll = idx; else if (idx >= hbScroll + 8) hbScroll = idx - 7; }
  hbScroll = clamp(hbScroll, 0, Math.max(0, base.length - 8));
  const list = base.slice(hbScroll, hbScroll + 8);
  if (idx < 0 && state.selectedCrop) list[7] = state.selectedCrop;
  return list;
}
function drawHotbar() {
  const rects = hotbarRects(), ids = hotbarEntries(), tall = LAYOUT.mode === "tall", season = currentSeason(state).id, sz = tall ? 16 : 14;
  ids.forEach((id, i) => {
    const r = rects[i], c = cropInfo(id), ok = canPlant(state, id) && canAffordSeedOrFree(id), sel = state.selectedCrop === id;
    const locked = !!c.plantSeasons && !c.plantSeasons.includes(season), mult = c.evolved ? 1 : c.seasonMult[season], key = SELECT_KEYS[SELECTABLE_CROPS.indexOf(id)] || "";
    ctx.fillStyle = sel ? "#2e7d32" : "#3b3b3b"; ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.strokeStyle = sel ? "#fff" : "#1d1d1d"; ctx.lineWidth = 1; ctx.strokeRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1);
    ctx.globalAlpha = ok ? 1 : 0.4;
    const row = spriteRow(id);
    if (ready(images.crops) && row < images.crops.naturalHeight / ART) ctx.drawImage(images.crops, 3 * ART, row * ART, ART, ART, r.x + (r.w - sz) / 2, r.y + 1, sz, sz);
    else { ctx.fillStyle = c.color; ctx.fillRect(r.x + 5, r.y + 3, r.w - 10, sz - 4); }
    ctx.font = tall ? "9px monospace" : "7px monospace"; ctx.textAlign = "center";
    const label = c.evolved ? "x" + formatNumber(state.inventory[id] || 0) : formatNumber(c.seedCost), ty = r.y + r.h - 2;
    ctx.fillStyle = "#2b1d14"; ctx.fillText(label, r.x + r.w / 2 + 1, ty + 1, r.w - 2);
    ctx.fillStyle = sel ? "#fff" : "#f3e3c0"; ctx.fillText(label, r.x + r.w / 2, ty, r.w - 2); ctx.textAlign = "left";
    ctx.globalAlpha = 1;
    if (!locked && mult !== 1) { const up = mult > 1, tx = r.x + r.w - 6, tyy = r.y + 3, t = tall ? 4 : 3; ctx.fillStyle = up ? "#8bc34a" : "#ff8a65"; for (let k = 0; k < t; k++) { const ww = up ? 1 + 2 * k : 2 * t - 1 - 2 * k; ctx.fillRect(tx + t - 1 - (ww - 1) / 2, tyy + k, ww, 1); } }
    if (locked) drawIconSized("lock", r.x + r.w - 10, r.y + 1, 9);
    if (key && !tall) { ctx.font = "6px monospace"; ctx.fillStyle = "rgba(255,255,255,0.75)"; ctx.fillText(key, r.x + 2, r.y + 7); }
  });
  const m = rects[8];
  ctx.fillStyle = selOpen ? "#ffd54f" : "#3b3b3b"; ctx.fillRect(m.x, m.y, m.w, m.h);
  ctx.strokeStyle = "#1d1d1d"; ctx.strokeRect(m.x + 0.5, m.y + 0.5, m.w - 1, m.h - 1);
  ctx.fillStyle = selOpen ? "#2a1f0a" : "#ddd";
  for (let k = 0; k < 3; k++) ctx.fillRect(m.x + m.w / 2 - 5 + k * 4, m.y + m.h / 2 - 1, 2, 2);
}

// Envanter ızgarası (Y5, yalnız geniş düzen): depodaki ürünlerden 12 yuva; yuvaya basınca Sat / Sakla düğmeleri; fazlası "+N" yuvasıyla Depo penceresi
const invIds = () => { const ids = depoIds(); return ids.length > INV.cols * INV.rows ? ids.slice(0, INV.cols * INV.rows - 1) : ids; };
const invRects = () => Array.from({ length: INV.cols * INV.rows }, (_, i) => ({ x: INV.x + (i % INV.cols) * (INV.w + INV.gap), y: INV.y + Math.floor(i / INV.cols) * (INV.h + INV.gap), w: INV.w, h: INV.h }));
const invActionRects = () => ({ sell: { x: UI.depo.x + 2, y: UI.depo.y + 13, w: 58, h: 16 }, hold: { x: UI.depo.x + 62, y: UI.depo.y + 13, w: 58, h: 16 } });
function drawInventoryGrid() {
  ctx.fillStyle = "rgba(20,12,6,0.55)"; ctx.fillRect(INV.x - 2, INV.y - 2, INV.cols * (INV.w + INV.gap) + 2, INV.rows * (INV.h + INV.gap) + 2);
  const rects = invRects(), ids = invIds(), all = depoIds();
  if (invSel && !ids.includes(invSel)) invSel = null;
  rects.forEach((r, i) => {
    const id = ids[i], more = !id && i === rects.length - 1 && all.length > ids.length;
    ctx.fillStyle = id && state.hold[id] ? "#2c4a6b" : "#4d3a25"; ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.strokeStyle = id && id === invSel ? "#ffd54f" : "#2b1d14"; ctx.lineWidth = 1; ctx.strokeRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1);
    if (id) {
      drawItemIcon(id, r.x + (r.w - 14) / 2, r.y + 1, 14);
      ctx.font = "7px monospace"; ctx.textAlign = "right"; const n = formatNumber(state.inventory[id]);
      ctx.fillStyle = "#2b1d14"; ctx.fillText(n, r.x + r.w - 1, r.y + r.h - 1, r.w - 2); ctx.fillStyle = "#fff"; ctx.fillText(n, r.x + r.w - 2, r.y + r.h - 2, r.w - 2); ctx.textAlign = "left";
    } else if (more) { ctx.font = "8px monospace"; ctx.fillStyle = "#ffd54f"; ctx.textAlign = "center"; ctx.fillText("+" + (all.length - ids.length), r.x + r.w / 2, r.y + r.h / 2 + 3); ctx.textAlign = "left"; }
  });
}
function drawInvActions() {
  const D = UI.depo, a = invActionRects(), id = invSel;
  ctx.fillStyle = "rgba(0,0,0,0.5)"; ctx.fillRect(D.x, D.y, D.w, D.h);
  ctx.font = "9px monospace"; ctx.fillStyle = "#fff"; ctx.fillText(`${itemInfo(id).name} x${formatNumber(state.inventory[id] || 0)}`, D.x + 3, D.y + 9, D.w - 6);
  const can = (state.inventory[id] || 0) > feedReserved(state, id);
  ctx.fillStyle = can ? "#2e7d32" : "#444"; ctx.fillRect(a.sell.x, a.sell.y, a.sell.w, a.sell.h);
  ctx.fillStyle = state.hold[id] ? "#1f5f99" : "#6b5a40"; ctx.fillRect(a.hold.x, a.hold.y, a.hold.w, a.hold.h);
  ctx.fillStyle = can ? "#fff" : "#888"; ctx.textAlign = "center"; ctx.fillText("Sat", a.sell.x + a.sell.w / 2, a.sell.y + 11);
  ctx.fillStyle = "#fff"; ctx.fillText(state.hold[id] ? "SAKLI" : "Sakla", a.hold.x + a.hold.w / 2, a.hold.y + 11); ctx.textAlign = "left";
}

function drawSelector() {
  const entries = selectorEntries(), { rects, height } = selectorRects(entries), tall = LAYOUT.mode === "tall";
  const season = currentSeason(state).id, L = UI.list;
  ctx.fillStyle = "rgba(20,12,6,0.94)"; ctx.fillRect(L.x - 3, L.y - 3, L.w + 6, height + 6); // seçici penceresi
  ctx.strokeStyle = "#c9955a"; ctx.lineWidth = 1; ctx.strokeRect(L.x - 2.5, L.y - 2.5, L.w + 5, height + 5);
  ctx.font = tall ? "9px monospace" : "8px monospace";
  selectorTabs().forEach((t) => { // grup sekmeleri; seçili ürünün grubu başka sekmedeyse küçük nokta
    const on = selGroup === t.g;
    ctx.fillStyle = on ? "#ffd54f" : "#3b3b3b"; ctx.fillRect(t.x, t.y, t.w, t.h);
    ctx.fillStyle = on ? "#2a1f0a" : "#ddd";
    ctx.textAlign = "center"; ctx.fillText(t.name, t.x + t.w / 2, t.y + t.h / 2 + 3); ctx.textAlign = "left";
    if (!on && selGroupOf(state.selectedCrop) === t.g) { ctx.fillStyle = "#4caf50"; ctx.fillRect(t.x + t.w - 6, t.y + 2, 4, 4); }
  });
  entries.forEach((e, i) => {
    const b = rects[i];
    if (!b) return;
    const id = e.id, c = cropInfo(id), ok = canPlant(state, id) && canAffordSeedOrFree(id), row = spriteRow(id), key = SELECT_KEYS[SELECTABLE_CROPS.indexOf(id)] || "";
    const sel = state.selectedCrop === id, seasonLocked = !!c.plantSeasons && !c.plantSeasons.includes(season);
    ctx.fillStyle = sel ? "#2e7d32" : "#444";
    ctx.fillRect(b.x, b.y, b.w, b.h);
    if (sel) { ctx.strokeStyle = "#fff"; ctx.lineWidth = 1; ctx.strokeRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1); }
    ctx.globalAlpha = ok ? 1 : 0.4;
    const ty = b.y + b.h / 2 + 3, ix = b.x + (tall ? 2 : 7), mult = c.evolved ? 1 : c.seasonMult[season];
    if (!tall) { ctx.fillStyle = "rgba(255,255,255,0.8)"; ctx.font = "7px monospace"; ctx.fillText(key, b.x + 2, b.y + 8); } // kısayol rozeti
    if (ready(images.crops) && row < images.crops.naturalHeight / ART) ctx.drawImage(images.crops, 3 * ART, row * ART, ART, ART, ix, b.y + (b.h - (tall ? 16 : 14)) / 2, tall ? 16 : 14, tall ? 16 : 14);
    else { ctx.fillStyle = c.color; ctx.fillRect(ix + 2, b.y + 4, 9, b.h - 8); }
    ctx.fillStyle = "#fff"; ctx.font = tall ? "9px monospace" : "8px monospace";
    const lx = ix + (tall ? 18 : 15), room = b.x + b.w - lx - (tall ? 3 : 1);
    if (tall) {
      ctx.fillText(c.evolved ? c.name : `${c.name} ${formatNumber(c.seedCost)}`, lx, ty, room - 36);
      if (!seasonLocked && !c.evolved) drawMultBadge(b.x + b.w - 3, ty, mult, "9px monospace", true);
      else if (c.evolved) { ctx.textAlign = "right"; ctx.fillText("x" + formatNumber(state.inventory[id] || 0), b.x + b.w - 3, ty); ctx.textAlign = "left"; }
    } else {
      ctx.fillText(c.name, lx, b.y + 9, room);
      ctx.font = "7px monospace";
      if (c.evolved) { ctx.fillStyle = "#cdbb9a"; ctx.fillText("elde " + formatNumber(state.inventory[id] || 0), lx, b.y + 18, room - 22); drawMultBadge(b.x + b.w - 2, b.y + 18, Math.round(marketMult(state, id) * 10) / 10, "7px monospace", false); }
      else if (seasonLocked) { c.plantSeasons.forEach((sid, k) => drawIconSized(sid, lx + k * 9, b.y + 10, 8)); }
      else { ctx.fillStyle = "#cdbb9a"; ctx.fillText(formatNumber(c.seedCost), lx, b.y + 18); drawMultBadge(b.x + b.w - 2, b.y + 18, mult, "7px monospace", false); }
    }
    if (seasonLocked) { // mevsim dışı: kilit simgesi
      ctx.globalAlpha = 1;
      drawIconSized("lock", b.x + b.w - 11, b.y + (tall ? (b.h - 10) / 2 : 2), 10);
    }
    ctx.globalAlpha = 1;
  });
  if (!tall) { // alt şerit: seçili ürünün tohum fiyatı, mevsim çarpanı ya da elde sayısı
    const c = cropInfo(state.selectedCrop), y = L.y + height - SEL_STRIP + 1, locked = !!c.plantSeasons && !c.plantSeasons.includes(season);
    ctx.fillStyle = "rgba(0,0,0,0.55)"; ctx.fillRect(L.x, y, L.w, SEL_STRIP - 1);
    ctx.fillStyle = "#ffd54f"; ctx.font = "7px monospace";
    const txt = locked ? `${c.name}: yalnız ${c.plantSeasons.map((sid) => SEASON_NAME[sid] || sid).join("/")}` : c.evolved ? `${c.name}: elde ${formatNumber(state.inventory[state.selectedCrop] || 0)}` : `${c.name}: tohum ${formatNumber(c.seedCost)} · mevsim x${c.seasonMult[season]}`;
    ctx.fillText(txt, L.x + 3, y + 7, L.w - 6);
    const rows = Math.ceil(entries.length / 2);
    if (rows > UI.rowsVisible) { // kaydırma çubuğu
      const top = L.y + 13, h = UI.rowsVisible * SEL_ROW, bh = Math.max(8, h * UI.rowsVisible / rows);
      ctx.fillStyle = "rgba(0,0,0,0.6)"; ctx.fillRect(L.x + L.w - 4, top, 4, h - 1);
      ctx.fillStyle = "#ffd54f"; ctx.fillRect(L.x + L.w - 4, top + (h - 1 - bh) * cropScroll / (rows - UI.rowsVisible), 4, bh);
    }
  }
  ctx.font = "10px monospace";
}

function frame(now) {
  const dt = Math.max(0, Math.min((now - last) / 1000, 1)); // ilk karede now < last olabilir
  last = now;
  update(dt);
  stepFx(dt);
  draw();
  drawFx();
  requestAnimationFrame(frame);
}

// Yeniden doğuş: onay penceresinde kazanılacak tohum gösterilir
function rebirthUI() {
  if (!canRebirth(state)) { notify(`Yeniden doğuş için ${EXPANSION.maxPlots} tarla ve ${formatNumber(rebirthMinSold(state))} satış gerek (bu tur ${formatNumber(tourSold(state))})`, 3500); return; }
  const gain = rebirthGain(state);
  const msg = `Yeniden doğ: para, tarla, çiftçi, yardımcı, tavuk ve sera sıfırlanır.\nYetenekler, başarımlar ve koleksiyon kalır.\n+${gain} Altın Tohum (toplam ${state.prestige.seeds + gain}, gelir x${seedMult(state.prestige.seeds + gain).toFixed(2)}). Devam?`;
  if (!window.confirm(msg)) return;
  rebirth(state); saveGame(state); overlay.open = false; notify(`Yeniden doğdun! +${gain} Altın Tohum`, 3500);
}

// Kayıt yedeği: K metni panoya kopyalar (olmazsa kutuda gösterir), L yapıştırılan metni yükler
function exportSaveUI() {
  saveGame(state);
  const text = exportSave(state);
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(() => notify("Kayıt panoya kopyalandı", 2500), () => window.prompt("Kayıt metnini kopyala:", text));
  else window.prompt("Kayıt metnini kopyala:", text);
}

function importSaveUI() {
  const text = window.prompt("Yedek kayıt metnini yapıştır (mevcut kayıt değişir):");
  if (!text) return;
  const s = importSave(text);
  if (!s) { notify("Kayıt metni geçersiz, hiçbir şey değişmedi", 3500); return; }
  state = s; saveGame(state); overlay.open = false; notify("Kayıt yüklendi", 2500);
}

// Tuvali pencereye sığan en büyük tam sayı katında göster (küçük ekranda kesirli küçült)
function fitCanvas() {
  const fit = Math.min(window.innerWidth / canvas.width, window.innerHeight / canvas.height);
  const k = fit >= 1 && LAYOUT.mode === "wide" ? Math.floor(fit) : fit; // dikey düzende kesirli ölçek (dar ekranda sığsın)
  canvas.style.width = canvas.width * k + "px";
  canvas.style.height = canvas.height * k + "px";
  fontFloor = LAYOUT.mode === "tall" ? Math.ceil(11 / k) : 0;
}
window.addEventListener("resize", () => { const l = chooseLayout(); if (l !== LAYOUT.mode) applyLayout(l); else fitCanvas(); });
applyLayout(chooseLayout());

// Dokunmatik uyum: düğmelerin tıklama alanı ekranda en az 44 CSS px olur (görünüm değişmez); komşu düğmeler arasında en yakın seçilir
function pickButton(list, x, y) {
  const k = canvas.getBoundingClientRect().width / canvas.width; // 1 mantıksal px = k CSS px
  let best = null, bd = Infinity;
  for (const b of list) {
    const ex = Math.max(0, (44 / k - b.w) / 2), ey = Math.max(0, (44 / k - b.h) / 2);
    if (x < b.x - ex || x >= b.x + b.w + ex || y < b.y - ey || y >= b.y + b.h + ey) continue;
    const d = distToRect(x, y, b);
    if (d < bd) { bd = d; best = b; }
  }
  return best;
}
// Ana ekranın tıklanabilir görünür dikdörtgenleri (dokunmatik denetimi için; hit alanı pickButton ile 44 CSS px'e genişler)
function mainTargets() {
  const out = [], hb = hotbarRects();
  hotbarEntries().forEach((id, i) => out.push({ name: "hotbar " + id, rect: hb[i] }));
  out.push({ name: "hotbar daha fazla", rect: hb[8] });
  { const ir = invRects(), ids = invIds(); ir.forEach((r, i) => { if (ids[i]) out.push({ name: "envanter " + ids[i], rect: r }); }); }
  if (selOpen) {
    const e = selectorEntries(), { rects } = selectorRects(e);
    selectorTabs().forEach((t) => out.push({ name: "seçici " + t.name, rect: t }));
    e.forEach((x, i) => { if (rects[i]) out.push({ name: "ürün " + x.id, rect: rects[i] }); });
  }
  if (LAYOUT.mode === "wide") out.push({ name: "sipariş panosu", rect: BOARD_BOX }, { name: "tezgâh", rect: STALL_BOX });
  { const lot = nextLot(); if (lot) out.push({ name: "arsa", rect: lot }); }
  MENU_BTNS.forEach((mb) => out.push({ name: "menü " + mb.name, rect: mb }));
  out.push({ name: "ayarlar", rect: gearBtn() });
  { const qc = questChipRect(); if (qc) out.push({ name: "görev rozeti", rect: qc }); }
  if (setOpen) { SET_ROWS.forEach((r, i) => out.push({ name: "ayar " + r.name, rect: setRowRect(i) })); out.push({ name: "ayar kapat", rect: SET_CLOSE() }); }
  out.push({ name: "hepsini sat", rect: SELL_BTN }, { name: "başarım", rect: ACH_BTN }, { name: "çiftçi al", rect: FARMER_BTN }, { name: "tarla al", rect: EXPAND_BTN }, { name: "sipariş", rect: ORDER_BTN }, { name: "ses", rect: soundBtn() });
  return out;
}
const mouse = { x: -1, y: -1 }; // mantıksal tuval koordinatı (gezinme ipuçları için)
canvas.addEventListener("mousemove", (e) => {
  const b = canvas.getBoundingClientRect();
  mouse.x = (e.clientX - b.left) * canvas.width / b.width; mouse.y = (e.clientY - b.top) * canvas.height / b.height;
});
canvas.addEventListener("wheel", (e) => {
  const d = e.deltaY > 0 ? 1 : -1;
  if (!overlay.open && selOpen && LAYOUT.mode === "wide" && mouse.x >= UI.list.x && mouse.y >= UI.list.y && mouse.y < UI.list.y + 13 + UI.rowsVisible * SEL_ROW) { cropScroll += d; e.preventDefault(); return; }
  if (!overlay.open && mouse.y >= hotbarRects()[0].y - 2 && mouse.x < hotbarRects()[8].x + hotbarRects()[8].w) { hbScroll += d; e.preventDefault(); return; }
  if (overlay.open && overlayScrolls()) { scrollOverlay(d); e.preventDefault(); }
}, { passive: false });
// dokunmatik: Depo listesini parmakla yukarı/aşağı sürükle
let touchY = null;
let pressTimer = 0;
canvas.addEventListener("touchstart", (e) => {
  touchY = e.touches[0].clientY;
  { const p = canvasXY(e.touches[0].clientX, e.touches[0].clientY); dragStart(p.x, p.y); }
  const b = canvas.getBoundingClientRect(), tx = (e.touches[0].clientX - b.left) * canvas.width / b.width, ty = (e.touches[0].clientY - b.top) * canvas.height / b.height;
  clearTimeout(pressTimer);
  pressTimer = setTimeout(() => { if (hintAreas().some((r) => hit(r, tx, ty))) { mouse.x = tx; mouse.y = ty; hintTouch.until = Date.now() + 2500; } }, 450); // uzun basış: ipucu
}, { passive: true });
canvas.addEventListener("touchend", () => { clearTimeout(pressTimer); dragEnd(); }, { passive: true });
canvas.addEventListener("touchcancel", dragEnd, { passive: true });
canvas.addEventListener("touchmove", (e) => {
  if (drag.down) { const p = canvasXY(e.touches[0].clientX, e.touches[0].clientY); dragMove(p.x, p.y); if (drag.on) { e.preventDefault(); clearTimeout(pressTimer); return; } }
  if (!overlay.open || !overlayScrolls() || touchY === null) return;
  const dy = e.touches[0].clientY - touchY, step = overlayScrollStep() * canvas.getBoundingClientRect().height / canvas.height;
  if (Math.abs(dy) >= step) { scrollOverlay(dy < 0 ? 1 : -1); touchY = e.touches[0].clientY; }
  e.preventDefault();
}, { passive: false });

// K31: basılı sürükleme: üzerinden geçilen her tarlada tek eylem (olgunsa hasat çantaya, boşsa ekim). Menzil aranmaz; çanta dolunca durur.
// Tek tıklama davranışı aynı kalır: sürükleme başlamadıysa click olayı yürüme/eylem yapar.
const drag = { down: false, on: false, first: -1, visited: new Set(), stopped: false, warned: false, count: 0, suppress: false };
const dragBlocked = () => overlay.open || achOpen || ordOpen || setOpen;
function canvasXY(cx, cy) { const b = canvas.getBoundingClientRect(); return { x: (cx - b.left) * canvas.width / b.width, y: (cy - b.top) * canvas.height / b.height }; }
function plotIndexAt(x, y) { if (!hit(PLAY, x, y)) return -1; const t = targetAt(state, x, y); return t && t.kind === "plot" ? t.i : -1; }
function dragStart(x, y) {
  if (dragBlocked()) return;
  const i = plotIndexAt(x, y);
  if (i < 0) return;
  Object.assign(drag, { down: true, on: false, first: i, stopped: false, warned: false, count: 0 }); drag.visited = new Set([i]);
}
function dragAct(i) {
  if (drag.stopped) return;
  const p = state.plots[i];
  if (p && plotProgress(p) >= 1) {
    if (carryCount(state) >= carryCap(state)) { drag.stopped = true; notify("Çanta dolu: depoya git"); return; }
    if (harvestPlot(state, i, true)) drag.count++;
  } else if (!p) {
    if (plantPlot(state, i)) drag.count++;
    else if (!drag.warned) { const why = plantBlockReason(state, i); if (why) { notify(why); drag.warned = true; } }
  }
}
function dragMove(x, y) {
  if (!drag.down || dragBlocked()) return;
  const i = plotIndexAt(x, y);
  if (i < 0 || drag.visited.has(i)) return;
  if (!drag.on) { drag.on = true; dragAct(drag.first); } // ilk tarla sürükleme başlayınca işlenir
  drag.visited.add(i); dragAct(i);
}
function dragEnd() {
  if (drag.down && drag.on) { drag.suppress = true; setTimeout(() => { drag.suppress = false; }, 60); } // ardından gelen click yürüme/eylem yapmasın
  drag.down = false; drag.on = false;
}
canvas.addEventListener("mousedown", (e) => { if (e.button === 0) { const p = canvasXY(e.clientX, e.clientY); dragStart(p.x, p.y); } });
canvas.addEventListener("mousemove", (e) => { if (drag.down && (e.buttons & 1)) { const p = canvasXY(e.clientX, e.clientY); dragMove(p.x, p.y); } else if (drag.down) dragEnd(); });
window.addEventListener("mouseup", dragEnd);

// Q: karakterin menzilindeki tüm olgun tarlaları çanta dolana kadar toplar
function harvestAllInReach() {
  let n = 0, full = false;
  for (let i = 0; i < state.plots.length; i++) {
    const p = state.plots[i];
    if (!p || plotProgress(p) < 1 || !inReach(state, { rect: plotRect(state, i) })) continue;
    if (carryCount(state) >= carryCap(state)) { full = true; break; }
    if (harvestPlot(state, i, true)) n++;
  }
  if (full) notify(n ? `${n} tarla toplandı, çanta dolu` : "Çanta dolu: depoya git", 2000);
  else if (n) notify(`${n} tarla toplandı`, 1500);
  else notify("Menzilde olgun tarla yok", 1200);
  return n;
}
canvas.addEventListener("mouseleave", () => { mouse.x = mouse.y = -1; });
canvas.addEventListener("click", (e) => {
  if (drag.suppress) { drag.suppress = false; return; }
  const b = canvas.getBoundingClientRect();
  const x = (e.clientX - b.left) * canvas.width / b.width;
  const y = (e.clientY - b.top) * canvas.height / b.height;
  if (fxClick(x, y)) return;
  if (overlay.open) { overlayClick(x, y); return; }
  const wide = LAYOUT.mode === "wide";
  const buttons = [];
  if (selOpen) { // seçici penceresi açıkken önce onun sekmeleri ve ürünleri
    const pe = selectorEntries(), pr = selectorRects(pe).rects;
    selectorTabs().forEach((t) => buttons.push({ ...t, run: () => { selGroup = t.g; cropScroll = 0; } }));
    pe.forEach((q, i) => { if (q.id && pr[i]) buttons.push({ ...pr[i], run: () => { selectCrop(q.id); selOpen = false; } }); });
    const p = pickButton(buttons, x, y);
    if (p) { p.run(); return; }
    const L = UI.list, { height } = selectorRects(pe);
    if (!(x >= L.x - 3 && x < L.x + L.w + 3 && y >= L.y - 3 && y < L.y + height + 3)) selOpen = false; // dışına basınca kapanır
    else return;
  }
  const hb = hotbarRects(), hids = hotbarEntries();
  hids.forEach((id, i) => buttons.push({ ...hb[i], run: () => selectCrop(id) }));
  buttons.push({ ...hb[8], run: () => { selOpen = !selOpen; } });
  {
    const ir = invRects(), iids = invIds();
    ir.forEach((r, i) => {
      if (iids[i]) buttons.push({ ...r, run: () => { invSel = invSel === iids[i] ? null : iids[i]; } });
      else if (i === ir.length - 1 && depoIds().length > iids.length) buttons.push({ ...r, run: () => { overlay.open = true; overlay.tab = 2; } });
    });
    if (invSel) {
      const a = invActionRects(), id = invSel;
      buttons.push({ ...a.sell, run: () => sellItem(state, id) }, { ...a.hold, run: () => { state.hold[id] = !state.hold[id]; } });
    }
  }
  const lot = nextLot();
  if (lot) buttons.push({ ...lot, run: () => { if (!buyPlot(state)) notify(`Arsa için ${formatNumber(expansionCost(state))} para gerek`, 1500); } });
  if (wide) buttons.push({ ...BOARD_BOX, run: toggleOrders }, { ...STALL_BOX, run: () => sellAll(state) });
  buttons.push(...MENU_BTNS.map((mb) => ({ ...mb, run: () => { overlay.open = true; overlay.tab = mb.tab; } })),
    { ...SELL_BTN, run: () => sellAll(state) }, { ...ACH_BTN, run: toggleAchievements }, { ...FARMER_BTN, run: () => buyFarmer(state) }, { ...EXPAND_BTN, run: () => buyPlot(state) }, { ...ORDER_BTN, run: toggleOrders });
  const pressed = pickButton(buttons, x, y);
  if (pressed) { pressed.run(); return; }
  if (hit(PLAY, x, y)) {
    // oyun alanına tıklayınca karakter oraya yürür; nesneye tıklandıysa yaklaşınca etkileşir
    const t = targetAt(state, x, y);
    if (t && inReach(state, t)) { actOn(t); return; }
    walkTarget = t ? { x: clamp(t.rect.x + t.rect.w / 2, 16, PLAY.w - 16), y: clamp(t.rect.y + t.rect.h + 10, PLAY.y + 16, PLAY.y + PLAY.h - 16), act: t } : { x, y, act: null };
  }
});
window.addEventListener("keyup", (e) => keysDown.delete(e.key.toLowerCase()));
window.addEventListener("blur", () => keysDown.clear());
window.addEventListener("keydown", (e) => {
  const k = e.key.toLowerCase();
  if (k.startsWith("arrow")) e.preventDefault(); // sayfa kaymasın
  if (!overlay.open) keysDown.add(k);
  if (k === "m") overlay.open = !overlay.open;
  else if (k === "escape") { overlay.open = false; selOpen = false; invSel = null; setOpen = false; }
  else if (k === "tab") { if (!overlay.open) selOpen = !selOpen; e.preventDefault(); }
  else if (overlay.open) return;
  else if (k === "r") {
    if (Date.now() < resetArmedUntil) { state = resetGame(); resetArmedUntil = 0; notify("Oyun sıfırlandı"); }
    else { resetArmedUntil = Date.now() + 3000; notify("Sıfırlamak için R'ye tekrar bas"); }
  }
  else if (k === "x") sellAll(state);
  else if (k === "b") toggleAchievements();
  else if (k === "o") toggleOrders();
  else if (k === "q") harvestAllInReach();
  else if (k === "h") { skipGuide(state); notify("Rehber adımı atlandı", 1200); }
  else if (k === "p" || k === "t" || k === "y") { const key = { p: "plantMode", t: "sellMin", y: "feedFirst" }[k]; cycleHelperSetting(state, key); notify(`${HELPER_SETTINGS[key].label}: ${helperSettingName(state, key)}`, 2000); } // kısayol; düğmeleri Yardımcı sekmesinde
  else if (k === "g") { overlay.open = true; overlay.tab = 5; overlay.farmView = 1; }
  else if (k === "k") exportSaveUI();
  else if (k === "l") importSaveUI();
  else if (k === "e" || k === " ") { const t = nearestTarget(state); if (t) actOn(t); e.preventDefault(); }
  else if (k === "n") toggleSound(); // S zaten aşağı yürür
  else if (k === "f") buyFarmer(state);
  else if (k === "h") { overlay.open = true; overlay.tab = 4; }
  else if (k === "c") { overlay.open = true; overlay.tab = 5; }
  else if (k === "g") buyPlot(state);
  else if (SELECT_KEYS.includes(k) && k.length === 1 && SELECTABLE_CROPS[SELECT_KEYS.indexOf(k)]) selectCrop(SELECTABLE_CROPS[SELECT_KEYS.indexOf(k)]);
});
// Tarayıcılar sesi ilk kullanıcı girdisinden sonra açar
window.addEventListener("pointerdown", unlockAudio);
window.addEventListener("keydown", unlockAudio);
window.addEventListener("beforeunload", () => saveGame(state));
document.addEventListener("visibilitychange", () => {
  if (document.hidden) { saveGame(state); return; }
  last = performance.now(); // arka planda geçen süre catchUp ile oynatılır, dt sıçramasın
  catchUp();
});

requestAnimationFrame(frame);
