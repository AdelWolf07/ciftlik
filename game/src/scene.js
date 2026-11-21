// Ana betik 2/4 (K49): dünya çizimi (arka plan, yardımcılar, hayvanlar, gölet, ahır, kümes, tarlalar, oyuncu, festival).

// Dünya süsü: mevsim başına bir kez çizilen sabit arka plan (çim, yol, çit, ağaç, çalı, gölge); her karede tek drawImage
const bgCache = {};
// Sefer isteği (Boss 4): wide düzende hayvan ağılı kümes ve ahırın hemen altında (bitişik); üst şerit yaratık için deniz. Dikey düzende yer yok, yol üstünde dolaşırlar
const ANIMAL_PEN = { x: 152, y: 94, w: 100, h: 24 };
const SEA = { x: 0, y: 0, w: 254, h: 40 }; // üstteki deniz (yaratığın çıktığı yer); HUD yazıları üstüne biner
const penOn = () => LAYOUT.mode === "wide" && (state.hens > 0 || !!state.barn);
// T59: bina aşamaları durumdan türer (kayıtta ek alan yok): ev tarla sayısına ve doğuşa, sera seviyeye, kümes/ahır hayvan sayısına, depo doluluğa bağlı
const houseStage = (st) => (st.plots.length >= EXPANSION.maxPlots || st.prestige.count > 0 ? 2 : st.plots.length >= 12 ? 1 : 0);
const coopStage = (st) => (st.hens >= COOP.maxHens ? 2 : st.hens >= 3 ? 1 : 0);
const barnStage = (st) => (st.cows >= BARN.maxCows ? 2 : st.cows >= 2 ? 1 : 0);
const stageName = (base, n) => (n > 0 ? base + (n + 1) : base);
const depoFill = (st) => { let n = 0; for (const k in st.inventory) n += st.inventory[k] || 0; return n >= 150 ? 3 : n >= 30 ? 2 : n > 0 ? 1 : 0; };
const isWinter = () => currentSeason(state).id === "winter";
// Kış çatı karı: bina karesinin üstüne yalnız kar pikselleri çizen kapak (world.png "snow_<bina>")
const snowCap = (g, name, b) => { if (isWinter() && !(ready(images.farm) && FARM_ICONS.indexOf(name) >= 0) && ready(images.world)) g.drawImage(images.world, WORLD_ICONS.indexOf("snow_" + name) * ART, 0, ART, ART, b.x, b.y, b.w, b.h); };
// pixelapi bina görseli (farm.png, kışın alt satır: karlı çatı); yüklenmezse false döner ve eski world.png çizimi yedek olur. Çizdiyse true
const farmArt = (g, name, b) => { if (!ready(images.farm) || FARM_ICONS.indexOf(name) < 0) return false; g.drawImage(images.farm, FARM_ICONS.indexOf(name) * 48, isWinter() ? 48 : 0, 48, 48, b.x, b.y, b.w, b.h); return true; };
const worldSprite = (g, name, x, y, w = ART, h = ART) => g.drawImage(images.world, WORLD_ICONS.indexOf(name) * ART, 0, ART, ART, x, y, w, h);
// T58: çim karosu varyasyonu: seasons.png satır 0 (düz) ile 2-4 (benek düzenleri); konumdan türer, her açılışta aynı
const GRASS_ROWS = [0, 0, 2, 0, 3, 0, 4, 0, 2, 3];
const grassRow = (tx, ty) => GRASS_ROWS[(tx * 7 + ty * 13 + tx * ty) % GRASS_ROWS.length];
// Üst şerit: deniz (dalga çizgileri, altta kumsal ve köpük); kışın buzlu. Yaratık bu şeritten çıkar (BOSS.md)
function buildSea(g, seasonId) { // Pixellab karoları (sea.png: su, kıyı, kum); mevsim rengi su üstüne yarı saydam biner
  const base = { spring: "#3b86b8", summer: "#2f7fb8", autumn: "#33729a", winter: "#7ea6bd" }[seasonId], light = seasonId === "winter" ? "#cfe3ee" : "#6fb4dc", deep = seasonId === "winter" ? "#6c93ab" : "#2a6a9c";
  const shore = SEA.h - 14; // kıyı karosunun üst kenarı: köpük çizgisi karonun ortasına düşer
  for (let x = SEA.x; x < SEA.x + SEA.w; x += ART) {
    for (let y = shore - ART; y > -ART; y -= ART) g.drawImage(images.sea, 0, 0, ART, ART, x, y, ART, ART);
    g.drawImage(images.sea, ART, 0, ART, ART, x, shore, ART, ART);
  }
  g.globalAlpha = seasonId === "winter" ? 0.55 : 0.25; g.fillStyle = base; g.fillRect(SEA.x, SEA.y, SEA.w, shore + 8); g.globalAlpha = 1;
  let k = 5; const r = () => (k = (k * 1664525 + 1013904223) >>> 0) / 4294967296;
  for (let n = 0; n < 40; n++) { const x = Math.floor(r() * SEA.w), y = Math.floor(r() * (shore + 4)); g.fillStyle = r() < 0.5 ? light : deep; g.globalAlpha = 0.5; g.fillRect(x, y, 4 + Math.floor(r() * 4), 1); }
  g.globalAlpha = 1;
}
function buildBackground(seasonCol, seasonId) {
  const c = document.createElement("canvas"); c.width = canvas.width; c.height = canvas.height;
  const g = c.getContext("2d"); g.imageSmoothingEnabled = false;
  for (let y = 0; y < c.height; y += ART) for (let x = 0; x < c.width; x += ART) g.drawImage(images.seasons, seasonCol * ART, grassRow(x / ART, y / ART) * ART, ART, ART, x, y, ART, ART);
  const [parcelA, parcelB] = parcels(), tallMode = LAYOUT.mode === "tall", fieldEnd = PLAY.y + PLAY.h;
  const reserved = [parcelA, parcelB, { x: 0, y: 40, w: 252, h: 78 }, { x: PANEL_X - 4, y: 0, w: 130, h: 272 }, { x: 0, y: 0, w: 384, h: 40 }, { x: 0, y: fieldEnd + 2, w: 384, h: c.height - fieldEnd - 2 }];
  const free = (x, y) => !reserved.some((r) => x + ART > r.x && x < r.x + r.w && y + ART > r.y && y < r.y + r.h);
  const tile = (name, sx, sy, sw, sh, dx, dy) => g.drawImage(images.world, WORLD_ICONS.indexOf(name) * ART + sx, sy, sw, sh, dx, dy, sw, sh);
  // parsel zeminleri (sıralı toprak); tarla karoları bunların üstüne çizilir
  for (const r of [parcelA, parcelB]) for (let y = r.y; y < r.y + r.h; y += ART) for (let x = r.x; x < r.x + r.w; x += ART) tile("furrow", 0, 0, Math.min(ART, r.x + r.w - x), Math.min(ART, r.y + r.h - y), x, y);
  // T96: parsel kenarı: koyu iç çizgi ve alt/sol aydınlık kenar (toprak çimden net ayrılsın)
  for (const r of [parcelA, parcelB]) { g.strokeStyle = "rgba(40,24,10,0.45)"; g.lineWidth = 1; g.strokeRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1); g.fillStyle = "rgba(255,230,170,0.16)"; g.fillRect(r.x + 1, r.y + 1, r.w - 2, 1); g.fillStyle = "rgba(0,0,0,0.14)"; g.fillRect(r.x + 1, r.y + r.h - 3, r.w - 2, 2); }
  // taş patikalar: yatay (y 106-118, ev şeridinin altı) ve iki parsel arasında dikey (x 116-128)
  for (let x = 0; x < PLAY.w; x += ART) tile("cobble", 0, 0, Math.min(ART, PLAY.w - x), 12, x, PATH_Y);
  for (let y = PATH_Y + 12; y < PLAY.y + PLAY.h; y += ART) tile("cobble", 0, 0, 12, Math.min(ART, PLAY.y + PLAY.h - y), 116, y);
  { // T96: patika dokusu: koyu/açık taş benekleri ve kenar çimi (yol düz kalmasın)
    let k = 11; const r = () => (k = (k * 1103515245 + 12345) >>> 0) / 4294967296;
    for (let n = 0; n < 70; n++) { g.fillStyle = r() < 0.5 ? "rgba(30,20,10,0.22)" : "rgba(255,245,220,0.2)"; g.fillRect(Math.floor(r() * PLAY.w), PATH_Y + 1 + Math.floor(r() * 10), 2, 1); }
    for (let n = 0; n < 24; n++) { g.fillStyle = r() < 0.5 ? "rgba(30,20,10,0.22)" : "rgba(255,245,220,0.2)"; g.fillRect(117 + Math.floor(r() * 10), PATH_Y + 12 + Math.floor(r() * (PLAY.y + PLAY.h - PATH_Y - 14)), 1, 2); }
    g.fillStyle = "rgba(0,0,0,0.16)"; g.fillRect(0, PATH_Y + 12, PLAY.w, 1);
  }
  if (LAYOUT.mode === "wide") { // meydan (Y3): sağ sütunda para kutusunun altı, envanter ızgarasının üstü; Y6'da sipariş panosu ve tezgâh buraya gelir
    for (let y = 56; y < 110; y += ART) for (let x = 258; x < 382; x += ART) tile("cobble", 0, 0, Math.min(ART, 382 - x), Math.min(ART, 110 - y), x, y);
    g.fillStyle = "rgba(20,12,6,0.35)"; g.fillRect(258, 109, 124, 1);
    g.fillStyle = "rgba(0,0,0,0.18)"; [BOARD_BOX, STALL_BOX].forEach((b) => g.fillRect(b.x + 2, b.y + b.h - 3, b.w - 2, 3));
    worldSprite(g, "board", BOARD_BOX.x, BOARD_BOX.y, BOARD_BOX.w, BOARD_BOX.h); worldSprite(g, "stall", STALL_BOX.x, STALL_BOX.y, STALL_BOX.w, STALL_BOX.h);
    worldSprite(g, "fountain", 311, 62); worldSprite(g, "pot_flower", 303, 78); worldSprite(g, "pot_flower", 319, 78);
    worldSprite(g, "lamp", 296, 60); worldSprite(g, "lamp", 328, 60);
  }
  // gölgeler (bina altı)
  g.fillStyle = "rgba(0,0,0,0.09)";
  [HOUSE, SERA, DEPO, COOP_BOX, BARN_BOX].forEach((b) => { g.beginPath(); g.ellipse(b.x + b.w / 2 + 5, b.y + b.h - 1, b.w / 2 + 5, 6, 0, 0, Math.PI * 2); g.fill(); }); // T96: yumuşak dış gölge
  g.fillStyle = "rgba(0,0,0,0.18)";
  [HOUSE, SERA, DEPO, COOP_BOX, BARN_BOX].forEach((b) => { g.beginPath(); g.ellipse(b.x + b.w / 2 + 3, b.y + b.h - 2, b.w / 2, 4, 0, 0, Math.PI * 2); g.fill(); });
  const hn = stageName("house", houseStage(state));
  const farmHouse = farmArt(g, hn, HOUSE); if (!farmHouse) worldSprite(g, hn, HOUSE.x, HOUSE.y, HOUSE.w, HOUSE.h);
  if (seasonId === "winter" && !farmHouse) worldSprite(g, "snow_" + hn, HOUSE.x, HOUSE.y, HOUSE.w, HOUSE.h);
  // T58: ev önü: kapıdan taş patikaya toprak yol, basamak, iki yanda çiçek öbeği ve kaya (bina altı boş kalmasın); mevsime göre çiçek yerine yaprak/kar
  for (let y = HOUSE.y + HOUSE.h - 2; y < PATH_Y; y += 8) tile("dirt", 0, 0, ART, Math.min(8, PATH_Y - y), HOUSE.x + 20, y);
  worldSprite(g, "step", HOUSE.x + 20, HOUSE.y + HOUSE.h - 8);
  const yard = seasonId === "winter" ? "snow_mound" : seasonId === "autumn" ? "leaf_pile" : "flower_bed";
  worldSprite(g, yard, HOUSE.x + 2, HOUSE.y + HOUSE.h - 6); worldSprite(g, seasonId === "summer" ? "flower_bed" : yard, HOUSE.x + 34, HOUSE.y + HOUSE.h - 6);
  if (penOn()) { // hayvan ağılı: zemin, dört kenar çit, köşe direkleri
    g.fillStyle = "rgba(150,110,60,0.35)"; g.fillRect(ANIMAL_PEN.x, ANIMAL_PEN.y, ANIMAL_PEN.w - 2, ANIMAL_PEN.h - 4);
    g.fillStyle = "rgba(230,200,120,0.5)"; [[10, 8], [30, 14], [56, 6], [74, 15], [92, 10], [48, 12]].forEach(([dx, dy]) => g.fillRect(ANIMAL_PEN.x + dx, ANIMAL_PEN.y + dy, 2, 1)); // saman
    for (let x = ANIMAL_PEN.x; x < ANIMAL_PEN.x + ANIMAL_PEN.w - 4; x += ART) worldSprite(g, "fence", x, ANIMAL_PEN.y + ANIMAL_PEN.h - 14); // üst kenar bina, alt kenar çit
    worldSprite(g, "fence_v", ANIMAL_PEN.x - 4, ANIMAL_PEN.y + 2); worldSprite(g, "fence_v", ANIMAL_PEN.x + ANIMAL_PEN.w - 6, ANIMAL_PEN.y + 2);
  }
  // çit: parsellerin alt ve dış kenarı
  for (const r of [parcelA, parcelB]) for (let x = r.x; x < r.x + r.w - 4; x += ART) worldSprite(g, "fence", x, r.y + r.h - 12);
  for (let y = PLOT.y - 4; y < parcelA.y + parcelA.h - 8; y += ART) worldSprite(g, "fence_v", parcelA.x - 8, y);
  for (let y = PLOT.y - 4; y < parcelB.y + parcelB.h - 8; y += ART) worldSprite(g, "fence_v", parcelB.x + parcelB.w - 4, y);
  // T44: ağaçlar, çalı kümeleri ve gölgeleri (mevsime göre yaprak rengi). Gölge: zemine yatık yarı saydam oval, sprite'tan önce çizilir
  const tree = seasonId === "autumn" ? "tree_autumn" : seasonId === "winter" ? "tree_winter" : "tree";
  const shade = (cx, cy, rx, ry, a = 0.2) => { g.fillStyle = `rgba(0,0,0,${a})`; g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); g.fill(); };
  [[238, 122], [238, 150]].forEach(([x, y]) => { shade(x + 9, y + 15, 9, 3); worldSprite(g, tree, x, y); }); // sağ şerit ağaçları (çit dışında)
  for (let y = 176; y < PLAY.y + PLAY.h - 2; y += 14) { shade(246, y + 13, 6, 2, 0.15); worldSprite(g, "hedge", 238, y, 14, 14); } // sağ kenarda çalı çiti: dünya ile meydan arasında net sınır
  [[2, 98, "bush"], [84, 98, "bush"], [226, 98, "bush"]].forEach(([x, y, n]) => { shade(x + 8, y + 14, 7, 2); worldSprite(g, n, x, y); });
  shade(106, 78, 6, 2, 0.15); worldSprite(g, "lamp", 98, 62);
  [["tall_grass", 50, 98], ["flower", 70, 100], ["tuft", 230, 98], ["flower", 96, 100], ["flower", 124, 99], ["tall_grass", 164, 98], ["tuft", 190, 100], ["flower", 208, 99], ["tuft", 2, 214], ["tall_grass", 124, 118], ["flower", 240, 214]]
    .forEach(([n, x, y]) => { if (seasonId !== "winter" || n === "tuft" || n === "tall_grass") worldSprite(g, n, x, y); });
  // Dekor: korkuluk (kod ile çizilir; bina sırası ile patika arasındaki ince çim şeridinde, gölgesiyle)
  shade(62, 106, 5, 1.5, 0.15);
  g.fillStyle = "#6b4a2b"; g.fillRect(61, 98, 2, 8); g.fillRect(56, 100, 12, 2); // direk ve kollar
  g.fillStyle = "#d9b45a"; g.fillRect(55, 102, 3, 2); g.fillRect(66, 102, 3, 2); // saman
  g.fillStyle = "#e8c98c"; g.fillRect(60, 95, 4, 4); g.fillStyle = "#a8472b"; g.fillRect(59, 94, 6, 1); // baş ve şapka
  // T58: ağaç dipleri (sağ şerit): ilkbahar çiçek, yaz kaya, sonbahar yaprak yığını, kış kar yığını
  const baseDeco = { spring: "flower_bed", summer: "rocks", autumn: "leaf_pile", winter: "snow_mound" }[seasonId];
  [[236, 134], [236, 162]].forEach(([x, y]) => { shade(x + 8, y + 14, 7, 2, 0.12); worldSprite(g, baseDeco, x, y); });
  if (tallMode) { // dikey düzende parsel B kısa: altındaki boşluk ağaç, çalı ve çiçekle dolar
    [[150, 250, tree], [196, 262, tree], [166, 288, "bush"], [214, 284, "bush"], [178, 268, baseDeco], [124, 282, "flower"], [226, 248, baseDeco]].forEach(([x, y, n]) => { shade(x + 8, y + 14, n === tree ? 9 : 7, n === tree ? 3 : 2, 0.15); worldSprite(g, n, x, y); });
  }
  buildSea(g, seasonId);
  // sabit rastgele serpiştirme (aynı yerde, her açılışta aynı)
  let seed = 7; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  for (let n = 0; n < 50; n++) {
    const x = Math.floor(rnd() * 24) * ART, y = Math.floor(rnd() * (tallMode ? 26 : 17)) * ART, k = rnd();
    if (!free(x, y)) continue;
    const name = k < 0.55 ? "tuft" : k < 0.8 && seasonId !== "winter" ? "flower" : "stone";
    g.globalAlpha = seasonId === "winter" && name === "tuft" ? 0.4 : 1;
    worldSprite(g, name, x + Math.floor(rnd() * 8) - 4, y + Math.floor(rnd() * 8) - 4);
    g.globalAlpha = 1;
  }
  // T96: mevsim süsleri (çim üstüne küçük pikseller; arka plan önbellekte, kare başı maliyet yok)
  { const cols = { spring: ["#f7b6d2", "#ffffff", "#fff2a8"], summer: ["#ffd84a", "#ff8a5c"], autumn: ["#d9822b", "#b5481f", "#e8b04a"], winter: ["#ffffff", "#dfeaf5"] }[seasonId];
    let k = 29; const r = () => (k = (k * 1664525 + 1013904223) >>> 0) / 4294967296;
    for (let n = 0; n < 90; n++) {
      const x = Math.floor(r() * (PLAY.w + 128)), y = Math.floor(r() * (tallMode ? 330 : 250)), col = cols[Math.floor(r() * cols.length)];
      if (!free(x - 4, y - 4)) continue;
      g.fillStyle = col; if (seasonId === "winter") g.fillRect(x, y, 3, 1); else if (seasonId === "autumn") { g.fillRect(x, y, 2, 2); g.fillRect(x + 2, y + 1, 1, 1); } else g.fillRect(x, y, 1, 1);
    } }
  [[160, 130, "bush"], [4, 232, "bush"]].forEach(([x, y]) => { if (free(x, y)) { shade(x + 8, y + 14, 7, 2); worldSprite(g, "bush", x, y); } }); // T96: ek çalı
  return c;
}

