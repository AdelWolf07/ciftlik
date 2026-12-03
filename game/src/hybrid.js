// T108: tohum melezleme penceresi (Melezlik tesisi alınınca Üretim grubunda "Melezlik" sekmesi; tesis: data/factory.js "lab"). Veri sözleşmesi (K96, NOTES.md T108):
// HYBRIDS = [{ id, a, b, crop, name }], state.hybrids = { id: true } (keşfedilenler), canHybridize(state, a, b), hybridize(state, a, b).
// Bunlar tanımlı değilse sekme hiç görünmez; seçenek alanlar: recipe.cost (tohum bedeli), recipe.seconds (büyüme süresi).
const hybridsOn = () => typeof HYBRIDS !== "undefined" && Array.isArray(HYBRIDS) && typeof hybridize === "function";
const hybridRecipe = (a, b) => (hybridsOn() && a && b ? HYBRIDS.find((h) => (h.a === a && h.b === b) || (h.a === b && h.b === a)) || null : null);
const isHybridCrop = (id) => hybridsOn() && HYBRIDS.some((h) => h.crop === id);
const hybridKnown = (h) => !!(state.hybrids && state.hybrids[h.id]);
const MELEZ_TAB = 13;
const melezlikOn = () => hybridsOn() && typeof hybridLabOn === "function" && hybridLabOn(state); // tesis alınmış (ya da eski kayıtta melez keşfedilmiş)
const hybridBox = () => ({ x: OV.x + 4, y: OV.y + 4, w: OV.w - 8 }); // Melezlik sekmesinin gövdesi
const meSel = [null, null]; // iki tohum yuvası
let meMsg = "", meMsgAt = 0;

