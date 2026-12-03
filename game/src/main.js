// Ana betik 4/4 (K49): frame döngüsü, tuval boyutu, fare/dokunma/klavye girdisi ve oyunun başlatılması (en son yüklenir).

function frame(now) {
  const dt = Math.max(0, Math.min((now - last) / 1000, 1)); // ilk karede now < last olabilir
  perfSample((now - last) / 1000 * 1000);
  last = now;
  if (LANG !== state.settings.lang) setLang(state.settings.lang); // K72: dil ayarı kayıttan/içe aktarmadan da gelir
  update(dt);
  stepFx(dt);
  if (perfShouldDraw(now)) { if (mine.open) { if (pazar.open) { tickPazar(dt); drawPazar(); } else drawMine(); } else { draw(); drawFx(); } } // maden sahnesi çiftlik çiziminin yerine geçer; çiftlik arkada çalışmaya devam eder
  if (!document.hidden) requestAnimationFrame(frame); // T79: gizli sekmede döngü durur, dönünce visibilitychange başlatır
}

// Yeniden doğuş: onay penceresinde kazanılacak tohum gösterilir
function rebirthUI() { // T83: onay tuval içi pencerede (rebirthAsk); window.confirm yok
  if (!canRebirth(state)) { notify(`Yeniden doğuş için ${EXPANSION.maxPlots} tarla ve ${formatNumber(rebirthMinSold(state))} satış gerek (bu tur ${formatNumber(tourSold(state))})`, 3500); return; }
  rebirthAsk = true; sfx("ask");
}
function legendUI() { // K71: Efsane Çiftlik; aynı onay penceresi
  if (!canLegend(state)) { notify(`Efsane için ${LEGEND.minCount}. doğuş ve ${LEGEND.seedsPerSeal} Altın Tohum gerek (${state.prestige.count}. doğuş, ${state.prestige.seeds} tohum)`, 3500); return; }
  rebirthAsk = "legend";
}
function rebirthDo() {
  if (rebirthAsk === "legend") {
    rebirthAsk = false;
    const g = legendRebirth(state);
    if (g) { saveGame(state); overlay.open = false; overlay.farmView = 0; notify(`Efsane Çiftlik! +${g} Efsane Mührü`, 4000); }
    return;
  }
  rebirthAsk = false;
  if (!canRebirth(state)) return;
  const gain = rebirthGain(state);
  rebirth(state); saveGame(state); overlay.open = false; overlay.farmView = 0; notify(`Yeniden doğdun! +${gain} Altın Tohum`, 3500); cineStart(gain); // T68: sinematik yalnız görsel
  for (const id of CROP_ORDER) if (CROPS[id].unlockRebirth === state.prestige.count) notify(`Yeni ürün açıldı: ${CROPS[id].name}`, 4000); // K60
}

// Kayıt yedeği: K metni panoya kopyalar (olmazsa kutuda gösterir), L yapıştırılan metni yükler
function exportSaveUI() {
  saveGame(state);
  const text = exportSave(state);
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(() => notify("Kayıt panoya kopyalandı", 2500), () => window.prompt("Kayıt metnini kopyala:", text));
  else window.prompt("Kayıt metnini kopyala:", text);
}

// J: son otomatik yedeğe dön (onaylı); her yedek en çok 5 dk'da bir alınır, iki tane tutulur
function restoreBackupUI() {
  const n = backupCount();
  if (!n) { notify("Otomatik yedek yok", 2500); return; }
  if (!window.confirm(`Otomatik yedeğe dönülsün mü? (${n} yedek var; en yenisi yüklenir, mevcut ilerleme değişir)`)) return;
  const s = restoreBackup(0) || restoreBackup(1);
  if (!s) { notify("Yedek okunamadı, hiçbir şey değişmedi", 3500); return; }
  state = s; saveGame(state); overlay.open = false; notify("Yedek yüklendi", 2500);
}

