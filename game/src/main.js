const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
let state = loadGame();
let last = performance.now();
let sinceSave = 0;
let notice = null; // { text, until }

function formatDuration(sec) {
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60);
  return h ? `${h} sa ${m} dk` : m ? `${m} dk` : `${Math.floor(sec)} sn`;
}

function notify(text, ms = 3000) {
  notice = { text, until: Date.now() + ms };
}

// Çevrimdışı/arka planda geçen süreyi oynat ve özetini göster
function catchUp() {
  const away = simulateOffline(state, Date.now());
  if (!away) return;
  showAwayReport(away);
}
catchUp();
let resetArmedUntil = 0; // R'ye ikinci basış bu zamana kadar sıfırlar

// Görseller (assets/manifest.json'daki düzene göre). Yüklenemezse geçici renkli kareler çizilir.
const ART = 16;
const images = { crops: new Image(), tiles: new Image(), items: new Image(), ui: new Image(), seasons: new Image(), player: new Image(), world: new Image(), skills: new Image() };
images.crops.src = "assets/crops.png";
images.tiles.src = "assets/tiles.png";
images.items.src = "assets/items.png";
images.ui.src = "assets/ui.png";
images.seasons.src = "assets/seasons.png";
images.player.src = "assets/player.png";
images.world.src = "assets/world.png";
images.skills.src = "assets/skills.png";
const WORLD_ICONS = ["depo", "coop", "pond", "tree", "tree_autumn", "tree_winter", "bush", "fence", "tuft", "flower", "stone", "path", "hen"]; // world.png sütun sırası
const UI_ICONS = ["coin", "star", "bag", "merge", "spring", "summer", "autumn", "winter", "farmer", "seller", "planter", "lock", "fisher", "trophy"]; // ui.png sütun sırası
function drawIcon(name, x, y) {
  if (ready(images.ui)) ctx.drawImage(images.ui, UI_ICONS.indexOf(name) * ART, 0, ART, ART, x, y, ART, ART);
}
function drawIconSized(name, x, y, size) {
  if (ready(images.ui)) ctx.drawImage(images.ui, UI_ICONS.indexOf(name) * ART, 0, ART, ART, x, y, size, size);
}
ctx.imageSmoothingEnabled = false;
const ready = (img) => img.complete && img.naturalWidth > 0;

// Düğmeler (dünya yerleşimi world.js içinde)
const FARMER_BTN = { x: PLOT.x, y: 232, w: 100, h: 20 };
const EXPAND_BTN = { x: PLOT.x + 104, y: 232, w: 64, h: 20 };
// Pencere düğmeleri (2x2): tıklayınca ilgili sekmeye doğrudan gider
const MENU_BTNS = [
  { name: "Birleştir", tab: 0, icon: "merge", x: PANEL_X, y: 190, w: 58, h: 15 },
  { name: "Yetenek", tab: 3, icon: "star", x: PANEL_X + 60, y: 190, w: 58, h: 15 },
  { name: "Yardımcı", tab: 4, icon: "farmer", x: PANEL_X, y: 207, w: 58, h: 15 },
  { name: "Depo", tab: 2, icon: "bag", x: PANEL_X + 60, y: 207, w: 58, h: 15 },
];
const SELL_BTN = { x: PANEL_X, y: 226, w: 82, h: 20 };
const ACH_BTN = { x: PANEL_X + 84, y: 226, w: 34, h: 20 };
const cropBtn = (k) => ({ x: PANEL_X, y: 36 + k * 17, w: 118, h: 15 });

// Karakter girdisi: basılı tuşlar + tıkla-git hedefi
const keysDown = new Set();
let walkTarget = null; // { x, y, act: hedef | null }
let walkClock = 0; // yürüyüş animasyonu için

// Karakter hedefle etkileşir: tarlada hasat (çantaya) ya da ekim; depoda çantayı boşaltır
function actOn(t) {
  if (t.kind === "plot") {
    if (clickGolden(state, t.i)) { notify(`Altın Başak! ${GOLDEN.boostSeconds} sn büyüme x${GOLDEN.boostMult}`, 2500); return; }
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
  } else if (t.kind === "depo") {
    const n = depositCarry(state);
    if (n) notify(`Depoya ${n} ürün bırakıldı`, 1500);
  }
}

