// T55: gezgin tüccar görseli ve teklif penceresi. Mantık farm.js'te (K59: state.trader, canAcceptOffer, acceptOffer, tickTrader); burada yalnız çizim ve tıklama.
// Dünyada: patikanın sağ ucunda mavi tentli araba ve tüccar (gelirken sağdan yürür, giderken geri döner); üstünde yapılabilir teklif varsa "!" baloncuğu.
// Pencere: teklif satırları (verilecek ürünler, ok, alınacak ürün ya da para) ve Kabul düğmesi. Eksik ürün kırmızı, tamam olan yeşil.
const TRADER_CAMP = { x: 212, y: 98, w: 40, h: 24 }; // dünya tıklama alanı (araba + tüccar)
const TRD_BOX = { x: 48, y: 28, w: 288, h: 182 };
const TRD_CLOSE = { x: TRD_BOX.x + TRD_BOX.w - 20, y: TRD_BOX.y + 3, w: 16, h: 16 };
const TRD_TYPES = { swap: "Takas", buy: "Alım", recipe: "Tarif" };
let traderOpen = false;
const traderPresent = () => !!state.trader && state.trader.left > 0;
const traderReadyCount = () => (state.trader ? state.trader.offers.filter((o, i) => canAcceptOffer(state, i)).length : 0);
const traderFmt = (t) => `${Math.floor(Math.max(0, t) / 60)}:${String(Math.floor(Math.max(0, t) % 60)).padStart(2, "0")}`;
const trdRow = (i) => ({ x: TRD_BOX.x + 6, y: TRD_BOX.y + 24 + i * 52, w: TRD_BOX.w - 12, h: 48 });
const trdBtn = (i) => { const r = trdRow(i); return { x: r.x + r.w - 72, y: r.y + 6, w: 64, h: 26 }; };
function layoutTrader() {
  const tall = LAYOUT.mode === "tall";
  Object.assign(TRD_BOX, { x: tall ? 2 : 48, w: tall ? 268 : 288, y: tall ? 62 : 28 });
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
  const n = traderReadyCount();
  if (n && !moving) { // yapılabilir teklif: baloncuk
    const bx = Math.round(x) + 1, by = cy - 14 - (reducedMotion() ? 0 : Math.round(Math.sin(now * 4)));
    ctx.fillStyle = "#fffde7"; ctx.fillRect(bx, by, 14, 12); ctx.fillStyle = "#c9955a"; ctx.fillRect(bx, by, 14, 1); ctx.fillRect(bx, by + 11, 14, 1); ctx.fillRect(bx, by, 1, 12); ctx.fillRect(bx + 13, by, 1, 12); ctx.fillStyle = "#fffde7"; ctx.fillRect(bx + 5, by + 12, 3, 2);
    drawIconSized("merchant", bx + 1, by, 12);
    ctx.fillStyle = "#2e7d32"; ctx.fillRect(bx + 9, by + 7, 5, 6); ctx.fillStyle = "#fff"; ctx.font = "7px monospace"; ctx.textAlign = "center"; ctx.fillText(String(n), bx + 11.5, by + 12); ctx.textAlign = "left";
  }
  const label = traderFmt(state.trader.left); ctx.font = "8px monospace";
  const w = Math.ceil(ctx.measureText(label).width) + 8, lx = clamp(cx + 12 - w / 2, 2, 250 - w);
  ctx.fillStyle = "rgba(20,12,6,0.75)"; ctx.fillRect(lx, cy + 17, w, 11); ctx.fillStyle = state.trader.left < 30 ? "#ff8a65" : "#ffd54f"; ctx.fillText(label, lx + 4, cy + 26);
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
function drawTrader() {
  if (!traderOpen) return;
  if (!traderPresent()) { traderOpen = false; return; } // tüccar gitti
  layoutTrader();
  const b = TRD_BOX, t = state.trader, n = traderReadyCount();
  ctx.fillStyle = "rgba(0,0,0,0.5)"; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#3b2a1a"; ctx.fillRect(b.x, b.y, b.w, b.h); ctx.strokeStyle = "#c9955a"; ctx.lineWidth = 1; ctx.strokeRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1);
  drawIconSized("merchant", b.x + 6, b.y + 3, 16);
  ctx.font = "10px monospace"; ctx.fillStyle = "#fff"; ctx.fillText("Gezgin tüccar", b.x + 26, b.y + 15);
  ctx.font = "9px monospace"; ctx.textAlign = "right"; ctx.fillStyle = t.left < 30 ? "#ff8a65" : "#ffd54f"; ctx.fillText(`Gider: ${traderFmt(t.left)}`, TRD_CLOSE.x - 6, b.y + 15); ctx.textAlign = "left";
  ctx.fillStyle = "#a33"; ctx.fillRect(TRD_CLOSE.x, TRD_CLOSE.y, TRD_CLOSE.w, TRD_CLOSE.h);
  ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.fillText("X", TRD_CLOSE.x + TRD_CLOSE.w / 2, TRD_CLOSE.y + TRD_CLOSE.h / 2 + 3); ctx.textAlign = "left";
  t.offers.forEach((o, i) => {
    const r = trdRow(i), can = canAcceptOffer(state, i), bt = trdBtn(i);
    ctx.fillStyle = o.done ? "#2b2a24" : can ? "#3f4a25" : "#33261a"; ctx.fillRect(r.x, r.y, r.w, r.h);
    if (can) { ctx.fillStyle = "#8bc34a"; ctx.fillRect(r.x, r.y, 3, r.h); }
    ctx.font = "8px monospace"; ctx.fillStyle = "#ffd54f"; ctx.fillText(TRD_TYPES[o.type] || "Teklif", r.x + 8, r.y + 9);
    ctx.globalAlpha = o.done ? 0.45 : 1;
    let x = drawOfferItems(o.give, r.x + 8, r.y + 13, !o.done);
    ctx.fillStyle = "#cdbb9a"; ctx.fillRect(x + 1, r.y + 22, 7, 2); ctx.fillRect(x + 6, r.y + 19, 1, 8); ctx.fillRect(x + 7, r.y + 20, 1, 6); ctx.fillRect(x + 8, r.y + 21, 1, 4); ctx.fillRect(x + 9, r.y + 22, 1, 2); x += 14; // ok (piksel ok)
    if (o.type === "buy") { drawIconSized("coin", x + 2, r.y + 15, 14); ctx.font = "9px monospace"; ctx.fillStyle = "#ffd54f"; ctx.fillText(formatNumber(o.pay), x + 19, r.y + 27); }
    else drawOfferItems(o.get, x, r.y + 13, false);
    ctx.globalAlpha = 1;
    ctx.font = "8px monospace"; ctx.fillStyle = "#8a7d68";
    const note = o.type === "recipe" ? "Tarif yarı malzemeyle, ürün koleksiyona yazılır" : o.type === "buy" ? `Piyasanın ~${Math.round(o.pay / Math.max(1, Object.keys(o.give).reduce((s, id) => s + o.give[id] * unitValue(state, id), 0)) * 10) / 10}x fiyatına` : "Nadir ürünle takas";
    ctx.fillText(note, r.x + 8, r.y + 43, r.w - 90);
    ctx.font = "9px monospace";
    if (o.done) ovBtn(bt, "Tamam", "max"); else ovBtn(bt, "Kabul", can ? "ok" : "no", can ? "" : "eksik var");
  });
  if (!t.offers.length) { ctx.fillStyle = "#8a7d68"; ctx.fillText("Bugün teklifi yok.", b.x + 12, b.y + 50); }
}
function traderClick(x, y) {
  layoutTrader();
  const list = [{ ...TRD_CLOSE, close: true }]; (state.trader ? state.trader.offers : []).forEach((o, i) => list.push({ ...trdBtn(i), i }));
  const bt = pickButton(list, x, y);
  if (bt && bt.close) traderOpen = false;
  else if (bt && acceptOffer(state, bt.i)) { sfx("order"); notify("Takas tamam", 1500); }
  else if (bt) notify("Eksik ürün var", 1200);
  else if (!hit(TRD_BOX, x, y)) traderOpen = false; // dışına basınca kapanır
  return true;
}
