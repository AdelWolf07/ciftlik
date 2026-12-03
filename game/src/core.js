// Ana betik 1/4 (K49): tuval, erişilebilirlik sarmalayıcısı (A11Y), bildirimler, görseller, düzen sabitleri, giriş durumu, update/stepPlayer. Betik sırası: index.html.
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
// T42: erişilebilirlik: büyük yazı ve yüksek kontrast, tüm çizim koduna dokunmadan ctx.font / ctx.fillStyle atamalarında uygulanır (ayar her karede draw() başında okunur)
const A11Y = { big: false, contrast: false };
const MUTED_TEXT = { "#cdbb9a": "#fff4dc", "#a89878": "#e8dcc0", "#8a7d68": "#d8ccb4", "#e8e0c8": "#fff", "#e6d9bd": "#fff", "#9a9a9a": "#e0e0e0", "#888": "#ddd", "#999": "#ddd", "#b8a98a": "#f0e6cc" };
// Dikey (mobil) düzende yazı ekranda en az 11 CSS px olsun: ctx.font atamasında boyut taban değerin altına inmez (fontFloor, fitCanvas ayarlar)
let fontFloor = 0;
{
  const fd = Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, "font"), sd = Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, "fillStyle");
  Object.defineProperty(ctx, "font", { configurable: true, get() { return fd.get.call(ctx); }, set(v) {
    let s = String(v);
    if (A11Y.big) s = s.replace(/(\d+(?:\.\d+)?)px/, (m, n) => Math.round(n * 1.2 * 10) / 10 + "px");
    if (fontFloor) s = s.replace(/(\d+(?:\.\d+)?)px/, (m, n) => Math.max(+n, fontFloor) + "px");
    fd.set.call(ctx, s);
  } });
  Object.defineProperty(ctx, "fillStyle", { configurable: true, get() { return sd.get.call(ctx); }, set(v) {
    if (A11Y.contrast && typeof v === "string") {
      const m = /^rgba\((\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\)$/.exec(v);
      if (m && +m[1] < 70 && +m[2] < 70 && +m[3] < 70 && +m[4] < 0.95) v = `rgba(${m[1]},${m[2]},${m[3]},${Math.min(0.97, +m[4] + 0.3)})`; // koyu yarı saydam zeminler neredeyse opak
      else if (MUTED_TEXT[v]) v = MUTED_TEXT[v]; // soluk yazılar açılır
    }
    sd.set.call(ctx, v);
  } });
}
// Mobil keskin yazı: tuvalin gerçek piksel boyutu mantıksal boyutun hiS katıdır (yalnız dikey düzende >1); okunan width/height hep mantıksal kalır, çizim ctx ölçeğiyle aynı koordinatlarda sürer
let hiS = 1, logW = 0, logH = 0;
{
  const wp = Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype, "width"), hp = Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype, "height");
  Object.defineProperty(canvas, "width", { configurable: true, get() { return logW; }, set(v) { logW = v; wp.set.call(canvas, Math.round(v * hiS)); } });
  Object.defineProperty(canvas, "height", { configurable: true, get() { return logH; }, set(v) { logH = v; hp.set.call(canvas, Math.round(v * hiS)); } });
  window.setCanvasRes = (s) => { // s: tamsayı çözünürlük katı; tuval içeriği sıfırlanır (bir sonraki karede yeniden çizilir)
    hiS = s; wp.set.call(canvas, Math.round(logW * s)); hp.set.call(canvas, Math.round(logH * s));
    ctx.setTransform(s, 0, 0, s, 0, 0); ctx.imageSmoothingEnabled = false;
  };
}
let state = loadGame();
let last = performance.now();
let sinceSave = 0;
let notice = null; // { text, until }
const noticeLog = [], LOG_MAX = 60; // bildirim geçmişi (yalnız ekranda yaşar); logScroll: en yeniden kaç satır geriye kaydırıldı
let logScroll = 0, logOpen = false; // logOpen: geniş düzende geçmiş penceresi

function formatDuration(sec) {
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60);
  return h ? `${h} sa ${m} dk` : m ? `${m} dk` : `${Math.floor(sec)} sn`;
}