function drawBackground(seasonCol, season) {
  if (!ready(images.seasons) || !ready(images.world) || !ready(images.sea)) return false;
  const st = houseStage(state), pn = penOn() ? 1 : 0, e = bgCache[season.id]; // ev aşaması değişince arka plan yeniden kurulur
  if (!e || e.stage !== st || e.pen !== pn) bgCache[season.id] = { stage: st, pen: pn, c: buildBackground(seasonCol, season.id) };
  ctx.drawImage(bgCache[season.id].c, 0, 0);
  return true;
}

// T56: hareketli karakterler. chars.png: satır = rol, sütun = CHAR_COLS; sağa bakar (sola bakarken yatay çevrilir).
const CHAR_ROWS = ["farmer", "planter", "seller", "fisher", "coord", "trader", "miner"];
const CHAR_COLS = ["down0", "down1", "down2", "down3", "up0", "up1", "up2", "up3", "side0", "side1", "side2", "side3", "dig0", "dig1", "pull0", "pull1", "give0", "give1", "fish0", "fish1"];
const STRIDE_PX = 4.5; // yürüme karesi: bu kadar yolda bir kare ilerler (hızla orantılı: ayaklar kaymaz)
const motion = {}; // key -> { x, y, dist, dir, face, moving }: önceki konumdan hız, yön ve katedilen yol
function trackMotion(key, x, y) {
  const m = motion[key] || (motion[key] = { x, y, dist: 0, dir: "down", face: 1, moving: false }), dx = x - m.x, dy = y - m.y, d = Math.hypot(dx, dy);
  m.moving = d > 0.04;
  if (m.moving) { m.dist += d; if (Math.abs(dy) > Math.abs(dx) * 1.2) m.dir = dy > 0 ? "down" : "up"; else { m.dir = "side"; m.face = dx >= 0 ? 1 : -1; } }
  m.x = x; m.y = y;
  return m;
}
// Tek karakteri çizer: row rol, frame CHAR_COLS adı, face yön (±1), (x, y) eski 16x16 kutunun sol üstü.
// Kareler 32x32 (Pixellab); ayaklar kutunun altına, gövde kutunun ortasına oturur (CHAR_DX, CHAR_DY).
const CHAR_ART = 32, CHAR_DX = -8, CHAR_DY = -15;
const CHAR_SCALE = { coord: 0.82 }; // koordinatör karesi hücreyi tam doldurur (geniş şapka, defter); diğer rollerle aynı boyda görünsün diye ayak ucundan küçültülür
function drawChar(row, frame, face, x, y) {
  const col = CHAR_COLS.indexOf(frame);
  if (col < 0 || row < 0) return;
  const sc = CHAR_SCALE[CHAR_ROWS[row]] || 1, sz = CHAR_ART * sc, dx = x + CHAR_DX + (CHAR_ART - sz) / 2, dy = y + CHAR_DY + CHAR_ART - sz;
  ctx.save();
  if (face < 0) { ctx.translate(dx + sz, 0); ctx.scale(-1, 1); ctx.drawImage(images.chars, col * CHAR_ART, row * CHAR_ART, CHAR_ART, CHAR_ART, 0, dy, sz, sz); }
  else ctx.drawImage(images.chars, col * CHAR_ART, row * CHAR_ART, CHAR_ART, CHAR_ART, dx, dy, sz, sz);
  ctx.restore();
}
const walkFrame = (m) => `${m.dir}${Math.floor(m.dist / STRIDE_PX) % 4}`;
const idleFrame = (m) => `${m.dir}1`;
const actFrame = (kind, now, k = 0) => `${kind}${Math.floor(now * 3 + k) % 2}`;

