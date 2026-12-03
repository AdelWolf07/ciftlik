// Rehber sekmesi (T84): ürünler, tarifler, yardımcılar, pazar (doygunluk) ve yeniden doğuş; metinler src/data'dan üretilir, bölüm sekmeleri + kaydırma.
const GUIDE_SECTIONS = ["Ürünler", "Tarifler", "Yardımcı", "Pazar", "Tuşlar", "Doğuş"];
const guideSecCount = () => (state.boss.session >= 2 ? GUIDE_SECTIONS.length : GUIDE_SECTIONS.length - 1); // Doğuş bölümü Kraken yenilince açılır (oturum 2)
Object.assign(overlay, { guideSec: 0, guideScroll: 0 });
const guideTall = () => LAYOUT.mode === "tall";
const guideTabRect = (i) => {
  const gap = 2, n = guideSecCount(), w = Math.floor((OV.w - 16 - gap * (n - 1)) / n), tall = guideTall();
  return { x: OV.x + 8 + i * (w + gap), y: OV.y + 4, w, h: tall ? 24 : 15 };
};
const guideTop = () => { const r = guideTabRect(0); return r.y + r.h + 4; }; // sekmelerin hemen altı, boş şerit yok
const guideLinePitch = () => (guideTall() ? 14 : 12);
const guideRows = () => Math.max(6, Math.floor((OV.y + OV.h - 6 - guideTop()) / guideLinePitch()));
const guideCols = (sec = overlay.guideSec) => (!guideTall() && (sec === 1 || sec === 2 || sec === 4 || sec === 5) ? 2 : 1); // masaüstünde uzun düz metin bölümleri iki sütun
const guideColW = (sec = overlay.guideSec) => (guideCols(sec) === 2 ? Math.floor((OV.w - 30) / 2) : OV.w - 26);
const guideUnits = (it) => (it.graph ? (guideTall() ? 7 : 6) : it.crop ? (guideTall() ? 2 : 1) : 1); // satır birimi cinsinden yükseklik
const GUIDE_PCT = (v) => `%${Math.round(v * 100)}`;
const GUIDE_NUM = (v) => String(v).replace(".", ",");
const guideName = (id) => (itemInfo(id) || {}).name || id;
const guideDur = (s) => (s >= 3600 ? `${GUIDE_NUM(+(s / 3600).toFixed(1))} sa` : s >= 60 ? `${GUIDE_NUM(+(s / 60).toFixed(1))} dk` : `${s} sn`);
const guideSeasonName = (id) => (SEASONS.find((s) => s.id === id) || {}).name || id;