function update(dt) {
  advance(state, dt);
  tickGolden(state, dt);
  const ach = checkAchievements(state);
  if (ach.length) notify(`Başarım: ${ach.join(", ")}`, 3500);
  const fmsg = tickFishing(state, dt);
  if (fmsg) notify(fmsg, 1500);
  if (state.fishing && !inReach(state, { rect: POND })) { state.fishing = null; notify("Olta toplandı", 1200); }
  if (!overlay.open) stepPlayer(dt);
  if (carryCount(state) && inReach(state, { rect: DEPO })) { const n = depositCarry(state); if (n) notify(`Depoya ${n} ürün bırakıldı`, 1500); }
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
  const reserved = [{ x: 8, y: 40, w: 164, h: 166 }, DEPO, { x: COOP_BOX.x - 6, y: COOP_BOX.y - 12, w: COOP_BOX.w + 12, h: COOP_BOX.h + 14 }, POND, { x: PANEL_X - 4, y: 0, w: 130, h: 272 }, { x: 0, y: 0, w: 384, h: 40 }, { x: 0, y: 228, w: 384, h: 44 }];
  const free = (x, y) => !reserved.some((r) => x + ART > r.x && x < r.x + r.w && y + ART > r.y && y < r.y + r.h);
  for (let y = 48; y <= 190; y += ART) worldSprite(g, "path", 170, y); // yol: tarlalar ile binalar arasında
  // gölgeler (bina ve gölet altı)
  g.fillStyle = "rgba(0,0,0,0.18)";
  [DEPO, COOP_BOX].forEach((b) => { g.beginPath(); g.ellipse(b.x + b.w / 2 + 4, b.y + b.h - 2, b.w / 2 + 2, 5, 0, 0, Math.PI * 2); g.fill(); });
  // çit: oyun alanının alt kenarı
  for (let x = 0; x < PLAY.w; x += ART) if (x < 176 || x > 248) worldSprite(g, "fence", x, 211);
  // ağaçlar ve çalılar (mevsime göre yaprak rengi)
  const tree = seasonId === "autumn" ? "tree_autumn" : seasonId === "winter" ? "tree_winter" : "tree";
  [[2, 196], [20, 196], [240, 104], [238, 50]].forEach(([x, y]) => worldSprite(g, tree, x, y, 24, 24));
  [[168, 40], [246, 160], [132, 196]].forEach(([x, y]) => worldSprite(g, "bush", x, y));
  [["tuft", 40, 197], ["flower", 90, 194], ["tuft", 120, 198], ["flower", 62, 203], ["stone", 140, 204], ["flower", 244, 72], ["tuft", 247, 120], ["flower", 250, 196], ["tuft", 160, 44]]
    .forEach(([n, x, y]) => { if (seasonId !== "winter" || n === "stone") worldSprite(g, n, x, y); });
  // sabit rastgele serpiştirme (aynı yerde, her açılışta aynı)
  let seed = 7; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  for (let n = 0; n < 70; n++) {
    const x = Math.floor(rnd() * 24) * ART, y = Math.floor(rnd() * 17) * ART, k = rnd();
    if (!free(x, y) || (x >= 170 && x < 186)) continue;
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
  for (const id of ["planter", "seller", "fisher"]) if (state.helpers[id] > 0) kinds.push(id);
  for (let n = 1; n < state.farmers; n++) kinds.push("farmer");
  const now = Date.now() / 1000, seen = {};
  kinds.slice(0, 4).forEach((id, k) => {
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
      x = 178 + s * 30; y = DEPO.y + DEPO.h + 11; dir = Math.cos(now * 0.5) >= 0 ? 1 : -1;
    } else { x = POND.x - 12; y = POND.y + 6; dir = 1; }
    const bob = Math.floor(now * 4 + k) % 2;
    ctx.fillStyle = "rgba(0,0,0,0.2)"; ctx.fillRect(Math.round(x) + 3, Math.round(y) + 14, 10, 2);
    ctx.save();
    const sx = Math.round(x), sy = Math.round(y) - bob;
    if (dir < 0) { ctx.translate(sx + ART, 0); ctx.scale(-1, 1); ctx.drawImage(images.ui, UI_ICONS.indexOf(id) * ART, 0, ART, ART, 0, sy, ART, ART); }
    else ctx.drawImage(images.ui, UI_ICONS.indexOf(id) * ART, 0, ART, ART, sx, sy, ART, ART);
    ctx.restore();
  });
}