// Yardımcılar dünyada görünür: sayısı kadar küçük figür (en çok 5); konum zamandan hesaplanır, durum saklanmaz.
// Önce her türden bir tane, kalan yer fazladan çiftçilere gider. Hareket ederken yürür, durunca işine göre çalışır (ekici kazar, çiftçi çeker, satıcı uzatır, balıkçı olta atar).
const HELPER_POSE = { farmer: "pull", planter: "dig", seller: "give", fisher: "fish", coord: null };
// Çiftçi (en çok 2) ve ekici (en çok 1) farm.js'deki walkers konumunda çizilir: iş açılınca o tarlaya yürür, varınca çalışır, ekin o anda toplanır / ekilir.
const walkerAt = (role, idx) => walkers[role + idx] || walkerHome(role, idx);
function drawHelpers() {
  if (!ready(images.chars)) return;
  const kinds = [];
  const nf = Math.min(state.farmers, WALKERS.farmer);
  if (nf > 0) kinds.push("farmer");
  for (const id of ["planter", "seller", "fisher", "coord"]) if (state.helpers[id] > 0) kinds.push(id);
  for (let n = 1; n < nf; n++) kinds.push("farmer");
  const now = Date.now() / 1000, seen = {};
  kinds.forEach((id, k) => {
    seen[id] = (seen[id] || 0) + 1;
    let x, y, w = null;
    if (id === "farmer" || id === "planter") {
      w = walkerAt(id, seen[id] - 1); x = w.x; y = w.y;
    } else if (id === "seller" && LAYOUT.mode === "wide") { // geniş düzende satıcı meydanda dolaşır, ara ara durup satış yapar
      const p = sellerPlazaPos(now); x = p.x; y = PLAZA.y;
    } else if (id === "seller") {
      const s = (Math.sin(now * 0.5) + 1) / 2;
      x = DEPO.x - 8 + s * 30; y = DEPO.y + DEPO.h + 12;
    } else if (id === "coord") { // depo ile kümes arasındaki patikada gezer, uçlarda durup kâğıdına bakar
      const s = (Math.sin(now * 0.4) + 1) / 2;
      x = 114; y = PLOT.y + 4 + s * 60;
    } else if (state.boss.phase === "demand" && LAYOUT.mode !== "wide") { // dikey düzende Kraken çıkınca balıkçı iskeleyi bırakır; geniş düzende iskelede kalır
      x = PLAY.x + PLAY.w - 18; y = PLAY.y + 4;
    } else { x = PIER.x + 16; y = PIER.y - 2; }
    const m = trackMotion(id + seen[id] + k, x, y), row = CHAR_ROWS.indexOf(id), work = id === "fisher" && state.boss.phase === "demand" && LAYOUT.mode !== "wide" ? null : HELPER_POSE[id];
    // seller ve coord kenarlarda yavaşlar: çok yavaşken "durdu" sayılıp işine geçer
    const frame = m.moving ? walkFrame(m) : (w ? w.working : work) ? actFrame(work, now, k) : idleFrame(m);
    ctx.fillStyle = "rgba(0,0,0,0.2)"; ctx.fillRect(Math.round(x) + 3, Math.round(y) + 14, 10, 2);
    drawChar(row, frame, m.face, Math.round(x), Math.round(y));
  });
}