function importSaveUI() {
  const text = window.prompt("Yedek kayıt metnini yapıştır (mevcut kayıt değişir):");
  if (!text) return;
  const s = importSave(text);
  if (!s) { notify(text.trim().startsWith("CIFTLIK1:") ? "Kayıt metni eksik ya da bozuk (kopyalarken kesilmiş olabilir), hiçbir şey değişmedi" : "Bu bir Çiftlik yedeği değil (metin CIFTLIK1: ile başlamalı), hiçbir şey değişmedi", 4500); return; }
  state = s; saveGame(state); overlay.open = false; notify("Kayıt yüklendi", 2500);
}

// Tuvali pencereye sığan en büyük tam sayı katında göster (küçük ekranda kesirli küçült)
// T61: güvenli alan (çentik, alt çubuk): body dolgusu env(safe-area-inset-*) ile gelir; tuval yalnız dolgunun içindeki alana sığar
function safeArea() {
  const cs = getComputedStyle(document.body), n = (v) => parseFloat(v) || 0;
  return { l: n(cs.paddingLeft), r: n(cs.paddingRight), t: n(cs.paddingTop), b: n(cs.paddingBottom) };
}
function fitCanvas() {
  const sa = safeArea(), aw = window.innerWidth - sa.l - sa.r, ah = window.innerHeight - sa.t - sa.b;
  const fit = Math.min(aw / canvas.width, ah / canvas.height);
  const phoneLandscape = window.innerHeight < 500 || (typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches); // yatay telefon: tam sayıya yuvarlamak tuvali küçültür, kesirli ölçek
  const dpr = Math.max(1, window.devicePixelRatio || 1); // T76: ölçek aygıt pikselinde tam sayı olsun (yüksek DPI'da 2,5x gibi yarım adımlar da keskin)
  const k = fit >= 1 && LAYOUT.mode === "wide" && !(phoneLandscape && fit < 3) ? Math.floor(fit * dpr + 1e-6) / dpr : fit; // dikey düzende kesirli ölçek (dar ekranda sığsın)
  canvas.style.width = canvas.width * k + "px";
  canvas.style.height = canvas.height * k + "px";
  const res = LAYOUT.mode === "tall" ? Math.min(4, Math.max(1, Math.ceil(k * dpr - 0.05))) : 1; // dikeyde tuval aygıt pikseline yakın çözünürlükte çizilir (yazı keskin); küçültme yumuşak
  if (res !== hiS) setCanvasRes(res);
  canvas.style.imageRendering = res > 1 ? "auto" : "";
  fontFloor = LAYOUT.mode === "tall" || (phoneLandscape && k < 2) ? Math.ceil(11 / k) : 0;
}
// T76: tam ekran (F tuşu ve Ayarlar satırı); yeniden boyutlanınca durum bozulmaz, yalnız ölçek değişir
function toggleFullscreen() {
  try {
    if (document.fullscreenElement) document.exitFullscreen();
    else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen();
  } catch (e) { /* tam ekran engelli: sessizce geç */ }
}
window.addEventListener("resize", () => { const l = chooseLayout(); if (l !== LAYOUT.mode || (l === "tall" && canvas.height !== TALL_BASE + tallExtra())) applyLayout(l); else fitCanvas(); }); // T82: dikeyde yükseklik değişince tuval yeniden boyutlanır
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
  if (rebirthAsk) { layoutRebirthAsk(); return [{ name: "doğuş vazgeç", rect: RB_NO }, { name: "doğuş onayla", rect: RB_YES }]; } // T83
  if (traderOpen && traderPresent()) { // T55: tüccar penceresi
    layoutTrader(); out.push({ name: "tüccar kapat", rect: TRD_CLOSE });
    state.trader.offers.forEach((o, i) => { if (trdIsSeed(o)) TRADER.seedQtys.forEach((q, k) => out.push({ name: `tüccar tohum ${q} adet`, rect: trdQtyBtn(i, k) })); else out.push({ name: "tüccar teklif " + i, rect: trdBtn(i) }); });
    return out;
  }
  if (setOpen) { // ayarlar penceresi kiplidir: yalnız kendi hedefleri tıklanır
    out.push({ name: "ayar kapat", rect: SET_CLOSE() });
    SET_ROWS.forEach((r, i) => { if (r.stepper) { const st = setStepRects(i); out.push({ name: "ayar " + r.name + " azalt", rect: st.minus }, { name: "ayar " + r.name + " artır", rect: st.plus }); } else out.push({ name: "ayar " + r.name, rect: setRowRect(i) }); });
    return out;
  }
  hotbarEntries().forEach((id, i) => out.push({ name: "hotbar " + id, rect: hb[i] }));
  { const L = tutorialLayout(); if (L) { out.push({ name: L.skip.name, rect: L.skip }); if (L.next) out.push({ name: L.next.name, rect: L.next }); } }
  out.push({ name: "hotbar daha fazla", rect: hbMoreRect() });
  { const ir = invRects(), ids = invIds(); ir.forEach((r, i) => { if (ids[i]) out.push({ name: "envanter " + ids[i], rect: r }); }); }
  if (selOpen) {
    const e = selectorEntries(), { rects } = selectorRects(e);
    selectorTabs().forEach((t) => out.push({ name: "seçici " + t.name, rect: t }));
    e.forEach((x, i) => { if (rects[i]) out.push({ name: "ürün " + x.id, rect: rects[i] }); });
  }
  if (LAYOUT.mode === "wide") out.push({ name: "sipariş panosu", rect: BOARD_BOX }, { name: "tezgâh", rect: STALL_BOX });
  { const lot = nextLot(); if (lot) out.push({ name: "arsa", rect: lot }); }
  MENU_BTNS.forEach((mb) => out.push({ name: "menü " + mb.name, rect: mb }));
  if (CONFIG.mineEnabled) out.push({ name: "maden", rect: MINE_BTN });
  if (!hudBtnsHidden()) out.push({ name: "ayarlar", rect: gearBtn() });
  { const qc = questChipRect(); if (qc) out.push({ name: "görev rozeti", rect: qc }); }
  out.push({ name: "hepsini sat", rect: SELL_BTN }, { name: "depo", rect: UI.depo }, { name: "çiftçi al", rect: FARMER_BTN }, { name: "tarla al", rect: EXPAND_BTN }, { name: "sipariş", rect: ORDER_BTN }, { name: "ses", rect: soundBtn() });
  return out;
}
const mouse = { x: -1, y: -1 }; // mantıksal tuval koordinatı (gezinme ipuçları için)
canvas.addEventListener("mousemove", (e) => {
  const b = canvas.getBoundingClientRect();
  mouse.x = (e.clientX - b.left) * canvas.width / b.width; mouse.y = (e.clientY - b.top) * canvas.height / b.height;
});
canvas.addEventListener("wheel", (e) => {
  const d = e.deltaY > 0 ? 1 : -1;
  if (achOpen) { scrollAch(d * 2); e.preventDefault(); return; }
  { const lr = logRect(); if (lr && hit(lr, mouse.x, mouse.y)) { logScroll -= d; e.preventDefault(); return; } }
  if (!overlay.open && selOpen && LAYOUT.mode === "wide" && mouse.x >= UI.list.x && mouse.y >= UI.list.y && mouse.y < UI.list.y + 13 + UI.rowsVisible * SEL_ROW) { cropScroll += d; e.preventDefault(); return; }
  if (!overlay.open && mouse.y >= hotbarRects()[0].y - 2 && mouse.x < hbMoreRect().x + hbMoreRect().w) { hbScroll += d; e.preventDefault(); return; }
  if (overlay.open && overlayScrolls()) { scrollOverlay(d); e.preventDefault(); }
}, { passive: false });
// dokunmatik: Depo listesini parmakla yukarı/aşağı sürükle
let touchY = null;
let pressTimer = 0;
canvas.addEventListener("touchstart", (e) => {
  ovDown = true; // T71
  haptic.touch = true; // T61: dokunmatik cihaz: titreşim açılır
  touchY = e.touches[0].clientY;
  { const p = canvasXY(e.touches[0].clientX, e.touches[0].clientY), lr = logRect(); logSwipe = lr && hit(lr, p.x, p.y) ? { y: p.y } : null; dragStart(p.x, p.y); hotbarSwipe(e.touches[0].clientX, e.touches[0].clientY, "start"); }
  const b = canvas.getBoundingClientRect(), tx = (e.touches[0].clientX - b.left) * canvas.width / b.width, ty = (e.touches[0].clientY - b.top) * canvas.height / b.height;
  clearTimeout(pressTimer);
  pressTimer = setTimeout(() => { if (hintAreas().some((r) => hit(r, tx, ty))) { mouse.x = tx; mouse.y = ty; hintTouch.until = Date.now() + 3500; } }, 450); // uzun basış: ipucu
}, { passive: true });
canvas.addEventListener("touchend", () => { ovDown = false; clearTimeout(pressTimer); dragEnd(); if (hbSwipe && hbSwipe.moved) { drag.suppress = true; setTimeout(() => { drag.suppress = false; }, 80); } hbSwipe = null; }, { passive: true });
canvas.addEventListener("touchcancel", dragEnd, { passive: true });
// T54: hotbar'da yana sürükleme ekin penceresini kaydırır (her hotbar adımında bir ürün)
let hbSwipe = null, logSwipe = null; // logSwipe: geçmiş kutusunda parmakla kaydırma
function hotbarSwipe(clientX, clientY, phase) {
  const p = canvasXY(clientX, clientY), r0 = hotbarRects()[0], r8 = hbMoreRect();
  if (phase === "start") { hbSwipe = !overlay.open && !setOpen && p.y >= r0.y && p.y < r0.y + r0.h && p.x >= r0.x && p.x < r8.x + r8.w ? { x: p.x, moved: false } : null; return false; }
  if (!hbSwipe) return false;
  const step = r8.x - hotbarRects()[hbCount() - 1].x;
  if (Math.abs(p.x - hbSwipe.x) >= step) { hbScroll += p.x < hbSwipe.x ? 1 : -1; hbSwipe.x = p.x; hbSwipe.moved = true; }
  return hbSwipe.moved;
}
canvas.addEventListener("touchmove", (e) => {
  if (logSwipe) { const p = canvasXY(e.touches[0].clientX, e.touches[0].clientY); if (Math.abs(p.y - logSwipe.y) >= 10) { logScroll += p.y > logSwipe.y ? 1 : -1; logSwipe.y = p.y; } e.preventDefault(); clearTimeout(pressTimer); return; }
  if (hotbarSwipe(e.touches[0].clientX, e.touches[0].clientY, "move")) { e.preventDefault(); clearTimeout(pressTimer); return; }
  if (drag.down) { const p = canvasXY(e.touches[0].clientX, e.touches[0].clientY); dragMove(p.x, p.y); if (drag.on) { e.preventDefault(); clearTimeout(pressTimer); return; } }
  if (achOpen && touchY !== null) { // K58: başarım listesini parmakla kaydır
    const dy = e.touches[0].clientY - touchY, step = (achGeo().ch + achGeo().gap) * canvas.getBoundingClientRect().height / canvas.height;
    if (Math.abs(dy) >= step) { scrollAch(dy < 0 ? 1 : -1); touchY = e.touches[0].clientY; }
    e.preventDefault(); return;
  }
  if (!overlay.open || !overlayScrolls() || touchY === null) return;
  const dy = e.touches[0].clientY - touchY, step = overlayScrollStep() * canvas.getBoundingClientRect().height / canvas.height;
  if (Math.abs(dy) >= step) { scrollOverlay(dy < 0 ? 1 : -1); touchY = e.touches[0].clientY; }
  e.preventDefault();
}, { passive: false });