// Her bölüm {t: metin, c: renk, h: başlık mı} satırları üretir; uzun metin genişliğe göre sarılır
function guideSource(sec) {
  const out = [], head = (t, c = "#ffe082", icon) => out.push({ t, c, h: true, icon }), line = (t, c = "#cdbb9a") => out.push({ t, c });
  if (sec === 0) {
    line("Mevsim çarpanı satış fiyatını değiştirir; her mevsim " + guideDur(CONFIG.seasonSeconds) + " sürer. Çerçeveli mevsim en iyisidir, yeşil nokta ekilebildiği mevsimdir.");
    out.push({ crophead: true });
    for (const id of CROP_ORDER) out.push({ crop: id, t: CROPS[id].name, c: CROPS[id].color });
  } else if (sec === 1) {
    line("Birleştir sekmesinde malzemeleri pişir; evrimleşmiş ürünler çok daha değerlidir.");
    for (const rec of recipePool(state)) {
      const o = itemInfo(rec.output);
      head(`${guideName(rec.output)}${o && o.sellPrice ? ` (satış ${formatNumber(o.sellPrice)})` : ""}`, (o && o.color) || "#ffe082", rec.output);
      line(Object.entries(rec.inputs).map(([id, n]) => `${n} ${guideName(id)}`).join(" + "));
    }
    head("Melezlik");
    line(`Melezlik tesisini alınca iki tohumu karıştırıp yeni ekin keşfedersin: ${HYBRIDS.length} melez tarif var, her melezleme ${HYBRID_QTY} tohum verir.`);
  } else if (sec === 2) {
    line("Yardımcılar sen yokken de çalışır. Birden fazla alınca bedel artar.");
    for (const id of HELPER_ORDER) {
      const h = HELPERS[id];
      head(`${h.name}: ${formatNumber(h.baseCost)} para`);
      line(`${h.desc}. Her ${h.interval} sn'de bir iş yapar.`);
    }
    head("İş bölümü");
    line("Çiftçi olgun ürünü toplar, Ekici varsa boş tarlayı o eker; Ekici yoksa Çiftçi yeniden eker.");
    head("Ayarlar");
    for (const key in HELPER_SETTINGS) { const s = HELPER_SETTINGS[key]; line(`${s.label}: ${s.names.join(" / ")}`); }
  } else if (sec === 3) {
    head("Fiyat eğrisi: satış arttıkça düşer");
    out.push({ graph: true, t: "" });
    head("Doygunluk");
    line("Aynı üründen çok satarsan fiyat düşer; en kötü durumda taban x" + GUIDE_NUM(SUPPLY.floor) + " olur.");
    line("Beklersen toparlanır: yaklaşık " + Math.round(SUPPLY.tau / 60) + " dk'da yük yeniden azalır.");
    line("Çeşitli ürün sat: tek ürün ~x0,39, 4 ürün ~x0,82, 8 ürün ~x0,92 ortalama fiyat.");
    line("Tezgâhtaki noktalar doygunluğu gösterir; Depo'dan ürünü sakla ya da beklet.");
    head("Pazar ve mevsim");
    line(`Pazar talebi her ${guideDur(MARKET.interval)} x${GUIDE_NUM(MARKET.minMult)}–x${GUIDE_NUM(MARKET.maxMult)} arası kayar.`);
    line("Mevsim çarpanı ürüne göre değişir; kışın çoğu ürün ucuzdur.");
    head("Hava ve festival");
    for (const id in WEATHER.types) { const w = WEATHER.types[id]; line(`${w.name}: büyüme x${GUIDE_NUM(w.mult)}${w.season ? " (yalnız " + guideSeasonName(w.season) + ")" : ""}`); }
    line(`Hasat Festivali: satış x${GUIDE_NUM(FESTIVAL.sellMult)}, Altın Başak x${FESTIVAL.goldenRate}, sipariş ödülü x${FESTIVAL.orderMult}.`);
    head("Çevrimdışı");
    line(`Kapalıyken ${GUIDE_PCT(CONFIG.offlineRate)} verimle çalışır; depo en çok ${Math.round(CONFIG.maxOfflineCap / 60)} dk dolar.`);
  } else if (sec === 4) {
    head("Hareket ve Tarla");
    line("WASD / Oklar: yürü · E / Boşluk: etkileş (ek, topla, olta at)");
    line("Sürükle (fare/parmak): üzerinden geçilen tarlaları toplu ek veya hasat et");
    line("Q: menzildeki olgunları topla · Shift+Q: menzildeki boş tarlalara ek");
    line("1-9, 0, [ ]: ürün seç · I: ürün seçici penceresi");
    head("Hızlı Alımlar");
    line("F: çiftçi al · Shift+F: en ucuz yardımcıyı al · Shift+G: sıradaki arsayı al");
    line("Shift+H: tavuk · Shift+B: kovan · Shift+A: ahır · Shift+C: inek · Shift+O: koyun");
    line("Shift+Tık (menüde): yardımcı, yatırım ve birleştirmede x5 toplu işlem");
    head("Pencereler ve Sistem");
    line("X: hepsini sat · M: menü · O: siparişler · B: başarımlar · C: çiftlik · G: Altın Tohum · Z/?: rehber");
    line("P / T / Y: yardımcı ayarlarını değiştir · N: ses · V: tam ekran");
    line("K / L: kaydı dışa/içe aktar · J: bildirim geçmişi · Shift+J: yedekten dön · R (2x): sıfırla");
  } else {
    head("Yeniden doğuş");
    line(`İlk doğuş için ${formatNumber(PRESTIGE.minSold)} para satış gerekir; her tur eşik büyür.`);
    line("Tüm tarlalar açık olmalı. Kazanç: Altın Tohum, her biri kalıcı +" + GUIDE_PCT(PRESTIGE.bonusPerSeed) + " gelir.");
    line(`Tohum = √(satış / ${formatNumber(PRESTIGE.divisor)}) x (1 + ${GUIDE_NUM(PRESTIGE.tourBonus)} x tur).`);
    head("Sıfırlanır", "#e57373"); line(REBIRTH_LOSE.map((r) => r[1]).join(", "));
    head("Kalır", "#81c784"); line(REBIRTH_KEEP.map((r) => r[1]).join(", "));
    head("Altın Tohum harca");
    for (const id of PERK_ORDER) { const p = PERKS[id]; line(`${p.name}: ${p.desc(p.values[0])} (${p.costs[0]} tohum)`); }
    head("Yeni ürünler");
    for (const id of CROP_ORDER) if (CROPS[id].unlockRebirth) line(`${CROPS[id].name}: ${CROPS[id].unlockRebirth}. doğuştan sonra`);
  }
  return out;
}
const guideCache = {};
function guideLines(sec) {
  const key = sec + ":" + (OV.w | 0) + ":" + LAYOUT.mode, cached = guideCache[key];
  if (cached) return cached;
  ctx.save(); ctx.font = "9px monospace";
  const lines = [];
  for (const row of guideSource(sec)) {
    if (row.h && lines.length) lines.push({ t: "", c: row.c, gap: true }); // başlık öncesi boşluk
    if (row.crop || row.crophead || row.graph) {
      const n = row.crophead ? (guideTall() ? 0 : 1) : guideUnits(row);
      if (!n) continue;
      lines.push({ ...row, n });
      for (let k = 1; k < n; k++) lines.push({ t: "", cont: true });
      continue;
    }
    const maxW = guideColW(sec) - (row.icon ? 14 : 0) - (row.h || !guideTall() ? 0 : 4);
    let cur = "";
    for (const word of row.t.split(" ")) {
      const next = cur ? cur + " " + word : word;
      if (cur && ctx.measureText(next).width > maxW) { lines.push({ t: cur, c: row.c, h: row.h, icon: row.icon }); cur = word; } else cur = next;
    }
    lines.push({ t: cur, c: row.c, h: row.h, icon: row.icon });
  }
  ctx.restore();
  return (guideCache[key] = lines);
}
const guidePage = () => guideRows() * guideCols();
const guideMaxScroll = () => Math.max(0, guideLines(overlay.guideSec).length - guidePage());
// çok satırlı bir öğenin ortasında durmasın: yön gözeterek öğenin başına oturt
function guideSnap(s, dir) {
  const L = guideLines(overlay.guideSec), max = guideMaxScroll();
  s = clamp(s, 0, max);
  if (dir >= 0) { while (s < max && L[s] && L[s].cont) s++; }
  while (s > 0 && L[s] && L[s].cont) s--;
  return s;
}
function guideScrollBy(d) { overlay.guideScroll = guideSnap(overlay.guideScroll + d, d); }
function guideSetSec(i) { overlay.guideSec = clamp(i, 0, guideSecCount() - 1); overlay.guideScroll = 0; }

