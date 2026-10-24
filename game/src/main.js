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

const away = simulateOffline(state, Date.now());
if (away) {
  const items = Object.keys(away.gained).map((id) => `${away.gained[id]} ${CROPS[id].name}`).join(", ");
  notice = { text: `${formatDuration(away.seconds)} yoktun.` + (items ? ` Toplanan: ${items}` : ""), until: Date.now() + 10000 };
}

// Görseller (assets/manifest.json'daki düzene göre). Yüklenemezse geçici renkli kareler çizilir.
const ART = 16;
const images = { crops: new Image(), tiles: new Image() };
images.crops.src = "assets/crops.png";
images.tiles.src = "assets/tiles.png";
ctx.imageSmoothingEnabled = false;
const ready = (img) => img.complete && img.naturalWidth > 0;

// Yerleşim (320x240 mantıksal piksel)
const PLOT = { size: 48, gap: 4, x: 12, y: 40 };
const PANEL_X = 190;
const FARMER_BTN = { x: PLOT.x, y: 196, w: 152, h: 20 };
const SELL_BTN = { x: PANEL_X, y: 200, w: 118, h: 24 };
const cropBtn = (k) => ({ x: PANEL_X, y: 40 + k * 28, w: 118, h: 24 });

function plotRect(i) {
  const c = i % CONFIG.plotCols, r = Math.floor(i / CONFIG.plotCols);
  return { x: PLOT.x + c * (PLOT.size + PLOT.gap), y: PLOT.y + r * (PLOT.size + PLOT.gap), w: PLOT.size, h: PLOT.size };
}
const hit = (r, x, y) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;

function update(dt) {
  advance(state, dt);
  sinceSave += dt;
  if (sinceSave >= CONFIG.autosaveSeconds) { saveGame(state); sinceSave = 0; }
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (ready(images.tiles)) {
    for (let y = 0; y < canvas.height; y += ART)
      for (let x = 0; x < canvas.width; x += ART) ctx.drawImage(images.tiles, ART, 0, ART, ART, x, y, ART, ART);
  }
  ctx.fillStyle = "#fff";
  ctx.font = "16px monospace";
  ctx.fillText("Para: " + formatNumber(state.money), 8, 20);
  const season = currentSeason(state);
  ctx.font = "10px monospace";
  ctx.fillStyle = "rgba(0,0,0,0.45)";
  ctx.fillRect(PANEL_X, 8, 118, 22);
  ctx.fillStyle = season.color;
  ctx.fillRect(PANEL_X + 4, 10, 8, 8);
  ctx.fillRect(PANEL_X + 4, 24, 110 * seasonProgress(state), 3);
  ctx.fillStyle = "#fff";
  ctx.fillText(season.name, PANEL_X + 18, 18);

  state.plots.forEach((plot, i) => {
    const r = plotRect(i);
    if (ready(images.tiles)) ctx.drawImage(images.tiles, 0, 0, ART, ART, r.x, r.y, r.w, r.h);
    else { ctx.fillStyle = "#8b5a2b"; ctx.fillRect(r.x, r.y, r.w, r.h); }
    if (!plot) return;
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
      ctx.fillRect(r.x + 4, r.y + r.h - 8, r.w - 8, 4);
      ctx.fillStyle = "#7CFC00";
      ctx.fillRect(r.x + 4, r.y + r.h - 8, (r.w - 8) * p, 4);
    }
  });

  ctx.font = "10px monospace";
  CROP_ORDER.forEach((id, k) => {
    const b = cropBtn(k), c = CROPS[id];
    ctx.fillStyle = state.selectedCrop === id ? "#2e7d32" : "#444";
    ctx.fillRect(b.x, b.y, b.w, b.h);
    if (ready(images.crops)) ctx.drawImage(images.crops, 3 * ART, k * ART, ART, ART, b.x + 2, b.y + 4, 16, 16);
    else { ctx.fillStyle = c.color; ctx.fillRect(b.x + 4, b.y + 6, 12, 12); }
    ctx.fillStyle = "#fff";
    ctx.fillText(`${c.name} ${formatNumber(c.seedCost)}`, b.x + 22, b.y + 16);
    ctx.textAlign = "right";
    ctx.fillText("x" + c.seasonMult[currentSeason(state).id], b.x + b.w - 4, b.y + 16);
    ctx.textAlign = "left";
  });

  ctx.fillStyle = "#fff";
  ctx.fillText("Depo:", PANEL_X, 136);
  let y = 148;
  for (const id of CROP_ORDER) {
    if (state.inventory[id]) { ctx.fillText(`${CROPS[id].name}: ${formatNumber(state.inventory[id])}`, PANEL_X, y); y += 12; }
  }
  ctx.fillStyle = "#b8860b";
  ctx.fillRect(SELL_BTN.x, SELL_BTN.y, SELL_BTN.w, SELL_BTN.h);
  ctx.fillStyle = "#fff";
  ctx.fillText("Hepsini sat (S)", SELL_BTN.x + 8, SELL_BTN.y + 16);
  const fc = farmerCost(state);
  ctx.fillStyle = state.money >= fc ? "#2e7d32" : "#444";
  ctx.fillRect(FARMER_BTN.x, FARMER_BTN.y, FARMER_BTN.w, FARMER_BTN.h);
  ctx.fillStyle = "#fff";
  ctx.fillText(`Çiftçi al (F): ${formatNumber(fc)}  Sahip: ${state.farmers}`, FARMER_BTN.x + 6, FARMER_BTN.y + 13);
  if (notice && Date.now() < notice.until) {
    ctx.fillStyle = "rgba(0,0,0,0.6)";
    ctx.fillRect(0, 226, canvas.width, 14);
    ctx.fillStyle = "#ffd54f";
    ctx.fillText(notice.text, 6, 236);
  } else {
    ctx.fillStyle = "#fff";
    ctx.fillText("Boş tarlaya tıkla: ek. Olgun: topla.  R: sıfırla", 8, canvas.height - 6);
  }
}

function frame(now) {
  const dt = Math.max(0, Math.min((now - last) / 1000, 1)); // ilk karede now < last olabilir
  last = now;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}

canvas.addEventListener("click", (e) => {
  const b = canvas.getBoundingClientRect();
  const x = (e.clientX - b.left) * canvas.width / b.width;
  const y = (e.clientY - b.top) * canvas.height / b.height;
  for (let i = 0; i < state.plots.length; i++) {
    if (hit(plotRect(i), x, y)) {
      if (!harvestPlot(state, i)) plantPlot(state, i);
      return;
    }
  }
  CROP_ORDER.forEach((id, k) => { if (hit(cropBtn(k), x, y)) state.selectedCrop = id; });
  if (hit(SELL_BTN, x, y)) sellAll(state);
  if (hit(FARMER_BTN, x, y)) buyFarmer(state);
});
window.addEventListener("keydown", (e) => {
  const k = e.key.toLowerCase();
  if (k === "r") state = resetGame();
  else if (k === "s") sellAll(state);
  else if (k === "f") buyFarmer(state);
  else if (CROP_ORDER[+k - 1]) state.selectedCrop = CROP_ORDER[+k - 1];
});
window.addEventListener("beforeunload", () => saveGame(state));
document.addEventListener("visibilitychange", () => { if (document.hidden) saveGame(state); });

requestAnimationFrame(frame);