// Sekme gövdesi: yuvalar (A + B -> sonuç), bilgi satırları, Melezle düğmesi ve tohum ızgarası
function hybridRects() {
  const L = hybridBox(), tall = LAYOUT.mode === "tall", top = L.y + (tall ? 28 : 15), n = tall ? 5 : 9, rows = tall ? 3 : 2, gw = (L.w - 2) / n, ch = 24;
  const sw = tall ? 46 : 32, gap = tall ? 30 : 10, x0 = tall ? L.x + (L.w - (3 * sw + 2 * gap)) / 2 : L.x + 6, sy = top;
  const slot = (i) => ({ x: x0 + i * (sw + gap), y: sy, w: sw, h: sw });
  const res = slot(2), gy = sy + sw + (tall ? 50 : 4); // dikey: slotların altında bilgi + düğme; yatay: sonuç yuvasının sağında bilgi + düğme
  const infoX = tall ? L.x + L.w / 2 : res.x + res.w + 8, infoW = tall ? L.w - 4 : L.x + L.w - infoX - 3;
  const btn = tall ? { x: L.x + 2, y: sy + sw + 22, w: L.w - 4, h: 24 } : { x: infoX, y: sy + 20, w: infoW, h: 14 };
  const ids = hybridSeeds();
  return { a: slot(0), b: slot(1), res, sw, infoX, infoW, infoY: tall ? sy + sw + 11 : sy + 9, btn, rows, cols: n, gy, ch, gw, ids,
    seeds: ids.map((id, i) => { const r = Math.floor(i / n); return r >= 0 && r < rows ? { x: L.x + (i % n) * gw, y: gy + r * (ch + 2), w: gw - 2, h: ch, id } : null; }) };
}
const hybridSeeds = () => CROP_ORDER.filter((id) => cropUnlocked(state, id));
function hybridInfo() { // sonuç yuvası ve bilgi satırlarının metni
  const [a, b] = meSel, h = hybridRecipe(a, b);
  if (!a || !b) return { kind: "empty", l1: "İki tohum seç", l2: "" };
  if (!h) return { kind: "none", l1: "Tarif yok", l2: "başka bir çift dene" };
  const known = hybridKnown(h), cost = h.cost != null ? h.cost : cropInfo(a).seedCost + cropInfo(b).seedCost, sec = h.seconds != null ? h.seconds : cropInfo(h.crop).growSeconds;
  return { kind: known ? "known" : "unknown", h, cost, l1: known ? cropInfo(h.crop).name : "???", l2: `Maliyet ${formatNumber(cost)} · ${known ? formatTime(sec) : "???"}` };
}
const formatTime = (s) => (s >= 60 ? `${Math.round(s / 60)} dk` : `${s} sn`);
function hybridCan() { const i = hybridInfo(); return (i.kind === "known" || i.kind === "unknown") && !!canHybridize(state, meSel[0], meSel[1]); }
function hybridPick(id) { // tohum ızgarası: boş yuvayı doldurur, ikisi doluysa B'yi A'ya kaydırıp yeniyi B'ye koyar
  if (!meSel[0]) meSel[0] = id; else if (!meSel[1]) meSel[1] = id; else { meSel[0] = meSel[1]; meSel[1] = id; }
}
function hybridGo() {
  const info = hybridInfo();
  if (info.kind === "empty") { meMsg = "İki tohum seç"; }
  else if (info.kind === "none") { meMsg = "Bu çiftin tarifi yok"; }
  else if (!hybridCan()) { meMsg = "Para yetmiyor"; }
  else { const was = info.kind === "known"; hybridize(state, meSel[0], meSel[1]); sfx("order"); meMsg = was ? `${info.l1} elde edildi` : "Yeni melez keşfedildi!"; meSel[0] = meSel[1] = null; }
  meMsgAt = performance.now(); notify(meMsg, 1600);
}
function hybridButtons() { // dokunma hedefleri
  const R = hybridRects(), out = [];
  out.push({ ...R.a, name: "melez yuva A", run: () => { meSel[0] = null; } }, { ...R.b, name: "melez yuva B", run: () => { meSel[1] = null; } }, { ...R.btn, name: "melezle", run: hybridGo });
  R.seeds.forEach((r) => { if (r) out.push({ ...r, name: "melez tohum " + r.id, run: () => hybridPick(r.id) }); });
  return out;
}
function drawHybridBadge(x, y, s) { // melez ürün rozeti: mor köşe ve parıltı; hareketi azalt: sabit
  ctx.fillStyle = "#7e3fb5"; ctx.fillRect(x, y, s, s); ctx.fillStyle = "#e8c8ff"; ctx.font = `${Math.max(6, s - 1)}px monospace`; ctx.textAlign = "center"; ctx.fillText("M", x + s / 2, y + s - 1); ctx.textAlign = "left";
}
function drawHybridGlow(r) { // sahnede melez ekinin çevresi: yumuşak mor ışıltı, kısa parlama
  const t = motionOff() ? 0.5 : 0.5 + 0.5 * Math.sin(performance.now() / 420);
  ctx.save(); ctx.globalAlpha = 0.18 + 0.14 * t; ctx.fillStyle = "#c58bff"; ctx.beginPath(); ctx.arc(r.x + r.w / 2, r.y + r.h / 2, r.w * 0.42, 0, Math.PI * 2); ctx.fill(); ctx.restore();
}
function hybridCropIcon(id, x, y, s) {
  const row = spriteRow(id);
  if (ready(images.crops) && row >= 0 && row < images.crops.naturalHeight / ART) drawHarvest(row, x, y, s, s);
  else drawItemIcon(id, x, y, s);
}
function drawHybridPanel() {
  const R = hybridRects(), L = hybridBox(), tall = LAYOUT.mode === "tall", info = hybridInfo(), can = hybridCan();
  const box = (r, fill, line) => { ctx.fillStyle = fill; ctx.fillRect(r.x, r.y, r.w, r.h); ctx.strokeStyle = line; ctx.lineWidth = 1; ctx.strokeRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1); };
  const fs = tall ? "9px monospace" : "8px monospace";
  const found = Object.keys(state.hybrids || {}).length;
  ctx.font = fs; ctx.fillStyle = "#c9a8ee"; ctx.fillText(`Keşfedilen melez: ${found}/${HYBRIDS.length}`, L.x + 4, L.y + (tall ? 14 : 10), L.w - 8);
  [R.a, R.b].forEach((r, i) => {
    box(r, "#3b3b3b", meSel[i] ? "#ffd54f" : "#1d1d1d");
    if (meSel[i]) { hybridCropIcon(meSel[i], r.x + (r.w - R.sw * 0.7) / 2, r.y + 2, R.sw * 0.7); ctx.font = tall ? "8px monospace" : "7px monospace"; ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.fillText(cropInfo(meSel[i]).name, r.x + r.w / 2, r.y + r.h - 2, r.w - 2); ctx.textAlign = "left"; }
    else { ctx.fillStyle = "#777"; ctx.font = tall ? "16px monospace" : "12px monospace"; ctx.textAlign = "center"; ctx.fillText("+", r.x + r.w / 2, r.y + r.h / 2 + 5); ctx.textAlign = "left"; }
  });
  ctx.fillStyle = "#cdbb9a"; ctx.font = tall ? "14px monospace" : "10px monospace"; ctx.textAlign = "center";
  const mid = (a, b) => (a.x + a.w + b.x) / 2; // "+" ve "->" yuvaların arasında
  ctx.fillText("+", mid(R.a, R.b), R.a.y + R.a.h / 2 + 4); ctx.fillText(">", mid(R.b, R.res), R.a.y + R.a.h / 2 + 4); ctx.textAlign = "left";
  const rk = info.kind;
  box(R.res, rk === "known" ? "#4a2a6b" : "#2b2b2b", rk === "known" ? "#c58bff" : rk === "unknown" ? "#8e6bb5" : "#1d1d1d");
  if (rk === "known") { hybridCropIcon(info.h.crop, R.res.x + (R.res.w - R.sw * 0.7) / 2, R.res.y + 2, R.sw * 0.7); drawHybridBadge(R.res.x + R.res.w - 9, R.res.y + 1, 8); }
  else if (rk === "unknown") { ctx.fillStyle = "#c9a8ee"; ctx.font = tall ? "20px monospace" : "14px monospace"; ctx.textAlign = "center"; ctx.fillText("?", R.res.x + R.res.w / 2, R.res.y + R.res.h / 2 + 6); ctx.textAlign = "left"; }
  ctx.font = fs; ctx.fillStyle = rk === "none" ? "#ff8a65" : rk === "empty" ? "#aaa" : "#fff"; ctx.textAlign = "center";
  const ix = tall ? R.infoX : R.infoX + R.infoW / 2; // dikeyde ortalı, yatayda sonuç yuvasının sağındaki sütunda
  ctx.fillText(info.l1, ix, R.infoY, R.infoW); ctx.font = tall ? "8px monospace" : "7px monospace"; ctx.fillStyle = "#cdbb9a"; if (info.l2) ctx.fillText(info.l2, ix, R.infoY + (tall ? 11 : 9), R.infoW);
  ctx.fillStyle = can ? "#2e7d32" : "#444"; ctx.fillRect(R.btn.x, R.btn.y, R.btn.w, R.btn.h);
  ctx.fillStyle = can ? "#fff" : "#888"; ctx.font = fs; ctx.fillText("Melezle", R.btn.x + R.btn.w / 2, R.btn.y + R.btn.h / 2 + 3); ctx.textAlign = "left";
  R.seeds.forEach((r) => {
    if (!r) return;
    const on = meSel.includes(r.id);
    box(r, on ? "#2e7d32" : "#444", on ? "#fff" : "#1d1d1d");
    hybridCropIcon(r.id, r.x + (r.w - 14) / 2, r.y + 1, 14);
    ctx.font = tall ? "8px monospace" : "7px monospace"; ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.fillText(cropInfo(r.id).name, r.x + r.w / 2, r.y + r.h - 2, r.w - 2); ctx.textAlign = "left";
    if (isHybridCrop(r.id)) drawHybridBadge(r.x + r.w - 8, r.y + 1, 7);
    else if (meSel[0] && meSel[0] !== r.id) { // A yuvası seçiliyken uyumlu eşleri işaretle: mor = keşfedilmemiş, yeşil = keşfedilmiş
      const hr = hybridRecipe(meSel[0], r.id);
      if (hr) { ctx.fillStyle = hybridKnown(hr) ? "#8bc34a" : "#c58bff"; ctx.fillRect(r.x + r.w - 5, r.y + 2, 3, 3); }
    }
  });
}

function hybridHintAreas() { // üzerine gelince (fare) ya da uzun basınca (dokunmatik) ürün adı
  const R = hybridRects(), info = hybridInfo(), out = [];
  [R.a, R.b].forEach((r, i) => { if (meSel[i]) out.push({ x: r.x, y: r.y, w: r.w, h: r.h, text: cropInfo(meSel[i]).name }); });
  if (info.kind === "known") out.push({ x: R.res.x, y: R.res.y, w: R.res.w, h: R.res.h, text: info.l1 });
  R.seeds.forEach((r) => { if (r) out.push({ x: r.x, y: r.y, w: r.w, h: r.h, text: cropInfo(r.id).name }); });
  return out;
}
