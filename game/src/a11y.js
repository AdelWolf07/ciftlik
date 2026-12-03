// T78: erişilebilirlik 2 (yalnız arayüz; kayda yazılmaz). Klavye odağı: Tab / Shift+Tab hedefleri gezer, ok tuşları odağı yönlendirir, Enter ya da Boşluk tıklar,
// Esc kapatır. Odak halkası görünür; son hedeften sonra Tab odağı sayfaya bırakır (tuzak yok). Bildirimler gizli canlı bölgeye (aria-live) yazılır.
const kb = { on: false, i: 0, key: "" };
const LIVE_MAX = 3; // kuyruk sınırı: tekrar yağmuru yok
const live = { q: [], last: "", lastAt: 0, timer: 0 };
function announce(text) {
  const el = typeof document !== "undefined" && document.getElementById("live");
  if (!el || !text) return;
  const now = Date.now();
  if (text === live.last && now - live.lastAt < 4000) return; // aynı bildirim art arda tekrar edilmez
  live.last = text; live.lastAt = now;
  live.q.push(text); if (live.q.length > LIVE_MAX) live.q.shift();
  if (!live.timer) live.timer = setTimeout(flushLive, 120);
}
function flushLive() {
  live.timer = 0; const el = document.getElementById("live"); if (!el) return;
  el.textContent = live.q.join(". "); live.q = [];
}
function plotName(i) {
  const p = state.plots[i];
  if (!p) return `tarla ${i + 1}: boş`;
  const c = cropInfo(p.crop), pr = plotProgress(p);
  return `tarla ${i + 1}: ${c ? c.name : p.crop}, ${pr >= 1 ? "olgun" : "%" + Math.floor(pr * 100)}`;
}
// bağlama göre odaklanabilir hedefler: { name, rect }
function kbTargets() {
  if (typeof welcomeShown === "function" && welcomeShown()) return [{ name: "başla", rect: welcomeBox().btn }, { name: "nasıl oynanır", rect: welcomeBox().how }];
  if (awayReport) return [{ name: "kapat", rect: AWAY_CLOSE }];
  if (achOpen) { const g = achGeo(); return g.tabs.map((t) => ({ name: "başarım sekmesi " + ACH_CATS[t.i][1], rect: t })).concat([{ name: "kapat", rect: g.close }]); }
  if (traderOpen || setOpen || rebirthAsk) return mainTargets();
  if (bossOpen) { layoutBoss(); return [{ name: "yaratık penceresini kapat", rect: BOSS_CLOSE }, { name: "yaratığa teslim et", rect: BOSS_DELIVER }].concat(state.boss.hero.on ? [{ name: "hero kirala", rect: BOSS_HIRE }] : [], brokenRepairSummary(state).count > 0 ? [{ name: "hasarlı tarlaları onar", rect: BOSS_REPAIR }] : []); }
  if (ordOpen) { layoutOrders(); const out = [{ name: "siparişleri kapat", rect: ORD_CLOSE }]; for (let i = 0; i < ORDERS.slots; i++) out.push({ name: "sipariş teslim " + (i + 1), rect: ordBtn(i) }); return out; }
  if (overlay.open) return overlayTargets();
  const out = mainTargets().filter((t) => !/^hotbar |^envanter /.test(t.name) || /^hotbar /.test(t.name));
  state.plots.forEach((p, i) => out.push({ name: plotName(i), rect: plotRect(state, i) }));
  out.push({ name: "depo", rect: DEPO }, { name: "iskele, balık tut", rect: PIER }, { name: "kümes", rect: COOP_BOX }, { name: "ahır", rect: BARN_BOX });
  if (traderPresent()) out.push({ name: "gezgin tüccar", rect: TRADER_CAMP });
  return out.filter((t) => t.rect && t.rect.w > 0);
}
const kbCenter = (r) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });
function kbSet(i, list) {
  list = list || kbTargets(); if (!list.length) return;
  kb.i = (i + list.length) % list.length; kb.key = list[kb.i].name; announce(list[kb.i].name);
}
function kbEnter() { kb.on = true; kbSet(0); }
function kbLeave() { kb.on = false; }
// odak hedefi bağlam değişince (pencere açıldı) listeden düşebilir: ada göre yeniden bul
function kbCurrent() {
  const list = kbTargets(); if (!list.length) return null;
  let i = list.findIndex((t) => t.name === kb.key); if (i < 0) i = Math.min(kb.i, list.length - 1);
  kb.i = i; return { list, t: list[i] };
}
function kbMove(dx, dy) {
  const cur = kbCurrent(); if (!cur) return;
  const c0 = kbCenter(cur.t.rect); let best = -1, bs = Infinity;
  cur.list.forEach((t, i) => {
    if (i === kb.i) return;
    const c = kbCenter(t.rect), vx = c.x - c0.x, vy = c.y - c0.y, along = vx * dx + vy * dy, across = Math.abs(vx * dy) + Math.abs(vy * dx);
    if (along <= 0.5) return;
    const s = along + across * 2.2; if (s < bs) { bs = s; best = i; }
  });
  if (best >= 0) kbSet(best, cur.list);
}
function kbActivate() {
  const cur = kbCurrent(); if (!cur) return;
  const c = kbCenter(cur.t.rect), b = canvas.getBoundingClientRect();
  canvas.dispatchEvent(new MouseEvent("click", { bubbles: true, clientX: b.left + c.x * b.width / canvas.width, clientY: b.top + c.y * b.height / canvas.height, button: 0 }));
}
canvas.addEventListener("focus", () => { try { if (canvas.matches(":focus-visible") && !kb.on) kbEnter(); } catch (e) { /* eski tarayıcı */ } });
canvas.addEventListener("blur", kbLeave);
canvas.addEventListener("mousedown", kbLeave);
canvas.addEventListener("touchstart", kbLeave, { passive: true });
window.addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key.toLowerCase();
  if (typeof cineActive === "function" && cineActive()) return;
  if (k === "tab" && document.activeElement === canvas) {
    const list = kbTargets(); if (!list.length) return;
    if (!kb.on) { kbEnter(); e.preventDefault(); e.stopImmediatePropagation(); return; }
    const cur = kbCurrent(), i = cur ? kb.i : 0, nx = i + (e.shiftKey ? -1 : 1);
    if (nx < 0 || nx >= list.length) { kbLeave(); return; } // son/ilk hedefin ötesi: odak sayfaya geçer (tuzak yok)
    kbSet(nx, list); e.preventDefault(); e.stopImmediatePropagation(); return;
  }
  if (!kb.on) return;
  if (k === "escape") { if (!(overlay.open || setOpen || ordOpen || achOpen || traderOpen || bossOpen || logOpen || awayReport || welcomeShown())) { kbLeave(); e.stopImmediatePropagation(); } return; }
  if ((k === "enter" || k === " ") && document.activeElement === canvas) { kbActivate(); e.preventDefault(); e.stopImmediatePropagation(); return; }
  if (k.startsWith("arrow") && !e.shiftKey && !(achOpen)) { kbMove(k === "arrowright" ? 1 : k === "arrowleft" ? -1 : 0, k === "arrowdown" ? 1 : k === "arrowup" ? -1 : 0); e.preventDefault(); e.stopImmediatePropagation(); }
});
function drawFocusRing() {
  if (!kb.on || (typeof document !== "undefined" && !document.hasFocus())) return;
  const cur = kbCurrent(); if (!cur) return;
  const r = cur.t.rect, x = Math.round(r.x) - 1, y = Math.round(r.y) - 1, w = Math.ceil(r.w) + 2, h = Math.ceil(r.h) + 2;
  ctx.save(); ctx.lineWidth = 1;
  ctx.strokeStyle = "#000"; ctx.strokeRect(x - 1.5, y - 1.5, w + 3, h + 3); ctx.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3);
  ctx.strokeStyle = "#ffeb3b"; ctx.strokeRect(x - 0.5, y - 0.5, w + 1, h + 1); ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  ctx.restore();
}
