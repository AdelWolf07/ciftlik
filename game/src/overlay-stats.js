// İstatistik sekmesi (K61, T87): rekor listesi, gelir/dk çizgi grafiği, gelir kaynağı payı, tur süreleri ve ürün başına hasat ızgarası.
// Veri state.records içinden okunur (rateHist, srcSold, tourHist, harvests); alan yoksa grafik "Henüz veri yok" ile çizilir.
const ovStatsBtn = (i) => { const w = Math.floor((OV.w - 24) / 2); return { x: OV.x + 8 + i * (w + 8), y: OV.y + OV.h - 28, w, h: LAYOUT.mode === "tall" ? 24 : 20 }; }; // T80: 0 fotoğraf, 1 kart
const STAT_SRC = [
  { key: "crop", name: "Ekin", color: "#8bc34a" }, { key: "craft", name: "Birleştirme", color: "#ffb74d" }, { key: "animal", name: "Hayvan", color: "#4fc3f7" },
  { key: "fruit", name: "Meyve", color: "#f06292" }, { key: "order", name: "Sipariş", color: "#ba68c8" }, { key: "other", name: "Diğer", color: "#bdbdbd" },
];
// Yerleşim (pencereye göre göreli): geniş iki sütun, dikey tek sütun
function statsGeo() {
  const tall = LAYOUT.mode === "tall", x = OV.x + 8, y = OV.y;
  if (!tall) return { tall, title: { x, y: y + 16 }, rec: { x, y: y + 22, w: 148, cols: 1, rows: 10, pitch: 12 },
    line: { x: x + 156, y: y + 22, w: 164, h: 60 }, src: { x: x + 156, y: y + 88, w: 164, h: 52 }, tour: { x, y: y + 150, w: 148, h: 52 }, harv: { x: x + 156, y: y + 148, w: 164, h: 54, cols: 7 } };
  const w = OV.w - 16;
  return { tall, title: { x, y: y + 16 }, rec: { x, y: y + 20, w, cols: 2, rows: 5, pitch: 12 },
    line: { x, y: y + 84, w, h: 46 }, src: { x, y: y + 136, w, h: 46 }, tour: { x, y: y + 188, w, h: 42 }, harv: { x, y: y + 236, w, h: 24, cols: 7 } };
}
const statsNums = (a) => (Array.isArray(a) ? a.filter((v) => Number.isFinite(v) && v >= 0) : []);
function statsData(st) {
  const r = st.records || {}, rate = statsNums(r.rateHist).slice(-60), tours = statsNums(r.tourHist).slice(-8), src = r.srcSold && typeof r.srcSold === "object" ? r.srcSold : {};
  const total = STAT_SRC.reduce((a, s) => a + Math.max(0, +src[s.key] || 0), 0);
  return { rate, tours, src: STAT_SRC.map((s) => ({ ...s, value: Math.max(0, +src[s.key] || 0), pct: total ? Math.max(0, +src[s.key] || 0) / total : 0 })), srcTotal: total, harvests: CROP_ORDER.map((id) => ({ id, n: (r.harvests && r.harvests[id]) || 0 })) };
}
function statsEmpty(g, text) { ctx.fillStyle = "#8a7d68"; ctx.textAlign = "center"; ctx.fillText(text, g.x + g.w / 2, g.y + g.h / 2 + 3, g.w - 8); ctx.textAlign = "left"; }
function statsPanel(g, title, extra) {
  ctx.fillStyle = "rgba(20,12,6,0.45)"; ctx.fillRect(g.x - 2, g.y - 2, g.w + 4, g.h + 4);
  ctx.fillStyle = "#cdbb9a"; ctx.textAlign = "left"; ctx.fillText(title, g.x + 2, g.y + 7, g.w - 6);
  if (extra) { ctx.textAlign = "right"; ctx.fillStyle = "#ffe082"; ctx.fillText(extra, g.x + g.w - 2, g.y + 7, g.w * 0.45); ctx.textAlign = "left"; }
}
function drawRateChart(g, rate) {
  const peak = rate.length ? Math.max(...rate) : 0;
  statsPanel(g, "Gelir/dk (60 dk)", peak ? "en çok " + formatNumber(peak) : "");
  const cx = g.x + 2, cy = g.y + 12, cw = g.w - 4, ch = g.h - 16;
  ctx.fillStyle = "#2a1f14"; ctx.fillRect(cx, cy, cw, ch);
  if (rate.length < 2) { statsEmpty({ x: cx, y: cy, w: cw, h: ch }, "Henüz veri yok: biraz oynayınca dolar"); return; }
  const n = rate.length, step = cw / Math.max(1, 59), x0 = cx + cw - (n - 1) * step; // en yeni değer sağda
  ctx.fillStyle = "rgba(255,255,255,0.08)"; for (let k = 1; k < 4; k++) ctx.fillRect(cx, cy + Math.round(ch * k / 4), cw, 1);
  const py = (v) => cy + ch - 1 - Math.round((ch - 3) * (peak ? v / peak : 0));
  ctx.fillStyle = "rgba(139,195,74,0.28)";
  rate.forEach((v, i) => { const x = Math.round(x0 + i * step), y = py(v); ctx.fillRect(x, y, Math.max(1, Math.ceil(step)), cy + ch - y); });
  ctx.fillStyle = "#c5e1a5"; rate.forEach((v, i) => ctx.fillRect(Math.round(x0 + i * step), py(v), Math.max(1, Math.ceil(step)), 2));
  ctx.fillStyle = "#8a7d68"; ctx.fillText("-60 dk", cx + 2, cy + ch - 3); ctx.textAlign = "right"; ctx.fillText("şimdi", cx + cw - 2, cy + ch - 3); ctx.textAlign = "left";
}
function drawSrcBar(g, d) {
  statsPanel(g, "Gelir kaynağı", d.srcTotal ? formatNumber(d.srcTotal) : "");
  const bx = g.x + 2, by = g.y + 12, bw = g.w - 4, bh = 9;
  ctx.fillStyle = "#2a1f14"; ctx.fillRect(bx, by, bw, bh);
  if (!d.srcTotal) { statsEmpty({ x: bx, y: by + 6, w: bw, h: g.h - 18 }, "Henüz veri yok: biraz oynayınca dolar"); return; }
  let x = bx;
  d.src.forEach((s, i) => { if (!s.value) return; const w = i === d.src.length - 1 || s === d.src.filter((q) => q.value).slice(-1)[0] ? bx + bw - x : Math.round(bw * s.pct); ctx.fillStyle = s.color; ctx.fillRect(x, by, Math.max(1, w), bh); x += w; });
  const items = d.src.filter((s) => s.value), cols = g.w > 200 ? 3 : 2, cw = (g.w - 4) / Math.max(1, Math.min(cols, items.length));
  items.forEach((s, i) => { const lx = bx + (i % cols) * cw, ly = by + bh + 4 + Math.floor(i / cols) * 9; ctx.fillStyle = s.color; ctx.fillRect(lx, ly, 5, 5); ctx.fillStyle = "#fff"; ctx.fillText(`${s.name} ${Math.round(s.pct * 100)}%`, lx + 8, ly + 6, cw - 9); });
}
function drawTourBars(g, tours) {
  const best = tours.length ? Math.min(...tours) : 0;
  statsPanel(g, "Tur süreleri", best ? "çizgi: hedef" : "");
  const cx = g.x + 2, cy = g.y + 12, cw = g.w - 4, ch = g.h - 22;
  ctx.fillStyle = "#2a1f14"; ctx.fillRect(cx, cy, cw, ch + 8);
  if (!tours.length) { statsEmpty({ x: cx, y: cy, w: cw, h: ch + 8 }, "Henüz doğuş yok"); return; }
  const first = Math.max(0, (state.prestige.count || 0) - tours.length), tg = (i) => (PRESTIGE.targets[first + i] || PRESTIGE.targets[PRESTIGE.targets.length - 1]) * 60;
  const mx = Math.max(...tours, ...tours.map((_, i) => tg(i))), bw = Math.floor(cw / 8) - 2;
  tours.forEach((t, i) => {
    const x = cx + 2 + i * (bw + 2), h = Math.max(2, Math.round(ch * t / mx)), ok = t <= tg(i) * (1 + PRESTIGE.tolerance);
    ctx.fillStyle = ok ? "#8bc34a" : "#e57373"; ctx.fillRect(x, cy + ch - h, bw, h);
    ctx.fillStyle = "#ffe082"; ctx.fillRect(x - 1, cy + ch - Math.round(ch * tg(i) / mx), bw + 2, 1);
    ctx.fillStyle = "#8a7d68"; ctx.textAlign = "center"; ctx.fillText(String(first + i + 1), x + bw / 2, cy + ch + 7); ctx.textAlign = "left";
  });
}
function drawHarvestGrid(g, harvests) {
  const total = harvests.reduce((a, h) => a + h.n, 0), rows = Math.ceil(harvests.length / g.cols), cw = Math.floor(g.w / g.cols), ch = Math.floor(g.h / rows), stack = ch >= 20;
  ctx.fillStyle = "rgba(20,12,6,0.45)"; ctx.fillRect(g.x - 2, g.y - 2, g.w + 4, g.h + 4);
  harvests.forEach((h, i) => {
    const x = g.x + (i % g.cols) * cw, y = g.y + Math.floor(i / g.cols) * ch;
    ctx.globalAlpha = h.n ? 1 : 0.35; drawItemIcon(h.id, stack ? x + (cw - 12) / 2 : x + 1, stack ? y + 1 : y + 1, 12); ctx.globalAlpha = 1;
    ctx.fillStyle = h.n ? "#fff" : "#6b5a40"; ctx.textAlign = stack ? "center" : "left";
    if (stack) ctx.fillText(h.n ? formatNumber(h.n) : "-", x + cw / 2, y + ch - 2, cw - 1); else ctx.fillText(h.n ? formatNumber(h.n) : "-", x + 14, y + 10, cw - 15);
  });
  ctx.textAlign = "left";
  if (!total) { ctx.fillStyle = "rgba(20,12,6,0.75)"; ctx.fillRect(g.x, g.y + g.h / 2 - 7, g.w, 14); statsEmpty({ x: g.x, y: g.y + g.h / 2 - 7, w: g.w, h: 14 }, "Henüz hasat yok"); }
}
function drawStatsTab() {
  const g = statsGeo(), d = statsData(state), rows = statsSummary(state).slice(0, g.rec.cols * g.rec.rows), cw = Math.floor(g.rec.w / g.rec.cols) - (g.rec.cols > 1 ? 4 : 0);
  ctx.fillStyle = "#cdbb9a"; ctx.textAlign = "left"; ctx.fillText("İstatistik ve rekorlar (doğuşta kalır)", g.title.x, g.title.y, OV.w - 16);
  const SHORT = { "Toplam oyun süresi": "Oyun süresi", "En hızlı doğuş turu": "En hızlı tur", "En yüksek gelir/dk": "En iyi gelir/dk", "En büyük tek satış": "En büyük satış", "Teslim edilen sipariş": "Sipariş", "Tamamlanan görev": "Görev" };
  rows.forEach((row, i) => {
    const col = Math.floor(i / g.rec.rows), x = g.rec.x + col * (cw + 4), y = g.rec.y + 8 + (i % g.rec.rows) * g.rec.pitch;
    ctx.fillStyle = "#cdbb9a"; ctx.textAlign = "left"; ctx.fillText(g.tall ? SHORT[row.label] || row.label : row.label, x, y, cw * 0.58);
    ctx.fillStyle = "#fff"; ctx.textAlign = "right"; ctx.fillText(row.value, x + cw, y, cw * 0.42);
  });
  ctx.textAlign = "left";
  drawRateChart(g.line, d.rate); drawSrcBar(g.src, d); drawTourBars(g.tour, d.tours); drawHarvestGrid(g.harv, d.harvests);
  ovBtn(ovStatsBtn(0), "Fotoğraf", "plain", "PNG indir"); ovBtn(ovStatsBtn(1), "Çiftliğim kartı", "plain", "PNG indir"); // T80
}
