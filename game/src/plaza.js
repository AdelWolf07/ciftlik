// T74: canlı meydan ve piyasa göstergesi (yalnız görsel; kayıta yazılmaz). Fiyat farkı farm.js piyasa durumundan (state.market) okunur.
// Geniş düzende: tezgâh üstünde seçili ürünün fiyat oku ve yüzdesi, çeşmede su damlaları, meydanda gezen 3 köylü (satışta biri tezgâha gelir).
// Envanter yuvalarında piyasa oku ve en iyi satılacak ürün parlaması hem geniş hem dikey düzende. Renk körü için ok yönü + işaret (+/-) renkle birlikte verilir.
const PLAZA = { y: 94, xa: 262, xb: 372, speed: 11, visit: 3 };
const PLAZA_VILLAGERS = [{ row: 1, off: 0, lo: 262, hi: 318 }, { row: 3, off: 40, lo: 296, hi: 372 }, { row: 4, off: 90, lo: 270, hi: 340 }];
const plazaCall = { t0: 0, who: 0, from: 0 };
const priceMult = (id) => (typeof marketMult === "function" ? marketMult(state, id) : 1);
const priceDir = (m) => (m >= 1.02 ? 1 : m <= 0.98 ? -1 : 0);
const pricePct = (m) => Math.round((m - 1) * 100);
// piramit dalgası: 0..1..0 (köylü gidip gelir)
const tri = (u) => 1 - Math.abs(((u % 2) + 2) % 2 - 1);
function villagerPos(i, now) {
  const v = PLAZA_VILLAGERS[i], span = v.hi - v.lo, s = now * PLAZA.speed + v.off, x = v.lo + tri(s / span) * span, face = Math.floor(s / span) % 2 === 0 ? 1 : -1;
  return { x, face, dist: s };
}
// satışta en yakın köylü tezgâha gider (3 sn: gelir, bekler, döner)
function plazaVisit(now = Date.now() / 1000) {
  let best = 0, bd = 1e9; PLAZA_VILLAGERS.forEach((_, i) => { const d = Math.abs(villagerPos(i, now).x - STALL_BOX.x); if (d < bd) { bd = d; best = i; } });
  plazaCall.t0 = now; plazaCall.who = best; plazaCall.from = villagerPos(best, now).x;
}
// Satıcı meydanda düzensiz dolaşır: bir durağa yürür (çoğu kez tezgâh önü), sonra durup satış yapar. Çoğu duruş kısa (0,3-2 sn), arada uzun (3-5 sn).
// Konum yalnızca zamandan hesaplanır (kayıt yok); dilimler SELLER_SLOTS sayısında yinelenir (durak ve duruş k % SELLER_SLOTS'tan türer, tur sonunda sıçrama olmaz).
const hash01 = (k) => { const v = Math.sin(k * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
const SELLER_SLOTS = 120, SELLER_SPEED = 14;
const sellerStop = (k) => { k %= SELLER_SLOTS; return hash01(k * 3 + 1) < 0.3 ? 338 : 266 + hash01(k * 3 + 2) * 70; };
const sellerPause = (k) => { const h = hash01((k % SELLER_SLOTS) * 3 + 3); return h < 0.2 ? 3 + h * 10 : 0.3 + (h - 0.2) * 2; };
const sellerWalk = (k) => Math.abs(sellerStop(k + 1) - sellerStop(k)) / SELLER_SPEED;
let sellerCycle = 0;
function sellerPlazaPos(now) {
  if (reducedMotion()) return { x: 330 };
  if (!sellerCycle) for (let k = 0; k < SELLER_SLOTS; k++) sellerCycle += sellerWalk(k) + sellerPause(k);
  let t = now % sellerCycle;
  for (let k = 0; k < SELLER_SLOTS; k++) {
    const w = sellerWalk(k), T = w + sellerPause(k); if (t >= T) { t -= T; continue; }
    const a = sellerStop(k), b = sellerStop(k + 1);
    return { x: t < w ? a + (b - a) * (t / w) : b };
  }
  return { x: 330 };
}
function drawVillagers() {
  if (LAYOUT.mode !== "wide" || !ready(images.chars) || overlay.open) return;
  const rm = reducedMotion(), now = Date.now() / 1000;
  PLAZA_VILLAGERS.forEach((v, i) => {
    let p = villagerPos(i, now), frame, face = p.face, x = p.x;
    if (rm) { x = v.lo + (v.hi - v.lo) * (0.2 + 0.3 * i); frame = "down1"; face = 1; }
    else {
      const k = (now - plazaCall.t0) / PLAZA.visit;
      if (plazaCall.who === i && k >= 0 && k < 1) { // tezgâh önüne: yürü, ver, dön
        const target = STALL_BOX.x - 8, a = Math.min(1, k / 0.3), b = k > 0.75 ? (k - 0.75) / 0.25 : 0, home = villagerPos(i, now).x;
        x = k < 0.75 ? plazaCall.from + (target - plazaCall.from) * a : target + (home - target) * b;
        const moving = k < 0.3 || k > 0.75; face = moving ? (k < 0.75 ? 1 : home > target ? 1 : -1) : 1;
        frame = moving ? `side${Math.floor(now * 7) % 4}` : `give${Math.floor(now * 3) % 2}`;
      } else frame = `side${Math.floor(p.dist / STRIDE_PX) % 4}`;
    }
    ctx.fillStyle = "rgba(0,0,0,0.18)"; ctx.fillRect(Math.round(x) + 3, PLAZA.y + 14, 10, 2);
    drawChar(v.row, frame, face, Math.round(x), PLAZA.y);
  });
}
// çeşme: orta fıskiyeden savrulan damlalar (hareketi azaltta yok)
function drawFountain() {
  if (LAYOUT.mode !== "wide" || reducedMotion() || overlay.open) return;
  const t = Date.now() / 1000;
  for (let k = 0; k < 6; k++) {
    const ph = (t * 0.8 + k / 6) % 1, dir = k % 2 ? 1 : -1, x = 319 + dir * Math.round(ph * (3 + (k % 3) * 2)), y = 66 - Math.round(Math.sin(ph * Math.PI) * 7) + Math.round(ph * ph * 6);
    ctx.fillStyle = k % 3 === 0 ? "#f2f7fa" : "#8fc1e3"; ctx.fillRect(x, y, 2, 2);
  }
}
// tezgâh üstü fiyat çipi: seçili ürünün piyasa farkı (ok yönü + işaret + renk)
function plazaChip() {
  if (LAYOUT.mode !== "wide" || overlay.open || !state.selectedCrop || !itemInfo(state.selectedCrop)) return null;
  const m = priceMult(state.selectedCrop), d = priceDir(m), txt = d === 0 ? "0%" : `${d > 0 ? "+" : ""}${pricePct(m)}%`;
  return { x: STALL_BOX.x + 1, y: STALL_BOX.y + 1, w: 30, h: 10, dir: d, text: txt, id: state.selectedCrop };
}
function drawArrow(x, y, dir, color) { // 5x3 piksel üçgen: dir 1 yukarı, -1 aşağı, 0 yatay çizgi
  ctx.fillStyle = "#2b1d14"; ctx.fillRect(x - 1, y - 1, 7, 5);
  ctx.fillStyle = color;
  if (dir === 0) { ctx.fillRect(x, y + 1, 5, 1); return; }
  for (let r = 0; r < 3; r++) { const w = dir > 0 ? 1 + 2 * r : 5 - 2 * r; ctx.fillRect(x + (5 - w) / 2, y + r, w, 1); }
}
const PRICE_COLORS = { 1: "#8bc34a", "-1": "#ff8a65", 0: "#c9b88a" };
function drawPlazaChip() {
  const c = plazaChip();
  if (!c) return;
  ctx.fillStyle = "rgba(20,12,6,0.85)"; ctx.fillRect(c.x, c.y, c.w, c.h);
  drawArrow(c.x + 3, c.y + 3, c.dir, PRICE_COLORS[c.dir]);
  ctx.font = "8px monospace"; ctx.fillStyle = PRICE_COLORS[c.dir]; ctx.fillText(c.text, c.x + 12, c.y + 8, c.w - 13);
}
// envanter yuvası: piyasa oku (yüksek/düşük) ve en iyi satılacak ürünün parlayan çerçevesi
function bestToSell() {
  let best = null;
  for (const id of invIds()) { const m = priceMult(id); if ((state.inventory[id] || 0) > 0 && !state.hold[id] && m >= 1.05 && (!best || m > best.m)) best = { id, m }; }
  return best && best.id;
}
// T85: doygunluk kademesi: 0 taze/dengeli, 1 hafif (sarı), 2 doygun (turuncu), 3 çok doygun (kırmızı); renk + dolu kutu sayısı (renk körü güvenli)
const SAT_PIP_COLORS = ["", "#e0c04a", "#f08a2e", "#e04a3a"];
function satTier(id) {
  if (!CROPS[id] && !itemInfo(id)) return 0;
  const s = supplyInfo(state, id).sat;
  return s < 0.1 ? 0 : s < 0.35 ? 1 : s < 0.65 ? 2 : 3;
}
const satSellCount = () => depoIds().filter((id) => !state.hold[id] && (state.inventory[id] || 0) > 0 && satTier(id) >= 2).length;
function drawSatPips(r, tier) {
  if (!tier) return;
  const x = r.x + r.w - 9, y = r.y + 2;
  ctx.fillStyle = "rgba(20,12,6,0.7)"; ctx.fillRect(x - 1, y - 1, 9, 4);
  for (let k = 0; k < 3; k++) { ctx.fillStyle = k < tier ? SAT_PIP_COLORS[tier] : "#6b5a40"; ctx.fillRect(x + k * 3, y, 2, 2); }
}
function drawSlotPrice(r, id, best) {
  drawSatPips(r, satTier(id));
  const m = priceMult(id);
  if (id === best) { const pulse = reducedMotion() ? 1 : 0.5 + 0.5 * Math.sin(Date.now() / 250); ctx.strokeStyle = pulse > 0.5 ? "#ffd54f" : "#fff6c9"; ctx.lineWidth = 1; ctx.strokeRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1); }
  if (m >= MARKET.showHigh) drawArrow(r.x + 2, r.y + 2, 1, "#8bc34a"); else if (m <= MARKET.showLow) drawArrow(r.x + 2, r.y + 2, -1, "#ff8a65");
}
