// T55: gezgin tüccar görseli ve teklif penceresi. Mantık farm.js'te (K59: state.trader, canAcceptOffer, acceptOffer, tickTrader); burada yalnız çizim ve tıklama.
// Dünyada: patikanın sağ ucunda mavi tentli araba ve tüccar (gelirken sağdan yürür, giderken geri döner); üstünde yapılabilir teklif varsa "!" baloncuğu.
// Pencere: teklif satırları (verilecek ürünler, ok, alınacak ürün ya da para) ve Kabul düğmesi. Eksik ürün kırmızı, tamam olan yeşil.
const TRADER_CAMP = { x: 212, y: 98, w: 40, h: 24 }; // dünya tıklama alanı (araba + tüccar)
const TRD_BOX = { x: 48, y: 28, w: 288, h: 182 };
const TRD_CLOSE = { x: TRD_BOX.x + TRD_BOX.w - 20, y: TRD_BOX.y + 3, w: 16, h: 16 };
const TRD_TYPES = { get swap() { return t("tuccar.swap"); }, get buy() { return t("tuccar.buy"); }, get recipe() { return t("tuccar.recipe"); } };
let traderOpen = false;
const traderPresent = () => !!state.trader && state.trader.left > 0;
const traderReadyCount = () => (state.trader ? state.trader.offers.filter((o, i) => canAcceptOffer(state, i)).length : 0);
const traderFmt = (t) => `${Math.floor(Math.max(0, t) / 60)}:${String(Math.floor(Math.max(0, t) % 60)).padStart(2, "0")}`;
// T81: satır yükseklikleri teklif türüne göre (tohum satırı 52, diğerleri 48); pencere yüksekliği satırlardan hesaplanır
const trdIsSeed = (o) => !!o && o.type === "seed";
const trdPrem = (id) => String(seedPremium(state, id).toFixed(1)).replace(".", ",");
function trdRow(i) {
  let y = TRD_BOX.y + 24;
  const offers = state.trader ? state.trader.offers : [];
  for (let k = 0; k < i; k++) y += trdIsSeed(offers[k]) ? 54 : 50;
  return { x: TRD_BOX.x + 6, y, w: TRD_BOX.w - 12, h: trdIsSeed(offers[i]) ? 52 : 48 };
}
const trdBtn = (i) => { const r = trdRow(i), tall = LAYOUT.mode === "tall"; return { x: r.x + r.w - 72, y: r.y + (tall ? 10 : 6), w: 64, h: tall ? 34 : 26 }; }; // T93: dikeyde >= 44 CSS px
const trdQtyBtn = (i, k) => { const r = trdRow(i), tall = LAYOUT.mode === "tall", s = tall ? 33 : 30; return { x: r.x + r.w - 3 * (s + 2) - 2 + k * (s + 2), y: r.y + 12, w: s, h: s }; }; // 1 / 5 / 10 adet düğmeleri
function layoutTrader() {
  const tall = LAYOUT.mode === "tall";
  const offers = state.trader ? state.trader.offers : [], h = 28 + offers.reduce((a, o) => a + (trdIsSeed(o) ? 54 : 50), 0);
  Object.assign(TRD_BOX, { x: tall ? 2 : 48, w: tall ? 268 : 288, h: Math.max(60, h), y: tall ? 62 : Math.max(2, Math.round((canvas.height - h) / 2)) });
  Object.assign(TRD_CLOSE, tall ? { x: TRD_BOX.x + TRD_BOX.w - 32, y: TRD_BOX.y + 1, w: 30, h: 22 } : { x: TRD_BOX.x + TRD_BOX.w - 20, y: TRD_BOX.y + 3, w: 16, h: 16 });
}
function toggleTrader() { if (traderPresent()) { traderOpen = !traderOpen; if (traderOpen) sfx("merchant"); } else traderOpen = false; }

