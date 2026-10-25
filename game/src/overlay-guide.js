// Rehber sekmesi (T84): ürünler, tarifler, yardımcılar, pazar (doygunluk) ve yeniden doğuş; metinler src/data'dan üretilir, bölüm sekmeleri + kaydırma.
const GUIDE_SECTIONS = ["Ürünler", "Tarifler", "Yardımcı", "Pazar", "Doğuş"];
Object.assign(overlay, { guideSec: 0, guideScroll: 0 });
const guideTop = () => OV.y + (LAYOUT.mode === "tall" ? 58 : 46);
const guideRows = () => Math.max(6, Math.floor((OV.y + OV.h - 6 - guideTop()) / guideLinePitch()));
const guideLinePitch = () => (LAYOUT.mode === "tall" ? 14 : 12);
const guideTabRect = (i) => {
  const gap = 2, n = GUIDE_SECTIONS.length, w = Math.floor((OV.w - 16 - gap * (n - 1)) / n), tall = LAYOUT.mode === "tall";
  return { x: OV.x + 8 + i * (w + gap), y: OV.y + (tall ? 28 : 26), w, h: tall ? 24 : 15 };
};
const GUIDE_PCT = (v) => `%${Math.round(v * 100)}`;
const GUIDE_NUM = (v) => String(v).replace(".", ",");
const guideName = (id) => (itemInfo(id) || {}).name || id;
const guideDur = (s) => (s >= 3600 ? `${GUIDE_NUM(+(s / 3600).toFixed(1))} sa` : s >= 60 ? `${GUIDE_NUM(+(s / 60).toFixed(1))} dk` : `${s} sn`);
const guideSeasonName = (id) => (SEASONS.find((s) => s.id === id) || {}).name || id;

// Her bölüm {t: metin, c: renk, h: başlık mı} satırları üretir; uzun metin genişliğe göre sarılır
function guideSource(sec) {
  const out = [], head = (t, c = "#ffe082") => out.push({ t, c, h: true }), line = (t, c = "#cdbb9a") => out.push({ t, c });
  if (sec === 0) {
    line("Mevsim çarpanı satış fiyatını değiştirir; her mevsim " + guideDur(CONFIG.seasonSeconds) + " sürer.");
    for (const id of CROP_ORDER) {
      const c = CROPS[id], best = SEASONS.reduce((a, s) => (c.seasonMult[s.id] > c.seasonMult[a.id] ? s : a), SEASONS[0]);
      head(`${c.name}: tohum ${formatNumber(c.seedCost)} → satış ${formatNumber(c.sellPrice)}`, c.color);
      line(`${guideDur(c.growSeconds)} büyür · en iyi ${guideSeasonName(best.id)} x${GUIDE_NUM(c.seasonMult[best.id])}` + (c.plantSeasons ? ` · ekim: ${c.plantSeasons.map(guideSeasonName).join("/")}` : "") + (c.unlockRebirth ? ` · ${c.unlockRebirth}. doğuştan sonra` : ""));
    }
  } else if (sec === 1) {
    line("Birleştir sekmesinde malzemeleri pişir; evrimleşmiş ürünler çok daha değerlidir.");
    for (const rec of RECIPES) {
      const o = itemInfo(rec.output);
      head(`${guideName(rec.output)}${o && o.sellPrice ? ` (satış ${formatNumber(o.sellPrice)})` : ""}`, (o && o.color) || "#ffe082");
      line(Object.entries(rec.inputs).map(([id, n]) => `${n} ${guideName(id)}`).join(" + "));
    }
  } else if (sec === 2) {
    line("Yardımcılar sen yokken de çalışır. Birden fazla alınca bedel artar.");
    for (const id of HELPER_ORDER) {
      const h = HELPERS[id];
      head(`${h.name}: ${formatNumber(h.baseCost)} para`);
      line(`${h.desc}. Her ${h.interval} sn'de bir iş yapar.`);
    }
    head("Ayarlar");
    for (const key in HELPER_SETTINGS) { const s = HELPER_SETTINGS[key]; line(`${s.label}: ${s.names.join(" / ")}`); }
  } else if (sec === 3) {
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
  const key = sec + ":" + (OV.w | 0), cached = guideCache[key];
  if (cached) return cached;
  ctx.save(); ctx.font = "9px monospace";
  const maxW = OV.w - 26, lines = [];
  for (const row of guideSource(sec)) {
    let cur = "";
    for (const word of row.t.split(" ")) {
      const next = cur ? cur + " " + word : word;
      if (cur && ctx.measureText(next).width > maxW) { lines.push({ t: cur, c: row.c, h: row.h }); cur = word; } else cur = next;
    }
    lines.push({ t: cur, c: row.c, h: row.h });
  }
  ctx.restore();
  return (guideCache[key] = lines);
}
const guideMaxScroll = () => Math.max(0, guideLines(overlay.guideSec).length - guideRows());
function guideScrollBy(d) { overlay.guideScroll = clamp(overlay.guideScroll + d, 0, guideMaxScroll()); }
function guideSetSec(i) { overlay.guideSec = clamp(i, 0, GUIDE_SECTIONS.length - 1); overlay.guideScroll = 0; }

function drawGuideTab() {
  GUIDE_SECTIONS.forEach((name, i) => ovBtn(guideTabRect(i), name, overlay.guideSec === i ? "ok" : "plain"));
  const lines = guideLines(overlay.guideSec), rows = guideRows(), top = guideTop(), pitch = guideLinePitch();
  overlay.guideScroll = clamp(overlay.guideScroll, 0, guideMaxScroll());
  ctx.textAlign = "left"; ctx.font = "9px monospace";
  for (let i = 0; i < rows; i++) {
    const ln = lines[overlay.guideScroll + i];
    if (!ln) break;
    ctx.fillStyle = ln.c; ctx.fillText(ln.t, OV.x + (ln.h ? 8 : 12), top + 9 + i * pitch, OV.w - 24);
  }
  if (lines.length > rows) { // kaydırma çubuğu
    const bx = OV.x + OV.w - 8, bh = rows * pitch, th = Math.max(10, Math.round(bh * rows / lines.length)), ty = Math.round((bh - th) * overlay.guideScroll / guideMaxScroll());
    ctx.fillStyle = "#2a1f14"; ctx.fillRect(bx, top, 3, bh); ctx.fillStyle = "#cdbb9a"; ctx.fillRect(bx, top + ty, 3, th);
  }
}