// Patikada gezinen hayvanlar (en çok 4); konum zamanla hesaplanır, durum saklanmaz. Tavuklar kümesin, inekler ahırın altında.
// animals.png: satır tavuk/inek; sütun 0 duruş, 1 adım, 2-3 yemleme/otlama. Arada durup yem yer (tavuk gagalar, inek otlar).
function drawRoamers(sprite, n, x0, x1, y0, y1, speed) {
  if (!ready(images.animals)) return;
  const now = Date.now() / 1000, row = ROAMERS[sprite].row;
  for (let k = 0; k < n; k++) {
    const ph = k * 1.9, x = x0 + ((Math.sin(now * speed + ph) + 1) / 2) * (x1 - x0), y = y0 + ((Math.sin(now * speed * 0.66 + ph * 2) + 1) / 2) * (y1 - y0) - animalHop(sprite, k, now); // T72: tıklanınca zıplar
    const m = trackMotion(sprite + k, x, y), grazing = ((now * 0.18 + k * 0.37) % 1) < (row ? 0.4 : 0.25);
    const col = grazing ? 2 + Math.floor(now * (row ? 1.4 : 5) + k) % 2 : m.moving ? Math.floor(m.dist / 3) % 2 : 0, face = m.face;
    ctx.fillStyle = "rgba(0,0,0,0.2)"; ctx.fillRect(Math.round(x) + 4, Math.round(y) + 14, 8, 2);
    ctx.save();
    if (face < 0) { ctx.translate(Math.round(x) + ART, 0); ctx.scale(-1, 1); ctx.drawImage(images.animals, col * ART, row * ART, ART, ART, 0, Math.round(y), ART, ART); }
    else ctx.drawImage(images.animals, col * ART, row * ART, ART, ART, Math.round(x), Math.round(y), ART, ART);
    ctx.restore();
  }
}
function drawHens() { if (ready(images.animals)) drawRoamers("hen", Math.min(state.hens, 4), ROAMERS.hen.x0, ROAMERS.hen.x1, ROAMERS.hen.y0, ROAMERS.hen.y1, 0.35); }
function drawSheep() { if (ready(images.animals) && state.sheep > 0) { const r = ROAMERS.sheep; drawRoamers("sheep", r.count(), r.x0, r.x1, r.y0, r.y1, r.speed); } }
// Köpek: kodla çizilen kozmetik gezgin (kayıt yok); durunca kuyruk sallar, yürürken bacaklar değişir
function drawDog() {
  const now = Date.now() / 1000, r = ROAMERS.dog, p = roamerXY("dog", 0, now), x = Math.round(p.x), y = Math.round(p.y) - animalHop("dog", 0, now);
  const m = trackMotion("dog0", p.x, p.y), step = m.moving ? Math.floor(m.dist / 2) % 2 : 0, wag = !reducedMotion() && Math.floor(now * 6) % 2;
  ctx.fillStyle = "rgba(0,0,0,0.2)"; ctx.fillRect(x + 3, y + 14, 10, 2);
  ctx.save(); if (m.face < 0) { ctx.translate(x * 2 + 16, 0); ctx.scale(-1, 1); }
  ctx.fillStyle = "#8a5a2b"; ctx.fillRect(x + 4, y + 7, 7, 4); ctx.fillRect(x + 10, y + 5, 4, 4); // gövde, baş
  ctx.fillStyle = "#5a3a1a"; ctx.fillRect(x + 13, y + 5, 1, 3); ctx.fillRect(x + 10, y + 5, 2, 1); // kulak
  ctx.fillRect(x + 4 + step, y + 11, 1, 3); ctx.fillRect(x + 9 - step, y + 11, 1, 3); // bacaklar
  ctx.fillStyle = "#8a5a2b"; ctx.fillRect(x + 3, y + (wag ? 5 : 6), 1, 2); // kuyruk
  ctx.fillStyle = "#111"; ctx.fillRect(x + 13, y + 6, 1, 1); ctx.fillRect(x + 14, y + 7, 1, 1); // göz, burun
  ctx.restore();
}
// Kedi: köpek gibi kodla çizilen kozmetik gezgin (kayıt yok); durunca kuyruk kıvrılır, yürürken bacaklar değişir
function drawCat() {
  const now = Date.now() / 1000, p = roamerXY("cat", 0, now), x = Math.round(p.x), y = Math.round(p.y) - animalHop("cat", 0, now);
  const m = trackMotion("cat0", p.x, p.y), step = m.moving ? Math.floor(m.dist / 2) % 2 : 0, wag = !reducedMotion() && Math.floor(now * 3) % 2;
  ctx.fillStyle = "rgba(0,0,0,0.2)"; ctx.fillRect(x + 3, y + 14, 9, 2);
  ctx.save(); if (m.face < 0) { ctx.translate(x * 2 + 16, 0); ctx.scale(-1, 1); }
  ctx.fillStyle = "#c98a3d"; ctx.fillRect(x + 4, y + 8, 6, 4); ctx.fillRect(x + 9, y + 6, 4, 4); // gövde, baş
  ctx.fillRect(x + 9, y + 5, 1, 1); ctx.fillRect(x + 12, y + 5, 1, 1); // kulaklar
  ctx.fillRect(x + 4 + step, y + 12, 1, 2); ctx.fillRect(x + 8 - step, y + 12, 1, 2); // bacaklar
  ctx.fillRect(x + 3, y + 5, 1, 4); ctx.fillRect(x + 2 + (wag ? 1 : 0), y + 5, 1, 1); // dik kuyruk
  ctx.fillStyle = "#111"; ctx.fillRect(x + 12, y + 7, 1, 1); // göz
  ctx.restore();
}
// T98: kovanlar (evin önünde, patikanın üstünde) ve çevresinde dönen arılar; hareketi azalt/düşük güçte arı yok, kışın kovan sessiz
const hiveXY = (k) => ({ x: 6 + k * 15, y: 88 });
function drawHives() {
  const n = Math.min(state.hives || 0, 3); if (!n || !ready(images.world)) return;
  const now = Date.now() / 1000, bees = !reducedMotion() && !perfLite() && (HIVE.rate[currentSeason(state).id] || 0) > 0;
  for (let k = 0; k < n; k++) {
    const h = hiveXY(k); ctx.fillStyle = "rgba(0,0,0,0.2)"; ctx.fillRect(h.x + 3, h.y + 14, 10, 2);
    worldSprite(ctx, "hive", h.x, h.y);
    if (!bees) continue;
    for (let b = 0; b < 2; b++) { const a = now * (1.6 + b * 0.7) + k * 2 + b * 3, bx = Math.round(h.x + 8 + Math.cos(a) * (7 + b * 2)), by = Math.round(h.y + 6 + Math.sin(a * 1.3) * (4 + b)); ctx.fillStyle = "#2b1d0e"; ctx.fillRect(bx, by, 2, 1); ctx.fillStyle = "#ffd54f"; ctx.fillRect(bx, by - 1, 1, 1); }
  }
}
// T98: koyun yem göstergesi: ağılın sağ alt köşesinde yün simgesi ve yem hakkı kutuları (renk + dolu kutu sayısı)
function drawSheepGauge() {
  if (!(state.sheep > 0) || !penOn()) return;
  const x = ANIMAL_PEN.x + ANIMAL_PEN.w - 34, y = ANIMAL_PEN.y + ANIMAL_PEN.h - 8;
  ctx.fillStyle = "rgba(20,12,6,0.7)"; ctx.fillRect(x - 1, y - 1, 6 + PEN.woolPerFeed * 4 + 8, 8);
  drawItemIcon("wool", x, y - 1, 7);
  for (let k = 0; k < PEN.woolPerFeed; k++) { ctx.fillStyle = k < state.sheepFeed ? "#e8e0d0" : "#6b5a40"; ctx.fillRect(x + 9 + k * 4, y + 1, 3, 4); }
}
function drawCows() { if (ready(images.animals) && state.barn) drawRoamers("cow", Math.min(state.cows, 4), ROAMERS.cow.x0, ROAMERS.cow.x1, ROAMERS.cow.y0, ROAMERS.cow.y1, 0.22); }