// T49: bildirimler kuyruğa girer (üst üste binmez): etkin bildirim en az 1,2 sn görünür, sonrakiler sırayla gelir (en çok 3 bekler, aynı metin tekrar eklenmez)
const noticeQueue = [];
const noticeActive = () => !!notice && Date.now() < notice.until;
function notify(text, ms = 3000) {
  if (typeof announce === "function") announce(text); // T78: ekran okuyucu canlı bölgesi
  const now = Date.now();
  if (noticeLog[noticeLog.length - 1] !== text) { noticeLog.push(text); if (noticeLog.length > LOG_MAX) noticeLog.shift(); }
  logScroll = 0;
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
// K65: ikinci sekme uyarısı (bu sekme kaydetmez; U ile devralınır) ve yazma hatası uyarısı (K ile dışa aktar)
let tabWarned = false, saveWarned = false;
function guardTab() {
  const mine = tabClaim();
  if (!mine && !tabWarned) { tabWarned = true; notify("Çiftlik başka sekmede açık: bu sekme kaydetmez. Devralmak için U", 8000); }
  if (mine) tabWarned = false;
}
function autosave() {
  if (saveGame(state)) { saveWarned = false; return; }
  if (saveStatus.readOnly) guardTab();
  else if (!saveWarned) { saveWarned = true; notify("Kayıt yazılamadı (depolama dolu olabilir): K ile dışa aktarıp yedekle", 8000); }
}
function takeOverSave() { // U: bu sekme sahipliği alır ve en son kaydı yükler
  tabClaim(true); tabWarned = false; state = loadGame(); notify("Sekme devralındı, son kayıt yüklendi", 3000);
}
let lastSeasonId = null; // mevsim değişim sesi için; çevrimdışı geçen mevsim ses çıkarmaz
function catchUp() {
  if (clockWentBack(state, Date.now())) { state.savedAt = Date.now(); notify("Sistem saati geri alınmış: çevrimdışı kazanç hesaplanmadı", 4000); } // K65
  guardTab();
  if (state.treeRefund > 0) { notify(`Yetenek ağacı yenilendi: ${state.treeRefund} puan iade edildi, ücretsiz yeniden dağıt`, 6000); state.treeRefund = 0; } // K100
  if (saveStatus.corrupt) notify(saveStatus.restored ? "Kayıt bozuktu: yedekten yüklendi" : "Kayıt okunamadı, yeni oyun açıldı (bozuk kayıt yedek yuvasında saklı)", 6000); // K82
  const away = simulateOffline(state, Date.now());
  lastSeasonId = currentSeason(state).id;
  soundWatchReset(); // çevrimdışı/arka planda olanlar ses çıkarmaz
  fxWatchReset(); // ... ve ekim/olgunluk efekti çıkarmaz
  if (!away) return;
  showAwayReport(away);
}
catchUp();
let resetArmedUntil = 0; // R'ye ikinci basış bu zamana kadar sıfırlar

// Görseller (assets/manifest.json'daki düzene göre). Yüklenemezse geçici renkli kareler çizilir.
const ART = 16;
const images = { crops: new Image(), tiles: new Image(), items: new Image(), ui: new Image(), seasons: new Image(), player: new Image(), world: new Image(), skills: new Image(), orchard: new Image(), chars: new Image(), animals: new Image(), cropmini: new Image(), kraken: new Image(), yengec: new Image(), hero1: new Image(), hero2: new Image(), sea: new Image(), village: new Image(), mine: new Image(), damarlar: new Image(), farm: new Image() };
images.crops.src = "assets/crops.png";
images.produce = new Image(); images.produce.src = "assets/produce.png"; // pixelapi hasat ikonları (16x16, sıra HARVEST_ART, 14 ürün); yüklenmezse crops.png olgun karesi kullanılır
images.tiles.src = "assets/tiles.png";
images.items.src = "assets/items.png";
images.ui.src = "assets/ui.png";
images.seasons.src = "assets/seasons.png";
images.player.src = "assets/player.png";
images.world.src = "assets/world.png";
images.cropmini.src = "assets/cropmini.png"; // T60: tarla içi küçük bitki sıraları
images.kraken.src = "assets/kraken.png"; // Boss 8: Pixellab kraken ve yengeç (192x96)
images.yengec.src = "assets/yengec.png";
images.hero1.src = "assets/hero1.png"; // Boss 8: Pixellab hero, 1. ve 2. seviye (48x48)
images.hero2.src = "assets/hero2.png";
images.sea.src = "assets/sea.png"; // Boss 8: Pixellab deniz karoları: su, kıyı, kum (3x 16x16)
if (CONFIG.mineEnabled) {
  images.village.src = "assets/village.png"; // pixelapi (FLUX) ile üretilen köy objeleri: maden ocağı, oduncu, demirci (64x56), tezgâh (48x48); tools/art/pixelapi
  images.damarlar.src = "assets/damarlar.png"; // pixelapi (FLUX): demir, kömür, gümüş, altın cevher damarı (40x40 kareler)
  images.mine.src = "assets/mine.png"; // SpriteCook: maden cevheri ve köy süsleri (40x40 kareler)
}
images.farm.src = "assets/farm.png"; // pixelapi (FLUX): çiftlik binaları (48x48 kareler, sıra FARM_ICONS)
images.chars.src = "assets/chars.png"; // T56: yürüme ve eylem kareleri
images.animals.src = "assets/animals.png";
images.skills.src = "assets/skills.png";
images.orchard.src = "assets/orchard.png";
const WORLD_ICONS = ["depo", "coop", "pond", "tree", "tree_autumn", "tree_winter", "bush", "fence", "tuft", "flower", "stone", "path", "hen", "cobble", "brick", "furrow", "fence_v", "fence_post", "fountain", "lamp", "pot_flower", "hedge", "house", "greenhouse", "barn", "cow", "board", "stall", "tall_grass", "reed", "lily", "rocks", "flower_bed", "leaf_pile", "snow_mound", "dirt", "step", "house2", "house3", "greenhouse2", "greenhouse3", "coop2", "coop3", "barn2", "barn3", "depo_fill1", "depo_fill2", "depo_fill3", "snow_house", "snow_house2", "snow_house3", "snow_greenhouse", "snow_greenhouse2", "snow_greenhouse3", "snow_depo", "snow_coop", "snow_coop2", "snow_coop3", "snow_barn", "snow_barn2", "snow_barn3", "trader_cart", "hive"]; // world.png sütun sırası
const FARM_ICONS = ["depo", "house", "greenhouse", "coop", "barn", "house2", "house3", "greenhouse2", "greenhouse3", "coop2", "coop3", "barn2", "barn3"]; // farm.png sütun sırası (alt satır: kış, çatıda kar)
const UI_ICONS = ["coin", "star", "bag", "merge", "spring", "summer", "autumn", "winter", "farmer", "seller", "planter", "lock", "fisher", "trophy", "rain", "drought", "frost", "greenhouse", "seed", "sound_on", "sound_off", "fertilizer", "stall", "training", "orders", "coord", "festival", "gear", "merchant", "mine", "storm", "hail", "cover", "scarecrow", "well"]; // ui.png sütun sırası
function drawIcon(name, x, y) {
  if (ready(images.ui)) ctx.drawImage(images.ui, UI_ICONS.indexOf(name) * ART, 0, ART, ART, x, y, ART, ART);
}
function drawIconSized(name, x, y, size) {
  if (ready(images.ui)) ctx.drawImage(images.ui, UI_ICONS.indexOf(name) * ART, 0, ART, ART, x, y, size, size);
}
ctx.imageSmoothingEnabled = false;
const ready = (img) => img.complete && img.naturalWidth > 0;
const HARVEST_ART = ["carrot", "tomato", "potato", "strawberry", "corn", "pumpkin", "apple", "cabbage", "pepper", "melon", "grape", "lavender", "saffron", "dragonfruit"]; // assets/produce.png satır sırası
function drawHarvest(row, x, y, w, h) { // ürün (crops satırı) hasat ikonu: önce produce.png, yoksa eski olgun kare
  const p = HARVEST_ART.indexOf(CROP_ORDER[row]);
  if (p >= 0 && ready(images.produce)) ctx.drawImage(images.produce, 0, p * ART, ART, ART, x, y, w, h);
  else ctx.drawImage(images.crops, 3 * ART, row * ART, ART, ART, x, y, w, h);
}

// Düğmeler (dünya yerleşimi world.js içinde). Panel konumları applyLayout ile geniş ya da dikey düzene göre atanır.
const FARMER_BTN = { x: PLOT.x, y: 232, w: 100, h: 20 };
const EXPAND_BTN = { x: PLOT.x + 104, y: 232, w: 64, h: 20 };
const ORDER_BTN = { x: 184, y: 232, w: 72, h: 20 };
// Pencere düğmeleri: tıklayınca ilgili sekmeye doğrudan gider
const MENU_BTNS = [
  { name: "Birleştir", tab: 0, icon: "merge", x: 0, y: 0, w: 58, h: 15 },
  { name: "Yetenek", tab: 3, icon: "star", x: 0, y: 0, w: 58, h: 15 },
  { name: "Yardımcı", tab: 4, icon: "farmer", x: 0, y: 0, w: 58, h: 15 },
];
MENU_BTNS.forEach((mb) => yerel(mb, "menu." + mb.tab, { name: "" }));
const MINE_BTN = { x: 0, y: 0, w: 28, h: 20 }; // Maden simgesi: tıklayınca çiftlikten maden sahnesine geçilir (mine.js)
const BOARD_BOX = { x: 264, y: 60, w: 32, h: 40 }, STALL_BOX = { x: 344, y: 60, w: 32, h: 40 }; // meydandaki sipariş panosu ve satış tezgâhı (yalnız geniş düzende; dokununca düğme gibi çalışır)
const SELL_BTN = { x: 0, y: 0, w: 82, h: 20 };
const LOG_BOX = { x: 0, y: 0, w: 0, h: 0 }; // dikey düzende alttaki kaydırılabilir bildirim geçmişi
const MONEY_BOX = { x: 4, y: 2, w: 88, h: 18 }; // para sayacı: geniş düzende sağ üstte (mevsim kutusunun altı), dikeyde sol üstte
let selOpen = false; // ürün seçici penceresi ("daha fazla" yuvası ya da Tab); hotbar altta her zaman görünür
let hbScroll = 0; // hotbar'ın ilk görünen ekini (11 ekin, 8 yuva)
let invSel = null; // envanter ızgarasında seçili ürün (Sat / Sakla düğmeleri)
const INV = { x: 260, y: 112, w: 28, h: 24, gap: 2, cols: 4, rows: 3 }; // yalnız geniş düzende
const SEASON_TO = new Proxy({}, { get: (_, k) => t("mevsimTo." + String(k)) });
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
  const L = UI.list, tall = LAYOUT.mode === "tall", tabs = SEL_TABS, w = (L.w - 2 * (tabs.length - 1)) / tabs.length, h = tall ? 24 : 12;
  return tabs.map((name, g) => ({ x: L.x + g * (w + 2), y: L.y, w, h, g, name }));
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
// T54: önceki/sonraki ürüne geç (listenin tamamı, evrimleşmişler dahil); hotbar penceresi seçimi izler
function cycleCrop(dir) {
  const n = SELECTABLE_CROPS.length, i = SELECTABLE_CROPS.indexOf(state.selectedCrop), next = SELECTABLE_CROPS[(i < 0 ? 0 : (i + dir + n) % n)];
  selectCrop(next); notify(`Seçili: ${cropInfo(next).name}`, 900);
}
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
const TALL_SHIFT = 92; // 5 satırlık tarla alanı (3 satıra göre +92 mantıksal piksel; 360x740 ekranda ölçek düşmesin diye sınırlı): altındaki her şey bu kadar aşağı iner
const TALL_BASE = 462 + TALL_SHIFT, TALL_MAX_EXTRA = 170; // dikey düzenin en az yüksekliği ve ekranı doldurmak için eklenebilecek en çok mantıksal piksel
function tallExtra() {
  const sa = safeArea(), aw = window.innerWidth - sa.l - sa.r, ah = window.innerHeight - sa.t - sa.b;
  return clamp(Math.floor(ah / (aw / 272)) - TALL_BASE, 0, TALL_MAX_EXTRA);
}
function applyLayout(mode) {
  LAYOUT.mode = mode;
  const tall = mode === "tall";
  // Dikey düzende üstteki yapılar biraz büyük çizilir (52x52, 52 px adım; geniş düzende 48x48)
  [HOUSE, SERA, DEPO, COOP_BOX, BARN_BOX].forEach((b, i) => Object.assign(b, tall ? (i ? { x: 64 + (i - 1) * 52, y: 46, w: 52, h: 52 } : { x: 2, y: 38, w: 60, h: 60 }) : { x: [4, 54, 104, 152, 200][i], y: 46, w: 48, h: 48 })); // dikeyde ev 60x60 (diğerleri 52x52), hepsi alttan hizalı
  Object.assign(PLAY, { w: tall ? 272 : 252, h: tall ? 186 + TALL_SHIFT : 186 });
  if (typeof SEA !== "undefined") Object.assign(SEA, { w: tall ? 272 : 254 });
  const entries = selectorEntries();
  if (!tall) {
    canvas.width = 384; canvas.height = 272; PANEL_X = 262;
    Object.assign(FARMER_BTN, { y: 229, h: 19 }); Object.assign(EXPAND_BTN, { y: 229, h: 19 }); Object.assign(ORDER_BTN, { x: 180, y: 229, w: 72, h: 19 });
    Object.assign(HUD.goal, { x: 4, y: 22, w: 232 }); Object.assign(HUD.boost, { x: 208, y: 3, w: 34 }); Object.assign(HUD.season, { x: 262, y: 1 });
    Object.assign(MONEY_BOX, { x: 262, y: 37, w: 118, h: 16 });
    Object.assign(UI.list, { x: 8, y: 132, w: 236 }); UI.rowsVisible = 4; UI.rowFont = "9px monospace"; UI.menuFont = "8px monospace";
    Object.assign(UI.depo, { x: 258, y: 192, w: 124, h: 31 });
    MENU_BTNS.forEach((mb, i) => Object.assign(mb, { x: 262 + i * 30, y: 251, w: 28, h: 20 })); Object.assign(MINE_BTN, CONFIG.mineEnabled ? { x: 262 + MENU_BTNS.length * 30, y: 251, w: 28, h: 20 } : { x: 0, y: 0, w: 0, h: 0 });
    Object.assign(SELL_BTN, { x: 262, y: 229, w: 118, h: 19 }); Object.assign(LOG_BOX, { x: 0, y: 0, w: 0, h: 0 });
    UI.panelBack = null; UI.hint = "";
    Object.assign(INV, { x: 260, y: 126, w: 28, h: 20, gap: 2, vgap: 2, cols: 4, rows: 3 }); // T54: görev rozeti kendi satırında (y112-124); ızgara onun altında
  } else {
    // T61: dikey düzende her dokunma hedefi en dar ekranda (360 px => ölçek 1,32) en az 44 CSS px = 33,3 mantıksal px
    Object.assign(FARMER_BTN, { y: 229 + TALL_SHIFT, h: 32 }); Object.assign(EXPAND_BTN, { y: 229 + TALL_SHIFT, h: 32 }); Object.assign(ORDER_BTN, { x: 178, y: 229 + TALL_SHIFT, w: 90, h: 32 });
    PANEL_X = 10000; // dünya arka planı panel için yer ayırmasın
    Object.assign(HUD.goal, { x: 4, y: 33, w: 242 }); Object.assign(HUD.boost, { x: 100, y: 20, w: 46 }); Object.assign(HUD.season, { x: 150, y: 1 }); // T47/T51: rehber çubuğu çatılara inmesin (y33-44), puan satırı üstte
    Object.assign(MONEY_BOX, { x: 4, y: 2, w: 88, h: 16 });
    Object.assign(UI.list, { x: 4, y: 40, w: 264 }); UI.rowFont = "9px monospace"; UI.menuFont = "8px monospace";
    // T82: ekran uzunsa tuval de uzar (ölçek genişliğe göre sabit); artan yükseklik alttaki bildirim geçmişine eklenir (depo ızgarası 2 satır kalır)
    const extra = tallExtra(), rows = 2; // depo ızgarası hep 2 satır (mobilde az yer kaplasın); ekran uzunsa artan yükseklik alttaki bildirim geçmişine gider
    Object.assign(INV, { x: 2, y: 299 + TALL_SHIFT, w: 32, h: 32, gap: 1.5, vgap: 1.5, cols: 8, rows }); // dikeyde 8 sütun, hotbar'ın altında
    const yD = 369 + TALL_SHIFT, yM = yD + 27; // depo şeridi tek satır, menü 30 px; son satır Hepsini sat (Depo penceresi şeride dokununca açılır)
    Object.assign(UI.depo, { x: 4, y: yD, w: 264, h: 24 });
    MENU_BTNS.forEach((mb, i) => Object.assign(mb, { x: 4 + i * 67, y: yM, w: 64, h: 30 }));
    Object.assign(SELL_BTN, { x: 4 + MENU_BTNS.length * 67, y: yM, w: 64, h: 30 });
    Object.assign(LOG_BOX, { x: 4, y: yM + 32, w: CONFIG.mineEnabled ? 224 : 264, h: 34 + extra }); Object.assign(MINE_BTN, CONFIG.mineEnabled ? { x: 232, y: yM + 32, w: 36, h: 34 } : { x: 0, y: 0, w: 0, h: 0 });
    canvas.width = 272; canvas.height = yM + 32 + 34 + extra;
    UI.panelBack = { y: 228 + TALL_SHIFT }; UI.hint = "Dokun: tarla, düğme ve menüler";
  }
  ctx.imageSmoothingEnabled = false;
  for (const k in bgCache) delete bgCache[k];
  const cx = canvas.width / 2;
  Object.assign(AWAY_BOX, { x: Math.round(cx - AWAY_BOX.w / 2) }); Object.assign(AWAY_CLOSE, { x: AWAY_BOX.x + AWAY_BOX.w - 18 });
  Object.assign(ACH_BOX, { x: tall ? 2 : 48, w: tall ? 268 : 288 }); Object.assign(ACH_CLOSE, { x: ACH_BOX.x + ACH_BOX.w - 18 });
  applyOverlayLayout(tall, canvas.height);
  if (typeof syncSetRows === "function") syncSetRows(tall);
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
    if (plotBroken(state, t.i)) { // savaş izi: onar / yeniden kur
      const b = plotBroken(state, t.i), cost = plotRepairCost(state, t.i), lost = b.t === 2;
      if (b.t === 3) notify(`Tarla yeniden kuruluyor: ${Math.ceil(b.left)} sn`, 1500);
      else if (repairPlot(state, t.i)) { playerDo("dig"); notify(lost ? `Tarla yeniden kuruluyor (${BOSS.rebuildSeconds} sn)` : "Tarla onarıldı", 2000); }
      else notify(`${lost ? "Yeniden kurma" : "Onarım"} için ${formatNumber(cost)} para gerek`, 2000);
      return;
    }
    if (clickGolden(state, t.i)) { playerDo("pull"); sfx("golden"); notify(`Altın Başak! ${GOLDEN.boostSeconds} sn büyüme x${GOLDEN.boostMult}`, 2500); return; }
    if (harvestPlot(state, t.i, true)) { playerDo("pull"); return; }
    if (state.plots[t.i] && plotProgress(state.plots[t.i]) >= 1 && carryCount(state) >= carryCap(state)) {
      notify("Çanta dolu: depoya git");
      return;
    }
    if (plantPlot(state, t.i)) playerDo("dig");
    else {
      const why = plantBlockReason(state, t.i);
      if (why) notify(why);
    }
  } else if (t.kind === "pier") {
    playerDo("fish"); notify(fishingAction(state), 1500);
  } else if (t.kind === "coop") {
    if (henCost(state) === Infinity) { // K66: kümes dolunca kovan satın alınır
      if (hiveCost(state) === Infinity) notify("Kümes ve kovanlar dolu: yeni hayvan veya kovan alınamaz");
      else if (!buyHive(state)) notify(`Kovan için ${formatNumber(hiveCost(state))} para gerek`);
      else notify("Kovan alındı! İlkbahar ve yazın bal verir", 2500);
    } else if (!buyHen(state)) notify(`Tavuk için ${formatNumber(henCost(state))} para gerek`);
    else { playerDo("give"); notify("Tavuk alındı! Depodaki havuçla beslenir", 2000); }
  } else if (t.kind === "barn") {
    if (!state.barn) { if (buyBarn(state)) notify("Ahır alındı! İnekler depodaki mısırla beslenir", 2500); else notify(`Ahır için ${formatNumber(BARN.barnCost)} para gerek`); }
    else if (cowCost(state) === Infinity) { // K66: ahır dolunca koyun satın alınır
      if (penCost(state) === Infinity) notify("Ahır ve ağıl dolu: yeni hayvan alınamaz");
      else if (!buyPen(state)) notify(`Koyun için ${formatNumber(penCost(state))} para gerek`);
      else notify("Koyun alındı! Kelemle beslenir, kırkım mevsiminde yün verir", 2500);
    } else if (!buyCow(state)) notify(`İnek için ${formatNumber(cowCost(state))} para gerek`);
    else notify("İnek alındı! Depodaki mısırla beslenir", 2000);
  } else if (t.kind === "depo") {
    const n = depositCarry(state);
    if (n) { playerDo("give"); notify(`Depoya ${n} ürün bırakıldı`, 1500); }
  }
}

