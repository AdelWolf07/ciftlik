// Ana betik 3/4 (K49): draw() ve ekran arayüzü (hava, rozetler, ipucu, hotbar, depo ızgarası, seçici).
// T65: sikkeler inince para yazısı kısa büyür ve parlar (ctx.save açar; çağıran restore eder)
function moneyPopBegin(ax, ay, left) {
  ctx.save(); if (moneyPop <= 0) return;
  const s = 1 + (moneyPop / 0.3) * 0.2; ctx.translate(ax, ay); ctx.scale(s, s); ctx.translate(-ax, -ay); ctx.fillStyle = "#fff59d";
}
function draw() {
  A11Y.big = !!state.settings.bigText; A11Y.contrast = !!state.settings.contrast;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const season = currentSeason(state);
  const seasonCol = SEASONS.indexOf(season);
  seasonWatch(season); weatherWatch();
  if (drawBackground(seasonCol, season)) seasonBlendBg(); // önbellekten çizildi; geçişte eski mevsim sönerek karışır (T64)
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
  if (!photoMode) { // T80: fotoğraf modunda arayüz çizilmez
  if (wideHud) { // para sayacı sağ üstte, mevsim kutusunun altında; sol üstte yalnız yetenek puanı
    ctx.fillStyle = "rgba(20,12,6,0.6)"; ctx.fillRect(MONEY_BOX.x, MONEY_BOX.y, MONEY_BOX.w, MONEY_BOX.h);
    drawIconSized("coin", MONEY_BOX.x + 2, MONEY_BOX.y, 16);
    ctx.fillStyle = textColor === "#fff" ? "#ffe082" : "#fff"; ctx.font = "12px monospace"; ctx.textAlign = "right";
    moneyPopBegin(MONEY_BOX.x + MONEY_BOX.w - 5, MONEY_BOX.y + 12); ctx.fillText(formatNumber(shownMoney()), MONEY_BOX.x + MONEY_BOX.w - 5, MONEY_BOX.y + 12, MONEY_BOX.w - 24); ctx.restore(); ctx.textAlign = "left";
    ctx.fillStyle = textColor; ctx.font = "9px monospace";
    drawIcon("star", 6, 3);
    ctx.fillText(t("hud.skillPts", { n: state.skillPoints }), 26, 15);
  } else {
    drawIcon("coin", 6, 3);
    moneyPopBegin(26, 16, true); ctx.fillText(formatNumber(shownMoney()), 26, 16); ctx.restore();
    ctx.font = "9px monospace";
    drawIconSized("star", 6, 18, 14);
    ctx.fillText(t("hud.pts", { n: state.skillPoints }), 26, 30);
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
  if (wideHud) { // dikeyde (kalabalık üst şerit) geri sayım satırı çıkmaz: çubuk ilerlemeyi zaten gösterir
    ctx.font = "8px monospace"; ctx.fillStyle = "#e8e0c8";
    ctx.fillText(`${SEASON_TO[nextS.id]} ${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`, sb.x + 24, sb.y + 29);
  }
  ctx.font = "10px monospace";
  }

  state.plots.forEach((plot, i) => {
    const r = plotRect(state, i);
    if (ready(images.seasons)) ctx.drawImage(images.seasons, seasonCol * ART, ART, ART, ART, r.x, r.y, r.w, r.h);
    else if (ready(images.tiles)) ctx.drawImage(images.tiles, 0, 0, ART, ART, r.x, r.y, r.w, r.h);
    else { ctx.fillStyle = "#8b5a2b"; ctx.fillRect(r.x, r.y, r.w, r.h); }
    drawGreenhouse(r);
    const bk = plotBroken(state, i);
    if (bk) { drawBrokenPlot(r, bk, i); return; }
    if (!plot) { drawPlotHint(r, plantBlockReason(state, i) ? 0.35 : 0.8); return; }
    const p = plotProgress(plot);
    if (isHybridCrop(plot.crop)) drawHybridGlow(r); // T108: melez ekin ışıltısı
    const frame = p >= 1 ? 3 : Math.min(Math.floor(p * 3), 2);
    if (ready(images.crops) && spriteRow(plot.crop) < images.crops.naturalHeight / ART) {
      drawCropField(frame, spriteRow(plot.crop), r, plot.crop, i);
    } else if (isHybridCrop(plot.crop) && ready(images.crops)) { // melez: tarlada sol yarı ebeveyn A, sağ yarı ebeveyn B
      const h = HYBRIDS.find((q) => q.crop === plot.crop), hw = r.w / 2;
      if (h) for (const [k, pid] of [[0, h.a], [1, h.b]]) { ctx.save(); ctx.beginPath(); ctx.rect(r.x + k * hw, r.y, hw, r.h); ctx.clip(); drawCropField(frame, spriteRow(pid), r, pid, i); ctx.restore(); }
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
  drawSunShadows();
  drawWorld(seasonCol);
  drawHens();
  drawCows();
  drawSheep();
  drawDog();
  drawCat();
  drawHives();
  drawDefenseProps();
  drawSheepGauge();
  drawTraderCamp(); // T55: gezgin tüccar
  drawHelpers();
  drawAmbient(season);
  drawFestivalWorld();
  drawFountain(); drawVillagers(); // T74: canlı meydan
  drawPlayer();
  drawAnimalFx(); // T72: baloncuk, kalp, mini kart
  drawDragTrail(); drawParts(); // T57: tarla efektleri (ekme, parıltı, hasat); gün ışığı katmanından önce
  drawSeasonTint(season);
  drawDaylight(); // gün ışığı tonu ve pencere ışıkları: yalnız oyun alanı, HUD ve paneller karartılmaz
  drawNightLights();

  drawSeasonFx(season);
  if (photoMode) return; // T80: yalnız sahne
  drawWeatherBanner();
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
    const full = carryCount(state) >= carryCap(state);
    if (LAYOUT.mode === "tall") { // tek satır: depo, değer ve çanta (şeride dokununca Depo penceresi açılır)
      ctx.fillText(t("hud.depot", { n: formatNumber(held) }) + "  " + t("hud.value", { n: formatNumber(inventoryValue(state)) }), D.x + 4, D.y + D.h / 2 + 3, D.w - 84);
      ctx.fillStyle = full ? "#ff8a80" : "#fff"; ctx.textAlign = "right"; ctx.fillText(t("hud.bag", { a: carryCount(state), b: carryCap(state) }), D.x + D.w - 4, D.y + D.h / 2 + 3, 78); ctx.textAlign = "left";
    } else {
      ctx.fillText(t("hud.depot", { n: formatNumber(held) }), D.x + 3, D.y + 9);
      ctx.fillText(t("hud.value", { n: formatNumber(inventoryValue(state)) }), D.x + 3, D.y + 18);
      if (ready(images.ui)) ctx.drawImage(images.ui, UI_ICONS.indexOf("bag") * ART, 0, ART, ART, D.x + 3, D.y + 20, 10, 10);
      ctx.fillStyle = full ? "#ff8a80" : "#fff";
      ctx.fillText(t("hud.bag", { a: carryCount(state), b: carryCap(state) }), D.x + 16, D.y + 28);
    }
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
  if (CONFIG.mineEnabled) { ctx.fillStyle = "#6a3fa0"; ctx.fillRect(MINE_BTN.x, MINE_BTN.y, MINE_BTN.w, MINE_BTN.h); drawIconSized("mine", MINE_BTN.x + (MINE_BTN.w - 14) / 2, MINE_BTN.y + (MINE_BTN.h - 14) / 2, 14); }
  ctx.font = "10px monospace";
  ctx.fillStyle = "#b8860b";
  ctx.fillRect(SELL_BTN.x, SELL_BTN.y, SELL_BTN.w, SELL_BTN.h);
  ctx.fillStyle = "#fff";
  ctx.font = "9px monospace";
  if (SELL_BTN.w > 100) { drawIconSized("bag", SELL_BTN.x + 2, SELL_BTN.y + (SELL_BTN.h - 16) / 2, 16); ctx.fillText(t("hud.sellAll"), SELL_BTN.x + 21, SELL_BTN.y + SELL_BTN.h / 2 + 3, SELL_BTN.w - 22); }
  else { ctx.textAlign = "center"; ctx.fillText(t("hud.sellAll"), SELL_BTN.x + SELL_BTN.w / 2, SELL_BTN.y + SELL_BTN.h / 2 + 3, SELL_BTN.w - 4); ctx.textAlign = "left"; } // dar düğme: yalnız yazı
  ctx.font = "10px monospace";
  MENU_BTNS.forEach((mb) => drawBadge(mb, badgeForTab(mb.tab)));
  const fc = farmerCost(state), ec = expansionCost(state);
  ctx.fillStyle = state.money >= fc ? "#2e7d32" : "#444";
  ctx.fillRect(FARMER_BTN.x, FARMER_BTN.y, FARMER_BTN.w, FARMER_BTN.h);
  ctx.fillStyle = state.money >= ec ? "#2e7d32" : "#444";
  ctx.fillRect(EXPAND_BTN.x, EXPAND_BTN.y, EXPAND_BTN.w, EXPAND_BTN.h);
  ctx.fillStyle = "#fff";
  ctx.font = "9px monospace";
  drawIcon("farmer", FARMER_BTN.x + 2, FARMER_BTN.y + (FARMER_BTN.h - 16) / 2);
  ctx.fillText(t("hud.farmer", { n: formatNumber(fc), c: state.farmers }), FARMER_BTN.x + 20, FARMER_BTN.y + FARMER_BTN.h / 2 + 4);
  ctx.fillText(ec === Infinity ? "Tarla: maks" : `+Tarla ${formatNumber(ec)}`, EXPAND_BTN.x + 4, EXPAND_BTN.y + EXPAND_BTN.h / 2 + 4);
  const ready_n = orderReadyCount();
  ctx.fillStyle = ordOpen ? "#2e7d32" : ready_n ? "#8a5a1b" : "#444";
  ctx.fillRect(ORDER_BTN.x, ORDER_BTN.y, ORDER_BTN.w, ORDER_BTN.h);
  ctx.fillStyle = "#fff";
  drawIconSized("orders", ORDER_BTN.x + 2, ORDER_BTN.y + (ORDER_BTN.h - 16) / 2, 16);
  ctx.fillText(t("hud.order"), ORDER_BTN.x + 20, ORDER_BTN.y + ORDER_BTN.h / 2 + 4, ORDER_BTN.w - 22);
  drawBadge(ORDER_BTN, ready_n);
  if (wideHud) { drawPlazaChip(); drawBadge(BOARD_BOX, ready_n); const sl = stallLabel(); if (sl) { ctx.font = "8px monospace"; ctx.textAlign = "center"; ctx.fillStyle = "rgba(20,12,6,0.8)"; ctx.fillRect(sl.x, sl.y, sl.w, sl.h); ctx.fillStyle = "#ffe082"; ctx.fillText(sl.text, sl.x + sl.w / 2, sl.y + 8); ctx.textAlign = "left"; } }
  if (selOpen) drawSelector(); // seçici penceresi düğmelerin üstünde
  ctx.font = "10px monospace";
  pumpNotices();
  if (LAYOUT.mode === "tall") drawLogBox(LOG_BOX, 3);
  else {
    if (noticeActive()) { // geniş düzende rehber çubuğunun yerinde, en çok 2 satır; rehber ve uyku deposu çipi bu sürede gizlenir
      ctx.font = "9px monospace";
      const nw = 232, words = notice.text.split(" ");
      let lines = [""];
      for (const w of words) { const cand = lines[lines.length - 1] ? lines[lines.length - 1] + " " + w : w; if (ctx.measureText(cand).width <= nw - 8 || !lines[lines.length - 1]) lines[lines.length - 1] = cand; else lines.push(w); }
      if (lines.length > 2) { lines = lines.slice(0, 2); while (lines[1].length > 4 && ctx.measureText(lines[1] + "…").width > nw - 8) lines[1] = lines[1].slice(0, -1); lines[1] += "…"; }
      ctx.fillStyle = "rgba(0,0,0,0.75)"; ctx.fillRect(HUD.goal.x, HUD.goal.y, nw, 4 + lines.length * 10);
      ctx.fillStyle = "#ffd54f";
      lines.forEach((ln, i) => ctx.fillText(ln, HUD.goal.x + 4, HUD.goal.y + 10 + i * 10));
    }
    if (logOpen && !overlay.open) drawLogBox(logRect(), 11, true);
  }
  drawOverlayAnimated(); // T71: açılış/kapanış 120 ms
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
  return type && WEATHER.types[type] ? { type, left: w.left ?? w.remaining ?? 0 } : null; // T75: yeni olay türleri (K62: fırtına, dolu) veriye eklenince çalışır
}
const WEATHER_NAMES = new Proxy({}, { get: (_, k) => (WEATHER.types[k] ? WEATHER.types[k].name : String(k)) });
const weatherIcon = (type) => (UI_ICONS.includes(type) ? type : "rain");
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
// T75: hava katmanı. Parçacıklar ambient (havuz dışı); toplam bütçe havuzla birlikte en çok 80. "Hareketi azalt": sabit ton ve seyrek sabit çizgiler, hareket ve şimşek yok.
const WX_BUDGET = 80;
const wxCount = (n) => Math.max(0, Math.min(perfLite() ? Math.ceil(n / 3) : n, WX_BUDGET - parts.length));
const WX_PUDDLES = [[22, 128], [86, 110], [150, 150], [60, 170], [200, 128], [120, 196]];
const WX_PUDDLES_TALL = [[36, 242], [116, 266], [198, 250], [72, 294]];
function drawWeatherOverlay(type) { // oyun alanı üstü: yağmur ve su birikintisi, kuraklık sıcağı, don kristali, fırtına şimşeği, dolu
  const t = Date.now() / 1000, W = PLAY.w, H = PLAY.h, rm = reducedMotion(), tall = LAYOUT.mode === "tall";
  if (type === "rain" || type === "storm") {
    const storm = type === "storm";
    ctx.fillStyle = `rgba(30, 60, 110, ${storm ? 0.26 : 0.14})`; ctx.fillRect(PLAY.x, PLAY.y, W, H);
    for (const [px, py] of tall ? WX_PUDDLES.concat(WX_PUDDLES_TALL) : WX_PUDDLES) { // su birikintisi: açık mavi leke, halkalar yağmurla genişler
      ctx.fillStyle = "rgba(143, 193, 227, 0.35)"; ctx.fillRect(px, py, 14, 4); ctx.fillRect(px + 2, py - 1, 10, 6);
      if (!rm) { const ph = (t * 1.3 + px * 0.13) % 1; ctx.strokeStyle = `rgba(242, 247, 250, ${(0.6 * (1 - ph)).toFixed(2)})`; ctx.lineWidth = 1; ctx.strokeRect(px + 7 - ph * 6 + 0.5, py + 2 - ph * 2 + 0.5, ph * 12, ph * 4); }
    }
    ctx.fillStyle = "rgba(190, 225, 255, 0.75)";
    const n = rm ? 12 : wxCount(storm ? 60 : 40), slant = storm ? 3 : 0;
    for (let k = 0; k < n; k++) { const x = (k * 53) % W, y = rm ? (k * 37) % H : (k * 37 + t * (storm ? 230 : 150)) % H; ctx.fillRect(PLAY.x + x + (storm ? Math.round(y / 40) : 0), PLAY.y + y, 1, 5 + slant); }
    if (storm && !rm) { // şimşek: ~7 sn'de bir kısa parlama ve çatallı yıldırım
      const c = t % 7, flash = c < 0.1 || (c > 0.25 && c < 0.32);
      if (flash) {
        ctx.fillStyle = "rgba(242, 247, 250, 0.4)"; ctx.fillRect(PLAY.x, PLAY.y, W, H);
        const sx = 40 + (Math.floor(t / 7) * 67) % (W - 80); ctx.fillStyle = "#fff6c9";
        for (let y = 0, x = sx; y < 70; y += 7) { x += ((y / 7) % 2 ? 5 : -5); ctx.fillRect(PLAY.x + x, PLAY.y + y, 3, 8); }
      }
    }
  } else if (type === "drought") {
    ctx.fillStyle = `rgba(255, 190, 60, ${rm ? 0.1 : 0.08 + 0.04 * Math.sin(t * 2)})`; ctx.fillRect(PLAY.x, PLAY.y, W, H);
    ctx.fillStyle = "rgba(107, 66, 32, 0.55)"; // çatlak toprak: yol ve çayır kenarlarında kısa kırık çizgiler
    const cracks = [[20, 112, 6], [96, 124, 5], [180, 150, 7], [40, 176, 5], [150, 205, 6], [212, 118, 4]];
    if (tall) cracks.push([44, 244, 6], [126, 270, 5], [202, 260, 6], [84, 298, 5]);
    for (const [x, y, n] of cracks) for (let q = 0; q < n; q++) ctx.fillRect(x + q * 2, y + (q % 3) * 2, 2, 1);
    if (!rm) { ctx.fillStyle = "rgba(251, 232, 138, 0.45)"; for (let k = 0; k < wxCount(8); k++) { const ph = (t * 0.2 + k / 8) % 1; ctx.fillRect(Math.round(10 + (k * 41) % (W - 20) + Math.sin(t + k) * 4), PLAY.y + Math.round(H - ph * H * 0.5), 1, 1 + (k % 2)); } } // sıcak havada yükselen toz
  } else if (type === "frost") {
    ctx.fillStyle = "rgba(140, 190, 235, 0.14)"; ctx.fillRect(PLAY.x, PLAY.y, W, H);
    ctx.fillStyle = "rgba(216, 240, 255, 0.5)"; // köşelerde buz kristali kenarı
    for (const [cx, cy, sx, sy] of [[0, PLAY.y, 1, 1], [W - 1, PLAY.y, -1, 1], [0, PLAY.y + H - 1, 1, -1], [W - 1, PLAY.y + H - 1, -1, -1]]) for (let q = 0; q < 14; q++) { ctx.fillRect(cx + sx * q, cy + sy * Math.floor(q * 0.4), 1, 1 + (q % 3 === 0 ? 2 : 0)); ctx.fillRect(cx + sx * Math.floor(q * 0.4), cy + sy * q, 1 + (q % 3 === 0 ? 2 : 0), 1); }
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    const n = rm ? 8 : wxCount(24);
    for (let k = 0; k < n; k++) { const x = (k * 71 + (rm ? 0 : Math.sin(t + k) * 6) + W) % W, y = rm ? (k * 41) % H : (k * 41 + t * 22) % H; ctx.fillRect(PLAY.x + x, PLAY.y + y, 2, 2); }
  } else if (type === "hail") {
    ctx.fillStyle = "rgba(70, 90, 120, 0.2)"; ctx.fillRect(PLAY.x, PLAY.y, W, H);
    const n = rm ? 10 : wxCount(32);
    for (let k = 0; k < n; k++) {
      const sp = 190 + (k % 4) * 30, y = rm ? (k * 53) % H : (k * 53 + t * sp) % H, x = (k * 47 + (rm ? 0 : Math.round(y / 25))) % W, bounce = !rm && y > H - 12 ? 3 : 0;
      ctx.fillStyle = "#2b1d14"; ctx.fillRect(PLAY.x + x - 1, PLAY.y + y - bounce - 1, 4, 4); ctx.fillStyle = k % 2 ? "#f2f7fa" : "#c5d8e6"; ctx.fillRect(PLAY.x + x, PLAY.y + y - bounce, 2, 2);
    }
  }
}
// olay bandı (başlayınca 3 sn) ve 30 sn önceden uyarı çipi
const wxFx = { type: null, start: 0 };
function weatherWatch() {
  const w = weatherNow(), id = w ? w.type : null;
  if (wxFx.type === undefined) wxFx.type = null;
  if (id !== wxFx.type) { if (id && wxFx.seen) wxFx.start = Date.now(); wxFx.type = id; }
  wxFx.seen = true;
}
function weatherWarning() { // sonraki olaya <= 30 sn kala (olay türü önceden bilinmez: genel uyarı)
  if (state.weather || state.festival || state.farmers < 1 || state.seasonClock < WEATHER.minStart) return 0;
  return state.weatherClock > 0 && state.weatherClock <= 30 ? Math.ceil(state.weatherClock) : 0;
}
function drawWeatherBanner() {
  const age = Date.now() - wxFx.start, w = weatherNow();
  if (!w || age < 0 || age > 3000 || overlay.open) return;
  const fade = age > 2400 ? 1 - (age - 2400) / 600 : age < 200 ? age / 200 : 1, W = LAYOUT.mode === "wide" ? PANEL_X : canvas.width, bw = 124, bx = Math.round((W - bw) / 2), by = PLAY.y + 6 + (Date.now() < seasonFx.until ? 21 : 0);
  ctx.save(); ctx.globalAlpha = fade; ctx.fillStyle = "#2b1d14"; ctx.fillRect(bx - 1, by - 1, bw + 2, 19); ctx.fillStyle = "#8fc1e3"; ctx.fillRect(bx, by, bw, 17); ctx.fillStyle = "#f2f7fa"; ctx.fillRect(bx + 2, by + 2, bw - 4, 13);
  drawIconSized(weatherIcon(w.type), bx + 3, by + 2, 13); ctx.fillStyle = "#2b1d14"; ctx.font = "9px monospace"; ctx.textAlign = "center"; ctx.fillText(t("hud.weatherStart", { name: WEATHER_NAMES[w.type] }), bx + 20 + (bw - 22) / 2, by + 11, bw - 24); ctx.textAlign = "left"; ctx.restore();
}
function drawHudBadges(textColor) { // üst: hava rozeti, sera seviyesi, Altın Tohum
  const sb = HUD.season, w = weatherNow(), tall = LAYOUT.mode === "tall";
  if (w) { // geniş düzende ad + süre, dikeyde yalnızca simge + süre
    const bx = tall ? 94 : 130, by = tall ? 4 : 3, bw = tall ? 54 : 76;
    ctx.fillStyle = "rgba(20,12,6,0.75)"; ctx.fillRect(bx, by, bw, 14);
    drawIconSized(weatherIcon(w.type), bx + 2, by + 1, 12);
    ctx.font = "9px monospace"; ctx.fillStyle = "#fff"; ctx.fillText(tall ? `${Math.ceil(w.left)} sn` : `${WEATHER_NAMES[w.type]} ${Math.ceil(w.left)}s`, bx + 17, by + 10, bw - 19);
  }
  { const wn = weatherWarning(); if (wn && !w) { const bx = tall ? 94 : 130, by = tall ? 4 : 3, bw = tall ? 54 : 76, pulse = reducedMotion() || Math.floor(Date.now() / 500) % 2 === 0; ctx.fillStyle = pulse ? "rgba(122,59,36,0.9)" : "rgba(20,12,6,0.75)"; ctx.fillRect(bx, by, bw, 14); drawIconSized("rain", bx + 2, by + 1, 12); ctx.font = "9px monospace"; ctx.fillStyle = "#ffe082"; ctx.fillText(tall ? `! ${wn} sn` : `Hava! ${wn}s`, bx + 17, by + 10, bw - 19); } } // T75: 30 sn önceden uyarı
  if (state.greenhouse > 0 && !tall) { // sera simgesi ve seviye çubuğu, sezon kutusunun sağ üst köşesi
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
  if (overlay.open && overlay.tab === 9) out.push(...ovShifted(defHintAreas)); // T101: Önlem sekmesi ipuçları
  if (overlay.open && overlay.tab === 0) out.push(...ovShifted(mergeHintAreas)); // birleştirme malzemelerinin adı
  if (overlay.open && overlay.tab === MELEZ_TAB) out.push(...hybridHintAreas());
  if (selOpen && !overlay.open) { const es = selectorEntries(), { rects } = selectorRects(es); es.forEach((e, i) => { if (rects[i]) out.push({ ...rects[i], card: e.id, text: cropInfo(e.id).name }); }); } // T67: seçicideki ürünler de kart açar
  if (!overlay.open) {
    if (CONFIG.mineEnabled) out.push({ ...MINE_BTN, text: "Maden: çiftlikten madene geç" });
    if (!tall) out.push({ ...BOARD_BOX, text: "Sipariş panosu (O): teslim edilecek siparişler" }, { ...STALL_BOX, text: `Tezgâh (X): satılabilir her şeyi sat${satSellCount() ? `; ${satSellCount()} ürün doygun, bekletirsen fiyatı toparlanır` : ""}${plazaChip() ? `; ${itemInfo(state.selectedCrop).name} fiyatı ${plazaChip().dir > 0 ? "yüksek" : plazaChip().dir < 0 ? "düşük" : "normal"} (${plazaChip().text})` : ""}` });
    { const t1 = feedGaugeText(COOP_BOX, state.hens, COOP.feed, COOP.feedReserve, "Tavuk"), t2 = state.barn ? feedGaugeText(BARN_BOX, state.cows, BARN.feed, BARN.feedReserve, "İnek") : null; if (t1) out.push(t1); if (t2) out.push(t2); }
    if (state.festival) out.push({ x: tall ? 94 : 130, y: tall ? 4 : 3, w: tall ? 54 : 76, h: 14, text: `Hasat Festivali: satış x${FESTIVAL.sellMult}, sipariş x${FESTIVAL.orderMult}, Altın Başak x${FESTIVAL.goldenRate}` });
    { const qc = questChipRect(); if (qc) out.push({ ...qc, text: questHint() }); }
    { // T61: uzun basış (ya da fareyle üzerine gelme): hotbar yuvası ve envanter yuvası kısa açıklama verir
      const hb = hotbarRects(), season = currentSeason(state).id;
      hotbarEntries().forEach((id, i) => {
        const c = cropInfo(id), m = c.evolved ? 1 : c.seasonMult[season], locked = !!c.plantSeasons && !c.plantSeasons.includes(season);
        if (!cropUnlocked(state, id)) { out.push({ ...hb[i], card: id, text: `${c.name}: ${c.unlockRebirth}. yeniden doğuştan sonra açılır` }); return; } // T55: doğuş kilidi
        out.push({ ...hb[i], card: id, text: c.evolved ? `${c.name}: ${state.inventory[id] || 0} adet, ekim için 1 harcanır` : `${c.name}: tohum ${formatNumber(c.seedCost)}, ${c.growSeconds} sn${locked ? ", bu mevsim ekilmez" : m !== 1 ? `, bu mevsim x${m}` : ""}` });
      });
      const ir = invRects(), iids = invIds();
      iids.forEach((id, i) => { const n = state.inventory[id] || 0; out.push({ ...ir[i], card: id, text: `${itemInfo(id).name}: ${formatNumber(n)} adet, birim ${formatNumber(itemPrice(state, id))}${state.hold[id] ? " (saklanıyor)" : ""}` }); });
    }
    out.push({ ...hbMoreRect(), text: `Tüm ürünler (I). Gezmek için [ ] ya da Shift+ok; kaydır: tekerlek ya da yana sürükle` });
    if (!hudBtnsHidden()) { out.push({ ...gearBtn(), text: "Ayarlar: ses, yazı boyutu, kontrast, renk körü yardımı" }); out.push({ ...soundBtn(), text: `Ses ${soundOn() ? "açık" : "kapalı"} (N)` }); }
    const oc = offlineChipRect(); if (oc) out.push({ ...oc, text: offlineHint() });
    const ml = marketLabelRect(); if (ml) out.push({ ...ml, text: `Pazar: ${itemInfo(ml.id).name} ${ml.up ? "talebi yüksek, satış fiyatı" : "talebi düşük, satış fiyatı"} ${ml.text.split(" ").pop()}` });
    if (w) { const bx = tall ? 94 : 130, by = tall ? 4 : 3; out.push({ x: bx, y: by, w: tall ? 54 : 76, h: 14, text: `${WEATHER_NAMES[w.type]}: ürünler x${WEATHER.types[w.type].mult} hızda büyür, ${Math.ceil(w.left)} sn` }); }
    if (state.greenhouse > 0 && !tall) out.push({ x: sb.x + sb.w - 15, y: sb.y + 1, w: 14, h: 16, text: `Sera sv${state.greenhouse}: mevsim cezası azalır` });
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
  const card = a.card && itemCard(state, a.card);
  if (card) { drawItemCard(a, card); return; }
  ctx.font = "8px monospace";
  const tw = Math.ceil(ctx.measureText(a.text).width) + 8, x = clamp(a.x + a.w / 2 - tw / 2, 2, canvas.width - tw - 2);
  const below = a.y + a.h + 3, y = below + 13 <= canvas.height - 2 ? below : Math.max(2, a.y - 16);
  ctx.fillStyle = "rgba(10,6,2,0.92)"; ctx.fillRect(x, y, tw, 13);
  ctx.strokeStyle = "#ffd54f"; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, tw - 1, 12);
  ctx.fillStyle = "#fff"; ctx.fillText(a.text, x + 4, y + 9);
}
// T67: ürün ayrıntı kartı. Boyut yazıdan ölçülür; tuvale sığar (genişlik sınırlı, satırlar sıkışır), yer varsa altta yoksa üstte açılır.
function itemCardBox(a, card) {
  const tall = LAYOUT.mode === "tall", fs = tall ? 9 : 8, pitch = tall ? 12 : 10.5;
  ctx.font = `${fs}px monospace`;
  const maxW = canvas.width - 8, want = Math.max(...card.lines.map((l) => ctx.measureText(l).width), ctx.measureText(card.title).width + 18) + 10;
  const w = Math.ceil(Math.min(maxW, want)), h = Math.ceil(15 + card.lines.length * pitch + 3);
  const x = Math.round(clamp(a.x + a.w / 2 - w / 2, 4, canvas.width - w - 4)), below = a.y + a.h + 3, y = Math.round(below + h <= canvas.height - 2 ? below : Math.max(2, a.y - h - 3));
  return { x, y, w, h, fs, pitch };
}
function drawItemCard(a, card) {
  const b = itemCardBox(a, card);
  ctx.save();
  ctx.fillStyle = "#2b1d14"; ctx.fillRect(b.x - 1, b.y - 1, b.w + 2, b.h + 2); ctx.fillStyle = "rgba(20,12,6,0.96)"; ctx.fillRect(b.x, b.y, b.w, b.h);
  ctx.strokeStyle = "#ffd54f"; ctx.lineWidth = 1; ctx.strokeRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1);
  const id = card.ids[0], row = cropInfo(id) ? spriteRow(id) : -1;
  if (row >= 0 && ready(images.crops) && row < images.crops.naturalHeight / ART) drawHarvest(row, b.x + 3, b.y + 2, 12, 12);
  else drawItemIcon(id, b.x + 3, b.y + 2, 12);
  ctx.font = `${b.fs}px monospace`; ctx.fillStyle = "#ffd54f"; ctx.fillText(card.title, b.x + 18, b.y + 11, b.w - 22);
  ctx.fillStyle = "#fff"; card.lines.forEach((l, i) => ctx.fillText(l, b.x + 5, b.y + 15 + (i + 1) * b.pitch - 2, b.w - 10));
  ctx.restore();
}

// Ortam animasyonları (T33): zamandan hesaplanır, durum tutmaz; gölet halkaları, baca dumanı, mevsim uçuşanları, bulut gölgesi.
// Kullanıcı sistemde "hareketi azalt" seçtiyse hiçbiri çizilmez. Hepsi birkaç fillRect/strokeRect: kare başına <1 ms.
const REDUCE_MOTION = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const reducedMotion = () => REDUCE_MOTION || !!state.settings.reduceMotion; // T64: sistem ya da oyun ayarı; T65/T68 de bunu sorar
const motionOff = () => reducedMotion() || perfLite(); // T112: ışıltı ve nabız animasyonları düşük güç modunda da kapalı
function drawAmbient(season) {
  if (reducedMotion() || perfLite()) return;
  const t = Date.now() / 1000, W = LAYOUT.mode === "wide" ? PANEL_X : canvas.width;
  ctx.save();
  ctx.beginPath(); ctx.rect(0, PLAY.y, W, PLAY.h + 14); ctx.clip();
  // bulut gölgesi: oyun alanında yavaşça süzülen yumuşak koyu leke
  const cx = ((t * 6) % (W + 120)) - 80;
  ctx.fillStyle = "rgba(0,0,40,0.03)"; ctx.fillRect(cx, PLAY.y + 30, 70, 26); ctx.fillRect(cx + 6, PLAY.y + 26, 58, 34); ctx.fillRect(cx + 14, PLAY.y + 22, 42, 42);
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
  } else if (season.id === "autumn") for (let k = 0; k < 10; k++) { // T64: sonbahar yaprakları: sallanarak düşer, iki tonlu, dönerken boyutu değişir
    const ph = ((t * (0.07 + (k % 3) * 0.015) + k * 0.1) % 1), x = 8 + (k * 41) % (W - 20) + Math.sin(t * 1.3 + k * 2) * 9, y = PLAY.y + ph * (PLAY.h + 10), tw = Math.floor(t * 3 + k) % 2;
    ctx.fillStyle = "#2b1d14"; ctx.fillRect(Math.round(x) - 1, Math.round(y) - 1, 5, 4 + tw);
    ctx.fillStyle = k % 3 === 0 ? "#c9501c" : k % 3 === 1 ? "#e67e22" : "#d0b560"; ctx.fillRect(Math.round(x), Math.round(y), 3, 2 + tw);
  } else for (let k = 0; k < 12; k++) { // kış: iri ve küçük kar taneleri
    const big = k % 3 === 0, ph = ((t * (big ? 0.09 : 0.06) + k * 0.083) % 1), x = 6 + (k * 37) % (W - 12) + Math.sin(t * 1.1 + k * 2) * 6, y = PLAY.y + ph * (PLAY.h + 10);
    ctx.fillStyle = big ? "#ffffff" : "#f2f7fa"; ctx.fillRect(Math.round(x), Math.round(y), big ? 3 : 2, big ? 3 : 2);
  }
  ctx.restore();
}

// Mevsim geçişi (T64): 2 sn'lik yumuşak karışım (eski arka plan ve ton sönerken yenisi gelir), "X başladı" şeridi ve parçacık yağmuru.
// Başta ve çevrimdışı dönüşte tetiklenmez. "Hareketi azalt": karışım ve yağmur yok, şerit sabit kalır.
const SEASON_BLEND_MS = 2000, SEASON_BANNER_MS = 2600;
const seasonFx = { id: null, prev: null, start: 0, until: 0, parts: [] };
const SEASON_FX_COLORS = { spring: ["#f6a5c0", "#ffd1e0", "#a2e08a"], summer: ["#ffe082", "#fff59d", "#ffc107"], autumn: ["#e67e22", "#c9501c", "#d0b560"], winter: ["#ffffff", "#f2f7fa", "#c5d8e6"] };
function seasonWatch(season, now = Date.now()) {
  if (seasonFx.id === null) { seasonFx.id = season.id; return; }
  if (seasonFx.id === season.id) return;
  seasonFx.prev = seasonFx.id; seasonFx.id = season.id; seasonFx.start = now; seasonFx.until = now + SEASON_BANNER_MS;
  seasonFx.parts = Array.from({ length: Math.max(0, Math.min(36, PART_MAX - parts.length)) }, (_, k) => ({ x: (k * 29 + 7) % canvas.width, y: -((k * 13) % 60), vx: ((k % 5) - 2) * 6, vy: 50 + (k % 7) * 9, c: SEASON_FX_COLORS[season.id][k % 3], s: 2 + (k % 2) }));
}
// 0 = geçiş yeni başladı .. 1 = bitti (hareketi azaltta hep 1)
const seasonBlend = (now = Date.now()) => (reducedMotion() || !seasonFx.prev ? 1 : Math.min(1, (now - seasonFx.start) / SEASON_BLEND_MS));
function seasonBlendBg() {
  const k = seasonBlend(), e = seasonFx.prev && bgCache[seasonFx.prev];
  if (k >= 1 || !e) return;
  ctx.save(); ctx.globalAlpha = 1 - k; ctx.drawImage(e.c, 0, 0); ctx.restore();
}
function drawSeasonFx(season) {
  const now = Date.now();
  if (now >= seasonFx.until) return;
  const t = 1 - (seasonFx.until - now) / SEASON_BANNER_MS, fade = t > 0.75 ? 1 - (t - 0.75) * 4 : t < 0.1 ? t * 10 : 1;
  ctx.save(); // yalnız oyun alanında: üst şerit (HUD) ve sağ panel parçacıksız kalır
  const W = LAYOUT.mode === "wide" ? PANEL_X : canvas.width;
  ctx.beginPath(); ctx.rect(0, PLAY.y, W, PLAY.h + 14); ctx.clip();
  if (!reducedMotion()) {
    ctx.globalAlpha = fade * 0.75;
    for (const p of seasonFx.parts) {
      const dt = t * 2.6, x = p.x + p.vx * dt + Math.sin(dt * 4 + p.x) * 4, y = p.y + p.vy * dt;
      ctx.fillStyle = "#2b1d14"; ctx.fillRect(x - 1, y - 1, p.s + 2, p.s + 2);
      ctx.fillStyle = p.c; ctx.fillRect(x, y, p.s, p.s);
    }
  }
  const txt = `${season.name} başladı`, bw = 112, bx = Math.round((W - bw) / 2), by = PLAY.y + 6 + Math.round((1 - fade) * -6 * (reducedMotion() ? 0 : 1));
  ctx.globalAlpha = fade; ctx.fillStyle = "#2b1d14"; ctx.fillRect(bx - 1, by - 1, bw + 2, 19);
  ctx.fillStyle = season.color; ctx.fillRect(bx, by, bw, 17); ctx.fillStyle = "#f2f7fa"; ctx.fillRect(bx + 2, by + 2, bw - 4, 13);
  ctx.fillStyle = "#2b1d14"; ctx.font = "9px monospace"; ctx.textAlign = "center"; ctx.fillText(txt, bx + bw / 2, by + 11); ctx.textAlign = "left";
  ctx.restore();
}

// Bildirim rozeti: sağ üst köşede koyu kenarlı kırmızı kutu + sayı
function drawBadge(rect, n) {
  if (!n) return;
  const tall = typeof LAYOUT !== "undefined" && LAYOUT.mode === "tall"; // T94: dikeyde 8 px yazı, etiketi kapatmayacak şekilde bir miktar yukarıda
  const txt = n > 99 ? "99+" : String(n), cw = tall ? 6 : 5, w = Math.max(tall ? 11 : 9, txt.length * cw + 4), h = tall ? 11 : 9, x = Math.round(rect.x + rect.w - w + 3), y = Math.round(rect.y - (tall ? 7 : 4));
  ctx.fillStyle = "#2b1d14"; ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  ctx.fillStyle = "#e53935"; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = "#ff8a80"; ctx.fillRect(x, y, w, 1);
  const f0 = ctx.font; ctx.font = (tall ? "8" : "7") + "px monospace"; ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.fillText(txt, x + w / 2, y + h - 2); ctx.textAlign = "left"; ctx.font = f0; // yazı boyu sızmasın (sonraki sekme etiketleri)
}
const craftableCount = () => RECIPES.filter((rec) => canCraft(state, rec)).length;
const badgeForTab = (tab) => (tab === 0 ? craftableCount() : tab === 3 ? state.skillPoints : tab === DEFTER_TAB ? defterBadge() : tab === TESIS_TAB ? tesisBadge() : 0);
function achNewCount() { return achOpen ? 0 : achNewIds().length; } // T70: kimlik tabanlı (panel açılınca görülmüş sayılır)

// Mevsim çarpanı rozeti: ↑ yeşil (>1), ↓ kırmızı (<1), = gri; sağa hizalı. big: dikey düzen (9 px yazı, 5 px üçgen)
function drawMultBadge(rx, ty, mult, font, big) {
  ctx.font = font;
  const txt = String(mult), w = Math.ceil(ctx.measureText(txt).width), tri = big ? 5 : 3, col = mult > 1 ? "#8bc34a" : mult < 1 ? "#ff8a65" : "#9a9a9a";
  const x = rx - w, cy = ty - (big ? 3 : 2);
  ctx.fillStyle = col; ctx.fillText(txt, x, ty);
  if (mult === 1) { ctx.fillRect(x - tri - 1, cy - 1, tri, 1); ctx.fillRect(x - tri - 1, cy + 1, tri, 1); return; }
  for (let k = 0; k < Math.ceil(tri / 2); k++) { const ww = mult > 1 ? 1 + 2 * k : tri - 2 * k; ctx.fillRect(x - tri - 1 + (tri - ww) / 2, cy - 2 + k, ww, 1); }
}

// T54: tezgâhın altındaki stok değeri etiketi: yazı ölçülür, kutu sığacak kadar genişler (en çok meydan genişliği), meydanın içinde kalır; metin kırpılmaz
function stallLabel() {
  const sc = inventoryValue(state);
  if (sc <= 0 || LAYOUT.mode !== "wide") return null;
  ctx.font = "8px monospace";
  const text = formatNumber(sc), w = Math.max(STALL_BOX.w + 4, Math.ceil(ctx.measureText(text).width) + 6), x = Math.min(382 - w, Math.round(STALL_BOX.x + STALL_BOX.w / 2 - w / 2));
  return { x, y: STALL_BOX.y + STALL_BOX.h, w, h: 10, text };
}

// Hotbar (Y4): altta 8 ekin yuvası + "daha fazla" yuvası (seçici penceresi). Tohum fiyatı yuva içinde, mevsim oku köşede.
// Yuva sırası 11 ekinin penceresidir (hbScroll); seçili ürün evrimleşmişse son yuvada görünür. Kısayol tuşları ürünün kendi tuşudur (1-9, 0, -).
// T61: dikeyde 7 ekin + "…" yuvası: her yuva 33,5 mantıksal px (en dar 360 px ekranda 44 CSS px), geniş düzende 8 ekin + "…"
const hbCount = () => (LAYOUT.mode === "tall" ? 7 : 8);
function hotbarRects() {
  const tall = LAYOUT.mode === "tall", w = tall ? 32 : 24, h = tall ? 34 : 22, pitch = tall ? 33.5 : 25, x0 = tall ? 2 : 8, y = tall ? 263 + TALL_SHIFT : 250;
  return Array.from({ length: hbCount() + 1 }, (_, i) => ({ x: x0 + i * pitch, y, w, h }));
}
const hbMoreRect = () => hotbarRects()[hbCount()];
function hotbarEntries() {
  const base = SELECTABLE_CROPS.filter((id) => !cropInfo(id).evolved), idx = base.indexOf(state.selectedCrop);
  const n = hbCount();
  if (idx >= 0) { if (idx < hbScroll) hbScroll = idx; else if (idx >= hbScroll + n) hbScroll = idx - (n - 1); }
  hbScroll = clamp(hbScroll, 0, Math.max(0, base.length - n));
  const list = base.slice(hbScroll, hbScroll + n);
  if (idx < 0 && state.selectedCrop) list[n - 1] = state.selectedCrop;
  return list;
}
function drawHotbar() {
  const rects = hotbarRects(), ids = hotbarEntries(), tall = LAYOUT.mode === "tall", season = currentSeason(state).id, sz = tall ? 16 : 14;
  ids.forEach((id, i) => {
    const r = rects[i], c = cropInfo(id), ok = canPlant(state, id) && canAffordSeedOrFree(id), sel = state.selectedCrop === id;
    const locked = (!!c.plantSeasons && !c.plantSeasons.includes(season)) || !cropUnlocked(state, id), mult = c.evolved ? 1 : c.seasonMult[season], key = SELECT_KEYS[SELECTABLE_CROPS.indexOf(id)] || "";
    ctx.fillStyle = sel ? "#2e7d32" : "#3b3b3b"; ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.strokeStyle = sel ? "#fff" : "#1d1d1d"; ctx.lineWidth = 1; ctx.strokeRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1);
    ctx.globalAlpha = ok ? 1 : 0.4;
    const row = spriteRow(id);
    if (ready(images.crops) && row >= 0 && row < images.crops.naturalHeight / ART) drawHarvest(row, r.x + (r.w - sz) / 2, r.y + 1, sz, sz);
    else drawItemIcon(id, r.x + (r.w - sz) / 2, r.y + 1, sz);
    ctx.font = tall ? "9px monospace" : "7px monospace"; ctx.textAlign = "center";
    const label = c.evolved ? "x" + formatNumber(state.inventory[id] || 0) : formatNumber(c.seedCost), ty = r.y + r.h - 2;
    ctx.fillStyle = "#2b1d14"; ctx.fillText(label, r.x + r.w / 2 + 1, ty + 1, r.w - 2);
    ctx.fillStyle = sel ? "#fff" : "#f3e3c0"; ctx.fillText(label, r.x + r.w / 2, ty, r.w - 2); ctx.textAlign = "left";
    ctx.globalAlpha = 1;
    if (!locked && mult !== 1) { const up = mult > 1, tx = r.x + r.w - 6, tyy = r.y + 3, t = tall ? 4 : 3; ctx.fillStyle = up ? "#8bc34a" : "#ff8a65"; for (let k = 0; k < t; k++) { const ww = up ? 1 + 2 * k : 2 * t - 1 - 2 * k; ctx.fillRect(tx + t - 1 - (ww - 1) / 2, tyy + k, ww, 1); } }
    if (locked) drawIconSized("lock", r.x + r.w - 10, r.y + 1, 9);
    if (isHybridCrop(id)) drawHybridBadge(r.x + 1, r.y + (tall ? 1 : 9), 7); // T108
    if (key && !tall) { ctx.font = "6px monospace"; ctx.fillStyle = "rgba(255,255,255,0.75)"; ctx.fillText(key, r.x + 2, r.y + 7); }
  });
  const m = hbMoreRect();
  ctx.fillStyle = selOpen ? "#ffd54f" : "#3b3b3b"; ctx.fillRect(m.x, m.y, m.w, m.h);
  ctx.strokeStyle = "#1d1d1d"; ctx.strokeRect(m.x + 0.5, m.y + 0.5, m.w - 1, m.h - 1);
  ctx.fillStyle = selOpen ? "#2a1f0a" : "#ddd";
  const hidden = hotbarHidden(), dy = hidden ? -3 : 0;
  for (let k = 0; k < 3; k++) ctx.fillRect(m.x + m.w / 2 - 5 + k * 4, m.y + m.h / 2 - 1 + dy, 2, 2);
  if (hidden) { ctx.font = tall ? "9px monospace" : "7px monospace"; ctx.textAlign = "center"; ctx.fillText("+" + hidden, m.x + m.w / 2, m.y + m.h - 3); ctx.textAlign = "left"; } // T54: hotbar'a sığmayan ürün sayısı
}
// Hotbar penceresine sığmayan (ekin + evrim) ürün sayısı; "…" yuvasında "+N" olarak görünür
const hotbarHidden = () => Math.max(0, SELECTABLE_CROPS.length - hotbarEntries().length);

// Envanter ızgarası (Y5, yalnız geniş düzen): depodaki ürünlerden 12 yuva; yuvaya basınca Sat / Sakla düğmeleri; fazlası "+N" yuvasıyla Depo penceresi
const invIds = () => { const ids = depoIds(); return ids.length > INV.cols * INV.rows ? ids.slice(0, INV.cols * INV.rows - 1) : ids; };
const invRects = () => Array.from({ length: INV.cols * INV.rows }, (_, i) => ({ x: INV.x + (i % INV.cols) * (INV.w + INV.gap), y: INV.y + Math.floor(i / INV.cols) * (INV.h + (INV.vgap ?? INV.gap)), w: INV.w, h: INV.h }));
const invActionRects = () => (LAYOUT.mode === "tall"
  ? { sell: { x: UI.depo.x + UI.depo.w - 126, y: UI.depo.y + 2, w: 62, h: UI.depo.h - 4 }, hold: { x: UI.depo.x + UI.depo.w - 62, y: UI.depo.y + 2, w: 60, h: UI.depo.h - 4 } } // dikeyde tek satır: ad solda, düğmeler sağda
  : { sell: { x: UI.depo.x + 2, y: UI.depo.y + 13, w: 58, h: 16 }, hold: { x: UI.depo.x + 62, y: UI.depo.y + 13, w: 58, h: 16 } });
function drawInventoryGrid() {
  ctx.fillStyle = "rgba(20,12,6,0.55)"; ctx.fillRect(INV.x - 2, INV.y - 2, INV.cols * (INV.w + INV.gap) + 2, INV.rows * (INV.h + (INV.vgap ?? INV.gap)) + 2);
  const rects = invRects(), ids = invIds(), all = depoIds(), best = bestToSell();
  if (invSel && !ids.includes(invSel)) invSel = null;
  rects.forEach((r, i) => {
    const id = ids[i], more = !id && i === rects.length - 1 && all.length > ids.length;
    ctx.fillStyle = id && state.hold[id] ? "#2c4a6b" : "#4d3a25"; ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.strokeStyle = id && id === invSel ? "#ffd54f" : "#2b1d14"; ctx.lineWidth = 1; ctx.strokeRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1);
    if (id) {
      drawItemIcon(id, r.x + (r.w - 14) / 2, r.y + 1, 14); drawSlotPrice(r, id, best);
      ctx.font = "7px monospace"; ctx.textAlign = "right"; const n = formatNumber(state.inventory[id]);
      ctx.fillStyle = "#2b1d14"; ctx.fillText(n, r.x + r.w - 1, r.y + r.h - 1, r.w - 2); ctx.fillStyle = "#fff"; ctx.fillText(n, r.x + r.w - 2, r.y + r.h - 2, r.w - 2); ctx.textAlign = "left";
    } else if (more) { ctx.font = "8px monospace"; ctx.fillStyle = "#ffd54f"; ctx.textAlign = "center"; ctx.fillText("+" + (all.length - ids.length), r.x + r.w / 2, r.y + r.h / 2 + 3); ctx.textAlign = "left"; }
  });
  if (!all.length) { const f = rects[0], l = rects[rects.length - 1]; ctx.font = "7px monospace"; ctx.fillStyle = "rgba(255,255,255,0.45)"; ctx.textAlign = "center"; ctx.fillText("Boş: ürün topla", (f.x + l.x + l.w) / 2, (f.y + l.y + l.h) / 2 + 3, l.x + l.w - f.x - 4); ctx.textAlign = "left"; } // boş çantada ipucu
}
// Bildirim geçmişi: kutuya sığan son satırlar, en yeni altta; tekerlek ya da parmakla eskiye kaydırılır (logScroll)
let logCache = { key: "", lines: [] };
function logLines(w) {
  const key = noticeLog.length + "|" + noticeLog[noticeLog.length - 1] + "|" + w;
  if (logCache.key === key) return logCache.lines;
  ctx.font = "8px monospace";
  const lines = [];
  noticeLog.forEach((text, n) => {
    let cur = "";
    const flush = () => { lines.push({ s: cur, first: !lines.length || lines[lines.length - 1].n !== n, n }); cur = ""; };
    for (const word of text.split(" ")) { const cand = cur ? cur + " " + word : word; if (ctx.measureText(cand).width <= w - 12 || !cur) cur = cand; else { flush(); cur = word; } }
    flush();
  });
  logCache = { key, lines };
  return lines;
}
const logRect = () => (LAYOUT.mode === "tall" ? LOG_BOX : logOpen && !overlay.open ? { x: 8, y: 40, w: 236, h: 124 } : null);
function drawLogBox(r, rows, popup) {
  ctx.fillStyle = popup ? "rgba(20,12,6,0.94)" : "rgba(0,0,0,0.55)"; ctx.fillRect(r.x, r.y, r.w, r.h);
  if (popup) { ctx.strokeStyle = "#c9955a"; ctx.lineWidth = 1; ctx.strokeRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1); }
  ctx.font = "8px monospace";
  const lines = logLines(r.w), top = popup ? 12 : 0, rowsShown = rows;
  if (popup) { ctx.fillStyle = "#c9955a"; ctx.fillText("Bildirim geçmişi (J: kapat)", r.x + 5, r.y + 9); }
  if (!lines.length) { ctx.fillStyle = "#8a7d68"; ctx.fillText(UI.hint || "Henüz bildirim yok", r.x + 6, r.y + top + 10, r.w - 12); return; }
  logScroll = clamp(logScroll, 0, Math.max(0, lines.length - rowsShown));
  const end = lines.length - logScroll, start = Math.max(0, end - rowsShown), lastN = lines[lines.length - 1].n;
  for (let i = start; i < end; i++) {
    const ln = lines[i], y = r.y + top + 10 + (i - start + (rowsShown - (end - start))) * 10 - (popup ? 0 : 1);
    ctx.fillStyle = ln.n === lastN ? "#ffd54f" : "#cdbfa8";
    ctx.fillText((ln.first ? "• " : "  ") + ln.s, r.x + 4, y, r.w - 8);
  }
  if (start > 0) { ctx.fillStyle = "#c9955a"; ctx.fillText("▲", r.x + r.w - 9, r.y + top + 9); }
  if (logScroll > 0) { ctx.fillStyle = "#c9955a"; ctx.fillText("▼", r.x + r.w - 9, r.y + r.h - 3); }
}
function drawInvActions() {
  const D = UI.depo, a = invActionRects(), id = invSel;
  ctx.fillStyle = "rgba(0,0,0,0.5)"; ctx.fillRect(D.x, D.y, D.w, D.h);
  const tall = LAYOUT.mode === "tall";
  ctx.font = "9px monospace"; ctx.fillStyle = "#fff"; ctx.fillText(`${itemInfo(id).name} x${formatNumber(state.inventory[id] || 0)}`, D.x + 3, tall ? D.y + D.h / 2 + 3 : D.y + 9, tall ? D.w - 134 : D.w - 6);
  const can = (state.inventory[id] || 0) > feedReserved(state, id);
  ctx.fillStyle = can ? "#2e7d32" : "#444"; ctx.fillRect(a.sell.x, a.sell.y, a.sell.w, a.sell.h);
  ctx.fillStyle = state.hold[id] ? "#1f5f99" : "#6b5a40"; ctx.fillRect(a.hold.x, a.hold.y, a.hold.w, a.hold.h);
  ctx.fillStyle = can ? "#fff" : "#888"; ctx.textAlign = "center"; ctx.fillText(t("hud.sell"), a.sell.x + a.sell.w / 2, a.sell.y + a.sell.h / 2 + 3);
  ctx.fillStyle = "#fff"; ctx.fillText(state.hold[id] ? "SAKLI" : "Sakla", a.hold.x + a.hold.w / 2, a.hold.y + a.hold.h / 2 + 3); ctx.textAlign = "left";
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
    const sel = state.selectedCrop === id, seasonLocked = (!!c.plantSeasons && !c.plantSeasons.includes(season)) || !cropUnlocked(state, id);
    ctx.fillStyle = sel ? "#2e7d32" : "#444";
    ctx.fillRect(b.x, b.y, b.w, b.h);
    if (sel) { ctx.strokeStyle = "#fff"; ctx.lineWidth = 1; ctx.strokeRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1); }
    ctx.globalAlpha = ok ? 1 : 0.4;
    const ty = b.y + b.h / 2 + 3, ix = b.x + (tall ? 2 : 7), mult = c.evolved ? 1 : c.seasonMult[season];
    if (!tall) { ctx.fillStyle = "rgba(255,255,255,0.8)"; ctx.font = "7px monospace"; ctx.fillText(key, b.x + 2, b.y + 8); } // kısayol rozeti
    if (ready(images.crops) && row >= 0 && row < images.crops.naturalHeight / ART) drawHarvest(row, ix, b.y + (b.h - (tall ? 16 : 14)) / 2, tall ? 16 : 14, tall ? 16 : 14);
    else drawItemIcon(id, ix, b.y + (b.h - (tall ? 16 : 14)) / 2, tall ? 16 : 14);
    ctx.fillStyle = "#fff"; ctx.font = tall ? "9px monospace" : "8px monospace";
    const lx = ix + (tall ? 18 : 15), room = b.x + b.w - lx - (tall ? 3 : 1);
    if (tall) {
      ctx.fillText(c.evolved ? c.name : `${c.name} ${formatNumber(c.seedCost)}`, lx, ty, room - 36);
      if (!seasonLocked && !c.evolved) drawMultBadge(b.x + b.w - 3, ty, mult, "9px monospace", true);
      else if (c.evolved) { ctx.textAlign = "right"; ctx.fillText("x" + formatNumber(state.inventory[id] || 0), b.x + b.w - 3, ty); ctx.textAlign = "left"; }
    } else {
      ctx.fillText(c.name, lx, b.y + 9, room);
      ctx.font = "7px monospace";
      if (c.evolved) { ctx.fillStyle = "#cdbb9a"; ctx.fillText(t("hud.have", { n: formatNumber(state.inventory[id] || 0) }), lx, b.y + 18, room - 22); drawMultBadge(b.x + b.w - 2, b.y + 18, Math.round(marketMult(state, id) * 10) / 10, "7px monospace", false); }
      else if (seasonLocked) { c.plantSeasons.forEach((sid, k) => drawIconSized(sid, lx + k * 9, b.y + 10, 8)); }
      else { ctx.fillStyle = "#cdbb9a"; ctx.fillText(formatNumber(c.seedCost), lx, b.y + 18); drawMultBadge(b.x + b.w - 2, b.y + 18, mult, "7px monospace", false); }
    }
    if (isHybridCrop(id)) drawHybridBadge(tall ? b.x + 1 : b.x + b.w - 9, b.y + 1, 7); // T108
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
    const txt = !cropUnlocked(state, state.selectedCrop) ? `${c.name}: ${c.unlockRebirth}. doğuştan sonra açılır` : locked ? `${c.name}: yalnız ${c.plantSeasons.map((sid) => SEASON_NAME[sid] || sid).join("/")}` : c.evolved ? `${c.name}: elde ${formatNumber(state.inventory[state.selectedCrop] || 0)}` : `${c.name}: tohum ${formatNumber(c.seedCost)} · mevsim x${c.seasonMult[season]}`;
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