// T59: kapı önü hayvanları: n tane, x0'dan başlayarak; durur, ara sıra yem/ot yer (animals.png satır 0 tavuk, 1 inek; sütun 0 duruş, 2-3 yemleme)
function doorAnimals(row, n, x0, y0, gap) {
  if (!ready(images.animals)) return;
  const now = Date.now() / 1000;
  for (let k = 0; k < n; k++) {
    const eating = ((now * 0.2 + k * 0.45) % 1) < (row ? 0.45 : 0.3), col = eating ? 2 + Math.floor(now * (row ? 1.4 : 5) + k) % 2 : 0, x = x0 + k * gap;
    ctx.fillStyle = "rgba(0,0,0,0.2)"; ctx.fillRect(x + 4, y0 + 14, 8, 2);
    ctx.drawImage(images.animals, col * ART, row * ART, ART, ART, x, y0, ART, ART);
  }
}
// Evin bacasından duman: her baca için üç yumuşak tütün, rüzgârla sağa kayar; kışın daha yoğun. Konum zamandan hesaplanır, durum saklanmaz.
function drawChimneySmoke() {
  const now = Date.now() / 1000, winter = isWinter(), stack = houseStage(state) >= 2 ? [[34, 0], [11, 0]] : [[35, 0]];
  stack.forEach(([dx, dy], c) => {
    for (let k = 0; k < 3; k++) {
      const t = (now * 0.35 + k / 3 + c * 0.2) % 1, sz = 2 + Math.round(t * 3), x = HOUSE.x + dx + Math.round(t * 7 + Math.sin(now + k * 2 + c) * 1.5), y = HOUSE.y + dy - 2 - Math.round(t * 16);
      ctx.fillStyle = `rgba(243,234,210,${((winter ? 0.75 : 0.5) * (1 - t)).toFixed(3)})`; ctx.fillRect(x, y, sz, sz);
    }
  });
}