// Kümesin yanında gezinen tavuklar (en çok 4); konum zamanla hesaplanır, durum saklanmaz
function drawHens() {
  if (!ready(images.world)) return;
  const n = Math.min(state.hens, 4), now = Date.now() / 1000;
  for (let k = 0; k < n; k++) {
    const ph = k * 1.9, x = 172 + ((Math.sin(now * 0.35 + ph) + 1) / 2) * 74, y = 142 + ((Math.sin(now * 0.23 + ph * 2) + 1) / 2) * 34;
    const dir = Math.cos(now * 0.35 + ph) >= 0 ? 1 : -1, hop = Math.floor(now * 4 + k) % 2 ? 1 : 0;
    ctx.fillStyle = "rgba(0,0,0,0.2)"; ctx.fillRect(Math.round(x) + 4, Math.round(y) + 14, 8, 2);
    ctx.save();
    if (dir < 0) { ctx.translate(Math.round(x) + ART, 0); ctx.scale(-1, 1); worldSprite(ctx, "hen", 0, Math.round(y) - hop); }
    else worldSprite(ctx, "hen", Math.round(x), Math.round(y) - hop);
    ctx.restore();
  }
}

function drawWorld(seasonCol) {
  const wd = WORLD_ICONS.indexOf("depo");
  if (ready(images.world)) ctx.drawImage(images.world, wd * ART, 0, ART, ART, DEPO.x, DEPO.y, DEPO.w, DEPO.h);
  else { ctx.fillStyle = "#a8723a"; ctx.fillRect(DEPO.x, DEPO.y, DEPO.w, DEPO.h); }
  ctx.font = "9px monospace";
  ctx.fillStyle = "rgba(0,0,0,0.5)";
  ctx.fillRect(DEPO.x, DEPO.y + DEPO.h, DEPO.w, 11);
  ctx.fillStyle = "#fff";
  ctx.fillText("DEPO", DEPO.x + 12, DEPO.y + DEPO.h + 9);
  drawCoop();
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
  if (ready(images.world)) ctx.drawImage(images.world, WORLD_ICONS.indexOf("pond") * ART, 0, ART, ART, p.x, p.y, p.w, p.h);
  else { ctx.fillStyle = "#2f6fa8"; ctx.fillRect(p.x, p.y, p.w, p.h); }
  const f = state.fishing;
  if (f) {
    const bite = f.phase === "bite", bob = bite ? Math.floor(Date.now() / 80) % 2 * 2 : Math.floor(Date.now() / 700) % 2;
    const pl = state.player, bx = p.x + 34, by = p.y + 16 + bob, tip = { x: pl.x + pl.facing * 15, y: pl.y - 15 };
    // olta: elden çıkan kamış, ucundan şamandıraya ince çizgi
    ctx.strokeStyle = "#6b4220"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(pl.x + pl.facing * 5, pl.y - 2); ctx.lineTo(tip.x, tip.y); ctx.stroke();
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

function drawCoop() {
  const c = COOP_BOX;
  if (ready(images.world)) ctx.drawImage(images.world, WORLD_ICONS.indexOf("coop") * ART, 0, ART, ART, c.x, c.y, c.w, c.h);
  else { ctx.fillStyle = "#8a5a2b"; ctx.fillRect(c.x, c.y + 8, c.w, c.h - 8); }
  ctx.font = "9px monospace";
  ctx.fillStyle = "#fff"; ctx.fillText(`x${state.hens}`, c.x + 34, c.y + c.h - 3);
  const hc = henCost(state), label = hc === Infinity ? `Tavuk ${state.hens}` : `+Tavuk ${formatNumber(hc)}`;
  const lw = Math.max(c.w, Math.ceil(ctx.measureText(label).width) + 6), lx = c.x + (c.w - lw) / 2;
  ctx.fillStyle = "rgba(0,0,0,0.5)"; ctx.fillRect(lx, c.y - 11, lw, 11);
  ctx.fillStyle = "#fff"; ctx.textAlign = "center";
  ctx.fillText(label, c.x + c.w / 2, c.y - 2);
  ctx.textAlign = "left";
}

// Boş tarla ipucu: ortada küçük "+" (koyu kenarlı, her zeminde okunur); ekilemiyorsa soluk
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
}

function drawPlayer() {
  const p = state.player, f = playerMoving && Math.floor(walkClock * 8) % 2 === 1 ? 1 : 0;
  const x = Math.round(p.x - PLAYER_SIZE / 2), y = Math.round(p.y - PLAYER_SIZE / 2 - (playerMoving && f ? 1 : 0));
  if (ready(images.player)) {
    ctx.save();
    if (p.facing < 0) { ctx.translate(x + PLAYER_SIZE, y); ctx.scale(-1, 1); ctx.drawImage(images.player, f * ART, 0, ART, ART, 0, 0, PLAYER_SIZE, PLAYER_SIZE); }
    else ctx.drawImage(images.player, f * ART, 0, ART, ART, x, y, PLAYER_SIZE, PLAYER_SIZE);
    ctx.restore();
  } else { ctx.fillStyle = "#3f6fb5"; ctx.fillRect(x + 8, y + 4, 16, 24); }
  // çanta: sırtta küçük simge (doluyken kırmızı nokta); sayı panelde
  if (carryCount(state) > 0 && ready(images.ui)) {
    const bx = p.facing > 0 ? x - 5 : x + PLAYER_SIZE - 7, by = y + 14;
    ctx.drawImage(images.ui, UI_ICONS.indexOf("bag") * ART, 0, ART, ART, bx, by, 12, 12);
    if (carryCount(state) >= carryCap(state)) { ctx.fillStyle = "#2b1d14"; ctx.fillRect(bx + 7, by - 1, 6, 6); ctx.fillStyle = "#e53935"; ctx.fillRect(bx + 8, by, 4, 4); }
  }
}

function draw() {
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
  drawIcon("coin", 6, 4);
  ctx.fillText(formatNumber(state.money), 26, 19);
  ctx.font = "9px monospace";
  drawIcon("star", 6, 22);
  ctx.fillText("Yetenek puanı: " + state.skillPoints, 26, 34);
  ctx.font = "10px monospace";
  ctx.fillStyle = "rgba(0,0,0,0.5)";
  ctx.fillRect(PANEL_X, 6, 118, 26);
  drawIcon(season.id, PANEL_X + 3, 8);
  ctx.fillStyle = season.color;
  ctx.fillRect(PANEL_X + 3, 27, 112 * seasonProgress(state), 3);
  ctx.fillStyle = "#fff";
  ctx.fillText(season.name, PANEL_X + 24, 21);

  state.plots.forEach((plot, i) => {
    const r = plotRect(state, i);
    if (ready(images.seasons)) ctx.drawImage(images.seasons, seasonCol * ART, ART, ART, ART, r.x, r.y, r.w, r.h);
    else if (ready(images.tiles)) ctx.drawImage(images.tiles, 0, 0, ART, ART, r.x, r.y, r.w, r.h);
    else { ctx.fillStyle = "#8b5a2b"; ctx.fillRect(r.x, r.y, r.w, r.h); }
    if (!plot) { drawPlotHint(r, plantBlockReason(state, i) ? 0.35 : 0.8); return; }
    const p = plotProgress(plot);
    if (ready(images.crops)) {
      const frame = p >= 1 ? 3 : Math.min(Math.floor(p * 3), 2);
      ctx.drawImage(images.crops, frame * ART, CROP_ORDER.indexOf(plot.crop) * ART, ART, ART, r.x, r.y, r.w, r.h);
    } else {
      ctx.fillStyle = CROPS[plot.crop].color;
      const s = p >= 1 ? 32 : 6 + p * 20;
      ctx.fillRect(r.x + (r.w - s) / 2, r.y + (r.h - s) / 2, s, s);
    }
    if (p < 1) {
      ctx.fillStyle = "#000";
      const bh = r.h > 40 ? 4 : 3;
      ctx.fillRect(r.x + 3, r.y + r.h - bh - 3, r.w - 6, bh);
      ctx.fillStyle = "#7CFC00";
      ctx.fillRect(r.x + 3, r.y + r.h - bh - 3, (r.w - 6) * p, bh);
    } else drawRipeGlow(r);
  });

  drawWorld(seasonCol);
  drawHens();
  drawHelpers();
  drawPlayer();

  ctx.font = "10px monospace";
  CROP_ORDER.forEach((id, k) => {
    const b = cropBtn(k), c = CROPS[id], ok = canPlant(state, id);
    const sel = state.selectedCrop === id, seasonLocked = !!c.plantSeasons && !c.plantSeasons.includes(currentSeason(state).id);
    ctx.fillStyle = sel ? "#2e7d32" : "#444";
    ctx.fillRect(b.x, b.y, b.w, b.h);
    if (sel) { ctx.strokeStyle = "#fff"; ctx.lineWidth = 1; ctx.strokeRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1); }
    ctx.globalAlpha = ok ? 1 : 0.4;
    if (ready(images.crops)) ctx.drawImage(images.crops, 3 * ART, k * ART, ART, ART, b.x + 1, b.y - 1, 16, 16);
    else { ctx.fillStyle = c.color; ctx.fillRect(b.x + 3, b.y + 2, 10, 10); }
    ctx.fillStyle = "#fff";
    ctx.fillText(`${c.name} ${formatNumber(c.seedCost)}`, b.x + 20, b.y + 11);
    ctx.textAlign = "right";
    if (seasonLocked) {
      // mevsim dışı: kilit + ekilebildiği mevsim simgeleri (soluk değil, okunur kalsın)
      ctx.globalAlpha = 1;
      c.plantSeasons.forEach((sid, n) => drawIconSized(sid, b.x + b.w - 12 - n * 11, b.y + 2, 11));
      drawIconSized("lock", b.x + b.w - 12 - c.plantSeasons.length * 11, b.y + 2, 11);
    } else ctx.fillText("x" + c.seasonMult[currentSeason(state).id], b.x + b.w - 3, b.y + 11);
    ctx.textAlign = "left";
    ctx.globalAlpha = 1;
  });

  ctx.fillStyle = "rgba(0,0,0,0.5)";
  ctx.fillRect(PANEL_X, 157, 118, 31);
  ctx.fillStyle = "#fff";
  const held = Object.values(state.inventory).reduce((a, b) => a + b, 0);
  ctx.font = "9px monospace";
  ctx.fillText(`Depo: ${formatNumber(held)} ürün`, PANEL_X + 3, 166);
  ctx.fillText(`Değer: ${formatNumber(inventoryValue(state))}`, PANEL_X + 3, 175);
  const full = carryCount(state) >= carryCap(state);
  if (ready(images.ui)) ctx.drawImage(images.ui, UI_ICONS.indexOf("bag") * ART, 0, ART, ART, PANEL_X + 3, 177, 10, 10);
  ctx.fillStyle = full ? "#ff8a80" : "#fff";
  ctx.fillText(`Çanta: ${carryCount(state)}/${carryCap(state)}`, PANEL_X + 16, 185);
  ctx.font = "10px monospace";
  ctx.font = "8px monospace";
  MENU_BTNS.forEach((mb) => {
    ctx.fillStyle = "#6a3fa0";
    ctx.fillRect(mb.x, mb.y, mb.w, mb.h);
    if (ready(images.ui)) ctx.drawImage(images.ui, UI_ICONS.indexOf(mb.icon) * ART, 0, ART, ART, mb.x + 2, mb.y + 3, 10, 10);
    ctx.fillStyle = "#fff";
    ctx.fillText(mb.name, mb.x + 14, mb.y + 11);
  });
  ctx.font = "10px monospace";
  ctx.fillStyle = "#b8860b";
  ctx.fillRect(SELL_BTN.x, SELL_BTN.y, SELL_BTN.w, SELL_BTN.h);
  ctx.fillStyle = "#fff";
  drawIcon("bag", SELL_BTN.x + 2, SELL_BTN.y + 2);
  ctx.font = "9px monospace";
  ctx.fillText("Hepsini sat", SELL_BTN.x + 22, SELL_BTN.y + 13);
  ctx.font = "10px monospace";
  ctx.fillStyle = achOpen ? "#2e7d32" : "#8a5a2b";
  ctx.fillRect(ACH_BTN.x, ACH_BTN.y, ACH_BTN.w, ACH_BTN.h);
  drawIconSized("trophy", ACH_BTN.x + 3, ACH_BTN.y + 4, 12);
  ctx.fillStyle = "#fff"; ctx.fillText("B", ACH_BTN.x + 21, ACH_BTN.y + 14);
  const fc = farmerCost(state), ec = expansionCost(state);
  ctx.fillStyle = state.money >= fc ? "#2e7d32" : "#444";
  ctx.fillRect(FARMER_BTN.x, FARMER_BTN.y, FARMER_BTN.w, FARMER_BTN.h);
  ctx.fillStyle = state.money >= ec ? "#2e7d32" : "#444";
  ctx.fillRect(EXPAND_BTN.x, EXPAND_BTN.y, EXPAND_BTN.w, EXPAND_BTN.h);
  ctx.fillStyle = "#fff";
  ctx.font = "9px monospace";
  drawIcon("farmer", FARMER_BTN.x + 2, FARMER_BTN.y + 2);
  ctx.fillText(`Çiftçi ${formatNumber(fc)} x${state.farmers}`, FARMER_BTN.x + 20, FARMER_BTN.y + 14);
  ctx.fillText(ec === Infinity ? "Tarla: maks" : `+Tarla ${formatNumber(ec)}`, EXPAND_BTN.x + 4, EXPAND_BTN.y + 14);
  ctx.font = "10px monospace";
  if (notice && Date.now() < notice.until) {
    ctx.fillStyle = "rgba(0,0,0,0.6)";
    ctx.fillRect(0, canvas.height - 14, canvas.width, 14);
    ctx.fillStyle = "#ffd54f";
    ctx.font = "9px monospace";
    let nt = notice.text;
    while (nt.length > 4 && ctx.measureText(nt).width > canvas.width - 12) nt = nt.slice(0, -2).replace(/[,\s]+$/, "") + "…"; // taşmasın
    ctx.fillText(nt, 6, canvas.height - 4);
  } else {
    ctx.fillStyle = "rgba(0,0,0,0.5)";
    ctx.fillRect(0, canvas.height - 14, canvas.width, 14);
    ctx.fillStyle = "#fff";
    ctx.font = "9px monospace";
    const hintText = "WASD yürü · E eylem · X sat · M menü · B başarım · K/L kayıt · R sıfırla";
    ctx.fillText(hintText, 6, canvas.height - 6, canvas.width - 12); // maxWidth: taşarsa sıkıştırır
  }
  if (overlay.open) drawOverlay();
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
  if (!canRebirth(state)) { notify(`Yeniden doğuş için ${EXPANSION.maxPlots} tarla ve ${formatNumber(PRESTIGE.minSold)} satış gerek`, 3500); return; }
  const gain = rebirthGain(state);
  const msg = `Yeniden doğ: para, tarla, çiftçi, yardımcı, tavuk ve sera sıfırlanır.\nYetenekler, başarımlar ve koleksiyon kalır.\n+${gain} Altın Tohum (toplam ${state.prestige.seeds + gain}, gelir x${(1 + PRESTIGE.bonusPerSeed * (state.prestige.seeds + gain)).toFixed(2)}). Devam?`;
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
  const k = fit >= 1 ? Math.floor(fit) : fit;
  canvas.style.width = canvas.width * k + "px";
  canvas.style.height = canvas.height * k + "px";
}
window.addEventListener("resize", fitCanvas);
fitCanvas();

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
const mouse = { x: -1, y: -1 }; // mantıksal tuval koordinatı (gezinme ipuçları için)
canvas.addEventListener("mousemove", (e) => {
  const b = canvas.getBoundingClientRect();
  mouse.x = (e.clientX - b.left) * canvas.width / b.width; mouse.y = (e.clientY - b.top) * canvas.height / b.height;
});
canvas.addEventListener("wheel", (e) => { if (overlay.open && overlay.tab === 2) { scrollDepo(e.deltaY > 0 ? 1 : -1); e.preventDefault(); } }, { passive: false });
// dokunmatik: Depo listesini parmakla yukarı/aşağı sürükle
let touchY = null;
canvas.addEventListener("touchstart", (e) => { touchY = e.touches[0].clientY; }, { passive: true });
canvas.addEventListener("touchmove", (e) => {
  if (!overlay.open || overlay.tab !== 2 || touchY === null) return;
  const dy = e.touches[0].clientY - touchY, step = 14 * canvas.getBoundingClientRect().height / canvas.height;
  if (Math.abs(dy) >= step) { scrollDepo(dy < 0 ? 1 : -1); touchY = e.touches[0].clientY; }
  e.preventDefault();
}, { passive: false });
canvas.addEventListener("mouseleave", () => { mouse.x = mouse.y = -1; });
canvas.addEventListener("click", (e) => {
  const b = canvas.getBoundingClientRect();
  const x = (e.clientX - b.left) * canvas.width / b.width;
  const y = (e.clientY - b.top) * canvas.height / b.height;
  if (fxClick(x, y)) return;
  if (overlay.open) { overlayClick(x, y); return; }
  const buttons = CROP_ORDER.map((id, k) => ({ ...cropBtn(k), run: () => { state.selectedCrop = id; } }))
    .concat(MENU_BTNS.map((mb) => ({ ...mb, run: () => { overlay.open = true; overlay.tab = mb.tab; } })),
      [{ ...SELL_BTN, run: () => sellAll(state) }, { ...ACH_BTN, run: toggleAchievements }, { ...FARMER_BTN, run: () => buyFarmer(state) }, { ...EXPAND_BTN, run: () => buyPlot(state) }]);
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
  else if (k === "escape") overlay.open = false;
  else if (overlay.open) return;
  else if (k === "r") {
    if (Date.now() < resetArmedUntil) { state = resetGame(); resetArmedUntil = 0; notify("Oyun sıfırlandı"); }
    else { resetArmedUntil = Date.now() + 3000; notify("Sıfırlamak için R'ye tekrar bas"); }
  }
  else if (k === "x") sellAll(state);
  else if (k === "b") toggleAchievements();
  else if (k === "k") exportSaveUI();
  else if (k === "l") importSaveUI();
  else if (k === "e" || k === " ") { const t = nearestTarget(state); if (t) actOn(t); e.preventDefault(); }
  else if (k === "f") buyFarmer(state);
  else if (k === "h") { overlay.open = true; overlay.tab = 4; }
  else if (k === "g") buyPlot(state);
  else if (CROP_ORDER[+k - 1]) state.selectedCrop = CROP_ORDER[+k - 1];
});
window.addEventListener("beforeunload", () => saveGame(state));
document.addEventListener("visibilitychange", () => {
  if (document.hidden) { saveGame(state); return; }
  last = performance.now(); // arka planda geçen süre catchUp ile oynatılır, dt sıçramasın
  catchUp();
});

requestAnimationFrame(frame);