// dünya: gelirken/giderken tüccar yürür (3 sn), arada arabanın yanında durur ve yüzünü oyuncuya çevirir
function traderWalkX(now) {
  const t = state.trader, home = 238, away = 262, stay = TRADER.stay;
  if (reducedMotion()) return home;
  const inK = clamp((stay - t.left) / 3, 0, 1), outK = clamp((3 - t.left) / 3, 0, 1);
  return away + (home - away) * inK + (away - home) * outK;
}
function drawTraderCamp() {
  if (!traderPresent() || !ready(images.world) || !ready(images.chars)) return;
  const now = Date.now() / 1000, x = traderWalkX(now), moving = !reducedMotion() && (state.trader.left > TRADER.stay - 3 || state.trader.left < 3);
  const cx = TRADER_CAMP.x + 2, cy = TRADER_CAMP.y + 2;
  ctx.fillStyle = "rgba(0,0,0,0.2)"; ctx.fillRect(cx + 1, cy + 14, 14, 2);
  ctx.drawImage(images.world, WORLD_ICONS.indexOf("trader_cart") * ART, 0, ART, ART, cx, cy, ART, ART);
  const row = CHAR_ROWS.indexOf("trader"), frame = moving ? ["side0", "side1", "side2", "side3"][Math.floor(now * 6) % 4] : (Math.floor(now * 0.8) % 4 === 0 ? "give0" : "down1");
  ctx.fillStyle = "rgba(0,0,0,0.2)"; ctx.fillRect(Math.round(x) + 3, cy + 14, 10, 2);
  drawChar(row, frame, -1, Math.round(x), cy);
  const n = traderReadyCount(), seedHint = !n && state.trader.offers.some((o) => trdIsSeed(o) && !o.done);
  if (seedHint && !moving) { // T81: tohum teklifi var: araba üstünde filiz simgeli baloncuk
    const bx = Math.round(x) + 1, by = cy - 14 - (reducedMotion() ? 0 : Math.round(Math.sin(now * 4)));
    ctx.fillStyle = "#fffde7"; ctx.fillRect(bx, by, 14, 12); ctx.fillStyle = "#c9955a"; ctx.fillRect(bx, by, 14, 1); ctx.fillRect(bx, by + 11, 14, 1); ctx.fillRect(bx, by, 1, 12); ctx.fillRect(bx + 13, by, 1, 12);
    ctx.fillStyle = "#2e7d32"; ctx.fillRect(bx + 6, by + 5, 2, 5); ctx.fillRect(bx + 3, by + 3, 3, 2); ctx.fillRect(bx + 8, by + 2, 3, 2); ctx.fillStyle = "#8bc34a"; ctx.fillRect(bx + 3, by + 3, 2, 1); ctx.fillRect(bx + 9, by + 2, 2, 1); ctx.fillStyle = "#8a5a2b"; ctx.fillRect(bx + 4, by + 9, 6, 1);
  }
  if (n && !moving) { // yapılabilir teklif: baloncuk
    const bx = Math.round(x) + 1, by = cy - 14 - (reducedMotion() ? 0 : Math.round(Math.sin(now * 4)));
    ctx.fillStyle = "#fffde7"; ctx.fillRect(bx, by, 14, 12); ctx.fillStyle = "#c9955a"; ctx.fillRect(bx, by, 14, 1); ctx.fillRect(bx, by + 11, 14, 1); ctx.fillRect(bx, by, 1, 12); ctx.fillRect(bx + 13, by, 1, 12); ctx.fillStyle = "#fffde7"; ctx.fillRect(bx + 5, by + 12, 3, 2);
    drawIconSized("merchant", bx + 1, by, 12);
    ctx.fillStyle = "#2e7d32"; ctx.fillRect(bx + 9, by + 7, 5, 6); ctx.fillStyle = "#fff"; ctx.font = "7px monospace"; ctx.textAlign = "center"; ctx.fillText(String(n), bx + 11.5, by + 12); ctx.textAlign = "left";
  }
  const say = traderSpeech(state.trader.left); // T93: geliş ve gidiş konuşma balonu (kalan süreden türer; kayda yazılmaz)
  if (say && !n) {
    ctx.font = "8px monospace"; const sw = Math.ceil(ctx.measureText(say).width) + 8, sx = clamp(Math.round(x) - sw / 2 + 8, 2, 250 - sw), sy = cy - 20;
    ctx.fillStyle = "#fffde7"; ctx.fillRect(sx, sy, sw, 12); ctx.fillStyle = "#c9955a"; ctx.fillRect(sx, sy, sw, 1); ctx.fillRect(sx, sy + 11, sw, 1); ctx.fillRect(sx, sy, 1, 12); ctx.fillRect(sx + sw - 1, sy, 1, 12);
    ctx.fillStyle = "#fffde7"; ctx.fillRect(Math.round(x) + 7, sy + 12, 3, 2); ctx.fillStyle = "#3b2a1a"; ctx.fillText(say, sx + 4, sy + 9);
  }
  const label = traderFmt(state.trader.left); ctx.font = "8px monospace";
  const w = Math.ceil(ctx.measureText(label).width) + 8, lx = clamp(cx + 12 - w / 2, 2, 250 - w), frac = clamp(state.trader.left / TRADER.stay, 0, 1), low = state.trader.left < 30;
  ctx.fillStyle = "rgba(20,12,6,0.75)"; ctx.fillRect(lx, cy + 17, w, 11); ctx.fillStyle = low ? "#ff8a65" : "#ffd54f"; ctx.fillText(label, lx + 4, cy + 26);
  ctx.fillStyle = "rgba(20,12,6,0.75)"; ctx.fillRect(lx, cy + 29, w, 3); ctx.fillStyle = low ? "#ff8a65" : "#ffd54f"; ctx.fillRect(lx + 1, cy + 30, Math.round((w - 2) * frac), 1); // kalış süresi çubuğu
}
const traderSpeech = (left) => (left > TRADER.stay - 8 && left <= TRADER.stay - 3 ? "Merhaba!" : left > 1 && left <= 6 ? "Hoşça kal!" : "");
// T93: teklif durumu rozeti: renk + yazı (renk körü güvenli)
function trdChip(r, bx, text, good) {
  ctx.font = "8px monospace"; const w = Math.ceil(ctx.measureText(text).width) + 8, x = bx - 6 - w;
  ctx.fillStyle = good ? "rgba(70,150,60,0.7)" : "rgba(170,60,50,0.7)"; ctx.fillRect(x, r.y + 2, w, 11);
  ctx.fillStyle = good ? "#e4ffd8" : "#ffd2c8"; ctx.fillText(text, x + 4, r.y + 10);
}
const traderCampHit = (x, y) => traderPresent() && !!pickButton([TRADER_CAMP], x, y);