// Bina altı etiketi (tek satır, bina genişliğinde): yığılmaz, en çok bina genişliği + 4 px
function buildingLabel(b, text, fill) {
  ctx.font = "8px monospace";
  if (text.startsWith("+") && ctx.measureText(text).width > b.w - 2) text = text.slice(1); // T47: sığmayan etiket "+" işaretini bırakır, yazı sıkışmaz
  ctx.fillStyle = fill || "rgba(0,0,0,0.55)"; ctx.fillRect(b.x, b.y + b.h, b.w, 11);
  ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.fillText(text, b.x + b.w / 2, b.y + b.h + 9, b.w - 2); ctx.textAlign = "left";
}
function drawWorld(seasonCol) {
  const sprite = (name, b, alpha = 1) => { if (ready(images.world)) { ctx.globalAlpha = alpha; ctx.drawImage(images.world, WORLD_ICONS.indexOf(name) * ART, 0, ART, ART, b.x, b.y, b.w, b.h); ctx.globalAlpha = 1; } };
  drawChimneySmoke();
  if (state.greenhouse > 0) { const gn = stageName("greenhouse", Math.min(2, state.greenhouse - 1)); if (!farmArt(ctx, gn, SERA)) sprite(gn, SERA); snowCap(ctx, gn, SERA); buildingLabel(SERA, `Sera sv${state.greenhouse}`); }
  else { sprite("hedge", { x: SERA.x + 4, y: SERA.y + 24, w: 20, h: 20 }); sprite("hedge", { x: SERA.x + 26, y: SERA.y + 24, w: 20, h: 20 }); sprite("pot_flower", { x: SERA.x + 16, y: SERA.y + 12, w: 16, h: 16 }); }
  if (ready(images.world)) {
    if (!farmArt(ctx, "depo", DEPO)) sprite("depo", DEPO); // pixelapi görseli; yüklenmezse eski çizim yedek
    const f = depoFill(state); if (f) sprite("depo_fill" + f, DEPO); snowCap(ctx, "depo", DEPO);
  }
  else { ctx.fillStyle = "#a8723a"; ctx.fillRect(DEPO.x, DEPO.y, DEPO.w, DEPO.h); }
  buildingLabel(DEPO, "DEPO");
  drawCoop();
  drawBarn();
  drawPier();
}

// Balık vurunca karakterin başında "!" balonu
function drawBiteBubble(pl) {
  const x = Math.round(pl.x - 6), y = Math.round(pl.y - PLAYER_SIZE / 2 - 32 - (Math.floor(Date.now() / 120) % 2));
  ctx.fillStyle = "#2b1d14"; ctx.fillRect(x - 1, y - 1, 14, 16); ctx.fillRect(x + 3, y + 15, 4, 3);
  ctx.fillStyle = "#fff"; ctx.fillRect(x, y, 12, 14); ctx.fillRect(x + 4, y + 14, 2, 3);
  ctx.fillStyle = "#e53935"; ctx.fillRect(x + 5, y + 2, 2, 7); ctx.fillRect(x + 5, y + 10, 2, 2);
}