// K31: basılı sürükleme: üzerinden geçilen her tarlada tek eylem (olgunsa hasat çantaya, boşsa ekim). Menzil aranmaz; çanta dolunca durur.
// Tek tıklama davranışı aynı kalır: sürükleme başlamadıysa click olayı yürüme/eylem yapar.
const drag = { down: false, on: false, first: -1, visited: new Set(), stopped: false, warned: false, count: 0, suppress: false };
const dragBlocked = () => mine.open || overlay.open || achOpen || ordOpen || traderOpen || bossOpen || setOpen || rebirthAsk || awayReport || welcomeShown();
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
    if (harvestPlot(state, i, true)) { drag.count++; playerDo("pull"); }
  } else if (!p) {
    if (plantPlot(state, i)) { drag.count++; playerDo("dig"); }
    else if (!drag.warned) { const why = plantBlockReason(state, i); if (why) { notify(why); drag.warned = true; } }
  }
}
function dragMove(x, y) {
  if (!drag.down || dragBlocked()) return;
  drag.px = x; drag.py = y;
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
window.addEventListener("mouseup", () => { ovDown = false; dragEnd(); });
canvas.addEventListener("mousedown", (e) => { if (e.button === 0) ovDown = true; }); // T71: düğme basılı görünümü
window.addEventListener("blur", () => { ovDown = false; });

// Q: karakterin menzilindeki tüm olgun tarlaları çanta dolana kadar toplar
function harvestAllInReach() {
  let n = 0, full = false;
  for (let i = 0; i < state.plots.length; i++) {
    const p = state.plots[i];
    if (!p || plotProgress(p) < 1 || !inReach(state, { rect: plotRect(state, i) })) continue;
    if (carryCount(state) >= carryCap(state)) { full = true; break; }
    if (harvestPlot(state, i, true)) { n++; playerDo("pull"); }
  }
  if (full) notify(n ? `${n} tarla toplandı, çanta dolu` : "Çanta dolu: depoya git", 2000);
  else if (n) notify(`${n} tarla toplandı`, 1500);
  else notify("Menzilde olgun tarla yok", 1200);
  return n;
}
// Shift+Q: karakterin menzilindeki boş tarlalara seçili ürünü eker (para ya da tohum bitince durur)
function plantAllInReach() {
  let n = 0, blocked = null;
  for (let i = 0; i < state.plots.length; i++) {
    if (state.plots[i] || !inReach(state, { rect: plotRect(state, i) })) continue;
    if (plantPlot(state, i)) { n++; playerDo("dig"); } else { blocked = plantBlockReason(state, i); break; }
  }
  if (n) notify(`${n} tarla ekildi`, 1500);
  else notify(blocked || "Menzilde boş tarla yok", 1500);
  return n;
}
canvas.addEventListener("mouseleave", () => { mouse.x = mouse.y = -1; });
canvas.addEventListener("contextmenu", (e) => e.preventDefault()); // sağ tık / uzun basış tarayıcı menüsünü açmasın
canvas.addEventListener("click", (e) => {
  if (cineActive()) { cineSkip(); return; } // T68: sinematik tıkla atlanır
  if (drag.suppress) { drag.suppress = false; return; }
  const b = canvas.getBoundingClientRect();
  const x = (e.clientX - b.left) * canvas.width / b.width;
  const y = (e.clientY - b.top) * canvas.height / b.height;
  if (mine.open) { if (pazar.open) { pazarClick(x, y); return; } sfx("click"); mineClick(x, y); return; }
  if (!hit(PLAY, x, y) || overlay.open || setOpen) sfx("click"); // düğme ve pencere dokunuşları: kısa tık
  if (fxClick(x, y)) return;
  if (overlay.open) { overlayClick(x, y, e.shiftKey); return; }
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
  buttons.push({ ...hbMoreRect(), run: () => { selOpen = !selOpen; } });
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
  if (wide && logOpen) { logOpen = false; return; } // geçmiş penceresi: dokununca kapanır
  if (wide && noticeActive()) buttons.push({ x: HUD.goal.x, y: HUD.goal.y, w: 232, h: 24, run: () => { logOpen = true; } }); // geniş düzende bildirime dokununca geçmiş açılır
  if (wide) buttons.push({ ...BOARD_BOX, run: toggleOrders }, { ...STALL_BOX, run: () => sellAll(state) });
  if (CONFIG.mineEnabled) buttons.push({ ...MINE_BTN, run: mineOpen }); buttons.push(...MENU_BTNS.map((mb) => ({ ...mb, run: () => { overlay.open = true; overlay.tab = mb.tab; } })),
    { ...SELL_BTN, run: () => sellAll(state) }, ...(invSel ? [] : [{ ...UI.depo, run: () => { overlay.open = true; overlay.tab = 2; } }]), { ...FARMER_BTN, run: () => buyFarmer(state) }, { ...EXPAND_BTN, run: () => buyPlot(state) }, { ...ORDER_BTN, run: toggleOrders });
  const pressed = pickButton(buttons, x, y);
  if (pressed) { pressed.run(); return; }
  if (hit(PLAY, x, y) && traderCampHit(x, y)) { toggleTrader(); return; } // T55: tüccara tıkla (K86: gezen hayvandan önce)
  { const an = animalAt(x, y); if (an) { animalPoke(an); return; } } // T72: hayvana tıkla (T95: ağıl oyun alanının üstünde)
  if (hit(PLAY, x, y) || hit(PIER, x, y)) {
    if (hit(PLAY, x, y) && buildingClick(x, y)) return; // T72: ev ve sera Çiftlik sekmesini açar
    // oyun alanına tıklayınca karakter oraya yürür; nesneye tıklandıysa yaklaşınca etkileşir
    const t = targetAt(state, x, y);
    if (t && inReach(state, t)) { actOn(t); return; }
    walkTarget = t ? { x: clamp(t.rect.x + t.rect.w / 2, PLAYER_SIZE / 2, PLAY.w - PLAYER_SIZE / 2), y: clamp(t.rect.y + t.rect.h + 10, PLAY.y + PLAYER_SIZE / 2, PLAY.y + PLAY.h - PLAYER_SIZE / 2), act: t } : { x, y, act: null };
  }
});
window.addEventListener("keyup", (e) => keysDown.delete(e.key.toLowerCase()));
window.addEventListener("blur", () => keysDown.clear());
window.addEventListener("keydown", (e) => {
  const k = e.key.toLowerCase();
  if (mine.open) { if (k === "escape") { if (pazar.open) pazarClose(); else mineClose(); } else if ((k === "e" || k === " ") && !pazar.open) { mineSmithTap(); e.preventDefault(); } return; }
  if (cineActive()) { cineSkip(); return; } // T68
  if (k === "v" && !e.ctrlKey && !e.metaKey && !e.altKey) { toggleFullscreen(); return; } // T76 (F çiftçi almaya ayrılmıştır; tam ekran V)
  if (k.startsWith("arrow")) e.preventDefault(); // sayfa kaymasın
  if (e.shiftKey && (k === "arrowleft" || k === "arrowright") && !overlay.open) { cycleCrop(k === "arrowright" ? 1 : -1); return; } // T54: Shift+ok ürün değiştirir, yürütmez
  if (k === "a" && e.shiftKey && !overlay.open && !e.ctrlKey && !e.metaKey) { if (state.barn) notify("Ahır zaten var", 1500); else if (state.hens < 1) notify("Ahır için önce tavuk gerek", 1500); else if (buyBarn(state)) notify("Ahır alındı! İnekler depodaki mısırla beslenir", 2500); else notify(`Ahır için ${formatNumber(BARN.barnCost)} para gerek`, 1500); return; } // Shift+A: ahırı binaya gitmeden kur (yürümeyi tetiklemez)
  if (achOpen && (k === "arrowup" || k === "arrowdown")) { scrollAch(k === "arrowdown" ? 1 : -1); return; }
  if (achOpen && (k === "arrowleft" || k === "arrowright")) { achSetTab(achTab + (k === "arrowright" ? 1 : -1)); return; } // T70: kategori sekmesi
  if (!overlay.open) keysDown.add(k);
  if (k === "m") overlay.open = !overlay.open;
  else if (k === "escape") { overlay.open = false; selOpen = false; invSel = null; setOpen = false; traderOpen = false; bossOpen = false; achOpen = false; ordOpen = false; awayReport = null; welcomeOpen = false; logOpen = false; rebirthAsk = false; overlay.perkConfirm = false; }
  else if (k === "?" || k === "z") { if (overlay.open && overlay.tab === 10) overlay.open = false; else { overlay.open = true; overlay.tab = 10; overlay.farmView = 0; overlay.helperView = 0; } } // T84: Rehber (K dışa aktarma, H eğitim adımını atlar)
  else if (overlay.open && overlay.tab === 10 && (k === "arrowup" || k === "arrowdown")) guideScrollBy(k === "arrowdown" ? 1 : -1);
  else if (overlay.open && overlay.tab === 10 && (k === "[" || k === "]")) guideSetSec(overlay.guideSec + (k === "]" ? 1 : -1)); // Rehber bölümleri
  else if (overlay.open && (k === "arrowleft" || k === "arrowright")) ovStepTab(k === "arrowright" ? 1 : -1); // T86: sekmeler arası gezinme
  else if (k === "i") { if (!overlay.open) selOpen = !selOpen; } // T78: Tab artık odak gezintisi; ürün seçici I tuşunda
  else if (overlay.open) return;
  else if (k === "r") {
    if (Date.now() < resetArmedUntil) { state = resetGame(); if (typeof syncHybridCrops === "function") syncHybridCrops(state); resetArmedUntil = 0; notify("Oyun sıfırlandı"); }
    else { resetArmedUntil = Date.now() + 3000; notify("Sıfırlamak için R'ye tekrar bas"); }
  }
  else if (k === "x") sellAll(state);
  else if (k === "b" && e.shiftKey) { if (hiveCost(state) === Infinity) notify("Kovan sayısı dolu", 1500); else if (state.hens < COOP.maxHens) notify("Kovan için önce kümes dolmalı", 1500); else if (buyHive(state)) notify("Kovan alındı!", 1500); else notify(`Kovan için ${formatNumber(hiveCost(state))} para gerek`, 1500); } // Shift+B: kovan al
  else if (k === "b") toggleAchievements();
  else if (k === "j" && e.shiftKey) restoreBackupUI();
  else if (k === "j" && LAYOUT.mode === "wide") logOpen = !logOpen; // bildirim geçmişi (geniş düzen)
  else if (k === "o" && e.shiftKey) { if (penCost(state) === Infinity) notify("Ağıl dolu: yeni koyun alınamaz", 1500); else if (!state.barn || state.cows < BARN.maxCows) notify("Koyun için önce ahır dolmalı", 1500); else if (buyPen(state)) notify("Koyun alındı!", 1500); else notify(`Koyun için ${formatNumber(penCost(state))} para gerek`, 1500); } // Shift+O: koyun al
  else if (k === "o") toggleOrders();
  else if (k === "q") { if (e.shiftKey) plantAllInReach(); else harvestAllInReach(); }
  else if (k === "h" && e.shiftKey) { if (henCost(state) === Infinity) notify("Kümes dolu: yeni tavuk alınamaz", 1500); else if (buyHen(state)) notify("Tavuk alındı! Depodaki havuçla beslenir", 1500); else notify(`Tavuk için ${formatNumber(henCost(state))} para gerek`, 1500); } // Shift+H: kümese gitmeden tavuk al
  else if (k === "h") { skipGuide(state); notify("Rehber adımı atlandı", 1200); }
  else if (k === "p" || k === "t" || k === "y") { const key = { p: "plantMode", t: "sellMin", y: "feedFirst" }[k]; cycleHelperSetting(state, key); notify(`${HELPER_SETTINGS[key].label}: ${helperSettingName(state, key)}`, 2000); } // kısayol; düğmeleri Yardımcı sekmesinde
  else if (k === "g" && e.shiftKey) { if (!nextLot()) notify("Satın alınacak arsa yok", 1500); else if (!buyPlot(state)) notify(`Arsa için ${formatNumber(expansionCost(state))} para gerek`, 1500); } // Shift+G: sıradaki arsayı al
  else if (k === "g") { overlay.open = true; overlay.tab = 5; overlay.farmView = 1; overlay.perkConfirm = false; }
  else if (k === "u") takeOverSave();
  else if (k === "j") restoreBackupUI();
  else if (k === "k") exportSaveUI();
  else if (k === "l") importSaveUI();
  else if (k === "e" || k === " ") { const t = nearestTarget(state); if (t) actOn(t); e.preventDefault(); }
  else if (k === "[" || k === "]") cycleCrop(k === "]" ? 1 : -1); // T54: ürün listesinde gez
  else if (k === "n") toggleSound(); // S zaten aşağı yürür
  else if (k === "f" && e.shiftKey) { const id = HELPER_ORDER.reduce((a, b) => (helperCost(state, b) < helperCost(state, a) ? b : a)); if (buyHelper(state, id)) notify(`${HELPERS[id].name} alındı`, 1200); else notify(`${HELPERS[id].name} için ${formatNumber(helperCost(state, id))} para gerek`, 1500); } // Shift+F: en ucuz yardımcıyı al
  else if (k === "f") buyFarmer(state);
  else if (k === "c" && e.shiftKey) { if (!state.barn) notify("Önce ahır gerek", 1500); else if (cowCost(state) === Infinity) notify("Ahır dolu: yeni inek alınamaz", 1500); else if (buyCow(state)) notify("İnek alındı! Depodaki mısırla beslenir", 1500); else notify(`İnek için ${formatNumber(cowCost(state))} para gerek`, 1500); } // Shift+C: ahıra gitmeden inek al
  else if (k === "c") { overlay.open = true; overlay.tab = 5; }
  else if (SELECT_KEYS.includes(k) && k.length === 1 && SELECTABLE_CROPS[SELECT_KEYS.indexOf(k)]) selectCrop(SELECTABLE_CROPS[SELECT_KEYS.indexOf(k)]);
});
// Tarayıcılar sesi ilk kullanıcı girdisinden sonra açar
window.addEventListener("pointerdown", unlockAudio);
window.addEventListener("keydown", unlockAudio);
window.addEventListener("beforeunload", () => { saveGame(state); tabRelease(); });
document.addEventListener("visibilitychange", () => {
  if (document.hidden) { saveGame(state); return; }
  last = performance.now(); // arka planda geçen süre catchUp ile oynatılır, dt sıçramasın
  catchUp();
  requestAnimationFrame(frame);
});

requestAnimationFrame(frame);

// T106: telefonlarda dikey kullanım: manifest "orientation: portrait"; yatay ve alçak ekranda tek seferlik öneri; tam ekrandayken yöne kilitlemeyi dener
(function () {
  const hint = document.getElementById("rotate-hint"), ok = document.getElementById("rotate-ok"), txt = document.getElementById("rotate-text");
  if (!hint || !ok) return;
  let seen = false; try { seen = sessionStorage.getItem("ciftlik-dikey") === "1"; } catch (e) { /* özel pencere */ }
  txt.textContent = /^tr/i.test(navigator.language || "tr") ? "Daha rahat oynamak için telefonu dikey tut." : "Hold your phone upright for a better fit.";
  if (!seen) hint.classList.add("on");
  ok.addEventListener("click", () => { hint.classList.remove("on"); try { sessionStorage.setItem("ciftlik-dikey", "1"); } catch (e) { /* yoksay */ } });
  window.addEventListener("pointerdown", () => { try { if (screen.orientation && screen.orientation.lock) screen.orientation.lock("portrait").catch(() => {}); } catch (e) { /* desteklenmiyor */ } }, { once: true });
})();
