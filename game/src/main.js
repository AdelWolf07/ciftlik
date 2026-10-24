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
const WORLD_ICONS = ["depo", "coop", "pond"]; // world.png sütun sırası
const UI_ICONS = ["coin", "star", "bag", "merge", "spring", "summer", "autumn", "winter", "farmer", "seller", "planter", "lock"]; // ui.png sütun sırası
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
const SELL_BTN = { x: PANEL_X, y: 226, w: 118, h: 20 };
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

function drawPond() {
  const p = POND;
  if (ready(images.world)) ctx.drawImage(images.world, WORLD_ICONS.indexOf("pond") * ART, 0, ART, ART, p.x, p.y, p.w, p.h);
  else { ctx.fillStyle = "#2f6fa8"; ctx.fillRect(p.x, p.y, p.w, p.h); }
  const f = state.fishing;
  if (f) {
    const bite = f.phase === "bite", bob = bite ? Math.floor(Date.now() / 80) % 2 * 2 : 0;
    ctx.fillStyle = bite ? "#ffeb3b" : "#e53935"; ctx.fillRect(p.x + 34, p.y + 14 + bob, 4, 4);
    if (bite) { ctx.fillStyle = "#fff"; ctx.font = "9px monospace"; ctx.fillText("!", p.x + 34, p.y + 10); }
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
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const season = currentSeason(state);
  const seasonCol = SEASONS.indexOf(season);
  if (ready(images.seasons)) {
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
  ctx.fillText("Hepsini sat (X)", SELL_BTN.x + 22, SELL_BTN.y + 14);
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
    const hintText = "WASD yürü · E eylem · X sat · F çiftçi · G tarla · M menü · K/L kayıt · R sıfırla";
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

const mouse = { x: -1, y: -1 }; // mantıksal tuval koordinatı (gezinme ipuçları için)
canvas.addEventListener("mousemove", (e) => {
  const b = canvas.getBoundingClientRect();
  mouse.x = (e.clientX - b.left) * canvas.width / b.width; mouse.y = (e.clientY - b.top) * canvas.height / b.height;
});
canvas.addEventListener("mouseleave", () => { mouse.x = mouse.y = -1; });
canvas.addEventListener("click", (e) => {
  const b = canvas.getBoundingClientRect();
  const x = (e.clientX - b.left) * canvas.width / b.width;
  const y = (e.clientY - b.top) * canvas.height / b.height;
  if (fxClick(x, y)) return;
  if (overlay.open) { overlayClick(x, y); return; }
  CROP_ORDER.forEach((id, k) => { if (hit(cropBtn(k), x, y)) state.selectedCrop = id; });
  if (hit(SELL_BTN, x, y)) sellAll(state);
  MENU_BTNS.forEach((mb) => { if (hit(mb, x, y)) { overlay.open = true; overlay.tab = mb.tab; } });
  if (hit(FARMER_BTN, x, y)) buyFarmer(state);
  if (hit(EXPAND_BTN, x, y)) buyPlot(state);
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