function drawPier() {
  const p = PIER;
  ctx.fillStyle = "#4a2f17"; ctx.fillRect(p.x + 14, p.y, 20, 10); // iskele gölgesi ve çerçevesi
  ctx.fillStyle = "#8a5a2b"; ctx.fillRect(p.x + 15, p.y, 18, 9); ctx.fillRect(p.x, p.y + 9, p.w, 11); // uzun sal ve kumsala bakan geniş güverte
  ctx.fillStyle = "#a97a45"; for (let k = 0; k < 4; k++) ctx.fillRect(p.x + 16 + k * 4, p.y + 1, 3, 7);
  for (let k = 0; k < 11; k++) ctx.fillRect(p.x + 1 + k * 4, p.y + 10, 3, 9);
  ctx.fillStyle = "#4a2f17"; ctx.fillRect(p.x + 13, p.y + 1, 2, 3); ctx.fillRect(p.x + 33, p.y + 1, 2, 3); ctx.fillRect(p.x + 13, p.y + 7, 2, 3); ctx.fillRect(p.x + 33, p.y + 7, 2, 3); // direkler
  const f = state.fishing;
  if (f) {
    const bite = f.phase === "bite", bob = bite ? Math.floor(Date.now() / 80) % 2 * 2 : Math.floor(Date.now() / 700) % 2;
    const pl = state.player, bx = p.x + 24, by = p.y - 6 + bob, tip = { x: pl.x + pl.facing * 11, y: pl.y - 10 };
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
  ctx.font = "8px monospace"; ctx.textAlign = "center";
  ctx.fillStyle = "#1f2b36"; ctx.fillText("İSKELE", p.x + p.w / 2 + 1, p.y + p.h + 1); ctx.fillStyle = "#fff"; ctx.fillText("İSKELE", p.x + p.w / 2, p.y + p.h);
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
  if (ready(images.crops) && row < images.crops.naturalHeight / ART) { ctx.fillStyle = "#2b1d14"; ctx.fillRect(b.x + 1, y - 3, 11, 12); drawHarvest(row, b.x + 2 - 2, y - 4, 14, 14); }
  if (low && (!empty || Math.floor(Date.now() / 450) % 2 === 0)) { // uyarı rozeti: tavan köşesinde kırmızı "!" (2 metreden görünür)
    const bx = b.x + b.w - 14, by = b.y + 4;
    ctx.fillStyle = "#fff"; ctx.fillRect(bx - 1, by - 1, 12, 12); ctx.fillStyle = empty ? "#e53935" : "#ff9800"; ctx.fillRect(bx, by, 10, 10);
    ctx.fillStyle = "#fff"; ctx.fillRect(bx + 4, by + 2, 2, 4); ctx.fillRect(bx + 4, by + 7, 2, 2);
  }
}
const feedGaugeText = (b, n, id, per, label) => { if (n <= 0) return null; const stock = state.inventory[id] || 0; return { ...b, text: `${label} yemi (${cropInfo(id).name}): ${stock}/${n * per}${stock < n * per ? " azalıyor" : ""}` }; };
function drawBarn() {
  const b = BARN_BOX;
  const bn = stageName("barn", barnStage(state));
  if (ready(images.world)) { ctx.globalAlpha = state.barn ? 1 : 0.5; if (!farmArt(ctx, bn, b)) ctx.drawImage(images.world, WORLD_ICONS.indexOf(bn) * ART, 0, ART, ART, b.x, b.y, b.w, b.h); snowCap(ctx, bn, b); ctx.globalAlpha = 1; if (state.barn) doorAnimals(1, Math.min(2, state.cows), b.x + 14, b.y + 24, 17); }
  else { ctx.fillStyle = state.barn ? "#7a3b24" : "#4a4033"; ctx.fillRect(b.x, b.y + 8, b.w, b.h - 8); }
  const cc = cowCost(state);
  buildingLabel(b, !state.barn ? `Ahır ${formatNumber(BARN.barnCost)}` : cc === Infinity ? `İnek x${state.cows}` : `+İnek ${formatNumber(cc)}`, state.barn ? "rgba(122,59,36,0.8)" : "rgba(0,0,0,0.55)");
  if (state.barn) feedGauge(b, state.cows, BARN.feed, BARN.feedReserve);
}

function drawCoop() {
  const c = COOP_BOX;
  const cn = stageName("coop", coopStage(state));
  if (ready(images.world)) { if (!farmArt(ctx, cn, c)) ctx.drawImage(images.world, WORLD_ICONS.indexOf(cn) * ART, 0, ART, ART, c.x, c.y, c.w, c.h); snowCap(ctx, cn, c); doorAnimals(0, state.hens >= 4 ? 2 : state.hens >= 2 ? 1 : 0, c.x + 12, c.y + 30, 12); }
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
    if (ready(images.seasons)) { for (let y = 0; y < r.h; y += ART) for (let x = 0; x < r.w; x += ART) ctx.drawImage(images.seasons, seasonCol * ART, grassRow(i + x / ART, i + y / ART) * ART, ART, ART, r.x + x, r.y + y, ART, ART); }
    ctx.fillStyle = "rgba(0,0,0,0.12)"; ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.fillStyle = "#6b4220"; // çıta: köşe direkleri ve kesik çizgili kenar
    for (let x = 0; x < r.w; x += 6) { ctx.fillRect(r.x + x, r.y, 3, 2); ctx.fillRect(r.x + x, r.y + r.h - 2, 3, 2); }
    for (let y = 0; y < r.h; y += 6) { ctx.fillRect(r.x, r.y + y, 2, 3); ctx.fillRect(r.x + r.w - 2, r.y + y, 2, 3); }
    ctx.fillStyle = "#4a2f17"; [[0, 0], [r.w - 4, 0], [0, r.h - 4], [r.w - 4, r.h - 4]].forEach(([dx, dy]) => ctx.fillRect(r.x + dx, r.y + dy, 4, 4));
    if (!nxt) { // T58: sıradaki olmayan kapalı arsada küçük süs (tıklanamaz); mevsime ve sıraya göre çiçek/kaya/yığın
      if (ready(images.world)) { const sid = currentSeason(state).id, pick = i % 2 ? "rocks" : { spring: "flower_bed", summer: "flower_bed", autumn: "leaf_pile", winter: "snow_mound" }[sid]; ctx.drawImage(images.world, WORLD_ICONS.indexOf(pick) * ART, 0, ART, ART, r.x + (r.w - ART) / 2, r.y + (r.h - ART) / 2 + 2, ART, ART); }
      continue;
    }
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
  const ph = (Math.sin(Date.now() / 230) + 1) / 2, on = ph > 0.5; // T57: sert yanıp sönme yerine yumuşak nabız
  ctx.fillStyle = `rgba(255,224,130,${(0.06 + 0.14 * ph).toFixed(3)})`; ctx.fillRect(r.x + 3, r.y + 3, r.w - 6, r.h - 6); // iç parıltı
  ctx.fillStyle = "#2b1d14"; // dış koyu kenar
  ctx.fillRect(r.x, r.y, r.w, 1); ctx.fillRect(r.x, r.y + r.h - 1, r.w, 1); ctx.fillRect(r.x, r.y, 1, r.h); ctx.fillRect(r.x + r.w - 1, r.y, 1, r.h);
  ctx.fillStyle = `rgb(${Math.round(251 - 4 * ph)},${Math.round(232 - 39 * ph)},${Math.round(138 - 131 * ph)})`; // #fbe88a ile #ffc107 arası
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
  const p = state.player, m = trackMotion("player", p.x, p.y), now = performance.now(), act = playerAct && !m.moving && now - playerAct.t < 360 ? playerAct : null;
  if (m.moving) playerAct = null;
  const face = m.moving && m.dir === "side" ? m.face : p.facing < 0 ? -1 : 1;
  const x = Math.round(p.x - PLAYER_SIZE / 2), y = Math.round(p.y - PLAYER_SIZE / 2);
  ctx.fillStyle = "rgba(0,0,0,0.25)"; ctx.beginPath(); ctx.ellipse(p.x, y + PLAYER_SIZE - 1, 6, 2, 0, 0, Math.PI * 2); ctx.fill(); // ayak gölgesi
  if (ready(images.chars)) {
    const frame = act ? `${act.kind}${Math.floor((now - act.t) / 180) % 2}` : m.moving ? walkFrame(m) : idleFrame(m);
    drawChar(0, frame, act ? (p.facing < 0 ? -1 : 1) : face, x, y);
  } else { ctx.fillStyle = "#3f6fb5"; ctx.fillRect(x + 8, y + 4, 16, 24); }
  // çanta: sırtta küçük simge (doluyken kırmızı nokta); sayı panelde
  if (carryCount(state) > 0 && ready(images.ui)) {
    const bx = p.facing > 0 ? x - 4 : x + PLAYER_SIZE - 4, by = y + 6;
    ctx.drawImage(images.ui, UI_ICONS.indexOf("bag") * ART, 0, ART, ART, bx, by, 8, 8);
    if (carryCount(state) >= carryCap(state)) { ctx.fillStyle = "#2b1d14"; ctx.fillRect(bx + 4, by - 1, 5, 5); ctx.fillStyle = "#e53935"; ctx.fillRect(bx + 5, by, 3, 3); }
  }
}

// T43/T60: tarla içi bitki yoğunluğu. Sıra ürünleri (havuç, domates, patates, çilek, biber) 4x3 küçük bitki (8x8), uzun ürünler (mısır, üzüm, elma) 4x2 ince bitki (8x16),
// yayılan ürünler (kabak, kavun, lahana) 2-4 büyük bitki. Doluluk büyümeyle artar; olgunlukta ızgara tam dolu; gövdenin üst yarısı rüzgârla hafifçe sallanır.
// Küçük bitki görselleri assets/cropmini.png (gen_assets.py, manifest kinds); satır = ürünün büyük sprite satırı.
const CROP_KIND = { carrot: "sq", tomato: "sq", potato: "sq", strawberry: "sq", pepper: "sq", corn: "tall", grape: "tall", apple: "tall", lavender: "tall", saffron: "sq" };
const MINI_FILL = { sq: [[0, 2, 5, 7, 8, 10], [0, 2, 3, 4, 5, 7, 8, 9, 10], [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]], tall: [[0, 2, 5, 7], [0, 1, 3, 4, 6, 7], [0, 1, 2, 3, 4, 5, 6, 7], [0, 1, 2, 3, 4, 5, 6, 7]] };
function drawCropField(frame, row, r, id, plotIdx) {
  const sx = frame * ART, sy = row * ART, big = r.w > 40, kind = CROP_KIND[id];
  if (big || !kind || !ready(images.cropmini)) { drawCropBig(frame, row, r); return; } // büyük (eski/özel) tarla boyutu ve yayılan ürünler
  const ox = Math.round((r.w - 32) / 2), oy = Math.round((r.h - 32) / 2), tall = kind === "tall", w = 8, h = tall ? 16 : 8, cols = 4, sheetX = (tall ? 32 : 0) + frame * 8, sheetY = row * 16, half = h >> 1, t = Date.now() / 1000;
  for (const k of MINI_FILL[kind][frame]) {
    const c = k % cols, rr = Math.floor(k / cols), hash = (plotIdx * 7 + k * 5) % 4;
    const x = r.x + ox + c * 8, y = r.y + oy + (tall ? rr * 11 : 1 + rr * 8 + (hash === 0 ? 1 : 0));
    const sway = frame > 0 && !REDUCE_MOTION && Math.sin(t * 1.7 + c * 0.9 + rr * 0.55 + plotIdx * 1.3) > 0.5 ? 1 : 0;
    ctx.drawImage(images.cropmini, sheetX, sheetY, w, half, x + sway, y, w, half);          // üst yarı: sallanır
    ctx.drawImage(images.cropmini, sheetX, sheetY + half, w, h - half, x, y + half, w, h - half);
  }
}
function drawCropBig(frame, row, r) {
  const sx = frame * ART, sy = row * ART;
  if (r.w > 40) { ctx.drawImage(images.crops, sx, sy, ART, ART, r.x, r.y, r.w, r.h); return; }
  const ox = Math.round((r.w - 32) / 2), oy = Math.round((r.h - 32) / 2); // 38 px tarlada ortalanır
  CROP_FIELD[frame].forEach(([dx, dy]) => ctx.drawImage(images.crops, sx, sy, ART, ART, r.x + ox + dx, r.y + oy + dy, ART, ART));
}
const CROP_FIELD = [[[8, 3], [8, 14]], [[1, 1], [15, 1], [8, 13]], [[0, 0], [16, 0], [0, 12], [16, 12]], [[0, 0], [16, 0], [0, 12], [16, 12]]]; // yayılan ürünler: kare başına bitki konumları (filiz az, olgun dolu)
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
  // T68: fenerler ipten sarkar (akşam parlar), patikada yemek masaları (örtü, ekmek, meyve)
  const night = typeof nightFactor === "function" ? nightFactor(dayPhase(state)) : 0;
  for (let k = 0; k < 6; k++) {
    const x = 20 + k * 40, y = y0 + Math.sin(x / PLAY.w * Math.PI) * 5 + 1, sway = reducedMotion() ? 0 : Math.round(Math.sin(t * 1.6 + k));
    if (night > 0.05) { ctx.fillStyle = `rgba(251,232,138,${(0.18 * night).toFixed(3)})`; ctx.fillRect(x - 7 + sway, y - 2, 15, 18); }
    ctx.fillStyle = "#2b1d14"; ctx.fillRect(x + sway, y, 1, 3); ctx.fillRect(x - 2 + sway, y + 3, 5, 8);
    ctx.fillStyle = k % 2 ? "#e53935" : "#f59a4a"; ctx.fillRect(x - 1 + sway, y + 4, 3, 6); ctx.fillStyle = "#fbe88a"; ctx.fillRect(x + sway, y + 6, 1, 2);
  }
  for (const tx of [30, 150, 214]) {
    const ty = PATH_Y + 3;
    ctx.fillStyle = "#2b1d14"; ctx.fillRect(tx - 1, ty - 1, 24, 11); ctx.fillStyle = "#8b5a2b"; ctx.fillRect(tx, ty + 6, 22, 3); // masa ve ayak
    ctx.fillStyle = "#f2f7fa"; ctx.fillRect(tx, ty, 22, 6); ctx.fillStyle = "#e53935"; for (let q = 0; q < 22; q += 4) ctx.fillRect(tx + q, ty + 4, 2, 2); // örtü
    ctx.fillStyle = "#c9955a"; ctx.fillRect(tx + 2, ty - 2, 6, 3); ctx.fillStyle = "#e53935"; ctx.fillRect(tx + 11, ty - 2, 3, 3); ctx.fillStyle = "#f4d03f"; ctx.fillRect(tx + 16, ty - 2, 3, 3); // ekmek, elma, armut
  }
  // konfeti: zamandan hesaplanan düşen küçük kareler
  for (let k = 0; k < (reducedMotion() ? 0 : 28); k++) {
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

// Savaş izi tarla (BOSS): dağılmış = taş/kırık çit, yok olmuş = kara çukur, yeniden kuruluyor = kalan süre; altta onarım bedeli
function drawBrokenPlot(r, bk, i) {
  const cx = Math.round(r.x + r.w / 2), cy = Math.round(r.y + r.h / 2);
  ctx.fillStyle = bk.t === 2 ? "rgba(15,8,4,0.85)" : "rgba(40,28,20,0.55)"; ctx.fillRect(r.x, r.y, r.w, r.h);
  ctx.fillStyle = "#6e5a46"; if (bk.t === 1) { ctx.fillRect(cx - 8, cy - 4, 5, 3); ctx.fillRect(cx + 2, cy + 1, 6, 3); ctx.fillRect(cx - 3, cy + 5, 4, 2); }
  ctx.font = "8px monospace"; ctx.textAlign = "center"; ctx.fillStyle = "#ffd54f";
  ctx.fillText(bk.t === 3 ? `${Math.ceil(bk.left)} sn` : `${formatNumber(plotRepairCost(state, i))}`, cx, r.y + r.h - 3);
  ctx.fillStyle = bk.t === 3 ? "#8bc34a" : "#ff8a65"; ctx.fillText(bk.t === 3 ? "kuruluyor" : bk.t === 2 ? "yok oldu" : "dağıldı", cx, cy - 1);
  ctx.textAlign = "left";
}