// teklif satırı: verilecekler (sol), ok, alınacak (sağ)
function drawOfferItems(map, x, y, haveCheck) {
  for (const id in map) {
    const need = map[id], have = haveCheck ? Math.min(sellableCount(state, id), need) : need, good = !haveCheck || have >= need, text = haveCheck ? `${formatNumber(have)}/${need}` : `x${formatNumber(need)}`;
    ctx.font = "9px monospace"; const w = 18 + Math.ceil(ctx.measureText(text).width) + 5;
    ctx.fillStyle = haveCheck ? (good ? "rgba(70,150,60,0.55)" : "rgba(170,60,50,0.55)") : "rgba(60,90,150,0.55)"; ctx.fillRect(x, y, w, 20);
    drawItemIcon(id, x + 2, y + 2, 16);
    ctx.fillStyle = haveCheck ? (good ? "#d8ffc8" : "#ffb4a8") : "#cfe3ff"; ctx.fillText(text, x + 20, y + 14);
    x += w + 3;
  }
  return x;
}
// T81: tohum satırı: ürün simgesi ve adı, "Nadir xN" prim rozeti, birim fiyat, stok, 1/5/10 adet düğmeleri (parası ya da stoğu yetmeyen pasif, eksik miktar altında)
function drawSeedOffer(o, i, r) {
  const info = cropInfo(o.crop) || { name: o.crop }, have = state.seedBag[o.crop] || 0, max = maxSeedBuy(state, i);
  ctx.fillStyle = o.done ? "#2b2a24" : "#2f3b22"; ctx.fillRect(r.x, r.y, r.w, r.h);
  ctx.fillStyle = o.done ? "#6b6552" : "#8bc34a"; ctx.fillRect(r.x, r.y, 3, r.h);
  ctx.globalAlpha = o.done ? 0.45 : 1;
  ctx.font = "8px monospace"; ctx.fillStyle = "#ffd54f"; ctx.fillText(t("tuccar.seed"), r.x + 8, r.y + 9);
  ctx.fillStyle = "#6b3a12"; ctx.fillRect(r.x + 42, r.y + 1, 84, 10); ctx.fillStyle = "#ffcc80"; ctx.fillRect(r.x + 42, r.y + 1, 84, 1);
  ctx.fillStyle = "#ffe0b2"; ctx.fillText(t("tuccar.rare", { n: trdPrem(o.crop) }), r.x + 52, r.y + 9, 72);
  ctx.fillStyle = "#ffd54f"; ctx.fillRect(r.x + 46, r.y + 5, 5, 1); ctx.fillRect(r.x + 48, r.y + 3, 1, 5); ctx.fillRect(r.x + 47, r.y + 4, 3, 3); // yıldız (renkten bağımsız işaret)
  drawItemIcon(o.crop, r.x + 8, r.y + 15, 20);
  if (cropRebirthLocked(state, o.crop) && !have) { ctx.fillStyle = "rgba(20,12,6,0.75)"; ctx.fillRect(r.x + 18, r.y + 25, 11, 11); drawIconSized("lock", r.x + 19, r.y + 26, 9); } // T93: doğuşla açılmamış ürün: kilit
  trdChip(r, r.x + r.w, o.done ? t("tuccar.soldOut") : max > 0 ? t("tuccar.canBuy") : t("tuccar.noMoney"), !o.done && max > 0);
  ctx.font = "9px monospace"; ctx.fillStyle = "#fff"; ctx.fillText(info.name, r.x + 32, r.y + 24, r.w - 130);
  ctx.font = "8px monospace"; ctx.fillStyle = "#ffd54f"; ctx.fillText(t("tuccar.perUnit", { n: formatNumber(o.unit) }), r.x + 32, r.y + 34);
  ctx.fillStyle = "#cdbb9a"; ctx.fillText(t("tuccar.stock", { n: formatNumber(o.stock) }), r.x + 32 + 52, r.y + 34, 50);
  ctx.fillStyle = "#8a7d68"; ctx.fillText(o.done ? t("tuccar.soldOut") : have > 0 ? t("tuccar.seedHave", { n: formatNumber(have) }) : t("tuccar.seedNote"), r.x + 8, r.y + 48, r.w - 12);
  ctx.globalAlpha = 1; ctx.font = "9px monospace";
  TRADER.seedQtys.forEach((q, k) => { const b = trdQtyBtn(i, k), ok = !o.done && q <= max; ovBtn(b, String(q), ok ? "ok" : "no", o.done ? "" : formatNumber(o.unit * q)); });
}
// Hero kirala satırı (Boss 5): kira bedeli, kesim sayısı ve Kirala düğmesi
function drawHeroOffer(o, r, bt) {
  const fee = heroFee(state), can = canAcceptOffer(state, state.trader.offers.indexOf(o)), hired = state.boss.hero.hired || o.done;
  ctx.fillStyle = hired ? "#2b2a24" : "#3a2f45"; ctx.fillRect(r.x, r.y, r.w, r.h); ctx.fillStyle = hired ? "#6b6552" : "#b39ddb"; ctx.fillRect(r.x, r.y, 3, r.h);
  ctx.font = "8px monospace"; ctx.fillStyle = "#ffd54f"; ctx.fillText("Hero kirala", r.x + 8, r.y + 9);
  ctx.globalAlpha = hired ? 0.45 : 1; drawIconSized("coin", r.x + 8, r.y + 15, 14); ctx.font = "9px monospace"; ctx.fillStyle = "#ffd54f"; ctx.fillText(formatNumber(fee), r.x + 25, r.y + 27); ctx.globalAlpha = 1;
  ctx.font = "8px monospace"; ctx.fillStyle = "#8a7d68"; ctx.fillText(hired ? "Hero hazır: yaratık saldırınca vuracak" : `${bossName(state)} için ${state.boss.hero.cuts + 1}. kesim`, r.x + 8, r.y + 43, r.w - 90);
  ctx.font = "9px monospace"; trdChip(r, bt.x, hired ? t("tuccar.done") : can ? t("tuccar.canBuy") : t("tuccar.noMoney"), !hired && can);
  if (hired) ovBtn(bt, t("tuccar.done"), "max"); else ovBtn(bt, "Kirala", can ? "ok" : "no");
}
function drawTrader() {
  if (!traderOpen) return;
  if (!traderPresent()) { traderOpen = false; return; } // tüccar gitti
  layoutTrader();
  const b = TRD_BOX, trd = state.trader, n = traderReadyCount();
  ctx.fillStyle = "rgba(0,0,0,0.5)"; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#3b2a1a"; ctx.fillRect(b.x, b.y, b.w, b.h); ctx.strokeStyle = "#c9955a"; ctx.lineWidth = 1; ctx.strokeRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1);
  drawIconSized("merchant", b.x + 6, b.y + 3, 16);
  ctx.font = "10px monospace"; ctx.fillStyle = "#fff"; ctx.fillText(t("tuccar.title"), b.x + 26, b.y + 15);
  ctx.font = "9px monospace"; ctx.textAlign = "right"; ctx.fillStyle = trd.left < 30 ? "#ff8a65" : "#ffd54f"; ctx.fillText(t("tuccar.leaves", { t: traderFmt(trd.left) }), TRD_CLOSE.x - 6, b.y + 15); ctx.textAlign = "left";
  ctx.fillStyle = "#2a1f14"; ctx.fillRect(b.x + 6, b.y + 19, b.w - 12, 3); ctx.fillStyle = trd.left < 30 ? "#ff8a65" : "#ffd54f"; ctx.fillRect(b.x + 6, b.y + 19, Math.round((b.w - 12) * clamp(trd.left / TRADER.stay, 0, 1)), 3); // kalış süresi çubuğu
  ctx.fillStyle = "#a33"; ctx.fillRect(TRD_CLOSE.x, TRD_CLOSE.y, TRD_CLOSE.w, TRD_CLOSE.h);
  ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.fillText("X", TRD_CLOSE.x + TRD_CLOSE.w / 2, TRD_CLOSE.y + TRD_CLOSE.h / 2 + 3); ctx.textAlign = "left";
  trd.offers.forEach((o, i) => {
    const r = trdRow(i), can = canAcceptOffer(state, i), bt = trdBtn(i);
    if (trdIsSeed(o)) { drawSeedOffer(o, i, r); return; }
    if (o.type === "hero") { drawHeroOffer(o, r, bt); return; }
    ctx.fillStyle = o.done ? "#2b2a24" : can ? "#3f4a25" : "#33261a"; ctx.fillRect(r.x, r.y, r.w, r.h);
    if (can) { ctx.fillStyle = "#8bc34a"; ctx.fillRect(r.x, r.y, 3, r.h); }
    ctx.font = "8px monospace"; ctx.fillStyle = "#ffd54f"; ctx.fillText(TRD_TYPES[o.type] || t("tuccar.offer"), r.x + 8, r.y + 9);
    ctx.globalAlpha = o.done ? 0.45 : 1;
    let x = drawOfferItems(o.give, r.x + 8, r.y + 13, !o.done);
    ctx.fillStyle = "#cdbb9a"; ctx.fillRect(x + 1, r.y + 22, 7, 2); ctx.fillRect(x + 6, r.y + 19, 1, 8); ctx.fillRect(x + 7, r.y + 20, 1, 6); ctx.fillRect(x + 8, r.y + 21, 1, 4); ctx.fillRect(x + 9, r.y + 22, 1, 2); x += 14; // ok (piksel ok)
    if (o.type === "buy") { drawIconSized("coin", x + 2, r.y + 15, 14); ctx.font = "9px monospace"; ctx.fillStyle = "#ffd54f"; ctx.fillText(formatNumber(o.pay), x + 19, r.y + 27); }
    else drawOfferItems(o.get, x, r.y + 13, false);
    ctx.globalAlpha = 1;
    ctx.font = "8px monospace"; ctx.fillStyle = "#8a7d68";
    const note = o.type === "recipe" ? t("tuccar.noteRecipe") : o.type === "buy" ? t("tuccar.noteBuy", { x: Math.round(o.pay / Math.max(1, Object.keys(o.give).reduce((s, id) => s + o.give[id] * unitValue(state, id), 0)) * 10) / 10 }) : t("tuccar.noteSwap");
    ctx.fillText(note, r.x + 8, r.y + 43, r.w - 90);
    ctx.font = "9px monospace";
    const rq = offerRequested(state, i), canRq = canRequestOffer(state, i);
    trdChip(r, bt.x, o.done ? t("tuccar.done") : rq ? t("tuccar.reqChip") : can ? t("tuccar.ok") : t("tuccar.missing"), !o.done && (can || rq));
    if (o.done) ovBtn(bt, t("tuccar.done"), "max"); else if (rq) ovBtn(bt, t("tuccar.reqOn"), "max"); else if (!can && canRq) ovBtn(bt, t("tuccar.request"), "ok"); else ovBtn(bt, t("tuccar.accept"), can ? "ok" : "no");
  });
  if (!trd.offers.length) { ctx.fillStyle = "#8a7d68"; ctx.fillText(t("tuccar.none"), b.x + 12, b.y + 50); }
}
function traderClick(x, y) {
  layoutTrader();
  const list = [{ ...TRD_CLOSE, close: true }];
  (state.trader ? state.trader.offers : []).forEach((o, i) => { if (trdIsSeed(o)) TRADER.seedQtys.forEach((q, k) => list.push({ ...trdQtyBtn(i, k), i, qty: q })); else list.push({ ...trdBtn(i), i }); });
  const bt = pickButton(list, x, y);
  if (bt && bt.close) traderOpen = false;
  else if (bt && bt.qty) { if (buySeeds(state, bt.i, bt.qty)) { sfx("order"); notify(t("tuccar.boughtSeed", { n: bt.qty, name: (cropInfo(state.trader.offers[bt.i].crop) || {}).name || t("tuccar.seedFallback") }), 1500); saveGame(state); } else notify(state.trader.offers[bt.i].done ? t("tuccar.outOfStock") : maxSeedBuy(state, bt.i) < 1 ? t("tuccar.noMoney") : t("tuccar.maxQty", { n: maxSeedBuy(state, bt.i) }), 1400); }
  else if (bt && state.trader.offers[bt.i].type === "hero" && acceptOffer(state, bt.i)) { sfx("order"); notify("Hero kiralandı: yaratık saldırınca vuracak", 3000); saveGame(state); }
  else if (bt && acceptOffer(state, bt.i)) { sfx("order"); notify(t("tuccar.swapDone"), 1500); }
  else if (bt && (offerRequested(state, bt.i) || canRequestOffer(state, bt.i))) { const was = offerRequested(state, bt.i); toggleRequest(state, bt.i); sfx("order"); notify(t(was ? "tuccar.reqOff" : "tuccar.reqNote"), 2200); saveGame(state); }
  else if (bt) notify(t("tuccar.missingItems"), 1200);
  else if (!hit(TRD_BOX, x, y)) traderOpen = false; // dışına basınca kapanır
  return true;
}