const guideHexA = (hex, a) => `rgba(${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)},${a})`;
const guideMultCol = (m) => (m >= 1.2 ? "#81c784" : m <= 0.6 ? "#e57373" : "#cdbb9a");
function guideChip(c, x, y, w, h, sid) {
  const m = c.seasonMult[sid], best = SEASONS.reduce((a, s) => (c.seasonMult[s.id] > c.seasonMult[a.id] ? s : a), SEASONS[0]).id === sid, col = (SEASONS.find((q) => q.id === sid) || {}).color || "#fff";
  ctx.fillStyle = guideHexA(col, best ? 0.4 : 0.14); ctx.fillRect(x, y, w, h);
  if (best) { ctx.fillStyle = "#ffe082"; ctx.fillRect(x, y, w, 1); ctx.fillRect(x, y + h - 1, w, 1); ctx.fillRect(x, y, 1, h); ctx.fillRect(x + w - 1, y, 1, h); }
  drawIconSized(sid, x + 2, y + Math.floor((h - 8) / 2), 8);
  ctx.fillStyle = guideMultCol(m); ctx.textAlign = "left"; ctx.fillText(GUIDE_NUM(+m.toFixed(2)), x + 11, y + h - 2, w - 13);
  if (c.plantSeasons && c.plantSeasons.includes(sid)) { ctx.fillStyle = "#81c784"; ctx.fillRect(x + w - 4, y + 2, 2, 2); }
}
function guideCropRow(row, x, y, cw) {
  const c = CROPS[row.crop], tall = guideTall(), pitch = guideLinePitch(), price = `${formatNumber(c.seedCost)}→${formatNumber(c.sellPrice)}`, dur = guideDur(c.growSeconds);
  ctx.textAlign = "left";
  if (!tall) {
    drawItemIcon(row.crop, x, y + 1, 10);
    ctx.fillStyle = c.color; ctx.fillText(c.name, x + 13, y + 9, 62);
    ctx.fillStyle = "#fff"; ctx.fillText(price, x + 78, y + 9, 66);
    ctx.fillStyle = "#cdbb9a"; ctx.fillText(dur, x + 148, y + 9, 34);
    const cx = x + 186, w = Math.floor((cw - 186 - 6) / 4);
    SEASONS.forEach((q, i) => guideChip(c, cx + i * (w + 2), y, w, pitch - 1, q.id));
  } else {
    drawItemIcon(row.crop, x, y, 12);
    ctx.fillStyle = c.color; ctx.fillText(c.name, x + 16, y + 10, 90);
    ctx.fillStyle = "#fff"; ctx.textAlign = "right"; ctx.fillText(`${price} · ${dur}`, x + cw, y + 10, cw - 100); ctx.textAlign = "left";
    const w = Math.floor((cw - 6) / 4);
    SEASONS.forEach((q, i) => guideChip(c, x + i * (w + 2), y + pitch, w, pitch - 1, q.id));
  }
}
function guideCropHead(x, y, cw) {
  ctx.fillStyle = "#a89570"; ctx.textAlign = "left";
  ctx.fillText("Ürün", x + 13, y + 9); ctx.fillText("Tohum→Satış", x + 78, y + 9, 68); ctx.fillText("Süre", x + 148, y + 9, 34); ctx.fillText("Mevsim çarpanı", x + 186, y + 9, cw - 186);
}
// Doygunluk eğrisi: yatay eksen satış / kapasite oranı, dikey eksen fiyat çarpanı (satCurve)
function guideGraph(x, y, cw, n) {
  const H = n * guideLinePitch(), px = x + 24, py = y + 3, pw = cw - 30, ph = H - 26, fl = SUPPLY.floor;
  ctx.fillStyle = "#2a1f14"; ctx.fillRect(px, py, pw, ph);
  ctx.fillStyle = "rgba(205,187,154,0.35)"; ctx.fillRect(px, py + ph, pw, 1); ctx.fillRect(px - 1, py, 1, ph + 1);
  for (let i = 0; i < pw; i += 4) { ctx.fillStyle = "#e57373"; ctx.fillRect(px + i, py + Math.round((1 - fl) * (ph - 2)), 2, 1); }
  ctx.fillStyle = "#ffe082";
  for (let i = 0; i < pw; i++) ctx.fillRect(px + i, py + Math.round((1 - satCurve(3 * i / (pw - 1))) * (ph - 2)), 1, 2);
  ctx.textAlign = "right"; ctx.fillStyle = "#cdbb9a"; ctx.fillText("x1", px - 3, py + 7);
  ctx.fillStyle = "#e57373"; ctx.fillText("x" + GUIDE_NUM(fl), px - 3, py + Math.round((1 - fl) * (ph - 2)) + 3);
  ctx.textAlign = "center"; ctx.fillStyle = "#cdbb9a";
  for (let k = 0; k <= 3; k++) ctx.fillText(String(k), px + Math.round(k * (pw - 1) / 3), py + ph + 10);
  ctx.fillText("satış / pazar kapasitesi", px + pw / 2, py + ph + 20, pw);
  ctx.textAlign = "left";
}
function drawGuideTab() {
  GUIDE_SECTIONS.slice(0, guideSecCount()).forEach((name, i) => ovBtn(guideTabRect(i), name, overlay.guideSec === i ? "ok" : "plain"));
  const sec = overlay.guideSec, lines = guideLines(sec), rows = guideRows(), cols = guideCols(sec), cw = guideColW(sec), top = guideTop(), pitch = guideLinePitch();
  overlay.guideScroll = guideSnap(overlay.guideScroll, 0);
  ctx.textAlign = "left"; ctx.font = "9px monospace";
  for (let col = 0; col < cols; col++) {
    const x = OV.x + 8 + col * (cw + 10);
    for (let i = 0; i < rows; i++) {
      const ln = lines[overlay.guideScroll + col * rows + i];
      if (!ln) break;
      const y = top + i * pitch;
      if (ln.crop) { if (i + ln.n <= rows) guideCropRow(ln, x, y, cw); }
      else if (ln.crophead) guideCropHead(x, y, cw);
      else if (ln.graph) { if (i + ln.n <= rows) guideGraph(x, y, cw, ln.n); }
      else if (ln.t) {
        const ix = ln.icon ? 13 : 0;
        if (ln.icon) drawItemIcon(ln.icon, x, y + 1, 10);
        ctx.fillStyle = ln.c; ctx.fillText(ln.t, x + ix + (ln.h ? 0 : 4), y + 9, cw - ix - 4);
        if (ln.h) { ctx.fillStyle = "rgba(205,187,154,0.3)"; ctx.fillRect(x, y + pitch - 2, cw, 1); } // başlık ayırıcısı
      }
    }
  }
  if (lines.length > rows * cols) { // kaydırma çubuğu: 5 px, belirgin
    const bx = OV.x + OV.w - 9, bh = rows * pitch, th = Math.max(16, Math.round(bh * rows * cols / lines.length)), ty = Math.round((bh - th) * overlay.guideScroll / guideMaxScroll());
    ctx.fillStyle = "#2a1f14"; ctx.fillRect(bx, top, 5, bh); ctx.fillStyle = "#ffe082"; ctx.fillRect(bx, top + ty, 5, th); ctx.fillStyle = "rgba(0,0,0,0.35)"; ctx.fillRect(bx + 4, top + ty, 1, th);
  }
}