let feedWarnClock = 0;
const expiryWarned = new WeakSet();
function update(dt) {
  setHelperWalk(true); // çiftçi ve ekici işi tarlaya varınca yapar (canlı oyun)
  advance(state, dt);
  tickGolden(state, dt);
  const ordersBefore = state.orders.slice();
  tickOrders(state, dt);
  ordersBefore.forEach((o, i) => { if (o && o.wait === undefined && state.orders[i] !== o) notify(`Sipariş ${i + 1} süresi doldu: ${Object.keys(o.items).map((id) => `${o.items[id]} ${itemInfo(id).name.toLowerCase()}`).join(" + ")}`, 2500); }); // süre dolunca sessizce yenilenmesin
  for (const msg of expiryWarnings(state, expiryWarned)) { notify(msg, 3500); sfx("order"); }
  const qdone = tickQuests(state, dt);
  if (qdone.length) { questFlash = { t: Date.now(), text: `+${formatNumber(questReward(state))}` }; notify(`Görev tamam: ${qdone.join(", ")} (+${formatNumber(questReward(state))} para)`, 3000); sfx("quest"); }
  if (tutorialTick(state)) { sfx("quest"); saveGame(state); } // T66: öğretici adımı bitti
  tickMarket(state, dt);
  tickVillage(state, dt);
  hintsTick(); // T99: sistem ipuçları
  chainTick(dt); // T107: hedef zinciri kutlaması
  defterAutoOpen(); // T114: günlük ödül varsa Defter açılışta bir kez açılır
  const fest = tickFestival(state, dt);
  if (fest) { notify(fest === "start" ? "Hasat Festivali başladı! 3 dk: satış x1,5, siparişler x2" : "Hasat Festivali bitti", 3000); sfx("season"); }
  const tr = tickTrader(state, dt);
  if (tr === "arrive") { notify(`Gezgin tüccar geldi! ${TRADER.stay / 60} dk kalır, ${state.trader.offers.length} teklif`, 4000); sfx("merchant"); }
  else if (tr === "leave") { notify("Gezgin tüccar ayrıldı", 2500); sfx("leave"); }
  const bev = tickBoss(state, dt);
  if (bev === "warn") { notify("Denizde garip bir gölge görüldü...", 4000); sfx("season"); }
  else if (bev === "appear") { notify(`${BOSS.appearText[Math.min(BOSS.appearText.length, state.boss.session) - 1]}! ${BOSS.demandSeconds / 60} dk içinde istediği malları teslim et`, 6000); sfx("boss"); if (!overlay.open && !traderOpen && !ordOpen && !achOpen && !setOpen) bossOpen = true; }
  else if (bev === "satisfied") { notify(`${bossName(state)} memnun, denize döndü`, 3000); bossOpen = false; }
  else if (bev === "repelled") { startBossFx("repelled", state.boss.session); notify(`Hero birkaç darbe vurdu, ${bossName(state)} kaçtı! Çiftlik zarar gördü: ${bossLast.scattered + bossLast.lost} tarla, ${bossLast.eaten} hayvan`, 7000); bossOpen = false; sfx("boss"); }
  else if (bev === "fled") { startBossFx("fled", state.boss.session); notify(`${bossName(state)} hero'yu yendi, hero kaçtı! Daha güçlü bir hero kiralamak gerek`, 7000); bossOpen = false; sfx("boss"); }
  else if (bev === "killed") { startBossFx("killed", state.boss.session - 1); const kname = BOSS.names[Math.min(BOSS.names.length - 1, Math.max(0, state.boss.session - 2))]; notify(`Hero ${kname} yaratığını öldürdü! Oturum ${state.boss.session - 1} tamamlandı. Savaş izleri: ${bossLast.lost} tarla yok oldu, ${bossLast.structures} yapı yıkıldı, ${bossLast.eaten} hayvan yenildi`, 9000); bossOpen = false; sfx("achievement"); }
  else if (bev === "attack") { startBossFx("attack", state.boss.session); notify(`${bossName(state)} saldırdı! ${bossLast.scattered} tarla dağıldı, ${bossLast.lost} tarla yok oldu, ${bossLast.eaten} hayvan yendi`, 6000); bossOpen = false; sfx("boss"); }
  if (tickHero(state, dt) === "hero") { notify("Gezgin tüccar geldi: \"Yaratığa karşı bir hero kiralayabilirsin!\"", 6000); sfx("merchant"); }
  const wnew = tickWeather(state, dt);
  if (wnew) { notify(`${WEATHER.types[wnew].name} başladı`, 2500); defLogPush(state, wnew); }
  const sid = currentSeason(state).id;
  if (sid !== lastSeasonId) { lastSeasonId = sid; sfx("season"); }
  const ach = checkAchievements(state);
  if (ach.length) { notify(`Başarım: ${ach.join(", ")}`, 3500); sfx("achievement"); }
  { const wn = tickWeekly(state); if (wn) { notify(`Haftalık etkinlik: ${wn} kademe tamam`, 3500); sfx("quest"); } } // K102
  checkGoals(state); // K95: ödül verir; bildirim şeridini goalchain.js (chainTick) gösterir
  soundWatch(state);
  const fmsg = tickFishing(state, dt);
  if (fmsg) notify(fmsg, 1500);
  if (state.fishing && !inReach(state, { rect: PIER })) { state.fishing = null; notify("Olta toplandı", 1200); }
  if (!overlay.open) stepPlayer(dt);
  if (carryCount(state) && inReach(state, { rect: DEPO })) { const n = depositCarry(state); if (n) { playerDo("give"); notify(`Depoya ${n} ürün bırakıldı`, 1500); } }
  feedWarnClock -= dt;
  if (feedWarnClock <= 0) { const w = feedWarning(state); if (w) { notify(w, 4000); feedWarnClock = 300; } else feedWarnClock = 5; } // uyarı en çok 5 dk'da bir
  sinceSave += dt;
  if (sinceSave >= CONFIG.autosaveSeconds) { autosave(); sinceSave = 0; }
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
// T56: karakter eylem animasyonu: kısa süre (2 kare) eğilip kazma, çekme, uzatma ya da olta; yürüyünce kesilir
let playerAct = null; // { kind: dig | pull | give | fish, t }
const playerDo = (kind) => { playerAct = { kind, t: performance.now() }; };
